import type { Course } from './data/courses';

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
  image?: string | null;
  passage?: string | null;
  passageTitle?: string | null;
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

export interface Profile {
  id: number;
  name: string;
  hasPin: boolean;
}

/** Who is using the app right now. Guests never have anything saved. */
export type User = { kind: 'profile'; id: number; name: string } | { kind: 'guest' };

export type Route =
  | { name: 'profiles' }
  | { name: 'newProfile' }
  | { name: 'pin'; profile: Profile }
  | { name: 'home' }
  | { name: 'exam'; exam: ExamId }
  | { name: 'jambCourses' }
  | { name: 'jambCourse'; course: Course }
  | { name: 'learn'; exam: ExamId; subject: string; topic?: string | null; limit?: number }
  | { name: 'progress' }
  | { name: 'bookmarks' }
  | { name: 'daily' }
  | { name: 'practice' }
  | { name: 'settings' }
  | { name: 'howCbt' }
  | { name: 'cbt'; config: CbtConfig; questions: Question[]; totalSec: number }
  | { name: 'result'; result: AttemptResult; saved: boolean }
  | { name: 'history' }
  | { name: 'attempt'; attempt: AttemptRow }
  | { name: 'about' }
  | { name: 'contact' }
  | { name: 'privacy' };
