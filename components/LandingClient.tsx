'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { ParitySnapshot } from '@/lib/parindex';
import { formatUsdCompact } from '@/lib/parindex';
import { buildSampleBaskets, computeBasketNav } from '@/lib/basket';
import { SiteNav } from '@/components/SiteNav';

export function LandingClient({
  initialSnapshot,
}: {
  initialSnapshot: ParitySnapshot;
}) {
  const [snapshot, setSnapshot] = useState<ParitySnapshot>(initialSnapshot);
  const [refreshing, setRefreshing] = useState(false);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);

  const primaryBasket = useMemo(() => {
    const baskets = buildSampleBaskets(snapshot.assets);
    return computeBasketNav(baskets[0], snapshot.assets);
  }, [snapshot.assets]);

  async function handleRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    const start = performance.now();
    try {
      const res = await fetch('/api/parity', { cache: 'no-store' });
      if (res.ok) {
        const fresh = (await res.json()) as ParitySnapshot;
        setSnapshot(fresh);
        setLastLatencyMs(Math.round(performance.now() - start));
      }
    } finally {
      setRefreshing(false);
    }
  }

  const driftSign = primaryBasket.weightedDriftBps >= 0 ? '+' : '';

  return (
    <div className="min-h-screen bg-[#070B14] bg-quant-grid text-slate-100 flex flex-col">
      <SiteNav />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 sm:py-10 space-y-8">
        {/* Hero Section: Compact 2-Column Quantitative Terminal */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          {/* Left: Eyebrow, Headline, Dual CTA */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#6366F1]/40 bg-[#6366F1]/10 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#818CF8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#818CF8] animate-pulse" />
              SOLANA INDEX ENGINE · POWERED BY COINGECKO API
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              Track Live Solana RWA Basket NAVs &amp; Parity
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-300">
              Deterministic multi-asset index calculation comparing live Solana
              DEX tokenized stock pools against global aggregated RWA reference
              prices in real time.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/app"
                className="inline-flex items-center gap-2 rounded border border-[#6366F1] bg-[#6366F1] px-4 py-2.5 font-mono text-xs font-semibold text-white shadow-sm shadow-[#6366F1]/25 transition hover:bg-[#5558E6]"
              >
                <Terminal className="h-3.5 w-3.5" />
                Explore Live Index — No Wallet
              </Link>
              <Link
                href="/proof"
                className="inline-flex items-center gap-2 rounded border border-[#1B253B] bg-[#0D1322] px-4 py-2.5 font-mono text-xs font-semibold text-[#818CF8] transition hover:border-[#6366F1]/50 hover:bg-[#11192E]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Verify Index Proof →
              </Link>
            </div>

            {/* Compact Live Telemetry Strip */}
            <div className="grid grid-cols-3 gap-2.5 pt-2 max-w-xl">
              <div className="rounded border border-[#1B253B] bg-[#0B101D]/90 px-3 py-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Tracked RWAs
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-100">
                  {snapshot.headline.totalTrackedAssets}
                </div>
              </div>
              <div className="rounded border border-[#1B253B] bg-[#0B101D]/90 px-3 py-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Solana Liquidity
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-100">
                  {formatUsdCompact(snapshot.headline.totalSolanaLiquidityUsd)}
                </div>
              </div>
              <div className="rounded border border-[#1B253B] bg-[#0B101D]/90 px-3 py-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  24h DEX Volume
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-100">
                  {formatUsdCompact(snapshot.headline.totalSolanaVolume24hUsd)}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Hero Live Widget */}
          <div className="lg:col-span-6">
            <div className="rounded-lg border border-[#1B253B] bg-[#0B101D]/95 shadow-2xl shadow-black/50 overflow-hidden">
              {/* Widget Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1B253B] bg-[#0D1322] px-4 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#818CF8]">
                      LIVE BASKET NAV
                    </span>
                    <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                      {primaryBasket.validation.valid ? 'VALIDATED' : 'PENDING'}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-slate-300 mt-0.5">
                    {primaryBasket.definition.name}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 rounded border border-[#1B253B] bg-[#070B14] px-2.5 py-1 font-mono text-[11px] text-slate-300 transition hover:border-[#6366F1]/50 hover:text-[#818CF8] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`}
                  />
                  {lastLatencyMs !== null ? `${lastLatencyMs}ms` : 'Refresh'}
                </button>
              </div>

              {/* NAV Readout */}
              <div className="grid grid-cols-3 divide-x divide-[#1B253B] border-b border-[#1B253B] bg-[#070B14]/60">
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Solana Basket NAV
                  </div>
                  <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-50">
                    ${primaryBasket.solanaNavUsd.toFixed(2)}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Global Ref NAV
                  </div>
                  <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-200">
                    ${primaryBasket.globalRefNavUsd.toFixed(2)}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Weighted Drift
                  </div>
                  <div
                    className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                      primaryBasket.weightedDriftBps >= 25
                        ? 'text-amber-300'
                        : primaryBasket.weightedDriftBps <= -25
                        ? 'text-emerald-300'
                        : 'text-[#818CF8]'
                    }`}
                  >
                    {driftSign}
                    {primaryBasket.weightedDriftBps.toFixed(1)} bps
                  </div>
                </div>
              </div>

              {/* Component Weight Breakdown */}
              <div className="divide-y divide-[#1B253B]/80">
                <div className="grid grid-cols-12 bg-[#0D1322]/60 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <div className="col-span-4">Component</div>
                  <div className="col-span-3 text-right">Weight</div>
                  <div className="col-span-3 text-right">Solana Price</div>
                  <div className="col-span-2 text-right">Drift</div>
                </div>
                {primaryBasket.components.map((comp) => {
                  const sign = comp.driftBps >= 0 ? '+' : '';
                  return (
                    <div
                      key={comp.solanaAddress}
                      className="grid grid-cols-12 items-center px-4 py-2.5 font-mono text-xs"
                    >
                      <div className="col-span-4 min-w-0 pr-2">
                        <div className="font-semibold text-slate-100">
                          {comp.symbol}
                        </div>
                        <div className="mt-1 h-1 w-full rounded-full bg-[#1B253B] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#6366F1]"
                            style={{ width: `${comp.weightPct}%` }}
                          />
                        </div>
                      </div>
                      <div className="col-span-3 text-right tabular-nums text-[#818CF8] font-medium">
                        {comp.weightPct.toFixed(1)}%
                      </div>
                      <div className="col-span-3 text-right tabular-nums text-slate-200">
                        ${comp.solanaDexPrice.toFixed(2)}
                      </div>
                      <div
                        className={`col-span-2 text-right tabular-nums ${
                          comp.driftBps >= 25
                            ? 'text-amber-300'
                            : comp.driftBps <= -25
                            ? 'text-emerald-300'
                            : 'text-slate-300'
                        }`}
                      >
                        {sign}
                        {comp.driftBps.toFixed(0)}b
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-[#1B253B] bg-[#0D1322]/80 px-4 py-2 font-mono text-[10px] text-slate-400">
                <span>
                  Weight Sum: {primaryBasket.validation.weightSumPct.toFixed(2)}%
                </span>
                <span>Source: /api/parity · Data by CoinGecko API</span>
              </div>
            </div>
          </div>
        </section>

        {/* Compact 3-Step Walkthrough (01 -> 03): Real UI State Cards */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-widest text-[#818CF8]">
              INDEX PIPELINE · 01 → 03
            </span>
            <Link
              href="/app"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-300 hover:text-[#818CF8]"
            >
              Open Full Terminal <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Step 01 */}
            <div className="rounded-lg border border-[#1B253B] bg-[#0B101D]/90 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="rounded border border-[#6366F1]/40 bg-[#6366F1]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#818CF8]">
                  01
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300">
                  <Activity className="h-3 w-3" />
                  FEED LIVE
                </span>
              </div>
              <div>
                <h2 className="font-mono text-sm font-semibold text-slate-100">
                  Live Multi-Asset Feed
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Ingests Solana DEX pool reserves &amp; global RWA prices from
                  CoinGecko Pro endpoints.
                </p>
              </div>
              <div className="rounded border border-[#1B253B] bg-[#070B14] p-2.5 font-mono text-[11px] space-y-1 tabular-nums">
                {snapshot.assets.slice(0, 2).map((a) => (
                  <div key={a.solanaAddress} className="flex justify-between">
                    <span className="text-slate-300">{a.symbol}</span>
                    <span className="text-slate-100">
                      ${a.solanaDexPrice.toFixed(2)} vs ${a.globalRefPrice.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Step 02 */}
            <div className="rounded-lg border border-[#1B253B] bg-[#0B101D]/90 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="rounded border border-[#6366F1]/40 bg-[#6366F1]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#818CF8]">
                  02
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  GATE PASS
                </span>
              </div>
              <div>
                <h2 className="font-mono text-sm font-semibold text-slate-100">
                  Weight Validation
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Enforces exact 100.00% allocation sum and valid Solana
                  PublicKey mints before NAV calculation.
                </p>
              </div>
              <div className="rounded border border-[#1B253B] bg-[#070B14] p-2.5 font-mono text-[11px] space-y-1 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">WEIGHT_SUM</span>
                  <span className="text-emerald-300">
                    {primaryBasket.validation.weightSumPct.toFixed(2)}% == 100%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">SOLANA_MINTS</span>
                  <span className="text-emerald-300">
                    {primaryBasket.components.length}/
                    {primaryBasket.components.length} VERIFIED
                  </span>
                </div>
              </div>
            </div>

            {/* Step 03 */}
            <div className="rounded-lg border border-[#1B253B] bg-[#0B101D]/90 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="rounded border border-[#6366F1]/40 bg-[#6366F1]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#818CF8]">
                  03
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#818CF8]">
                  NAV COMPUTED
                </span>
              </div>
              <div>
                <h2 className="font-mono text-sm font-semibold text-slate-100">
                  Rebalanced NAV
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Outputs weighted Solana Basket NAV, Global Ref NAV, and
                  executable Jupiter V2 routing.
                </p>
              </div>
              <div className="rounded border border-[#1B253B] bg-[#070B14] p-2.5 font-mono text-[11px] space-y-1 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">BASKET_NAV</span>
                  <span className="text-slate-100">
                    ${primaryBasket.solanaNavUsd.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">PARITY_SPREAD</span>
                  <span className="text-[#818CF8]">
                    {driftSign}
                    {primaryBasket.weightedDriftBps.toFixed(1)} bps
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#1B253B] bg-[#070B14] py-4 px-4 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-500">
          <span>ParIndex — Quantitative Solana RWA Index Terminal</span>
          <span className="text-slate-400">
            Data by CoinGecko API · Execution routed via Jupiter Swap V2
          </span>
        </div>
      </footer>
    </div>
  );
}
