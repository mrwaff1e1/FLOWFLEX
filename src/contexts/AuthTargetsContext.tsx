import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AIModel } from '../types/model';
import {
  LOCAL_TARGETS_STORAGE_KEY,
  toggleTargetIdList,
} from '../utils/targets';

interface AuthTargetsContextValue {
  targetIds: number[];
  isTargeted: (modelId: number) => boolean;
  toggleTarget: (model: AIModel) => Promise<void>;
  clearTargets: () => Promise<void>;
}

const AuthTargetsContext = createContext<AuthTargetsContextValue | null>(null);

function readLocalTargetIds(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_TARGETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((n): n is number => Number.isInteger(n) && n >= 1);
  } catch {
    return [];
  }
}

function writeLocalTargetIds(ids: number[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_TARGETS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage quota errors
  }
}

interface AuthTargetsProviderProps {
  allModels?: AIModel[];
  children: ReactNode;
}

export function AuthTargetsProvider({ children }: AuthTargetsProviderProps) {
  const [localTargetIds, setLocalTargetIds] = useState<number[]>(() => readLocalTargetIds());

  const targetIdSet = useMemo(() => new Set(localTargetIds), [localTargetIds]);

  const isTargeted = useCallback(
    (modelId: number) => targetIdSet.has(modelId),
    [targetIdSet]
  );

  const toggleTarget = useCallback(async (model: AIModel) => {
    setLocalTargetIds((prev) => {
      const next = toggleTargetIdList(prev, model.id);
      writeLocalTargetIds(next);
      return next;
    });
  }, []);

  const clearTargets = useCallback(async () => {
    setLocalTargetIds([]);
    writeLocalTargetIds([]);
  }, []);

  const value = useMemo<AuthTargetsContextValue>(
    () => ({
      targetIds: localTargetIds,
      isTargeted,
      toggleTarget,
      clearTargets,
    }),
    [localTargetIds, isTargeted, toggleTarget, clearTargets]
  );

  return <AuthTargetsContext.Provider value={value}>{children}</AuthTargetsContext.Provider>;
}

export function useAuthTargets(): AuthTargetsContextValue {
  const ctx = useContext(AuthTargetsContext);
  if (!ctx) {
    throw new Error('useAuthTargets must be used inside AuthTargetsProvider');
  }
  return ctx;
}
