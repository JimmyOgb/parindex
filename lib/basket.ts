import { PublicKey } from '@solana/web3.js';
import type { ParityAsset, Verdict } from '@/lib/parindex';

export interface BasketAllocation {
  symbol: string;
  solanaAddress: string;
  weightPct: number;
}

export interface BasketDefinition {
  id: string;
  name: string;
  description: string;
  methodology: string;
  allocations: BasketAllocation[];
}

export interface BasketValidationResult {
  valid: boolean;
  errors: string[];
  weightSumPct: number;
  invalidMints: string[];
}

export interface ComputedBasketComponent {
  symbol: string;
  name: string;
  solanaAddress: string;
  weightPct: number;
  solanaDexPrice: number;
  globalRefPrice: number;
  driftBps: number;
  solanaLiquidityUsd: number;
  navContributionUsd: number;
  refContributionUsd: number;
  verdict: Verdict;
}

export interface ComputedBasket {
  definition: BasketDefinition;
  validation: BasketValidationResult;
  solanaNavUsd: number;
  globalRefNavUsd: number;
  weightedDriftBps: number;
  totalLiquidityUsd: number;
  components: ComputedBasketComponent[];
  computedAt: string;
}

export const INVALID_ADVERSARIAL_MINT =
  'InvalidMint111111111111111111111111111111111';

export function isValidSolanaMint(address: string): boolean {
  const trimmed = address.trim();
  if (!trimmed) return false;
  try {
    const key = new PublicKey(trimmed);
    return key.toBase58() === trimmed;
  } catch {
    return false;
  }
}

/**
 * Validates basket allocations against Solana PublicKey format, weight sum (100%),
 * and live CoinGecko/Solana asset availability.
 */
