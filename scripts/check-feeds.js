#!/usr/bin/env node
// Checks feeds/feeds.csv: every feed must belong to a vetted source. Usage: node scripts/check-feeds.js
const fs = require('fs');
const path = require('path');
const zipcodes = require('zipcodes');
const { parseCSV } = require('./csv.js');
const { sourceProblem } = require('./sources.js');
const file = path.join(__dirname, '..', 'feeds', 'feeds.csv');
const HEAD = ['url', 'page', 'name', 'zipcode', 'location', 'category', 'source_domain', 'checked'];
const CATS = ['', 'outdoors', 'sports', 'government', 'church', 'community', 'music', 'arts', 'fair', 'food', 'classes', 'kids', 'fitness', 'tv', 'online', 'other'];
const text = fs.readFileSync(file, 'utf8');
const probs = [];
if (text.split(/\r?\n/)[0].trim() !== HEAD.join(',')) probs.push('header must be exactly: ' + HEAD.join(','));
const seen = new Set();
const host = u => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; } };
parseCSV(text).forEach((r, i) => {
  const n = 'row ' + (i + 2) + ' (' + (r.name || r.url || '?') + ')';
  const d = (r.source_domain || '').toLowerCase();
  if (!/^https:\/\//.test(r.url || '')) probs.push(n + ': url must start with https://');
  if (seen.has(r.url)) probs.push(n + ': duplicate url'); seen.add(r.url);
  const sp = sourceProblem('https://' + d + '/'); if (sp) probs.push(n + ': source_domain ' + sp);
  const h = host(r.url);
  if (!(h === d || h.endsWith('.' + d) || d.endsWith('.' + h) || h === 'calendar.google.com')) probs.push(n + ': feed address ' + h + ' is not on ' + d + ' (Google Calendar feeds are fine)');
  if (/\/calendar\/\d+\.ics$|localist/i.test(r.url || '')) probs.push(n + ': Localist calendar feed: its terms forbid reuse');
  const pp = sourceProblem(r.page); if (pp) probs.push(n + ': page ' + pp);
  if (!zipcodes.lookup(r.zipcode || '')) probs.push(n + ': unknown ZIP ' + r.zipcode);
  if (!CATS.includes((r.category || '').toLowerCase())) probs.push(n + ': category must be blank or one of ' + CATS.slice(1).join('/'));
  if (!/^\d{4}-\d\d-\d\d$/.test(r.checked || '')) probs.push(n + ': checked must be YYYY-MM-DD');
});
if (probs.length) { console.log(probs.length + ' problem(s):\n' + probs.join('\n')); process.exit(1); }
console.log('OK: ' + seen.size + ' feeds');
