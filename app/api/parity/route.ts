import { NextResponse } from 'next/server';
import { getParitySnapshot } from '@/lib/parindex';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const snapshot = await getParitySnapshot();
    return NextResponse.json(snapshot, {
      headers: {
        'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load parity snapshot';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
