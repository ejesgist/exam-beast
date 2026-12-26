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
    CREATE TABLE IF NOT EXISTS topic_stats (
      profile_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      topic TEXT NOT NULL,
      correct INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (profile_id, subject, topic)
    );
    CREATE TABLE IF NOT EXISTS activity (
      profile_id INTEGER NOT NULL,
      day TEXT NOT NULL,
      PRIMARY KEY (profile_id, day)
    );
    CREATE TABLE IF NOT EXISTS bookmarks (
      profile_id INTEGER NOT NULL,
      qkey TEXT NOT NULL,
      snapshot TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (profile_id, qkey)
    );
    CREATE TABLE IF NOT EXISTS daily_count (
      profile_id INTEGER NOT NULL,
      day TEXT NOT NULL,
      n INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (profile_id, day)
    );
    CREATE TABLE IF NOT EXISTS seen_questions (
      profile_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      qkey TEXT NOT NULL,
      PRIMARY KEY (profile_id, qkey)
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
  const ansCols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(attempt_answers)');
  if (!ansCols.some((c) => c.name === 'snapshot')) {
    await db.execAsync('ALTER TABLE attempt_answers ADD COLUMN snapshot TEXT');
  }
  const qCols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(questions)');
  if (!qCols.some((c) => c.name === 'passage')) {
    await db.execAsync('ALTER TABLE questions ADD COLUMN passage TEXT');
    await db.execAsync('ALTER TABLE questions ADD COLUMN passage_title TEXT');
  }
  if (!qCols.some((c) => c.name === 'image')) {
    await db.execAsync('ALTER TABLE questions ADD COLUMN image TEXT');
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
        (exam, subject, year, topic, question, a, b, c, d, answer, explanation, passage, passage_title, image)
       VALUES ($exam, $subject, $year, $topic, $question, $a, $b, $c, $d, $answer, $explanation, $passage, $passageTitle, $image)`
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
          $passage: (q as any).passage ?? null,
          $passageTitle: (q as any).passageTitle ?? null,
          $image: (q as any).image ?? null,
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
  passage: string | null;
  passage_title: string | null;
  image: string | null;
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
  passage: r.passage,
  passageTitle: r.passage_title,
  image: r.image,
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

const GENERAL = 'General';

/** Topic names for a subject (questions without a topic are grouped as "General"). */
export async function getTopics(subject: string) {
  const db = await getDb();
  const rows = await db.getAllAsync<{ topic: string }>(
    `SELECT DISTINCT COALESCE(NULLIF(TRIM(topic), ''), '${GENERAL}') AS topic
     FROM questions WHERE subject = ?`,
    [bankName(subject)]
  );
  return rows.map((r) => r.topic).sort((a, b) => (a === GENERAL ? 1 : b === GENERAL ? -1 : a.localeCompare(b)));
}

export interface TopicOverview {
  topic: string;
  count: number;
  correct: number;
  total: number;
}

/** Topics of a subject with question counts and this profile's score in each. */
export async function getTopicOverview(subject: string, profileId: number | null): Promise<TopicOverview[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ topic: string; count: number }>(
    `SELECT COALESCE(NULLIF(TRIM(topic), ''), '${GENERAL}') AS topic, COUNT(*) AS count
     FROM questions WHERE subject = ? GROUP BY 1`,
    [bankName(subject)]
  );
  const stats =
    profileId === null
      ? []
      : await db.getAllAsync<{ topic: string; correct: number; total: number }>(
          'SELECT topic, correct, total FROM topic_stats WHERE profile_id = ? AND subject = ?',
          [profileId, subject]
        );
  const map = new Map(stats.map((x) => [x.topic, x]));
  return rows
    .map((r) => ({ topic: r.topic, count: r.count, correct: map.get(r.topic)?.correct ?? 0, total: map.get(r.topic)?.total ?? 0 }))
    .sort((a, b) => (a.topic === GENERAL ? 1 : b.topic === GENERAL ? -1 : a.topic.localeCompare(b.topic)));
}

/** A fresh random set every call. topic = null means all topics mixed. */
const qKey = (q: Question) => `${q.subject}|${q.question}`.slice(0, 300);

/** Questions this profile has already answered, by key. */
async function seenKeys(profileId: number | null, subject: string) {
  if (profileId === null) return new Set<string>();
  const db = await getDb();
  const rows = await db.getAllAsync<{ qkey: string }>(
    'SELECT qkey FROM seen_questions WHERE profile_id = ? AND subject = ?',
    [profileId, subject]
  );
  return new Set(rows.map((r) => r.qkey));
}

function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Fresh questions first (random order); answered ones only come back once the rest are used up. */
function pickFresh(list: Question[], seen: Set<string>, limit: number, exclude: number[] = []) {
  const skip = new Set(exclude);
  const pool = list.filter((q) => !skip.has(q.id));
  const fresh = shuffle(pool.filter((q) => !seen.has(qKey(q))));
  const old = shuffle(pool.filter((q) => seen.has(qKey(q))));
  return fresh.concat(old).slice(0, limit);
}

/** A set of questions for Learn. topic = null means all topics mixed. */
export async function getLearnQuestions(
  exam: ExamId,
  subject: string,
  topic: string | null,
  limit: number,
  exclude: number[] = [],
  profileId: number | null = null
) {
  const db = await getDb();
  const rows =
    topic === null
      ? await db.getAllAsync<QuestionRow>('SELECT * FROM questions WHERE subject = ?', [bankName(subject)])
      : await db.getAllAsync<QuestionRow>(
          `SELECT * FROM questions WHERE subject = ?
           AND COALESCE(NULLIF(TRIM(topic), ''), '${GENERAL}') = ?`,
          [bankName(subject), topic]
        );
  const list = rows.map((r) => ({ ...toQuestion(r), exam, subject }));
  const seen = await seenKeys(profileId, subject);
  let picked = pickFresh(list, seen, limit, exclude);
  // everything already seen this session: start a fresh round
  if (picked.length === 0 && exclude.length) picked = pickFresh(list, seen, limit);
  return picked;
}

/** Random paper questions: ones the profile has not answered yet come first. */
export async function getRandomQuestions(exam: ExamId, subject: string, limit: number, profileId: number | null = null) {
  const db = await getDb();
  const rows = await db.getAllAsync<QuestionRow>('SELECT * FROM questions WHERE subject = ?', [bankName(subject)]);
  const list = rows.map((r) => ({ ...toQuestion(r), exam, subject }));
  return pickFresh(list, await seenKeys(profileId, subject), limit);
}

/** Remembers answered questions so they are not repeated until the whole subject has been covered. */
export async function markSeen(profileId: number, qs: Question[]) {
  if (qs.length === 0) return;
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const q of qs) {
      await db.runAsync('INSERT OR IGNORE INTO seen_questions (profile_id, subject, qkey) VALUES (?, ?, ?)', [
        profileId,
        q.subject,
        qKey(q),
      ]);
    }
    await db.runAsync(
      `INSERT INTO daily_count (profile_id, day, n) VALUES (?, ?, ?)
       ON CONFLICT(profile_id, day) DO UPDATE SET n = n + excluded.n`,
      [profileId, dayKey(new Date()), qs.length]
    );
  });
}

/** Questions this profile answered today (for the daily goal). */
export async function getTodayCount(profileId: number) {
  const db = await getDb();
  const r = await db.getFirstAsync<{ n: number }>('SELECT n FROM daily_count WHERE profile_id = ? AND day = ?', [
    profileId,
    dayKey(new Date()),
  ]);
  return r?.n ?? 0;
}

export interface SubjectCoverage {
  subject: string;
  seen: number;
  total: number;
}

/** How much of each subject's whole question bank this profile has answered. */
export async function getSubjectCoverage(profileId: number): Promise<SubjectCoverage[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ subject: string; seen: number }>(
    'SELECT subject, COUNT(*) AS seen FROM seen_questions WHERE profile_id = ? GROUP BY subject',
    [profileId]
  );
  const out: SubjectCoverage[] = [];
  for (const r of rows) {
    const t = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM questions WHERE subject = ?', [bankName(r.subject)]);
    out.push({ subject: r.subject, seen: r.seen, total: t?.n ?? 0 });
  }
  return out;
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
        `INSERT INTO attempt_answers (attempt_id, question_id, subject, chosen, is_correct, snapshot)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [attemptId, q.id, q.subject, chosen, chosen === q.answer ? 1 : 0, JSON.stringify(q)]
      );
    }
  });
  try {
    await markSeen(
      profileId,
      result.questions.filter((_, i) => result.answers[i] !== null && result.answers[i] !== undefined)
    );
    await recordAnswers(
      profileId,
      result.questions.map((q, i) => ({ q, correct: result.answers[i] === q.answer }))
    );
  } catch {
    // stats are a bonus; never block saving the result
  }
  return attemptId;
}

