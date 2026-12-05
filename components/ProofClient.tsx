'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  CheckCircle2,
  Cpu,
  RefreshCw,
  Server,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { ParitySnapshot } from '@/lib/parindex';
import {
  buildAdversarialBasket,
  buildSampleBaskets,
  computeBasketNav,
} from '@/lib/basket';
import { SiteNav } from '@/components/SiteNav';

type ProofStatus = 'live' | 'verified' | 'failed';

interface PricingHealthCheck {
  status: ProofStatus;
  latencyMs: number | null;
  httpStatus: number | null;
  assetCount: number;
  cachedAt: string | null;
  error?: string;
}

interface IndexIntegrityCheck {
  status: ProofStatus;
  basketsChecked: number;
  weightSumOk: boolean;
  mintsVerifiedCount: number;
  navFormulaDeltaUsd: number;
  adversarialRejected: boolean;
  computedNavUsd: number;
  weightedDriftBps: number;
  error?: string;
}

interface SolanaRpcCheck {
  status: ProofStatus;
  endpoint: string;
  slot: number | null;
  rpcLatencyMs: number | null;
  actionsStatus: number | null;
  actionsJsonStatus: number | null;
  error?: string;
}

function StatusBadge({ status }: { status: ProofStatus }) {
  if (status === 'live') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
        live
      </span>
    );
  }
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-[#6366F1]/50 bg-[#6366F1]/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#818CF8]">
        <CheckCircle2 className="h-3 w-3" />
        verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-300">
      <XCircle className="h-3 w-3" />
      failed
    </span>
  );
}

