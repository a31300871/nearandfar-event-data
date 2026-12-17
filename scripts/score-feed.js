#!/usr/bin/env node
// Scores a calendar feed before it is added: first the source rules, then quality.
// Usage: node scripts/score-feed.js <feed url> <zipcode> [--page <events page url>]
// Prints a report and a verdict: PASS, WEAK (usable only to round out a town), or FAIL.
// A feed that breaks a source rule always FAILs, whatever its quality.
const zipcodes = require('zipcodes');
const { sourceProblem } = require('./sources.js');

const UA = 'Mozilla/5.0 (compatible; NearAndFarEvents/1.0; +https://www.nearandfarevents.com)';
const AI_AGENTS = ['claudebot', 'claude-user', 'claude-searchbot', 'anthropic-ai'];
const DAYS = 45, MIN_VISITOR = 10, MIN_SHARE = 0.5, WEAK_VISITOR = 5;

// Kinds of event, judged from the name. Order matters: the first match wins.
const KINDS = [
  ['not-public', /\b(private (event|rental|party|booking)|staff (only|meeting|training)|members? only|closed|closure|cancell?ed|postponed|reserved|rented|unavailable|office hours|deadline|registration (opens|open|begins))\b/i],
  ['government', /\b(meeting|council|commission|board|committee|trustees|hearing|work session|planning|zoning|agenda|budget)\b/i],
  ['holiday', /^(new year'?s( eve)?( day)?|christmas( eve)?( day)?|thanksgiving( day)?|memorial day|labor day|independence day|veterans day|martin luther king.*day|presidents'? day|juneteenth)$/i],
  ['visitor', /\b(festival|karaoke|jam|jam session|party|parties|poker|release|artwalk|sound bath|live|acoustic|fireside|saloon|tribute|magic|ghost|haunt\w*|lantern|caboose|train|sleigh|hayride|boat parade|lighted|wreath|gingerbread|cookie|chocolate|brunch|mead|distillery|whiskey|bourbon|cocktail|vineyard|winery|taproom|brewery|food truck|block party|street fair|night out|first friday|second saturday|gallery night|stroll|crawl|sing.?along|recital|performance|premiere|screening|reception|showcase|fundraiser|gala|auction|derby|tournament|rally|car show|airshow|balloon|fishing|ice|snow|skate|polar plunge|solstice|equinox|new year|nye|first night|mardi gras|oktoberfest|st\.? patrick|halloween|trunk or treat|easter|egg hunt|fourth of july|4th of july|independence|memorial|veterans|fest|fair|parade|concert|live music|music|band|jazz|blues|bluegrass|symphony|orchestra|choir|theat(er|re)|play|musical|ballet|nutcracker|comedy|show|market|farmers market|craft|art walk|gallery|exhibit|exhibition|museum|tour|walk|hike|trail|tasting|wine|beer|brew|cider|dinner|brunch|food|chili|bbq|cook.?off|rodeo|race|run|5k|regatta|fireworks|lights|lighting|holiday|christmas|santa|carol|winterfest|celebration|heritage|history|historic|lecture|author|film|movie|screening|open house|reenact|powwow|ski|snowshoe|sled|bird|star ?gaz|astronomy|car show|cruise.?in|antique|quilt|art|artist|poetry|dance|contra|open mic|trivia)(s|es)?\b/i],
  ['local', /\b(story ?time|storytime|toddler|baby|babies|preschool|lego|homework|tutor|book club|knit|crochet|sew|mah ?jongg|chess|bridge club|scrabble|game (club|night)|teen|tween|after.?school|esl|citizenship|tech help|computer|genealogy|support group|blood drive|aerobics|pilates|yoga|zumba|fitness|pickleball|open gym|swim|lap|aqua|senior|strength|stretch|tai chi|class|lesson|workshop|club|practice|jv|varsity|basketball|wrestling|volleyball|soccer|football|baseball|softball)(s|es)?\b/i],
];
const kindOf = name => { for (const [k, re] of KINDS) if (re.test(name)) return k; return 'other'; };

