import React from 'react';
import { getParitySnapshot, type ParitySnapshot } from '@/lib/parindex';
import { LandingClient } from '@/components/LandingClient';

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

export default async function HomePage() {
  let snapshot = EMPTY_SNAPSHOT;
  try {
    snapshot = await getParitySnapshot();
  } catch {
    // Render shell cleanly without mock data; client can retry /api/parity
  }

  return <LandingClient initialSnapshot={snapshot} />;
}
