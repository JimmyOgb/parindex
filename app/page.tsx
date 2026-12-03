import React from 'react';
import { getAssetChart, getParitySnapshot } from '@/lib/parindex';
import { TerminalClient } from '@/components/TerminalClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const snapshot = await getParitySnapshot();
  const firstAddress = snapshot.assets[0]?.solanaAddress;
  const initialChart = firstAddress ? await getAssetChart(firstAddress) : null;

  return (
    <TerminalClient
      initialSnapshot={snapshot}
      initialChart={initialChart}
    />
  );
}
