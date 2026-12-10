export type Verdict =
  | 'AT PARITY'
  | 'SOLANA PREMIUM'
  | 'SOLANA DISCOUNT'
  | 'THIN LIQUIDITY';

export interface PoolSummary {
  address: string;
  name: string;
  dex: string;
  reserveUsd: number;
  volume24hUsd: number;
  priceUsd: number;
  isBaseToken: boolean;
}

export interface ParityAsset {
  id: string;
  symbol: string;
  name: string;
  image: string;
  solanaAddress: string;
  globalRefPrice: number;
  solanaDexPrice: number;
  driftBps: number;
  driftPct: number;
  absDriftBps: number;
  priceChange24hPct: number;
  globalMarketCapUsd: number;
  globalVolume24hUsd: number;
  solanaLiquidityUsd: number;
  solanaVolume24hUsd: number;
  verdict: Verdict;
  insight: string;
  primaryPool: PoolSummary | null;
  pools: PoolSummary[];
  lastUpdated: string;
}

export interface ParityHeadline {
  title: string;
  summary: string;
  totalTrackedAssets: number;
  totalSolanaLiquidityUsd: number;
  totalSolanaVolume24hUsd: number;
  atParityCount: number;
  premiumCount: number;
  discountCount: number;
  thinCount: number;
  topMoverSymbol: string | null;
  topMoverDriftBps: number | null;
  generatedAt: string;
}

export interface ParitySnapshot {
  headline: ParityHeadline;
  assets: ParityAsset[];
  cachedAt: string;
}

export interface OhlcvPoint {
  timestamp: number;
  isoTime: string;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  driftBpsVsRef: number;
}

export interface ChartPayload {
  address: string;
  symbol: string;
  name: string;
  globalRefPrice: number;
  solanaDexPrice: number;
  driftBps: number;
  verdict: Verdict;
  pool: PoolSummary | null;
  pools: PoolSummary[];
  ohlcv: OhlcvPoint[];
  cachedAt: string;
}

export interface CoinGeckoInsightItem {
  title: string;
  description: string;
  related_coin_ids: string[];
  posted_at: string;
}

export interface RwaMarketContext {
  id: string;
  symbol: string;
  name: string;
  tokenizedMarketCapUsd: number;
  tokenizedVolume24hUsd: number;
  priceChange24hPct: number;
}

export interface DailyBriefPayload {
  generatedAt: string;
  widestSpread: {
    symbol: string;
    name: string;
    solanaAddress: string;
    solanaDexPrice: number;
    globalRefPrice: number;
    driftBps: number;
    absDriftBps: number;
    solanaLiquidityUsd: number;
    solanaVolume24hUsd: number;
    verdict: Verdict;
  } | null;
  rwaContext: RwaMarketContext | null;
  totalRwaStockMarketCapUsd: number;
  totalRwaStockVolume24hUsd: number;
  insightSource: 'coingecko-insights' | 'coingecko-market-stats';
  insightItem: CoinGeckoInsightItem | null;
  bullets: {
    spread: string;
    liquidity: string;
    driver: string;
  };
  xThread: string[];
  markdownNote: string;
  attribution: string;
}

