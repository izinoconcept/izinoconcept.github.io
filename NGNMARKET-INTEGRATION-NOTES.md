# NGN Market integration notes

This build configures NGN Market using the documented endpoints:

- Company quote: `https://api.ngnmarket.com/v1/companies/{symbol}`
- Daily chart: `https://api.ngnmarket.com/v1/companies/{symbol}/chart?period=1y&format=detailed`
- Authentication: `Authorization: Bearer <NGN Market API key>`

The backend parses `data.current_price` and `data.last_updated` for the quote and `data.data` detailed chart rows for indicators. If quote fields are absent, the most recent chart close/date are used. Candle rows are sorted and validated. Missing volume is treated as unavailable, not zero.

Render environment variables:
- `NGX_API_URL=https://api.ngnmarket.com/v1/companies/{symbol}`
- `NGX_CANDLES_URL=https://api.ngnmarket.com/v1/companies/{symbol}/chart`
- `NGX_API_TOKEN=<regenerated private key>`

No API keys are included in this archive. The app remains WATCH-only because live Bamboo order-book and aggressor-side executed volume are not part of this feed.
