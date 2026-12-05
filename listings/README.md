# Directory listings

`listings.csv` feeds the business directory on nearandfarevents.com (`/directory`). The site reads this file every 6 hours:

- A new row adds a listing.
- An edited row updates its listing.
- A removed row takes its listing off the site. It is hidden, not deleted.

Listings that business owners add themselves are never changed by this file.

Columns: `name,category,phone,address,city,zipcode,website,description,source_url,checked`

Before committing, run `node scripts/check-listings.js`.

## Rules: a business goes in only if it passes all of these

1. **Real name.** The name is the one the business uses for itself on its own website. Keyword strings and spin-off service names don't count.
2. **Own website.** The link is the business's own site (or its own page on a parent organization's site). These don't count:
   - directories, review sites and social media
   - chambers of commerce and tourism sites
   - a national chain's home page
   - a parked domain or a hijacked domain

   The domain must be in `sources/allowed.csv`. To get it there, read the site's terms of use, and confirm that robots.txt doesn't keep tools off and that nothing forbids automated reading.
3. **Confirmed place.** The site shows exactly one Ohio street address with a ZIP for this business, next to its name. A site that lists many locations needs that location's own page.
4. **Confirmed phone.** The phone number appears on the site. It has an area code from the listing's state, or is toll-free.
5. **Right spot.** The ZIP is in the right state and close to where the place actually is, so a parent organization's headquarters address doesn't get used.
6. **Still open.** The site is live and current. No closure notice, and no history or encyclopedia page standing in for the business.
7. **Facts only.** Copy only the name, address, phone and link. `description` is our own short wording, such as "Zoo in Toledo, Ohio." Never copy text from the site.
8. **One business, one row.** No duplicates (same name and ZIP).

Anything that can't be confirmed stays out.