const CG_BASE = 'https://pro-api.coingecko.com/api/v3';
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached<T>(key: string, data: T, ttlSeconds: number): void {
  memoryCache.set(key, {
    data,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

async function cgFetch<T>(path: string): Promise<T> {
  const apiKey = process.env.COINGECKO_API_KEY;
  if (!apiKey) {
    throw new Error('COINGECKO_API_KEY is not configured in environment.');
  }
  const res = await fetch(`${CG_BASE}${path}`, {
    headers: {
      'x-cg-pro-api-key': apiKey,
      accept: 'application/json',
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`CoinGecko API ${res.status} on ${path}: ${text.slice(0, 200)}`);
  }
  return res.json() as Promise<T>;
}

interface CgMarketItem {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number | null;
  market_cap: number | null;
  total_volume: number | null;
  price_change_percentage_24h: number | null;
  last_updated: string | null;
}

interface CgCoinListItem {
  id: string;
  symbol: string;
  name: string;
  platforms?: Record<string, string>;
}

interface CgSimpleTokenPriceResponse {
  data?: {
    attributes?: {
      token_prices?: Record<string, string>;
      h24_volume_usd?: Record<string, string>;
      total_reserve_in_usd?: Record<string, string>;
    };
  };
}

interface CgPoolRaw {
  attributes: {
    address: string;
    name: string;
    base_token_price_usd?: string;
    quote_token_price_usd?: string;
    reserve_in_usd?: string;
    volume_usd?: { h24?: string };
  };
  relationships?: {
    dex?: { data?: { id?: string } };
    base_token?: { data?: { id?: string } };
    quote_token?: { data?: { id?: string } };
  };
}

interface CgPoolsResponse {
  data?: CgPoolRaw[];
}

interface CgOhlcvResponse {
  data?: {
    attributes?: {
      ohlcv_list?: [number, number, number, number, number, number][];
    };
  };
}

export function classifyVerdict(driftBps: number, liquidityUsd: number): Verdict {
  if (liquidityUsd < 25000) return 'THIN LIQUIDITY';
  if (driftBps >= 25) return 'SOLANA PREMIUM';
  if (driftBps <= -25) return 'SOLANA DISCOUNT';
  return 'AT PARITY';
}

export function formatUsdCompact(n: number): string {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

export function buildInsight(params: {
  symbol: string;
  solanaDexPrice: number;
  globalRefPrice: number;
  driftBps: number;
  liquidityUsd: number;
  volume24hUsd: number;
  verdict: Verdict;
  primaryDex: string | null;
}): string {
  const {
    symbol,
    solanaDexPrice,
    globalRefPrice,
    driftBps,
    liquidityUsd,
    volume24hUsd,
    verdict,
    primaryDex,
  } = params;
  const upper = symbol.toUpperCase();
  const absBps = Math.abs(driftBps);
  const perTenK = ((absBps / 10000) * 10000).toFixed(2);
  const liqStr = formatUsdCompact(liquidityUsd);
  const volStr = formatUsdCompact(volume24hUsd);
  const venue = primaryDex ? primaryDex.replace(/-/g, ' ') : 'Solana DEX pools';

  if (verdict === 'THIN LIQUIDITY') {
    return `${upper} shows a ${driftBps >= 0 ? '+' : ''}${driftBps.toFixed(1)} bps spread ($${solanaDexPrice.toFixed(2)} vs $${globalRefPrice.toFixed(2)} global ref), but with only ${liqStr} in Solana pool reserves, larger orders risk slippage exceeding the quoted spread.`;
  }
  if (verdict === 'SOLANA PREMIUM') {
    return `${upper} trades at a +${absBps.toFixed(1)} bps premium on Solana ($${solanaDexPrice.toFixed(2)} vs $${globalRefPrice.toFixed(2)} global ref) — roughly $${perTenK} extra per $10k notional — backed by ${liqStr} depth and ${volStr} 24h volume on ${venue}.`;
  }
  if (verdict === 'SOLANA DISCOUNT') {
    return `${upper} trades at a -${absBps.toFixed(1)} bps discount on Solana ($${solanaDexPrice.toFixed(2)} vs $${globalRefPrice.toFixed(2)} global ref), offering ~$${perTenK} price improvement per $10k notional across ${liqStr} of ${venue} liquidity.`;
  }
  return `${upper} is tightly anchored at parity (${driftBps >= 0 ? '+' : ''}${driftBps.toFixed(1)} bps, $${solanaDexPrice.toFixed(2)} vs $${globalRefPrice.toFixed(2)} ref) with ${liqStr} in Solana reserves and ${volStr} in 24h turnover.`;
}

async function getSolanaPlatformMap(): Promise<Map<string, string>> {
  const cached = getCached<Map<string, string>>('cg:solana_platform_map');
  if (cached) return cached;

  const list = await cgFetch<CgCoinListItem[]>('/coins/list?include_platform=true');
  const map = new Map<string, string>();
  for (const item of list) {
    const sol = item.platforms?.solana?.trim();
    if (sol) {
      map.set(item.id, sol);
    }
  }
  setCached('cg:solana_platform_map', map, 600);
  return map;
}

function parsePools(rawPools: CgPoolRaw[] | undefined, tokenAddress: string): PoolSummary[] {
  if (!rawPools || rawPools.length === 0) return [];
  const targetId = `solana_${tokenAddress}`;
  return rawPools
    .map((p) => {
      const isBase = p.relationships?.base_token?.data?.id === targetId;
      const priceStr = isBase
        ? p.attributes.base_token_price_usd
        : p.attributes.quote_token_price_usd;
      const priceUsd = Number(priceStr || 0);
      const reserveUsd = Number(p.attributes.reserve_in_usd || 0);
      const volume24hUsd = Number(p.attributes.volume_usd?.h24 || 0);
      return {
        address: p.attributes.address,
        name: p.attributes.name,
        dex: p.relationships?.dex?.data?.id || 'solana-dex',
        reserveUsd: Number.isFinite(reserveUsd) ? reserveUsd : 0,
        volume24hUsd: Number.isFinite(volume24hUsd) ? volume24hUsd : 0,
        priceUsd: Number.isFinite(priceUsd) ? priceUsd : 0,
        isBaseToken: isBase,
      };
    })
    .filter((p) => p.reserveUsd > 0)
    .sort((a, b) => b.reserveUsd - a.reserveUsd);
}

export async function fetchTokenPools(tokenAddress: string): Promise<PoolSummary[]> {
  const cacheKey = `cg:pools:${tokenAddress}`;
  const cached = getCached<PoolSummary[]>(cacheKey);
  if (cached) return cached;

  const res = await cgFetch<CgPoolsResponse>(
    `/onchain/networks/solana/tokens/${tokenAddress}/pools?page=1`
  );
  const parsed = parsePools(res.data, tokenAddress);
  setCached(cacheKey, parsed, 15);
  return parsed;
}

export async function getParitySnapshot(): Promise<ParitySnapshot> {
  const cacheKey = 'parindex:snapshot';
  const cached = getCached<ParitySnapshot>(cacheKey);
  if (cached) return cached;

  const [markets, platformMap] = await Promise.all([
    cgFetch<CgMarketItem[]>(
      '/coins/markets?vs_currency=usd&category=tokenized-stock&order=market_cap_desc&per_page=100&page=1'
    ),
    getSolanaPlatformMap(),
  ]);

  const candidates = markets
    .map((m) => ({
      market: m,
      solanaAddress: platformMap.get(m.id) || null,
    }))
    .filter(
      (c): c is { market: CgMarketItem; solanaAddress: string } =>
        Boolean(c.solanaAddress) &&
        typeof c.market.current_price === 'number' &&
        c.market.current_price > 0
    );

  // Batch fetch onchain simple token prices in chunks of 30
  const priceMap = new Map<string, number>();
  const volMap = new Map<string, number>();
  const reserveMap = new Map<string, number>();

  for (let i = 0; i < candidates.length; i += 30) {
    const chunk = candidates.slice(i, i + 30);
    const joined = chunk.map((c) => c.solanaAddress).join(',');
    const onchain = await cgFetch<CgSimpleTokenPriceResponse>(
      `/onchain/simple/networks/solana/token_price/${joined}?include_24hr_vol=true&include_total_reserve_in_usd=true`
    );
    const attrs = onchain.data?.attributes;
    if (attrs?.token_prices) {
      for (const [addr, val] of Object.entries(attrs.token_prices)) {
        const num = Number(val);
        if (Number.isFinite(num) && num > 0) priceMap.set(addr, num);
      }
    }
    if (attrs?.h24_volume_usd) {
      for (const [addr, val] of Object.entries(attrs.h24_volume_usd)) {
        const num = Number(val);
        if (Number.isFinite(num) && num >= 0) volMap.set(addr, num);
      }
    }
    if (attrs?.total_reserve_in_usd) {
      for (const [addr, val] of Object.entries(attrs.total_reserve_in_usd)) {
        const num = Number(val);
        if (Number.isFinite(num) && num >= 0) reserveMap.set(addr, num);
      }
    }
  }

  const activeCandidates = candidates.filter((c) => priceMap.has(c.solanaAddress));

  // Fetch pool breakdown for top 20 active Solana tokenized stocks (concurrency 5)
  const poolsByAddress = new Map<string, PoolSummary[]>();
  const poolTargets = activeCandidates.slice(0, 20);
  for (let i = 0; i < poolTargets.length; i += 5) {
    const batch = poolTargets.slice(i, i + 5);
    const results = await Promise.allSettled(
      batch.map(async (c) => ({
        address: c.solanaAddress,
        pools: await fetchTokenPools(c.solanaAddress),
      }))
    );
    for (const r of results) {
      if (r.status === 'fulfilled') {
        poolsByAddress.set(r.value.address, r.value.pools);
      }
    }
  }

  const assets: ParityAsset[] = activeCandidates.map(({ market, solanaAddress }) => {
    const globalRefPrice = market.current_price as number;
    const solanaDexPrice = priceMap.get(solanaAddress) as number;
    const driftBps = ((solanaDexPrice - globalRefPrice) / globalRefPrice) * 10000;
    const driftPct = ((solanaDexPrice - globalRefPrice) / globalRefPrice) * 100;
    const pools = poolsByAddress.get(solanaAddress) || [];
    const primaryPool =
      pools.find((p) => p.isBaseToken) || pools[0] || null;
    const solanaLiquidityUsd = reserveMap.get(solanaAddress) ?? 0;
    const solanaVolume24hUsd = volMap.get(solanaAddress) ?? 0;
    const verdict = classifyVerdict(driftBps, solanaLiquidityUsd);

    const insight = buildInsight({
      symbol: market.symbol,
      solanaDexPrice,
      globalRefPrice,
      driftBps,
      liquidityUsd: solanaLiquidityUsd,
      volume24hUsd: solanaVolume24hUsd,
      verdict,
      primaryDex: primaryPool?.dex || null,
    });

    return {
      id: market.id,
      symbol: market.symbol.toUpperCase(),
      name: market.name,
      image: market.image,
      solanaAddress,
      globalRefPrice,
      solanaDexPrice,
      driftBps: Number(driftBps.toFixed(2)),
      driftPct: Number(driftPct.toFixed(4)),
      absDriftBps: Number(Math.abs(driftBps).toFixed(2)),
      priceChange24hPct: Number((market.price_change_percentage_24h ?? 0).toFixed(2)),
      globalMarketCapUsd: market.market_cap ?? 0,
      globalVolume24hUsd: market.total_volume ?? 0,
      solanaLiquidityUsd,
      solanaVolume24hUsd,
      verdict,
      insight,
      primaryPool,
      pools: pools.slice(0, 5),
      lastUpdated: market.last_updated || new Date().toISOString(),
    };
  });

  // Sort by Solana liquidity descending by default
  assets.sort((a, b) => b.solanaLiquidityUsd - a.solanaLiquidityUsd);

  const liquidAssets = assets.filter((a) => a.verdict !== 'THIN LIQUIDITY');
  const moverPool = liquidAssets.length > 0 ? liquidAssets : assets;
  const topMover = [...moverPool].sort((a, b) => b.absDriftBps - a.absDriftBps)[0] || null;

  const totalSolanaLiquidityUsd = assets.reduce((s, a) => s + a.solanaLiquidityUsd, 0);
  const totalSolanaVolume24hUsd = assets.reduce((s, a) => s + a.solanaVolume24hUsd, 0);
  const atParityCount = assets.filter((a) => a.verdict === 'AT PARITY').length;
  const premiumCount = assets.filter((a) => a.verdict === 'SOLANA PREMIUM').length;
  const discountCount = assets.filter((a) => a.verdict === 'SOLANA DISCOUNT').length;
  const thinCount = assets.filter((a) => a.verdict === 'THIN LIQUIDITY').length;

  const nowIso = new Date().toISOString();
  const title = topMover
    ? `${topMover.symbol} leads Solana equity drift at ${topMover.driftBps >= 0 ? '+' : ''}${topMover.driftBps.toFixed(1)} bps vs global RWA parity`
    : 'Solana Tokenized Stock Parity Terminal';

  const summary = `Tracking ${assets.length} live Solana tokenized stocks with ${formatUsdCompact(totalSolanaLiquidityUsd)} in on-chain DEX reserves and ${formatUsdCompact(totalSolanaVolume24hUsd)} in 24h volume. ${atParityCount} at parity, ${premiumCount} at Solana premium, ${discountCount} at Solana discount.`;

  const snapshot: ParitySnapshot = {
    headline: {
      title,
      summary,
      totalTrackedAssets: assets.length,
      totalSolanaLiquidityUsd,
      totalSolanaVolume24hUsd,
      atParityCount,
      premiumCount,
      discountCount,
      thinCount,
      topMoverSymbol: topMover?.symbol || null,
      topMoverDriftBps: topMover?.driftBps ?? null,
      generatedAt: nowIso,
    },
    assets,
    cachedAt: nowIso,
  };

  setCached(cacheKey, snapshot, 15);
  return snapshot;
}

export async function getAssetChart(address: string): Promise<ChartPayload> {
  const cacheKey = `parindex:chart:${address}`;
  const cached = getCached<ChartPayload>(cacheKey);
  if (cached) return cached;

  const snapshot = await getParitySnapshot();
  const asset = snapshot.assets.find(
    (a) => a.solanaAddress.toLowerCase() === address.toLowerCase()
  );

  const pools = asset?.pools.length ? asset.pools : await fetchTokenPools(address);
  const primaryPool = pools.find((p) => p.isBaseToken) || pools[0] || null;

  let ohlcv: OhlcvPoint[] = [];
  if (primaryPool) {
    const tokenParam = primaryPool.isBaseToken ? 'base' : 'quote';
    const rawOhlcv = await cgFetch<CgOhlcvResponse>(
      `/onchain/networks/solana/pools/${primaryPool.address}/ohlcv/hour?limit=72&token=${tokenParam}`
    );
    const list = rawOhlcv.data?.attributes?.ohlcv_list || [];
    const refPrice = asset?.globalRefPrice || primaryPool.priceUsd || 1;
    ohlcv = [...list]
      .sort((a, b) => a[0] - b[0])
      .map(([ts, open, high, low, close, volume]) => {
        const d = new Date(ts * 1000);
        const label = d.toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          hour12: false,
          timeZone: 'UTC',
        });
        const driftBpsVsRef = ((close - refPrice) / refPrice) * 10000;
        return {
          timestamp: ts,
          isoTime: d.toISOString(),
          label,
          open,
          high,
          low,
          close,
          volume,
          driftBpsVsRef: Number(driftBpsVsRef.toFixed(2)),
        };
      });
  }

  const payload: ChartPayload = {
    address,
    symbol: asset?.symbol || primaryPool?.name.split('/')[0]?.trim() || 'TOKEN',
    name: asset?.name || primaryPool?.name || address,
    globalRefPrice: asset?.globalRefPrice || primaryPool?.priceUsd || 0,
    solanaDexPrice: asset?.solanaDexPrice || primaryPool?.priceUsd || 0,
    driftBps: asset?.driftBps ?? 0,
    verdict: asset?.verdict ?? 'AT PARITY',
    pool: primaryPool,
    pools,
    ohlcv,
    cachedAt: new Date().toISOString(),
  };

  setCached(cacheKey, payload, 15);
  return payload;
}

export function getWidestSpreadAsset(assets: ParityAsset[]): ParityAsset | null {
  if (!assets.length) return null;
  const liquid = assets.filter((a) => a.verdict !== 'THIN LIQUIDITY');
  const pool = liquid.length > 0 ? liquid : assets;
  return [...pool].sort((a, b) => b.absDriftBps - a.absDriftBps)[0] || null;
}

interface CgRwaMarketItem {
  id: string;
  symbol: string;
  name: string;
  asset_type: string;
  tokenized_market_data?: {
    current_price?: number | null;
    market_cap?: number | null;
    total_volume?: number | null;
    price_change_percentage_24h?: number | null;
  };
}

function normalizeTicker(symbol: string): string {
  return symbol.replace(/(on|x)$/i, '').trim().toLowerCase();
}

export async function getDailyBrief(): Promise<DailyBriefPayload> {
  const cacheKey = 'parindex:daily_brief';
  const cached = getCached<DailyBriefPayload>(cacheKey);
  if (cached) return cached;

  const snapshot = await getParitySnapshot();
  const widest = getWidestSpreadAsset(snapshot.assets);

  const [rwaRes, tokenInsightsRes, solanaInsightsRes, latestInsightsRes] =
    await Promise.allSettled([
      cgFetch<CgRwaMarketItem[]>('/rwas/markets?asset_type=stock&per_page=100&page=1'),
      widest
        ? cgFetch<CoinGeckoInsightItem[]>(
            `/insights?coin_id=${encodeURIComponent(widest.id)}&per_page=3`
          )
        : Promise.resolve([] as CoinGeckoInsightItem[]),
      cgFetch<CoinGeckoInsightItem[]>('/insights?coin_id=solana&per_page=3'),
      cgFetch<CoinGeckoInsightItem[]>('/insights?per_page=5'),
    ]);

  const rwas =
    rwaRes.status === 'fulfilled' && Array.isArray(rwaRes.value)
      ? rwaRes.value
      : [];

  const totalRwaStockMarketCapUsd = rwas.reduce(
    (sum, r) => sum + (r.tokenized_market_data?.market_cap ?? 0),
    0
  );
  const totalRwaStockVolume24hUsd = rwas.reduce(
    (sum, r) => sum + (r.tokenized_market_data?.total_volume ?? 0),
    0
  );

  let rwaContext: RwaMarketContext | null = null;
  if (widest && rwas.length > 0) {
    const targetTicker = normalizeTicker(widest.symbol);
    const matched =
      rwas.find((r) => r.symbol.toLowerCase() === targetTicker) ||
      rwas.find((r) => widest.name.toLowerCase().includes(r.name.toLowerCase()));
    if (matched) {
      rwaContext = {
        id: matched.id,
        symbol: matched.symbol.toUpperCase(),
        name: matched.name,
        tokenizedMarketCapUsd: matched.tokenized_market_data?.market_cap ?? 0,
        tokenizedVolume24hUsd: matched.tokenized_market_data?.total_volume ?? 0,
        priceChange24hPct: Number(
          (matched.tokenized_market_data?.price_change_percentage_24h ?? 0).toFixed(2)
        ),
      };
    }
  }

  const pickInsight = (
    res: PromiseSettledResult<CoinGeckoInsightItem[]>
  ): CoinGeckoInsightItem | null => {
    if (res.status !== 'fulfilled' || !Array.isArray(res.value)) return null;
    return res.value.find((i) => i?.title && i?.description) || null;
  };

  const insightItem =
    pickInsight(tokenInsightsRes) ||
    pickInsight(solanaInsightsRes) ||
    pickInsight(latestInsightsRes);

  const nowIso = new Date().toISOString();
  const totalSolLiq = formatUsdCompact(snapshot.headline.totalSolanaLiquidityUsd);
  const totalSolVol = formatUsdCompact(snapshot.headline.totalSolanaVolume24hUsd);

  const spreadBullet = widest
    ? `Widest live spread: ${widest.symbol} trades at $${widest.solanaDexPrice.toFixed(2)} on Solana vs $${widest.globalRefPrice.toFixed(2)} CoinGecko global ref (${widest.driftBps >= 0 ? '+' : ''}${widest.driftBps.toFixed(1)} bps · ${widest.verdict}).`
    : 'No live Solana tokenized stock spreads available.';

  const liquidityBullet = widest
    ? rwaContext
      ? `Liquidity depth context: ${widest.symbol} holds ${formatUsdCompact(widest.solanaLiquidityUsd)} in Solana DEX reserves (${formatUsdCompact(widest.solanaVolume24hUsd)} 24h vol) alongside ${formatUsdCompact(rwaContext.tokenizedMarketCapUsd)} multi-issuer tokenized market cap and ${formatUsdCompact(rwaContext.tokenizedVolume24hUsd)} 24h RWA volume across ${rwas.length} tracked stock RWAs.`
      : `Liquidity depth context: ${widest.symbol} holds ${formatUsdCompact(widest.solanaLiquidityUsd)} in Solana DEX reserves (${formatUsdCompact(widest.solanaVolume24hUsd)} 24h vol) out of ${totalSolLiq} total Solana xStock reserves and ${totalSolVol} 24h turnover.`
    : `Liquidity depth context: ${totalSolLiq} total Solana xStock reserves and ${totalSolVol} 24h turnover.`;

  const driverBullet = insightItem
    ? `CoinGecko Insights driver: ${insightItem.title} — ${insightItem.description}`
    : widest
    ? `Live market delta: ${widest.symbol} is ${widest.priceChange24hPct >= 0 ? '+' : ''}${widest.priceChange24hPct.toFixed(2)}% over 24h with ${formatUsdCompact(widest.globalVolume24hUsd)} in global volume and ${snapshot.headline.atParityCount}/${snapshot.headline.totalTrackedAssets} tracked Solana RWAs at parity.`
    : 'Live market stats: Data by CoinGecko API.';

  const bullets = {
    spread: spreadBullet,
    liquidity: liquidityBullet,
    driver: driverBullet,
  };

  const xThread = [
    `1/ ParIndex Daily Parity Brief:\n\n${spreadBullet}\n\nData by CoinGecko API`,
    `2/ Multi-issuer & Solana depth:\n${liquidityBullet}`,
    `3/ Market context:\n${driverBullet}\n\nInspect live OHLCV spreads & Blinks: https://parindex.vercel.app`,
  ];

  const markdownNote = [
    `## ParIndex Daily Parity Brief (${nowIso.slice(0, 10)})`,
    '',
    `- **Widest Live Spread:** ${spreadBullet}`,
    `- **Liquidity Depth Context:** ${liquidityBullet}`,
    `- **${insightItem ? 'CoinGecko Insights Driver' : 'Market Stats Context'}:** ${driverBullet.replace(/^(CoinGecko Insights driver|Live market delta):\s*/, '')}`,
    '',
    `*Data by CoinGecko API · Live terminal: https://parindex.vercel.app*`,
  ].join('\n');

  const payload: DailyBriefPayload = {
    generatedAt: nowIso,
    widestSpread: widest
      ? {
          symbol: widest.symbol,
          name: widest.name,
          solanaAddress: widest.solanaAddress,
          solanaDexPrice: widest.solanaDexPrice,
          globalRefPrice: widest.globalRefPrice,
          driftBps: widest.driftBps,
          absDriftBps: widest.absDriftBps,
          solanaLiquidityUsd: widest.solanaLiquidityUsd,
          solanaVolume24hUsd: widest.solanaVolume24hUsd,
          verdict: widest.verdict,
        }
      : null,
    rwaContext,
    totalRwaStockMarketCapUsd,
    totalRwaStockVolume24hUsd,
    insightSource: insightItem ? 'coingecko-insights' : 'coingecko-market-stats',
    insightItem,
    bullets,
    xThread,
    markdownNote,
    attribution: 'Data by CoinGecko API',
  };

  setCached(cacheKey, payload, 60);
  return payload;
}
