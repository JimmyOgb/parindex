'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  RotateCcw,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import type { ChartPayload, ParitySnapshot } from '@/lib/parindex';
import { formatUsdCompact } from '@/lib/parindex';
import {
  buildAdversarialBasket,
  buildSampleBaskets,
  computeBasketNav,
} from '@/lib/basket';
import { SiteNav } from '@/components/SiteNav';
import { TerminalClient } from '@/components/TerminalClient';

type BasketMode = 'liquidity-core' | 'parity-alpha' | 'adversarial';

export function WorkspaceShell({
  initialSnapshot,
  initialChart,
}: {
  initialSnapshot: ParitySnapshot;
  initialChart: ChartPayload | null;
}) {
  const [mode, setMode] = useState<BasketMode>('liquidity-core');

  const sampleBaskets = useMemo(
    () => buildSampleBaskets(initialSnapshot.assets),
    [initialSnapshot.assets]
  );

  const activeDefinition = useMemo(() => {
    if (mode === 'adversarial') {
      return buildAdversarialBasket(initialSnapshot.assets);
    }
    return (
      sampleBaskets.find((b) => b.id === mode) ?? sampleBaskets[0]
    );
  }, [mode, sampleBaskets, initialSnapshot.assets]);

  const computed = useMemo(
    () => computeBasketNav(activeDefinition, initialSnapshot.assets),
    [activeDefinition, initialSnapshot.assets]
  );

  const driftSign = computed.weightedDriftBps >= 0 ? '+' : '';

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col">
      <SiteNav
        rightSlot={
          <span className="inline-flex items-center gap-1.5 rounded border border-[#1B253B] bg-[#0B101D] px-2.5 py-1 font-mono text-[10px] text-slate-300">
            <Wallet className="h-3 w-3 text-[#818CF8]" />
            Wallet Optional (Swap Only)
          </span>
        }
      />

      {/* Preloaded Index Basket & Adversarial Validation Gate Bar */}
      <section className="border-b border-[#1B253B] bg-[#070B14] bg-quant-grid">
        <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#818CF8]" />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                Preloaded Index Baskets
              </span>
              <span className="rounded border border-[#6366F1]/30 bg-[#6366F1]/10 px-2 py-0.5 font-mono text-[10px] text-[#818CF8]">
                LIVE COINGECKO FEED
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {sampleBaskets.map((basket, index) => {
                const isActive = mode === basket.id;
                return (
                  <button
                    key={basket.id}
                    type="button"
                    onClick={() => setMode(basket.id as BasketMode)}
                    className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-[11px] font-medium transition ${
                      isActive
                        ? 'border-[#6366F1] bg-[#6366F1]/20 text-[#818CF8]'
                        : 'border-[#1B253B] bg-[#0B101D] text-slate-300 hover:border-[#6366F1]/50 hover:text-slate-100'
                    }`}
                  >
                    <span className="text-[10px] opacity-75">
                      0{index + 1}
                    </span>
                    {basket.name}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setMode('adversarial')}
                className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono text-[11px] font-semibold transition ${
                  mode === 'adversarial'
                    ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Try to Break It (Invalid Basket)
              </button>
            </div>
          </div>

          {/* Validation Gate Status or Live Basket NAV Strip */}
          {!computed.validation.valid ? (
            <div className="rounded-lg border border-rose-500/50 bg-rose-950/30 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-rose-300">
                    VALIDATION GATE REJECTED — EXECUTION BLOCKED
                  </span>
                  <span className="rounded border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] tabular-nums text-rose-200">
                    Weight Sum: {computed.validation.weightSumPct.toFixed(2)}%
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('liquidity-core')}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-600 bg-[#0B101D] px-2.5 py-1 font-mono text-[11px] text-slate-200 hover:border-[#6366F1]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset to Valid Basket
                </button>
              </div>
              <p className="font-mono text-[11px] text-rose-200/80">
                Attempted basket: {computed.definition.name} (
                {computed.definition.methodology})
              </p>
              <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {computed.validation.errors.map((err) => (
                  <li
                    key={err}
                    className="rounded border border-rose-500/30 bg-[#070B14]/80 px-2.5 py-1.5 font-mono text-[11px] text-rose-300"
                  >
                    {err}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#1B253B] bg-[#0B101D]/90 p-3.5 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-4 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    GATE PASS ({computed.validation.weightSumPct.toFixed(0)}%)
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-100">
                    {computed.definition.name}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-slate-400">
                  {computed.definition.methodology}
                </p>
              </div>

              <div className="lg:col-span-3 grid grid-cols-3 gap-2 font-mono">
                <div className="rounded border border-[#1B253B] bg-[#070B14] px-2.5 py-1.5">
                  <div className="text-[9px] uppercase text-slate-400">
                    Solana NAV
                  </div>
                  <div className="text-sm font-semibold tabular-nums text-slate-100">
                    ${computed.solanaNavUsd.toFixed(2)}
                  </div>
                </div>
                <div className="rounded border border-[#1B253B] bg-[#070B14] px-2.5 py-1.5">
                  <div className="text-[9px] uppercase text-slate-400">
                    Global Ref
                  </div>
                  <div className="text-sm font-semibold tabular-nums text-slate-300">
                    ${computed.globalRefNavUsd.toFixed(2)}
                  </div>
                </div>
                <div className="rounded border border-[#1B253B] bg-[#070B14] px-2.5 py-1.5">
                  <div className="text-[9px] uppercase text-slate-400">
                    Net Drift
                  </div>
                  <div className="text-sm font-semibold tabular-nums text-[#818CF8]">
                    {driftSign}
                    {computed.weightedDriftBps.toFixed(1)}b
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-1.5 sm:grid-cols-4 font-mono">
                {computed.components.map((comp) => (
                  <div
                    key={comp.solanaAddress}
                    className="rounded border border-[#1B253B] bg-[#070B14] px-2.5 py-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-100">
                        {comp.symbol}
                      </span>
                      <span className="tabular-nums text-[#818CF8]">
                        {comp.weightPct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between text-[10px] tabular-nums text-slate-400">
                      <span>${comp.solanaDexPrice.toFixed(2)}</span>
                      <span>{formatUsdCompact(comp.solanaLiquidityUsd)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Existing ParIndex Interactive Workspace (100% preserved logic & API calls) */}
      <TerminalClient
        initialSnapshot={initialSnapshot}
        initialChart={initialChart}
      />
    </div>
  );
}
