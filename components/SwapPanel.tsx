'use client';

import React, { useState } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { VersionedTransaction } from '@solana/web3.js';
import { ArrowRightLeft, Copy, Check, Zap, ExternalLink } from 'lucide-react';
import type { ParityAsset } from '@/lib/parindex';

interface SwapPanelProps {
  asset: ParityAsset;
}

export function SwapPanel({ asset }: SwapPanelProps) {
  const { publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const [usdcAmount, setUsdcAmount] = useState('25');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedBlink, setCopiedBlink] = useState(false);

  const blinkApiUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/actions/parity?address=${asset.solanaAddress}`
      : `/api/actions/parity?address=${asset.solanaAddress}`;

  const dialUrl = `https://dial.to/?action=solana-action:${encodeURIComponent(
    blinkApiUrl
  )}`;

  async function handleCopyBlink() {
    await navigator.clipboard.writeText(blinkApiUrl);
    setCopiedBlink(true);
    setTimeout(() => setCopiedBlink(false), 1800);
  }

  async function handleSwap() {
    const amt = Number(usdcAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setStatusMsg('Enter a valid USDC amount.');
      return;
    }
    if (!publicKey) {
      setStatusMsg('Connect a Solana wallet in the top bar to execute.');
      return;
    }
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch(
        `/api/jupiter/order?outputMint=${encodeURIComponent(
          asset.solanaAddress
        )}&amount=${encodeURIComponent(String(amt))}&taker=${encodeURIComponent(
          publicKey.toBase58()
        )}`
      );
      const data = (await res.json()) as {
        transaction?: string;
        outAmount?: string;
        error?: string;
      };
      if (!res.ok || !data.transaction) {
        throw new Error(data.error || 'Failed to build Jupiter V2 order');
      }
      const bytes = Uint8Array.from(atob(data.transaction), (c) =>
        c.charCodeAt(0)
      );
      const tx = VersionedTransaction.deserialize(bytes);
      const sig = await sendTransaction(tx, connection);
      setStatusMsg(`Submitted: ${sig.slice(0, 8)}...${sig.slice(-6)}`);
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : 'Swap execution failed'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded border border-[#1D2430] bg-[#0B0E13] p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-[#D4A853]" />
          <span className="font-mono text-xs font-semibold text-slate-200">
            Solana Blink & Jupiter V2 Swap
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          Actions v2.1.3
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="number"
            min="1"
            step="1"
            value={usdcAmount}
            onChange={(e) => setUsdcAmount(e.target.value)}
            className="w-full rounded border border-[#232C3A] bg-[#080A0D] px-3 py-1.5 pr-14 font-mono text-xs text-slate-100 focus:border-[#D4A853] focus:outline-none"
            placeholder="25"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] text-slate-400">
            USDC
          </span>
        </div>
        <button
          type="button"
          onClick={handleSwap}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded bg-emerald-500/90 px-3 py-1.5 font-mono text-xs font-semibold text-[#06120D] transition hover:bg-emerald-400 disabled:opacity-50"
        >
          <ArrowRightLeft className="h-3.5 w-3.5" />
          {loading ? 'Routing...' : `Buy ${asset.symbol}`}
        </button>
      </div>

      {statusMsg && (
        <p className="mt-2 font-mono text-[11px] text-amber-300 break-all">
          {statusMsg}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#161C26] pt-2.5">
        <button
          type="button"
          onClick={handleCopyBlink}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-300 hover:text-[#D4A853]"
        >
          {copiedBlink ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              Blink Action URL Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy Blink Action URL
            </>
          )}
        </button>
        <a
          href={dialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-mono text-[11px] text-[#D4A853] hover:underline"
        >
          Preview on dial.to
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
