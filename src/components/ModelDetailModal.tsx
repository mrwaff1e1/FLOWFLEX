import { useEffect } from 'react';
import { Star, X } from 'lucide-react';
import type { AIModel } from '../types/model';
import {
  computeModelBenchmarkRanks,
  formatContext,
  formatDate,
  formatNumber,
  formatPrice,
  formatScore,
} from '../utils/modelStats';

interface ModelDetailModalProps {
  model: AIModel | null;
  allModels: AIModel[];
  isCompared: boolean;
  compareFull: boolean;
  isTargeted: boolean;
  onClose: () => void;
  onToggleCompare: (modelId: number) => void;
  onToggleTarget: (model: AIModel) => void;
}

export function ModelDetailModal({
  model,
  allModels,
  isCompared,
  compareFull,
  isTargeted,
  onClose,
  onToggleCompare,
  onToggleTarget,
}: ModelDetailModalProps) {
  useEffect(() => {
    if (!model) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [model, onClose]);

  if (!model) return null;

  const ranks = computeModelBenchmarkRanks(allModels, model);
  const contextText =
    model.contextTokens !== null
      ? `${formatContext(model.contextTokens, model.contextRaw)} (${formatNumber(model.contextTokens)} tokens)`
      : formatContext(model.contextTokens, model.contextRaw);

  const paramsText = model.params && model.params.toLowerCase() !== 'n/a' ? model.params : '—';
  const notesText = model.notes && model.notes.toLowerCase() !== 'n/a' ? model.notes : '—';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto ff-panel-3d text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-black text-white px-6 py-4 flex items-start justify-between gap-4 border-b border-white/20 z-10">
          <div className="min-w-0">
            <h2 id="detail-modal-title" className="text-lg sm:text-xl font-bold break-words">
              {model.model}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
              {model.provider} · Released {formatDate(model.releaseDate)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close model details"
            className="p-2 text-white hover:bg-white hover:text-black transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/15">
            <div className="text-xs font-mono text-neutral-400">
              Dataset entry #{model.id}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleTarget(model)}
                aria-pressed={isTargeted}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                  isTargeted ? 'ff-btn-primary-3d' : 'ff-btn-secondary-3d'
                }`}
              >
                <Star
                  className="w-3.5 h-3.5"
                  fill={isTargeted ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span>{isTargeted ? 'Targeted' : 'Target model'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleCompare(model.id)}
                disabled={!isCompared && compareFull}
                className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40 disabled:pointer-events-none ${
                  isCompared ? 'ff-btn-primary-3d' : 'ff-btn-secondary-3d'
                }`}
              >
                {isCompared
                  ? 'Remove from compare'
                  : compareFull
                    ? 'Compare limit reached (3/3)'
                    : 'Add to compare'}
              </button>
            </div>
          </div>

          <section aria-label="Specifications and pricing">
            <h3 className="text-xs font-semibold text-neutral-400 mb-3">
              Specifications &amp; pricing
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 border border-white/25 divide-y sm:divide-y-0 sm:divide-x divide-white/15 text-sm bg-[#0b0b10]">
              <div className="p-3 sm:border-b border-white/15">
                <dt className="text-xs text-neutral-400">Provider</dt>
                <dd className="font-medium mt-0.5 text-white">{model.provider}</dd>
              </div>
              <div className="p-3 sm:border-b border-white/15">
                <dt className="text-xs text-neutral-400">Release date</dt>
                <dd className="font-mono tabular-nums mt-0.5 text-white">
                  {formatDate(model.releaseDate)}
                </dd>
              </div>
              <div className="p-3 sm:border-b border-white/15">
                <dt className="text-xs text-neutral-400">Context tokens</dt>
                <dd className="font-mono tabular-nums mt-0.5 text-white">{contextText}</dd>
              </div>
              <div className="p-3 sm:border-b border-white/15">
                <dt className="text-xs text-neutral-400">Params</dt>
                <dd className="font-mono tabular-nums mt-0.5 text-white">{paramsText}</dd>
              </div>
              <div className="p-3">
                <dt className="text-xs text-neutral-400">Input $ / 1M</dt>
                <dd className="font-mono tabular-nums font-semibold mt-0.5 text-white">
                  {formatPrice(model.inputPrice)}
                </dd>
              </div>
              <div className="p-3">
                <dt className="text-xs text-neutral-400">Output $ / 1M</dt>
                <dd className="font-mono tabular-nums font-semibold mt-0.5 text-white">
                  {formatPrice(model.outputPrice)}
                </dd>
              </div>
            </dl>
          </section>

          <section aria-label="Benchmark scores and rankings">
            <h3 className="text-xs font-semibold text-neutral-400 mb-3">
              Benchmarks &amp; dataset ranks
            </h3>
            <div className="border border-white/25 divide-y divide-white/15 bg-[#0b0b10]">
              {ranks.map((item) => (
                <div
                  key={item.key}
                  className="px-4 py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <div className="font-medium text-white">{item.label}</div>
                    <div className="text-xs text-neutral-400 font-mono tabular-nums">
                      {item.rank !== null
                        ? `#${item.rank} of ${formatNumber(item.totalWithScore)} models with a score`
                        : `Not scored (${formatNumber(item.totalWithScore)} models scored)`}
                    </div>
                  </div>
                  <div
                    className={`font-mono tabular-nums text-base font-bold ${
                      item.score === null ? 'text-neutral-500' : 'text-white'
                    }`}
                  >
                    {formatScore(item.score)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section aria-label="Dataset notes">
            <h3 className="text-xs font-semibold text-neutral-400 mb-2">Notes</h3>
            <p className="text-sm leading-relaxed text-neutral-200 bg-[#0b0b10] border border-white/20 p-4">
              {notesText}
            </p>
          </section>
        </div>

        <div className="sticky bottom-0 px-6 py-4 border-t border-white/20 bg-black flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium ff-btn-primary-3d focus-visible:outline-2 focus-visible:outline-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
