'use client';

import React, { useMemo, useState } from 'react';
import { X, Copy, Check, Share2, FileText } from 'lucide-react';
import type { ParityAsset, ParitySnapshot } from '@/lib/parindex';
import { formatUsdCompact } from '@/lib/parindex';

interface ShareBriefModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshot: ParitySnapshot;
  selectedAsset: ParityAsset | null;
}

export function ShareBriefModal({
  isOpen,
  onClose,
  snapshot,
  selectedAsset,
}: ShareBriefModalProps) {
  const [tab, setTab] = useState<'single' | 'thread' | 'newsletter'>('single');
  const [copied, setCopied] = useState(false);

  const focus = selectedAsset || snapshot.assets[0];

  const drafts = useMemo(() => {
    if (!focus) {
      return {
        single: 'No live Solana tokenized stock data available.',
        thread: ['No live data available.'],
        newsletter: 'No live data available.',
      };
    }

    const sign = focus.driftBps >= 0 ? '+' : '';
    const liq = formatUsdCompact(focus.solanaLiquidityUsd);
    const vol = formatUsdCompact(focus.solanaVolume24hUsd);
    const totalLiq = formatUsdCompact(snapshot.headline.totalSolanaLiquidityUsd);

    const singleRaw = `${focus.symbol} on Solana is trading at $${focus.solanaDexPrice.toFixed(2)} vs $${focus.globalRefPrice.toFixed(2)} global RWA ref (${sign}${focus.driftBps.toFixed(1)} bps · ${focus.verdict}).\n\nPool depth: ${liq} | 24h vol: ${vol}\n\nData by Coingecko API · ParIndex`;
    const single =
      singleRaw.length <= 280
        ? singleRaw
        : `${focus.symbol} Solana DEX: $${focus.solanaDexPrice.toFixed(2)} vs $${focus.globalRefPrice.toFixed(2)} global ref (${sign}${focus.driftBps.toFixed(1)} bps, ${focus.verdict}). Depth ${liq} | Vol ${vol}. Data by Coingecko API`;

    const top3 = [...snapshot.assets]
      .filter((a) => a.verdict !== 'THIN LIQUIDITY')
      .sort((a, b) => b.absDriftBps - a.absDriftBps)
      .slice(0, 3);

    const leadersLine = top3
      .map(
        (a) =>
          `• ${a.symbol}: ${a.driftBps >= 0 ? '+' : ''}${a.driftBps.toFixed(1)} bps ($${a.solanaDexPrice.toFixed(2)} vs $${a.globalRefPrice.toFixed(2)})`
      )
      .join('\n');

    const thread = [
      `1/ Solana Tokenized Stocks Parity Check:\n\nAcross ${snapshot.headline.totalTrackedAssets} live xStocks/RWA equities on Solana, total DEX liquidity stands at ${totalLiq} with ${formatUsdCompact(snapshot.headline.totalSolanaVolume24hUsd)} in 24h volume.\n\nData by Coingecko API`,
      `2/ Biggest liquid spreads right now:\n${leadersLine}\n\n${snapshot.headline.atParityCount} assets sit at parity (<25 bps), ${snapshot.headline.premiumCount} at a Solana premium, ${snapshot.headline.discountCount} at a discount.`,
      `3/ Spotlight — ${focus.symbol}:\n${focus.insight}\n\nExplore live OHLCV, pool depth & Jupiter V2 execution on ParIndex. Data by Coingecko API`,
    ];

    const newsletter = `### Solana Equity Parity Brief — ${focus.symbol}\n\n**${snapshot.headline.title}**\n\n${focus.insight}\n\n- **Solana DEX Price:** $${focus.solanaDexPrice.toFixed(2)}\n- **Global Aggregated RWA Reference:** $${focus.globalRefPrice.toFixed(2)}\n- **Parity Drift:** ${sign}${focus.driftBps.toFixed(1)} bps (${sign}${focus.driftPct.toFixed(2)}%)\n- **Solana Pool Reserves / 24h Volume:** ${liq} / ${vol}\n- **Verdict:** ${focus.verdict}\n\n*Data by Coingecko API · Generated deterministically by ParIndex*`;

    return { single, thread, newsletter };
  }, [focus, snapshot]);

  if (!isOpen) return null;

  const activeText =
    tab === 'single'
      ? drafts.single
      : tab === 'thread'
      ? drafts.thread.join('\n\n---\n\n')
      : drafts.newsletter;

  async function handleCopy() {
    await navigator.clipboard.writeText(activeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-lg border border-[#242D3B] bg-[#0E1217] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1D2430] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Share2 className="h-4 w-4 text-[#D4A853]" />
            <h2 className="font-serif text-lg font-medium text-slate-100">
              Shareable Data Story & X Thread
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-[#1D2430] hover:text-slate-100"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 pt-4">
          <div className="flex gap-2 border-b border-[#1D2430] pb-3 text-xs font-mono">
            <button
              type="button"
              onClick={() => setTab('single')}
              className={`rounded px-3 py-1.5 transition ${
                tab === 'single'
                  ? 'bg-[#D4A853]/15 text-[#D4A853] border border-[#D4A853]/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              X Post ({drafts.single.length}/280)
            </button>
            <button
              type="button"
              onClick={() => setTab('thread')}
              className={`rounded px-3 py-1.5 transition ${
                tab === 'thread'
                  ? 'bg-[#D4A853]/15 text-[#D4A853] border border-[#D4A853]/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              3-Tweet Thread
            </button>
            <button
              type="button"
              onClick={() => setTab('newsletter')}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 transition ${
                tab === 'newsletter'
                  ? 'bg-[#D4A853]/15 text-[#D4A853] border border-[#D4A853]/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Newsletter Blurb
            </button>
          </div>

          <div className="mt-4">
            {tab === 'thread' ? (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {drafts.thread.map((tweet, idx) => (
                  <div
                    key={idx}
                    className="rounded border border-[#1D2430] bg-[#080A0D] p-3 text-xs leading-relaxed text-slate-200 whitespace-pre-wrap font-mono"
                  >
                    {tweet}
                  </div>
                ))}
              </div>
            ) : (
              <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded border border-[#1D2430] bg-[#080A0D] p-4 font-mono text-xs leading-relaxed text-slate-200">
                {activeText}
              </pre>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#1D2430] px-5 py-3.5">
          <span className="font-mono text-[11px] text-slate-400">
            Deterministic draft · Data by Coingecko API
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded bg-[#D4A853] px-3.5 py-1.5 text-xs font-semibold text-[#080A0D] transition hover:bg-[#e1b766]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy to Clipboard
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
