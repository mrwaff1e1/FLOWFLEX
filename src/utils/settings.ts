export interface AppSettings {
  animationsEnabled: boolean;
  showSpatialRings: boolean;
  compactTable: boolean;
  requireAnyBenchmark: boolean;
  keyboardShortcuts: boolean;
}

export type BooleanSettingKey = keyof AppSettings;

export const DEFAULT_APP_SETTINGS: AppSettings = {
  animationsEnabled: true,
  showSpatialRings: true,
  compactTable: false,
  requireAnyBenchmark: false,
  keyboardShortcuts: true,
};

const SETTINGS_STORAGE_KEY = 'flowflex_settings_v1';
const LEGACY_ANIMATIONS_KEY = 'flowflex_animations_enabled';

export function loadAppSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_APP_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        animationsEnabled:
          typeof parsed.animationsEnabled === 'boolean'
            ? parsed.animationsEnabled
            : DEFAULT_APP_SETTINGS.animationsEnabled,
        showSpatialRings:
          typeof parsed.showSpatialRings === 'boolean'
            ? parsed.showSpatialRings
            : DEFAULT_APP_SETTINGS.showSpatialRings,
        compactTable:
          typeof parsed.compactTable === 'boolean'
            ? parsed.compactTable
            : DEFAULT_APP_SETTINGS.compactTable,
        requireAnyBenchmark:
          typeof parsed.requireAnyBenchmark === 'boolean'
            ? parsed.requireAnyBenchmark
            : DEFAULT_APP_SETTINGS.requireAnyBenchmark,
        keyboardShortcuts:
          typeof parsed.keyboardShortcuts === 'boolean'
            ? parsed.keyboardShortcuts
            : DEFAULT_APP_SETTINGS.keyboardShortcuts,
      };
    }

    const legacyAnimations = window.localStorage.getItem(LEGACY_ANIMATIONS_KEY);
    if (legacyAnimations === 'false') {
      return { ...DEFAULT_APP_SETTINGS, animationsEnabled: false };
    }
  } catch {
    // Ignore storage access or parse errors
  }
  return DEFAULT_APP_SETTINGS;
}

export function saveAppSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    window.localStorage.setItem(LEGACY_ANIMATIONS_KEY, String(settings.animationsEnabled));
  } catch {
    // Ignore storage quota errors
  }
}
