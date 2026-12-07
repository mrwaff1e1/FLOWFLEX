import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import modelsData from './data/models.json';
import { AccountModal } from './components/AccountModal';
import { CompareBar } from './components/CompareBar';
import { CompareModal } from './components/CompareModal';
import { Header, type AppView } from './components/Header';
import { HomePage } from './components/HomePage';
import { ModelDetailModal } from './components/ModelDetailModal';
import { ModelsTable } from './components/ModelsTable';
import { SearchAndFilters } from './components/SearchAndFilters';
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

const ALL_MODELS = modelsData as AIModel[];
const PAGE_SIZE = 50;
const ANIMATIONS_STORAGE_KEY = 'flowflex_animations_enabled';

function loadInitialAnimationsPref(): boolean {
  try {
    const raw = window.localStorage.getItem(ANIMATIONS_STORAGE_KEY);
    if (raw === 'false') return false;
    if (raw === 'true') return true;
  } catch {
    // Ignore storage access errors
  }
  return true;
}

const ASC_DEFAULT_SORT_KEYS = new Set<SortKey>([
  'model',
  'provider',
  'inputPrice',
  'outputPrice',
]);

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [sortKey, setSortKey] = useState<SortKey>('sweBench');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [page, setPage] = useState<number>(1);
  const [selectedModel, setSelectedModel] = useState<AIModel | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [isAccountOpen, setIsAccountOpen] = useState<boolean>(false);
  const [animationsEnabled, setAnimationsEnabled] = useState<boolean>(loadInitialAnimationsPref);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.dataset.animations = animationsEnabled ? 'on' : 'off';
    try {
      window.localStorage.setItem(ANIMATIONS_STORAGE_KEY, String(animationsEnabled));
    } catch {
      // Ignore storage access errors
    }
  }, [animationsEnabled]);

  const handleToggleAnimations = useCallback(() => {
    setAnimationsEnabled((prev) => !prev);
  }, []);

  const {
    user,
    authReady,
    isSigningIn,
    authError,
    targetIds,
    isTargeted,
    toggleTarget,
    clearTargets,
    signInWithGoogle,
    signOutUser,
    clearAuthError,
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

  const filteredModels = useMemo(
    () => filterModels(ALL_MODELS, filters),
    [filters]
  );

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

  const handleNavigate = useCallback((view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleExploreProvider = useCallback((provider: string) => {
    setFilters({ ...DEFAULT_FILTERS, provider });
    setPage(1);
    setActiveView('search');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenAccount = useCallback(() => {
    clearAuthError();
    setIsAccountOpen(true);
  }, [clearAuthError]);

  // Global keyboard shortcuts: `/` switches to Model search & focuses input, `Esc` clears search when no modal is open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedModel || isCompareOpen || isAccountOpen) return;

      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      const isEditingField =
        tagName === 'input' || tagName === 'textarea' || tagName === 'select';

      if (e.key === '/' && !isEditingField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (activeView !== 'search') {
          setActiveView('search');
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
  }, [activeView, selectedModel, isCompareOpen, isAccountOpen, filters.search]);

  return (
    <MotionConfig reducedMotion={animationsEnabled ? 'user' : 'always'}>
      <div id="top" className="relative min-h-screen bg-black text-white">
        <VoidBackground animationsEnabled={animationsEnabled} />

        <div className={`relative z-10 min-h-screen flex flex-col ${compareModels.length > 0 ? 'pb-20' : 'pb-12'}`}>
          <Header
            activeView={activeView}
            targetCount={targetedModels.length}
            userDisplayName={user?.displayName || user?.email?.split('@')[0] || null}
            isSignedIn={Boolean(user)}
            onNavigate={handleNavigate}
            onOpenAccount={handleOpenAccount}
          />

          <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            {activeView === 'home' && (
              <HomePage
                allModels={ALL_MODELS}
                stats={stats}
                targetCount={targetedModels.length}
                animationsEnabled={animationsEnabled}
                isTargeted={isTargeted}
                onNavigate={handleNavigate}
                onSelectModel={setSelectedModel}
                onToggleTarget={toggleTarget}
                onExploreProvider={handleExploreProvider}
              />
            )}

          {activeView === 'search' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Model search
                </h1>
                <p className="text-sm text-neutral-400 max-w-2xl">
                  Search {stats.totalModels.toLocaleString('en-US')} models across{' '}
                  {stats.totalProviders.toLocaleString('en-US')} providers, target favorites with
                  the star icon, or select up to 3 to compare.
                </p>
              </div>

              <SearchAndFilters
                totalModels={stats.totalModels}
                filteredCount={sortedModels.length}
                filters={filters}
                providerCounts={providerCounts}
                availableYears={availableYears}
                searchInputRef={searchInputRef}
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

          {activeView === 'targets' && (
            <TargetedModelsView
              allModels={ALL_MODELS}
              targetedModels={targetedModels}
              compareIds={compareIds}
              isSignedIn={Boolean(user)}
              onSelectModel={setSelectedModel}
              onToggleTarget={toggleTarget}
              onClearTargets={clearTargets}
              onToggleCompare={handleToggleCompare}
              onQuickCompareTargeted={handleQuickCompareTargeted}
              onGoToSearch={() => handleNavigate('search')}
              onOpenAccount={handleOpenAccount}
            />
          )}
        </main>

        <footer className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 mt-8 border-t border-white/15 text-xs text-neutral-400 flex flex-wrap items-center justify-between gap-4">
          <span>Flow Flex · {stats.totalModels.toLocaleString('en-US')} models indexed</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={handleToggleAnimations}
              aria-pressed={!animationsEnabled}
              className="text-neutral-300 hover:text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-white"
            >
              Animations: {animationsEnabled ? 'On' : 'Off'}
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

      <CompareBar
        selectedModels={compareModels}
        onRemoveModel={handleToggleCompare}
        onOpenCompare={() => setIsCompareOpen(true)}
        onClearCompare={handleClearCompare}
      />

      <CompareModal
        isOpen={isCompareOpen}
        models={compareModels}
        onClose={() => setIsCompareOpen(false)}
        onRemoveModel={handleToggleCompare}
        onClearCompare={handleClearCompare}
      />

      <AccountModal
        isOpen={isAccountOpen}
        user={user}
        authReady={authReady}
        isSigningIn={isSigningIn}
        authError={authError}
        targetCount={targetedModels.length}
        animationsEnabled={animationsEnabled}
        onToggleAnimations={handleToggleAnimations}
        onClose={() => setIsAccountOpen(false)}
        onSignIn={signInWithGoogle}
        onSignOut={signOutUser}
        onViewTargets={() => handleNavigate('targets')}
      />
      </div>
    </MotionConfig>
  );
}
