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

## Navigation & Routes (3-Route Quantitative Index Terminal)

| Route | Purpose | Key Features |
| :--- | :--- | :--- |
| **`/`** | **Compact Landing Page** | Live **Basket NAV**, **Global Ref NAV**, weighted drift (`bps`), real-time component weights from `/api/parity`, dual CTAs (`Explore Live Index — No Wallet` → `/app`, `Verify Index Proof →` → `/proof`), and the **`01 → 03` walkthrough** (`Live Multi-Asset Feed` → `Weight Validation` → `Rebalanced NAV`). |
| **`/app`** | **Preloaded Index Workspace** | Wallet-optional workspace featuring **2 one-click sample baskets** (**Top-4 Liquidity RWA Core** and **High-Drift Parity Alpha**), an adversarial **Try to Break It (Invalid Basket)** button injecting a `115.00%` weight sum + invalid Solana mint to trigger the live `VALIDATION GATE REJECTED` panel, plus the full Solana Parity Matrix, 72h OHLCV drift chart, and Jupiter V2 Swap panel. |
| **`/proof`** | **Wallet-Free Verifier** | Read-only verification of live `/api/parity` CoinGecko pricing health/latency, deterministic index weight & NAV math (including the adversarial gate self-test), Solana RPC `getSlot`, `/api/actions/parity`, and `/actions.json` with **"Data by CoinGecko API"** attribution. |
| **`/embed/[address]` & `/actions.json`** | **Embeds & Solana Blinks** | Borderless auto-refreshing `<iframe>` parity widgets for media/articles and Solana Actions v2.1.3 Blinks manifest. |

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

1. **Inspect Live Basket NAV & `01 → 03` Pipeline (`/`):**
   - Review the live **Solana Basket NAV**, **Global Ref NAV**, **Weighted Drift (bps)**, and real-time component weights pulled from `/api/parity`, then click **`Explore Live Index — No Wallet`** to enter `/app`.
2. **Test Sample Baskets, Adversarial Gate & 72h Drift Chart (`/app`):**
   - Switch between **Top-4 Liquidity RWA Core** and **High-Drift Parity Alpha**, click **`Try to Break It (Invalid Basket)`** to trigger the `VALIDATION GATE REJECTED` panel (`115.00%` weight sum + invalid Solana mint), and inspect the **Solana Parity Matrix** & 72h chart (`Price vs Ref` ↔ `Drift (bps)`).
3. **Run the Wallet-Free System Verifier (`/proof`):**
   - Visit [https://parindex.vercel.app/proof](https://parindex.vercel.app/proof) to verify live CoinGecko `/api/parity` latency, deterministic index weight & NAV math, Solana RPC `getSlot`, `/api/actions/parity`, and `/actions.json`.
4. **Open the Live Embeddable Widget (`/embed/[address]`):**
   - Visit [https://parindex.vercel.app/embed/Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh](https://parindex.vercel.app/embed/Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh) to see the auto-refreshing borderless widget for Substack/Mirror articles, or click **Share Data Story** in the header.
5. **Verify `/actions.json` & Primary Live API Route via `curl`:**
   ```bash
   curl -s https://parindex.vercel.app/actions.json
   curl -s "https://parindex.vercel.app/api/parity"
   ```

---

## CoinGecko Data at Work (Architecture & Endpoints)

```mermaid
flowchart LR
    U["Terminal / Embed Widget / Blink Client"] -->|"GET /api/parity, /api/chart/[address], /api/actions/parity"| API["Next.js Server Proxy + 45s Edge Cache (lib/parindex.ts)"]
    API -->|"Markets, Mint Map, DEX Prices, Pools, 72h OHLCV"| CG["CoinGecko Pro & Onchain API"]
    API -->|"USDC -> xStock Order"| JUP["Jupiter Swap V2 (/swap/v2/order)"]
    U -->|"Wallet Adapter Sign"| RPC["Solana Mainnet RPC"]
```

| Endpoint | Purpose in App | Cache TTL |
| :--- | :--- | :--- |
| `/coins/markets?category=tokenized-stock` | Discovers tokenized equities and fetches global reference prices | 15s process snapshot; 45s edge, 120s stale |
| `/coins/list?include_platform=true` | Maps CoinGecko IDs to canonical Solana mints | 600s process cache |
| `/onchain/simple/networks/solana/token_price/{addresses}` | Batched on-chain price, 24h volume, and reserve | 15s process snapshot; 45s edge, 120s stale |
| `/onchain/networks/solana/tokens/{address}/pools?page=1` | Pool breakdown by Solana DEX and depth | 15s process cache |
| `/onchain/networks/solana/pools/{pool_address}/ohlcv/hour?limit=72` | Powers hourly price and drift chart | 15s process cache; chart edge 15s, stale 30s |

**Data by Coingecko API**

---

## Solana Integration

- **Jupiter Swap V2 (`/swap/v2/order`):** Server-side [`app/api/jupiter/order/route.ts`](app/api/jupiter/order/route.ts) routes `USDC` (`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`) into any tracked Solana tokenized stock.
- **Solana Wallet Adapter:** `@solana/web3.js` and `@solana/wallet-adapter-react` (Wallet Standard auto-detection for Phantom, Solflare, Backpack) for direct execution from the terminal.
- **Solana Actions & Blinks v2.1.3:** [`app/actions.json/route.ts`](app/actions.json/route.ts) and [`app/api/actions/parity/route.ts`](app/api/actions/parity/route.ts) serve CORS-compliant Blinks (`X-Action-Version: 2.1.3`, `X-Blockchain-Ids: solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp`).

---

## Screenshots

| Editorial Terminal & Parity Matrix | 72h Drift (bps) Chart & Insight |
| :---: | :---: |
| ![ParIndex Editorial Terminal](docs/screenshots/parindex-terminal.png) | ![ParIndex Chart and Insight](docs/screenshots/parindex-chart-insight.png) |

| Borderless Live Embed Widget (`/embed/[address]`) | Shareable X Data Story Modal |
| :---: | :---: |
| ![ParIndex Embed Widget](docs/screenshots/parindex-embed-widget.png) | ![ParIndex Share Brief Modal](docs/screenshots/parindex-share-brief.png) |

---

## Post-Hackathon Roadmap

- **Real-Time Drift Threshold Alerts:** Webhook, Telegram, and X bot notifications whenever a liquid xStock breaches `±50 bps` parity drift.
- **Weekend Depeg History Archive:** Persistent historical database of NYSE/NASDAQ market-closure weekend spreads vs. Monday open convergence.
- **Multi-Asset Basket Blinks:** One-click Solana Blinks to rebalance across thematic xStock baskets (e.g., AI Tech or S&P 500 trackers).

## Cache TTL Notes

Cache behavior in code: parity snapshot and pool results use a 15-second in-process TTL; chart results use the same short server cache. /api/parity returns s-maxage=45 and stale-while-revalidate=120; /api/chart/[address] returns 15/30 seconds. Jupiter order responses are no-store.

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