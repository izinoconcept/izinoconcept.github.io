# i.zino concept website – free Five-Factor Share Analyser

This update keeps the existing website and replaces the misleading “AI/live scanner” expectations with a transparent, browser-only analysis tool.

## No paid backend or API
- No Cloudflare Dashboard or Worker.
- No Kobo Terminal / Kobo API.
- No OpenAI API or API key/token.
- No server-side upload or subscription data feed.
- PDF/image/video reading is performed in the browser using PDF.js and Tesseract.js loaded from public CDNs. An internet connection is needed to load these libraries; the selected files are not sent to an i.zino concept server.

## How to publish
1. Unzip this package.
2. Open the `izinoconcept/` folder.
3. Upload the **contents** of that folder to the root of the existing GitHub Pages repository, replacing the corresponding website files.
4. Keep the existing `assets/` folder structure. Do not upload the outer ZIP or this README as the site root.
5. Open `https://izinoconcept.github.io/analyser.html` and test on mobile and desktop.

## How the share analysis works
1. Choose NGX or US and enter the exact ticker.
2. Import daily CSV history containing Date, Price/Close and Volume. Use at least 60 dated sessions; 100+ is preferable. Dates must cover recent sessions and be in one exchange/currency only.
3. Upload research PDFs/screenshots/videos if you want OCR text extracted for manual review. The tool does not automatically turn analyst prose into a buy signal.
4. Upload order-book evidence, then type the exact total pending buy and sell quantities shown by the broker. OCR is not used to sum book rows because OCR can misread digits or column alignment.
5. For actual trades, provide CSV columns `Time,Price,Quantity,Bid,Ask`. Bid and ask must be the contemporaneous quote for each trade. Without those quotes, the trade is counted as executed volume but remains unclassified for aggressor direction.
6. Press Analyse. The five confirmations are worth 20 points each. BUY requires at least 4/5; SELL requires at most 1/5; otherwise HOLD. If any factor is unavailable, dates are missing, or the latest price session is more than seven calendar days old, BUY/SELL is withheld and the result is HOLD.

## Accuracy boundaries
- This is **not** a live NGX/US scanner. It cannot discover which shares are trading now or fetch live prices for free.
- It does not place orders, predict returns, or guarantee profit.
- Price history is user-supplied; verify ticker, dates, adjusted/close price, currency and volume units before analysis.
- MA20 uses current MA20 versus five sessions earlier and price relative to MA20; MA50 is displayed as a preferred context when available.
- RSI uses a 14-session Wilder-style calculation.
- MACD uses 12/26 EMAs and 9-period signal; bullish confirmation requires a crossover on the latest session. 60+ observations reduce warm-up effects; 100+ are preferred.
- Volume confirmation compares average volume on up sessions against down sessions in the latest ten observations. This is a simple proxy, not proof of institutional buying.
- Order-book quantities are pending/unfilled orders, not executed trades. They can be cancelled or changed and are only a snapshot.
- Buyer/seller aggressor direction is only assigned using each trade's own bid/ask quote. No uptick/downtick inference is used. Trades inside the spread or lacking quote data remain unclassified.
- A one-time broker best bid/ask snapshot is not sufficient to classify a whole day of trades.
- The PRO Research section displays extracted text for the user to inspect; it does not verify valuation assumptions, forecasts or report dates.
- Watchlist data is stored in the browser's localStorage on that device. Clearing browser data can erase it; it does not sync between devices.

## CSV examples

Daily prices:

```csv
Date,Price,Vol.
2026-12-16,12.50,1250000
2026-12-17,12.65,980000
2026-12-18,12.70,1500000
```

Trades with per-trade quotes:

```csv
Time,Price,Quantity,Bid,Ask
10:15:02,12.55,15000,12.50,12.55
10:16:11,12.50,5000,12.50,12.55
```

Use plain digits for quantities (e.g. `15000`) or quote comma-separated values (`"15,000"`). Do not mix different tickers in one input.

## Important
The website is static GitHub Pages. It has no automatic data feed. For genuinely live and dependable NGX order-book/trade data, a licensed broker/exchange feed is required; there is no safe way to promise real-time accuracy without a data source. This build deliberately avoids paid services as requested.
