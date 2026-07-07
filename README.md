# Memory Semi Earnings Tracker · HIP-3 Perps

Dark-navy dashboard tracking quarterly earnings for Samsung, SK Hynix, and Micron — mapped to their Hyperliquid HIP-3 perpetual markets with live OHLCV, order book data, and early positioning leaderboards.

## Stack

- **React 19 + Vite** — fast dev/build
- **Tailwind CSS v4** — via Vite plugin (no PostCSS config needed)
- **lightweight-charts** — TradingView charts
- **Hyperliquid API** — live perp data via REST + WebSocket
- **GoldRush** — HIP-3 market resolution (optional)

## Quick Start

```bash
npm install
cp .env.example .env
# Add your GoldRush API key to .env (optional — fallback mappings work without it)
npm run dev
```

## Setup: GitHub + GoldRush API Key

### 1. Create a GitHub repo

1. Go to https://github.com/new
2. Name it `memory-semi-earnings` (or anything you like)
3. Leave it **empty** (no README, no .gitignore) — click **Create repository**
4. Copy the repo URL (e.g. `https://github.com/yourname/memory-semi-earnings.git`)

### 2. Push this code to GitHub

Open a terminal in the project folder, then:

```bash
# Initialize git (if not already done)
git init

# Stage everything
git add .

# First commit
git commit -m "feat: initial memory semi earnings dashboard"

# Point to your GitHub repo
git remote add origin https://github.com/YOURUSERNAME/YOURREPO.git

# Push
git branch -M main
git push -u origin main
```

> Replace `YOURUSERNAME/YOURREPO` with your actual GitHub username and repo name.

### 3. Add your GoldRush API key

**Option A — Local dev only (simplest)**

1. Open `.env` in the project root
2. Replace the empty value:
   ```
   VITE_GOLDRUSH_API_KEY=cqt_rQYourActualKeyHere
   ```
3. Save. Vite hot-reloads automatically. The `.env` file is in `.gitignore` so it won't be committed.

**Option B — GitHub Actions / CI**

1. Go to your GitHub repo → **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret**
3. Name: `VITE_GOLDRUSH_API_KEY`
4. Value: your key
5. Click **Add secret**
6. Reference it in your workflow: `${{ secrets.VITE_GOLDRUSH_API_KEY }}`

**Option C — Vercel / Netlify deploy**

- **Vercel**: Project → Settings → Environment Variables → add `VITE_GOLDRUSH_API_KEY`
- **Netlify**: Site → Site configuration → Environment variables → add `VITE_GOLDRUSH_API_KEY`

> **Security note**: Never commit your actual `.env` file or paste API keys into source code. The `.gitignore` already excludes `.env` — but `.env.example` with a placeholder value is safe to commit so teammates know what keys are needed.

### 4. Get a GoldRush API key

1. Go to https://goldrush.dev
2. Sign up / log in
3. Create a new project
4. Copy your API key (starts with `cqt_`)

The dashboard works **without** a GoldRush key using hardcoded fallback HIP-3 mappings — the key only enables dynamic market resolution.

## HIP-3 Ticker Mapping

| Company    | Stock | Hyperliquid HIP-3 |
|------------|-------|-------------------|
| Samsung    | SMSN  | xyz:SMSN-USDC     |
| SK Hynix   | SKHX  | xyz:SKHX-USDC     |
| Micron     | MU    | xyz:MU-USDC       |

## Data Sources

- **Earnings data**: Cached from public earnings databases (mock data matching actual Q1 2025 prints)
- **Live prices**: Hyperliquid WebSocket `allMids` + `trades`
- **Order book**: Hyperliquid `l2Book` REST + WS subscription
- **Candles**: Hyperliquid `candleSnapshot` REST API
- **Market context**: Hyperliquid `metaAndAssetCtxs`
- **HIP-3 resolution**: GoldRush API (with fallback static mapping)

## Project Structure

```
src/
  components/
    EarningsCard.jsx       # Main card with chart/book/positioning tabs
    PriceChart.jsx         # lightweight-charts OHLCV
    OrderBook.jsx          # L2 bid/ask visualization
    PositioningLeaderboard.jsx  # Early positioning tracker
    SummaryHeader.jsx      # Top-level stats
    WsStatus.jsx           # WebSocket connection indicator
  hooks/
    useMarketData.js       # WS + REST data orchestration
  lib/
    earnings.js            # Earnings data fetching + parsing
    hyperliquid.js         # HL REST + WebSocket client
    goldrush.js            # GoldRush HIP-3 resolution
  App.jsx
  main.jsx
  index.css                # Tailwind v4 + custom design tokens
```

## License

MIT
