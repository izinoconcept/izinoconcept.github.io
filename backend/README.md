# I.ZINO CONCEPT secure analyser backend (Render)

This backend replaces the static-site `/api` placeholder with a real FastAPI service. It supports verified JPEG/PNG/WEBP images, PDFs (text extraction + page rendering), and MP4/MOV/WEBM/M4V videos (timestamped FFmpeg frame sampling), then sends selected visual evidence to OpenAI for structured interpretation. Provider credentials remain server-side.

## What is implemented

- `GET /api/health`: provider readiness flags; never returns credentials.
- `POST /api/analyze/evidence`: authenticated multipart upload, content-signature checks, size/count limits, PDF parsing, video frame extraction, OpenAI visual analysis, source references, separate pending/executed order metrics and five-factor scoring.
- `GET /api/market/opportunities`: authenticated Twelve Data US watchlist quotes + daily candles and NGN Market company quotes + daily historical candles. NGX technical indicators are computed from NGN Market `detailed` chart rows. The fifth factor remains unavailable without an authorized order-book/aggressor feed, so a full five-factor BUY/SELL decision is withheld.
- CORS limited to `https://izinoconcept.github.io` by default.
- App access token (`ANALYSER_ACCESS_TOKEN`) separate from provider API keys.
- No uploads are saved to persistent storage; processing is in memory/temp files and temporary video files are deleted after analysis.

## Important limitations before production use

1. **NGN Market integration is configured for its documented endpoints.** `NGX_API_URL` must be `https://api.ngnmarket.com/v1/companies/{symbol}` and `NGX_CANDLES_URL` must be `https://api.ngnmarket.com/v1/companies/{symbol}/chart`. The backend sends `Authorization: Bearer ...`, requests one year of `format=detailed` candles, and reads `current_price`/`last_updated` from the company profile with a latest-candle fallback. Confirm your NGN Market plan grants access to both endpoints. Do not scrape Bamboo or other broker apps.
2. Twelve Data only scans the symbols in `US_WATCHLIST`; it is not an exhaustive US-market scanner. Confirm your Twelve Data plan's exchange coverage, real-time/delayed status, API quotas and display/redistribution rights.
3. The market endpoint intentionally returns WATCH candidates only because the live market-data integration does not include a live consolidated order-book/aggressor feed. Upload order-book evidence separately for the fifth confirmation.
4. Video files are sampled at controlled intervals, not processed as every frame. Increase sampling only after testing service memory/time limits.
5. This package does not include an antivirus/malware-scanning service, persistent user accounts, Redis-backed rate limits, or a durable audit database. The included in-memory rate limiter is per process. Add managed scanning, account-level authentication, Redis and audit storage before multi-user/public launch.
6. The OpenAI visual output is an interpretation, not an exchange-verified fact. Always verify extracted values against the original chart/order book.

## Deploy on Render

1. Push the complete project repository to GitHub, including root `render.yaml`, `backend/`, and `izinoconcept/` website files. Do not commit `.env` or secrets.
2. In Render choose **New → Blueprint**, connect that repository and apply the `render.yaml` blueprint. It creates the `izino-stock-analyser-api` web service using Docker.
3. In the Render service Environment tab, set:
   - `OPENAI_API_KEY` — your OpenAI API key.
   - `TWELVE_DATA_API_KEY` — your Twelve Data key.
   - `ANALYSER_ACCESS_TOKEN` — generate a long random secret (at least 32 random bytes), for example with `python -c "import secrets; print(secrets.token_urlsafe(48))"`, and save it securely so you can enter it into the analyser page.
   - `NGX_API_TOKEN` — your regenerated NGN Market key. The Blueprint supplies the documented `NGX_API_URL` and `NGX_CANDLES_URL` templates; do not replace them with the API base URL alone.
4. Deploy. Test `https://YOUR-SERVICE.onrender.com/api/health`. It should return healthy and booleans for configured providers.
5. Copy the Render service URL into `izinoconcept/assets/js/stock-analyser-config.js`, keeping `/api` at the end:
   `window.IZINO_ANALYSER_API_BASE = 'https://YOUR-SERVICE.onrender.com/api';`
6. Push the website change to the GitHub Pages repository. Open `https://izinoconcept.github.io/stock-analyser.html`, enter the same `ANALYSER_ACCESS_TOKEN` into the private access field and save for the current browser session.
7. Test a small JPG first, then a short MP4, then a PDF. Check Render logs if an upload fails.

## Render service settings

- Runtime: Docker
- Dockerfile: `backend/Dockerfile`
- Docker context: `backend`
- Health check: `/api/health`
- Port: Render `PORT` (default 10000), bound to `0.0.0.0`

## Environment variables

See `.env.example`. Configure secrets only in Render Dashboard → service → Environment. Never place OpenAI, Twelve Data or NGX provider keys in website JavaScript or GitHub.

## Local run

From `backend/`:

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
export ANALYSER_ACCESS_TOKEN='replace-with-a-long-random-secret'
export OPENAI_API_KEY='...'
uvicorn main:app --host 0.0.0.0 --port 10000
```

For local browser testing, set `ALLOWED_ORIGINS` to the exact local frontend origin as well as the production site origin.
