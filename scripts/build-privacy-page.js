#!/usr/bin/env node
/*
 * Builds docs/privacy-policy.html from src/data/legal.json, so the policy shown
 * in the app and the public web page (needed by Google Play) always match.
 *
 * Usage: node scripts/build-privacy-page.js
 * Then publish /docs with GitHub Pages (repo Settings > Pages > main /docs).
 */
const fs = require('fs');
const path = require('path');

const legal = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'data', 'legal.json'), 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const sections = legal.privacy
  .map(
    (s) =>
      `<h2>${esc(s.title)}</h2>\n` + s.body.map((p) => `<p>${esc(p)}</p>`).join('\n')
  )
  .join('\n');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(legal.appName)} Privacy Policy</title>
<style>
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height: 1.6;
         max-width: 720px; margin: 0 auto; padding: 24px 16px; color: #111827; }
  h1 { color: #064E3B; margin-bottom: 4px; }
  h2 { color: #064E3B; margin-top: 28px; font-size: 1.15rem; }
  .date { color: #6B7280; margin-top: 0; }
</style>
</head>
<body>
<h1>${esc(legal.appName)} Privacy Policy</h1>
<p class="date">Effective date: ${esc(legal.effectiveDate)}</p>
${sections}
</body>
</html>
`;

const outDir = path.join(__dirname, '..', 'docs');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'privacy-policy.html'), html);
console.log('Wrote docs/privacy-policy.html');
