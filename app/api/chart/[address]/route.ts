import { NextRequest, NextResponse } from 'next/server';
import { getAssetChart } from '@/lib/parindex';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ address: string }> }
) {
  try {
    const { address } = await context.params;
    if (!address || address.length < 20) {
      return NextResponse.json({ error: 'Invalid Solana token address' }, { status: 400 });
    }
    const payload = await getAssetChart(address);
    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'public, s-maxage=45, stale-while-revalidate=60',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load OHLCV chart';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
