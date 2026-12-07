import { X } from 'lucide-react';
import type { AIModel } from '../types/model';

interface CompareBarProps {
  selectedModels: AIModel[];
  onRemoveModel: (modelId: number) => void;
  onOpenCompare: () => void;
  onClearCompare: () => void;
}

export function CompareBar({
  selectedModels,
  onRemoveModel,
  onOpenCompare,
  onClearCompare,
}: CompareBarProps) {
  if (selectedModels.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Compare selection bar"
      className="fixed bottom-0 inset-x-0 z-40 bg-[#07070a] text-white border-t border-white/30 shadow-[0_-12px_40px_rgba(0,0,0,0.95)]"
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-mono tabular-nums text-neutral-300 whitespace-nowrap shrink-0">
            Compare ({selectedModels.length}/3):
          </span>
          {selectedModels.map((model) => (
            <span
              key={model.id}
              className="inline-flex items-center gap-1.5 border border-white/30 px-2 py-1 text-xs bg-[#111117] max-w-[180px]"
            >
              <span className="truncate font-medium text-white">{model.model}</span>
              <button
                type="button"
                onClick={() => onRemoveModel(model.id)}
                aria-label={`Remove ${model.model} from compare`}
                className="text-neutral-300 hover:text-white focus-visible:outline-1 focus-visible:outline-white shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClearCompare}
            className="px-3 py-1.5 text-xs font-medium ff-btn-secondary-3d whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            Clear compare
          </button>
          <button
            type="button"
            onClick={onOpenCompare}
            disabled={selectedModels.length < 2}
            className="px-4 py-1.5 text-xs font-medium ff-btn-primary-3d disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            Compare ({selectedModels.length})
          </button>
        </div>
      </div>
    </div>
  );
}
