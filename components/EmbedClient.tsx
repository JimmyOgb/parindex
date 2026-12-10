'use client';

import React, { useEffect, useState } from 'react';
import type { ChartPayload, Verdict } from '@/lib/parindex';
import { ParityChart } from '@/components/ParityChart';

function verdictBadgeClass(verdict: Verdict): string {
  switch (verdict) {
    case 'SOLANA PREMIUM':
      return 'border-amber-500/40 bg-amber-500/10 text-amber-300';
    case 'SOLANA DISCOUNT':
      return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
    case 'THIN LIQUIDITY':
      return 'border-rose-500/40 bg-rose-500/10 text-rose-300';
    default:
      return 'border-slate-500/40 bg-slate-500/10 text-slate-300';
  }
}

export function EmbedClient({ initialData }: { initialData: ChartPayload }) {
  const [data, setData] = useState<ChartPayload>(initialData);

  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/chart/${initialData.address}`);
        if (res.ok) {
          const fresh = (await res.json()) as ChartPayload;
          setData(fresh);
        }
      } catch {
        // Keep existing data on transient network errors
      }
    }, 45000);
    return () => clearInterval(id);
  }, [initialData.address]);

  const sign = data.driftBps >= 0 ? '+' : '';

  return (
    <div className="min-h-screen bg-[#080A0D] p-3 text-slate-100">
      <div className="mx-auto max-w-3xl rounded-lg border border-[#1D2430] bg-[#0E1217] p-3.5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-serif text-lg font-medium text-slate-100">
              {data.symbol}
            </span>
            <span className="text-xs text-slate-400 truncate max-w-[200px]">
              {data.name}
            </span>
            <span
              className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${verdictBadgeClass(
                data.verdict
              )}`}
            >
              {data.verdict}
            </span>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
            <div>
              <span className="text-slate-500 mr-1">SOL DEX</span>
              <span className="font-semibold text-slate-100">
                ${data.solanaDexPrice.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 mr-1">REF</span>
              <span className="text-[#D4A853]">
                ${data.globalRefPrice.toFixed(2)}
              </span>
            </div>
            <div
              className={`font-semibold ${
                data.driftBps >= 0 ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {sign}
              {data.driftBps.toFixed(1)} bps
            </div>
          </div>
        </div>

        <ParityChart
          symbol={data.symbol}
          ohlcv={data.ohlcv}
          globalRefPrice={data.globalRefPrice}
          poolName={data.pool?.name}
          height={210}
          compact
        />

        <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono text-slate-500">
          <span>ParIndex Live Embed · Auto-refreshes every 45s</span>
          <span className="text-slate-400">Data by CoinGecko API</span>
        </div>
      </div>
    </div>
  );
}
