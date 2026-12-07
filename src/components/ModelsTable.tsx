import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import type { AIModel, SortDirection, SortKey } from '../types/model';
import {
  formatContext,
  formatDate,
  formatNumber,
  formatPrice,
  formatScore,
} from '../utils/modelStats';

interface ModelsTableProps {
  models: AIModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  sortKey: SortKey;
  sortDirection: SortDirection;
  compareIds: number[];
  compactTable?: boolean;
  isTargeted: (modelId: number) => boolean;
  onSort: (key: SortKey) => void;
  onPageChange: (page: number) => void;
  onSelectModel: (model: AIModel) => void;
  onToggleCompare: (modelId: number) => void;
  onToggleTarget: (model: AIModel) => void;
  onResetFilters: () => void;
}

interface ColumnDef {
  key: SortKey;
  label: string;
  align: 'left' | 'right';
}

const COLUMNS: ColumnDef[] = [
  { key: 'model', label: 'Model', align: 'left' },
  { key: 'provider', label: 'Provider', align: 'left' },
  { key: 'releaseDate', label: 'Released', align: 'left' },
  { key: 'contextTokens', label: 'Context', align: 'right' },
  { key: 'params', label: 'Params', align: 'left' },
  { key: 'inputPrice', label: 'Input $/1M', align: 'right' },
  { key: 'outputPrice', label: 'Output $/1M', align: 'right' },
  { key: 'sweBench', label: 'SWE %', align: 'right' },
  { key: 'gpqaDiamond', label: 'GPQA %', align: 'right' },
  { key: 'mmluPro', label: 'MMLU-Pro %', align: 'right' },
  { key: 'aime2025', label: 'AIME %', align: 'right' },
  { key: 'liveCodeBench', label: 'LiveCodeBench %', align: 'right' },
];

