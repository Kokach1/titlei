import { create } from 'zustand';
import type { ThemePreference, UserPreferences } from '@/types/studio';

const STORAGE_KEY = 'titlei-preferences';

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  defaultLanguage: 'English',
  defaultTone: 'Curiosity Driven',
  defaultCategory: 'Technology',
  defaultFormat: 'Explainer',
  defaultAudience: 'General Audience',
  defaultTitleCount: 10,
  defaultHashtagCount: 15,
  defaultDescriptionCount: 1,
  defaultMode: 'Complete Package',
  sidebarCollapsed: false,
};

function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function persistPreferences(prefs: UserPreferences) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Gracefully ignore unavailable or full localStorage
  }
}

export function applyThemeToDocument(theme: ThemePreference) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  const resolved = theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme;
  root.classList.remove('dark', 'light');
  root.classList.add(resolved);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', resolved === 'dark' ? '#09090B' : '#FAFAFB');
  }
}

interface PreferencesState extends UserPreferences {
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  setTheme: (theme: ThemePreference) => void;
  cycleTheme: () => void;
  toggleSidebar: () => void;
  resetPreferences: () => void;
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  ...loadPreferences(),
  updatePreferences: (patch) => {
    const next = { ...get(), ...patch };
    const serializable: UserPreferences = {
      theme: next.theme,
      defaultLanguage: next.defaultLanguage,
      defaultTone: next.defaultTone,
      defaultCategory: next.defaultCategory,
      defaultFormat: next.defaultFormat,
      defaultAudience: next.defaultAudience,
      defaultTitleCount: next.defaultTitleCount,
      defaultHashtagCount: next.defaultHashtagCount,
      defaultDescriptionCount: next.defaultDescriptionCount,
      defaultMode: next.defaultMode,
      sidebarCollapsed: next.sidebarCollapsed,
    };
    persistPreferences(serializable);
    if (patch.theme) {
      applyThemeToDocument(patch.theme);
    }
    set(serializable);
  },
  setTheme: (theme) => {
    get().updatePreferences({ theme });
  },
  cycleTheme: () => {
    const current = get().theme;
    const next: ThemePreference =
      current === 'dark' ? 'light' : current === 'light' ? 'system' : 'dark';
    get().setTheme(next);
  },
  toggleSidebar: () => {
    get().updatePreferences({ sidebarCollapsed: !get().sidebarCollapsed });
  },
  resetPreferences: () => {
    persistPreferences(DEFAULT_PREFERENCES);
    applyThemeToDocument(DEFAULT_PREFERENCES.theme);
    set(DEFAULT_PREFERENCES);
  },
}));
