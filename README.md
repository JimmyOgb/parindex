# ParIndex

[![Track](https://img.shields.io/badge/CoinGecko%20%C3%97%20Superteam%20Long%20Tail%20Solana%20Hackathon-Analytics%2C%20Data%20%26%20Media-6366F1?style=for-the-badge)](#)
[![Live App](https://img.shields.io/badge/Live%20App-parindex.vercel.app-D4A853?style=for-the-badge)](https://parindex.vercel.app)
[![Demo Video](https://img.shields.io/badge/Watch%203--Min%20Demo-YouTube-FF0000?style=for-the-badge&logo=youtube)](https://youtu.be/zoq1Q6P0G8I)
[![Solana Blink](https://img.shields.io/badge/Solana%20Blink-actions.json%20v2.1.3-10B981?style=for-the-badge)](https://parindex.vercel.app/actions.json)

*The live parity terminal and embeddable drift widget for Solana tokenized stocks (xStocks), tracking real-time on-chain vs. TradFi basis-point spreads with one-click Jupiter V2 execution.*

**[Live App](https://parindex.vercel.app)** | **[▶ Watch 3-Min Demo Video](https://youtu.be/zoq1Q6P0G8I)** | **[Live Embed Widget](https://parindex.vercel.app/embed/Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh)** | **[Solana Blink (`actions.json`)](https://parindex.vercel.app/actions.json)**

[![Watch 3-Minute Live Demo](https://img.youtube.com/vi/zoq1Q6P0G8I/maxresdefault.jpg)](https://youtu.be/zoq1Q6P0G8I)

**[▶ Watch 3-Minute Live Demo](https://youtu.be/zoq1Q6P0G8I)**

---

## Why People Would Use This Next Week (Usefulness & Real-World Fit)

Tokenized equities on Solana (**xStocks** like `NVDAx`, `TSLAx`, `GOOGLx`, `MSTRx`, `CRCLx`) trade 24/7 on permissionless DEXs while traditional equity markets close evenings and weekends, yet raw token prices never tell traders or crypto journalists whether an on-chain stock is fairly priced, genuinely arbitrageable, or stuck in a thin dust pool. **ParIndex** computes real-time basis-point parity drift, classifies execution feasibility (`AT PARITY`, `SOLANA PREMIUM`, `SOLANA DISCOUNT`, `THIN LIQUIDITY`), and turns live spreads into embeddable media widgets, X threads, and one-click Solana Blinks.

### Cache TTL Notes
- **Live CoinGecko Pro & Onchain Data:** Discovers tokenized stocks, maps Solana SPL mints, batches DEX prices/reserves, and renders 72-hour hourly OHLCV drift with zero mocks.
- **Server-Side Key Proxying:** `COINGECKO_API_KEY` and `JUPITER_API_KEY` are kept strictly server-side inside `lib/parindex.ts` and `app/api/*`.
- **Vercel Edge + Server Caching:** 45s TTL caching (`s-maxage=45, stale-while-revalidate=120`) keeps the terminal, `/embed/[address]`, and Blinks fast and resilient.
- **Dust-Pool Gating & Validation:** Flags pools below `$25,000` reserves as `THIN LIQUIDITY` so illiquid pools never distort the editorial market dispatch.
- **Media-Native + Solana Actions v2.1.3:** Borderless `<iframe>` embeds, deterministic X thread generator, and executable Solana Blinks.

---

## 60-Second Judge Verification Guide (Live Production First)

Verify the live deployment at **[https://parindex.vercel.app](https://parindex.vercel.app)**:

1. **Inspect the Parity Matrix & 72h Drift Chart (`/`):**
   - Check the top **Editorial Market Dispatch**, sort the **Solana Parity Matrix** by `Drift (bps)` or `Liquidity`, click any asset (e.g., `NVDAX`, `TSLAX`), and toggle **`Price vs Ref`** ↔ **`Drift (bps)`** on the 72-hour chart.
2. **Open the Live Embeddable Widget (`/embed/[address]`):**
   - Visit [https://parindex.vercel.app/embed/Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh](https://parindex.vercel.app/embed/Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh) to see the auto-refreshing borderless widget for Substack/Mirror articles, or click **Share Data Story** in the header.
3. **Verify `/actions.json` & Primary Live API Route via `curl`:**
   ```bash
   curl -s https://parindex.vercel.app/actions.json
   curl -s "https://parindex.vercel.app/api/parity"
   ```

---

## How Coingecko API Is Used

```mermaid
flowchart LR
    U["Terminal / Embed Widget / Blink Client"] -->|"GET /api/parity, /api/chart/[address], /api/brief, /api/actions/parity"| API["Next.js Server Proxy + Edge Cache (lib/parindex.ts)"]
    API -->|"Markets, Mint Map, DEX Prices, Pools, 72h OHLCV, /insights, /rwas/markets"| CG["CoinGecko Pro & Onchain API"]
    API -->|"USDC -> xStock Order"| JUP["Jupiter Swap V2 (/swap/v2/order)"]
    U -->|"Wallet Adapter Sign"| RPC["Solana Mainnet RPC"]
```

| ParIndex Route | CoinGecko API Endpoints | Source File(s) | Feature Powered |
| :--- | :--- | :--- | :--- |
| `GET /api/parity` | `/coins/markets?category=tokenized-stock`, `/coins/list?include_platform=true`, `/onchain/simple/networks/solana/token_price/{addresses}`, `/onchain/networks/solana/tokens/{address}/pools` | [`app/api/parity/route.ts`](app/api/parity/route.ts), [`lib/parindex.ts`](lib/parindex.ts) | Live Parity Spread Radar, Solana Parity Matrix, RWA Tape, and `IN PARITY` / `DRIFT DETECTED` / `ARBITRAGE ALERT` verdicts |
| `GET /api/chart/[address]` | `/onchain/networks/solana/pools/{pool_address}/ohlcv/hour?limit=72`, `/onchain/networks/solana/tokens/{address}/pools` | [`app/api/chart/[address]/route.ts`](app/api/chart/[address]/route.ts), [`components/ParityChart.tsx`](components/ParityChart.tsx), [`app/embed/[address]/page.tsx`](app/embed/[address]/page.tsx) | 72-hour hourly Price vs. Global Ref & Drift (bps) chart and standalone `/embed/[address]` widget for writers |
| `GET /api/brief` | `/insights`, `/rwas/markets?asset_type=stock`, plus live parity rankings | [`app/api/brief/route.ts`](app/api/brief/route.ts), [`components/DailyBriefPanel.tsx`](components/DailyBriefPanel.tsx) | Auto-Written Daily Parity Brief (widest spread, multi-issuer RWA liquidity depth, CoinGecko Insights driver, X Thread & Markdown export) |
| `GET/POST /api/actions/parity` | `/coins/markets`, `/onchain/simple/networks/solana/token_price/{addresses}`, `/onchain/networks/solana/tokens/{address}/pools` | [`app/api/actions/parity/route.ts`](app/api/actions/parity/route.ts), [`app/actions.json/route.ts`](app/actions.json/route.ts) | Live Solana Actions / Blinks v2.1.3 metadata & spread-aware swap actions |

**Data by CoinGecko API**

---

## How Solana Is Used

- **Live Solana RWA Pools:** Discovers canonical Solana SPL mints for tokenized equities and tracks real-time pool reserves, 24h volume, and DEX pricing across Solana liquidity venues (Raydium, Orca, Meteora, etc.).
- **Solana Actions & Blinks (`/api/actions/parity`):** [`app/actions.json/route.ts`](app/actions.json/route.ts) and [`app/api/actions/parity/route.ts`](app/api/actions/parity/route.ts) serve CORS-compliant Blinks (`X-Action-Version: 2.1.3`, `X-Blockchain-Ids: solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp`), directly copyable from the **Live Parity Spread Radar** and asset Swap Panel.
- **Jupiter Swap V2 (`/swap/v2/order`):** Server-side [`app/api/jupiter/order/route.ts`](app/api/jupiter/order/route.ts) routes `USDC` (`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`) into any tracked Solana tokenized stock.
- **Solana Wallet Adapter:** `@solana/web3.js` and `@solana/wallet-adapter-react` (Wallet Standard auto-detection for Phantom, Solflare, Backpack) for direct execution from the terminal.

---

## Screenshots

| Live Parity Spread Radar & Matrix (`/`) | Auto-Written Daily Parity Brief (`GET /api/brief`) |
| :---: | :---: |
| ![ParIndex Live Parity Spread Radar](docs/screenshots/01-parity-spread-radar.png) | ![ParIndex Daily Parity Brief](docs/screenshots/02-daily-parity-brief.png) |

| Expanded Chart & `<iframe>` Embed Popover | Standalone Live Embed Widget (`/embed/[address]`) |
| :---: | :---: |
| ![ParIndex Chart and Embed Snippet](docs/screenshots/03-chart-and-embed-snippet.png) | ![ParIndex Standalone Embed Widget](docs/screenshots/04-standalone-embed-widget.png) |

---

## Post-Hackathon Roadmap

- **Real-Time Drift Threshold Alerts:** Webhook, Telegram, and X bot notifications whenever a liquid xStock breaches `±50 bps` parity drift.
- **Weekend Depeg History Archive:** Persistent historical database of NYSE/NASDAQ market-closure weekend spreads vs. Monday open convergence.
- **Multi-Asset Basket Blinks:** One-click Solana Blinks to rebalance across thematic xStock baskets (e.g., AI Tech or S&P 500 trackers).

## Cache TTL Notes

Cache behavior in code: parity snapshot and pool results use a 15-second in-process TTL; chart results use the same short server cache. /api/parity returns s-maxage=45 and stale-while-revalidate=120; /api/chart/[address] returns 15/30 seconds. Jupiter order responses are no-store.

## What's Next & Sustainability

- **Post-Hackathon Roadmap:** Expand coverage across newly launched Solana tokenized stocks (xStocks) and RWA pools, add historical parity-drift exports, and introduce customizable themes for borderless `/embed/[address]` widgets.
- **Sustainable Business Model (Zero-Incentive Fit):** Move beyond read-only retail dashboards by offering low-latency parity-break webhooks for market makers and arb desks, plus white-label `/embed` licenses for crypto newsletters, media outlets, and xStock issuers (selling derived signals and media widgets rather than raw API pass-throughs).

## Run Locally (Reproducible Setup)

~~~bash
git clone https://github.com/JimmyOgb/parindex.git
cd parindex
cp .env.example .env.local
npm install
npm run dev
~~~

| Environment variable | Purpose |
| --- | --- |
| COINGECKO_API_KEY | Server-side CoinGecko Pro authentication |
| JUPITER_API_KEY | Server-side Jupiter Swap V2 authentication |
| NEXT_PUBLIC_APP_URL | Canonical public origin for generated links |