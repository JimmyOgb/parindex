# ParIndex — Solana Tokenized Stock Parity & Drift Terminal

[![Live Demo](https://img.shields.io/badge/Live%20Terminal-parindex.vercel.app-D4A853?style=for-the-badge)](https://parindex.vercel.app)
[![Solana Blink](https://img.shields.io/badge/Solana%20Actions-v2.1.3-10B981?style=for-the-badge)](https://parindex.vercel.app/actions.json)
[![Data](https://img.shields.io/badge/Data%20by-CoinGecko%20API-8DC63F?style=for-the-badge)](https://www.coingecko.com/en/api)
[![Track](https://img.shields.io/badge/Track-Analytics%2C%20Data%20%26%20Media-6366F1?style=for-the-badge)](#)

> **Live Production Terminal:** [https://parindex.vercel.app](https://parindex.vercel.app)  
> **Live Solana Blink Manifest:** [https://parindex.vercel.app/actions.json](https://parindex.vercel.app/actions.json)  
> **Built for:** CoinGecko × Superteam Long Tail Solana Hackathon — **Analytics, Data & Media** Track

![ParIndex Editorial Terminal](docs/screenshots/parindex-terminal.png)

---

## The Insight: *What the Numbers Actually Mean*

Tokenized equities on Solana (**xStocks** and on-chain RWA stocks like `NVDAx`, `TSLAx`, `CRCLx`, `SPCX`, `SPCXx`, `GOOGLx`, `MSTRx`) trade **24/7 on permissionless AMMs and CLMMs** (Raydium, Meteora, Orca), while traditional equity markets close evenings and weekends and global RWA aggregators reflect multi-venue reference prices.

Raw token prices alone don't tell a trader, analyst, or journalist whether an on-chain stock is **fairly priced, trading at a genuine arbitrageable spread, or simply trapped in a thin dust pool**.

**ParIndex** solves this deterministically from live CoinGecko Pro & Onchain API feeds:
1. **Parity Drift (bps & %):** Computes `(solanaDexPrice - globalRefPrice) / globalRefPrice * 10000` in real time across every active Solana tokenized stock.
2. **Execution Feasibility Verdict:** Classifies each asset into `AT PARITY` (`|drift| < 25 bps`), `SOLANA PREMIUM` (`>= +25 bps`), `SOLANA DISCOUNT` (`<= -25 bps`), or `THIN LIQUIDITY` (`reserves < $25,000`)—preventing stale dust pools from distorting the editorial headline.
3. **Plain-English Market Narrative:** Translates basis-point spreads into concrete **$10,000 notional execution impact**, backed by Solana pool reserve depth and 24h turnover.
4. **Media-Native Distribution:** Every asset has a live, auto-refreshing `<iframe>` embed widget (`/embed/[address]`), a 1-click X post / 3-tweet thread / newsletter blurb generator, and a native **Solana Blink (v2.1.3)** for instant USDC → xStock execution via **Jupiter Swap V2**.

---

## 60-Second Judge Verification Guide

Test the live deployment at **[https://parindex.vercel.app](https://parindex.vercel.app)** in under a minute:

1. **Inspect the Editorial Dispatch & Parity Matrix (`/`):**
   - Check the top **Editorial Market Dispatch** banner summarizing the largest liquid Solana equity drift, total DEX reserves, 24h volume, and parity split.
   - Sort the **Solana Parity Matrix** by `Drift (bps)`, `Liquidity`, or `24h Vol`, or filter by `SOLANA PREMIUM`, `SOLANA DISCOUNT`, `AT PARITY`, or `THIN LIQUIDITY`.
2. **Toggle 72h Price vs. Drift (bps) & Read the Insight:**
   - Click any row (e.g., `NVDAX`, `TSLAX`, `SPCXX`). In the Deep-Dive panel, toggle **`Price vs Ref`** ↔ **`Drift (bps)`** on the 72-hour hourly OHLCV chart and read the **"What This Means"** callout.
3. **Test Live Substack/Mirror `<iframe>` Embeds (`/embed/[address]`):**
   - Click **`Copy Embed Code`** or the external-link icon to open [`/embed/Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh`](https://parindex.vercel.app/embed/Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh) — a borderless widget that auto-refreshes every 45s.
4. **Generate a Shareable X Data Story:**
   - Click **`Share Data Story`** in the header to inspect the deterministic `<280`-char X post, 3-tweet thread, and Markdown newsletter blurb generated from the live snapshot.
5. **Verify Solana Blink / Actions v2.1.3:**
   - Open [`/actions.json`](https://parindex.vercel.app/actions.json) or [`/api/actions/parity`](https://parindex.vercel.app/api/actions/parity) to inspect the live Solana Action card (`X-Action-Version: 2.1.3`, `Access-Control-Allow-Origin: *`), or click **`Preview on dial.to`** in the Swap panel.

---

## System Architecture

```mermaid
flowchart LR
  CG["CoinGecko Pro & Onchain API"] -->|"Markets, Platforms, Token Prices, Pools, 72h OHLCV (45s TTL cache)"| PE["ParIndex Parity Engine (lib/parindex.ts)"]
  PE -->|"GET /api/parity"| UI["Editorial Terminal (/)"]
  PE -->|"GET /api/chart/[address]"| UI
  PE -->|"GET /api/chart/[address]"| EMB["Borderless Embed (/embed/[address])"]
  UI -->|"Deterministic Narrative"| SHARE["Shareable X Thread & Newsletter Modal"]
  PE -->|"GET / POST /api/actions/parity"| BLINK["Solana Actions v2.1.3 (/actions.json)"]
  BLINK -->|"POST USDC -> xStock"| JUP["Jupiter Swap V2 (/swap/v2/order)"]
  UI -->|"Wallet Adapter"| JUP
```

---

## How CoinGecko API Is Used

All CoinGecko calls are proxied server-side (`app/api/...` and Server Components) with **45-second TTL caching** and `"Data by Coingecko API"` attribution displayed on every chart, matrix, insight card, embed widget, share modal, and footer.

| Endpoint | Purpose in ParIndex |
| :--- | :--- |
| `GET /coins/markets?category=tokenized-stock` | Discovers tokenized equities and retrieves **Global Aggregated RWA Reference Prices**, 24h change, and global market cap. |
| `GET /coins/list?include_platform=true` | Maps each tokenized stock ID to its canonical **Solana SPL mint address**. |
| `GET /onchain/simple/networks/solana/token_price/{addresses}` | Batch-fetches live **Solana DEX price**, **24h Solana volume**, and **total Solana pool reserves (USD)** with `include_24hr_vol=true&include_total_reserve_in_usd=true`. |
| `GET /onchain/networks/solana/tokens/{address}/pools` | Breaks down top Solana DEX pools (Raydium CLMM, Meteora, Orca, etc.) by reserve depth and 24h volume. |
| `GET /onchain/networks/solana/pools/{pool_address}/ohlcv/hour` | Powers the **72-hour hourly Price vs. Global Ref** and **Drift (bps)** interactive Recharts visualizations. |

---

## How Solana Is Used

- **Solana Actions & Blinks (v2.1.3):** Full CORS-compliant [`/actions.json`](https://parindex.vercel.app/actions.json) and [`/api/actions/parity`](https://parindex.vercel.app/api/actions/parity) (`OPTIONS` 200, `X-Action-Version: 2.1.3`, `X-Blockchain-Ids: solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp`) turning live parity intelligence into an executable Blink.
- **Jupiter Swap V2 Execution:** Server-side [`/api/jupiter/order`](app/api/jupiter/order/route.ts) integrates `https://api.jup.ag/swap/v2/order` to route `USDC` (`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`) into any tracked Solana tokenized stock.
- **Solana Wallet Adapter:** Built with `@solana/web3.js` and `@solana/wallet-adapter-react` (Wallet Standard auto-detection for Phantom, Solflare, Backpack) for direct transaction signing from the terminal.

---

## Screenshots

### 1. Editorial Terminal & Live Parity Matrix
![ParIndex Editorial Terminal](docs/screenshots/parindex-terminal.png)

### 2. Deep-Dive 72h Drift (bps) Chart & "What This Means" Insight
![ParIndex Chart and Insight](docs/screenshots/parindex-chart-insight.png)

### 3. Borderless Live Embeddable Widget (`/embed/[address]`)
![ParIndex Embed Widget](docs/screenshots/parindex-embed-widget.png)

### 4. Shareable X Data Story & Thread Generator
![ParIndex Share Brief Modal](docs/screenshots/parindex-share-brief.png)

---

## Local Development

```bash
git clone https://github.com/JimmyOgb/parindex.git
cd parindex
npm install
cp .env.example .env.local
```

Populate `.env.local` with your keys:
- `COINGECKO_API_KEY` — CoinGecko Pro API key
- `JUPITER_API_KEY` — Jupiter API key
- `NEXT_PUBLIC_APP_URL` — Public app URL (default `http://localhost:3000`)

Run the development server:

```bash
npm run dev
```

---

*Built from scratch in December 2026 for the CoinGecko × Superteam Long Tail Solana Hackathon (Analytics, Data & Media track). Data by Coingecko API.*
