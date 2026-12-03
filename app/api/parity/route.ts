import { NextResponse } from 'next/server';
import { getParitySnapshot } from '@/lib/parindex';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const snapshot = await getParitySnapshot();
    return NextResponse.json(snapshot, {
      headers: {
        'Cache-Control': 'public, s-maxage=45, stale-while-revalidate=120',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load parity snapshot';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
