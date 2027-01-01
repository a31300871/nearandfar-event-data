#!/usr/bin/env node
// Checks a CSV before it goes in events/. Usage: node scripts/check.js <file.csv> [STATE]
// Exits non-zero (and lists the problems) if any row would be skipped or looks wrong.
const fs = require('fs');
const zipcodes = require('zipcodes');
const { parseCSV } = require('./csv.js');
const { sourceProblem } = require('./sources.js');
const CATS = ['outdoors','sports','government','church','community','music','arts','fair','food','classes','kids','fitness','tv','online','other'];
const HEAD = ['name','location','date','time','price','contact','category','zipcode','event_website','description'];
const [file, want] = process.argv.slice(2);
if (!file) { console.error('usage: check.js <file.csv> [STATE]'); process.exit(2); }
const text = fs.readFileSync(file, 'utf8');
const head = text.split(/\r?\n/)[0].split(',').map(h => h.trim().toLowerCase());
const probs = [];
if (head.join(',') !== HEAD.join(',')) probs.push('header must be exactly: ' + HEAD.join(','));
const rows = parseCSV(text);
const today = new Date().toISOString().slice(0, 10);
const seen = new Set();
// rows already in other files (events/ and imported-before/) are flagged so nothing is posted twice
const path = require('path');
const root = path.join(__dirname, '..');
const prior = new Set();
(function walk(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) { const p = path.join(d, f);
  if (fs.statSync(p).isDirectory()) walk(p); else if (/\.csv$/i.test(f) && path.resolve(p) !== path.resolve(file))
    for (const r of parseCSV(fs.readFileSync(p, 'utf8'))) prior.add((r.name + '|' + r.date + '|' + r.location).toLowerCase()); } })(path.join(root, 'events'));
(function walk(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) { const p = path.join(d, f);
  if (/\.csv$/i.test(f)) for (const r of parseCSV(fs.readFileSync(p, 'utf8'))) prior.add((r.name + '|' + r.date + '|' + r.location).toLowerCase()); } })(path.join(root, 'imported-before'));
rows.forEach((r, i) => {
  const n = 'row ' + (i + 2) + ' (' + (r.name || '?') + ')';
  if (!r.name) probs.push(n + ': no name');
  if (!r.location) probs.push(n + ': no location');
  if (!/^\d{4}-\d\d-\d\d$/.test(r.date || '')) probs.push(n + ': date must be YYYY-MM-DD');
  else if (r.date < today) probs.push(n + ': date is in the past');
  const z = zipcodes.lookup(r.zipcode || '');
  if (!z) probs.push(n + ': unknown ZIP ' + r.zipcode);
  else if (want && z.state !== want.toUpperCase()) probs.push(n + ': ZIP ' + r.zipcode + ' is in ' + z.state + ', not ' + want);
  if (!CATS.includes((r.category || '').toLowerCase())) probs.push(n + ': category must be one of ' + CATS.join('/'));
  const sp = sourceProblem(r.event_website); if (sp) probs.push(n + ': event_website ' + sp);
  const k = (r.name + '|' + r.date + '|' + r.location).toLowerCase();
  if (seen.has(k)) probs.push(n + ': duplicate row'); else if (prior.has(k)) probs.push(n + ': already posted in an earlier file'); seen.add(k);
});
if (probs.length) { console.log(probs.length + ' problem(s):\n' + probs.join('\n')); process.exit(1); }
console.log('OK: ' + rows.length + ' events');
