'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  Activity,
  ArrowUpDown,
  Check,
  Code2,
  Copy,
  Crosshair,
  ExternalLink,
  Filter,
  Radar,
  Search,
  Share2,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  ChartPayload,
  ParityAsset,
  ParitySnapshot,
  Verdict,
} from '@/lib/parindex';
import { formatUsdCompact, getWidestSpreadAsset } from '@/lib/parindex';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { DailyBriefPanel } from '@/components/DailyBriefPanel';
import { EmbedPopover } from '@/components/EmbedPopover';
import { ParityChart } from '@/components/ParityChart';
import { ShareBriefModal } from '@/components/ShareBriefModal';
import { SwapPanel } from '@/components/SwapPanel';

type SortKey = 'absDriftBps' | 'solanaLiquidityUsd' | 'solanaVolume24hUsd' | 'globalMarketCapUsd';
type IssuerFilter = 'ALL' | 'XSTOCKS' | 'ONDO';

const POLL_INTERVAL_SECONDS = 45;

function getIssuer(asset: ParityAsset): 'XSTOCKS' | 'ONDO' | 'OTHER' {
  const hay = `${asset.name} ${asset.id}`.toLowerCase();
  if (hay.includes('ondo')) return 'ONDO';
  if (hay.includes('xstock')) return 'XSTOCKS';
  return 'OTHER';
}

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

