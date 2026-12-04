# Vetted sources

Every event and help listing must link to the page it came from (`event_website` / `website`), and that
site must be listed in `allowed.csv`. `scripts/check.js` and `scripts/check-help.js` reject any row whose site
is missing from `allowed.csv` or listed in `blocked.csv` or `review.csv`. The website keeps its own copy of the blocked list
and removes anything from a blocked site.

## Rules

1. **Organizers' own sites are allowed** once checked: the venue, club, church, school, library, city, park,
   fair or business that runs the event. Check that the terms of use (if any) do not forbid copying, scraping or
   reuse, and that robots.txt does not disallow the pages used.
2. **Government sites** (.gov, state/county/city sites) and **visitors bureaus and chambers of commerce**
   (whose calendars exist to publicize local events) are allowed once checked the same way.
3. **Everyone else needs written permission first**: event aggregators, ticket sellers and resellers, news
   sites, sports leagues, resource directories (211s, food and shelter finders) and social media. Save the
   permission email in the LLC's records and put its date in `finding`.
4. If the terms cannot be found or read, the site goes in `blocked.csv` until they can.
5. Take only facts (name, date, time, place, price, contact, link). Write descriptions in your own words.
   Never copy text or images.

## Risk levels

**Low: allowed (`allowed.csv`).** The organizer's own site, a government site, or a visitors bureau or chamber
calendar, where robots.txt allows the event pages and no policy restricts reuse. "No policy" means none was
found on the home page, the event page, the sitemap or the usual addresses (/terms, /terms-of-use, /legal and
similar). A policy that exists but says nothing about scraping, automated collection or commercial use is low.

**Medium: held for review (`review.csv`).** Not usable for new events until reviewed. Any of:
- the site limits use to "personal, non-commercial" but is the organizer's own, a government or a tourism site
  (they want their events seen, but the words still restrict us);
- robots.txt blocks AI tools (ClaudeBot and similar), with no terms ban;
- an event listing, news, ticketing or league site with no policy found (its business is the listings, so it
  is more likely to object);
- the site or its policies could not be read from our servers.

**High: blocked (`blocked.csv`).** Any of:
- the terms ban scraping, robots, spiders, data mining, automated collection or building a database from the site;
- the terms limit use to personal, non-commercial and the site is a listing, news, ticketing or league site;
- robots.txt asks all crawlers to stay off the event pages;
- the site sells or licenses event data or tickets;
- the owner has asked us to stop.

`held` rows in blocked.csv are sites kept off until their owners give written permission (the food and shelter
directories and the 211s), whatever their level.

Rows marked `Claude bulk audit` were checked on 2026-12-03 by an automated pass over robots.txt, the home page,
an event page, the sitemap and the usual policy addresses; every clause it matched was read and decided by hand.

## Adding a site to allowed.csv

    domain,kind,checked,terms_url,robots,finding,checked_by

- `domain` the site's domain without `www.` (subdomains are covered).
- `kind` organizer, government, tourism, or permission.
- `checked` the date you read the terms (YYYY-MM-DD). Re-check sites once a year.
- `terms_url` the terms page, or blank if the site has none.
- `robots` what robots.txt allows for the pages used.
- `finding` one line: what the terms say about reuse (quote the key words) or "no terms page".
- `checked_by` who checked it.

A site that later turns out to forbid reuse moves to `blocked.csv` with the reason, and the website's block
list (`lib/blocked-sources.js` in the site code) is updated so its events come off.

## Removal requests

Anyone can ask for a listing to be removed at hello@nearandfarevents.com. Remove it within 2 business days,
add the site to `blocked.csv` if the request covers the whole site, and log it in `removals.csv`.
