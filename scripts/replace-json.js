// Replace-or-add import: node scripts/replace-json.js <folder>
// Questions that already exist (same subject + text) get new options/answer/explanation/topic; new ones are added.
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const file = path.join(__dirname, '..', 'src', 'data', 'questions.json');
const bank = JSON.parse(fs.readFileSync(file, 'utf8'));
let seed = 555555557;
const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const UNSAFE = /above|below|both|neither|none of|all of|any of|option [a-d]\b|\b[a-d]\s*(and|&|,|or)\s*[a-d]\b|\b[ivx]+\s*(and|&|,|or)\s*[ivx]+\b|\bonly\s+[ivx]+\b|^\s*[ivx]+\s*[,&]/i;
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const SUBJ = { 'English Language': 'Use of English', 'English': 'Use of English' };
const idx = new Map(bank.questions.map((q, i) => [q.subject + '|' + norm(q.question), i]));
let replaced = 0, added = 0, skip = 0, same = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json') && !/log/.test(x) || x === 'biology.json').sort()) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const list = Array.isArray(data) ? data : data.questions;
  const addNew = !/adapted/.test(f);
  const fileSubject = Array.isArray(data) ? 'Biology' : data.subject;
  for (const q of list) {
    const subject = SUBJ[q.subject || fileSubject] || q.subject || SUBJ[fileSubject] || fileSubject;
    const text = String(q.question || '').trim();
    const opts = ['A', 'B', 'C', 'D'].map((k) => String(q.options?.[k] ?? '').trim());
    const ans = 'ABCD'.indexOf(String(q.answer).trim().toUpperCase());
    if (!text || opts.some((o) => !o) || ans < 0) { skip++; continue; }
    let options = opts, answer = ans;
    if (!opts.some((o) => UNSAFE.test(o)) && !/option [a-d]\b/i.test(q.explanation || '')) {
      const order = [0, 1, 2, 3];
      for (let i = 3; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      options = order.map((i) => opts[i]); answer = order.indexOf(ans);
    }
    const key = subject + '|' + norm(text);
    if (idx.has(key)) {
      const e = bank.questions[idx.get(key)];
      e.options = options; e.answer = answer;
      if (q.explanation) e.explanation = q.explanation;
      if (q.topic) e.topic = q.topic;
      replaced++;
    } else if (addNew) {
      const o = { exam: 'ALL', subject, year: null, topic: q.topic || null, question: text, options, answer, explanation: q.explanation || null };
      idx.set(key, bank.questions.length); bank.questions.push(o); added++;
    }
  }
}
bank.version = Date.now();
fs.writeFileSync(file, JSON.stringify(bank));
console.log({ replaced, added, skip, total: bank.questions.length });