export function TerminalClient({
  initialSnapshot,
  initialChart,
}: {
  initialSnapshot: ParitySnapshot;
  initialChart: ChartPayload | null;
}) {
  const [snapshot, setSnapshot] = useState<ParitySnapshot>(initialSnapshot);
  const [selectedAddress, setSelectedAddress] = useState<string>(
    initialSnapshot.assets[0]?.solanaAddress || ''
  );
  const [chartData, setChartData] = useState<ChartPayload | null>(initialChart);
  const [chartLoading, setChartLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const [verdictFilter, setVerdictFilter] = useState<'ALL' | Verdict>('ALL');
  const [issuerFilter, setIssuerFilter] = useState<IssuerFilter>('ALL');
  const [hideThinLiquidity, setHideThinLiquidity] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('solanaLiquidityUsd');
  const [sortDesc, setSortDesc] = useState(true);

  const [shareOpen, setShareOpen] = useState(false);
  const [embedAsset, setEmbedAsset] = useState<ParityAsset | null>(null);
  const [copiedRadarBlink, setCopiedRadarBlink] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [flashMap, setFlashMap] = useState<Record<string, 'emerald' | 'amber'>>({});

  const chartPanelRef = useRef<HTMLDivElement | null>(null);
  const selectedAddressRef = useRef(selectedAddress);
  selectedAddressRef.current = selectedAddress;
  const refreshingRef = useRef(refreshing);
  refreshingRef.current = refreshing;
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const flashTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    setMounted(true);
    return () => {
      Object.values(flashTimersRef.current).forEach(clearTimeout);
    };
  }, []);

  const selectedAsset: ParityAsset | null = useMemo(() => {
    return (
      snapshot.assets.find((a) => a.solanaAddress === selectedAddress) ||
      snapshot.assets[0] ||
      null
    );
  }, [snapshot.assets, selectedAddress]);

  const applySnapshotWithDiff = useCallback((fresh: ParitySnapshot) => {
    const prevByAddr = new Map(
      snapshotRef.current.assets.map((a) => [a.solanaAddress, a])
    );
    const nextFlashes: Record<string, 'emerald' | 'amber'> = {};

    for (const next of fresh.assets) {
      const prev = prevByAddr.get(next.solanaAddress);
      if (!prev) continue;
      const priceChanged = Math.abs(next.solanaDexPrice - prev.solanaDexPrice) > 1e-6;
      const driftChanged = Math.abs(next.driftBps - prev.driftBps) > 0.05;
      if (priceChanged || driftChanged) {
        nextFlashes[next.solanaAddress] =
          next.solanaDexPrice >= prev.solanaDexPrice ? 'emerald' : 'amber';
      }
    }

    if (Object.keys(nextFlashes).length > 0) {
      setFlashMap((prev) => ({ ...prev, ...nextFlashes }));
      for (const addr of Object.keys(nextFlashes)) {
        if (flashTimersRef.current[addr]) {
          clearTimeout(flashTimersRef.current[addr]);
        }
        flashTimersRef.current[addr] = setTimeout(() => {
          setFlashMap((curr) => {
            const copy = { ...curr };
            delete copy[addr];
            return copy;
          });
        }, 2000);
      }
    }

    setSnapshot(fresh);
  }, []);

  const loadChart = useCallback(async (address: string, silent = false) => {
    if (!address) return;
    if (!silent) setChartLoading(true);
    try {
      const res = await fetch(`/api/chart/${address}`, { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as ChartPayload;
        setChartData(data);
      }
    } finally {
      if (!silent) setChartLoading(false);
    }
  }, []);

  function handleSelectAsset(asset: ParityAsset) {
    setSelectedAddress(asset.solanaAddress);
    loadChart(asset.solanaAddress, false);
  }

  const runPoll = useCallback(
    async (silentChart = true) => {
      if (refreshingRef.current) return;
      setRefreshing(true);
      try {
        const res = await fetch('/api/parity', { cache: 'no-store' });
        if (res.ok) {
          const fresh = (await res.json()) as ParitySnapshot;
          applySnapshotWithDiff(fresh);
        }
        if (selectedAddressRef.current) {
          await loadChart(selectedAddressRef.current, silentChart);
        }
      } finally {
        setRefreshing(false);
      }
    },
    [applySnapshotWithDiff, loadChart]
  );

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (refreshingRef.current) return;
      void runPoll(true);
    }, POLL_INTERVAL_SECONDS * 1000);

    return () => clearInterval(timer);
  }, [runPoll]);

  const tapeAssets = useMemo(() => {
    return snapshot.assets
      .filter((a) => a.solanaLiquidityUsd >= 25000)
      .slice(0, 14);
  }, [snapshot.assets]);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.assets
      .filter((a) => {
        if (verdictFilter !== 'ALL' && a.verdict !== verdictFilter) return false;
        if (issuerFilter !== 'ALL' && getIssuer(a) !== issuerFilter) return false;
        if (hideThinLiquidity && a.solanaLiquidityUsd < 25000) return false;
        if (!q) return true;
        return (
          a.symbol.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.solanaAddress.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const diff = a[sortKey] - b[sortKey];
        return sortDesc ? -diff : diff;
      });
  }, [snapshot.assets, search, verdictFilter, issuerFilter, hideThinLiquidity, sortKey, sortDesc]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDesc(!sortDesc);
    } else {
      setSortKey(key);
      setSortDesc(true);
    }
  }

  const widestSpreadAsset = useMemo(
    () => getWidestSpreadAsset(snapshot.assets),
    [snapshot.assets]
  );

  const radarStatus = useMemo(() => {
    if (!widestSpreadAsset) {
      return {
        label: 'IN PARITY' as const,
        badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      };
    }
    if (widestSpreadAsset.absDriftBps >= 75) {
      return {
        label: 'ARBITRAGE ALERT' as const,
        badgeClass: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
      };
    }
    if (widestSpreadAsset.absDriftBps >= 25) {
      return {
        label: 'DRIFT DETECTED' as const,
        badgeClass: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
      };
    }
    return {
      label: 'IN PARITY' as const,
      badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    };
  }, [widestSpreadAsset]);

  function handleInspectSpread() {
    if (!widestSpreadAsset) return;
    handleSelectAsset(widestSpreadAsset);
    chartPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function handleCopyRadarBlink() {
    if (!widestSpreadAsset) return;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://parindex.vercel.app';
    const blinkUrl = `${origin}/api/actions/parity?address=${widestSpreadAsset.solanaAddress}`;
    await navigator.clipboard.writeText(blinkUrl);
    setCopiedRadarBlink(true);
    setTimeout(() => setCopiedRadarBlink(false), 1800);
  }

  const { headline } = snapshot;

  return (
    <div className="min-h-screen bg-[#080A0D] text-slate-100 flex flex-col">
      {/* Top Masthead */}
      <header className="sticky top-0 z-30 border-b border-[#1D2430] bg-[#080A0D]/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded border border-[#D4A853]/40 bg-[#D4A853]/10 font-serif text-lg font-semibold text-[#D4A853]">
              P
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold tracking-[0.18em] text-slate-100">
                  PARINDEX
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE SOLANA RWA
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Solana Tokenized Stock Parity & Drift Terminal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded border border-[#D4A853]/40 bg-[#D4A853]/10 px-3 py-1.5 font-mono text-xs font-medium text-[#D4A853] transition hover:bg-[#D4A853]/20"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share Data Story
            </button>
            {mounted && (
              <div className="wallet-adapter-wrapper">
                <WalletMultiButton
                  style={{
                    height: '32px',
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: '#131922',
                    border: '1px solid #232C3A',
                    borderRadius: '4px',
                    padding: '0 12px',
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Live RWA Parity Ticker Tape */}
      {tapeAssets.length > 0 && (
        <div className="border-b border-[#1D2430] bg-[#0B0E13]/95 overflow-hidden">
          <div className="mx-auto flex max-w-[1440px] items-center">
            <div className="shrink-0 border-r border-[#1D2430] bg-[#080A0D] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#D4A853]">
              RWA TAPE
            </div>
            <div className="relative flex-1 overflow-hidden">
              <div className="animate-parindex-marquee py-1.5">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex items-center gap-2 pr-2">
                    {tapeAssets.map((asset) => {
                      const sign = asset.driftBps >= 0 ? '+' : '';
                      const flash = flashMap[asset.solanaAddress];
                      const flashClass =
                        flash === 'emerald'
                          ? 'animate-flash-emerald border-emerald-400/50'
                          : flash === 'amber'
                          ? 'animate-flash-amber border-amber-400/50'
                          : 'border-[#1A212C]';
                      return (
                        <button
                          key={`${dup}-${asset.solanaAddress}`}
                          type="button"
                          onClick={() => handleSelectAsset(asset)}
                          className={`inline-flex items-center gap-2 rounded border bg-[#080A0D] px-2.5 py-0.5 font-mono text-[11px] transition hover:border-[#D4A853]/50 ${flashClass}`}
                        >
                          <span className="font-semibold text-slate-100">
                            {asset.symbol}
                          </span>
                          <span className="tabular-nums text-slate-300">
                            ${asset.solanaDexPrice.toFixed(2)}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.2 font-semibold tabular-nums ${
                              asset.driftBps >= 25
                                ? 'bg-amber-500/15 text-amber-300'
                                : asset.driftBps <= -25
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-slate-500/15 text-slate-300'
                            }`}
                          >
                            {sign}
                            {asset.driftBps.toFixed(1)} bps
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 space-y-6">
        {/* Headline Market Story Banner */}
        <section className="rounded-lg border border-[#1D2430] bg-gradient-to-br from-[#0E1217] via-[#0B0E13] to-[#080A0D] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-[#D4A853]">
              <Activity className="h-3.5 w-3.5" />
              Editorial Market Dispatch
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              Data by CoinGecko API · Updated{' '}
              {new Date(headline.generatedAt).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                timeZone: 'UTC',
              })}{' '}
              UTC
            </span>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-slate-50 leading-snug max-w-4xl">
            {headline.title}
          </h1>
          <p className="mt-2 text-sm text-slate-300 max-w-3xl leading-relaxed">
            {headline.summary}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded border border-[#1A212C] bg-[#080A0D]/80 px-3.5 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Solana DEX Reserves
              </div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-100">
                <AnimatedNumber
                  value={headline.totalSolanaLiquidityUsd}
                  format={formatUsdCompact}
                />
              </div>
            </div>
            <div className="rounded border border-[#1A212C] bg-[#080A0D]/80 px-3.5 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                24h Solana Volume
              </div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-100">
                <AnimatedNumber
                  value={headline.totalSolanaVolume24hUsd}
                  format={formatUsdCompact}
                />
              </div>
            </div>
            <div className="rounded border border-[#1A212C] bg-[#080A0D]/80 px-3.5 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Tracked xStocks
              </div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-100">
                <AnimatedNumber
                  value={headline.totalTrackedAssets}
                  format={(v) => Math.round(v).toString()}
                />
              </div>
            </div>
            <div className="rounded border border-[#1A212C] bg-[#080A0D]/80 px-3.5 py-2.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Parity Split
              </div>
              <div className="mt-1 font-mono text-xs tabular-nums text-slate-200 flex items-center gap-2">
                <span className="text-slate-300">{headline.atParityCount} Parity</span>
                <span className="text-amber-400">{headline.premiumCount} Prem</span>
                <span className="text-emerald-400">{headline.discountCount} Disc</span>
              </div>
            </div>
          </div>
        </section>

        {/* Live Parity Spread Radar Banner */}
        {widestSpreadAsset && (
          <section
            aria-label="Live Parity Spread Radar"
            className="rounded-lg border border-[#D4A853]/45 bg-gradient-to-r from-[#141820] via-[#0E1217] to-[#0B0E13] px-4 py-3.5 shadow-lg shadow-black/30"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded border border-[#D4A853]/50 bg-[#D4A853]/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#D4A853]">
                  <Radar className="h-3.5 w-3.5" />
                  Live Parity Spread Radar
                </span>

                <div className="flex items-center gap-2">
                  <span className="font-serif text-lg font-semibold text-slate-50">
                    {widestSpreadAsset.symbol}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${radarStatus.badgeClass}`}
                  >
                    {radarStatus.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                  <span>
                    <span className="text-slate-400 mr-1">SOL DEX</span>
                    <span className="font-semibold text-slate-100">
                      ${widestSpreadAsset.solanaDexPrice.toFixed(2)}
                    </span>
                  </span>
                  <span className="text-slate-600">vs</span>
                  <span>
                    <span className="text-slate-400 mr-1">CG REF</span>
                    <span className="font-semibold text-[#D4A853]">
                      ${widestSpreadAsset.globalRefPrice.toFixed(2)}
                    </span>
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-bold ${
                      widestSpreadAsset.driftBps >= 0
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {widestSpreadAsset.driftBps >= 0 ? '+' : ''}
                    {widestSpreadAsset.driftBps.toFixed(1)} bps
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleInspectSpread}
                  className="inline-flex items-center gap-1.5 rounded border border-[#D4A853]/50 bg-[#D4A853]/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#D4A853] transition hover:bg-[#D4A853]/25"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  Inspect Spread
                </button>
                <button
                  type="button"
                  onClick={handleCopyRadarBlink}
                  className="inline-flex items-center gap-1.5 rounded border border-[#232C3A] bg-[#080A0D] px-3 py-1.5 font-mono text-[11px] font-medium text-slate-200 transition hover:border-[#D4A853]/50"
                >
                  {copiedRadarBlink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied Blink
                    </>
                  ) : (
                    <>
                      <Zap className="h-3.5 w-3.5 text-[#D4A853]" />
                      Copy Solana Blink
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Auto-Written Daily Parity Brief (CoinGecko /insights + /rwas) */}
        <DailyBriefPanel refreshToken={snapshot.cachedAt} />

        {/* Main 2-Column Workspace: Parity Matrix + Deep-Dive Asset Panel */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Interactive Parity Matrix */}
          <div className="lg:col-span-7 flex flex-col rounded-lg border border-[#1D2430] bg-[#0E1217]">
            <div className="border-b border-[#1D2430] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-serif text-lg font-medium text-slate-100">
                    Solana Parity Matrix
                  </h2>
                  <span className="rounded border border-[#1D2430] bg-[#080A0D] px-2 py-0.5 font-mono text-[10px] text-slate-400">
                    Data by CoinGecko API
                  </span>
                </div>
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter ticker or mint..."
                    className="w-full rounded border border-[#232C3A] bg-[#080A0D] py-1.5 pl-8 pr-3 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-[#D4A853] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                  {(
                    [
                      'ALL',
                      'SOLANA PREMIUM',
                      'SOLANA DISCOUNT',
                      'AT PARITY',
                      'THIN LIQUIDITY',
                    ] as const
                  ).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVerdictFilter(v)}
                      className={`rounded border px-2.5 py-1 transition ${
                        verdictFilter === v
                          ? 'border-[#D4A853]/50 bg-[#D4A853]/15 text-[#D4A853]'
                          : 'border-[#1D2430] bg-[#080A0D] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                  {(
                    [
                      { key: 'ALL', label: 'ALL ISSUERS' },
                      { key: 'XSTOCKS', label: 'xSTOCKS' },
                      { key: 'ONDO', label: 'ONDO' },
                    ] as const
                  ).map((iss) => (
                    <button
                      key={iss.key}
                      type="button"
                      onClick={() => setIssuerFilter(iss.key)}
                      className={`rounded border px-2 py-1 transition ${
                        issuerFilter === iss.key
                          ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
                          : 'border-[#1D2430] bg-[#080A0D] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {iss.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setHideThinLiquidity((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 transition ${
                      hideThinLiquidity
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                        : 'border-[#1D2430] bg-[#080A0D] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Filter className="h-3 w-3" />
                    Hide Thin Liquidity (&lt;$25K)
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1D2430] bg-[#0B0E13] font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pl-4 pr-2">Asset</th>
                    <th className="py-2.5 px-2 text-right">Solana DEX</th>
                    <th className="py-2.5 px-2 text-right">Global Ref</th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('absDriftBps')}
                        className="inline-flex items-center gap-1 hover:text-slate-200"
                      >
                        Drift (bps)
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('solanaLiquidityUsd')}
                        className="inline-flex items-center gap-1 hover:text-slate-200"
                      >
                        Liquidity
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right hidden sm:table-cell">
                      <button
                        type="button"
                        onClick={() => toggleSort('solanaVolume24hUsd')}
                        className="inline-flex items-center gap-1 hover:text-slate-200"
                      >
                        24h Vol
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right">Verdict</th>
                    <th className="py-2.5 pl-2 pr-4 text-right">Embed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#161C26] text-xs">
                  {filteredAssets.map((asset) => {
                    const isSelected = selectedAsset?.solanaAddress === asset.solanaAddress;
                    const sign = asset.driftBps >= 0 ? '+' : '';
                    const rowFlash = flashMap[asset.solanaAddress];
                    const rowFlashClass =
                      rowFlash === 'emerald'
                        ? 'animate-flash-emerald'
                        : rowFlash === 'amber'
                        ? 'animate-flash-amber'
                        : '';
                    return (
                      <tr
                        key={asset.solanaAddress}
                        onClick={() => handleSelectAsset(asset)}
                        className={`cursor-pointer transition ${rowFlashClass} ${
                          isSelected
                            ? 'bg-[#D4A853]/10'
                            : 'hover:bg-[#131922]'
                        }`}
                      >
                        <td className="py-3 pl-4 pr-2">
                          <div className="flex items-center gap-2.5">
                            {asset.image && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={asset.image}
                                alt={asset.symbol}
                                className="h-6 w-6 rounded-full border border-[#232C3A] bg-[#080A0D] object-cover"
                              />
                            )}
                            <div>
                              <div className="font-mono font-semibold text-slate-100">
                                {asset.symbol}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate max-w-[130px]">
                                {asset.name}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-100">
                          ${asset.solanaDexPrice.toFixed(2)}
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-400">
                          ${asset.globalRefPrice.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right font-mono font-semibold tabular-nums ${
                            asset.driftBps >= 25
                              ? 'text-amber-400'
                              : asset.driftBps <= -25
                              ? 'text-emerald-400'
                              : 'text-slate-300'
                          }`}
                        >
                          {sign}
                          {asset.driftBps.toFixed(1)}
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-200">
                          {formatUsdCompact(asset.solanaLiquidityUsd)}
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-400 hidden sm:table-cell">
                          {formatUsdCompact(asset.solanaVolume24hUsd)}
                        </td>
                        <td className="py-3 px-2 text-right">
                          <span
                            className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${verdictBadgeClass(
                              asset.verdict
                            )}`}
                          >
                            {asset.verdict}
                          </span>
                        </td>
                        <td className="py-3 pl-2 pr-4 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEmbedAsset(asset);
                            }}
                            className="inline-flex items-center gap-1 rounded border border-[#232C3A] bg-[#080A0D] px-2 py-1 font-mono text-[10px] text-slate-300 transition hover:border-[#D4A853]/50 hover:text-[#D4A853]"
                            title={`Embed ${asset.symbol} live chart`}
                          >
                            <Code2 className="h-3 w-3 text-[#D4A853]" />
                            Embed Chart
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredAssets.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-8 text-center font-mono text-xs text-slate-500"
                      >
                        No Solana tokenized stocks match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Deep-Dive Asset Panel */}
          <div ref={chartPanelRef} className="lg:col-span-5 space-y-4">
            {selectedAsset ? (
              <div className="rounded-lg border border-[#1D2430] bg-[#0E1217] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-serif text-2xl font-medium text-slate-50">
                        {selectedAsset.symbol}
                      </h2>
                      <span
                        className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${verdictBadgeClass(
                          selectedAsset.verdict
                        )}`}
                      >
                        {selectedAsset.verdict}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {selectedAsset.name}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEmbedAsset(selectedAsset)}
                      className="inline-flex items-center gap-1.5 rounded border border-[#232C3A] bg-[#080A0D] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 transition hover:border-[#D4A853]/50"
                    >
                      <Code2 className="h-3.5 w-3.5 text-[#D4A853]" />
                      Embed Chart
                    </button>
                    <a
                      href={`/embed/${selectedAsset.solanaAddress}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-[#232C3A] bg-[#080A0D] px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:text-slate-100"
                      title="Open live embeddable chart"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                {/* Key Price Metrics */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded border border-[#1D2430] bg-[#080A0D] p-2.5">
                    <div className="font-mono text-[10px] uppercase text-slate-400">
                      Solana DEX
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-100">
                      <AnimatedNumber
                        value={selectedAsset.solanaDexPrice}
                        format={(v) => `$${v.toFixed(2)}`}
                      />
                    </div>
                  </div>
                  <div className="rounded border border-[#1D2430] bg-[#080A0D] p-2.5">
                    <div className="font-mono text-[10px] uppercase text-slate-400">
                      Global RWA Ref
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#D4A853]">
                      <AnimatedNumber
                        value={selectedAsset.globalRefPrice}
                        format={(v) => `$${v.toFixed(2)}`}
                      />
                    </div>
                  </div>
                  <div className="rounded border border-[#1D2430] bg-[#080A0D] p-2.5">
                    <div className="font-mono text-[10px] uppercase text-slate-400">
                      Parity Drift
                    </div>
                    <div
                      className={`mt-0.5 font-mono text-base font-semibold tabular-nums ${
                        selectedAsset.driftBps >= 0
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      <AnimatedNumber
                        value={selectedAsset.driftBps}
                        format={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} bps`}
                      />
                    </div>
                  </div>
                </div>

                {/* Interactive Recharts OHLCV / Drift Chart */}
                {chartLoading ? (
                  <div className="flex h-[260px] items-center justify-center rounded border border-[#1D2430] bg-[#0B0E13] font-mono text-xs text-slate-400">
                    Loading live hourly OHLCV from CoinGecko Onchain API...
                  </div>
                ) : (
                  <ParityChart
                    symbol={selectedAsset.symbol}
                    ohlcv={chartData?.ohlcv || []}
                    globalRefPrice={selectedAsset.globalRefPrice}
                    poolName={chartData?.pool?.name || selectedAsset.primaryPool?.name}
                    height={240}
                  />
                )}

                {/* What This Means Insight Callout */}
                <div className="rounded border border-[#D4A853]/30 bg-[#D4A853]/5 p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D4A853]">
                      <Sparkles className="h-3.5 w-3.5" />
                      What This Means
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
                      Data by CoinGecko API
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200">
                    {selectedAsset.insight}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between border-t border-[#D4A853]/20 pt-2 font-mono text-[11px]">
                    <span className="text-slate-400">
                      $10k Notional Impact
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        selectedAsset.driftBps >= 0
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      <AnimatedNumber
                        value={Math.abs(selectedAsset.driftBps)}
                        format={(v) =>
                          `$${((v / 10000) * 10000).toFixed(2)} ${
                            selectedAsset.driftBps >= 0 ? 'premium' : 'savings'
                          }`
                        }
                      />
                    </span>
                  </div>
                </div>

                {/* Pool Breakdown */}
                <div className="rounded border border-[#1D2430] bg-[#0B0E13] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                      Top Solana Liquidity Pools
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                      Mint: {selectedAsset.solanaAddress.slice(0, 6)}...
                      {selectedAsset.solanaAddress.slice(-4)}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {(chartData?.pools.length
                      ? chartData.pools
                      : selectedAsset.pools
                    )
                      .slice(0, 4)
                      .map((pool) => (
                        <div
                          key={pool.address}
                          className="flex items-center justify-between rounded bg-[#080A0D] px-2.5 py-1.5 font-mono text-[11px]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="rounded bg-[#171D26] px-1.5 py-0.5 text-[10px] text-slate-300">
                              {pool.dex}
                            </span>
                            <span className="truncate text-slate-200">
                              {pool.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 tabular-nums">
                            <span className="text-slate-300">
                              {formatUsdCompact(pool.reserveUsd)}
                            </span>
                            <span className="text-slate-500">
                              {formatUsdCompact(pool.volume24hUsd)} 24h
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Jupiter Swap V2 + Solana Blink */}
                <SwapPanel asset={selectedAsset} />
              </div>
            ) : null}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1D2430] bg-[#080A0D] py-4 px-4 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-500">
          <span>
            ParIndex — Solana Tokenized Stock Parity & Drift Terminal
          </span>
          <span className="text-slate-400">
            Data by CoinGecko API · Execution routed via Jupiter Swap V2
          </span>
        </div>
      </footer>

      <ShareBriefModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        snapshot={snapshot}
        selectedAsset={selectedAsset}
      />

      <EmbedPopover
        asset={embedAsset}
        onClose={() => setEmbedAsset(null)}
      />
    </div>
  );
}
