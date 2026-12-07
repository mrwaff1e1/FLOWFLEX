import type {
  AIModel,
  BenchmarkKey,
  BenchmarkRank,
  DatasetStats,
  FilterState,
  ProviderCount,
  SortDirection,
  SortKey,
} from '../types/model';

export const BENCHMARK_META: Array<{ key: BenchmarkKey; label: string; shortLabel: string }> = [
  { key: 'sweBench', label: 'SWE-bench Verified', shortLabel: 'SWE %' },
  { key: 'gpqaDiamond', label: 'GPQA Diamond', shortLabel: 'GPQA %' },
  { key: 'mmluPro', label: 'MMLU-Pro', shortLabel: 'MMLU-Pro %' },
  { key: 'aime2025', label: 'AIME 2025', shortLabel: 'AIME %' },
  { key: 'liveCodeBench', label: 'LiveCodeBench', shortLabel: 'LiveCodeBench %' },
];

export const DEFAULT_FILTERS: FilterState = {
  search: '',
  provider: '',
  year: '',
  price: 'any',
  context: 'any',
  benchmarks: {
    sweBench: false,
    gpqaDiamond: false,
    mmluPro: false,
    aime2025: false,
    liveCodeBench: false,
  },
};

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

export function formatPrice(price: number | null): string {
  if (price === null) return '—';
  if (price === 0) return '$0.00';
  const scaled = price * 100;
  if (Math.abs(scaled - Math.round(scaled)) < 1e-6) {
    return `$${price.toFixed(2)}`;
  }
  const fixed = price.toFixed(4).replace(/0+$/, '');
  return `$${fixed.endsWith('.') ? `${fixed}00` : fixed}`;
}

export function formatScore(score: number | null): string {
  if (score === null) return '—';
  return `${score}%`;
}

export function formatContext(tokens: number | null, raw: string): string {
  if (tokens === null) {
    if (!raw || raw.toLowerCase() === 'n/a') return '—';
    if (raw.toLowerCase().includes('infinite')) return 'Infinite';
    return raw;
  }
  if (tokens >= 1_000_000) {
    const millions = tokens / 1_000_000;
    const rounded = Number(millions.toFixed(2));
    return `${rounded}M`;
  }
  if (tokens >= 1_000) {
    const thousands = tokens / 1_000;
    const rounded = thousands >= 100 ? Math.round(thousands) : Number(thousands.toFixed(1));
    return `${rounded}K`;
  }
  return String(tokens);
}

export function formatDate(dateStr: string): string {
  if (!dateStr || dateStr.toLowerCase() === 'n/a') return '—';
  return dateStr;
}

export function parseParamsBillions(params: string): number | null {
  if (!params || params.toLowerCase() === 'n/a') return null;
  const match = params.match(/(\d+(?:\.\d+)?)\s*(T|trillion|B|M|K)\b/i);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value)) return null;
  const unit = match[2].toLowerCase();
  if (unit === 't' || unit === 'trillion') return value * 1000;
  if (unit === 'b') return value;
  if (unit === 'm') return value / 1000;
  if (unit === 'k') return value / 1_000_000;
  return null;
}

function getDateSortKey(releaseDate: string): string | null {
  if (!releaseDate || releaseDate.toLowerCase() === 'n/a') return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) return releaseDate;
  if (/^\d{4}-\d{2}$/.test(releaseDate)) return `${releaseDate}-00`;
  if (/^\d{4}$/.test(releaseDate)) return `${releaseDate}-00-00`;
  return null;
}

function isInfiniteContext(model: AIModel): boolean {
  return model.contextTokens === null && model.contextRaw.toLowerCase().includes('infinite');
}

