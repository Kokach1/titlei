import { create } from 'zustand';
import {
  CUSTOM_SECTIONS,
  resolveRequestedSections,
  type CustomSection,
  type GeneratedContent,
} from '../../shared/schemas';
import {
  listCustomTemplates,
  listHistoryEntries,
  saveCustomTemplate,
  saveHistoryEntry,
  deleteHistoryEntry,
  deleteCustomTemplate,
  clearHistoryEntries,
  saveFavourite,
  deleteFavourite,
  listFavourites,
} from '@/lib/storage';
import { PREDEFINED_TEMPLATES } from '@/data/predefinedTemplates';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import type {
  FavouriteTitleItem,
  GenerationConfigInput,
  HistoryEntry,
  RoutePath,
  TemplateItem,
} from '@/types/studio';

export type GenerationStatus = 'idle' | 'generating' | 'ready' | 'error';

export function buildDefaultInput(): GenerationConfigInput {
  const prefs = usePreferencesStore.getState();
  return {
    topic: '',
    context: '',
    category: prefs.defaultCategory,
    audience: prefs.defaultAudience,
    language: prefs.defaultLanguage,
    tone: prefs.defaultTone,
    format: prefs.defaultFormat,
    keywords: [],
    mode: prefs.defaultMode,
    customSections: [...CUSTOM_SECTIONS],
    titleCount: prefs.defaultTitleCount,
    descriptionCount: prefs.defaultDescriptionCount,
    hashtagCount: prefs.defaultHashtagCount,
  };
}

function createId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

interface StudioState {
  currentRoute: RoutePath;
  input: GenerationConfigInput;
  status: GenerationStatus;
  errorMessage: string | null;
  result: GeneratedContent | null;
  originalDescription: string;
  activeHistoryId: string | null;
  preferredTitleIndex: number | null;
  favouriteTitleIndices: number[];
  sectionsGenerated: CustomSection[];
  history: HistoryEntry[];
  customTemplates: TemplateItem[];
  favourites: FavouriteTitleItem[];
  hydrated: boolean;

  navigate: (route: RoutePath) => void;
  hydrateStorage: () => Promise<void>;
  setInput: (patch: Partial<GenerationConfigInput>) => void;
  resetInput: () => void;
  applyTemplate: (template: TemplateItem) => void;
  setGenerationStarted: () => void;
  setGenerationError: (message: string) => void;
  setGenerationSuccess: (
    result: GeneratedContent,
    sections: CustomSection[],
    autoSave?: boolean,
  ) => Promise<void>;
  updateResult: (updater: (prev: GeneratedContent) => GeneratedContent) => void;
  resetDescriptionToOriginal: () => void;
  setPreferredTitleIndex: (idx: number | null) => void;
  toggleFavouriteTitle: (idx: number) => Promise<void>;
  saveCurrentToHistory: () => Promise<HistoryEntry | null>;
  openHistoryEntry: (entry: HistoryEntry) => void;
  duplicateHistoryEntry: (entry: HistoryEntry) => void;
  removeHistoryEntry: (id: string) => Promise<void>;
  clearAllHistory: () => Promise<void>;
  createOrUpdateTemplate: (
    name: string,
    description: string,
    config: Partial<GenerationConfigInput>,
    existingId?: string,
  ) => Promise<TemplateItem>;
  removeCustomTemplate: (id: string) => Promise<void>;
  getAllTemplates: () => TemplateItem[];
}

