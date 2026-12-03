import React from 'react';
import { getAssetChart } from '@/lib/parindex';
import { EmbedClient } from '@/components/EmbedClient';

export const dynamic = 'force-dynamic';

export default async function EmbedPage({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const { address } = await params;
  const chartData = await getAssetChart(address);
  return <EmbedClient initialData={chartData} />;
}