/** Rebuilds a saved attempt (with every question and your answers) for review. Null if no details were stored. */
export async function getAttemptReview(attempt: AttemptRow, profileId: number): Promise<AttemptResult | null> {
  const db = await getDb();
  // the profile check keeps one student from opening another student's attempt
  const own = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM attempts WHERE id = ? AND profile_id = ?',
    [attempt.id, profileId]
  );
  if (!own) return null;
  const rows = await db.getAllAsync<{ chosen: number | null; snapshot: string | null }>(
    'SELECT chosen, snapshot FROM attempt_answers WHERE attempt_id = ? ORDER BY rowid',
    [attempt.id]
  );
  if (rows.length === 0 || rows.some((r) => !r.snapshot)) return null;
  const questions = rows.map((r) => JSON.parse(r.snapshot as string) as Question);
  const answers = rows.map((r) => r.chosen);
  const bySubject = new Map<string, { correct: number; total: number }>();
  questions.forEach((q, i) => {
    const e = bySubject.get(q.subject) ?? { correct: 0, total: 0 };
    e.total += 1;
    if (answers[i] === q.answer) e.correct += 1;
    bySubject.set(q.subject, e);
  });
  return {
    exam: attempt.exam,
    title: attempt.title,
    score: attempt.score,
    maxScore: attempt.max_score,
    grade: attempt.grade,
    total: attempt.total,
    correct: attempt.correct,
    durationSec: attempt.duration_sec,
    subjects: Array.from(bySubject, ([subject, e]) => ({
      subject,
      correct: e.correct,
      total: e.total,
      percent: e.total === 0 ? 0 : (e.correct / e.total) * 100,
    })),
    questions,
    answers,
  };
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
    await db.runAsync('DELETE FROM topic_stats WHERE profile_id = ?', [profileId]);
    await db.runAsync('DELETE FROM activity WHERE profile_id = ?', [profileId]);
    await db.runAsync('DELETE FROM bookmarks WHERE profile_id = ?', [profileId]);
    await db.runAsync('DELETE FROM seen_questions WHERE profile_id = ?', [profileId]);
    await db.runAsync('DELETE FROM daily_count WHERE profile_id = ?', [profileId]);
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


