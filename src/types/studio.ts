import type {
  Category,
  CustomSection,
  GeneratedContent,
  GenerationMode,
  Language,
  TargetAudience,
  Tone,
  VideoFormat,
} from '../../shared/schemas';

export type RoutePath = '/' | '/history' | '/templates' | '/settings' | '/about';

export type ThemePreference = 'dark' | 'light' | 'system';

export interface GenerationConfigInput {
  topic: string;
  context: string;
  category: Category;
  audience: TargetAudience;
  language: Language;
  tone: Tone;
  format: VideoFormat;
  keywords: string[];
  mode: GenerationMode;
  customSections: CustomSection[];
  titleCount: number;
  descriptionCount: number;
  hashtagCount: number;
}

export interface HistoryEntry {
  id: string;
  createdAt: string;
  updatedAt: string;
  input: GenerationConfigInput;
  result: GeneratedContent;
  originalDescription: string;
  preferredTitleIndex: number | null;
  favouriteTitleIndices: number[];
  sectionsGenerated: CustomSection[];
}

export interface TemplateItem {
  id: string;
  name: string;
  description: string;
  isPredefined: boolean;
  createdAt: string;
  updatedAt: string;
  config: Partial<GenerationConfigInput>;
}

export interface FavouriteTitleItem {
  id: string;
  historyId: string;
  topic: string;
  text: string;
  style: string;
  quality_score: number;
  createdAt: string;
}

export interface UserPreferences {
  theme: ThemePreference;
  defaultLanguage: Language;
  defaultTone: Tone;
  defaultCategory: Category;
  defaultFormat: VideoFormat;
  defaultAudience: TargetAudience;
  defaultTitleCount: number;
  defaultHashtagCount: number;
  defaultDescriptionCount: number;
  defaultMode: GenerationMode;
  sidebarCollapsed: boolean;
}
