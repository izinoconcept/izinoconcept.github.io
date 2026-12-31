# I.ZINO CONCEPT analyser — Render deployment checklist

## Package layout

- `render.yaml` — Render Blueprint definition.
- `backend/` — FastAPI application, Dockerfile, dependencies and environment template.
- `izinoconcept/` — website files, analyser page and frontend API configuration.

When updating the existing GitHub Pages repository, place the **contents** of `izinoconcept/` in the same website directory/root from which the current homepage is published. Place `backend/` and `render.yaml` at the Git repository root so Render can find the Blueprint.

## 1. Prepare the repository

1. Back up the current GitHub Pages repository.
2. Copy the updated website files from `izinoconcept/` into the published website root (including `stock-analyser.html`, `assets/js/stock-analyser.js`, and `assets/js/stock-analyser-config.js`).
3. Add `backend/` and `render.yaml` at the GitHub repository root.
4. Commit and push. Do not upload `.env`, API keys, or private credentials.

## 2. Create the Render service

1. Connect your GitHub account to Render.
2. Open Render Dashboard → **New** → **Blueprint**.
3. Select the repository and apply `render.yaml`.
4. The service is named `izino-stock-analyser-api`. It uses Docker and `/api/health` as its health check.
5. The Blueprint uses Render's Free plan as a starting point. Free web services can spin down after inactivity and have limited CPU/RAM; video processing may be slow or fail on larger files. Upgrade the service plan if you need reliable continuous availability and heavier video processing.

## 3. Add private environment variables

In Render Dashboard → service → Environment, set:

| Variable | Value |
|---|---|
| `OPENAI_API_KEY` | Your private OpenAI API key |
| `OPENAI_MODEL` | `gpt-4.1-mini` (or another vision-capable model available to your API account) |
| `TWELVE_DATA_API_KEY` | Your Twelve Data API key |
| `ANALYSER_ACCESS_TOKEN` | A long random app password; generate with `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `ALLOWED_ORIGINS` | `https://izinoconcept.github.io` |
| `NGX_API_URL` | Authorized NGX provider's documented quote endpoint (leave blank until supplied) |
| `NGX_API_TOKEN` | Authorized NGX provider token (leave blank until supplied) |
| `NGX_CANDLES_URL` | Optional authorized daily OHLCV endpoint (leave blank until supplied) |

The NGX adapter currently sends `?symbol=TICKER` and a Bearer token. Provider authentication and response fields vary; confirm the exact NGX/vendor documentation and adjust the adapter if required. Do not scrape Bamboo or assume the public NGX data portal grants API credentials.

You can edit `NGX_WATCHLIST` and `US_WATCHLIST` in Render to set which symbols the daily scanner checks. The defaults are example watchlists, not an exhaustive market scan.

## 4. Deploy and verify backend

After saving environment variables, trigger a deploy. When it is live, open:

`https://YOUR-RENDER-SERVICE.onrender.com/api/health`

Expected shape:

```json
{
  "status": "healthy",
  "providers_configured": {
    "openai": true,
    "twelve_data": true,
    "ngx": false
  }
}
```

The booleans depend on which credentials/endpoints you configured. The health endpoint never returns key values.

## 5. Connect the GitHub Pages frontend

Edit `izinoconcept/assets/js/stock-analyser-config.js` and replace the placeholder with your actual Render URL:

```js
window.IZINO_ANALYSER_API_BASE = 'https://YOUR-RENDER-SERVICE.onrender.com/api';
```

Commit and push that file to the GitHub Pages website. Open:

`https://izinoconcept.github.io/stock-analyser.html`

Enter the same `ANALYSER_ACCESS_TOKEN` set in Render and choose **Save for this session**. The connection status should report which providers are configured.

## 6. Test in this order

1. A small PNG/JPG chart image.
2. A one-page PDF.
3. A short MP4/MOV/WEBM/M4V clip.
4. A Bamboo order-book screenshot with both pending quantities and actual trade prints visible.
5. The US daily opportunity watchlist.
6. NGX only after the authorized provider's endpoint, schema and credentials are confirmed.

The server currently enforces 50 MB per file, up to 8 files per request, and up to 30 PDF pages. Video is sampled at 4-second intervals up to 16 frames. These limits are configurable in Render environment variables.

## Current operational limits

- No NGX provider account or keys are included in the ZIP.
- No Bamboo private order-book feed is connected. Upload evidence is interpreted; pending depth is not mislabeled as executed volume.
- US scanning checks only configured symbols using Twelve Data daily candles. Order-book factor is unavailable, so the service withholds a full five-factor BUY/SELL decision and returns WATCH candidates.
- The in-memory rate limit is per running process; use Redis and account-level authentication before opening the API to multiple users.
- No antivirus service is bundled. Only upload files you trust. Uploads are not retained as permanent files, but are sent to OpenAI for analysis.
- AI vision observations can be wrong. Verify all quantities and indicator values against the original broker/chart screen.