function getPageNumbers(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

function DashOrValue({
  value,
  isBold = false,
}: {
  value: string;
  isBold?: boolean;
}) {
  if (value === '—') {
    return <span className="text-neutral-500 group-hover:text-neutral-400">—</span>;
  }
  return <span className={isBold ? 'font-semibold text-white' : undefined}>{value}</span>;
}

export function ModelsTable({
  models,
  totalCount,
  page,
  pageSize,
  sortKey,
  sortDirection,
  compareIds,
  compactTable = false,
  isTargeted,
  onSort,
  onPageChange,
  onSelectModel,
  onToggleCompare,
  onToggleTarget,
  onResetFilters,
}: ModelsTableProps) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + models.length, totalCount);
  const compareFull = compareIds.length >= 3;

  if (totalCount === 0) {
    return (
      <div className="ff-panel-3d p-12 text-center">
        <h2 className="text-lg font-bold text-white mb-2">No matching models</h2>
        <p className="text-sm text-neutral-400 mb-6">
          No models match the current search query and active filters.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="px-5 py-2.5 text-sm font-medium ff-btn-primary-3d focus-visible:outline-2 focus-visible:outline-white"
        >
          Reset all filters
        </button>
      </div>
    );
  }

  const pageNumbers = getPageNumbers(safePage, totalPages);

  return (
    <section aria-label="AI models directory" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
        <div className="font-mono tabular-nums">
          Showing {formatNumber(startIndex + 1)}–{formatNumber(endIndex)} of{' '}
          {formatNumber(totalCount)}
        </div>
        <div className="font-mono tabular-nums">
          Compare selected: {compareIds.length}/3
        </div>
      </div>

      {/* Desktop semantic table */}
      <div className="hidden md:block ff-panel-3d overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-white/25 bg-white/[0.06]">
              <th scope="col" className="w-9 px-2 py-3 text-center text-xs font-semibold text-white">
                <span className="sr-only">Target</span>
                Tgt
              </th>
              <th scope="col" className="w-9 px-2 py-3 text-center text-xs font-semibold text-white">
                <span className="sr-only">Compare</span>
                Cmp
              </th>
              {COLUMNS.map((col) => {
                const isActive = sortKey === col.key;
                const ariaSort = isActive
                  ? sortDirection === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none';

                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={ariaSort}
                    className={`px-2 py-3 text-xs font-semibold text-white whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-white ${
                        col.align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      {isActive ? (
                        sortDirection === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown
                          className="w-3 h-3 text-neutral-400 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-white/10 text-xs">
            {models.map((m) => {
              const isChecked = compareIds.includes(m.id);
              const targeted = isTargeted(m.id);
              const checkboxDisabled = !isChecked && compareFull;
              const paramsDisplay = m.params && m.params.toLowerCase() !== 'n/a' ? m.params : '—';

              const cellPadY = compactTable ? 'py-1.5' : 'py-2.5';

              return (
                <tr
                  key={m.id}
                  onClick={() => onSelectModel(m)}
                  className="group cursor-pointer text-white hover:bg-white/[0.11] transition-colors"
                >
                  <td
                    className={`px-2 ${cellPadY} text-center`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTarget(m)}
                      aria-pressed={targeted}
                      aria-label={
                        targeted
                          ? `Remove ${m.model} from targeted models`
                          : `Add ${m.model} to targeted models`
                      }
                      title={targeted ? 'Targeted model' : 'Target this model'}
                      className={`p-1.5 border transition-colors align-middle ${
                        targeted
                          ? 'bg-white text-black border-white'
                          : 'bg-transparent text-neutral-400 border-white/20 hover:text-white hover:border-white/60'
                      }`}
                    >
                      <Star
                        className="w-3.5 h-3.5"
                        fill={targeted ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </button>
                  </td>

                  <td
                    className={`px-2 ${cellPadY} text-center`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={checkboxDisabled}
                      onChange={() => onToggleCompare(m.id)}
                      aria-label={`Compare ${m.model}`}
                      className="w-4 h-4 accent-white cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed align-middle"
                    />
                  </td>

                  <td className={`px-2 ${cellPadY} font-bold max-w-[180px]`}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectModel(m);
                      }}
                      className="text-left font-bold truncate block max-w-full hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-current"
                      title={m.model}
                    >
                      {m.model}
                    </button>
                  </td>

                  <td
                    className={`px-2 ${cellPadY} max-w-[125px] truncate text-neutral-300 group-hover:text-neutral-200`}
                    title={m.provider}
                  >
                    {m.provider}
                  </td>

                  <td className={`px-2 ${cellPadY} font-mono tabular-nums whitespace-nowrap text-neutral-300 group-hover:text-neutral-200`}>
                    <DashOrValue value={formatDate(m.releaseDate)} />
                  </td>

                  <td className={`px-2 ${cellPadY} font-mono tabular-nums whitespace-nowrap text-right`}>
                    <DashOrValue value={formatContext(m.contextTokens, m.contextRaw)} />
                  </td>

                  <td
                    className={`px-2 ${cellPadY} font-mono tabular-nums max-w-[100px] truncate text-neutral-300 group-hover:text-neutral-200`}
                    title={paramsDisplay}
                  >
                    <DashOrValue value={paramsDisplay} />
                  </td>

                  <td className={`px-2 ${cellPadY} font-mono tabular-nums whitespace-nowrap text-right`}>
                    <DashOrValue value={formatPrice(m.inputPrice)} />
                  </td>

                  <td className={`px-2 ${cellPadY} font-mono tabular-nums whitespace-nowrap text-right`}>
                    <DashOrValue value={formatPrice(m.outputPrice)} />
                  </td>

                  <td className={`px-2 ${cellPadY} font-mono tabular-nums whitespace-nowrap text-right`}>
                    <DashOrValue value={formatScore(m.sweBench)} isBold />
                  </td>

                  <td className={`px-2 ${cellPadY} font-mono tabular-nums whitespace-nowrap text-right`}>
                    <DashOrValue value={formatScore(m.gpqaDiamond)} />
                  </td>

                  <td className={`px-2 ${cellPadY} font-mono tabular-nums whitespace-nowrap text-right`}>
                    <DashOrValue value={formatScore(m.mmluPro)} />
                  </td>

                  <td className={`px-2 ${cellPadY} font-mono tabular-nums whitespace-nowrap text-right`}>
                    <DashOrValue value={formatScore(m.aime2025)} />
                  </td>

                  <td className={`px-2 ${cellPadY} pr-3 font-mono tabular-nums whitespace-nowrap text-right`}>
                    <DashOrValue value={formatScore(m.liveCodeBench)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked cards */}
      <div className="md:hidden space-y-3 ff-perspective">
        {models.map((m) => {
          const isChecked = compareIds.includes(m.id);
          const targeted = isTargeted(m.id);
          const checkboxDisabled = !isChecked && compareFull;
          const paramsDisplay = m.params && m.params.toLowerCase() !== 'n/a' ? m.params : '—';

          return (
            <article key={m.id} className={`ff-card-3d ${compactTable ? 'p-3 space-y-2' : 'p-4 space-y-3'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectModel(m)}
                    className="text-left text-base font-bold text-white hover:underline underline-offset-2 break-words"
                  >
                    {m.model}
                  </button>
                  <div className="text-xs text-neutral-400 mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span>{m.provider}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatDate(m.releaseDate)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleTarget(m)}
                    aria-pressed={targeted}
                    aria-label={
                      targeted
                        ? `Remove ${m.model} from targeted models`
                        : `Add ${m.model} to targeted models`
                    }
                    className={`min-h-11 px-2.5 border inline-flex items-center gap-1.5 text-xs font-medium ${
                      targeted
                        ? 'bg-white text-black border-white'
                        : 'bg-transparent text-white border-white/25'
                    }`}
                  >
                    <Star
                      className="w-3.5 h-3.5"
                      fill={targeted ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                    <span>{targeted ? 'Targeted' : 'Target'}</span>
                  </button>

                  <label className="inline-flex items-center gap-1.5 text-xs font-medium shrink-0 min-h-11 px-2 border border-white/25 text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={checkboxDisabled}
                      onChange={() => onToggleCompare(m.id)}
                      aria-label={`Compare ${m.model}`}
                      className="w-4 h-4 accent-white disabled:opacity-30"
                    />
                    <span>Compare</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-white/10 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-400">Context</span>
                  <span className="font-mono tabular-nums text-white">
                    {formatContext(m.contextTokens, m.contextRaw)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-400">Params</span>
                  <span className="font-mono tabular-nums text-white truncate max-w-[110px]">
                    {paramsDisplay}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-400">Input $/1M</span>
                  <span className="font-mono tabular-nums text-white">
                    {formatPrice(m.inputPrice)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-400">Output $/1M</span>
                  <span className="font-mono tabular-nums text-white">
                    {formatPrice(m.outputPrice)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-xs">
                <div>
                  <div className="text-neutral-400">SWE</div>
                  <div className="font-mono tabular-nums font-semibold text-white">
                    {formatScore(m.sweBench)}
                  </div>
                </div>
                <div>
                  <div className="text-neutral-400">GPQA</div>
                  <div className="font-mono tabular-nums text-white">
                    {formatScore(m.gpqaDiamond)}
                  </div>
                </div>
                <div>
                  <div className="text-neutral-400">MMLU-Pro</div>
                  <div className="font-mono tabular-nums text-white">{formatScore(m.mmluPro)}</div>
                </div>
                <div>
                  <div className="text-neutral-400">AIME</div>
                  <div className="font-mono tabular-nums text-white">
                    {formatScore(m.aime2025)}
                  </div>
                </div>
                <div>
                  <div className="text-neutral-400">LiveCode</div>
                  <div className="font-mono tabular-nums text-white">
                    {formatScore(m.liveCodeBench)}
                  </div>
                </div>
                <div className="flex items-end justify-end">
                  <button
                    type="button"
                    onClick={() => onSelectModel(m)}
                    className="text-xs font-medium underline underline-offset-2 text-white"
                  >
                    Details
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="Table pagination"
          className="flex flex-wrap items-center justify-between gap-3 pt-2"
        >
          <button
            type="button"
            onClick={() => onPageChange(safePage - 1)}
            disabled={safePage <= 1}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium ff-btn-secondary-3d disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <div className="flex flex-wrap items-center gap-1">
            {pageNumbers.map((item, idx) =>
              item === 'ellipsis' ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 py-1 text-xs font-mono text-neutral-500"
                  aria-hidden="true"
                >
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={item === safePage ? 'page' : undefined}
                  className={`min-w-9 h-9 px-2 font-mono tabular-nums text-xs font-medium border transition-colors focus-visible:outline-2 focus-visible:outline-white ${
                    item === safePage
                      ? 'bg-white text-black border-white shadow-[0_2px_0_0_#71717a]'
                      : 'bg-[#09090d] text-white border-white/25 hover:border-white/70'
                  }`}
                >
                  {item}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={() => onPageChange(safePage + 1)}
            disabled={safePage >= totalPages}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium ff-btn-secondary-3d disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </nav>
      )}
    </section>
  );
}
