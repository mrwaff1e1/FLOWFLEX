import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { AIModel } from '../types/model';
import {
  formatContext,
  formatDate,
  formatPrice,
  formatScore,
  getBestCompareModelIds,
  type CompareMetricKey,
} from '../utils/modelStats';

interface CompareModalProps {
  isOpen: boolean;
  models: AIModel[];
  onClose: () => void;
  onRemoveModel: (modelId: number) => void;
  onClearCompare: () => void;
}

export function CompareModal({
  isOpen,
  models,
  onClose,
  onRemoveModel,
  onClearCompare,
}: CompareModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || models.length === 0) return null;

  const metricRows: Array<{
    label: string;
    metric?: CompareMetricKey;
    render: (model: AIModel) => string;
  }> = [
    { label: 'Provider', render: (m) => m.provider },
    { label: 'Release date', render: (m) => formatDate(m.releaseDate) },
    {
      label: 'Context tokens',
      metric: 'contextTokens',
      render: (m) => formatContext(m.contextTokens, m.contextRaw),
    },
    {
      label: 'Params',
      render: (m) => (m.params && m.params.toLowerCase() !== 'n/a' ? m.params : '—'),
    },
    {
      label: 'Input $ / 1M',
      metric: 'inputPrice',
      render: (m) => formatPrice(m.inputPrice),
    },
    {
      label: 'Output $ / 1M',
      metric: 'outputPrice',
      render: (m) => formatPrice(m.outputPrice),
    },
    {
      label: 'SWE-bench Verified %',
      metric: 'sweBench',
      render: (m) => formatScore(m.sweBench),
    },
    {
      label: 'GPQA Diamond %',
      metric: 'gpqaDiamond',
      render: (m) => formatScore(m.gpqaDiamond),
    },
    {
      label: 'MMLU-Pro %',
      metric: 'mmluPro',
      render: (m) => formatScore(m.mmluPro),
    },
    {
      label: 'AIME 2025 %',
      metric: 'aime2025',
      render: (m) => formatScore(m.aime2025),
    },
    {
      label: 'LiveCodeBench %',
      metric: 'liveCodeBench',
      render: (m) => formatScore(m.liveCodeBench),
    },
    {
      label: 'Notes',
      render: (m) => (m.notes && m.notes.toLowerCase() !== 'n/a' ? m.notes : '—'),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-modal-title"
        className="w-full max-w-5xl max-h-[90vh] overflow-y-auto ff-panel-3d text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-black text-white px-6 py-4 flex items-center justify-between gap-4 border-b border-white/20 z-10">
          <div>
            <h2 id="compare-modal-title" className="text-lg font-bold">
              Side-by-side comparison ({models.length} models)
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Best value per metric row is highlighted in bold white.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="p-2 text-white hover:bg-white hover:text-black transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/25 bg-white/[0.06]">
                <th scope="col" className="p-4 font-semibold text-neutral-300 w-44 align-top">
                  Metric
                </th>
                {models.map((m) => (
                  <th
                    key={m.id}
                    scope="col"
                    className="p-4 font-bold text-white min-w-[180px] align-top border-l border-white/15"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span>{m.model}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveModel(m.id)}
                        aria-label={`Remove ${m.model} from comparison`}
                        className="p-1 text-neutral-400 hover:bg-white hover:text-black transition-colors shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {metricRows.map((row) => {
                const bestIds = row.metric
                  ? getBestCompareModelIds(models, row.metric)
                  : new Set<number>();

                return (
                  <tr key={row.label}>
                    <th
                      scope="row"
                      className="p-4 font-medium text-neutral-400 align-top whitespace-nowrap"
                    >
                      {row.label}
                    </th>
                    {models.map((m) => {
                      const val = row.render(m);
                      const isBest = bestIds.has(m.id);
                      const isDash = val === '—';
                      const isNotes = row.label === 'Notes';

                      return (
                        <td
                          key={m.id}
                          className={`p-4 border-l border-white/10 align-top ${
                            isNotes
                              ? 'text-xs leading-relaxed text-neutral-300'
                              : 'font-mono tabular-nums'
                          } ${isDash ? 'text-neutral-500' : 'text-white'} ${
                            isBest
                              ? 'font-bold bg-white/[0.12] underline decoration-white underline-offset-4'
                              : ''
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="sticky bottom-0 px-6 py-4 border-t border-white/20 bg-black flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClearCompare();
              onClose();
            }}
            className="px-4 py-2 text-xs font-medium ff-btn-secondary-3d focus-visible:outline-2 focus-visible:outline-white"
          >
            Clear compare
          </button>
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
