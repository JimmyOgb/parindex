'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import type { OhlcvPoint } from '@/lib/parindex';

interface ParityChartProps {
  symbol: string;
  ohlcv: OhlcvPoint[];
  globalRefPrice: number;
  poolName?: string;
  height?: number;
  compact?: boolean;
}

type ChartMode = 'price' | 'drift';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: OhlcvPoint }>;
  mode: ChartMode;
  globalRefPrice: number;
}

function CustomTooltip({ active, payload, mode, globalRefPrice }: CustomTooltipProps) {
  if (!active || !payload || !payload[0]) return null;
  const pt = payload[0].payload;
  const sign = pt.driftBpsVsRef >= 0 ? '+' : '';
  return (
    <div className="rounded border border-[#2A3342] bg-[#0B0F14]/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <div className="font-mono text-[11px] text-slate-400 mb-1">
        {pt.label} UTC
      </div>
      {mode === 'price' ? (
        <div className="space-y-0.5 font-mono tabular-nums">
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Close</span>
            <span className="text-slate-100 font-semibold">${pt.close.toFixed(2)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">H / L</span>
            <span className="text-slate-300">
              ${pt.high.toFixed(2)} / ${pt.low.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Global Ref</span>
            <span className="text-[#D4A853]">${globalRefPrice.toFixed(2)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Spread</span>
            <span
              className={
                pt.driftBpsVsRef >= 0 ? 'text-amber-400' : 'text-emerald-400'
              }
            >
              {sign}
              {pt.driftBpsVsRef.toFixed(1)} bps
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-0.5 font-mono tabular-nums">
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Drift vs Ref</span>
            <span
              className={
                pt.driftBpsVsRef >= 0 ? 'text-amber-400 font-semibold' : 'text-emerald-400 font-semibold'
              }
            >
              {sign}
              {pt.driftBpsVsRef.toFixed(1)} bps
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Pool Close</span>
            <span className="text-slate-200">${pt.close.toFixed(2)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Vol (1h)</span>
            <span className="text-slate-300">${pt.volume.toFixed(0)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function ParityChart({
  symbol,
  ohlcv,
  globalRefPrice,
  poolName,
  height = 260,
  compact = false,
}: ParityChartProps) {
  const [mode, setMode] = useState<ChartMode>('price');

  if (!ohlcv || ohlcv.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded border border-[#1D2430] bg-[#0B0E13] text-xs text-slate-400"
        style={{ height }}
      >
        <span>No hourly OHLCV candles returned for {symbol} pool.</span>
        <span className="mt-1 text-[10px] text-slate-500">Data by CoinGecko API</span>
      </div>
    );
  }

  const closes = ohlcv.map((d) => d.close);
  const minVal = Math.min(...closes, globalRefPrice);
  const maxVal = Math.max(...closes, globalRefPrice);
  const pad = Math.max((maxVal - minVal) * 0.15, maxVal * 0.002);

  return (
    <div className="rounded border border-[#1D2430] bg-[#0B0E13] p-3">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            {poolName ? `${poolName} · 72h Hourly` : `${symbol} · 72h Hourly`}
          </span>
        </div>
        <div className="flex items-center gap-1 rounded border border-[#1D2430] bg-[#080A0D] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setMode('price')}
            className={`rounded px-2 py-0.5 font-mono transition ${
              mode === 'price'
                ? 'bg-[#1D2430] text-[#D4A853]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Price vs Ref
          </button>
          <button
            type="button"
            onClick={() => setMode('drift')}
            className={`rounded px-2 py-0.5 font-mono transition ${
              mode === 'drift'
                ? 'bg-[#1D2430] text-[#D4A853]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Drift (bps)
          </button>
        </div>
      </div>

      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={ohlcv}
            margin={{ top: 6, right: 8, left: compact ? -14 : 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="parindexGoldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#D4A853" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#D4A853" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="parindexEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#171D26" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'var(--font-mono)' }}
              tickLine={false}
              axisLine={{ stroke: '#1D2430' }}
              minTickGap={28}
            />
            {mode === 'price' ? (
              <>
                <YAxis
                  domain={[minVal - pad, maxVal + pad]}
                  tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `$${v.toFixed(v >= 100 ? 0 : 2)}`}
                  width={54}
                />
                <ReferenceLine
                  y={globalRefPrice}
                  stroke="#D4A853"
                  strokeDasharray="4 4"
                  strokeOpacity={0.85}
                  label={
                    compact
                      ? undefined
                      : {
                          value: `Ref $${globalRefPrice.toFixed(2)}`,
                          position: 'insideTopRight',
                          fill: '#D4A853',
                          fontSize: 10,
                        }
                  }
                />
                <Area
                  type="monotone"
                  dataKey="close"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#parindexEmeraldGrad)"
                  isAnimationActive={true}
                  animationDuration={450}
                />
              </>
            ) : (
              <>
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${v > 0 ? '+' : ''}${v.toFixed(0)}`}
                  width={54}
                />
                <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" />
                <Bar
                  dataKey="driftBpsVsRef"
                  fill="#D4A853"
                  radius={[2, 2, 0, 0]}
                  isAnimationActive={true}
                  animationDuration={450}
                />
              </>
            )}
            <Tooltip
              content={<CustomTooltip mode={mode} globalRefPrice={globalRefPrice} />}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-[#151B24] pt-2 text-[10px] font-mono text-slate-500">
        <span>
          {mode === 'price'
            ? 'Dashed line = Global RWA Reference Price'
            : 'Hourly close spread vs current Global RWA Reference'}
        </span>
        <span className="text-slate-400">Data by CoinGecko API</span>
      </div>
    </div>
  );
}
