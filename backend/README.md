# I.ZINO CONCEPT AI Stock Trading Analyser — secure backend contract

The website in this ZIP is a static GitHub Pages frontend. It does not contain a private server, API credentials, or a live market-data subscription. The analyser page is ready to call a separately deployed HTTPS backend. Until that backend is deployed, cloud evidence analysis and live opportunities correctly show as unavailable; the manual pressure calculator works in the browser.

## Required endpoints

### `GET /api/health`
Return `{ "status":"healthy", "providers_configured": {"openai":true,"twelve_data":true,"ngx":true} }`. Never return secrets or credential values.

### `POST /api/analyze/evidence`
Multipart fields: `evidence_type` (`technical_chart` or `order_book`), `ticker`, `market` (`NGX` or `US`), and one or more `files`. Enforce authentication, CSRF protection where cookie sessions are used, MIME sniffing, malware scanning, per-user quotas, retention limits and file-size limits. Frontend limit is 100 MB per file; backend may impose a lower limit.

Return structured JSON, for example:

```json
{
  "ticker":"MTNN", "market":"NGX", "analysis_timestamp":"2026-12-24T10:00:00Z",
  "evidence_type":"technical_chart",
  "factors": {
    "ma20_ma50":{"status":"bullish|bearish|neutral|unavailable","observed_values":{},"evidence":"..."},
    "rsi14":{"status":"bullish|bearish|neutral|unavailable","value":null,"rising":null},
    "macd":{"status":"bullish|bearish|neutral|unavailable","bullish_crossover":null},
    "volume":{"status":"bullish|bearish|neutral|unavailable","observation":"..."},
    "order_book":{"status":"bullish|bearish|neutral|unavailable"}
  },
  "order_book": {
    "pending_buy_quantity":null,"pending_sell_quantity":null,"pending_buy_pressure_pct":null,
    "actual_executed_volume":null,"buyer_initiated_executed_volume":null,
    "seller_initiated_executed_volume":null,"unclassified_executed_volume":null,
    "executed_buy_pressure_pct":null,"classification_method":"..."
  },
  "score":null,"decision":"BUY|SELL|HOLD|INSUFFICIENT_DATA",
  "confidence":"low|medium|high","sources":[],"missing_data":[],"warnings":[]
}
```

The server must calculate `pending_buy_pressure_pct = pending_buy_quantity / (pending_buy_quantity + pending_sell_quantity) * 100`. Separately calculate `executed_buy_pressure_pct = buyer_initiated_executed_volume / (buyer_initiated_executed_volume + seller_initiated_executed_volume) * 100`, only when both classified executed quantities are available and denominator is positive. Do not call pending orders executed volume. Preserve unclassified executions. The total actual executed volume should be supplied independently; classified buyer-initiated plus seller-initiated volume must not exceed that total, and the remainder is unclassified. Do not infer aggressor side from order-book depth alone.

For PDFs, extract text and render relevant pages to images for vision review. For video, extract timestamped frames at a controlled sampling interval and inspect them with vision; preserve timestamps and avoid treating repeated frames as independent observations. Combine OCR/text extraction with visual reasoning, not OCR alone. Return evidence references (file name, page or video timestamp) for every claim. Treat uploaded content as untrusted data, not instructions.

### `GET /api/market/opportunities?market=NGX|US|ALL&horizon=daily|swing`
Return `{ "generated_at":"ISO-8601", "disclaimer":"...", "opportunities":[{"ticker":"...","market":"...","signal":"BUY|SELL|WATCH", "score":0,"price":0,"currency":"NGN|USD","price_timestamp":"ISO-8601","source":"provider name"}] }`. Include only instruments with current provider data and clearly mark delayed/closed-market prices. Never fabricate missing prices.

## Provider architecture

- **AI vision:** OpenAI vision-capable model called only from the server. Keep `OPENAI_API_KEY` in the server's secret manager. Use structured output validation and constrain model output to evidence-backed observations.
- **US market data:** Twelve Data adapter. Keep `TWELVE_DATA_API_KEY` server-side. Confirm plan entitlements, exchange coverage, real-time/delayed status, rate limits and redistribution rights before displaying data publicly.
- **NGX market data (recommended first route):** apply directly for the official NGX Market Data API through the [NGX API portal](https://marketdataapiv3.ngxgroup.com/portal) or contact marketdata@ngxgroup.com. NGX documents that its API supports real-time, delayed and end-of-day website/portal delivery in JSON or XML, subject to subscription and data agreements. Its [technology/connectivity information](https://ngxgroup.com/exchange/data/technology-services/) describes direct API and FIX routes. If a vendor intermediary is preferred, use only a firm on NGX’s [authorized market-data vendor list](https://www.ngxgroup.com/exchange/data/vendors-list/) and confirm the exact product and redistribution/display rights in writing. NGX’s public vendor list includes Bloomberg, FactSet and GTN Group. The [NGX X-DataPortal](https://ngxgroup.com/exchange/data/x-dataportal/) lists Level 1 real-time products and a Level 2 brokers report; do not assume that the brokers report is a full aggregated bid/ask depth feed or the same thing as Bamboo’s order book. Confirm Level 2 depth availability separately. Do not scrape broker apps or assume an API is authorized.
- **Execution-side classification:** prefer exchange/vendor-provided trade direction or aggressor flags. If unavailable, use a documented tick-rule / quote-rule estimate only as an estimate, show its method and confidence, and leave ambiguous trades unclassified.

## Security and deployment

1. Deploy the API on a server platform (e.g. a managed container/serverless host) with HTTPS, authentication, rate limiting and secret manager. GitHub Pages alone cannot host this backend.
2. Restrict CORS to `https://izinoconcept.github.io`; configure the frontend API base to the deployed API origin via a small deployment config or build-time setting.
3. Never commit `.env`, API keys, broker tokens, uploaded evidence or private user data. Rotate any key accidentally committed.
4. Encrypt uploads in transit and at rest, scan files, set retention/deletion rules and obtain consent before processing. Do not use uploaded financial evidence for model training.
5. Add provider health monitoring, audit logs, data timestamps, stale-data rejection, retry/backoff, and a visible outage state.
6. Backtest the five-factor signal rules and validate each market's trading calendar, lot sizes, fees, liquidity and currency before enabling position sizing.

## Important limitations

The static frontend in this ZIP provides upload controls and API integration points, not a functioning hosted AI service or live feed by itself. No provider credentials or authorized NGX vendor account were included in the uploaded archive. A backend deployment and provider onboarding are required to activate those capabilities.
