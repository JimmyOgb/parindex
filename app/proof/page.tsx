import React from 'react';
import { getParitySnapshot, type ParitySnapshot } from '@/lib/parindex';
import { ProofClient } from '@/components/ProofClient';

export const dynamic = 'force-dynamic';

const EMPTY_SNAPSHOT: ParitySnapshot = {
  headline: {
    title: 'Live feed unavailable',
    summary: 'Waiting for CoinGecko/Solana parity feed.',
    totalTrackedAssets: 0,
    totalSolanaLiquidityUsd: 0,
    totalSolanaVolume24hUsd: 0,
    atParityCount: 0,
    premiumCount: 0,
    discountCount: 0,
    thinCount: 0,
    topMoverSymbol: null,
    topMoverDriftBps: null,
    generatedAt: new Date(0).toISOString(),
  },
  assets: [],
  cachedAt: new Date(0).toISOString(),
};

export default async function ProofPage() {
  let snapshot = EMPTY_SNAPSHOT;
  try {
    snapshot = await getParitySnapshot();
  } catch {
    // Render verifier cleanly; client live probe will report real status
  }

  return <ProofClient initialSnapshot={snapshot} />;
}
