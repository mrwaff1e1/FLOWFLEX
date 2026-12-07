import type { AIModel } from '../types/model';

export const LOCAL_TARGETS_STORAGE_KEY = 'flowflex_targeted_ids_v1';

export function toggleTargetIdList(currentIds: number[], modelId: number): number[] {
  if (!Number.isInteger(modelId) || modelId < 1) return currentIds;
  if (currentIds.includes(modelId)) {
    return currentIds.filter((id) => id !== modelId);
  }
  return [modelId, ...currentIds];
}

export function getMissingRemoteTargetIds(localIds: number[], remoteIds: number[]): number[] {
  const remoteSet = new Set(remoteIds);
  const seen = new Set<number>();
  const missing: number[] = [];
  for (const id of localIds) {
    if (Number.isInteger(id) && id >= 1 && !remoteSet.has(id) && !seen.has(id)) {
      seen.add(id);
      missing.push(id);
    }
  }
  return missing;
}

export function sanitizeDisplayName(
  displayName: string | null | undefined,
  email: string | null | undefined
): string {
  const candidate = (displayName || email?.split('@')[0] || 'Flow Flex Member').trim();
  return (candidate.slice(0, 100) || 'Flow Flex Member').trim();
}

export function buildTargetedModelPayload(ownerId: string, model: AIModel) {
  return {
    ownerId: ownerId.slice(0, 128),
    modelId: model.id,
    modelName: (model.model.trim() || `Model #${model.id}`).slice(0, 200),
    provider: (model.provider.trim() || 'Unknown').slice(0, 120),
  };
}
