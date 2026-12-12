import { useState, useEffect } from "react";
import "./App.css";
import { auth, db } from "./firebase";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";

import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  addDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp
} from "firebase/firestore";

function App() {
  const [mode, setMode] = useState("register");
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [grade, setGrade] = useState("11");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [students, setStudents] = useState([]);
  const [tests, setTests] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  const [testTitle, setTestTitle] = useState("");
  const [testSubject, setTestSubject] = useState("Riyaziyyat");
  const [testGrade, setTestGrade] = useState("11");
  const [testDuration, setTestDuration] = useState("60");
  const [testPublished, setTestPublished] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setError("");

      if (currentUser) {
        try {
          const userRef = doc(db, "users", currentUser.uid);
          const adminRef = doc(db, "admins", currentUser.uid);

          const [userSnap, adminSnap] = await Promise.all([
            getDoc(userRef),
            getDoc(adminRef)
          ]);

          setIsAdmin(adminSnap.exists());

          if (userSnap.exists()) {
            setUser(userSnap.data());
          } else {
            setUser({
              name: currentUser.displayName || "İstifadəçi",
              surname: "",
              grade: "",
              email: currentUser.email
            });
          }
        } catch (err) {
          console.error(err);
          setError("Məlumatlar yüklənmədi. Qaydaları yoxlayın.");
        }
      } else {
        setUser(null);
        setIsAdmin(false);
        setPage("");
        setStudents([]);
        setTests([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "register") {
        if (!name.trim() || !surname.trim()) {
          throw new Error("Ad və soyadınızı daxil edin.");
        }

        if (password.length < 6) {
          throw new Error("Şifrə ən azı 6 simvol olmalıdır.");
        }

        const result = await createUserWithEmailAndPassword(
          auth, email.trim(), password
        );

        const studentData = {
          uid: result.user.uid,
          name: name.trim(),
          surname: surname.trim(),
          grade,
          email: email.trim(),
          createdAt: serverTimestamp()
        };

        await setDoc(doc(db, "users", result.user.uid), studentData);
        setUser(studentData);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      const messages = {
        "auth/email-already-in-use": "Bu e-poçt artıq qeydiyyatdan keçib.",
        "auth/invalid-email": "E-poçt ünvanı düzgün deyil.",
        "auth/weak-password": "Şifrə ən azı 6 simvol olmalıdır.",
        "auth/invalid-credential": "E-poçt və ya şifrə yanlışdır.",
        "auth/network-request-failed": "İnternet bağlantısını yoxlayın."
      };

      setError(messages[err.code] || err.message || "Xəta baş verdi.");
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    setStudentsLoading(true);
    setError("");

    try {
      const snapshot = await getDocs(collection(db, "users"));
      setStudents(snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      })));
      setPage("Şagirdlər");
    } catch (err) {
      console.error(err);
      setError("Şagirdləri yükləmək mümkün olmadı.");
    } finally {
      setStudentsLoading(false);
    }
  };

  const loadTests = async () => {
    setError("");

    try {
      const snapshot = await getDocs(collection(db, "tests"));
      setTests(snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      })));
      setPage("Sınaqlar");
    } catch (err) {
      console.error(err);
      setError("Sınaqları yükləmək mümkün olmadı.");
    }
  };

  const loadPublishedTests = async () => {
    setError("");

    try {
      const q = query(
        collection(db, "tests"),
        where("published", "==", true)
      );

      const snapshot = await getDocs(q);
      setTests(snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      })));
      setPage("Sınaqlar");
    } catch (err) {
      console.error(err);
      setError("Sınaqları yükləmək mümkün olmadı.");
    }
  };

  const createTest = async (e) => {
    e.preventDefault();
    setError("");

    if (!testTitle.trim()) {
      setError("Sınağın adını yazın.");
      return;
    }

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
      alert("Sınaq uğurla yaradıldı!");
    } catch (err) {
      console.error(err);
      setError("Sınaq yaradılmadı. Firebase qaydalarını yoxlayın.");
    }
  };

  const removeTest = async (testId) => {
    if (!window.confirm("Bu sınağı silmək istəyirsiniz?")) return;

    try {
      await deleteDoc(doc(db, "tests", testId));
      setTests(previous => previous.filter(test => test.id !== testId));
    } catch (err) {
      console.error(err);
      setError("Sınağı silmək mümkün olmadı.");
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setPage("");
    setMode("login");
  };

  if (user && isAdmin) {
    return (
      <div className="app">
        <header>
          <h1>EXAM PRO</h1>
          <p>Admin idarəetmə paneli</p>
        </header>

        <main>
          <h2>Xoş gəlmisən, Admin!</h2>

          <div className="cards">
            <button onClick={() => setPage("Yeni sınaq")}>
              Yeni sınaq yarat
            </button>
            <button onClick={loadTests}>Sınaqları idarə et</button>
            <button onClick={loadStudents}>Şagirdlər</button>
            <button onClick={() => setPage("Nəticələr")}>Nəticələr</button>
            <button onClick={() => setPage("Fənlər")}>Fənlər</button>
          </div>

          {error && <p className="error">{error}</p>}

          {page === "Yeni sınaq" && (
            <section>
              <h3>Yeni sınaq yarat</h3>

              <form className="auth-form" onSubmit={createTest}>
                <input
                  placeholder="Sınağın adı"
                  value={testTitle}
                  onChange={e => setTestTitle(e.target.value)}
                  required
                />

                <select
                  value={testSubject}
                  onChange={e => setTestSubject(e.target.value)}
                >
                  <option>Riyaziyyat</option>
                  <option>Azərbaycan dili</option>
                  <option>İngilis dili</option>
                  <option>Tarix</option>
                  <option>Ədəbiyyat</option>
                  <option>Coğrafiya</option>
                </select>

                <select
                  value={testGrade}
                  onChange={e => setTestGrade(e.target.value)}
                >
                  {Array.from({ length: 11 }, (_, i) => i + 1).map(n => (
                    <option key={n} value={String(n)}>
                      {n}-ci sinif
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min="1"
                  placeholder="Müddət (dəqiqə)"
                  value={testDuration}
                  onChange={e => setTestDuration(e.target.value)}
                  required
                />

                <label>
                  <input
                    type="checkbox"
                    checked={testPublished}
                    onChange={e => setTestPublished(e.target.checked)}
                  />
                  Sınağı şagirdlərə yayımla
                </label>

                <button type="submit">Sınağı yarat</button>
              </form>
            </section>
          )}

          {page === "Sınaqlar" && (
            <section>
              <h3>Yaradılmış sınaqlar</h3>

              <button onClick={() => setPage("Yeni sınaq")}>
                Yeni sınaq yarat
              </button>

              {tests.length === 0 ? (
                <p>Hələ sınaq yaradılmayıb.</p>
              ) : (
                tests.map(test => (
                  <div key={test.id}>
                    <h4>{test.title}</h4>
                    <p>Fənn: {test.subject}</p>
                    <p>Sinif: {test.grade}</p>
                    <p>Müddət: {test.duration} dəqiqə</p>
                    <p>{test.published ? "Yayımlanıb" : "Yayımlanmayıb"}</p>
                    <button onClick={() => removeTest(test.id)}>
                      Sınağı sil
                    </button>
                    <hr />
                  </div>
                ))
              )}
            </section>
          )}

          {page === "Şagirdlər" && (
            <section>
              <h3>Qeydiyyatdan keçən şagirdlər</h3>

              {studentsLoading ? (
                <p>Yüklənir...</p>
              ) : students.length === 0 ? (
                <p>Hələ şagird yoxdur.</p>
              ) : (
                students.map(student => (
                  <div key={student.id}>
                    <p>Ad: {student.name || "—"}</p>
                    <p>Soyad: {student.surname || "—"}</p>
                    <p>Sinif: {student.grade || "—"}</p>
                    <p>E-poçt: {student.email || "—"}</p>
                    <hr />
                  </div>
                ))
              )}
            </section>
          )}

          {page && !["Yeni sınaq", "Sınaqlar", "Şagirdlər"].includes(page) && (
            <section>
              <h3>{page}</h3>
              <p>Bu bölmə növbəti mərhələdə hazırlanacaq.</p>
            </section>
          )}

          <button onClick={handleLogout}>Çıxış</button>
        </main>
      </div>
    );
  }

  if (user) {
    return (
      <div className="app">
        <header>
          <h1>EXAM PRO</h1>
          <p>Şagird kabineti</p>
        </header>

        <main>
          <h2>Xoş gəlmisən, {user.name}!</h2>
          <p>Soyad: {user.surname}</p>
          <p>Sinif: {user.grade}</p>
          <p>E-poçt: {user.email}</p>

          <div className="cards">
            <button onClick={loadPublishedTests}>Sınaqlar</button>
            <button onClick={() => setPage("Fənlər")}>Fənlər</button>
            <button onClick={() => setPage("Nəticələr")}>Nəticələr</button>
          </div>

          {error && <p className="error">{error}</p>}

          {page === "Sınaqlar" && (
            <section>
              <h3>Yayımlanmış sınaqlar</h3>
              {tests.length === 0 ? (
                <p>Hazırda yayımlanmış sınaq yoxdur.</p>
              ) : (
                tests.filter(test => test.grade === user.grade).map(test => (
                  <div key={test.id}>
                    <h4>{test.title}</h4>
                    <p>Fənn: {test.subject}</p>
                    <p>Müddət: {test.duration} dəqiqə</p>
                    <hr />
                  </div>
                ))
              )}
            </section>
          )}

          {page && page !== "Sınaqlar" && (
            <section>
              <h3>{page}</h3>
              <p>Bu bölmə hazırlanır.</p>
            </section>
          )}

          <button onClick={handleLogout}>Çıxış</button>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header>
        <h1>EXAM PRO</h1>
        <p>Gələcəyinə bizimlə hazırlaş!</p>
      </header>

      <main>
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
                  <option key={n} value={String(n)}>
                    {n}-ci sinif
                  </option>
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
            {loading
              ? "Gözləyin..."
              : mode === "register"
              ? "Qeydiyyatdan keç"
              : "Daxil ol"}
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
