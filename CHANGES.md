# i.zino concept – update 8

## New: I.ZINO CONCEPT AI Stock Trading Analyser (analyser.html)
- Upload PDFs, screenshots, videos, TXT/CSV for: investing.com PRO Research, Afrinvest order book, Afrinvest Trades tab (read in the browser with pdf.js + OCR)
- Separates pending buy/sell quantities, actual executed volume, buyer-initiated and seller-initiated volume (estimated)
- Applies the five buy confirmations -> BUY / HOLD / SELL; saves results to a 'Stocks I can buy today' list (NG & US)
- Page is noindex and has no ads (tool page). Footer link 'Stock Analyser' added on every page.

## Previous: update 7 (8 Nov 2026)

Upload the CONTENTS of the `izinoconcept/` folder to the root of your GitHub Pages repo. Do not upload this file.
Delete from the repo (if still there): sw.js, service-worker.js, app-ads.txt, assets/js/hallooou.js and the old unused template files.

## New in this version (update 7)
- Phone numbers added: +234 806 437 3872, +234 802 057 6051, +234 811 134 5495 (WhatsApp Business) as tap-to-call links on Contact, About, FAQ, Privacy and in the footer of every page; WhatsApp chat link https://wa.me/2348111345495
- Privacy policy now covers phone calls and WhatsApp Business (WhatsApp/Meta as a processor)
- Fixed 3 invisible (white-on-white) 'Privacy Policy' / 'Contact' links on Contact, Reviews and Terms; whole site scanned: 0 low-contrast links
- Domain kept as izinoconcept.github.io (a custom domain is still the strongest remaining improvement)
- Social links checked: YouTube link changed to https://www.youtube.com/izinoconcept (this address loads a channel titled 'izino concept'). Facebook link unchanged (https://www.facebook.com/izinoconcept): Facebook blocks automated checks, so please verify it yourself while logged out. If either page is private, empty or missing, delete that link from the footer of every page. (update 5: based on Google's "How to get your site approved" video)
- Video checklist audit: AdSense code present once in <head> of content pages; robots.txt allows crawling; ads.txt valid; no placeholder links; page-to-page content overlap max ~20%
- search.html and reviews.html set to noindex and removed from the sitemap (near-empty pages count as thin content). When reviews.html has several real reviews, delete its <meta name="robots"> line and re-add it to sitemap.xml
- AdSense snippet removed from utility pages (search, reviews, contact, privacy, terms, cookies) so ads are only ever served on pages with real content
- Services page expanded (+260 words): "Before You Contact Us" preparation guide per audience; Contact page: "What to include in your message"
- Search index regenerated
- Client Ratings & Reviews moved OFF the Contact page to its own page: reviews.html (Contact now has a small link; footer has a Reviews link). Add real reviews in assets/js/reviews.js as before.
- Resources page now organised by topic (Medical Retainership, Workplace Health & Safety, Registration & Compliance, Customer Service) with topic links and a search box
- 7 articles (was 5): added "Pre-Employment and Periodic Medical Examinations" and "Medical Emergency Plan for Remote and Field Staff"
- FAQ page and Glossary page (reference content: NUPRC, NMDPRA, NSITF, NRS, capitation, HMO, etc.)
- Site search: search box in the menu on every page + search.html (searches all pages; index in assets/js/search-index.js)
- Client Ratings & Reviews section on the Contact page. Stars / average / approval % are CALCULATED from real reviews only.
  Empty until you add genuine reviews. Visitors can submit a review through the form (arrives by email; you moderate).
- Publication dates corrected to 8 November 2026 (earlier build wrongly said 28 October)
- Footer links to FAQ, Glossary, Search; sitemap updated (19 pages)

## HOW TO ADD A REVIEW (only real ones, with the client's permission)
Open assets/js/reviews.js, add an entry inside the REVIEWS list:
  { name: "A. Okoro", org: "Operations Manager, Example Ltd", rating: 5, date: "2026-11-20", text: "Their exact words." },
Never invent, alter or pay for reviews. That breaks AdSense "Misleading representation" and "Deceptive practices" policies.
Do NOT add star-rating structured data (schema.org) for your own business reviews; Google does not allow it for self-serving reviews.

## Still on you
1. RC number and street address (comment in about.html)
2. Real author name + 1–2 real, non-confidential examples in the articles
3. Confirm FAQ answer "Are you a hospital, an HMO or a law firm? No..." is accurate for your business
4. Google Business Profile: ask real clients to review you there (that's where genuine, verifiable stars come from)
5. Custom domain, AdSense consent message (EEA/UK), then request review after content has been live for a few weeks

6. In AdSense: Privacy & messaging -> create the Google consent message (Funding Choices) for EEA/UK/Switzerland visitors
7. In Search Console: add the site, submit https://izinoconcept.github.io/sitemap.xml, and request indexing of the new pages

8. Check your Facebook (facebook.com/izinoconcept) and YouTube (youtube.com/@izinoconcept) links open real, active pages. Broken/empty destinations count as 'deceptive site navigation'. Remove the link if the page doesn't exist
9. Do NOT remove the site from AdSense > Sites; fix and press Request review

## Update 8 – free browser-only share analyser accuracy revision
- Removed any dependence on Cloudflare Workers, Kobo Terminal, OpenAI API, API keys or bearer tokens.
- Renamed the analyser to Five-Factor Stock Analyser (not AI / not live scanner).
- BUY/SELL now requires all five checks to be measurable and dated price history within 7 calendar days; otherwise HOLD with a reason.
- Five confirmations scored 20 points each; missing evidence is explicitly N/A.
- MACD confirmation now requires a bullish crossover on the latest session and at least 60 observations (100+ preferred).
- Buyer/seller aggressor classification no longer uses uptick/downtick inference. Each trade needs its own contemporaneous bid and ask; otherwise it remains unclassified.
- Order-book totals are manually entered and explicitly labelled pending/unexecuted. OCR is not used to total potentially misread columns.
- Research PDFs/screenshots are shown as extracted text for human review, not keyword-scored as recommendations.
- Watchlist renamed as a local analysis log, not a “stocks to buy today” live scanner.
