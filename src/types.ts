export type ExamId = 'JAMB' | 'WAEC' | 'NECO';

export interface Question {
  id: number;
  exam: ExamId;
  subject: string;
  year: number | null;
  topic: string | null;
  question: string;
  options: string[];
  /** index of the correct option, 0 = A */
  answer: number;
  explanation: string | null;
}

export interface CbtConfig {
  exam: ExamId;
  subjects: string[];
  title: string;
}

export interface SubjectResult {
  subject: string;
  correct: number;
  total: number;
  percent: number;
}

export interface AttemptResult {
  exam: ExamId;
  title: string;
  score: number;
  maxScore: number;
  grade: string | null;
  total: number;
  correct: number;
  durationSec: number;
  subjects: SubjectResult[];
  questions: Question[];
  answers: (number | null)[];
}

export interface AttemptRow {
  id: number;
  exam: ExamId;
  title: string;
  score: number;
  max_score: number;
  grade: string | null;
  total: number;
  correct: number;
  duration_sec: number;
  taken_at: string;
}

export type Route =
  | { name: 'home' }
  | { name: 'exam'; exam: ExamId }
  | { name: 'learn'; exam: ExamId; subject: string }
  | { name: 'cbt'; config: CbtConfig; questions: Question[]; totalSec: number }
  | { name: 'result'; result: AttemptResult }
  | { name: 'history' };
