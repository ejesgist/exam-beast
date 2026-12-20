import * as SQLite from 'expo-sqlite';
import seedData from './data/questions.json';
import { AttemptResult, AttemptRow, ExamId, Question } from './types';

interface SeedQuestion {
  exam: ExamId;
  subject: string;
  year: number | null;
  topic: string | null;
  question: string;
  options: string[];
  answer: number;
  explanation: string | null;
}
interface SeedFile {
  version: number;
  questions: SeedQuestion[];
}

const seed = seedData as SeedFile;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = open().catch((e) => {
      dbPromise = null;
      throw e;
    });
  }
  return dbPromise;
}

async function open() {
  const db = await SQLite.openDatabaseAsync('examprep.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam TEXT NOT NULL,
      subject TEXT NOT NULL,
      year INTEGER,
      topic TEXT,
      question TEXT NOT NULL,
      a TEXT NOT NULL, b TEXT NOT NULL, c TEXT NOT NULL, d TEXT NOT NULL,
      answer INTEGER NOT NULL,
      explanation TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_questions_exam_subject ON questions (exam, subject);
    CREATE TABLE IF NOT EXISTS attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam TEXT NOT NULL,
      title TEXT NOT NULL,
      score REAL NOT NULL,
      max_score REAL NOT NULL,
      grade TEXT,
      total INTEGER NOT NULL,
      correct INTEGER NOT NULL,
      duration_sec INTEGER NOT NULL,
      taken_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempt_answers (
      attempt_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      chosen INTEGER,
      is_correct INTEGER NOT NULL
    );
  `);
  await seedIfNeeded(db);
  return db;
}

/** Loads the bundled question bank into SQLite whenever its version changes. */
async function seedIfNeeded(db: SQLite.SQLiteDatabase) {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM meta WHERE key = ?',
    ['seed_version']
  );
  if (row && row.value === String(seed.version)) return;

  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM questions');
    const stmt = await db.prepareAsync(
      `INSERT INTO questions
        (exam, subject, year, topic, question, a, b, c, d, answer, explanation)
       VALUES ($exam, $subject, $year, $topic, $question, $a, $b, $c, $d, $answer, $explanation)`
    );
    try {
      for (const q of seed.questions) {
        await stmt.executeAsync({
          $exam: q.exam,
          $subject: q.subject,
          $year: q.year,
          $topic: q.topic,
          $question: q.question,
          $a: q.options[0],
          $b: q.options[1],
          $c: q.options[2],
          $d: q.options[3],
          $answer: q.answer,
          $explanation: q.explanation,
        });
      }
    } finally {
      await stmt.finalizeAsync();
    }
    await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [
      'seed_version',
      String(seed.version),
    ]);
  });
}

interface QuestionRow {
  id: number;
  exam: ExamId;
  subject: string;
  year: number | null;
  topic: string | null;
  question: string;
  a: string;
  b: string;
  c: string;
  d: string;
  answer: number;
  explanation: string | null;
}

const toQuestion = (r: QuestionRow): Question => ({
  id: r.id,
  exam: r.exam,
  subject: r.subject,
  year: r.year,
  topic: r.topic,
  question: r.question,
  options: [r.a, r.b, r.c, r.d],
  answer: r.answer,
  explanation: r.explanation,
});

export async function getSubjects(exam: ExamId) {
  const db = await getDb();
  return db.getAllAsync<{ subject: string; n: number }>(
    'SELECT subject, COUNT(*) AS n FROM questions WHERE exam = ? GROUP BY subject ORDER BY subject',
    [exam]
  );
}

export async function getQuestions(exam: ExamId, subject: string) {
  const db = await getDb();
  const rows = await db.getAllAsync<QuestionRow>(
    'SELECT * FROM questions WHERE exam = ? AND subject = ? ORDER BY year DESC, id',
    [exam, subject]
  );
  return rows.map(toQuestion);
}

export async function getRandomQuestions(exam: ExamId, subject: string, limit: number) {
  const db = await getDb();
  const rows = await db.getAllAsync<QuestionRow>(
    'SELECT * FROM questions WHERE exam = ? AND subject = ? ORDER BY RANDOM() LIMIT ?',
    [exam, subject, limit]
  );
  return rows.map(toQuestion);
}

export async function saveAttempt(result: AttemptResult) {
  const db = await getDb();
  let attemptId = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      `INSERT INTO attempts
        (exam, title, score, max_score, grade, total, correct, duration_sec, taken_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        result.exam,
        result.title,
        result.score,
        result.maxScore,
        result.grade,
        result.total,
        result.correct,
        result.durationSec,
        new Date().toISOString(),
      ]
    );
    attemptId = res.lastInsertRowId;
    for (let i = 0; i < result.questions.length; i++) {
      const q = result.questions[i];
      const chosen = result.answers[i];
      await db.runAsync(
        `INSERT INTO attempt_answers (attempt_id, question_id, subject, chosen, is_correct)
         VALUES (?, ?, ?, ?, ?)`,
        [attemptId, q.id, q.subject, chosen, chosen === q.answer ? 1 : 0]
      );
    }
  });
  return attemptId;
}

export async function getAttempts() {
  const db = await getDb();
  return db.getAllAsync<AttemptRow>('SELECT * FROM attempts ORDER BY id DESC LIMIT 100');
}

export async function clearHistory() {
  const db = await getDb();
  await db.execAsync('DELETE FROM attempt_answers; DELETE FROM attempts;');
}
