#!/usr/bin/env node
/*
 * Converts a CSV of past questions into src/data/questions.json.
 *
 * Usage:  node scripts/import-csv.js path/to/questions.csv
 *
 * Required header columns (case-insensitive, any order):
 *   exam, subject, year, topic, question, optionA, optionB, optionC, optionD, answer, explanation
 *
 *   exam   = JAMB | WAEC | NECO
 *   answer = A, B, C or D
 *   year   = e.g. 2019 (leave empty if unknown)
 *
 * Wrap any field that contains commas or line breaks in double quotes.
 * Each run bumps the "version", so the app reloads its question bank on next launch.
 */
const fs = require('fs');
const path = require('path');

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

const input = process.argv[2];
if (!input) {
  console.error('Usage: node scripts/import-csv.js path/to/questions.csv');
  process.exit(1);
}

const rows = parseCsv(fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, ''));
const header = rows.shift().map((h) => h.trim().toLowerCase());
const col = (name) => header.indexOf(name.toLowerCase());
const required = ['exam', 'subject', 'question', 'optionA', 'optionB', 'optionC', 'optionD', 'answer'];
for (const name of required) {
  if (col(name) === -1) {
    console.error(`Missing column: ${name}`);
    process.exit(1);
  }
}

const EXAMS = ['JAMB', 'WAEC', 'NECO'];
const catalog = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'src', 'data', 'subjects.json'), 'utf8')
);
const KNOWN = {
  JAMB: new Set(catalog.jamb),
  SSCE: new Set(catalog.ssce.flatMap((g) => g.subjects)),
};
const warned = new Set();
const questions = [];
const problems = [];

rows.forEach((r, i) => {
  const get = (name) => (col(name) === -1 ? '' : (r[col(name)] || '').trim());
  const line = i + 2;
  const exam = get('exam').toUpperCase();
  const answer = 'ABCD'.indexOf(get('answer').toUpperCase());
  const options = ['optionA', 'optionB', 'optionC', 'optionD'].map(get);

  if (!EXAMS.includes(exam)) return problems.push(`Line ${line}: exam must be JAMB, WAEC or NECO`);
  if (!get('subject') || !get('question')) return problems.push(`Line ${line}: subject and question are required`);
  if (options.some((o) => !o)) return problems.push(`Line ${line}: all four options are required`);
  if (answer === -1) return problems.push(`Line ${line}: answer must be A, B, C or D`);

  const known = exam === 'JAMB' ? KNOWN.JAMB : KNOWN.SSCE;
  if (!known.has(get('subject')) && !warned.has(exam + get('subject'))) {
    warned.add(exam + get('subject'));
    console.warn(
      `Warning: ${exam} subject "${get('subject')}" is not in src/data/subjects.json, ` +
        'so it will not appear in the app lists. Check the spelling.'
    );
  }

  const year = parseInt(get('year'), 10);
  questions.push({
    exam,
    subject: get('subject'),
    year: Number.isNaN(year) ? null : year,
    topic: get('topic') || null,
    question: get('question'),
    options,
    answer,
    explanation: get('explanation') || null,
  });
});

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} row(s) skipped.`);
}

const out = path.join(__dirname, '..', 'src', 'data', 'questions.json');
fs.writeFileSync(out, JSON.stringify({ version: Date.now(), questions }, null, 1));
console.log(`Wrote ${questions.length} questions to ${out}`);
