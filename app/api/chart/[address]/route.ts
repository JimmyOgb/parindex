import { NextRequest, NextResponse } from 'next/server';
import { PublicKey } from '@solana/web3.js';
import { getAssetChart } from '@/lib/parindex';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ address: string }> }
) {
  try {
    const { address } = await context.params;
    const trimmed = address?.trim() ?? '';
    if (!trimmed) {
      return NextResponse.json({ error: 'Invalid Solana token address' }, { status: 400 });
    }
    try {
      new PublicKey(trimmed);
    } catch {
      return NextResponse.json({ error: 'Invalid Solana token address' }, { status: 400 });
    }

    const payload = await getAssetChart(trimmed);
    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load OHLCV chart';
    if (message.includes('404') || message.toLowerCase().includes('not found')) {
      return NextResponse.json({ error: 'Token chart not found on CoinGecko' }, { status: 404 });
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
