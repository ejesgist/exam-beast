#!/usr/bin/env node
// Builds docs/terms.html (Terms of Service for Google Play). Usage: node scripts/build-terms-page.js
const fs = require('fs');
const path = require('path');
const legal = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'data', 'legal.json'), 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const terms = [
  ['Acceptance', [`By installing or using ${legal.appName} you agree to these Terms. If you do not agree, please do not use the app.`]],
  ['What the app is', [`${legal.appName} is an independent study app with practice questions and computer-based test (CBT) practice for JAMB (UTME), WAEC and NECO. It works offline and does not need an account.`]],
  ['Not affiliated with examination bodies', ['Exam Beast is not affiliated with, endorsed by, sponsored by, or officially connected with JAMB, WAEC or NECO. Their names, trademarks and logos belong to their owners and are used only for identification. For official information, registration and results, please use the official websites of those bodies.']],
  ['Study material only', ['Questions, answers, explanations, scores and grades are provided to help you practise. We work to keep them accurate, but we do not guarantee that they are error-free, complete or the same as any real examination, and we do not promise any exam result. Always confirm important details, such as subject combinations and exam formats, with the official bodies.']],
  ['Your use of the app', ['You may use the app for personal, non-commercial study. Please do not copy, resell, reverse-engineer or redistribute the app or its content, or use it in a way that breaks the law or harms others.']],
  ['Ads', ['The app may show ads provided by Google AdMob. Please do not tap ads by mistake or on purpose to help the app, and do not try to manipulate ads. See the Privacy Policy for how ads use data.']],
  ['Your data', ['Your profiles, scores and settings stay on your phone. If you uninstall the app or clear its data, they are deleted. See the Privacy Policy for details.']],
  ['Ownership', [`The app, its design and its content belong to ${legal.publisher} or its licensors, except for third-party names and marks noted above.`]],
  ['No warranty and limit of liability', ['The app is provided "as is" and "as available". To the fullest extent allowed by law, we are not liable for any loss or damage arising from your use of the app or from relying on its content, including exam results or decisions about your studies.']],
  ['Changes', ['We may update the app and these Terms from time to time. Continued use after an update means you accept the new Terms. The effective date is shown at the top of this page.']],
  ['Governing law', ['These Terms are governed by the laws of the Federal Republic of Nigeria, without affecting any consumer rights you have under the law of the place where you live.']],
  ['Contact', [`${legal.publisher}`, `Email: ${legal.email}`, `WhatsApp: ${legal.whatsappDisplay}`]],
];

const sections = terms.map(([t, b]) => `<h2>${esc(t)}</h2>\n` + b.map((p) => `<p>${esc(p)}</p>`).join('\n')).join('\n');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(legal.appName)} Terms of Service</title>
<style>
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height: 1.6;
         max-width: 720px; margin: 0 auto; padding: 24px 16px; color: #111827; }
  h1 { color: #064E3B; margin-bottom: 4px; }
  h2 { color: #064E3B; margin-top: 28px; font-size: 1.15rem; }
  .date { color: #6B7280; margin-top: 0; }
</style>
</head>
<body>
<h1>${esc(legal.appName)} Terms of Service</h1>
<p class="date">Effective date: ${esc(legal.effectiveDate)}</p>
${sections}
</body>
</html>
`;
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'terms.html'), html);
console.log('Wrote docs/terms.html');