export function getProviderCounts(models: AIModel[]): ProviderCount[] {
  const counts = new Map<string, number>();
  for (const model of models) {
    counts.set(model.provider, (counts.get(model.provider) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([provider, count]) => ({ provider, count }))
    .sort((a, b) => b.count - a.count || a.provider.localeCompare(b.provider));
}

export function getAvailableYears(models: AIModel[]): number[] {
  const years = new Set<number>();
  for (const model of models) {
    if (model.releaseYear !== null) {
      years.add(model.releaseYear);
    }
  }
  return Array.from(years).sort((a, b) => b - a);
}

export function computeDatasetStats(models: AIModel[]): DatasetStats {
  const providers = new Set<string>();
  let sweBenchCount = 0;
  let newestModel: AIModel | null = null;
  let newestDateKey = '';
  let cheapestPaidModel: AIModel | null = null;

  for (const model of models) {
    providers.add(model.provider);
    if (model.sweBench !== null) {
      sweBenchCount += 1;
    }

    const dateKey = getDateSortKey(model.releaseDate);
    if (dateKey && dateKey > newestDateKey) {
      newestDateKey = dateKey;
      newestModel = model;
    }

    if (model.inputPrice !== null && model.inputPrice > 0) {
      if (
        cheapestPaidModel === null ||
        model.inputPrice < (cheapestPaidModel.inputPrice ?? Infinity)
      ) {
        cheapestPaidModel = model;
      }
    }
  }

  return {
    totalModels: models.length,
    totalProviders: providers.size,
    sweBenchCount,
    newestModel,
    cheapestPaidModel,
  };
}

export function filterModels(models: AIModel[], filters: FilterState): AIModel[] {
  const query = filters.search.trim().toLowerCase();

  return models.filter((model) => {
    if (query) {
      const matchesName = model.model.toLowerCase().includes(query);
      const matchesProvider = model.provider.toLowerCase().includes(query);
      if (!matchesName && !matchesProvider) return false;
    }

    if (filters.provider && model.provider !== filters.provider) {
      return false;
    }

    if (filters.year) {
      if (String(model.releaseYear ?? '') !== filters.year) {
        return false;
      }
    }

    if (filters.price !== 'any') {
      if (model.inputPrice === null) return false;
      if (filters.price === 'free' && model.inputPrice !== 0) return false;
      if (filters.price === 'under_0_50' && model.inputPrice >= 0.5) return false;
      if (filters.price === 'under_2' && model.inputPrice >= 2) return false;
    }

    if (filters.context !== 'any') {
      const inf = isInfiniteContext(model);
      const tokens = model.contextTokens;
      if (!inf && tokens === null) return false;

      if (filters.context === 'under_128k') {
        if (inf || tokens === null || tokens >= 128_000) return false;
      } else if (filters.context === '128k_1m') {
        if (inf || tokens === null || tokens < 128_000 || tokens > 1_000_000) return false;
      } else if (filters.context === 'over_1m') {
        if (!inf && (tokens === null || tokens <= 1_000_000)) return false;
      }
    }

    for (const { key } of BENCHMARK_META) {
      if (filters.benchmarks[key] && model[key] === null) {
        return false;
      }
    }

    return true;
  });
}

function compareNullableNumbers(
  a: number | null,
  b: number | null,
  direction: SortDirection
): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return direction === 'asc' ? a - b : b - a;
}

function compareNullableStrings(
  a: string | null,
  b: string | null,
  direction: SortDirection
): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return direction === 'asc' ? a.localeCompare(b) : b.localeCompare(a);
}

export function sortModels(
  models: AIModel[],
  sortKey: SortKey,
  sortDirection: SortDirection
): AIModel[] {
  const sorted = [...models];

  sorted.sort((a, b) => {
    let cmp = 0;

    switch (sortKey) {
      case 'model':
        cmp =
          sortDirection === 'asc'
            ? a.model.localeCompare(b.model)
            : b.model.localeCompare(a.model);
        break;
      case 'provider':
        cmp =
          sortDirection === 'asc'
            ? a.provider.localeCompare(b.provider)
            : b.provider.localeCompare(a.provider);
        break;
      case 'releaseDate':
        cmp = compareNullableStrings(
          getDateSortKey(a.releaseDate),
          getDateSortKey(b.releaseDate),
          sortDirection
        );
        break;
      case 'contextTokens': {
        const aVal = isInfiniteContext(a) ? Number.MAX_SAFE_INTEGER : a.contextTokens;
        const bVal = isInfiniteContext(b) ? Number.MAX_SAFE_INTEGER : b.contextTokens;
        cmp = compareNullableNumbers(aVal, bVal, sortDirection);
        break;
      }
      case 'params':
        cmp = compareNullableNumbers(
          parseParamsBillions(a.params),
          parseParamsBillions(b.params),
          sortDirection
        );
        break;
      case 'inputPrice':
      case 'outputPrice':
      case 'sweBench':
      case 'gpqaDiamond':
      case 'mmluPro':
      case 'aime2025':
      case 'liveCodeBench':
        cmp = compareNullableNumbers(a[sortKey], b[sortKey], sortDirection);
        break;
    }

    if (cmp !== 0) return cmp;
    return a.id - b.id;
  });

  return sorted;
}

export function getTopModelsByBenchmark(
  models: AIModel[],
  key: BenchmarkKey,
  limit = 10
): AIModel[] {
  return models
    .filter((m) => m[key] !== null)
    .sort((a, b) => {
      const diff = (b[key] as number) - (a[key] as number);
      if (diff !== 0) return diff;
      return a.id - b.id;
    })
    .slice(0, limit);
}

