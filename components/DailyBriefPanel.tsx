'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Newspaper,
  Sparkles,
} from 'lucide-react';
import type { DailyBriefPayload } from '@/lib/parindex';

interface DailyBriefPanelProps {
  refreshToken?: string;
}

export function DailyBriefPanel({ refreshToken }: DailyBriefPanelProps) {
  const [open, setOpen] = useState(false);
  const [brief, setBrief] = useState<DailyBriefPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedMode, setCopiedMode] = useState<'thread' | 'markdown' | null>(null);

  useEffect(() => {
    let active = true;
    async function loadBrief() {
      try {
        const res = await fetch('/api/brief', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as DailyBriefPayload;
        if (active) {
          setBrief(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load brief');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadBrief();
    return () => {
      active = false;
    };
  }, [refreshToken]);

  async function handleCopy(mode: 'thread' | 'markdown') {
    if (!brief) return;
    const text =
      mode === 'thread'
        ? brief.xThread.join('\n\n---\n\n')
        : brief.markdownNote;
    await navigator.clipboard.writeText(text);
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 1800);
  }

  return (
    <section
      aria-label="Daily Parity Brief"
      className="rounded-lg border border-[#1D2430] bg-[#0E1217]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded border border-[#D4A853]/35 bg-[#D4A853]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4A853]">
            <Newspaper className="h-3 w-3" />
            Daily Parity Brief
          </span>
          <span className="truncate font-mono text-xs text-slate-300">
            {loading
              ? 'Synthesizing live CoinGecko /insights + /rwas market brief...'
              : error
              ? `Brief unavailable (${error})`
              : brief?.bullets.spread}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline font-mono text-[10px] text-slate-500">
            {brief?.insightSource === 'coingecko-insights'
              ? 'CoinGecko /insights + /rwas'
              : 'CoinGecko /rwas + Market Stats'}
          </span>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded border border-[#232C3A] bg-[#080A0D] px-2.5 py-1 font-mono text-[11px] font-medium text-slate-200 transition hover:border-[#D4A853]/50"
          >
            {open ? (
              <>
                Hide Brief
                <ChevronUp className="h-3.5 w-3.5 text-[#D4A853]" />
              </>
            ) : (
              <>
                Expand Brief
                <ChevronDown className="h-3.5 w-3.5 text-[#D4A853]" />
              </>
            )}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[#1D2430] bg-[#0B0E13]/80 px-4 py-4 space-y-3">
          {loading && (
            <div className="font-mono text-xs text-slate-400">
              Loading live CoinGecko Insights &amp; RWA depth...
            </div>
          )}

          {!loading && brief && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-[11px] text-[#D4A853]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    Auto-Written Market Note ·{' '}
                    {brief.insightSource === 'coingecko-insights'
                      ? 'Backed by CoinGecko AI Coin Insights & RWA Markets'
                      : 'Backed by CoinGecko RWA Markets & Live Stats'}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-400">
                  {brief.attribution}
                </span>
              </div>

              <ul className="space-y-2 text-xs leading-relaxed text-slate-200">
                <li className="flex items-start gap-2 rounded border border-[#1A212C] bg-[#080A0D]/90 px-3 py-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                  <span>{brief.bullets.spread}</span>
                </li>
                <li className="flex items-start gap-2 rounded border border-[#1A212C] bg-[#080A0D]/90 px-3 py-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span>{brief.bullets.liquidity}</span>
                </li>
                <li className="flex items-start gap-2 rounded border border-[#1A212C] bg-[#080A0D]/90 px-3 py-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4A853]" />
                  <span>{brief.bullets.driver}</span>
                </li>
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('thread')}
                    className="inline-flex items-center gap-1.5 rounded border border-[#D4A853]/40 bg-[#D4A853]/10 px-3 py-1.5 font-mono text-[11px] font-medium text-[#D4A853] transition hover:bg-[#D4A853]/20"
                  >
                    {copiedMode === 'thread' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copied X Thread
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy as X Thread
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('markdown')}
                    className="inline-flex items-center gap-1.5 rounded border border-[#232C3A] bg-[#080A0D] px-3 py-1.5 font-mono text-[11px] font-medium text-slate-200 transition hover:border-[#D4A853]/50"
                  >
                    {copiedMode === 'markdown' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copied Markdown
                      </>
                    ) : (
                      <>
                        <FileText className="h-3.5 w-3.5 text-[#D4A853]" />
                        Copy Markdown Note
                      </>
                    )}
                  </button>
                </div>

                <span className="font-mono text-[10px] text-slate-500">
                  Generated{' '}
                  {new Date(brief.generatedAt).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'UTC',
                  })}{' '}
                  UTC
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
