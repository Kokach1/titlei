import { z } from 'zod';

export const CATEGORIES = [
  'Technology',
  'Education',
  'Gaming',
  'Entertainment',
  'Science',
  'Finance',
  'Business',
  'Lifestyle',
  'Travel',
  'Fitness',
  'Food',
  'News',
  'Other',
] as const;

export const TARGET_AUDIENCES = [
  'Beginners',
  'Students',
  'Professionals',
  'Enthusiasts',
  'General Audience',
] as const;

export const LANGUAGES = [
  'English',
  'Malayalam',
  'Hindi',
  'Tamil',
  'Telugu',
  'Kannada',
  'Spanish',
  'French',
  'German',
  'Other',
] as const;

export const TONES = [
  'Professional',
  'Educational',
  'Conversational',
  'Humorous',
  'Dramatic',
  'Curiosity Driven',
  'Documentary',
  'Storytelling',
] as const;

export const VIDEO_FORMATS = [
  'Tutorial',
  'Review',
  'Vlog',
  'Documentary',
  'Explainer',
  'Podcast',
  'Shorts',
  'Interview',
  'Commentary',
] as const;

export const GENERATION_MODES = [
  'Complete Package',
  'Titles',
  'Description',
  'Hashtags',
  'Custom',
] as const;

export const CUSTOM_SECTIONS = [
  'titles',
  'description',
  'hashtags',
  'tags',
  'hooks',
  'thumbnail_ideas',
  'pinned_comments',
] as const;

export const TITLE_STYLES = [
  'Curiosity Driven',
  'SEO Focused',
  'Educational',
  'Professional',
  'Storytelling',
  'Short and Punchy',
  'Question Based',
  'Contrarian',
] as const;

export const HOOK_TYPES = [
  'Curiosity',
  'Question',
  'Storytelling',
  'Problem and Solution',
  'Unexpected Fact',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type TargetAudience = (typeof TARGET_AUDIENCES)[number];
export type Language = (typeof LANGUAGES)[number];
export type Tone = (typeof TONES)[number];
export type VideoFormat = (typeof VIDEO_FORMATS)[number];
export type GenerationMode = (typeof GENERATION_MODES)[number];
export type CustomSection = (typeof CUSTOM_SECTIONS)[number];

export const generateRequestSchema = z
  .object({
    topic: z
      .string()
      .trim()
      .min(5, 'Please describe your video idea in at least 5 characters.')
      .max(2000, 'Topic cannot exceed 2,000 characters.'),
    context: z
      .string()
      .trim()
      .max(5000, 'Additional context cannot exceed 5,000 characters.')
      .optional()
      .default(''),
    category: z.enum(CATEGORIES).default('Technology'),
    audience: z.enum(TARGET_AUDIENCES).default('General Audience'),
    language: z.enum(LANGUAGES).default('English'),
    tone: z.enum(TONES).default('Curiosity Driven'),
    format: z.enum(VIDEO_FORMATS).default('Explainer'),
    keywords: z
      .array(z.string().trim().min(1).max(60))
      .max(15, 'Maximum 15 target keywords allowed.')
      .optional()
      .default([]),
    mode: z.enum(GENERATION_MODES).default('Complete Package'),
    customSections: z
      .array(z.enum(CUSTOM_SECTIONS))
      .max(7)
      .optional()
      .default([...CUSTOM_SECTIONS]),
    titleCount: z.number().int().min(5).max(15).default(10),
    descriptionCount: z.number().int().min(1).max(3).default(1),
    hashtagCount: z.number().int().min(5).max(30).default(15),
  })
  .strict();

export type GenerateRequest = z.input<typeof generateRequestSchema>;
export type ParsedGenerateRequest = z.infer<typeof generateRequestSchema>;

export const titleItemSchema = z
  .object({
    text: z.string().min(1).max(200),
    style: z.string().min(1).max(80),
    reasoning: z.string().min(1).max(400),
    quality_score: z.number().int().min(0).max(100),
  })
  .strict();

export const thumbnailIdeaSchema = z
  .object({
    concept: z.string().min(1).max(400),
    text: z.string().min(1).max(120),
    composition: z.string().min(1).max(400),
    colors: z.string().min(1).max(200),
  })
  .strict();

export const generatedContentSchema = z
  .object({
    titles: z.array(titleItemSchema),
    description: z.string(),
    descriptions: z.array(z.string()).optional(),
    hashtags: z.array(z.string()),
    tags: z.array(z.string()),
    hooks: z.array(z.string()),
    thumbnail_ideas: z.array(thumbnailIdeaSchema),
    pinned_comments: z.array(z.string()),
  })
  .strict();

export type TitleItem = z.infer<typeof titleItemSchema>;
export type ThumbnailIdea = z.infer<typeof thumbnailIdeaSchema>;
export type GeneratedContent = z.infer<typeof generatedContentSchema>;

export const REGENERATE_TARGETS = [
  'title',
  'description',
  'hashtags',
  'tags',
  'hook',
  'thumbnail_idea',
  'pinned_comment',
] as const;

export type RegenerateTarget = (typeof REGENERATE_TARGETS)[number];

export const regenerateRequestSchema = z
  .object({
    target: z.enum(REGENERATE_TARGETS),
    topic: z.string().trim().min(5).max(2000),
    context: z.string().trim().max(5000).optional().default(''),
    category: z.enum(CATEGORIES).default('Technology'),
    audience: z.enum(TARGET_AUDIENCES).default('General Audience'),
    language: z.enum(LANGUAGES).default('English'),
    tone: z.enum(TONES).default('Curiosity Driven'),
    format: z.enum(VIDEO_FORMATS).default('Explainer'),
    keywords: z.array(z.string().trim().min(1).max(60)).max(15).optional().default([]),
    currentValue: z.string().trim().min(1).max(10000),
    instruction: z.string().trim().max(300).optional().default(''),
    titleCount: z.number().int().min(1).max(15).optional().default(1),
    hashtagCount: z.number().int().min(5).max(30).optional().default(15),
  })
  .strict();

export type RegenerateRequest = z.input<typeof regenerateRequestSchema>;
export type ParsedRegenerateRequest = z.infer<typeof regenerateRequestSchema>;

export interface ApiErrorPayload {
  success: false;
  error: {
    code: string;
    message: string;
    retryable: boolean;
  };
}

export interface ApiSuccessPayload<T> {
  success: true;
  data: T;
  meta: {
    generatedAt: string;
    sections: CustomSection[];
  };
}

export function resolveRequestedSections(
  req: Pick<GenerateRequest, 'mode' | 'customSections'>,
): CustomSection[] {
  switch (req.mode) {
    case 'Titles':
      return ['titles'];
    case 'Description':
      return ['description'];
    case 'Hashtags':
      return ['hashtags'];
    case 'Custom':
      return req.customSections && req.customSections.length > 0
        ? req.customSections
        : ['titles'];
    case 'Complete Package':
    default:
      return [...CUSTOM_SECTIONS];
  }
}