export function getCheapestCapableModels(
  models: AIModel[],
  minSwe = 50,
  limit = 10
): AIModel[] {
  return models
    .filter((m) => m.sweBench !== null && m.sweBench > minSwe && m.inputPrice !== null)
    .sort((a, b) => {
      const priceDiff = (a.inputPrice as number) - (b.inputPrice as number);
      if (priceDiff !== 0) return priceDiff;
      const sweDiff = (b.sweBench as number) - (a.sweBench as number);
      if (sweDiff !== 0) return sweDiff;
      return a.id - b.id;
    })
    .slice(0, limit);
}

export function computeModelBenchmarkRanks(
  allModels: AIModel[],
  target: AIModel
): BenchmarkRank[] {
  return BENCHMARK_META.map(({ key, label }) => {
    const scored = allModels
      .filter((m) => m[key] !== null)
      .sort((a, b) => (b[key] as number) - (a[key] as number));

    const score = target[key];
    if (score === null) {
      return {
        key,
        label,
        score: null,
        rank: null,
        totalWithScore: scored.length,
      };
    }

    // Standard competition ranking (1, 1, 3...)
    const rank = scored.findIndex((m) => (m[key] as number) === score) + 1;
    return {
      key,
      label,
      score,
      rank: rank > 0 ? rank : null,
      totalWithScore: scored.length,
    };
  });
}

export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.search.trim() !== '' ||
    filters.provider !== '' ||
    filters.year !== '' ||
    filters.price !== 'any' ||
    filters.context !== 'any' ||
    Object.values(filters.benchmarks).some(Boolean)
  );
}

export type CompareMetricKey =
  | 'contextTokens'
  | 'inputPrice'
  | 'outputPrice'
  | 'sweBench'
  | 'gpqaDiamond'
  | 'mmluPro'
  | 'aime2025'
  | 'liveCodeBench';

export function getBestCompareModelIds(
  models: AIModel[],
  metric: CompareMetricKey
): Set<number> {
  if (models.length < 2) return new Set();

  const lowerIsBetter = metric === 'inputPrice' || metric === 'outputPrice';

  const entries = models
    .map((m) => {
      if (metric === 'contextTokens') {
        const val = isInfiniteContext(m) ? Number.MAX_SAFE_INTEGER : m.contextTokens;
        return { id: m.id, val };
      }
      return { id: m.id, val: m[metric] };
    })
    .filter((entry): entry is { id: number; val: number } => entry.val !== null);

  if (entries.length === 0) return new Set();

  const bestVal = lowerIsBetter
    ? Math.min(...entries.map((e) => e.val))
    : Math.max(...entries.map((e) => e.val));

  // Only highlight when there is at least one difference or multiple scored values
  const allEqual = entries.every((e) => e.val === bestVal) && entries.length === models.length;
  if (allEqual) return new Set();

  return new Set(entries.filter((e) => e.val === bestVal).map((e) => e.id));
}

export interface BenchmarkCoverageStat {
  key: BenchmarkKey;
  label: string;
  count: number;
  topModel: AIModel | null;
}

export function getBenchmarkCoverageStats(models: AIModel[]): BenchmarkCoverageStat[] {
  return BENCHMARK_META.map(({ key, label }) => {
    const scored = getTopModelsByBenchmark(models, key, 1);
    const count = models.reduce((acc, m) => (m[key] !== null ? acc + 1 : acc), 0);
    return {
      key,
      label,
      count,
      topModel: scored[0] ?? null,
    };
  });
}

export interface ContextDistributionStats {
  under128k: number;
  range128kTo1m: number;
  over1m: number;
  freeCount: number;
}

export function getContextDistributionStats(models: AIModel[]): ContextDistributionStats {
  let under128k = 0;
  let range128kTo1m = 0;
  let over1m = 0;
  let freeCount = 0;

  for (const model of models) {
    if (model.inputPrice === 0) {
      freeCount += 1;
    }

    const inf = isInfiniteContext(model);
    const tokens = model.contextTokens;
    if (inf || (tokens !== null && tokens > 1_000_000)) {
      over1m += 1;
    } else if (tokens !== null && tokens >= 128_000) {
      range128kTo1m += 1;
    } else if (tokens !== null) {
      under128k += 1;
    }
  }

  return {
    under128k,
    range128kTo1m,
    over1m,
    freeCount,
  };
}

export interface YearReleaseCount {
  year: number;
  count: number;
}

export function getYearReleaseCounts(models: AIModel[]): YearReleaseCount[] {
  const counts = new Map<number, number>();
  for (const model of models) {
    if (model.releaseYear !== null) {
      counts.set(model.releaseYear, (counts.get(model.releaseYear) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => b.year - a.year);
}

