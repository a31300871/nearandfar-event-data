// Reads sources/allowed.csv and sources/blocked.csv and checks a link against them.
const fs = require('fs');
const path = require('path');
const { parseCSV } = require('./csv.js');
const dir = path.join(__dirname, '..', 'sources');
const load = f => parseCSV(fs.readFileSync(path.join(dir, f), 'utf8')).map(r => (r.domain || '').trim().toLowerCase()).filter(Boolean);
const allowed = load('allowed.csv'), blocked = load('blocked.csv');
const blockedRows = parseCSV(fs.readFileSync(path.join(dir, 'blocked.csv'), 'utf8'));
const review = fs.existsSync(path.join(dir, 'review.csv')) ? load('review.csv') : [];
function match(host, d) {
  if (d.endsWith('.*')) { const p = d.slice(0, -1); return host.startsWith(p) || host.includes('.' + p); }
  return host === d || host.endsWith('.' + d);
}
// Returns '' when the link is fine, otherwise the problem.
function sourceProblem(url) {
  let host; try { host = new URL(String(url || '').trim()).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return 'needs a source link (https://…)'; }
  const b = blocked.find(d => match(host, d));
  if (b) return host + ' is blocked: ' + ((blockedRows.find(r => (r.domain || '').trim().toLowerCase() === b) || {}).reason || 'see sources/blocked.csv');
  if (review.some(d => match(host, d)) && !allowed.some(d => match(host, d))) return host + ' is medium risk (sources/review.csv): not usable until it is reviewed and moved to allowed.csv';
  if (!allowed.some(d => match(host, d))) return host + ' is not in sources/allowed.csv (vet it first: see sources/README.md)';
  return '';
}
module.exports = { sourceProblem };
