# Near & Far Events: event data

Event files for [nearandfarevents.com](https://www.nearandfarevents.com). The site checks this repo
every hour and imports every new `.csv` file under `events/`, **once**, as approved events. A file is
remembered by its path, so never edit or rename a file after it is pushed: add a new file instead.

This repo holds data only. The site reads it and never runs anything from it, so whoever can push
here can add events but cannot change the site.

## Sources

Only use sites listed in `sources/allowed.csv`. The rules for vetting a new site, the blocked list and
the removal-request log are in `sources/`.

## Adding events

1. Put the file at `events/YYYY/MM/YYYY-MM-DD-ST[-label].csv`, e.g. `events/2026/11/2026-11-29-PA-west.csv`.
2. Use this exact header:

       name,location,date,time,price,contact,category,zipcode,event_website,description

   - `date` YYYY-MM-DD, today or later. `time` like `7:00 PM` or `TBD`.
   - `price` exactly `Free` when free, a price like `$10` when shown, otherwise `See website`.
   - `contact` a public phone or email for the event, or `-`.
   - `category` one of: outdoors (hunting, fishing, archery, gun shows, sportsman shows, wild game suppers, hunter education; not hikes or birding), sports, government, church, community, music, arts, fair, food, classes, kids, fitness, tv, online, other
     (`music` is live music: concerts, bands, recitals, open mics. Theatre, film, museums and galleries are `arts`.)
   - `zipcode` the venue's 5-digit ZIP. `event_website` the page the event came from (https://…). Required, and
     the site must be in `sources/allowed.csv`. **Read `sources/README.md` before using any new site.**
   - `description` one or two sentences in your own words (never copied text). It is shown as written.
3. Check it: `npm install` once, then `node scripts/check.js events/2026/11/2026-11-29-PA-west.csv PA`
   (also flags anything already posted in an earlier file).
4. Commit and push to `main`. Events appear on the site within about an hour.

`imported-before/` holds files that were imported before this repo existed. They are kept only so the
checker can spot repeats; the site does not import them from here.

Coverage, and what to work on next: https://www.nearandfarevents.com/admin/coverage (JSON: `/api/coverage`).

## Calendar feeds

`feeds/feeds.csv` lists public calendar feeds (iCal) from vetted sources. The site reads the list every hour
and checks each feed every 6 hours, adding new events and updating changed ones on its own. Taking a row out
of the list pauses that feed.

    url,page,name,zipcode,location,category,source_domain,checked

- `url` the feed (.ics, WordPress events page with `?ical=1`, or a Google Calendar public iCal address).
- `page` the calendar's page on the organizer's site (used as the link when an event has none).
- `zipcode` the ZIP used for events whose place has no ZIP. `category` blank lets the site choose per event.
- `source_domain` must be in `sources/allowed.csv`; the feed must be on that domain or Google Calendar, and
  robots.txt must allow it. `checked` the date it was checked.
- Check: `node scripts/check-feeds.js`
- `feeds/finder-log.csv` is the calendar finder's record of which states it has searched and when, one row per state per
  run. The site does not read it.
- `feeds/paused-government.csv` holds city and county calendars taken out on 2026-12-23 because they were mostly
  meetings. The site does not read it. To bring one back, score it first; if it now passes, move its row to `feeds.csv`.
- Score a feed BEFORE adding it: `node scripts/score-feed.js <feed url> <zipcode> [--page <events page>]`.
  It checks the source lists, robots.txt (for all crawlers and for ClaudeBot/Claude-User/anthropic-ai by
  name), that the feed is a real iCal feed, and that located events are within 15 miles of the ZIP (regional
  calendars fail). Then it sorts the next 45 days by kind: visitor-type (festivals, music, theater, markets,
  tours, food and drink, holiday events), local (storytime, clubs, classes, fitness, school sports),
  government, holidays and not-public entries.
  - PASS: 10+ visitor-type events and at least half of the public events are visitor-type. Add it.
  - WEAK: 5+ visitor-type events. Add only together with other feeds that bring the town to 15+.
  - FAIL: breaks a source rule, or too few visitor-type events. Don't add it. A robots.txt block on AI tools
    sends the domain to `sources/review.csv`; a block on all crawlers sends it to `sources/blocked.csv`.

## Permission requests

`outreach/queue.csv` lists good calendars we can't use under the source rules but whose owner could simply say
yes. See `outreach/README.md`. Nothing here is emailed until the permissions mailbox is set up, and nothing is
used for events until written permission arrives. Check: `node scripts/check-outreach.js`

## Business directory

`listings/listings.csv` feeds the business directory. Every row must be confirmed from the business's own website: its name, one street address and its phone number. Read the rules in `listings/README.md`, then run `node scripts/check-listings.js` before committing. If you remove a row, its listing comes off the site.

`sweeps/sweepstakes.csv` feeds the Sweepstakes page. We only list free sweepstakes and link to the sponsor's own entry page; we never enter for anyone. Every fact comes from the sponsor's official rules, never from a sweepstakes listing site. Read `sweeps/README.md`, then run `node scripts/check-sweeps.js` before committing. Rows come off the site by themselves after their end date.

## Help directory (Need help? on the map)

Permanent places that help people go under `help/<kind>/`, one CSV per state or region, e.g.
`help/shelter/2026-11-29-OH.csv`. kinds: `shelter`, `clinic`, `mental`, `essentials` (free food is built in).
The site reloads these every hour; editing or adding a file updates the map.

    name,address,zipcode,phone,website,kind

- `address` street, city, state. `zipcode` 5 digits. `website` (the page the place came from) is required and
  must be in `sources/allowed.csv`. `phone` is optional.
- `kind` a short label shown on the card, e.g. "Homeless shelter", "Warming center", "Free clinic",
  "Community health center", "Crisis center", "Recovery meeting", "Utility help", "Clothing closet".
- Check: `node scripts/check-help.js help/shelter/2026-11-29-OH.csv OH`
