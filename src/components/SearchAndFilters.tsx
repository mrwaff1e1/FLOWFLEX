import type { RefObject } from 'react';
import { Search, X } from 'lucide-react';
import type {
  BenchmarkKey,
  ContextFilter,
  FilterState,
  PriceFilter,
  ProviderCount,
} from '../types/model';
import { BENCHMARK_META, formatNumber, hasActiveFilters } from '../utils/modelStats';

interface SearchAndFiltersProps {
  totalModels: number;
  filteredCount: number;
  filters: FilterState;
  providerCounts: ProviderCount[];
  availableYears: number[];
  searchInputRef: RefObject<HTMLInputElement | null>;
  keyboardShortcuts?: boolean;
  onSearchChange: (value: string) => void;
  onProviderChange: (value: string) => void;
  onYearChange: (value: string) => void;
  onPriceChange: (value: PriceFilter) => void;
  onContextChange: (value: ContextFilter) => void;
  onToggleBenchmark: (key: BenchmarkKey) => void;
  onResetFilters: () => void;
}

export function SearchAndFilters({
  totalModels,
  filteredCount,
  filters,
  providerCounts,
  availableYears,
  searchInputRef,
  keyboardShortcuts = true,
  onSearchChange,
  onProviderChange,
  onYearChange,
  onPriceChange,
  onContextChange,
  onToggleBenchmark,
  onResetFilters,
}: SearchAndFiltersProps) {
  const filtersActive = hasActiveFilters(filters);

  return (
    <section aria-label="Search and filter models" className="space-y-4">
      <div>
        <label htmlFor="model-search" className="sr-only">
          Search AI models by name or provider
        </label>
        <div className="relative flex items-center ff-panel-3d focus-within:border-white/70">
          <Search
            aria-hidden="true"
            className="w-5 h-5 text-neutral-400 ml-4 shrink-0 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            ref={searchInputRef}
            id="model-search"
            type="search"
            value={filters.search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={`Search ${formatNumber(totalModels)} models… (try GPT-6, Claude, Gemini, DeepSeek)`}
            className="w-full px-3 py-3.5 text-base bg-transparent text-white placeholder:text-neutral-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {filters.search ? (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="mr-2 p-2 text-white hover:bg-white hover:text-black transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : keyboardShortcuts ? (
            <span
              aria-hidden="true"
              className="hidden sm:inline-block mr-4 font-mono text-xs text-neutral-400 border border-white/25 px-1.5 py-0.5 shrink-0"
            >
              /
            </span>
          ) : null}
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
          <p className="font-mono tabular-nums" aria-live="polite">
            {formatNumber(filteredCount)} {filteredCount === 1 ? 'model' : 'models'} found
          </p>
          {keyboardShortcuts && (
            <p className="hidden sm:block text-neutral-400">
              Press <kbd className="font-mono border border-white/25 px-1 text-white">/</kbd> to
              focus search, <kbd className="font-mono border border-white/25 px-1 text-white">Esc</kbd>{' '}
              to clear
            </p>
          )}
        </div>
      </div>

      <div className="ff-panel-3d p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="filter-provider" className="block text-xs font-medium text-neutral-300 mb-1">
              Provider
            </label>
            <select
              id="filter-provider"
              value={filters.provider}
              onChange={(e) => onProviderChange(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#0b0b10] text-white border border-white/25 focus:outline-none focus:border-white"
            >
              <option value="" className="bg-[#09090d] text-white">
                All providers ({formatNumber(totalModels)})
              </option>
              {providerCounts.map(({ provider, count }) => (
                <option key={provider} value={provider} className="bg-[#09090d] text-white">
                  {provider} ({count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-year" className="block text-xs font-medium text-neutral-300 mb-1">
              Release year
            </label>
            <select
              id="filter-year"
              value={filters.year}
              onChange={(e) => onYearChange(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#0b0b10] text-white border border-white/25 focus:outline-none focus:border-white"
            >
              <option value="" className="bg-[#09090d] text-white">
                All years
              </option>
              {availableYears.map((year) => (
                <option key={year} value={String(year)} className="bg-[#09090d] text-white">
                  {year}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-price" className="block text-xs font-medium text-neutral-300 mb-1">
              Input $/1M tokens
            </label>
            <select
              id="filter-price"
              value={filters.price}
              onChange={(e) => onPriceChange(e.target.value as PriceFilter)}
              className="w-full h-10 px-3 text-sm bg-[#0b0b10] text-white border border-white/25 focus:outline-none focus:border-white"
            >
              <option value="any" className="bg-[#09090d] text-white">
                Any price
              </option>
              <option value="free" className="bg-[#09090d] text-white">
                Free ($0)
              </option>
              <option value="under_0_50" className="bg-[#09090d] text-white">
                Under $0.50
              </option>
              <option value="under_2" className="bg-[#09090d] text-white">
                Under $2.00
              </option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-context" className="block text-xs font-medium text-neutral-300 mb-1">
              Context window
            </label>
            <select
              id="filter-context"
              value={filters.context}
              onChange={(e) => onContextChange(e.target.value as ContextFilter)}
              className="w-full h-10 px-3 text-sm bg-[#0b0b10] text-white border border-white/25 focus:outline-none focus:border-white"
            >
              <option value="any" className="bg-[#09090d] text-white">
                Any context
              </option>
              <option value="under_128k" className="bg-[#09090d] text-white">
                Under 128K
              </option>
              <option value="128k_1m" className="bg-[#09090d] text-white">
                128K – 1M
              </option>
              <option value="over_1m" className="bg-[#09090d] text-white">
                Over 1M
              </option>
            </select>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pt-3 border-t border-white/15">
          <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <legend className="sr-only">Has a benchmark score</legend>
            <span className="text-xs font-medium text-neutral-300">Has score:</span>
            {BENCHMARK_META.map(({ key, label }) => (
              <label
                key={key}
                className="inline-flex items-center gap-2 text-xs text-white cursor-pointer select-none min-h-8"
              >
                <input
                  type="checkbox"
                  checked={filters.benchmarks[key]}
                  onChange={() => onToggleBenchmark(key)}
                  className="w-4 h-4 accent-white border border-white/40 rounded-none cursor-pointer"
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <button
            type="button"
            onClick={onResetFilters}
            disabled={!filtersActive}
            className="self-start lg:self-auto px-4 py-2 text-xs font-medium ff-btn-secondary-3d disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            Reset all filters
          </button>
        </div>
      </div>
    </section>
  );
}
