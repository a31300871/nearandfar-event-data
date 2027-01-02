#!/usr/bin/env node
// Checks sweeps/sweepstakes.csv (see sweeps/README.md). Usage: node scripts/check-sweeps.js
const fs = require('fs');
const path = require('path');
const { parseCSV } = require('./csv.js');
const file = path.join(__dirname, '..', 'sweeps', 'sweepstakes.csv');
const HEAD = ['id', 'title', 'sponsor', 'prize', 'value', 'ends', 'frequency', 'age', 'eligibility', 'category', 'enter_url', 'rules_url', 'checked'];
const CATS = ['outdoors', 'home', 'cash', 'travel', 'vehicle', 'other'];
const FREQ = ['once', 'daily', 'weekly'];
// listing/aggregator/deal sites, news and social media: never a source for a row
const NOT_SOURCES = /(^|\.)(sweepstakesbible|sweepsadvantage|infinitesweeps|sweepsatlas|online-sweepstakes|contestgirl|slickdeals|freestufftimes|sweepstakesfanatics|sweetiessweeps|sweepstakeslovers|ilovegiveaways|giveawayfrenzy|contestbee|hip2save|thekrazycouponlady|facebook|instagram|twitter|x|tiktok|reddit|youtube|pinterest|linkedin)\.(com|net|org|co)$/i;
const text = fs.readFileSync(file, 'utf8');
const probs = [];
if (text.split(/\r?\n/)[0].trim() !== HEAD.join(',')) probs.push('header must be exactly: ' + HEAD.join(','));
const today = new Date().toISOString().slice(0, 10), far = new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10);
const seen = new Set(), seenEnter = new Set();
const host = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.hostname.toLowerCase().replace(/^www\./, '') : ''; } catch (_) { return ''; } };
parseCSV(text).forEach((r, i) => {
  const n = 'row ' + (i + 2) + ' (' + (r.id || r.title || '?') + ')';
  if (!/^[a-z0-9][a-z0-9-]{2,60}$/.test(r.id || '')) probs.push(n + ': id must be a short lowercase slug');
  if (seen.has(r.id)) probs.push(n + ': duplicate id'); seen.add(r.id);
  for (const f of ['title', 'sponsor', 'prize', 'eligibility']) if (!(r[f] || '').trim()) probs.push(n + ': ' + f + ' is required');
  if ((r.prize || '').length > 140) probs.push(n + ': prize should be one short line (under 140 characters)');
  if ((r.eligibility || '').length > 120) probs.push(n + ': eligibility should be one short line');
  if (r.value && !/^\d{1,9}$/.test(r.value)) probs.push(n + ': value must be digits only, or blank');
  if (!/^\d{4}-\d\d-\d\d$/.test(r.ends || '')) probs.push(n + ': ends must be YYYY-MM-DD');
  else if (r.ends > far) probs.push(n + ': ends is more than a year out; check it');
  if (!FREQ.includes(r.frequency)) probs.push(n + ': frequency must be ' + FREQ.join('/'));
  if (!['18', '21'].includes(r.age)) probs.push(n + ': age must be 18 or 21');
  if (/\bOH\b|Ohio/.test(r.eligibility || '') && /\b(not|excl|except|void)\b[^.]*\b(OH|Ohio)\b/i.test(r.eligibility)) probs.push(n + ': looks closed to Ohio residents; those don\'t qualify');
  if (!CATS.includes(r.category)) probs.push(n + ': category must be ' + CATS.join('/'));
  for (const f of ['enter_url', 'rules_url']) { const h = host(r[f]); if (!h) probs.push(n + ': ' + f + ' must be an https link'); else if (NOT_SOURCES.test(h)) probs.push(n + ': ' + f + ' is a listing, deal or social site (' + h + '); use the sponsor\'s own page'); }
  if (seenEnter.has(r.enter_url)) probs.push(n + ': same entry page as another row'); seenEnter.add(r.enter_url);
  if (!/^\d{4}-\d\d-\d\d$/.test(r.checked || '') || r.checked > today) probs.push(n + ': checked must be a past or today date, YYYY-MM-DD');
});
if (probs.length) { console.log(probs.length + ' problem(s):\n' + probs.join('\n')); process.exit(1); }
console.log('OK: ' + seen.size + ' sweepstakes');
