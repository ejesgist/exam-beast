import { ExamId } from './types';

export interface ExamInfo {
  id: ExamId;
  name: string;
  blurb: string;
  color: string;
}

export const EXAMS: Record<ExamId, ExamInfo> = {
  JAMB: {
    id: 'JAMB',
    name: 'JAMB / UTME',
    blurb: '4 subjects, 2 hours, scored out of 400',
    color: '#0F766E',
  },
  WAEC: {
    id: 'WAEC',
    name: 'WAEC (SSCE)',
    blurb: 'One subject at a time, graded A1 to F9',
    color: '#1D4ED8',
  },
  NECO: {
    id: 'NECO',
    name: 'NECO (SSCE)',
    blurb: 'One subject at a time, graded A1 to F9',
    color: '#B45309',
  },
};

export const EXAM_ORDER: ExamId[] = ['JAMB', 'WAEC', 'NECO'];

/*
 * CBT format. Verify against the current official guidelines before release;
 * exam bodies change these from time to time.
 *
 * Time is computed per question so a smaller question bank still feels
 * realistic: JAMB = 120 min / 180 questions, SSCE = 90 min / 50 questions.
 */
export const JAMB_SUBJECT_COUNT = 4;
export const JAMB_ENGLISH_QUESTIONS = 60;
export const JAMB_OTHER_QUESTIONS = 40;
export const JAMB_SECONDS_PER_QUESTION = 40;
export const SSCE_QUESTIONS = 50;
export const SSCE_SECONDS_PER_QUESTION = 108;

export const isEnglish = (subject: string) => /english/i.test(subject);

export function gradeFor(percent: number): string {
  if (percent >= 75) return 'A1';
  if (percent >= 70) return 'B2';
  if (percent >= 65) return 'B3';
  if (percent >= 60) return 'C4';
  if (percent >= 55) return 'C5';
  if (percent >= 50) return 'C6';
  if (percent >= 45) return 'D7';
  if (percent >= 40) return 'E8';
  return 'F9';
}

export const formatTime = (totalSec: number) => {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};