const host = u => { try { return new URL(u).hostname.toLowerCase(); } catch (e) { return ''; } };
async function get(u) {
  const r = await fetch(u, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
  return { status: r.status, text: r.ok ? await r.text() : '' };
}

// robots.txt: is the path allowed for every agent group that applies to us (*, and AI agents by name)?
function robotsBlocks(txt, path) {
  const groups = []; let cur = null, lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i); if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === 'user-agent') { if (!lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(val.toLowerCase()); lastWasAgent = true; continue; }
    lastWasAgent = false; if (!cur) continue;
    if (key === 'allow' || key === 'disallow') cur.rules.push({ allow: key === 'allow', path: val });
  }
  const matches = (rule, p) => {
    if (!rule.path) return false;
    const re = new RegExp('^' + rule.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    return re.test(p);
  };
  const verdict = g => { // longest match wins; ties go to allow
    let best = null; for (const r of g.rules) if (matches(r, path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
    return best ? !best.allow : false;
  };
  const blockedFor = [];
  const star = groups.filter(g => g.agents.includes('*'));
  if (star.some(verdict)) blockedFor.push('*');
  for (const a of AI_AGENTS) { const gs = groups.filter(g => g.agents.some(x => x === a)); if (gs.some(verdict)) blockedFor.push(a); }
  return blockedFor;
}

function parseICS(text) {
  const t = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
  return t.split('BEGIN:VEVENT').slice(1).map(b => {
    const f = k => { const m = b.match(new RegExp('^' + k + '[^:\\n]*:(.*)$', 'm')); return m ? m[1].replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ').trim() : ''; };
    const d = f('DTSTART').match(/(\d{4})(\d\d)(\d\d)/);
    return { name: f('SUMMARY'), loc: f('LOCATION'), date: d ? `${d[1]}-${d[2]}-${d[3]}` : '', rrule: !!f('RRULE') };
  });
}

(async () => {
  const args = process.argv.slice(2);
  const url = args[0], zip = args[1]; const pi = args.indexOf('--page'); const page = pi > 0 ? args[pi + 1] : '';
  if (!url || !/^\d{5}$/.test(zip || '')) { console.log('Usage: node scripts/score-feed.js <feed url> <zipcode> [--page <events page>]'); process.exit(2); }
  const z = zipcodes.lookup(zip); if (!z) { console.log('FAIL: unknown ZIP ' + zip); process.exit(1); }
  const fails = [], notes = [];

  // 1. Source rules (sources/allowed|blocked|review.csv and the aggregator list).
  const sp = sourceProblem(url); if (sp && !/not in sources\/allowed/i.test(sp)) fails.push('source: ' + sp);
  else if (sp) notes.push('source not yet in allowed.csv: vet terms per sources/README.md before adding');
  if (page) { const pp = sourceProblem(page); if (pp && !/not in sources\/allowed/i.test(pp)) fails.push('page: ' + pp); }
  if (/localist|\/calendar\/\d+\.ics$/i.test(url)) fails.push('Localist feed: its terms forbid reuse');

  // 2. robots.txt for the feed address, for * and for AI agents by name.
  const u = new URL(url);
  let robots = '';
  try { const r = await get(u.origin + '/robots.txt'); robots = r.status === 200 ? r.text : ''; } catch (e) { notes.push('robots.txt unreachable'); }
  const blocked = robotsBlocks(robots, u.pathname + u.search);
  if (blocked.includes('*')) fails.push('robots.txt disallows the feed for all crawlers');
  else if (blocked.length) fails.push('robots.txt blocks AI tools (' + blocked.join(', ') + '): medium risk, goes to review.csv');

  // 3. The feed itself.
  let evs = [];
  try { const r = await get(url); if (!/BEGIN:VCALENDAR/.test(r.text)) fails.push('not an iCal feed (HTTP ' + r.status + ')'); else evs = parseICS(r.text); }
  catch (e) { fails.push('feed unreachable: ' + e.message); }
  const today = new Date().toISOString().slice(0, 10);
  const end = new Date(Date.now() + DAYS * 864e5).toISOString().slice(0, 10);
  const up = evs.filter(e => e.date >= today && e.date <= end);
  const kinds = {}; const by = {};
  for (const e of up) { const k = kindOf(e.name); kinds[k] = (kinds[k] || 0) + 1; (by[k] = by[k] || []).push(e.name); }
  const publicN = up.length - (kinds['not-public'] || 0) - (kinds.government || 0) - (kinds.holiday || 0);
  // Unrecognised names on a tourism, venue or arts calendar are usually performers or shows: half credit.
  const visitor = Math.round((kinds.visitor || 0) + 0.5 * (kinds.other || 0));
  const share = publicN ? visitor / publicN : 0;

  // 4. Location: events with a written place should mostly be in or near the town.
  const ST = /(?:^|[,\s])([A-Z]{2})(?:[,\s]+\d{5}|\s*,?\s*(?:United States|USA|US)?\s*$)/;
  const placeOK = e => { const st = (e.loc.replace(/\\,/g, ',').match(ST) || [])[1]; if (st && st !== z.state) return false; const l = e.loc.toLowerCase(); if (!l) return null; if (l.includes(zip) || l.includes(z.city.toLowerCase())) return true; const zm = l.match(/\b(\d{5})\b/); if (zm) { const d = zipcodes.distance(zip, zm[1]); return d != null && d <= 15; } return null; };
  const judged = up.map(placeOK).filter(x => x !== null);
  const far = judged.filter(x => x === false).length;
  if (judged.length >= 5 && far / judged.length > 0.25) fails.push(`${far} of ${judged.length} located events are more than 15 miles from ${z.city} (regional calendar: use a town-only feed or skip)`);

  // Quality alone (ignoring source rules): decides whether a blocked or held site is worth a permission email.
  const quality = (visitor >= MIN_VISITOR && share >= MIN_SHARE) ? 'PASS' : (visitor >= WEAK_VISITOR ? 'WEAK' : 'FAIL');
  // Verdict.
  let verdict = 'FAIL';
  if (!fails.length) verdict = (visitor >= MIN_VISITOR && share >= MIN_SHARE) ? 'PASS' : (visitor >= WEAK_VISITOR ? 'WEAK' : 'FAIL');
  if (!fails.length && verdict === 'FAIL') fails.push(`only ${visitor} visitor-type events in ${DAYS} days`);

  console.log(`Feed: ${url}\nTown: ${z.city}, ${z.state} ${zip}`);
  console.log(`Next ${DAYS} days: ${up.length} events; public ${publicN}; visitor-type ${visitor} (${Math.round(share * 100)}%)`);
  console.log('By kind: ' + Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
  for (const k of ["visitor", "local", "other"]) if (by[k]) console.log(`  ${k}: ` + [...new Set(by[k])].slice(0, process.env.SHOW_ALL ? 99 : 6).join(' | '));
  notes.forEach(n => console.log('Note: ' + n));
  fails.forEach(f => console.log('Problem: ' + f));
  console.log(`QUALITY: ${quality} (events only, ignoring source rules)`);
  console.log(`VERDICT: ${verdict}` + (verdict === 'PASS' ? '' : verdict === 'WEAK' ? ' (add only alongside other feeds that bring the town to 15+ visitor-type events)' : ''));
  process.exit(verdict === 'FAIL' ? 1 : 0);
})();
