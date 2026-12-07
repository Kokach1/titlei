import React, { useEffect, useState } from 'react';
import {
  Copy,
  Save,
  Download,
  RefreshCw,
  Check,
  AlertCircle,
  Loader2,
  FileText,
  FileJson,
} from 'lucide-react';
import type { CustomSection } from '../../../shared/schemas';
import { ButterflyMark } from '@/components/brand/TitleiLogo';
import { Button } from '@/components/ui/Button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { TitlesTab } from '@/components/create/tabs/TitlesTab';
import { DescriptionTab } from '@/components/create/tabs/DescriptionTab';
import { HashtagsTab } from '@/components/create/tabs/HashtagsTab';
import { TagsTab } from '@/components/create/tabs/TagsTab';
import { HooksTab } from '@/components/create/tabs/HooksTab';
import { ThumbnailIdeasTab } from '@/components/create/tabs/ThumbnailIdeasTab';
import { PinnedCommentTab } from '@/components/create/tabs/PinnedCommentTab';
import { useStudioStore } from '@/stores/useStudioStore';
import { copyToClipboard } from '@/lib/utils';
import {
  exportPackageAsJson,
  exportPackageAsTxt,
  formatPackageAsText,
} from '@/lib/exportUtils';
import { toast } from '@/stores/useToastStore';
import { regenerateSection } from '@/lib/apiClient';

const PROGRESS_MESSAGES = [
  'Understanding your topic...',
  'Finding compelling angles...',
  'Crafting engaging titles...',
  'Optimizing your description...',
  'Finalizing your content package...',
];

interface ResultPanelProps {
  onRegenerateAll: () => void;
  onGenerateSpecificSection: (section: CustomSection) => void;
}

