import React, { useRef } from 'react';
import {
  resolveRequestedSections,
  type CustomSection,
  type GenerateRequest,
} from '../../shared/schemas';
import { InputPanel } from '@/components/create/InputPanel';
import { ResultPanel } from '@/components/create/ResultPanel';
import { generateContentPackage } from '@/lib/apiClient';
import { useStudioStore } from '@/stores/useStudioStore';
import { toast } from '@/stores/useToastStore';

export const CreatePage: React.FC = () => {
  const input = useStudioStore((s) => s.input);
  const status = useStudioStore((s) => s.status);
  const result = useStudioStore((s) => s.result);
  const setGenerationStarted = useStudioStore((s) => s.setGenerationStarted);
  const setGenerationError = useStudioStore((s) => s.setGenerationError);
  const setGenerationSuccess = useStudioStore((s) => s.setGenerationSuccess);
  const updateResult = useStudioStore((s) => s.updateResult);

  const inFlightRef = useRef<AbortController | null>(null);

  const runGeneration = async (overrideSections?: CustomSection[]) => {
    if (status === 'generating' || inFlightRef.current) return;

    const controller = new AbortController();
    inFlightRef.current = controller;

    if (!overrideSections) {
      setGenerationStarted();
    }

    const payload: GenerateRequest = {
      topic: input.topic.trim(),
      context: input.context.trim(),
      category: input.category,
      audience: input.audience,
      language: input.language,
      tone: input.tone,
      format: input.format,
      keywords: input.keywords,
      mode: overrideSections ? 'Custom' : input.mode,
      customSections: overrideSections ?? input.customSections,
      titleCount: input.titleCount,
      descriptionCount: input.descriptionCount,
      hashtagCount: input.hashtagCount,
    };

    try {
      const response = await generateContentPackage(payload, controller.signal);

      if (overrideSections && result) {
        // Merge newly requested section into existing result
        updateResult((prev) => ({
          ...prev,
          titles:
            overrideSections.includes('titles') && response.data.titles.length > 0
              ? response.data.titles
              : prev.titles,
          description:
            overrideSections.includes('description') && response.data.description
              ? response.data.description
              : prev.description,
          descriptions:
            overrideSections.includes('description') && response.data.descriptions
              ? response.data.descriptions
              : prev.descriptions,
          hashtags:
            overrideSections.includes('hashtags') && response.data.hashtags.length > 0
              ? response.data.hashtags
              : prev.hashtags,
          tags:
            overrideSections.includes('tags') && response.data.tags.length > 0
              ? response.data.tags
              : prev.tags,
          hooks:
            overrideSections.includes('hooks') && response.data.hooks.length > 0
              ? response.data.hooks
              : prev.hooks,
          thumbnail_ideas:
            overrideSections.includes('thumbnail_ideas') &&
            response.data.thumbnail_ideas.length > 0
              ? response.data.thumbnail_ideas
              : prev.thumbnail_ideas,
          pinned_comments:
            overrideSections.includes('pinned_comments') &&
            response.data.pinned_comments.length > 0
              ? response.data.pinned_comments
              : prev.pinned_comments,
        }));
        toast('Section generated', { variant: 'success' });
      } else {
        const sections = resolveRequestedSections(payload);
        await setGenerationSuccess(response.data, sections, true);
        toast('Content package ready', {
          description: 'Automatically saved to your local History.',
          variant: 'success',
        });
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to generate content right now. Please try again.';
      if (!overrideSections) {
        setGenerationError(message);
      }
      toast('Generation failed', {
        description: message,
        variant: 'error',
      });
    } finally {
      inFlightRef.current = null;
    }
  };

  return (
    <div className="space-y-6 lg:space-y-7">
      {/* Editorial Hero — compact above-the-fold on PC */}
      <header className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-2">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            YOUR AI CONTENT STUDIO
          </p>
          <h2 className="font-display text-[clamp(1.65rem,2.9vw,2.75rem)] font-bold leading-[1.12] tracking-tight text-foreground">
            Every great video starts with an idea.
          </h2>
          <p className="text-sm sm:text-base lg:text-lg text-foreground-secondary">
            Turn your ideas into titles people want to click.{' '}
            <span className="text-foreground-muted">
              Generate YouTube-ready titles, descriptions and hashtags in seconds.
            </span>
          </p>
        </div>
      </header>

      {/* Two-Column Responsive Workspace (42% / 58% on PC) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(380px,42%)_minmax(0,1fr)] xl:grid-cols-[minmax(440px,42%)_minmax(0,1fr)] lg:items-start">
        <div className="min-w-0">
          <InputPanel onGenerate={() => void runGeneration()} />
        </div>

        <div className="min-w-0">
          <ResultPanel
            onRegenerateAll={() => void runGeneration()}
            onGenerateSpecificSection={(section) => void runGeneration([section])}
          />
        </div>
      </div>
    </div>
  );
};
