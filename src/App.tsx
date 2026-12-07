import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import modelsData from './data/models.json';
import { CompareBar } from './components/CompareBar';
import { CompareModal } from './components/CompareModal';
import { Header, type AppView } from './components/Header';
import { HomePage } from './components/HomePage';
import { ModelDetailModal } from './components/ModelDetailModal';
import { ModelsTable } from './components/ModelsTable';
import { SearchAndFilters } from './components/SearchAndFilters';
import { SettingsPage } from './components/SettingsPage';
import { TargetedModelsView } from './components/TargetedModelsView';
import { VoidBackground } from './components/VoidBackground';
import { useAuthTargets } from './contexts/AuthTargetsContext';
import type {
  AIModel,
  BenchmarkKey,
  ContextFilter,
  FilterState,
  PriceFilter,
  SortDirection,
  SortKey,
} from './types/model';
import {
  computeDatasetStats,
  DEFAULT_FILTERS,
  filterModels,
  getAvailableYears,
  getProviderCounts,
  sortModels,
} from './utils/modelStats';
import {
  type AppSettings,
  type BooleanSettingKey,
  DEFAULT_APP_SETTINGS,
  loadAppSettings,
  saveAppSettings,
} from './utils/settings';

const ALL_MODELS = modelsData as AIModel[];
const PAGE_SIZE = 50;
const EXIT_DURATION_MS = 280;
const ENTER_DURATION_MS = 340;

const ASC_DEFAULT_SORT_KEYS = new Set<SortKey>([
  'model',
  'provider',
  'inputPrice',
  'outputPrice',
]);

type MainAppView = Exclude<AppView, 'settings'>;
type TransitionPhase =
  | 'idle'
  | 'exit-left'
  | 'enter-right'
  | 'exit-right'
  | 'enter-left';

const VIEW_LABELS: Record<MainAppView, string> = {
  home: 'Home page',
  search: 'Model search',
  targets: 'Targeted models',
};

const PHASE_CLASS_MAP: Record<TransitionPhase, string> = {
  idle: '',
  'exit-left': 'ff-slide-exit-left pointer-events-none',
  'enter-right': 'ff-slide-enter-right',
  'exit-right': 'ff-slide-exit-right pointer-events-none',
  'enter-left': 'ff-slide-enter-left',
};

