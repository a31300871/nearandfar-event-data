#!/usr/bin/env node
// Checks listings/listings.csv (directory listings). Each row must be a business confirmed from its own
// website (see listings/README.md). Usage: node scripts/check-listings.js
const fs = require('fs');
const path = require('path');
const zipcodes = require('zipcodes');
const { parseCSV } = require('./csv.js');
const { sourceProblem } = require('./sources.js');
const file = path.join(__dirname, '..', 'listings', 'listings.csv');
const HEAD = ['name', 'category', 'phone', 'address', 'city', 'zipcode', 'website', 'description', 'source_url', 'checked'];
const CATS = ['restaurant', 'catering', 'food-truck', 'bakery', 'shopping', 'home', 'auto', 'health', 'professional', 'church', 'venue', 'banquet-hall', 'outdoor-venue', 'barn-venue', 'meeting-space', 'florist', 'other'];
const STATE_AREA = { OH: ['216', '220', '234', '283', '326', '330', '380', '419', '436', '440', '513', '567', '614', '740', '937'] };
const TOLL = ['800', '833', '844', '855', '866', '877', '888'];
const text = fs.readFileSync(file, 'utf8');
const probs = [];
if (text.split(/\r?\n/)[0].trim() !== HEAD.join(',')) probs.push('header must be exactly: ' + HEAD.join(','));
const seen = new Set();
parseCSV(text).forEach((r, i) => {
  const n = 'row ' + (i + 2) + ' (' + (r.name || '?') + ')';
  if (!r.name || /\b(services?|repair|sales|supply)\b.*\b(services?|repair|sales|supply)\b/i.test(r.name) && r.name.split(' ').length > 5) probs.push(n + ': name must be the business\'s own name, not a list of keywords');
  if (!CATS.includes(r.category)) probs.push(n + ': category must be one of ' + CATS.join('/'));
  const z = zipcodes.lookup(r.zipcode || '');
  if (!z) probs.push(n + ': unknown ZIP ' + r.zipcode);
  const digits = (r.phone || '').replace(/\D/g, '');
  if (digits.length !== 10) probs.push(n + ': phone must have 10 digits');
  else if (z && STATE_AREA[z.state] && !STATE_AREA[z.state].includes(digits.slice(0, 3)) && !TOLL.includes(digits.slice(0, 3))) probs.push(n + ': phone area code ' + digits.slice(0, 3) + ' is not a ' + z.state + ' area code');
  if (!/^\d{1,6}[A-Za-z]?\s+\S/.test(r.address || '')) probs.push(n + ': address must start with a street number');
  if (!r.city) probs.push(n + ': city is required');
  const sp = sourceProblem(r.website); if (sp) probs.push(n + ': website ' + sp);
  if (r.source_url && r.source_url !== r.website) { const p2 = sourceProblem(r.source_url); if (p2) probs.push(n + ': source_url ' + p2); }
  if (!/^\d{4}-\d\d-\d\d$/.test(r.checked || '')) probs.push(n + ': checked must be YYYY-MM-DD');
  const key = (r.name || '').toLowerCase().replace(/[^a-z0-9]/g, '') + '|' + r.zipcode;
  if (seen.has(key)) probs.push(n + ': duplicate (same name and ZIP)'); seen.add(key);
});
if (probs.length) { console.log(probs.length + ' problem(s):\n' + probs.join('\n')); process.exit(1); }
console.log('OK: ' + seen.size + ' listings');
