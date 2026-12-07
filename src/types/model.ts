export interface AIModel {
  id: number;
  model: string;
  provider: string;
  releaseDate: string;
  releaseYear: number | null;
  contextTokens: number | null;
  contextRaw: string;
  params: string;
  inputPrice: number | null;
  outputPrice: number | null;
  sweBench: number | null;
  gpqaDiamond: number | null;
  mmluPro: number | null;
  aime2025: number | null;
  liveCodeBench: number | null;
  notes: string;
}

export type BenchmarkKey =
  | 'sweBench'
  | 'gpqaDiamond'
  | 'mmluPro'
  | 'aime2025'
  | 'liveCodeBench';

export type SortKey =
  | 'model'
  | 'provider'
  | 'releaseDate'
  | 'contextTokens'
  | 'params'
  | 'inputPrice'
  | 'outputPrice'
  | 'sweBench'
  | 'gpqaDiamond'
  | 'mmluPro'
  | 'aime2025'
  | 'liveCodeBench';

export type SortDirection = 'asc' | 'desc';

export type PriceFilter = 'any' | 'free' | 'under_0_50' | 'under_2';
export type ContextFilter = 'any' | 'under_128k' | '128k_1m' | 'over_1m';

export interface FilterState {
  search: string;
  provider: string;
  year: string;
  price: PriceFilter;
  context: ContextFilter;
  benchmarks: Record<BenchmarkKey, boolean>;
}

export interface ProviderCount {
  provider: string;
  count: number;
}

export interface DatasetStats {
  totalModels: number;
  totalProviders: number;
  sweBenchCount: number;
  newestModel: AIModel | null;
  cheapestPaidModel: AIModel | null;
}

export interface BenchmarkRank {
  key: BenchmarkKey;
  label: string;
  score: number | null;
  rank: number | null;
  totalWithScore: number;
}
