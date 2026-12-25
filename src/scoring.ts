import {
  JAMB_ENGLISH_QUESTIONS,
  JAMB_OTHER_QUESTIONS,
  JAMB_SECONDS_PER_QUESTION,
  SSCE_QUESTIONS,
  SSCE_SECONDS_PER_QUESTION,
  gradeFor,
  isEnglish,
} from './exams';
import { getRandomQuestions } from './db';
import { AttemptResult, CbtConfig, Question, SubjectResult } from './types';

/** Draws a random paper for the chosen exam and subjects. */
export async function buildPaper(config: CbtConfig, profileId: number | null = null) {
  const questions: Question[] = [];
  for (const subject of config.subjects) {
    const want =
      config.exam === 'JAMB'
        ? isEnglish(subject)
          ? JAMB_ENGLISH_QUESTIONS
          : JAMB_OTHER_QUESTIONS
        : SSCE_QUESTIONS;
    questions.push(...(await getRandomQuestions(config.exam, subject, want, profileId)));
  }
  const secondsPerQuestion =
    config.exam === 'JAMB' ? JAMB_SECONDS_PER_QUESTION : SSCE_SECONDS_PER_QUESTION;
  return { questions, totalSec: questions.length * secondsPerQuestion };
}

export function computeResult(
  config: CbtConfig,
  questions: Question[],
  answers: (number | null)[],
  durationSec: number
): AttemptResult {
  const bySubject = new Map<string, SubjectResult>();
  let correct = 0;

  questions.forEach((q, i) => {
    const entry = bySubject.get(q.subject) ?? {
      subject: q.subject,
      correct: 0,
      total: 0,
      percent: 0,
    };
    entry.total += 1;
    if (answers[i] === q.answer) {
      entry.correct += 1;
      correct += 1;
    }
    bySubject.set(q.subject, entry);
  });

  const subjects = Array.from(bySubject.values()).map((s) => ({
    ...s,
    percent: s.total === 0 ? 0 : (s.correct / s.total) * 100,
  }));

  let score: number;
  let maxScore: number;
  let grade: string | null = null;

  if (config.exam === 'JAMB') {
    // each subject is worth 100 points, four subjects = 400
    score = Math.round(subjects.reduce((sum, s) => sum + s.percent, 0));
    maxScore = subjects.length * 100;
  } else {
    const percent = questions.length === 0 ? 0 : (correct / questions.length) * 100;
    score = Math.round(percent);
    maxScore = 100;
    grade = gradeFor(percent);
  }

  return {
    exam: config.exam,
    title: config.title,
    score,
    maxScore,
    grade,
    total: questions.length,
    correct,
    durationSec,
    subjects,
    questions,
    answers,
  };
}
