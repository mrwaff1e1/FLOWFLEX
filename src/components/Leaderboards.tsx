import { useState } from 'react';
import { ArrowUpRight, Star } from 'lucide-react';
import type { AIModel, BenchmarkKey } from '../types/model';
import {
  BENCHMARK_META,
  formatPrice,
  formatScore,
  getCheapestCapableModels,
  getTopModelsByBenchmark,
} from '../utils/modelStats';

interface LeaderboardsProps {
  models: AIModel[];
  isTargeted: (modelId: number) => boolean;
  onSelectModel: (model: AIModel) => void;
  onToggleTarget: (model: AIModel) => void;
}

type LeaderboardTabKey = BenchmarkKey | 'cheapestCapable';

export function Leaderboards({
  models,
  isTargeted,
  onSelectModel,
  onToggleTarget,
}: LeaderboardsProps) {
  const [activeTab, setActiveTab] = useState<LeaderboardTabKey>('sweBench');

  const tabs: Array<{ key: LeaderboardTabKey; label: string; subtitle: string; metricLabel: string }> = [
    ...BENCHMARK_META.map((b) => ({
      key: b.key as LeaderboardTabKey,
      label: b.label,
      subtitle: `Highest verified ${b.label} scores`,
      metricLabel: 'Score',
    })),
    {
      key: 'cheapestCapable',
      label: 'Cheapest Capable',
      subtitle: 'Lowest input $/1M with SWE-bench Verified > 50%',
      metricLabel: 'Input $/1M',
    },
  ];

  const currentTab = tabs.find((t) => t.key === activeTab) ?? tabs[0];

  const rows =
    activeTab === 'cheapestCapable'
      ? getCheapestCapableModels(models, 50, 10).map((model) => ({
          model,
          primaryValue: formatPrice(model.inputPrice),
          secondaryValue: `SWE ${formatScore(model.sweBench)}`,
        }))
      : getTopModelsByBenchmark(models, activeTab, 10).map((model) => ({
          model,
          primaryValue: formatScore(model[activeTab]),
          secondaryValue: model.inputPrice !== null ? `${formatPrice(model.inputPrice)} / 1M` : undefined,
        }));

  return (
    <section
      id="top-models"
      aria-labelledby="leaderboards-heading"
      className="pt-16 border-t border-white/15 space-y-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="text-xs text-neutral-400">Live Dataset Leaderboards</div>
          <h2 id="leaderboards-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Top 10 Verified Models
          </h2>
          <p className="text-sm text-neutral-400">
            Select any category to inspect top performers using non-null verified scores only.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Leaderboard benchmark categories"
          className="flex flex-wrap items-center gap-1 border-b border-white/15 pb-1"
        >
          {tabs.map((tab) => {
            const selected = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[5px] focus-visible:outline-2 focus-visible:outline-white ${
                  selected
                    ? 'text-white border-white'
                    : 'text-neutral-400 border-transparent hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-neutral-400 pb-3 border-b border-white/20">
          <span>{currentTab.subtitle}</span>
          <span className="font-mono">{currentTab.metricLabel}</span>
        </div>

        <ol className="divide-y divide-white/10">
          {rows.map(({ model, primaryValue, secondaryValue }, index) => {
            const targeted = isTargeted(model.id);

            return (
              <li
                key={model.id}
                className="flex items-center justify-between gap-3 py-3 hover:bg-white/[0.05] px-2 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectModel(model)}
                  className="flex-1 flex items-center justify-between gap-4 text-left min-w-0 group focus-visible:outline-2 focus-visible:outline-white"
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span className="font-mono tabular-nums text-xs text-neutral-500 w-6 shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-semibold text-white group-hover:underline underline-offset-4 truncate inline-flex items-center gap-1.5">
                        <span className="truncate">{model.model}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-neutral-500 group-hover:text-white shrink-0" aria-hidden="true" />
                      </div>
                      <div className="text-xs text-neutral-400 truncate">
                        {model.provider}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums text-sm sm:text-base font-bold text-white">
                      {primaryValue}
                    </div>
                    {secondaryValue && (
                      <div className="font-mono tabular-nums text-xs text-neutral-400">
                        {secondaryValue}
                      </div>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleTarget(model)}
                  aria-pressed={targeted}
                  aria-label={
                    targeted
                      ? `Remove ${model.model} from targeted models`
                      : `Add ${model.model} to targeted models`
                  }
                  title={targeted ? 'Targeted model' : 'Target this model'}
                  className={`p-2.5 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                    targeted
                      ? 'bg-white text-black'
                      : 'text-neutral-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Star
                    className="w-4 h-4"
                    fill={targeted ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
