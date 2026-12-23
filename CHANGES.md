# i.zino concept – update 8 (23 Dec 2026)

Upload the CONTENTS of the `izinoconcept/` folder to the root of your GitHub Pages repo. Do not upload this file.

## New in this version (update 8)

### AI Stock Trading Analyser (`stock-analyser.html`)
Dedicated page at https://izinoconcept.github.io/stock-analyser.html with three modules:

1. **Chart Analysis**
   - Upload screenshot images, PDFs or video clips of price charts
   - Structured checklist for:
     - MA20 bullish, preferably with price above MA50
     - RSI above 50 and rising
     - MACD bullish crossover
     - Buying volume increasing on upward price moves
   - Optional manual inputs for Price / MA20 / MA50 / RSI / MACD / Signal / volume notes
   - Client-side OCR (Tesseract.js) + PDF text extract + video frame grab for vision-style interpretation
   - Copyable analysis report with WAT timestamp

2. **Order Book / Bamboo**
   - Upload Bamboo Investment App (or other) order-book screenshots / PDFs / video
   - Manual quantity fields for precision
   - **Buy Pressure Ratio** = BUY QTY / (BUY QTY + SELL QTY) × 100
   - Distinguishes:
     - Pending buy vs sell order quantities
     - Actual executed volume (buy / sell)
     - Buyer-initiated vs seller-initiated executed volume
   - Visual pressure meter + copyable report

3. **Daily Opportunities**
   - Educational NGX and US equity watchlist cards with timestamps (WAT)
   - Filter NG only / US only / All
   - Clear guidance to cross-check with Chart and Order Book modules

### Site integration
- Nav link **AI Stock Analyser** added on Home, About, Services, Projects, Blog, Contact, FAQ
- Footer quick-link added on those pages
- Services page: new service block with direct button to the analyser
- `sitemap.xml` entry added (priority 0.9, lastmod 2026-12-23)

### Important limitations (documented on the page)
- Educational decision-support only — not financial advice and does not place trades
- True live authorized NGX / US market-data feeds require backend contracts and API keys; the opportunities panel uses illustrative snapshots with live timestamps
- Full multimodal AI vision models need a server-side model; this release uses browser OCR + structured rule analysis against your stated criteria

### Brand accents used on the analyser
- Olive #5E533C, clay #6D6268, ember #C45E0A, paper #F4EFE6, ink #241F18 (from I.ZINO CONCEPT palette)
