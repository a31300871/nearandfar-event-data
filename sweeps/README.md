# Sweepstakes

`sweeps/sweepstakes.csv` feeds the Sweepstakes page on nearandfarevents.com (and the outdoors ones on the Outdoors page).
The site loads it about once an hour. A row disappears from the site by itself after its end date.

We only **list** sweepstakes and **link** to the sponsor's own entry page. We never enter for anyone: almost every
set of official rules voids entries made by software or entry services, so visitors enter on the sponsor's site.

## What qualifies (all of these)

- **Free to enter.** An online entry that costs nothing and counts the same as any paid entry. Skip it if the only
  free way is mail-in, if entry needs buying something, signing up for a credit card, a paid membership, a donation,
  a raffle ticket, or a lottery ticket ("second chance" games).
- **Legitimate.** Official rules on the sponsor's own site (or its official promotions platform, such as Woobox,
  ViralSweep, Gleam or Votigo, linked from the sponsor's own site) that name the sponsor and its address, the
  dates, the prize and its value, and say "no purchase necessary".
- **Open to Ohio adults.** Legal residents of Ohio (or the whole U.S.) can enter. Note the age (18+ or 21+).
- **Still open**, and ending at least 3 days from now.
- **Online entry** on a web page. Not social-media-only (comment, tag, follow), not text-to-enter, not radio keywords,
  not in-store only.

## Never use as a source

Sweepstakes listing and aggregator sites (Sweepstakes Bible, Sweeps Advantage, Infinite Sweeps, Sweeps Atlas,
Online Sweepstakes, Contestgirl, Slickdeals, Freebie or deal blogs, etc.) and news articles. They are fine for
*finding* a sweepstakes, but every fact must come from the sponsor's own page and rules.

## Columns

`id,title,sponsor,prize,value,ends,frequency,age,eligibility,category,enter_url,rules_url,checked`

- `id`: short unique slug, e.g. `hgtv-dream-home-2027`
- `title`: the sweepstakes name, as the sponsor calls it
- `sponsor`: the company or group running it
- `prize`: one short line in our own words, e.g. "A guided elk hunt in Colorado for two"
- `value`: total approximate value in dollars as the rules state it, digits only (e.g. `12000`), or blank if not given
- `ends`: last day to enter, `YYYY-MM-DD` (Eastern)
- `frequency`: `once`, `daily` or `weekly` (how often one person may enter online)
- `age`: `18` or `21`
- `eligibility`: one short line, e.g. "U.S. residents; not NY, FL or RI"
- `category`: `outdoors` (hunting, fishing, shooting, camping, outdoor gear, wildlife trips), `home`, `cash`, `travel`, `vehicle` or `other`
- `enter_url`: the sponsor's entry page (https)
- `rules_url`: the official rules (https)
- `checked`: the date you read the rules, `YYYY-MM-DD`

Run `node scripts/check-sweeps.js` before every commit. It must print OK.
