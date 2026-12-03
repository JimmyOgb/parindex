import { NextRequest, NextResponse } from 'next/server';
import { USDC_MINT } from '@/lib/parindex';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const outputMint = req.nextUrl.searchParams.get('outputMint');
    const amountUsdc = Number(req.nextUrl.searchParams.get('amount') || '10');
    const taker = req.nextUrl.searchParams.get('taker');

    if (!outputMint || !Number.isFinite(amountUsdc) || amountUsdc <= 0) {
      return NextResponse.json(
        { error: 'Missing outputMint or valid amount' },
        { status: 400 }
      );
    }

    const jupKey = process.env.JUPITER_API_KEY;
    if (!jupKey) {
      return NextResponse.json(
        { error: 'JUPITER_API_KEY is not configured' },
        { status: 500 }
      );
    }

    const atomicAmount = Math.round(amountUsdc * 1_000_000);
    const url = new URL('https://api.jup.ag/swap/v2/order');
    url.searchParams.set('inputMint', USDC_MINT);
    url.searchParams.set('outputMint', outputMint);
    url.searchParams.set('amount', String(atomicAmount));
    if (taker) {
      url.searchParams.set('taker', taker);
    }

    const res = await fetch(url.toString(), {
      headers: {
        'x-api-key': jupKey,
        accept: 'application/json',
      },
      cache: 'no-store',
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.errorMessage || data?.error || `Jupiter V2 ${res.status}` },
        { status: res.status }
      );
    }

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Jupiter quote error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
