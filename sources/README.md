# Vetted sources

Every event and help listing must link to the page it came from (`event_website` / `website`), and that
site must be listed in `allowed.csv`. `scripts/check.js` and `scripts/check-help.js` reject any row whose site
is missing from `allowed.csv` or listed in `blocked.csv`. The website keeps its own copy of the blocked list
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

## pending.csv

Sites already used before the vetting rules whose site or terms could not be read from our servers
(bot checks, timeouts). They are not allowed until someone checks them by hand and moves them to
`allowed.csv` or `blocked.csv`.

Rows marked `Claude bulk audit` were checked on 2026-12-03 by an automated pass: robots.txt was read, the
terms page was found from the home page links where one exists, and its text was searched for clauses
against scraping, automated collection, databases and non-commercial-only use. Every match was read and
decided by hand. "No terms of use page found" means none was linked from the home page.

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