// ---------- progress, streak, bookmarks (all stored on this phone, per profile) ----------

const topicOf = (q: Question) => (q.topic && q.topic.trim() ? q.topic.trim() : 'General');
const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Records answered questions for a profile: feeds Progress, weak topics and the streak. */
export async function recordAnswers(profileId: number, items: { q: Question; correct: boolean }[]) {
  if (items.length === 0) return;
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const { q, correct } of items) {
      await db.runAsync(
        `INSERT INTO topic_stats (profile_id, subject, topic, correct, total) VALUES (?, ?, ?, ?, 1)
         ON CONFLICT(profile_id, subject, topic)
         DO UPDATE SET correct = correct + excluded.correct, total = total + 1`,
        [profileId, q.subject, topicOf(q), correct ? 1 : 0]
      );
    }
    await db.runAsync('INSERT OR IGNORE INTO activity (profile_id, day) VALUES (?, ?)', [
      profileId,
      dayKey(new Date()),
    ]);
  });
}

export interface SubjectProgress {
  subject: string;
  correct: number;
  total: number;
}
export interface TopicProgress extends SubjectProgress {
  topic: string;
}

export async function getSubjectProgress(profileId: number) {
  const db = await getDb();
  return db.getAllAsync<SubjectProgress>(
    `SELECT subject, SUM(correct) AS correct, SUM(total) AS total
     FROM topic_stats WHERE profile_id = ? GROUP BY subject ORDER BY subject`,
    [profileId]
  );
}

/** Lowest-scoring topics, only counting topics with at least 3 answers. */
export async function getWeakTopics(profileId: number, limit = 8) {
  const db = await getDb();
  return db.getAllAsync<TopicProgress>(
    `SELECT subject, topic, correct, total FROM topic_stats
     WHERE profile_id = ? AND total >= 3
     ORDER BY (1.0 * correct / total) ASC, total DESC LIMIT ?`,
    [profileId, limit]
  );
}

export async function resetProgress(profileId: number) {
  const db = await getDb();
  await db.runAsync('DELETE FROM topic_stats WHERE profile_id = ?', [profileId]);
  await db.runAsync('DELETE FROM seen_questions WHERE profile_id = ?', [profileId]);
  await db.runAsync('DELETE FROM daily_count WHERE profile_id = ?', [profileId]);
}

/** Number of days in a row (ending today or yesterday) with some practice. */
export async function getStreak(profileId: number) {
  const db = await getDb();
  const rows = await db.getAllAsync<{ day: string }>(
    'SELECT day FROM activity WHERE profile_id = ? ORDER BY day DESC LIMIT 400',
    [profileId]
  );
  const days = new Set(rows.map((r) => r.day));
  const cursor = new Date();
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}


export async function getBookmarkKeys(profileId: number) {
  const db = await getDb();
  const rows = await db.getAllAsync<{ qkey: string }>('SELECT qkey FROM bookmarks WHERE profile_id = ?', [profileId]);
  return new Set(rows.map((r) => r.qkey));
}
export const bookmarkKeyOf = qKey;

export async function toggleBookmark(profileId: number, q: Question) {
  const db = await getDb();
  const key = qKey(q);
  const has = await db.getFirstAsync<{ qkey: string }>(
    'SELECT qkey FROM bookmarks WHERE profile_id = ? AND qkey = ?',
    [profileId, key]
  );
  if (has) {
    await db.runAsync('DELETE FROM bookmarks WHERE profile_id = ? AND qkey = ?', [profileId, key]);
    return false;
  }
  await db.runAsync('INSERT INTO bookmarks (profile_id, qkey, snapshot, created_at) VALUES (?, ?, ?, ?)', [
    profileId,
    key,
    JSON.stringify(q),
    new Date().toISOString(),
  ]);
  return true;
}

export async function getBookmarks(profileId: number) {
  const db = await getDb();
  const rows = await db.getAllAsync<{ snapshot: string }>(
    'SELECT snapshot FROM bookmarks WHERE profile_id = ? ORDER BY created_at DESC',
    [profileId]
  );
  return rows.map((r) => JSON.parse(r.snapshot) as Question);
}
