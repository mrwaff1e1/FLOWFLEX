import { ArrowRight, Star, Trash2, User } from 'lucide-react';
import type { AIModel } from '../types/model';
import {
  formatContext,
  formatDate,
  formatNumber,
  formatPrice,
  formatScore,
  getTopModelsByBenchmark,
} from '../utils/modelStats';

interface TargetedModelsViewProps {
  allModels: AIModel[];
  targetedModels: AIModel[];
  compareIds: number[];
  isSignedIn: boolean;
  onSelectModel: (model: AIModel) => void;
  onToggleTarget: (model: AIModel) => void;
  onClearTargets: () => void;
  onToggleCompare: (modelId: number) => void;
  onQuickCompareTargeted: (modelsToCompare: AIModel[]) => void;
  onGoToSearch: () => void;
  onOpenAccount: () => void;
}

export function TargetedModelsView({
  allModels,
  targetedModels,
  compareIds,
  isSignedIn,
  onSelectModel,
  onToggleTarget,
  onClearTargets,
  onToggleCompare,
  onQuickCompareTargeted,
  onGoToSearch,
  onOpenAccount,
}: TargetedModelsViewProps) {
  const compareFull = compareIds.length >= 3;
  const starterSuggestions = getTopModelsByBenchmark(allModels, 'sweBench', 4);

  return (
    <div className="space-y-10">
      <div className="pb-6 border-b border-white/15 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs text-neutral-400">Shortlist &amp; Side-by-Side Workspace</div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Targeted models ({formatNumber(targetedModels.length)})
          </h1>
          <p className="text-sm text-neutral-300 leading-relaxed">
            Models you star to start with, inspect benchmark ranks closely, and compare side by
            side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {targetedModels.length >= 2 && (
            <button
              type="button"
              onClick={() => onQuickCompareTargeted(targetedModels.slice(0, 3))}
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold ff-btn-primary-3d whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
            >
              Compare top {Math.min(targetedModels.length, 3)} targeted
            </button>
          )}

          <button
            type="button"
            onClick={onGoToSearch}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium ff-btn-secondary-3d whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
          >
            <span>Browse Model search</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          {targetedModels.length > 0 && (
            <button
              type="button"
              onClick={onClearTargets}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-neutral-400 hover:text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Clear all</span>
            </button>
          )}
        </div>
      </div>

      {!isSignedIn && (
        <div className="pb-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs sm:text-sm text-neutral-300">
            Targeted models are saved in this browser. Sign in or create an account to save them to
            your profile across sessions.
          </div>
          <button
            type="button"
            onClick={onOpenAccount}
            className="inline-flex items-center gap-2 py-1.5 text-xs sm:text-sm font-semibold text-white border-b border-white/40 hover:border-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            <User className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign in / Create account</span>
          </button>
        </div>
      )}

      {targetedModels.length === 0 ? (
        <div className="space-y-10">
          <div className="py-10 text-center space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              No targeted models yet
            </h2>
            <p className="text-sm text-neutral-400 max-w-xl mx-auto leading-relaxed">
              Star any model in Model search or on the Home page to track it here, inspect its full
              dataset ranks, and compare up to 3 models together.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onGoToSearch}
                className="px-5 py-2.5 text-sm font-semibold ff-btn-primary-3d focus-visible:outline-2 focus-visible:outline-white"
              >
                Go to Model search
              </button>
            </div>
          </div>

          <div className="space-y-4 pt-6 border-t border-white/15">
            <h3 className="text-sm font-semibold text-neutral-300">
              Starter models to target (Top SWE-bench Verified)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {starterSuggestions.map((m) => (
                <div key={m.id} className="ff-card-3d p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => onSelectModel(m)}
                      className="text-left text-sm font-bold text-white hover:underline underline-offset-2 break-words"
                    >
                      {m.model}
                    </button>
                    <div className="text-xs text-neutral-400">{m.provider}</div>
                    <div className="pt-2 flex items-center justify-between text-xs font-mono tabular-nums text-neutral-300">
                      <span>SWE {formatScore(m.sweBench)}</span>
                      <span>{formatPrice(m.inputPrice)} / 1M</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleTarget(m)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold ff-btn-secondary-3d"
                  >
                    <Star className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Target model</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {targetedModels.map((m) => {
            const isChecked = compareIds.includes(m.id);
            const checkboxDisabled = !isChecked && compareFull;

            return (
              <article key={m.id} className="ff-card-3d p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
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

                    <button
                      type="button"
                      onClick={() => onToggleTarget(m)}
                      aria-label={`Remove ${m.model} from targeted models`}
                      title="Remove from targeted models"
                      className="p-2 bg-white text-black hover:bg-neutral-200 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <Star className="w-4 h-4" fill="currentColor" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-xs">
                    <div>
                      <div className="text-neutral-400">Context</div>
                      <div className="font-mono tabular-nums text-white mt-0.5">
                        {formatContext(m.contextTokens, m.contextRaw)}
                      </div>
                    </div>
                    <div>
                      <div className="text-neutral-400">Input / 1M</div>
                      <div className="font-mono tabular-nums text-white mt-0.5">
                        {formatPrice(m.inputPrice)}
                      </div>
                    </div>
                    <div>
                      <div className="text-neutral-400">Output / 1M</div>
                      <div className="font-mono tabular-nums text-white mt-0.5">
                        {formatPrice(m.outputPrice)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-xs">
                    <div>
                      <div className="text-neutral-400">SWE</div>
                      <div className="font-mono tabular-nums font-bold text-white">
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
                      <div className="font-mono tabular-nums text-white">
                        {formatScore(m.mmluPro)}
                      </div>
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
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => onSelectModel(m)}
                    className="text-xs font-medium text-white underline underline-offset-4 hover:text-neutral-300 focus-visible:outline-2 focus-visible:outline-white"
                  >
                    Inspect model
                  </button>

                  <label className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 border border-white/20 text-white cursor-pointer">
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
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
