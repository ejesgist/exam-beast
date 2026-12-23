// Additive import: node scripts/add-json.js <folder-with-json-files>
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const file = path.join(__dirname, '..', 'src', 'data', 'questions.json');
const bank = JSON.parse(fs.readFileSync(file, 'utf8'));
let seed = 987654321;
const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const UNSAFE = /above|below|both|neither|none of|all of|any of|option [a-d]\b|\b[a-d]\s*(and|&|,|or)\s*[a-d]\b|\b[ivx]+\s*(and|&|,|or)\s*[ivx]+\b|\bonly\s+[ivx]+\b|^\s*[ivx]+\s*[,&]/i;
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const seen = new Set(bank.questions.map((q) => q.subject + '|' + norm(q.question)));
let added = 0, dup = 0, skip = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const subject = data.subject;
  const passages = {};
  for (const q of data.questions) if (q.passageTitle && q.passage && (passages[q.passageTitle] || '').length < q.passage.length) passages[q.passageTitle] = q.passage;
  for (const q of data.questions) {
    const text = String(q.question || '').trim();
    const opts = ['A', 'B', 'C', 'D'].map((k) => String(q.options?.[k] ?? '').trim());
    const ans = 'ABCD'.indexOf(String(q.answer).trim().toUpperCase());
    if (!text || opts.some((o) => !o) || ans < 0) { skip++; continue; }
    const key = subject + '|' + norm(text);
    if (seen.has(key)) { dup++; continue; }
    seen.add(key);
    let options = opts, answer = ans;
    if (!opts.some((o) => UNSAFE.test(o)) && !/option [a-d]\b/i.test(q.explanation || '')) {
      const order = [0, 1, 2, 3];
      for (let i = 3; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      options = order.map((i) => opts[i]); answer = order.indexOf(ans);
    }
    const o = { exam: 'ALL', subject, year: null, topic: q.topic || null, question: text, options, answer, explanation: q.explanation || null };
    if (q.passageTitle && passages[q.passageTitle]) { o.passageTitle = q.passageTitle; o.passage = passages[q.passageTitle]; }
    bank.questions.push(o); added++;
  }
}
bank.version = Date.now();
fs.writeFileSync(file, JSON.stringify(bank));
console.log({ added, dup, skip, total: bank.questions.length });