export function validateBasket(
  allocations: BasketAllocation[],
  liveAssets: ParityAsset[]
): BasketValidationResult {
  const errors: string[] = [];
  const invalidMints: string[] = [];

  if (allocations.length === 0) {
    errors.push('EMPTY_BASKET: Basket must contain at least one asset allocation.');
  }

  const assetByMint = new Map(
    liveAssets.map((asset) => [asset.solanaAddress, asset])
  );
  const seenMints = new Set<string>();
  let weightSumPct = 0;

  for (const item of allocations) {
    if (!Number.isFinite(item.weightPct) || item.weightPct <= 0) {
      errors.push(
        `INVALID_WEIGHT: ${item.symbol || item.solanaAddress} weight must be > 0% (got ${item.weightPct}%).`
      );
    } else {
      weightSumPct += item.weightPct;
    }

    if (!isValidSolanaMint(item.solanaAddress)) {
      invalidMints.push(item.solanaAddress);
      errors.push(
        `MINT_PARSE_ERROR: "${item.solanaAddress}" rejected by Solana PublicKey parser.`
      );
      continue;
    }

    if (seenMints.has(item.solanaAddress)) {
      errors.push(
        `DUPLICATE_MINT: Mint ${item.solanaAddress.slice(0, 8)}... appears multiple times.`
      );
    }
    seenMints.add(item.solanaAddress);

    const live = assetByMint.get(item.solanaAddress);
    if (!live) {
      errors.push(
        `ASSET_UNRESOLVED: Mint ${item.solanaAddress.slice(0, 8)}... not found in live CoinGecko/Solana feed.`
      );
    } else if (
      !Number.isFinite(live.solanaDexPrice) ||
      live.solanaDexPrice <= 0 ||
      !Number.isFinite(live.globalRefPrice) ||
      live.globalRefPrice <= 0
    ) {
      errors.push(
        `PRICE_INVALID: ${live.symbol} returned non-positive live pricing.`
      );
    }
  }

  const roundedSum = Math.round(weightSumPct * 100) / 100;
  if (allocations.length > 0 && Math.abs(roundedSum - 100) > 0.01) {
    errors.push(
      `WEIGHT_SUM_INVALID: Total allocation is ${roundedSum.toFixed(2)}% (must equal 100.00%).`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    weightSumPct: roundedSum,
    invalidMints,
  };
}

function normalizeWeights(count: number, template: number[]): number[] {
  const slice = template.slice(0, count);
  const sum = slice.reduce((acc, w) => acc + w, 0);
  if (sum <= 0 || count === 0) return [];
  const scaled = slice.map((w) => Math.round((w / sum) * 10000) / 100);
  const diff =
    Math.round((100 - scaled.reduce((acc, w) => acc + w, 0)) * 100) / 100;
  if (scaled.length > 0) {
    scaled[0] = Math.round((scaled[0] + diff) * 100) / 100;
  }
  return scaled;
}

/**
 * Builds two deterministic sample baskets directly from live CoinGecko/Solana assets.
 * Zero hardcoded prices or NAVs.
 */
export function buildSampleBaskets(liveAssets: ParityAsset[]): BasketDefinition[] {
  const validLive = liveAssets.filter(
    (a) =>
      isValidSolanaMint(a.solanaAddress) &&
      a.solanaDexPrice > 0 &&
      a.globalRefPrice > 0
  );

  const byLiquidity = [...validLive]
    .sort((a, b) => b.solanaLiquidityUsd - a.solanaLiquidityUsd)
    .slice(0, 4);
  const coreWeights = normalizeWeights(byLiquidity.length, [40, 25, 20, 15]);

  const liquidPool = validLive.filter((a) => a.solanaLiquidityUsd >= 25000);
  const driftCandidates = (liquidPool.length >= 2 ? liquidPool : validLive)
    .slice()
    .sort((a, b) => b.absDriftBps - a.absDriftBps)
    .slice(0, 4);
  const alphaWeights = normalizeWeights(
    driftCandidates.length,
    [35, 25, 25, 15]
  );

  return [
    {
      id: 'liquidity-core',
      name: 'Top-4 Liquidity RWA Core',
      description:
        'Depth-weighted basket of the four deepest Solana tokenized equity pools.',
      methodology: '40 / 25 / 20 / 15 by live Solana DEX liquidity',
      allocations: byLiquidity.map((asset, idx) => ({
        symbol: asset.symbol,
        solanaAddress: asset.solanaAddress,
        weightPct: coreWeights[idx] ?? 0,
      })),
    },
    {
      id: 'parity-alpha',
      name: 'High-Drift Parity Alpha',
      description:
        'Tracks the four liquid RWA tokens exhibiting the widest live Solana vs Global RWA spread.',
      methodology: '35 / 25 / 25 / 15 by live |drift bps|',
      allocations: driftCandidates.map((asset, idx) => ({
        symbol: asset.symbol,
        solanaAddress: asset.solanaAddress,
        weightPct: alphaWeights[idx] ?? 0,
      })),
    },
  ];
}

/**
 * Constructs an intentionally malformed basket to test the validation gate:
 * unbalanced weights summing to 115% and an invalid Solana mint address.
 */
export function buildAdversarialBasket(
  liveAssets: ParityAsset[]
): BasketDefinition {
  const first = liveAssets[0];
  const second = liveAssets[1] ?? first;

  return {
    id: 'adversarial-invalid',
    name: 'Adversarial Test Basket (Malformed)',
    description:
      'Injects >100% total weight (115%) and an invalid non-base58 Solana mint address.',
    methodology: '45% + 40% + 30% = 115% · Bad Mint',
    allocations: [
      ...(first
        ? [
            {
              symbol: first.symbol,
              solanaAddress: first.solanaAddress,
              weightPct: 45,
            },
          ]
        : []),
      ...(second
        ? [
            {
              symbol: second.symbol,
              solanaAddress: second.solanaAddress,
              weightPct: 40,
            },
          ]
        : []),
      {
        symbol: 'BADx',
        solanaAddress: INVALID_ADVERSARIAL_MINT,
        weightPct: 30,
      },
    ],
  };
}

/**
 * Computes live basket NAV, weighted parity drift, and per-component contributions
 * from the live ParityAsset feed.
 */
export function computeBasketNav(
  definition: BasketDefinition,
  liveAssets: ParityAsset[]
): ComputedBasket {
  const validation = validateBasket(definition.allocations, liveAssets);
  const assetByMint = new Map(
    liveAssets.map((asset) => [asset.solanaAddress, asset])
  );

  const components: ComputedBasketComponent[] = [];
  let solanaNavUsd = 0;
  let globalRefNavUsd = 0;
  let weightedDriftBps = 0;
  let totalLiquidityUsd = 0;

  for (const alloc of definition.allocations) {
    const asset = assetByMint.get(alloc.solanaAddress);
    if (!asset) continue;

    const w = alloc.weightPct / 100;
    const navContributionUsd = w * asset.solanaDexPrice;
    const refContributionUsd = w * asset.globalRefPrice;

    solanaNavUsd += navContributionUsd;
    globalRefNavUsd += refContributionUsd;
    weightedDriftBps += w * asset.driftBps;
    totalLiquidityUsd += asset.solanaLiquidityUsd;

    components.push({
      symbol: asset.symbol,
      name: asset.name,
      solanaAddress: asset.solanaAddress,
      weightPct: alloc.weightPct,
      solanaDexPrice: asset.solanaDexPrice,
      globalRefPrice: asset.globalRefPrice,
      driftBps: asset.driftBps,
      solanaLiquidityUsd: asset.solanaLiquidityUsd,
      navContributionUsd,
      refContributionUsd,
      verdict: asset.verdict,
    });
  }

  return {
    definition,
    validation,
    solanaNavUsd: validation.valid ? solanaNavUsd : 0,
    globalRefNavUsd: validation.valid ? globalRefNavUsd : 0,
    weightedDriftBps: validation.valid ? weightedDriftBps : 0,
    totalLiquidityUsd,
    components,
    computedAt: new Date().toISOString(),
  };
}