export const useStudioStore = create<StudioState>((set, get) => ({
  currentRoute: '/',
  input: buildDefaultInput(),
  status: 'idle',
  errorMessage: null,
  result: null,
  originalDescription: '',
  activeHistoryId: null,
  preferredTitleIndex: null,
  favouriteTitleIndices: [],
  sectionsGenerated: [],
  history: [],
  customTemplates: [],
  favourites: [],
  hydrated: false,

  navigate: (route) => {
    if (typeof window !== 'undefined' && window.location.pathname !== route) {
      window.history.pushState(null, '', route);
    }
    set({ currentRoute: route });
  },

  hydrateStorage: async () => {
    const [history, customTemplates, favourites] = await Promise.all([
      listHistoryEntries(),
      listCustomTemplates(),
      listFavourites(),
    ]);
    set({ history, customTemplates, favourites, hydrated: true });
  },

  setInput: (patch) =>
    set((state) => ({
      input: { ...state.input, ...patch },
    })),

  resetInput: () =>
    set({
      input: buildDefaultInput(),
      result: null,
      originalDescription: '',
      activeHistoryId: null,
      preferredTitleIndex: null,
      favouriteTitleIndices: [],
      sectionsGenerated: [],
      status: 'idle',
      errorMessage: null,
    }),

  applyTemplate: (template) => {
    const base = buildDefaultInput();
    const currentTopic = get().input.topic;
    const currentContext = get().input.context;
    set({
      input: {
        ...base,
        ...template.config,
        topic: currentTopic,
        context: currentContext,
        keywords: template.config.keywords ? [...template.config.keywords] : [],
        customSections: template.config.customSections
          ? [...template.config.customSections]
          : base.customSections,
      },
    });
  },

  setGenerationStarted: () =>
    set({
      status: 'generating',
      errorMessage: null,
    }),

  setGenerationError: (message) =>
    set({
      status: 'error',
      errorMessage: message,
    }),

  setGenerationSuccess: async (result, sections, autoSave = true) => {
    const state = get();
    const now = new Date().toISOString();
    const id = createId();
    const entry: HistoryEntry = {
      id,
      createdAt: now,
      updatedAt: now,
      input: { ...state.input, keywords: [...state.input.keywords] },
      result,
      originalDescription: result.description,
      preferredTitleIndex: null,
      favouriteTitleIndices: [],
      sectionsGenerated: sections,
    };

    if (autoSave) {
      await saveHistoryEntry(entry);
    }

    set((prev) => ({
      status: 'ready',
      errorMessage: null,
      result,
      originalDescription: result.description,
      activeHistoryId: autoSave ? id : null,
      preferredTitleIndex: null,
      favouriteTitleIndices: [],
      sectionsGenerated: sections,
      history: autoSave ? [entry, ...prev.history] : prev.history,
    }));
  },

  updateResult: (updater) => {
    const state = get();
    if (!state.result) return;
    const nextResult = updater(state.result);
    set({ result: nextResult });

    if (state.activeHistoryId) {
      const existing = state.history.find((h) => h.id === state.activeHistoryId);
      if (existing) {
        const updated: HistoryEntry = {
          ...existing,
          result: nextResult,
          updatedAt: new Date().toISOString(),
        };
        void saveHistoryEntry(updated);
        set({
          history: state.history.map((h) => (h.id === updated.id ? updated : h)),
        });
      }
    }
  },

  resetDescriptionToOriginal: () => {
    const state = get();
    if (!state.result) return;
    state.updateResult((prev) => ({
      ...prev,
      description: state.originalDescription,
    }));
  },

  setPreferredTitleIndex: (idx) => {
    const state = get();
    set({ preferredTitleIndex: idx });
    if (state.activeHistoryId) {
      const existing = state.history.find((h) => h.id === state.activeHistoryId);
      if (existing) {
        const updated: HistoryEntry = {
          ...existing,
          preferredTitleIndex: idx,
          updatedAt: new Date().toISOString(),
        };
        void saveHistoryEntry(updated);
        set({
          history: state.history.map((h) => (h.id === updated.id ? updated : h)),
        });
      }
    }
  },

  toggleFavouriteTitle: async (idx) => {
    const state = get();
    if (!state.result || !state.result.titles[idx]) return;
    const titleObj = state.result.titles[idx];
    const isFav = state.favouriteTitleIndices.includes(idx);
    const nextIndices = isFav
      ? state.favouriteTitleIndices.filter((i) => i !== idx)
      : [...state.favouriteTitleIndices, idx];

    const historyId = state.activeHistoryId ?? 'unsaved';
    const favId = `${historyId}:${idx}`;

    if (isFav) {
      await deleteFavourite(favId);
      set({
        favouriteTitleIndices: nextIndices,
        favourites: state.favourites.filter((f) => f.id !== favId),
      });
    } else {
      const favItem: FavouriteTitleItem = {
        id: favId,
        historyId,
        topic: state.input.topic,
        text: titleObj.text,
        style: titleObj.style,
        quality_score: titleObj.quality_score,
        createdAt: new Date().toISOString(),
      };
      await saveFavourite(favItem);
      set({
        favouriteTitleIndices: nextIndices,
        favourites: [favItem, ...state.favourites.filter((f) => f.id !== favId)],
      });
    }

    if (state.activeHistoryId) {
      const existing = state.history.find((h) => h.id === state.activeHistoryId);
      if (existing) {
        const updated: HistoryEntry = {
          ...existing,
          favouriteTitleIndices: nextIndices,
          updatedAt: new Date().toISOString(),
        };
        await saveHistoryEntry(updated);
        set({
          history: state.history.map((h) => (h.id === updated.id ? updated : h)),
        });
      }
    }
  },

  saveCurrentToHistory: async () => {
    const state = get();
    if (!state.result) return null;
    const now = new Date().toISOString();
    const id = state.activeHistoryId ?? createId();
    const existing = state.history.find((h) => h.id === id);

    const entry: HistoryEntry = {
      id,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      input: { ...state.input, keywords: [...state.input.keywords] },
      result: state.result,
      originalDescription: state.originalDescription || state.result.description,
      preferredTitleIndex: state.preferredTitleIndex,
      favouriteTitleIndices: state.favouriteTitleIndices,
      sectionsGenerated:
        state.sectionsGenerated.length > 0
          ? state.sectionsGenerated
          : resolveRequestedSections(state.input),
    };

    await saveHistoryEntry(entry);
    set({
      activeHistoryId: id,
      history: existing
        ? state.history.map((h) => (h.id === id ? entry : h))
        : [entry, ...state.history],
    });
    return entry;
  },

  openHistoryEntry: (entry) => {
    set({
      input: { ...entry.input, keywords: [...entry.input.keywords] },
      result: entry.result,
      originalDescription: entry.originalDescription || entry.result.description,
      activeHistoryId: entry.id,
      preferredTitleIndex: entry.preferredTitleIndex,
      favouriteTitleIndices: entry.favouriteTitleIndices ?? [],
      sectionsGenerated:
        entry.sectionsGenerated?.length > 0
          ? entry.sectionsGenerated
          : [...CUSTOM_SECTIONS],
      status: 'ready',
      errorMessage: null,
    });
    get().navigate('/');
  },

  duplicateHistoryEntry: (entry) => {
    set({
      input: { ...entry.input, keywords: [...entry.input.keywords] },
      result: null,
      originalDescription: '',
      activeHistoryId: null,
      preferredTitleIndex: null,
      favouriteTitleIndices: [],
      sectionsGenerated: [],
      status: 'idle',
      errorMessage: null,
    });
    get().navigate('/');
  },

  removeHistoryEntry: async (id) => {
    await deleteHistoryEntry(id);
    set((state) => ({
      history: state.history.filter((h) => h.id !== id),
      activeHistoryId: state.activeHistoryId === id ? null : state.activeHistoryId,
    }));
  },

  clearAllHistory: async () => {
    await clearHistoryEntries();
    set({ history: [], activeHistoryId: null });
  },

  createOrUpdateTemplate: async (name, description, config, existingId) => {
    const now = new Date().toISOString();
    const existing = existingId
      ? get().customTemplates.find((t) => t.id === existingId)
      : undefined;

    const item: TemplateItem = {
      id: existingId ?? createId(),
      name: name.trim(),
      description: description.trim(),
      isPredefined: false,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      config,
    };

    await saveCustomTemplate(item);
    set((state) => ({
      customTemplates: existing
        ? state.customTemplates.map((t) => (t.id === item.id ? item : t))
        : [item, ...state.customTemplates],
    }));
    return item;
  },

  removeCustomTemplate: async (id) => {
    await deleteCustomTemplate(id);
    set((state) => ({
      customTemplates: state.customTemplates.filter((t) => t.id !== id),
    }));
  },

  getAllTemplates: () => {
    return [...get().customTemplates, ...PREDEFINED_TEMPLATES];
  },
}));
