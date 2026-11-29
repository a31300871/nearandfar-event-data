#!/usr/bin/env node
// Checks a help-directory CSV before it goes in help/<kind>/. Usage: node scripts/check-help.js <file.csv> [STATE]
const fs = require('fs');
const path = require('path');
const zipcodes = require('zipcodes');
const { parseCSV } = require('./csv.js');
const HEAD = ['name', 'address', 'zipcode', 'phone', 'website', 'kind'];
const [file, want] = process.argv.slice(2);
if (!file) { console.error('usage: check-help.js <file.csv> [STATE]'); process.exit(2); }
const text = fs.readFileSync(file, 'utf8');
const head = text.split(/\r?\n/)[0].split(',').map(h => h.trim().toLowerCase());
const probs = [];
if (head.join(',') !== HEAD.join(',')) probs.push('header must be exactly: ' + HEAD.join(','));
if (!/help\/(shelter|clinic|mental|essentials|food)\//.test(file.replace(/\\/g, '/'))) probs.push('file must be under help/shelter, help/clinic, help/mental, help/essentials or help/food');
const prior = new Set();
const dir = path.dirname(path.resolve(file));
for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (/\.csv$/i.test(f) && p !== path.resolve(file)) for (const r of parseCSV(fs.readFileSync(p, 'utf8'))) prior.add((r.name + '|' + r.zipcode).toLowerCase()); }
const seen = new Set();
parseCSV(text).forEach((r, i) => {
  const n = 'row ' + (i + 2) + ' (' + (r.name || '?') + ')';
  if (!r.name) probs.push(n + ': no name');
  if (!r.address) probs.push(n + ': no address');
  const z = zipcodes.lookup(r.zipcode || '');
  if (!z) probs.push(n + ': unknown ZIP ' + r.zipcode);
  else if (want && z.state !== want.toUpperCase()) probs.push(n + ': ZIP ' + r.zipcode + ' is in ' + z.state + ', not ' + want);
  if (!r.phone && !r.website) probs.push(n + ': needs a phone or a website');
  if (r.website && !/^https?:\/\//.test(r.website)) probs.push(n + ': website must start with http');
  if (!r.kind || r.kind.length > 40) probs.push(n + ': kind is a short label (40 characters max)');
  const k = (r.name + '|' + r.zipcode).toLowerCase();
  if (seen.has(k)) probs.push(n + ': duplicate row'); else if (prior.has(k)) probs.push(n + ': already listed in another file'); seen.add(k);
});
if (probs.length) { console.log(probs.length + ' problem(s):\n' + probs.slice(0, 200).join('\n')); process.exit(1); }
console.log('OK: ' + parseCSV(text).length + ' places');
