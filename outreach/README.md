# Permission requests

`queue.csv` lists good calendars we cannot use under the source rules (robots.txt or terms) but whose owner
could simply say yes. Nothing here is ever used for events until the owner gives written permission.

A site belongs here only if ALL of these hold:
- It is the organizer's own site, a government site, or a visitors bureau / chamber / downtown organization.
  Never aggregators, ticket sellers, news or TV, sports leagues, directories or social media.
- `node scripts/score-feed.js <feed> <zip>` prints `QUALITY: PASS` for the right town (check the state!).
- The domain is already in `sources/blocked.csv` or `sources/review.csv` (with the reason).
- The contact is an address the organization publishes on its OWN site for general enquiries: info@, admin@,
  events@, hello@, contact@, or the organization's own named mailbox (e.g. leweschamber@gmail.com). Never a
  staff member's personal address, never an address found anywhere else. If there is none, leave
  `contact_email` blank and put the contact page in `contact_page`.

Columns:

    domain,organization,town,zipcode,calendar_page,feed_url,why_blocked,visitor_events,contact_email,contact_page,added,status,status_date

- `status`: `queued` (not yet emailed), `sent`, `reminded` (one reminder after 14 days, never more),
  `yes` (written permission received; the email is kept in the permissions mailbox, NOT in this public repo),
  `no` or `stop` (never contact again), `no_reply` (no answer 14 days after the reminder; never contact again),
  `needs_al` (a reply that is unclear, conditional, a question, or doesn't confirm the replier is authorized).
- Only the sending task changes `status`. On `yes`, the domain moves to `sources/allowed.csv` with
  `finding` = "Written permission on file (YYYY-MM-DD, permissions mailbox)" and its feed goes into feeds/feeds.csv.
  On `no`/`stop`, the domain stays blocked with the reason "Owner declined (date)".
- Personal data stays out of this repo: no names, no reply text, no personal addresses.
- Check: `node scripts/check-outreach.js`
