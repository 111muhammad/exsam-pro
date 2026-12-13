export interface User {
  uid?: string;
  id?: string;
  name: string;
  surname: string;
  grade: string;
  email: string;
}

export interface ExamTest {
  id: string;
  title: string;
  subject: string;
  grade: string;
  duration: number;
  published: boolean;
}

export interface Question {
  id: string;
  question: string;
  options: Record<string, string>;
}

export interface ExamResult {
  id: string;
  userId: string;
  studentName: string;
  testId: string;
  testTitle: string;
  subject: string;
  questionIds: string[];
  answers: Record<string, string>;
  totalQuestions: number;
  status: "pending" | "graded";
  correctAnswers?: number;
  wrongAnswers?: number;
  percentage?: number;
}
