// Transforme le JSON de Playwright en rapport Markdown lisible : node scripts/ui-audit-report.mjs [fichier.json]
import fs from 'node:fs';

const file = process.argv[2] ?? 'test-results/report.json';
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const strip = (s = '') => s.replace(/\u001b\[[0-9;]*m/g, '');
const rows = [];

function walk(suite, path = []) {
  const here = suite.title && !/\.(ts|js)$/.test(suite.title) ? [...path, suite.title] : path;
  for (const spec of suite.specs ?? []) {
    const results = (spec.tests ?? []).flatMap((t) => t.results ?? []);
    const errors = results.flatMap((r) => (r.errors ?? []).map((e) => strip(e.message ?? '')));
    const notes = (spec.tests ?? []).flatMap((t) => t.annotations ?? []).map((a) => `${a.type}: ${a.description ?? ''}`);
    rows.push({ group: here.join(' › ') || 'Général', title: spec.title, ok: spec.ok, errors, notes });
  }
  for (const child of suite.suites ?? []) walk(child, here);
}
for (const s of data.suites ?? []) walk(s);

const failed = rows.filter((r) => !r.ok);
const passed = rows.filter((r) => r.ok);
const out = [];
out.push('# Rapport d\'audit UI');
out.push('');
out.push(`- Site testé : ${process.env.BASE_URL ?? '(voir BASE_URL)'}`);
out.push(`- Date : ${new Date().toISOString()}`);
out.push(`- **Réussis : ${passed.length} · Échecs : ${failed.length} · Total : ${rows.length}**`);
out.push('');

if (failed.length) {
  out.push(`## ❌ Échecs (${failed.length})`);
  const byGroup = new Map();
  for (const r of failed) byGroup.set(r.group, [...(byGroup.get(r.group) ?? []), r]);
  for (const [group, list] of byGroup) {
    out.push('', `### ${group}`);
    for (const r of list) {
      out.push(`- **${r.title}**`);
      const uniq = [...new Set(r.errors.map((e) => e.split('\n').filter(Boolean).slice(0, 3).join(' ').slice(0, 450)))];
      for (const e of uniq.slice(0, 6)) out.push(`  - ${e}`);
    }
  }
  out.push('');
}

out.push(`## ✅ Réussis (${passed.length})`);
for (const r of passed) out.push(`- ${r.group} — ${r.title}${r.notes.length ? ` _(${r.notes.join(', ')})_` : ''}`);

fs.writeFileSync('ui-audit-report.md', out.join('\n') + '\n');
console.log(`Rapport écrit dans ui-audit-report.md (${passed.length} réussis, ${failed.length} échecs)`);