function hasAnyTrackedBenchmark(model: AIModel): boolean {
  return (
    model.sweBench !== null ||
    model.gpqaDiamond !== null ||
    model.mmluPro !== null ||
    model.aime2025 !== null ||
    model.liveCodeBench !== null
  );
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [renderedView, setRenderedView] = useState<AppView>('home');
  const [previousView, setPreviousView] = useState<MainAppView>('home');
  const [transitionPhase, setTransitionPhase] = useState<TransitionPhase>('idle');

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [sortKey, setSortKey] = useState<SortKey>('sweBench');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [page, setPage] = useState<number>(1);
  const [selectedModel, setSelectedModel] = useState<AIModel | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [settings, setSettings] = useState<AppSettings>(loadAppSettings);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const enterTimerRef = useRef<number | null>(null);

  const clearTransitionTimers = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (enterTimerRef.current !== null) {
      window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return clearTransitionTimers;
  }, [clearTransitionTimers]);

  useEffect(() => {
    document.documentElement.dataset.animations = settings.animationsEnabled ? 'on' : 'off';
    saveAppSettings(settings);
  }, [settings]);

  const handleToggleSetting = useCallback((key: BooleanSettingKey) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
    if (key === 'requireAnyBenchmark') {
      setPage(1);
    }
  }, []);

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_APP_SETTINGS);
    setPage(1);
  }, []);

  const {
    targetIds,
    isTargeted,
    toggleTarget,
    clearTargets,
  } = useAuthTargets();

  const stats = useMemo(() => computeDatasetStats(ALL_MODELS), []);
  const providerCounts = useMemo(() => getProviderCounts(ALL_MODELS), []);
  const availableYears = useMemo(() => getAvailableYears(ALL_MODELS), []);

  const modelById = useMemo(
    () => new Map<number, AIModel>(ALL_MODELS.map((m) => [m.id, m])),
    []
  );

  const targetedModels = useMemo(
    () => targetIds.map((id) => modelById.get(id)).filter((m): m is AIModel => Boolean(m)),
    [targetIds, modelById]
  );

  const filteredModels = useMemo(() => {
    const base = filterModels(ALL_MODELS, filters);
    if (!settings.requireAnyBenchmark) return base;
    return base.filter(hasAnyTrackedBenchmark);
  }, [filters, settings.requireAnyBenchmark]);

  const sortedModels = useMemo(
    () => sortModels(filteredModels, sortKey, sortDirection),
    [filteredModels, sortKey, sortDirection]
  );

  const pagedModels = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return sortedModels.slice(start, start + PAGE_SIZE);
  }, [sortedModels, page]);

  const compareModels = useMemo(
    () => compareIds.map((id) => modelById.get(id)).filter((m): m is AIModel => Boolean(m)),
    [compareIds, modelById]
  );

  const updateFilter = useCallback(<K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const handleToggleBenchmark = useCallback((key: BenchmarkKey) => {
    setFilters((prev) => ({
      ...prev,
      benchmarks: {
        ...prev.benchmarks,
        [key]: !prev.benchmarks[key],
      },
    }));
    setPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }, []);

  const handleSort = useCallback(
    (key: SortKey) => {
      if (sortKey === key) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortKey(key);
        setSortDirection(ASC_DEFAULT_SORT_KEYS.has(key) ? 'asc' : 'desc');
      }
      setPage(1);
    },
    [sortKey]
  );

  const handleToggleCompare = useCallback((modelId: number) => {
    setCompareIds((prev) => {
      if (prev.includes(modelId)) {
        return prev.filter((id) => id !== modelId);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, modelId];
    });
  }, []);

  const handleClearCompare = useCallback(() => {
    setCompareIds([]);
    setIsCompareOpen(false);
  }, []);

  const handleQuickCompareTargeted = useCallback((modelsToCompare: AIModel[]) => {
    const ids = modelsToCompare.slice(0, 3).map((m) => m.id);
    if (ids.length >= 2) {
      setCompareIds(ids);
      setIsCompareOpen(true);
    }
  }, []);

  const runSequentialSlide = useCallback(
    (targetView: AppView, direction: 'to-settings' | 'from-settings') => {
      clearTransitionTimers();

      if (!settings.animationsEnabled) {
        setRenderedView(targetView);
        setTransitionPhase('idle');
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      setTransitionPhase(direction === 'to-settings' ? 'exit-left' : 'exit-right');

      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        setRenderedView(targetView);
        window.scrollTo({ top: 0, behavior: 'auto' });
        setTransitionPhase(direction === 'to-settings' ? 'enter-right' : 'enter-left');

        enterTimerRef.current = window.setTimeout(() => {
          enterTimerRef.current = null;
          setTransitionPhase('idle');
        }, ENTER_DURATION_MS);
      }, EXIT_DURATION_MS);
    },
    [clearTransitionTimers, settings.animationsEnabled]
  );

  const handleNavigate = useCallback(
    (view: AppView) => {
      if (view === activeView) return;

      if (view === 'settings') {
        if (activeView !== 'settings') {
          setPreviousView(activeView);
        }
        setActiveView('settings');
        runSequentialSlide('settings', 'to-settings');
        return;
      }

      if (activeView === 'settings') {
        setActiveView(view);
        runSequentialSlide(view, 'from-settings');
        return;
      }

      clearTransitionTimers();
      setActiveView(view);
      setRenderedView(view);
      setTransitionPhase('idle');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activeView, clearTransitionTimers, runSequentialSlide]
  );

  const handleOpenSettings = useCallback(() => {
    handleNavigate('settings');
  }, [handleNavigate]);

  const handleBackFromSettings = useCallback(() => {
    handleNavigate(previousView);
  }, [handleNavigate, previousView]);

  const handleExploreProvider = useCallback(
    (provider: string) => {
      setFilters({ ...DEFAULT_FILTERS, provider });
      setPage(1);
      handleNavigate('search');
    },
    [handleNavigate]
  );

  // Global keyboard shortcuts: `/` switches to Model search & focuses input, `Esc` clears search when no modal is open
  useEffect(() => {
    if (!settings.keyboardShortcuts) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedModel || isCompareOpen) return;

      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      const isEditingField =
        tagName === 'input' || tagName === 'textarea' || tagName === 'select';

      if (e.key === '/' && !isEditingField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (activeView !== 'search') {
          handleNavigate('search');
          window.requestAnimationFrame(() => searchInputRef.current?.focus());
        } else {
          searchInputRef.current?.focus();
        }
      } else if (e.key === 'Escape' && filters.search) {
        e.preventDefault();
        setFilters((prev) => ({ ...prev, search: '' }));
        setPage(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    settings.keyboardShortcuts,
    activeView,
    selectedModel,
    isCompareOpen,
    filters.search,
    handleNavigate,
  ]);

  const showCompareBar = renderedView !== 'settings' && compareModels.length > 0;

  return (
    <MotionConfig reducedMotion={settings.animationsEnabled ? 'never' : 'always'}>
      <div id="top" className="relative min-h-screen bg-black text-white">
        <VoidBackground
          animationsEnabled={settings.animationsEnabled}
          showSpatialRings={settings.showSpatialRings}
        />

        <div className={`relative z-10 min-h-screen flex flex-col ${showCompareBar ? 'pb-20' : 'pb-12'}`}>
          <Header
            activeView={activeView}
            targetCount={targetedModels.length}
            onNavigate={handleNavigate}
            onOpenSettings={handleOpenSettings}
          />

          <div className="flex-1 w-full overflow-x-hidden">
            <main
              key={`${renderedView}-${transitionPhase === 'enter-right' || transitionPhase === 'enter-left' ? transitionPhase : 'view'}`}
              className={`max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 ${PHASE_CLASS_MAP[transitionPhase]}`}
            >
              {renderedView === 'home' && (
                <HomePage
                  allModels={ALL_MODELS}
                  stats={stats}
                  targetCount={targetedModels.length}
                  animationsEnabled={settings.animationsEnabled}
                  isTargeted={isTargeted}
                  onNavigate={handleNavigate}
                  onSelectModel={setSelectedModel}
                  onToggleTarget={toggleTarget}
                  onExploreProvider={handleExploreProvider}
                />
              )}

              {renderedView === 'search' && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                      Model search
                    </h1>
                    <p className="text-sm text-neutral-400 max-w-2xl">
                      Search {stats.totalModels.toLocaleString('en-US')} models across{' '}
                      {stats.totalProviders.toLocaleString('en-US')} providers, target favorites
                      with the star icon, or select up to 3 to compare.
                      {settings.requireAnyBenchmark
                        ? ' Showing benchmarked models only.'
                        : ''}
                    </p>
                  </div>

                  <SearchAndFilters
                    totalModels={stats.totalModels}
                    filteredCount={sortedModels.length}
                    filters={filters}
                    providerCounts={providerCounts}
                    availableYears={availableYears}
                    searchInputRef={searchInputRef}
                    keyboardShortcuts={settings.keyboardShortcuts}
                    onSearchChange={(val) => updateFilter('search', val)}
                    onProviderChange={(val) => updateFilter('provider', val)}
                    onYearChange={(val) => updateFilter('year', val)}
                    onPriceChange={(val: PriceFilter) => updateFilter('price', val)}
                    onContextChange={(val: ContextFilter) => updateFilter('context', val)}
                    onToggleBenchmark={handleToggleBenchmark}
                    onResetFilters={handleResetFilters}
                  />

                  <ModelsTable
                    models={pagedModels}
                    totalCount={sortedModels.length}
                    page={page}
                    pageSize={PAGE_SIZE}
                    sortKey={sortKey}
                    sortDirection={sortDirection}
                    compareIds={compareIds}
                    compactTable={settings.compactTable}
                    isTargeted={isTargeted}
                    onSort={handleSort}
                    onPageChange={setPage}
                    onSelectModel={setSelectedModel}
                    onToggleCompare={handleToggleCompare}
                    onToggleTarget={toggleTarget}
                    onResetFilters={handleResetFilters}
                  />
                </div>
              )}

              {renderedView === 'targets' && (
                <TargetedModelsView
                  allModels={ALL_MODELS}
                  targetedModels={targetedModels}
                  compareIds={compareIds}
                  onSelectModel={setSelectedModel}
                  onToggleTarget={toggleTarget}
                  onClearTargets={clearTargets}
                  onToggleCompare={handleToggleCompare}
                  onQuickCompareTargeted={handleQuickCompareTargeted}
                  onGoToSearch={() => handleNavigate('search')}
                />
              )}

              {renderedView === 'settings' && (
                <SettingsPage
                  settings={settings}
                  targetCount={targetedModels.length}
                  previousLabel={VIEW_LABELS[previousView]}
                  onToggleSetting={handleToggleSetting}
                  onResetSettings={handleResetSettings}
                  onClearTargets={clearTargets}
                  onBack={handleBackFromSettings}
                  onOpenTargets={() => handleNavigate('targets')}
                />
              )}
            </main>
          </div>

          <footer className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 mt-8 border-t border-white/15 text-xs text-neutral-400 flex flex-wrap items-center justify-between gap-4">
            <span>Flow Flex · {stats.totalModels.toLocaleString('en-US')} models indexed</span>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={handleOpenSettings}
                className="text-neutral-300 hover:text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-white"
              >
                Settings
              </button>
              <a href="#top" className="text-white hover:underline underline-offset-4">
                Back to top
              </a>
            </div>
          </footer>
        </div>

        <ModelDetailModal
          model={selectedModel}
          allModels={ALL_MODELS}
          isCompared={selectedModel ? compareIds.includes(selectedModel.id) : false}
          compareFull={compareIds.length >= 3}
          isTargeted={selectedModel ? isTargeted(selectedModel.id) : false}
          onClose={() => setSelectedModel(null)}
          onToggleCompare={handleToggleCompare}
          onToggleTarget={toggleTarget}
        />

        {renderedView !== 'settings' && (
          <CompareBar
            selectedModels={compareModels}
            onRemoveModel={handleToggleCompare}
            onOpenCompare={() => setIsCompareOpen(true)}
            onClearCompare={handleClearCompare}
          />
        )}

        <CompareModal
          isOpen={isCompareOpen}
          models={compareModels}
          onClose={() => setIsCompareOpen(false)}
          onRemoveModel={handleToggleCompare}
          onClearCompare={handleClearCompare}
        />
      </div>
    </MotionConfig>
  );
}
