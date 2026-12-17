#!/usr/bin/env node
// Checks outreach/queue.csv (permission requests). Usage: node scripts/check-outreach.js
const fs = require('fs'), path = require('path');
const zipcodes = require('zipcodes');
const { parseCSV } = require('./csv.js');
const HEAD = ['domain','organization','town','zipcode','calendar_page','feed_url','why_blocked','visitor_events','contact_email','contact_page','added','status','status_date'];
const STATUS = ['queued','sent','reminded','yes','no','stop','no_reply','needs_al'];
const NEVER = /eventbrite|allevents|jambase|songkick|bandsintown|patch\.com|macaronikid|yelp|ticketmaster|stubhub|seatgeek|vividseats|tickpick|facebook|instagram|twitter|x\.com|tiktok|meetup|maxpreps|211|news|times|herald|gazette|tribune|journal|post\.com|tv\b|radio/i;
const ROLE = /^(info|admin|events?|hello|contact|office|visit|visitors?|tourism|chamber|director|marketing|frontdesk|reception|welcome|mainstreet|downtown|programs?|community|calendar|media|press|communications|clerk)$/i;
const root = path.join(__dirname, '..');
const csvDomains = f => new Set(parseCSV(fs.readFileSync(path.join(root, 'sources', f), 'utf8')).map(r => (r.domain || '').trim().toLowerCase()));
const blocked = csvDomains('blocked.csv'), review = csvDomains('review.csv'), allowed = csvDomains('allowed.csv');
const file = path.join(root, 'outreach', 'queue.csv');
const text = fs.readFileSync(file, 'utf8'); const probs = [];
if (text.split(/\r?\n/)[0].trim() !== HEAD.join(',')) probs.push('header must be exactly: ' + HEAD.join(','));
const seen = new Set();
parseCSV(text).forEach((r, i) => {
  const n = 'row ' + (i + 2) + ' (' + (r.domain || '?') + ')'; const d = (r.domain || '').toLowerCase();
  if (seen.has(d)) probs.push(n + ': duplicate domain'); seen.add(d);
  if (NEVER.test(d)) probs.push(n + ': aggregators, ticket sellers, media and social sites are never contacted from here');
  if (r.status === 'yes') { if (!allowed.has(d)) probs.push(n + ': status yes but domain not yet moved to sources/allowed.csv'); }
  else if (!blocked.has(d) && !review.has(d)) probs.push(n + ': domain must be in sources/blocked.csv or review.csv with its reason');
  if (!zipcodes.lookup(r.zipcode || '')) probs.push(n + ': unknown ZIP');
  for (const k of ['calendar_page', 'feed_url']) if (!/^https:\/\//.test(r[k] || '')) probs.push(n + ': ' + k + ' must be an https link');
  if (!/^\d+$/.test(r.visitor_events || '')) probs.push(n + ': visitor_events must be a number (from score-feed.js)');
  const e = (r.contact_email || '').trim().toLowerCase();
  if (!e && !/^https:\/\//.test(r.contact_page || '')) probs.push(n + ': needs contact_email or contact_page');
  if (e) {
    const m = e.match(/^([^@\s]+)@([^@\s]+\.[a-z]{2,})$/); if (!m) probs.push(n + ': bad contact_email');
    else {
      const local = m[1], dom = m[2], base = d.replace(/\.(com|org|gov|net|us)$/, '');
      const own = dom === d || dom.endsWith('.' + d) || d.endsWith('.' + dom) || dom.replace(/\.(com|org|gov|net|us)$/, '') === base;
      const named = local.replace(/[^a-z]/g, '').includes(base.replace(/^(visit|explore|discover|www)/, '').replace(/[^a-z]/g, '').slice(0, 6));
      if (!(ROLE.test(local) || (named && !own) || (own && ROLE.test(local)))) probs.push(n + ': contact_email must be a general address (info@, events@…) or the organization\'s own named mailbox, not a person');
    }
  }
  if (!STATUS.includes(r.status)) probs.push(n + ': status must be one of ' + STATUS.join('/'));
  for (const k of ['added', 'status_date']) if (!/^\d{4}-\d\d-\d\d$/.test(r[k] || '')) probs.push(n + ': ' + k + ' must be YYYY-MM-DD');
});
if (probs.length) { console.log(probs.length + ' problem(s):\n' + probs.join('\n')); process.exit(1); }
console.log('OK: ' + seen.size + ' permission requests');
