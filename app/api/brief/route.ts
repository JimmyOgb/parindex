import { NextResponse } from 'next/server';
import { getDailyBrief } from '@/lib/parindex';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const brief = await getDailyBrief();
    return NextResponse.json(brief, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=180',
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to generate daily parity brief';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
