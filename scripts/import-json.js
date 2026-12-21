#!/usr/bin/env node
/*
 * Builds src/data/questions.json from a folder of per-subject JSON files:
 *   { "subject": "Biology", "questions": [ { question, options:{A,B,C,D}, answer:"B", explanation, topic } ] }
 *
 * Usage: node scripts/import-json.js path/to/folder
 *
 * - Drops exact duplicate questions (same subject + same question text).
 * - Re-balances answer letters by shuffling the options of each question with a fixed seed,
 *   except where an option refers to others ("All of the above", "Both A and B", ...).
 * - Questions are stored once (exam = "ALL") and shared by JAMB, WAEC and NECO.
 *   App subject names are mapped to bank names in src/data/subjectAliases.ts.
 */
const fs = require('fs');
const path = require('path');

const dir = process.argv[2];
if (!dir) {
  console.error('Usage: node scripts/import-json.js path/to/folder');
  process.exit(1);
}

let seed = 123456789;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const UNSAFE = /above|below|both|neither|none of|all of|any of|option [a-d]\b|\b[a-d]\s*(and|&|,|or)\s*[a-d]\b|\b[ivx]+\s*(and|&|,|or)\s*[ivx]+\b|\bonly\s+[ivx]+\b|^\s*[ivx]+\s*[,&]/i;

const out = [];
let dups = 0, shuffled = 0, kept = 0, skipped = 0;
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  const seen = new Set();
  for (const q of data.questions) {
    const text = String(q.question || '').trim();
    const opts = ['A', 'B', 'C', 'D'].map((k) => String(q.options?.[k] ?? '').trim());
    const ans = 'ABCD'.indexOf(String(q.answer).trim().toUpperCase());
    if (!text || opts.some((o) => !o) || ans === -1) { skipped++; continue; }
    const key = text.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(key)) { dups++; continue; }
    seen.add(key);

    let options = opts, answer = ans;
    const unsafe = opts.some((o) => UNSAFE.test(o)) || /option [a-d]\b/i.test(q.explanation || '');
    if (!unsafe) {
      const order = [0, 1, 2, 3];
      for (let i = 3; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      options = order.map((i) => opts[i]);
      answer = order.indexOf(ans);
      shuffled++;
    } else kept++;

    out.push({
      exam: 'ALL',
      subject: String(data.subject).trim(),
      year: null,
      topic: q.topic ? String(q.topic).trim() : null,
      question: text,
      options,
      answer,
      explanation: q.explanation ? String(q.explanation).trim() : null,
    });
  }
}
const dest = path.join(__dirname, '..', 'src', 'data', 'questions.json');
fs.writeFileSync(dest, JSON.stringify({ version: Date.now(), questions: out }));
console.log(`Wrote ${out.length} questions (${shuffled} shuffled, ${kept} kept in order, ${dups} duplicates dropped, ${skipped} invalid skipped).`);
