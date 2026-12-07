import { ArrowLeft, RotateCcw, Settings, Star, Trash2 } from 'lucide-react';
import { formatNumber } from '../utils/modelStats';
import type { AppSettings, BooleanSettingKey } from '../utils/settings';

interface SettingsPageProps {
  settings: AppSettings;
  targetCount: number;
  previousLabel: string;
  onToggleSetting: (key: BooleanSettingKey) => void;
  onResetSettings: () => void;
  onClearTargets: () => void;
  onBack: () => void;
  onOpenTargets: () => void;
}

interface SettingOption {
  key: BooleanSettingKey;
  title: string;
  description: string;
  category: string;
}

const SETTING_OPTIONS: SettingOption[] = [
  {
    key: 'animationsEnabled',
    category: 'Motion & Rendering',
    title: '3D & scroll animations',
    description:
      'Animate the 3D particle void, scroll-depth camera parallax, and page transitions.',
  },
  {
    key: 'showSpatialRings',
    category: 'Visual Scene',
    title: '3D spatial wireframe rings',
    description:
      'Display the dual geometric wireframe rings floating behind the model index.',
  },
  {
    key: 'compactTable',
    category: 'Table Layout',
    title: 'Compact table rows',
    description:
      'Use tighter vertical row padding in Model search so more models fit on screen at once.',
  },
  {
    key: 'requireAnyBenchmark',
    category: 'Search Scope',
    title: 'Hide unbenchmarked models',
    description:
      'Exclude models with no scores across SWE-bench, GPQA, MMLU-Pro, AIME, and LiveCodeBench.',
  },
  {
    key: 'keyboardShortcuts',
    category: 'Navigation',
    title: 'Keyboard shortcuts',
    description:
      'Allow pressing / anywhere to jump to Model search and Esc to clear active search text.',
  },
];

export function SettingsPage({
  settings,
  targetCount,
  previousLabel,
  onToggleSetting,
  onResetSettings,
  onClearTargets,
  onBack,
  onOpenTargets,
}: SettingsPageProps) {
  const activeCount = SETTING_OPTIONS.filter((opt) => settings[opt.key]).length;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="pb-6 border-b border-white/15 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-neutral-400 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to {previousLabel}</span>
          </button>

          <div className="flex items-center gap-3 pt-1">
            <Settings className="w-6 h-6 text-white shrink-0" aria-hidden="true" />
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
              Settings
            </h1>
          </div>
          <p className="text-sm text-neutral-400 max-w-xl">
            Customize 3D void rendering, search table density, filtering defaults, and keyboard
            navigation. Changes save automatically in this browser.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono tabular-nums text-xs text-neutral-400">
            {activeCount}/5 enabled
          </span>
          <button
            type="button"
            onClick={onResetSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium ff-btn-secondary-3d whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset defaults</span>
          </button>
        </div>
      </div>

      <section aria-label="Website preferences" className="ff-panel-3d divide-y divide-white/15">
        {SETTING_OPTIONS.map((option) => {
          const isOn = settings[option.key];

          return (
            <div
              key={option.key}
              className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-white/[0.02] transition-colors"
            >
              <div className="space-y-1.5 max-w-xl">
                <div className="text-xs text-neutral-400">{option.category}</div>
                <div className="text-base font-semibold text-white">{option.title}</div>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  {option.description}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={`Toggle ${option.title}`}
                  onClick={() => onToggleSetting(option.key)}
                  className={`min-w-[84px] px-4 py-2.5 text-xs font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                    isOn
                      ? 'bg-white text-black border-white hover:bg-neutral-200'
                      : 'bg-black text-neutral-300 border-white/30 hover:border-white hover:text-white'
                  }`}
                >
                  {isOn ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          );
        })}
      </section>

      <section
        aria-label="Local targeted models storage"
        className="ff-panel-3d p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="flex items-start sm:items-center gap-3">
          <Star className="w-4 h-4 text-white mt-0.5 sm:mt-0 shrink-0" fill="currentColor" aria-hidden="true" />
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-white">
              Saved targeted models:{' '}
              <span className="font-mono tabular-nums">{formatNumber(targetCount)}</span>
            </div>
            <p className="text-xs text-neutral-400">
              Your starred shortlist is stored locally in this browser.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenTargets}
            className="px-4 py-2.5 text-xs font-semibold ff-btn-primary-3d whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            Open Targeted models
          </button>

          {targetCount > 0 && (
            <button
              type="button"
              onClick={onClearTargets}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium ff-btn-secondary-3d whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear all</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
