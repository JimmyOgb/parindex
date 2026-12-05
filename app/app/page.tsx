import React from 'react';
import {
  getAssetChart,
  getParitySnapshot,
  type ChartPayload,
  type ParitySnapshot,
} from '@/lib/parindex';
import { WorkspaceShell } from '@/components/WorkspaceShell';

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

export default async function AppWorkspacePage() {
  let snapshot = EMPTY_SNAPSHOT;
  let initialChart: ChartPayload | null = null;
  try {
    snapshot = await getParitySnapshot();
    const firstAddress = snapshot.assets[0]?.solanaAddress;
    initialChart = firstAddress ? await getAssetChart(firstAddress) : null;
  } catch {
    // Render workspace cleanly without mock data; client can retry /api/parity
  }

  return (
    <WorkspaceShell
      initialSnapshot={snapshot}
      initialChart={initialChart}
    />
  );
}
