import { useState, useEffect, FormEvent } from "react";
import "./App.css";
import { auth, db } from "./firebase";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";

import {
  doc, setDoc, getDoc, getDocs, collection,
  addDoc, deleteDoc, updateDoc, query, where,
  serverTimestamp, deleteField
} from "firebase/firestore";

function App() {
  type AppUser = {
  [key: string]: any;
  name?: string;
  surname?: string;
  grade?: string;
  email?: string;
  uid?: string;
};

type AppItem = {
  [key: string]: any;
  id: string;
};

type AppQuestion = AppItem & {
  question: string;
  options: Record<string, string>;
};
  const [mode, setMode] = useState("register");
  const [user, setUser] = useState<AppUser | null>(null);
  const [uid, setUid] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [grade, setGrade] = useState("11");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [students, setStudents] = useState<AppItem[]>([]);
  const [tests, setTests] = useState<AppItem[]>([]);
  const [questions, setQuestions] = useState<AppQuestion[]>([]);
  const [results, setResults] = useState<AppItem[]>([]);

  const [testTitle, setTestTitle] = useState("");
  const [testSubject, setTestSubject] = useState("Riyaziyyat");
  const [testGrade, setTestGrade] = useState("11");
  const [testDuration, setTestDuration] = useState("60");
  const [testPublished, setTestPublished] = useState(false);

  const [selectedTest, setSelectedTest] = useState<AppItem | null>(null);
  const [activeTest, setActiveTest] = useState<AppItem | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [remaining, setRemaining] = useState(0);

  const [questionText, setQuestionText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [optionD, setOptionD] = useState("");
  const [optionE, setOptionE] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("A");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setUser(null);
        setUid("");
        setIsAdmin(false);
        setPage("");
        return;
      }
      setUid(currentUser.uid);

      try {
        const [u, a] = await Promise.all([
          getDoc(doc(db, "users", currentUser.uid)),
          getDoc(doc(db, "admins", currentUser.uid))
        ]);

        setIsAdmin(a.exists());

        if (u.exists()) {
          setUser(u.data());
        } else {
          setUser({
            name: currentUser.displayName || "İstifadəçi",
            surname: "",
            grade: "",
           email: currentUser.email || ""
          });
        }
      } catch (e) {
        console.error(e);
        setError("İstifadəçi məlumatları yüklənmədi.");
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!activeTest || remaining <= 0) return;

    const timer = setTimeout(() => {
      setRemaining(v => v - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [activeTest, remaining]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  setError("");
  setLoading(true);

  try {
    if (mode === "register") {
      if (password.length < 6) {
        throw new Error("Şifrə ən azı 6 simvol olmalıdır.");
      }

      const result = await createUserWithEmailAndPassword(
        auth, email.trim(), password
      );

      const data = {
        uid: result.user.uid,
        name: name.trim(),
        surname: surname.trim(),
        grade,
        email: email.trim(),
        createdAt: serverTimestamp()
      };

      await setDoc(doc(db, "users", result.user.uid), data);
      setUser(data);
    } else {
      await signInWithEmailAndPassword(
        auth, email.trim(), password
      );
    }
  } catch (e: any) {
    const messages: Record<string, string> = {
      "auth/email-already-in-use": "Bu e-poçt artıq qeydiyyatdan keçib.",
      "auth/invalid-email": "E-poçt düzgün deyil.",
      "auth/invalid-credential": "E-poçt və ya şifrə yanlışdır.",
      "auth/weak-password": "Şifrə ən azı 6 simvol olmalıdır."
    };

    setError(messages[e.code] || e.message);
  } finally {
    setLoading(false);
  }
};

  const loadStudents = async () => {
    try {
      const snap = await getDocs(collection(db, "users"));
      setStudents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setPage("Şagirdlər");
      setError("");
    } catch (e) {
      setError("Şagirdləri yükləmək mümkün olmadı.");
    }
  };

  // Admin şagirdi siyahıdan silir (giriş hesabı Authentication-da qalır).
  const removeStudent = async (student: AppItem) => {
    if (!window.confirm(`${student.name} ${student.surname} silinsin?`)) return;

    try {
      await deleteDoc(doc(db, "users", student.id));
      setStudents(prev => prev.filter(s => s.id !== student.id));
      setError("");
    } catch (e) {
      console.error(e);
      setError("Şagird silinmədi. Firestore qaydalarını yoxlayın.");
    }
  };

  // Admin şagirdə sınaq icazəsi verir və ya geri alır.
  const toggleAccess = async (student: AppItem) => {
    try {
      const allowed = !student.allowed;
      await updateDoc(doc(db, "users", student.id), { allowed });
      setStudents(prev => prev.map(s => s.id === student.id ? { ...s, allowed } : s));
      setError("");
    } catch (e) {
      console.error(e);
      setError("İcazə dəyişdirilmədi. Firestore qaydalarını yoxlayın.");
    }
  };

  const loadTests = async () => {
    try {
      const snap = await getDocs(collection(db, "tests"));
      setTests(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setPage("Sınaqlar");
      setError("");
    } catch (e) {
      setError("Sınaqları yükləmək mümkün olmadı.");
    }
  };

  const loadPublishedTests = async () => {
    try {
      const q = query(
        collection(db, "tests"),
        where("published", "==", true)
      );

      const snap = await getDocs(q);

      setTests(
        snap.docs
          .map(d => ({ id: d.id, ...d.data() } as AppItem))
          .filter(t => String(t.grade) === String(user?.grade))
      );

      setPage("Sınaqlar");
      setError("");
    } catch (e) {
      setError("Sınaqları yükləmək mümkün olmadı.");
    }
  };

  const createTest = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      await addDoc(collection(db, "tests"), {
        title: testTitle.trim(),
        subject: testSubject,
        grade: testGrade,
        duration: Number(testDuration),
        published: testPublished,
        createdAt: serverTimestamp()
      });

      setTestTitle("");
      setTestDuration("60");
      setTestPublished(false);
      await loadTests();
      alert("Sınaq yaradıldı!");
    } catch (e) {
      console.error(e);
      setError("Sınaq yaradılmadı.");
    }
  };

  // Köhnə sualları qoruyaraq cavabları ayrıca kolleksiyaya köçürür.
  const openQuestions = async (test: AppItem) => {
    setSelectedTest(test);
    setError("");

    try {
      const snap = await getDocs(
        collection(db, "tests", test.id, "questions")
      );

      const list: AppQuestion[] = [];

      for (const questionDoc of snap.docs) {
        const data = questionDoc.data();

        if (data.correctAnswer) {
          await setDoc(
            doc(db, "tests", test.id, "answerKeys", questionDoc.id),
            { correctAnswer: data.correctAnswer },
            { merge: true }
          );

          await updateDoc(
            doc(db, "tests", test.id, "questions", questionDoc.id),
            { correctAnswer: deleteField() }
          );

          delete data.correctAnswer;
        }

        list.push({ id: questionDoc.id, ...data } as AppQuestion);
      }

      setQuestions(list);
      setPage("Suallar");
    } catch (e) {
      console.error(e);
      setError("Suallar köçürülmədi. Firestore qaydalarını yoxlayın.");
    }
  };

  const createQuestion = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedTest) return;

    if (
      !questionText.trim() ||
      !optionA.trim() ||
      !optionB.trim() ||
      !optionC.trim() ||
      !optionD.trim() ||
      !optionE.trim()
    ) {
      setError("Bütün sahələri doldurun.");
      return;
    }

    try {
      const questionRef = await addDoc(
        collection(db, "tests", selectedTest.id, "questions"),
        {
          question: questionText.trim(),
          options: {
            A: optionA.trim(),
            B: optionB.trim(),
            C: optionC.trim(),
            D: optionD.trim(),
            E: optionE.trim()
          },
          createdAt: serverTimestamp()
        }
      );

      await setDoc(
        doc(db, "tests", selectedTest.id, "answerKeys", questionRef.id),
        { correctAnswer }
      );

      setQuestionText("");
      setOptionA("");
      setOptionB("");
      setOptionC("");
      setOptionD("");
      setOptionE("");
      setCorrectAnswer("A");

      await openQuestions(selectedTest);
      alert("Sual əlavə edildi!");
    } catch (e) {
      console.error(e);
      setError("Sual əlavə edilmədi.");
    }
  };

  const togglePublish = async (test: AppItem) => {
    try {
      await updateDoc(doc(db, "tests", test.id), {
        published: !test.published
      });
      await loadTests();
    } catch (e) {
      setError("Yayım statusu dəyişdirilmədi.");
    }
  };

  const removeQuestion = async (id: string) => {
    if (!window.confirm("Sual silinsin?")) return;
    if (!selectedTest) return;

    try {
      await deleteDoc(
        doc(db, "tests", selectedTest.id, "questions", id)
      );

      await deleteDoc(
        doc(db, "tests", selectedTest.id, "answerKeys", id)
      );

      await openQuestions(selectedTest);
    } catch (e) {
      setError("Sual silinmədi.");
    }
  };

  const removeTest = async (id: string) => {
    if (!window.confirm("Sınaq silinsin?")) return;

    try {
      await deleteDoc(doc(db, "tests", id));
      await loadTests();
    } catch (e) {
      setError("Sınaq silinmədi.");
    }
  };

  const startTest = async (test: AppItem) => {
    try {
      // İcazəni hər dəfə bazadan yoxlayırıq ki, yenidən giriş lazım olmasın.
      const me = await getDoc(doc(db, "users", uid));
      if (me.data()?.allowed !== true) {
        setError("Bu sınaq bağlıdır. İcazə üçün admin ilə əlaqə saxlayın.");
        return;
      }

      const snap = await getDocs(
        collection(db, "tests", test.id, "questions")
      );

      const list = snap.docs.map(d => ({
  id: d.id,
  ...d.data()
} as AppQuestion));

      if (!list.length) {
        setError("Bu sınaqda hələ sual yoxdur.");
        return;
      }

      setQuestions(list);
      setAnswers({});
      setActiveTest(test);
      setRemaining(Number(test.duration || 60) * 60);
      setPage("Sınaq başladı");
      setError("");
    } catch (e) {
      console.error(e);
      setError("Sınağı başlatmaq mümkün olmadı.");
    }
  };

  // Şagird cavabları göndərir. Qiymətləndirmə admin tərəfindən aparılır.
  const finishTest = async () => {
    if (!activeTest) return;
    if (!user) return;

    try {
      await addDoc(collection(db, "results"), {
        userId: uid,
        studentName: `${user.name || ""} ${user.surname || ""}`.trim(),
        testId: activeTest.id,
        testTitle: activeTest.title,
        subject: activeTest.subject,
        questionIds: questions.map(q => q.id),
        answers,
        totalQuestions: questions.length,
        status: "pending",
        createdAt: serverTimestamp()
      });

      setActiveTest(null);
      setPage("Nəticələr");
      alert("Cavablarınız göndərildi! Nəticə admin tərəfindən yoxlanılacaq.");
      await loadMyResults();
    } catch (e) {
      console.error(e);
      setError("Cavablar yadda saxlanmadı. Firestore qaydalarını yoxlayın.");
    }
  };

  const loadMyResults = async () => {
    try {
      const q = query(
        collection(db, "results"),
        where("userId", "==", uid)
      );

      const snap = await getDocs(q);
      setResults(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setPage("Nəticələr");
      setError("");
    } catch (e) {
      setError("Nəticələr yüklənmədi.");
    }
  };

  const loadAllResults = async () => {
    try {
      const snap = await getDocs(collection(db, "results"));
      setResults(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setPage("Nəticələr");
      setError("");
    } catch (e) {
      setError("Nəticələr yüklənmədi.");
    }
  };

  // Admin seçdiyi nəticəni silir.
  const removeResult = async (result: AppItem) => {
    if (!window.confirm(`${result.studentName} - "${result.testTitle}" nəticəsi silinsin?`)) return;

    try {
      await deleteDoc(doc(db, "results", result.id));
      setResults(prev => prev.filter(r => r.id !== result.id));
      setError("");
    } catch (e) {
      console.error(e);
      setError("Nəticə silinmədi. Firestore qaydalarını yoxlayın.");
    }
  };

  // Admin cavab açarlarını oxuyur və nəticəni hesablayır.
  const gradeResult = async (result: AppItem) => {
    try {
      let score = 0;

      for (const questionId of result.questionIds || []) {
        const answerDoc = await getDoc(
          doc(db, "tests", result.testId, "answerKeys", questionId)
        );

        if (
          answerDoc.exists() &&
          result.answers?.[questionId] === answerDoc.data().correctAnswer
        ) {
          score++;
        }
      }

      await updateDoc(doc(db, "results", result.id), {
        correctAnswers: score,
        wrongAnswers: (result.totalQuestions || 0) - score,
        percentage: result.totalQuestions
          ? Math.round(score / result.totalQuestions * 100)
          : 0,
        status: "graded",
        gradedAt: serverTimestamp()
      });

      await loadAllResults();
      alert("Nəticə yoxlanıldı!");
    } catch (e) {
      console.error(e);
      setError("Nəticə yoxlanılmadı. Cavab açarlarını yoxlayın.");
    }
  };

  const logout = async () => {
    await signOut(auth);
    setPage("");
    setMode("login");
  };

  const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
};

  if (user && isAdmin) {
    return (
      <div className="app" >
        <header className="header">
          <h1>EXAM PRO</h1>
          <p>Admin idarəetmə paneli</p>
        </header>


        <main className="main">
          <h2>Xoş gəlmisən, Admin!</h2>

          <div className="cards">
            <button onClick={() => setPage("Yeni sınaq")}>Yeni sınaq yarat</button>
            <button onClick={loadTests}>Sınaqlar</button>
            <button onClick={loadStudents}>Şagirdlər</button>
            <button onClick={loadAllResults}>Nəticələr</button>
          </div>

          {error && <p className="error">{error}</p>}

          {page === "Yeni sınaq" && (
            <section>
              <h3>Yeni sınaq</h3>
              <form className="auth-form create-test-form" onSubmit={createTest}>
                <input
                  placeholder="Sınağın adı"
                  value={testTitle}
                  onChange={e => setTestTitle(e.target.value)}
                  required
                />

                <select value={testSubject} onChange={e => setTestSubject(e.target.value)}>
                  <option>Riyaziyyat</option>
                  <option>Azərbaycan dili</option>
                  <option>İngilis dili</option>
                  <option>Tarix</option>
                  <option>Ədəbiyyat</option>
                  <option>Coğrafiya</option>
                </select>

                <select value={testGrade} onChange={e => setTestGrade(e.target.value)}>
                  {Array.from({ length: 11 }, (_, i) => i + 1).map(n => (
                    <option key={n} value={String(n)}>{n}-ci sinif</option>
                  ))}
                </select>

                <input
                  type="number"
                  min="1"
                  value={testDuration}
                  onChange={e => setTestDuration(e.target.value)}
                  placeholder="Müddət (dəqiqə)"
                  required
                />

                <label>
                  <input
                    type="checkbox"
                    checked={testPublished}
                    onChange={e => setTestPublished(e.target.checked)}
                  />
                  Şagirdlərə yayımla
                </label>

                <button type="submit">Sınağı yarat</button>
              </form>
            </section>
          )}

          {page === "Sınaqlar" && (
            <section>
              <h3>Sınaqların idarəsi</h3>
              {tests.map(test => (
                <div key={test.id}>
                  <h4>{test.title}</h4>
                  <p>{test.subject} | {test.grade}-ci sinif</p>
                  <p>{test.duration} dəqiqə</p>
                  <p>{test.published ? "Yayımlanıb" : "Yayımlanmayıb"}</p>
                  <button onClick={() => togglePublish(test)}>
                    {test.published ? "Yayımı dayandır" : "Yayımla"}
                  </button>
                  <button onClick={() => openQuestions(test)}>Suallar</button>
                  <button onClick={() => removeTest(test.id)}>Sil</button>
                  <hr />
                </div>
              ))}
            </section>
          )}

          {page === "Suallar" && selectedTest && (
            <section>
              <h3>{selectedTest.title} – Suallar</h3>

              <form className="auth-form" onSubmit={createQuestion}>
                <textarea
                  placeholder="Sualın mətni"
                  value={questionText}
                  onChange={e => setQuestionText(e.target.value)}
                  required
                />

                {[optionA, optionB, optionC, optionD, optionE].map((v, i) => (
                  <input
                    key={i}
                    placeholder={`${String.fromCharCode(65 + i)} variantı`}
                    value={v}
                    onChange={e => [
                      setOptionA, setOptionB, setOptionC,
                      setOptionD, setOptionE
                    ][i](e.target.value)}
                    required
                  />
                ))}

                <label>Düzgün cavab</label>
                <select
                  value={correctAnswer}
                  onChange={e => setCorrectAnswer(e.target.value)}
                >
                  {["A", "B", "C", "D", "E"].map(v => (
                    <option key={v}>{v}</option>
                  ))}
                </select>

                <button type="submit">Sualı yadda saxla</button>
              </form>

              <h3>Suallar ({questions.length})</h3>
              {questions.map((q, i) => (
                <div key={q.id}>
                  <h4>{i + 1}. {q.question}</h4>
                  {Object.entries(q.options || {}).map(([letter, value]) => (
                    <p key={letter}>{letter}) {value}</p>
                  ))}
                  <button onClick={() => removeQuestion(q.id)}>Sualı sil</button>
                  <hr />
                </div>
              ))}

              <button onClick={loadTests}>Sınaqlara qayıt</button>
            </section>
          )}

          {page === "Şagirdlər" && (
            <section>
              <h3>Qeydiyyatdan keçən şagirdlər</h3>
              {students.map(s => (
                <div key={s.id}>
                  <p>{s.name} {s.surname}</p>
                  <p>Sinif: {s.grade}</p>
                  <p>{s.email}</p>
                  <p>{s.allowed ? "✅ İcazə verilib" : "🔒 Bağlıdır"}</p>
                  <button onClick={() => toggleAccess(s)}>
                    {s.allowed ? "İcazəni ləğv et" : "İcazə ver"}
                  </button>
                  {s.id !== uid && (
                    <button onClick={() => removeStudent(s)}>Sil</button>
                  )}
                  <hr />
                </div>
              ))}
            </section>
          )}

          {page === "Nəticələr" && (
            <section>
              <h3>Şagird nəticələri</h3>
              {results.map(r => (
                <div key={r.id}>
                  <p>Şagird: {r.studentName}</p>
                  <p>Sınaq: {r.testTitle}</p>
                  <p>Status: {r.status === "graded" ? "Yoxlanılıb" : "Yoxlanılmayıb"}</p>

                  {r.status === "graded" ? (
                    <>
                      <p>Düzgün: {r.correctAnswers}/{r.totalQuestions}</p>
                      <p>Nəticə: {r.percentage}%</p>
                    </>
                  ) : (
                    <button onClick={() => gradeResult(r)}>
                      Cavabları yoxla və qiymətləndir
                    </button>
                  )}
                  <button onClick={() => removeResult(r)}>Sil</button>
                  <hr />
                </div>
              ))}
            </section>
          )}

          <button onClick={logout}>Çıxış</button>
        </main>
      </div>
    );
  }

  if (user) {
  return (
    <div className="app">
      <header className="header">
        <h1>EXAM PRO</h1>
        <p>Şagird kabineti</p>
      </header>

        <main className="main">
          <h2>Xoş gəlmisən, {user.name}!</h2>
          <p>Soyad: {user.surname}</p>
          <p>Sinif: {user.grade}</p>
          <p>E-poçt: {user.email}</p>

          <div className="cards">
            <button onClick={loadPublishedTests}>Sınaqlar</button>
            <button onClick={loadMyResults}>Nəticələr</button>
          </div>

          {error && <p className="error">{error}</p>}

          {page === "Sınaqlar" && (
            <section>
              <h3>Yayımlanmış sınaqlar</h3>
              {tests.length === 0 ? (
                <p>Hazırda sınaq yoxdur.</p>
              ) : tests.map(test => (
                <div key={test.id}>
                  <h4>{test.title}</h4>
                  <p>Fənn: {test.subject}</p>
                  <p>Müddət: {test.duration} dəqiqə</p>
                  <button onClick={() => startTest(test)}>Sınağa başla</button>
                  <hr />
                </div>
              ))}
            </section>
          )}

          {page === "Sınaq başladı" && activeTest && (
            <section>
              <h3>{activeTest.title}</h3>
              <h2>Qalan vaxt: {formatTime(remaining)}</h2>

              {questions.map((q, i) => (
                <div key={q.id}>
                  <h4>{i + 1}. {q.question}</h4>
                  {Object.entries(q.options || {}).map(([letter, value]) => (
                    <label key={letter} style={{ display: "block", margin: "8px 0" }}>
                      <input
                        type="radio"
                        name={q.id}
                        checked={answers[q.id] === letter}
                        onChange={() => setAnswers(prev => ({
                          ...prev,
                          [q.id]: letter
                        }))}
                      />
                      {" "}{letter}) {value}
                    </label>
                  ))}
                  <hr />
                </div>
              ))}

              <button onClick={finishTest}>Sınağı bitir və göndər</button>
              {remaining === 0 && (
                <p className="error">Vaxt bitib. Sınağı göndərin.</p>
              )}
            </section>
          )}

          {page === "Nəticələr" && (
            <section>
              <h3>Mənim nəticələrim</h3>
              {results.map(r => (
                <div key={r.id}>
                  <h4>{r.testTitle}</h4>
                  {r.status === "graded" ? (
                    <>
                      <p>Düzgün cavab: {r.correctAnswers}/{r.totalQuestions}</p>
                      <p>Nəticə: {r.percentage}%</p>
                    </>
                  ) : (
                    <p>Cavablar göndərilib. Admin yoxlaması gözlənilir.</p>
                  )}
                  <hr />
                </div>
              ))}
            </section>
          )}

          <button onClick={logout}>Çıxış</button>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <h1>EXAM PRO</h1>
        <p>Gələcəyinə bizimlə hazırlaş!</p>
      </header>

      <main className="main">
        <h2>{mode === "register" ? "Qeydiyyat" : "Hesaba giriş"}</h2>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <>
              <input
                placeholder="Adınız"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
              <input
                placeholder="Soyadınız"
                value={surname}
                onChange={e => setSurname(e.target.value)}
                required
              />
              <select value={grade} onChange={e => setGrade(e.target.value)}>
                {Array.from({ length: 11 }, (_, i) => i + 1).map(n => (
                  <option key={n} value={String(n)}>{n}-ci sinif</option>
                ))}
              </select>
            </>
          )}

          <input
            type="email"
            placeholder="E-poçt ünvanı"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Şifrə"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />

          {error && <p className="error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Gözləyin..." : mode === "register" ? "Qeydiyyatdan keç" : "Daxil ol"}
          </button>
        </form>

        <button
          className="switch-button"
          onClick={() => {
            setMode(mode === "register" ? "login" : "register");
            setError("");
          }}
        >
          {mode === "register"
            ? "Artıq hesabın var? Daxil ol"
            : "Hesabın yoxdur? Qeydiyyatdan keç"}
        </button>
      </main>
    </div>
  );
}

export default App;
