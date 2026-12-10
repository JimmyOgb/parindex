import { NextRequest, NextResponse } from 'next/server';
import { getParitySnapshot, USDC_MINT } from '@/lib/parindex';

export const dynamic = 'force-dynamic';

const ACTIONS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids',
  'X-Action-Version': '2.1.3',
  'X-Blockchain-Ids': 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',
  'Content-Type': 'application/json',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: ACTIONS_HEADERS });
}

export async function GET(req: NextRequest) {
  try {
    const address = req.nextUrl.searchParams.get('address');
    const snapshot = await getParitySnapshot();
    const asset =
      (address
        ? snapshot.assets.find(
            (a) => a.solanaAddress.toLowerCase() === address.toLowerCase()
          )
        : snapshot.assets[0]) || snapshot.assets[0];

    if (!asset) {
      return NextResponse.json(
        { error: 'No live Solana tokenized stock found' },
        { status: 404, headers: ACTIONS_HEADERS }
      );
    }

    const driftSign = asset.driftBps >= 0 ? '+' : '';
    const baseHref = `/api/actions/parity?address=${asset.solanaAddress}`;

    const payload = {
      type: 'action',
      icon: asset.image || `${req.nextUrl.origin}/favicon.ico`,
      title: `ParIndex: ${asset.symbol} (${asset.verdict})`,
      description: `Solana DEX: $${asset.solanaDexPrice.toFixed(2)} | Global RWA Ref: $${asset.globalRefPrice.toFixed(2)} | Drift: ${driftSign}${asset.driftBps.toFixed(1)} bps (${driftSign}${asset.driftPct.toFixed(2)}%). ${asset.insight} Data by CoinGecko API.`,
      label: `Buy ${asset.symbol} with USDC`,
      links: {
        actions: [
          {
            type: 'transaction',
            label: `Swap 10 USDC → ${asset.symbol}`,
            href: `${baseHref}&amount=10`,
          },
          {
            type: 'transaction',
            label: `Swap 50 USDC → ${asset.symbol}`,
            href: `${baseHref}&amount=50`,
          },
          {
            type: 'transaction',
            label: `Swap USDC → ${asset.symbol}`,
            href: `${baseHref}&amount={amount}`,
            parameters: [
              {
                name: 'amount',
                label: 'USDC amount to swap',
                required: true,
                type: 'number',
              },
            ],
          },
        ],
      },
    };

    return NextResponse.json(payload, { headers: ACTIONS_HEADERS });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to build Solana Action';
    return NextResponse.json({ error: message }, { status: 500, headers: ACTIONS_HEADERS });
  }
}

export async function POST(req: NextRequest) {
  try {
    const address = req.nextUrl.searchParams.get('address');
    const amountStr = req.nextUrl.searchParams.get('amount') || '10';
    const amountUsdc = Number(amountStr);

    if (!Number.isFinite(amountUsdc) || amountUsdc <= 0) {
      return NextResponse.json(
        { error: 'Invalid USDC amount' },
        { status: 400, headers: ACTIONS_HEADERS }
      );
    }

    const body = (await req.json().catch(() => ({}))) as { account?: string };
    const account = body.account?.trim();
    if (!account) {
      return NextResponse.json(
        { error: 'Missing Solana account public key' },
        { status: 400, headers: ACTIONS_HEADERS }
      );
    }

    const snapshot = await getParitySnapshot();
    const asset =
      (address
        ? snapshot.assets.find(
            (a) => a.solanaAddress.toLowerCase() === address.toLowerCase()
          )
        : snapshot.assets[0]) || snapshot.assets[0];

    if (!asset) {
      return NextResponse.json(
        { error: 'Target tokenized stock not found' },
        { status: 404, headers: ACTIONS_HEADERS }
      );
    }

    const jupKey = process.env.JUPITER_API_KEY;
    if (!jupKey) {
      return NextResponse.json(
        { error: 'JUPITER_API_KEY is not configured' },
        { status: 500, headers: ACTIONS_HEADERS }
      );
    }

    const atomicAmount = Math.round(amountUsdc * 1_000_000);
    const url = new URL('https://api.jup.ag/swap/v2/order');
    url.searchParams.set('inputMint', USDC_MINT);
    url.searchParams.set('outputMint', asset.solanaAddress);
    url.searchParams.set('amount', String(atomicAmount));
    url.searchParams.set('taker', account);

    const jupRes = await fetch(url.toString(), {
      headers: {
        'x-api-key': jupKey,
        accept: 'application/json',
      },
      cache: 'no-store',
    });

    const jupData = (await jupRes.json()) as {
      transaction?: string;
      outAmount?: string;
      priceImpactPct?: string;
      error?: string;
      errorMessage?: string;
    };

    if (!jupRes.ok || !jupData.transaction) {
      return NextResponse.json(
        {
          error:
            jupData.errorMessage ||
            jupData.error ||
            `Jupiter Swap V2 failed (${jupRes.status})`,
        },
        { status: 400, headers: ACTIONS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        type: 'transaction',
        transaction: jupData.transaction,
        message: `Swap ${amountUsdc} USDC for ${asset.symbol} at ${asset.driftBps >= 0 ? '+' : ''}${asset.driftBps.toFixed(1)} bps vs global parity via Jupiter V2`,
      },
      { headers: ACTIONS_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to build Jupiter transaction';
    return NextResponse.json({ error: message }, { status: 500, headers: ACTIONS_HEADERS });
  }
}
