import * as SQLite from 'expo-sqlite';
import seedData from './data/questions.json';
import { appNames, bankName } from './data/subjectAliases';
import { AttemptResult, AttemptRow, ExamId, Profile, Question } from './types';

interface SeedQuestion {
  exam: string;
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
    CREATE TABLE IF NOT EXISTS profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      pin TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER,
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
  // databases created before profiles existed do not have this column yet
  const cols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(attempts)');
  if (!cols.some((c) => c.name === 'profile_id')) {
    await db.execAsync('ALTER TABLE attempts ADD COLUMN profile_id INTEGER');
  }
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
  exam: string;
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
  exam: r.exam as ExamId,
  subject: r.subject,
  year: r.year,
  topic: r.topic,
  question: r.question,
  options: [r.a, r.b, r.c, r.d],
  answer: r.answer,
  explanation: r.explanation,
});

/** Question counts per app subject name. The bank is shared by JAMB, WAEC and NECO. */
export async function getSubjects(_exam: ExamId) {
  const db = await getDb();
  const rows = await db.getAllAsync<{ subject: string; n: number }>(
    'SELECT subject, COUNT(*) AS n FROM questions GROUP BY subject ORDER BY subject'
  );
  return rows.flatMap((r) => appNames(r.subject).map((subject) => ({ subject, n: r.n })));
}

export async function getQuestions(exam: ExamId, subject: string) {
  const db = await getDb();
  const rows = await db.getAllAsync<QuestionRow>(
    'SELECT * FROM questions WHERE subject = ? ORDER BY id',
    [bankName(subject)]
  );
  // keep the exam the student chose, whatever the bank's own label is
  return rows.map((r) => ({ ...toQuestion(r), exam, subject }));
}

export async function getRandomQuestions(exam: ExamId, subject: string, limit: number) {
  const db = await getDb();
  const rows = await db.getAllAsync<QuestionRow>(
    'SELECT * FROM questions WHERE subject = ? ORDER BY RANDOM() LIMIT ?',
    [bankName(subject), limit]
  );
  return rows.map((r) => ({ ...toQuestion(r), exam, subject }));
}

export async function saveAttempt(result: AttemptResult, profileId: number) {
  const db = await getDb();
  let attemptId = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      `INSERT INTO attempts
        (profile_id, exam, title, score, max_score, grade, total, correct, duration_sec, taken_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        profileId,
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

/** Only ever returns the given profile's own attempts. */
export async function getAttempts(profileId: number) {
  const db = await getDb();
  return db.getAllAsync<AttemptRow>(
    'SELECT * FROM attempts WHERE profile_id = ? ORDER BY id DESC LIMIT 100',
    [profileId]
  );
}

export async function clearHistory(profileId: number) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'DELETE FROM attempt_answers WHERE attempt_id IN (SELECT id FROM attempts WHERE profile_id = ?)',
      [profileId]
    );
    await db.runAsync('DELETE FROM attempts WHERE profile_id = ?', [profileId]);
  });
}

// ---------- student profiles (stored only on this phone) ----------

export async function listProfiles(): Promise<Profile[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: number; name: string; has_pin: number }>(
    'SELECT id, name, (pin IS NOT NULL) AS has_pin FROM profiles ORDER BY name COLLATE NOCASE'
  );
  return rows.map((r) => ({ id: r.id, name: r.name, hasPin: r.has_pin === 1 }));
}

export async function createProfile(name: string, hashedPin: string | null): Promise<Profile> {
  const db = await getDb();
  const res = await db.runAsync('INSERT INTO profiles (name, pin, created_at) VALUES (?, ?, ?)', [
    name,
    hashedPin,
    new Date().toISOString(),
  ]);
  return { id: res.lastInsertRowId, name, hasPin: hashedPin !== null };
}

export async function getProfilePin(profileId: number): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ pin: string | null }>('SELECT pin FROM profiles WHERE id = ?', [
    profileId,
  ]);
  return row?.pin ?? null;
}

/** Deletes the profile together with all of its scores. */
export async function deleteProfile(profileId: number) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'DELETE FROM attempt_answers WHERE attempt_id IN (SELECT id FROM attempts WHERE profile_id = ?)',
      [profileId]
    );
    await db.runAsync('DELETE FROM attempts WHERE profile_id = ?', [profileId]);
    await db.runAsync('DELETE FROM meta WHERE key = ?', [`last_course:${profileId}`]);
    await db.runAsync('DELETE FROM profiles WHERE id = ?', [profileId]);
  });
}

export async function getMeta(key: string) {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setMeta(key: string, value: string) {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [key, value]);
}
