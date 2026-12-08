'use client';

import React, { useState } from 'react';
import { Check, Code2, Copy, ExternalLink, X } from 'lucide-react';
import type { ParityAsset } from '@/lib/parindex';

interface EmbedPopoverProps {
  asset: ParityAsset | null;
  onClose: () => void;
}

const CANONICAL_ORIGIN = 'https://parindex.vercel.app';

export function EmbedPopover({ asset, onClose }: EmbedPopoverProps) {
  const [copied, setCopied] = useState(false);

  if (!asset) return null;

  const embedUrl = `${CANONICAL_ORIGIN}/embed/${asset.solanaAddress}`;
  const iframeSnippet = `<iframe src="${embedUrl}" width="100%" height="360" style="border:0;border-radius:8px;overflow:hidden;" loading="lazy" title="ParIndex ${asset.symbol} Live Parity Chart"></iframe>`;

  async function handleCopy() {
    await navigator.clipboard.writeText(iframeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div
      role="dialog"
      aria-label={`Embed Chart for ${asset.symbol}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-[#242D3B] bg-[#0E1217] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1D2430] px-4 py-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-[#D4A853]" />
            <h3 className="font-serif text-base font-medium text-slate-100">
              Embed Live Chart — {asset.symbol}
            </h3>
            <span className="rounded border border-[#1D2430] bg-[#080A0D] px-2 py-0.5 font-mono text-[10px] text-slate-400">
              For Writers &amp; Newsletters
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-[#1D2430] hover:text-slate-100"
            aria-label="Close embed popover"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <p className="text-xs text-slate-300">
            Drop this self-updating 72h parity &amp; spread widget into Substack,
            Mirror, Ghost, or any blog post. Auto-refreshes every 45 seconds.
          </p>

          <div className="rounded border border-[#1D2430] bg-[#080A0D] p-3">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <span>&lt;iframe&gt; Embed Snippet</span>
              <span>{asset.symbol} · {asset.driftBps >= 0 ? '+' : ''}{asset.driftBps.toFixed(1)} bps</span>
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-emerald-300">
              {iframeSnippet}
            </pre>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded border border-[#D4A853]/40 bg-[#D4A853]/15 px-3 py-1.5 font-mono text-xs font-medium text-[#D4A853] transition hover:bg-[#D4A853]/25"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied &lt;iframe&gt;
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy &lt;iframe&gt;
                  </>
                )}
              </button>

              <a
                href={`/embed/${asset.solanaAddress}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded border border-[#232C3A] bg-[#080A0D] px-3 py-1.5 font-mono text-xs text-slate-200 transition hover:border-[#D4A853]/50"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#D4A853]" />
                Open Live Embed
              </a>
            </div>

            <span className="font-mono text-[10px] text-slate-400">
              Data by Coingecko API
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