export const ResultPanel: React.FC<ResultPanelProps> = ({
  onRegenerateAll,
  onGenerateSpecificSection,
}) => {
  const input = useStudioStore((s) => s.input);
  const status = useStudioStore((s) => s.status);
  const errorMessage = useStudioStore((s) => s.errorMessage);
  const result = useStudioStore((s) => s.result);
  const originalDescription = useStudioStore((s) => s.originalDescription);
  const preferredTitleIndex = useStudioStore((s) => s.preferredTitleIndex);
  const favouriteTitleIndices = useStudioStore((s) => s.favouriteTitleIndices);

  const updateResult = useStudioStore((s) => s.updateResult);
  const resetDescriptionToOriginal = useStudioStore(
    (s) => s.resetDescriptionToOriginal,
  );
  const setPreferredTitleIndex = useStudioStore((s) => s.setPreferredTitleIndex);
  const toggleFavouriteTitle = useStudioStore((s) => s.toggleFavouriteTitle);
  const saveCurrentToHistory = useStudioStore((s) => s.saveCurrentToHistory);

  const [activeTab, setActiveTab] = useState<string>('titles');
  const [messageIdx, setMessageIdx] = useState(0);
  const [copiedAll, setCopiedAll] = useState(false);

  const [regenTitleIdx, setRegenTitleIdx] = useState<number | null>(null);
  const [regenHookIdx, setRegenHookIdx] = useState<number | null>(null);
  const [regenCommentIdx, setRegenCommentIdx] = useState<number | null>(null);
  const [regenSection, setRegenSection] = useState<string | null>(null);

  useEffect(() => {
    if (status !== 'generating') {
      setMessageIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setMessageIdx((prev) => (prev + 1) % PROGRESS_MESSAGES.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [status]);

  // Switch to a populated tab automatically when partial generation finishes
  useEffect(() => {
    if (!result) return;
    if (input.mode === 'Description' && result.description) {
      setActiveTab('description');
    } else if (input.mode === 'Hashtags' && result.hashtags.length > 0) {
      setActiveTab('hashtags');
    } else if (result.titles.length > 0) {
      setActiveTab('titles');
    } else if (result.description) {
      setActiveTab('description');
    } else if (result.hashtags.length > 0) {
      setActiveTab('hashtags');
    }
  }, [result, input.mode]);

  const handleCopyAll = async () => {
    if (!result) return;
    const formatted = formatPackageAsText(input, result, preferredTitleIndex);
    const ok = await copyToClipboard(formatted);
    if (ok) {
      setCopiedAll(true);
      toast('Complete content package copied', { variant: 'success' });
      window.setTimeout(() => setCopiedAll(false), 1800);
    }
  };

  const handleSave = async () => {
    const saved = await saveCurrentToHistory();
    if (saved) {
      toast('Saved to History', {
        description: 'Available offline anytime in your local library.',
        variant: 'success',
      });
    } else {
      toast('Could not access local IndexedDB storage', { variant: 'error' });
    }
  };

  const handleRegenerateTitle = async (idx: number, instruction?: string) => {
    if (!result || !result.titles[idx]) return;
    setRegenTitleIdx(idx);
    try {
      const res = await regenerateSection({
        target: 'title',
        topic: input.topic,
        context: input.context,
        category: input.category,
        audience: input.audience,
        language: input.language,
        tone: input.tone,
        format: input.format,
        keywords: input.keywords,
        currentValue: result.titles[idx].text,
        instruction: instruction ?? '',
        titleCount: 1,
      });
      const replacement = res.data.titles?.[0];
      if (replacement) {
        updateResult((prev) => ({
          ...prev,
          titles: prev.titles.map((t, i) => (i === idx ? replacement : t)),
        }));
        toast('Title regenerated', { variant: 'success' });
      }
    } catch (err) {
      toast('Could not regenerate title', {
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setRegenTitleIdx(null);
    }
  };

  const handleRegenerateDescription = async () => {
    if (!result) return;
    setRegenSection('description');
    try {
      const res = await regenerateSection({
        target: 'description',
        topic: input.topic,
        context: input.context,
        category: input.category,
        audience: input.audience,
        language: input.language,
        tone: input.tone,
        format: input.format,
        keywords: input.keywords,
        currentValue: result.description,
      });
      if (res.data.description) {
        updateResult((prev) => ({
          ...prev,
          description: res.data.description ?? prev.description,
        }));
        toast('Description regenerated', { variant: 'success' });
      }
    } catch (err) {
      toast('Could not regenerate description', {
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setRegenSection(null);
    }
  };

  const handleRegenerateListSection = async (
    target: 'hashtags' | 'tags' | 'thumbnail_idea',
  ) => {
    if (!result) return;
    setRegenSection(target);
    try {
      const currentValue =
        target === 'hashtags'
          ? result.hashtags.join(' ')
          : target === 'tags'
            ? result.tags.join(', ')
            : JSON.stringify(result.thumbnail_ideas);

      const res = await regenerateSection({
        target,
        topic: input.topic,
        context: input.context,
        category: input.category,
        audience: input.audience,
        language: input.language,
        tone: input.tone,
        format: input.format,
        keywords: input.keywords,
        currentValue,
        hashtagCount: input.hashtagCount,
      });

      updateResult((prev) => ({
        ...prev,
        hashtags: res.data.hashtags ?? prev.hashtags,
        tags: res.data.tags ?? prev.tags,
        thumbnail_ideas: res.data.thumbnail_ideas ?? prev.thumbnail_ideas,
      }));
      toast('Section regenerated', { variant: 'success' });
    } catch (err) {
      toast('Regeneration failed', {
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setRegenSection(null);
    }
  };

  const handleRegenerateSingleLine = async (
    target: 'hook' | 'pinned_comment',
    idx: number,
  ) => {
    if (!result) return;
    const currentValue =
      target === 'hook' ? result.hooks[idx] : result.pinned_comments[idx];
    if (!currentValue) return;

    if (target === 'hook') setRegenHookIdx(idx);
    else setRegenCommentIdx(idx);

    try {
      const res = await regenerateSection({
        target,
        topic: input.topic,
        context: input.context,
        category: input.category,
        audience: input.audience,
        language: input.language,
        tone: input.tone,
        format: input.format,
        keywords: input.keywords,
        currentValue,
      });
      if (target === 'hook' && res.data.hooks?.[0]) {
        updateResult((prev) => ({
          ...prev,
          hooks: prev.hooks.map((h, i) => (i === idx ? res.data.hooks![0] : h)),
        }));
        toast('Hook regenerated', { variant: 'success' });
      } else if (target === 'pinned_comment' && res.data.pinned_comments?.[0]) {
        updateResult((prev) => ({
          ...prev,
          pinned_comments: prev.pinned_comments.map((c, i) =>
            i === idx ? res.data.pinned_comments![0] : c,
          ),
        }));
        toast('Pinned comment regenerated', { variant: 'success' });
      }
    } catch (err) {
      toast('Regeneration failed', {
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setRegenHookIdx(null);
      setRegenCommentIdx(null);
    }
  };

  return (
    <section
      aria-labelledby="result-panel-heading"
      className="flex min-h-[520px] lg:min-h-[640px] flex-col rounded-md border border-border bg-surface p-5 sm:p-6"
    >
      {/* Header & Global Actions */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2
            id="result-panel-heading"
            className="font-display text-lg font-semibold text-foreground"
          >
            Your generated content
          </h2>
          <p className="mt-0.5 text-xs text-foreground-secondary">
            Edit, favourite, copy, or export any part of your package.
          </p>
        </div>

        {result && status !== 'generating' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" variant="secondary" size="sm" onClick={handleCopyAll}>
              {copiedAll ? (
                <Check className="h-3.5 w-3.5 text-success" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedAll ? 'Copied' : 'Copy All'}</span>
            </Button>

            <Button type="button" variant="outline" size="sm" onClick={handleSave}>
              <Save className="h-3.5 w-3.5" />
              <span>Save</span>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" size="sm">
                  <Download className="h-3.5 w-3.5" />
                  <span>Export</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={() => {
                    exportPackageAsTxt(input, result, preferredTitleIndex);
                    toast('Exported as TXT', { variant: 'success' });
                  }}
                >
                  <FileText className="h-4 w-4 text-foreground-muted" />
                  <span>Export as TXT</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    exportPackageAsJson(input, result, preferredTitleIndex);
                    toast('Exported as JSON', { variant: 'success' });
                  }}
                >
                  <FileJson className="h-4 w-4 text-foreground-muted" />
                  <span>Export as JSON</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button type="button" variant="outline" size="sm" onClick={onRegenerateAll}>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Regenerate</span>
            </Button>
          </div>
        )}
      </div>

      {/* Loading State */}
      {status === 'generating' && (
        <div
          aria-live="polite"
          className="flex flex-1 flex-col justify-center space-y-6 py-4"
        >
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-md border border-primary/30 bg-primary/10 text-primary">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
              Crafting your content...
            </h3>
            <p className="mt-1 text-sm text-primary font-medium">
              {PROGRESS_MESSAGES[messageIdx]}
            </p>
            <p className="mt-1 text-[11px] text-foreground-muted">
              Visual progress indicator while your content package is generated.
            </p>
          </div>

          <div className="space-y-3" aria-hidden="true">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="animate-pulse rounded-md border border-border bg-surface-elevated p-4 space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded-sm bg-surface-hover" />
                  <div className="h-4 w-3/4 rounded bg-surface-hover" />
                </div>
                <div className="flex gap-2 pl-9">
                  <div className="h-4 w-20 rounded bg-surface-hover" />
                  <div className="h-4 w-24 rounded bg-surface-hover" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error State */}
      {status === 'error' && !result && (
        <div
          role="alert"
          className="flex flex-1 flex-col items-center justify-center rounded-md border border-danger/30 bg-danger/[0.04] p-8 text-center"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-md border border-danger/30 bg-danger/10 text-danger">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-display text-base font-semibold text-foreground">
            Unable to generate content
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-foreground-secondary">
            {errorMessage || 'An unexpected error occurred. Please try again.'}
          </p>
          <Button type="button" className="mt-5" onClick={onRegenerateAll}>
            <RefreshCw className="h-4 w-4" />
            <span>Try again</span>
          </Button>
        </div>
      )}

      {/* Empty State */}
      {status !== 'generating' && !result && status !== 'error' && (
        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-border bg-surface-elevated text-foreground">
            <ButterflyMark size={36} />
          </div>
          <h3 className="mt-5 font-display text-xl font-semibold text-foreground">
            Your next great idea starts here.
          </h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-foreground-secondary">
            Enter a video topic and generate your first content package.
          </p>
          <div className="mt-6 grid w-full max-w-md grid-cols-2 gap-2.5 text-left text-xs text-foreground-muted sm:grid-cols-3">
            {[
              'Title variations',
              'Studio description',
              'Categorized hashtags',
              'YouTube tags',
              'Opening hooks',
              'Thumbnail concepts',
            ].map((feature) => (
              <div
                key={feature}
                className="rounded-sm border border-border bg-surface-elevated/60 px-3 py-2"
              >
                {feature}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error banner if regenerating over existing result */}
      {status === 'error' && result && errorMessage && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-sm border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs text-danger"
        >
          <span>{errorMessage}</span>
          <Button type="button" size="sm" variant="ghost" onClick={onRegenerateAll}>
            Retry
          </Button>
        </div>
      )}

      {/* Results Tabbed Workspace */}
      {status !== 'generating' && result && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
          <TabsList aria-label="Generated content sections">
            <TabsTrigger value="titles">
              Titles
              {result.titles.length > 0 && (
                <span className="ml-1 rounded bg-surface-hover px-1.5 py-0.2 text-[10px] tabular-nums">
                  {result.titles.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="description">Description</TabsTrigger>
            <TabsTrigger value="hashtags">
              Hashtags
              {result.hashtags.length > 0 && (
                <span className="ml-1 rounded bg-surface-hover px-1.5 py-0.2 text-[10px] tabular-nums">
                  {result.hashtags.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="tags">
              Tags
              {result.tags.length > 0 && (
                <span className="ml-1 rounded bg-surface-hover px-1.5 py-0.2 text-[10px] tabular-nums">
                  {result.tags.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="hooks">
              Hooks
              {result.hooks.length > 0 && (
                <span className="ml-1 rounded bg-surface-hover px-1.5 py-0.2 text-[10px] tabular-nums">
                  {result.hooks.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="thumbnail_ideas">Thumbnail Ideas</TabsTrigger>
            <TabsTrigger value="pinned_comments">Pinned Comment</TabsTrigger>
          </TabsList>

          <TabsContent value="titles">
            <TitlesTab
              titles={result.titles}
              preferredIndex={preferredTitleIndex}
              favouriteIndices={favouriteTitleIndices}
              regeneratingIndex={regenTitleIdx}
              onEditTitle={(idx, nextText) =>
                updateResult((prev) => ({
                  ...prev,
                  titles: prev.titles.map((t, i) =>
                    i === idx ? { ...t, text: nextText } : t,
                  ),
                }))
              }
              onToggleFavourite={(idx) => void toggleFavouriteTitle(idx)}
              onSetPreferred={setPreferredTitleIndex}
              onRegenerateTitle={handleRegenerateTitle}
              onGenerateMissing={() => onGenerateSpecificSection('titles')}
            />
          </TabsContent>

          <TabsContent value="description">
            <DescriptionTab
              description={result.description}
              descriptions={result.descriptions}
              originalDescription={originalDescription}
              isRegenerating={regenSection === 'description'}
              onChangeDescription={(next) =>
                updateResult((prev) => ({ ...prev, description: next }))
              }
              onResetDescription={resetDescriptionToOriginal}
              onRegenerateDescription={handleRegenerateDescription}
              onSave={() => void handleSave()}
              onGenerateMissing={() => onGenerateSpecificSection('description')}
            />
          </TabsContent>

          <TabsContent value="hashtags">
            <HashtagsTab
              hashtags={result.hashtags}
              isRegenerating={regenSection === 'hashtags'}
              onUpdateHashtags={(next) =>
                updateResult((prev) => ({ ...prev, hashtags: next }))
              }
              onRegenerateHashtags={() => handleRegenerateListSection('hashtags')}
              onGenerateMissing={() => onGenerateSpecificSection('hashtags')}
            />
          </TabsContent>

          <TabsContent value="tags">
            <TagsTab
              tags={result.tags}
              isRegenerating={regenSection === 'tags'}
              onUpdateTags={(next) =>
                updateResult((prev) => ({ ...prev, tags: next }))
              }
              onRegenerateTags={() => handleRegenerateListSection('tags')}
              onGenerateMissing={() => onGenerateSpecificSection('tags')}
            />
          </TabsContent>

          <TabsContent value="hooks">
            <HooksTab
              hooks={result.hooks}
              regeneratingIndex={regenHookIdx}
              onEditHook={(idx, next) =>
                updateResult((prev) => ({
                  ...prev,
                  hooks: prev.hooks.map((h, i) => (i === idx ? next : h)),
                }))
              }
              onRegenerateHook={(idx) => void handleRegenerateSingleLine('hook', idx)}
              onGenerateMissing={() => onGenerateSpecificSection('hooks')}
            />
          </TabsContent>

          <TabsContent value="thumbnail_ideas">
            <ThumbnailIdeasTab
              ideas={result.thumbnail_ideas}
              isRegenerating={regenSection === 'thumbnail_idea'}
              onRegenerateIdeas={() => handleRegenerateListSection('thumbnail_idea')}
              onGenerateMissing={() => onGenerateSpecificSection('thumbnail_ideas')}
            />
          </TabsContent>

          <TabsContent value="pinned_comments">
            <PinnedCommentTab
              comments={result.pinned_comments}
              regeneratingIndex={regenCommentIdx}
              onEditComment={(idx, next) =>
                updateResult((prev) => ({
                  ...prev,
                  pinned_comments: prev.pinned_comments.map((c, i) =>
                    i === idx ? next : c,
                  ),
                }))
              }
              onRegenerateComment={(idx) =>
                void handleRegenerateSingleLine('pinned_comment', idx)
              }
              onGenerateMissing={() => onGenerateSpecificSection('pinned_comments')}
            />
          </TabsContent>
        </Tabs>
      )}
    </section>
  );
};