export function ProofClient({
  initialSnapshot,
}: {
  initialSnapshot: ParitySnapshot;
}) {
  const [snapshot, setSnapshot] = useState<ParitySnapshot>(initialSnapshot);
  const [running, setRunning] = useState(false);

  const [pricingCheck, setPricingCheck] = useState<PricingHealthCheck>({
    status: initialSnapshot.assets.length > 0 ? 'live' : 'failed',
    latencyMs: null,
    httpStatus: null,
    assetCount: initialSnapshot.assets.length,
    cachedAt: initialSnapshot.cachedAt,
  });

  const [integrityCheck, setIntegrityCheck] = useState<IndexIntegrityCheck>(() =>
    evaluateIntegrity(initialSnapshot)
  );

  const [solanaCheck, setSolanaCheck] = useState<SolanaRpcCheck>({
    status: 'live',
    endpoint:
      process.env.NEXT_PUBLIC_SOLANA_RPC_URL ||
      'https://api.mainnet-beta.solana.com',
    slot: null,
    rpcLatencyMs: null,
    actionsStatus: null,
    actionsJsonStatus: null,
  });

  function evaluateIntegrity(snap: ParitySnapshot): IndexIntegrityCheck {
    try {
      const baskets = buildSampleBaskets(snap.assets);
      const computed = baskets.map((b) => computeBasketNav(b, snap.assets));
      const allValid = computed.every((c) => c.validation.valid);
      const primary = computed[0];
      const componentSum = primary
        ? primary.components.reduce((acc, c) => acc + c.navContributionUsd, 0)
        : 0;
      const formulaDelta = primary
        ? Math.abs(primary.solanaNavUsd - componentSum)
        : 0;

      const adv = computeBasketNav(
        buildAdversarialBasket(snap.assets),
        snap.assets
      );
      const adversarialRejected =
        !adv.validation.valid && adv.validation.errors.length > 0;

      const passed =
        allValid &&
        baskets.length === 2 &&
        formulaDelta < 1e-9 &&
        adversarialRejected;

      return {
        status: passed ? 'verified' : 'failed',
        basketsChecked: baskets.length,
        weightSumOk: allValid,
        mintsVerifiedCount: primary?.components.length ?? 0,
        navFormulaDeltaUsd: formulaDelta,
        adversarialRejected,
        computedNavUsd: primary?.solanaNavUsd ?? 0,
        weightedDriftBps: primary?.weightedDriftBps ?? 0,
      };
    } catch (err) {
      return {
        status: 'failed',
        basketsChecked: 0,
        weightSumOk: false,
        mintsVerifiedCount: 0,
        navFormulaDeltaUsd: 0,
        adversarialRejected: false,
        computedNavUsd: 0,
        weightedDriftBps: 0,
        error: err instanceof Error ? err.message : 'Integrity check failed',
      };
    }
  }

  const runLiveVerification = useCallback(async () => {
    setRunning(true);

    // 1. CoinGecko Multi-Asset Pricing Health & Latency
    const parityStart = performance.now();
    try {
      const res = await fetch('/api/parity', { cache: 'no-store' });
      const latency = Math.round(performance.now() - parityStart);
      if (!res.ok) {
        setPricingCheck({
          status: 'failed',
          latencyMs: latency,
          httpStatus: res.status,
          assetCount: 0,
          cachedAt: null,
          error: `HTTP ${res.status}`,
        });
      } else {
        const fresh = (await res.json()) as ParitySnapshot;
        setSnapshot(fresh);
        setPricingCheck({
          status: fresh.assets.length > 0 ? 'live' : 'failed',
          latencyMs: latency,
          httpStatus: res.status,
          assetCount: fresh.assets.length,
          cachedAt: fresh.cachedAt,
        });
        setIntegrityCheck(evaluateIntegrity(fresh));
      }
    } catch (err) {
      setPricingCheck({
        status: 'failed',
        latencyMs: Math.round(performance.now() - parityStart),
        httpStatus: null,
        assetCount: 0,
        cachedAt: null,
        error: err instanceof Error ? err.message : 'Fetch error',
      });
    }

    // 2. Solana RPC & Actions Deployment Status
    const endpoint =
      process.env.NEXT_PUBLIC_SOLANA_RPC_URL ||
      'https://api.mainnet-beta.solana.com';
    const rpcStart = performance.now();
    let slot: number | null = null;
    let rpcOk = false;
    let rpcError: string | undefined;

    try {
      const rpcRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getSlot',
          params: [{ commitment: 'confirmed' }],
        }),
      });
      if (rpcRes.ok) {
        const rpcJson = (await rpcRes.json()) as { result?: number };
        if (typeof rpcJson.result === 'number') {
          slot = rpcJson.result;
          rpcOk = true;
        }
      } else {
        rpcError = `RPC HTTP ${rpcRes.status}`;
      }
    } catch (err) {
      rpcError = err instanceof Error ? err.message : 'RPC unreachable';
    }
    const rpcLatencyMs = Math.round(performance.now() - rpcStart);

    let actionsStatus: number | null = null;
    let actionsJsonStatus: number | null = null;
    try {
      const [aRes, ajRes] = await Promise.all([
        fetch('/api/actions/parity', { cache: 'no-store' }),
        fetch('/actions.json', { cache: 'no-store' }),
      ]);
      actionsStatus = aRes.status;
      actionsJsonStatus = ajRes.status;
    } catch {
      // handled via null status
    }

    const actionsOk = actionsStatus === 200 && actionsJsonStatus === 200;
    const solanaStatus: ProofStatus =
      rpcOk && actionsOk ? 'verified' : actionsOk || rpcOk ? 'live' : 'failed';

    setSolanaCheck({
      status: solanaStatus,
      endpoint,
      slot,
      rpcLatencyMs,
      actionsStatus,
      actionsJsonStatus,
      error: rpcError,
    });

    setRunning(false);
  }, []);

  useEffect(() => {
    void runLiveVerification();
  }, [runLiveVerification]);

  return (
    <div className="min-h-screen bg-[#070B14] bg-quant-grid text-slate-100 flex flex-col">
      <SiteNav />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 space-y-6">
        {/* Header Banner */}
        <section className="rounded-lg border border-[#1B253B] bg-[#0B101D]/95 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#6366F1]/40 bg-[#6366F1]/10 px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#818CF8]">
                <ShieldCheck className="h-3 w-3" />
                WALLET-FREE READ-ONLY VERIFIER
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
                ParIndex Live System &amp; Math Proof
              </h1>
              <p className="text-sm text-slate-400">
                Real-time verification of CoinGecko multi-asset pricing latency,
                deterministic basket weight &amp; NAV math, and Solana RPC /
                Actions readiness.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={runLiveVerification}
                disabled={running}
                className="inline-flex items-center gap-2 rounded border border-[#6366F1] bg-[#6366F1] px-3.5 py-2 font-mono text-xs font-semibold text-white transition hover:bg-[#5558E6] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${running ? 'animate-spin' : ''}`}
                />
                {running ? 'Verifying...' : 'Re-run Live Verification'}
              </button>
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 rounded border border-[#1B253B] bg-[#070B14] px-3.5 py-2 font-mono text-xs text-slate-300 hover:border-[#6366F1]/50 hover:text-[#818CF8]"
              >
                Open Workspace →
              </Link>
            </div>
          </div>
        </section>

        {/* Three Verification Pillars */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* 1. CoinGecko Multi-Asset Pricing Health */}
          <div className="rounded-lg border border-[#1B253B] bg-[#0B101D]/95 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#818CF8]" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                  1. CoinGecko Pricing Feed
                </h2>
              </div>
              <StatusBadge status={pricingCheck.status} />
            </div>

            <div className="space-y-2 rounded border border-[#1B253B] bg-[#070B14] p-3 font-mono text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Endpoint</span>
                <span className="text-slate-200">/api/parity</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Round-Trip Latency</span>
                <span className="text-emerald-300">
                  {pricingCheck.latencyMs !== null
                    ? `${pricingCheck.latencyMs} ms`
                    : 'Probing...'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">HTTP Status</span>
                <span className="text-slate-200">
                  {pricingCheck.httpStatus ?? 'SSR'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Live RWA Assets</span>
                <span className="text-[#818CF8] font-semibold">
                  {pricingCheck.assetCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Snapshot Timestamp</span>
                <span className="text-slate-300 text-[11px]">
                  {pricingCheck.cachedAt
                    ? new Date(pricingCheck.cachedAt).toLocaleTimeString()
                    : '—'}
                </span>
              </div>
            </div>

            {pricingCheck.error && (
              <p className="font-mono text-[11px] text-rose-300">
                Error: {pricingCheck.error}
              </p>
            )}
          </div>

          {/* 2. Index Weight Calculation Integrity */}
          <div className="rounded-lg border border-[#1B253B] bg-[#0B101D]/95 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#818CF8]" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                  2. Index Weight &amp; NAV Math
                </h2>
              </div>
              <StatusBadge status={integrityCheck.status} />
            </div>

            <div className="space-y-2 rounded border border-[#1B253B] bg-[#070B14] p-3 font-mono text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">100% Weight Sum Gate</span>
                <span
                  className={
                    integrityCheck.weightSumOk
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }
                >
                  {integrityCheck.weightSumOk ? 'PASS (100.00%)' : 'FAIL'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Solana Mint PublicKeys</span>
                <span className="text-slate-200">
                  {integrityCheck.mintsVerifiedCount} verified
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">NAV Formula Delta</span>
                <span className="text-emerald-300">
                  ${integrityCheck.navFormulaDeltaUsd.toFixed(6)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Adversarial Gate Test</span>
                <span
                  className={
                    integrityCheck.adversarialRejected
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }
                >
                  {integrityCheck.adversarialRejected
                    ? 'REJECTED (115% + Bad Mint)'
                    : 'FAIL'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Computed Core NAV</span>
                <span className="text-[#818CF8] font-semibold">
                  ${integrityCheck.computedNavUsd.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Solana Deployment / RPC Status */}
          <div className="rounded-lg border border-[#1B253B] bg-[#0B101D]/95 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-[#818CF8]" />
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                  3. Solana RPC &amp; Actions
                </h2>
              </div>
              <StatusBadge status={solanaCheck.status} />
            </div>

            <div className="space-y-2 rounded border border-[#1B253B] bg-[#070B14] p-3 font-mono text-xs tabular-nums">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 shrink-0">RPC Endpoint</span>
                <span className="truncate text-slate-300 text-[11px]">
                  {solanaCheck.endpoint}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Confirmed Slot</span>
                <span className="text-emerald-300">
                  {solanaCheck.slot !== null
                    ? solanaCheck.slot.toLocaleString()
                    : 'Probing...'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">RPC Latency</span>
                <span className="text-slate-200">
                  {solanaCheck.rpcLatencyMs !== null
                    ? `${solanaCheck.rpcLatencyMs} ms`
                    : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">/api/actions/parity</span>
                <span className="text-slate-200">
                  {solanaCheck.actionsStatus ?? '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">/actions.json</span>
                <span className="text-slate-200">
                  {solanaCheck.actionsJsonStatus ?? '—'}
                </span>
              </div>
            </div>

            {solanaCheck.error && (
              <p className="font-mono text-[11px] text-amber-300">
                Note: {solanaCheck.error}
              </p>
            )}
          </div>
        </section>

        {/* Live Multi-Asset Proof Table */}
        <section className="rounded-lg border border-[#1B253B] bg-[#0B101D]/95 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1B253B] bg-[#0D1322] px-4 py-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
              Live Multi-Asset Feed Sample ({snapshot.assets.length} Tracked)
            </span>
            <span className="rounded border border-[#6366F1]/40 bg-[#6366F1]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#818CF8]">
              Data by CoinGecko API
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs tabular-nums">
              <thead className="border-b border-[#1B253B] bg-[#070B14] text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Symbol</th>
                  <th className="px-4 py-2.5">Solana Mint</th>
                  <th className="px-4 py-2.5 text-right">Solana DEX</th>
                  <th className="px-4 py-2.5 text-right">Global Ref</th>
                  <th className="px-4 py-2.5 text-right">Drift</th>
                  <th className="px-4 py-2.5 text-right">Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B253B]/70">
                {snapshot.assets.slice(0, 8).map((asset) => {
                  const sign = asset.driftBps >= 0 ? '+' : '';
                  return (
                    <tr key={asset.solanaAddress} className="hover:bg-[#0D1322]">
                      <td className="px-4 py-2 font-semibold text-slate-100">
                        {asset.symbol}
                      </td>
                      <td className="px-4 py-2 text-slate-400">
                        {asset.solanaAddress.slice(0, 6)}...
                        {asset.solanaAddress.slice(-6)}
                      </td>
                      <td className="px-4 py-2 text-right text-slate-100">
                        ${asset.solanaDexPrice.toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-right text-slate-300">
                        ${asset.globalRefPrice.toFixed(2)}
                      </td>
                      <td
                        className={`px-4 py-2 text-right ${
                          asset.driftBps >= 25
                            ? 'text-amber-300'
                            : asset.driftBps <= -25
                            ? 'text-emerald-300'
                            : 'text-[#818CF8]'
                        }`}
                      >
                        {sign}
                        {asset.driftBps.toFixed(1)} bps
                      </td>
                      <td className="px-4 py-2 text-right text-slate-300">
                        {asset.verdict}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#1B253B] bg-[#070B14] py-4 px-4 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-500">
          <span>ParIndex — Read-Only Index Proof &amp; Telemetry</span>
          <span className="text-slate-300 font-semibold">
            Data by CoinGecko API
          </span>
        </div>
      </footer>
    </div>
  );
}
