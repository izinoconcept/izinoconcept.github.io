# AI Stock Trading Analyser – I.ZINO CONCEPT

5-confirmation technical analyser (MA, RSI, MACD, Volume, Order-book proxy).

## Features
- US stocks (Twelve Data free key)
- NGX / Nigerian stocks (NGN Market or Kobo key)
- Single or multi-ticker analysis
- Price + MA20 + MA50 chart
- Scoring: ≥3 = BUY · 2 = HOLD · ≤1 = SELL

## Deploy to GitHub Pages

1. Download this entire folder.
2. In your `izinoconcept` (or any) GitHub repo that powers https://izinoconcept.github.io:
   - Upload the `index.html` to the root, **or**
   - Upload the whole `stock-analyser` folder.
3. Commit & push.

After push it will be live at:
- https://izinoconcept.github.io/stock-analyser/   (if folder uploaded)
- or https://izinoconcept.github.io/index.html      (if you replace/overwrite root)

Your existing Android WebView APK will automatically show the new page.

## API Keys (required)
- **US**: Free key from https://twelvedata.com (800 calls/day)
- **NGX**: Free key from https://ngnmarket.com or https://koboterminal.com/api  
  (Free tiers have limited history – Hobby plan recommended for reliable MA50)

Keys are stored only in the browser (localStorage).

## Disclaimer
Educational tool only. Not financial advice. Markets involve risk of loss.
