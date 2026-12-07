import React, { useState } from 'react';
import {
  Sparkles,
  X,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  BookmarkPlus,
  Loader2,
  Plus,
} from 'lucide-react';
import {
  CATEGORIES,
  CUSTOM_SECTIONS,
  GENERATION_MODES,
  LANGUAGES,
  TARGET_AUDIENCES,
  TONES,
  VIDEO_FORMATS,
  type Category,
  type CustomSection,
  type GenerationMode,
  type Language,
  type TargetAudience,
  type Tone,
  type VideoFormat,
} from '../../../shared/schemas';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { cn } from '@/lib/utils';
import { useStudioStore } from '@/stores/useStudioStore';
import { toast } from '@/stores/useToastStore';

interface InputPanelProps {
  onGenerate: () => void;
}

const SECTION_LABELS: Record<CustomSection, string> = {
  titles: 'Titles',
  description: 'Description',
  hashtags: 'Hashtags',
  tags: 'YouTube Tags',
  hooks: 'Opening Hooks',
  thumbnail_ideas: 'Thumbnail Ideas',
  pinned_comments: 'Pinned Comment',
};

export const InputPanel: React.FC<InputPanelProps> = ({ onGenerate }) => {
  const input = useStudioStore((s) => s.input);
  const status = useStudioStore((s) => s.status);
  const setInput = useStudioStore((s) => s.setInput);
  const resetInput = useStudioStore((s) => s.resetInput);
  const createOrUpdateTemplate = useStudioStore((s) => s.createOrUpdateTemplate);

  const [keywordDraft, setKeywordDraft] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [topicTouched, setTopicTouched] = useState(false);
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');

  const isGenerating = status === 'generating';
  const trimmedTopic = input.topic.trim();
  const topicTooShort = trimmedTopic.length > 0 && trimmedTopic.length < 5;
  const topicTooLong = input.topic.length > 2000;
  const contextTooLong = input.context.length > 5000;
  const isTopicValid = trimmedTopic.length >= 5 && !topicTooLong && !contextTooLong;

  const handleAddKeyword = () => {
    const clean = keywordDraft.trim();
    if (!clean) return;
    if (input.keywords.length >= 15) {
      toast('Keyword limit reached', {
        description: 'You can add up to 15 target keywords.',
        variant: 'warning',
      });
      return;
    }
    const exists = input.keywords.some(
      (k) => k.toLowerCase() === clean.toLowerCase(),
    );
    if (exists) {
      setKeywordDraft('');
      return;
    }
    setInput({ keywords: [...input.keywords, clean.slice(0, 60)] });
    setKeywordDraft('');
  };

  const handleRemoveKeyword = (keyword: string) => {
    setInput({ keywords: input.keywords.filter((k) => k !== keyword) });
  };

  const handleToggleCustomSection = (section: CustomSection) => {
    const exists = input.customSections.includes(section);
    if (exists && input.customSections.length === 1) {
      toast('Keep at least one section selected', { variant: 'warning' });
      return;
    }
    setInput({
      customSections: exists
        ? input.customSections.filter((s) => s !== section)
        : [...input.customSections, section],
    });
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateName.trim()) {
      toast('Template name required', { variant: 'warning' });
      return;
    }
    await createOrUpdateTemplate(
      templateName,
      templateDesc || `${input.category} · ${input.format} · ${input.tone}`,
      {
        category: input.category,
        audience: input.audience,
        language: input.language,
        tone: input.tone,
        format: input.format,
        keywords: [...input.keywords],
        mode: input.mode,
        customSections: [...input.customSections],
        titleCount: input.titleCount,
        descriptionCount: input.descriptionCount,
        hashtagCount: input.hashtagCount,
      },
    );
    setTemplateDialogOpen(false);
    setTemplateName('');
    setTemplateDesc('');
    toast('Template saved', {
      description: 'You can load it anytime from the Templates page.',
      variant: 'success',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTopicTouched(true);
    if (!isTopicValid || isGenerating) return;
    onGenerate();
  };

  return (
    <section
      aria-labelledby="input-panel-heading"
      className="rounded-md border border-border bg-surface p-5 sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2
            id="input-panel-heading"
            className="font-display text-lg font-semibold text-foreground"
          >
            Your video idea
          </h2>
          <p className="mt-0.5 text-xs text-foreground-secondary">
            Describe your video and tailor the creative direction.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Topic Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="topic-input"
              className="text-sm font-medium text-foreground"
            >
              What is your video about? <span className="text-primary">*</span>
            </label>
            <div className="flex items-center gap-2">
              {input.topic.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setInput({ topic: '' });
                    setTopicTouched(false);
                  }}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                  Clear
                </button>
              )}
              <span
                className={cn(
                  'text-xs tabular-nums',
                  topicTooLong ? 'text-danger' : 'text-foreground-muted',
                )}
              >
                {input.topic.length}/2000
              </span>
            </div>
          </div>

          <Textarea
            id="topic-input"
            autoResize
            required
            maxLength={2000}
            value={input.topic}
            onChange={(e) => setInput({ topic: e.target.value })}
            onBlur={() => setTopicTouched(true)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && isTopicValid && !isGenerating) {
                e.preventDefault();
                onGenerate();
              }
            }}
            placeholder="Example: How artificial intelligence is changing the future of education..."
            aria-invalid={(topicTouched && !isTopicValid) || topicTooLong}
            aria-describedby="topic-helper"
            className="min-h-[104px]"
          />

          <div id="topic-helper" className="min-h-[16px]">
            {topicTooLong ? (
              <p className="text-xs text-danger">
                Topic cannot exceed 2,000 characters.
              </p>
            ) : topicTooShort || (topicTouched && trimmedTopic.length === 0) ? (
              <p className="text-xs text-danger">
                Please enter at least 5 characters to describe your video idea.
              </p>
            ) : (
              <p className="text-xs text-foreground-muted">
                Tip: Include the core angle or takeaway. Press Ctrl/Cmd + Enter to generate.
              </p>
            )}
          </div>
        </div>

        {/* Additional Context */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="context-input"
              className="text-sm font-medium text-foreground"
            >
              Additional context{' '}
              <span className="font-normal text-foreground-muted">(Optional)</span>
            </label>
            <span
              className={cn(
                'text-xs tabular-nums',
                contextTooLong ? 'text-danger' : 'text-foreground-muted',
              )}
            >
              {input.context.length}/5000
            </span>
          </div>
          <Textarea
            id="context-input"
            autoResize
            maxLength={5000}
            value={input.context}
            onChange={(e) => setInput({ context: e.target.value })}
            placeholder="Describe what your video covers, important points or unique perspectives."
            className="min-h-[84px]"
          />
        </div>

        {/* Configuration 2-Column Grid */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="select-category" className="text-xs font-medium text-foreground-secondary">
              Category
            </label>
            <Select
              value={input.category}
              onValueChange={(val) => setInput({ category: val as Category })}
            >
              <SelectTrigger id="select-category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="select-audience" className="text-xs font-medium text-foreground-secondary">
              Target Audience
            </label>
            <Select
              value={input.audience}
              onValueChange={(val) => setInput({ audience: val as TargetAudience })}
            >
              <SelectTrigger id="select-audience">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TARGET_AUDIENCES.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="select-language" className="text-xs font-medium text-foreground-secondary">
              Language
            </label>
            <Select
              value={input.language}
              onValueChange={(val) => setInput({ language: val as Language })}
            >
              <SelectTrigger id="select-language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="select-tone" className="text-xs font-medium text-foreground-secondary">
              Tone
            </label>
            <Select
              value={input.tone}
              onValueChange={(val) => setInput({ tone: val as Tone })}
            >
              <SelectTrigger id="select-tone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TONES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="select-format" className="text-xs font-medium text-foreground-secondary">
              Video Format
            </label>
            <Select
              value={input.format}
              onValueChange={(val) => setInput({ format: val as VideoFormat })}
            >
              <SelectTrigger id="select-format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VIDEO_FORMATS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Target Keywords Tag Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="keywords-input" className="text-sm font-medium text-foreground">
              Target keywords
            </label>
            <span className="text-xs tabular-nums text-foreground-muted">
              {input.keywords.length}/15
            </span>
          </div>

          <div className="flex gap-2">
            <Input
              id="keywords-input"
              value={keywordDraft}
              onChange={(e) => setKeywordDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  handleAddKeyword();
                }
              }}
              placeholder="Add keywords and press Enter"
              maxLength={60}
            />
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={handleAddKeyword}
              aria-label="Add keyword"
              disabled={!keywordDraft.trim() || input.keywords.length >= 15}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {input.keywords.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1" role="list" aria-label="Selected keywords">
              {input.keywords.map((kw) => (
                <span
                  key={kw}
                  role="listitem"
                  className="inline-flex items-center gap-1 rounded-sm border border-border bg-surface-elevated px-2.5 py-1 text-xs text-foreground"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveKeyword(kw)}
                    aria-label={`Remove keyword ${kw}`}
                    className="rounded-sm p-0.5 text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Generation Mode Segmented Control */}
        <div className="space-y-2">
          <span className="block text-sm font-medium text-foreground">
            What do you want to generate?
          </span>
          <div
            role="radiogroup"
            aria-label="Generation mode"
            className="grid grid-cols-2 gap-1.5 rounded-sm border border-border bg-surface-elevated p-1 sm:grid-cols-3"
          >
            {GENERATION_MODES.map((mode) => {
              const active = input.mode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setInput({ mode: mode as GenerationMode })}
                  className={cn(
                    'rounded-[6px] px-2.5 py-1.5 text-xs font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-foreground-secondary hover:bg-surface-hover hover:text-foreground',
                  )}
                >
                  {mode}
                </button>
              );
            })}
          </div>

          {input.mode === 'Custom' && (
            <div className="rounded-sm border border-border bg-surface-elevated p-3">
              <p className="mb-2 text-xs font-medium text-foreground-secondary">
                Select sections to include:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CUSTOM_SECTIONS.map((sec) => {
                  const selected = input.customSections.includes(sec);
                  return (
                    <button
                      key={sec}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleToggleCustomSection(sec)}
                      className={cn(
                        'rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors',
                        selected
                          ? 'border-primary/40 bg-primary/15 text-primary'
                          : 'border-border bg-surface text-foreground-secondary hover:text-foreground',
                      )}
                    >
                      {SECTION_LABELS[sec]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Collapsible Advanced Options */}
        <div className="rounded-sm border border-border bg-surface-elevated">
          <button
            type="button"
            onClick={() => setAdvancedOpen((prev) => !prev)}
            aria-expanded={advancedOpen}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-foreground-secondary transition-colors hover:text-foreground"
          >
            <span>Advanced options</span>
            {advancedOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {advancedOpen && (
            <div className="space-y-4 border-t border-border p-3.5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-foreground-secondary">Number of titles</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {input.titleCount}
                  </span>
                </div>
                <Slider
                  min={5}
                  max={15}
                  step={1}
                  value={[input.titleCount]}
                  onValueChange={([val]) => setInput({ titleCount: val })}
                  aria-label="Number of titles"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-foreground-secondary">Number of descriptions</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {input.descriptionCount}
                  </span>
                </div>
                <Slider
                  min={1}
                  max={3}
                  step={1}
                  value={[input.descriptionCount]}
                  onValueChange={([val]) => setInput({ descriptionCount: val })}
                  aria-label="Number of descriptions"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-foreground-secondary">Number of hashtags</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {input.hashtagCount}
                  </span>
                </div>
                <Slider
                  min={5}
                  max={30}
                  step={1}
                  value={[input.hashtagCount]}
                  onValueChange={([val]) => setInput({ hashtagCount: val })}
                  aria-label="Number of hashtags"
                />
              </div>
            </div>
          )}
        </div>

        {/* Primary & Secondary Actions */}
        <div className="space-y-2.5 pt-1">
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={!isTopicValid || isGenerating}
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Creating your content...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Generate Content</span>
              </>
            )}
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isGenerating}
              onClick={() => {
                resetInput();
                setTopicTouched(false);
                toast('Form cleared');
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear all</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isGenerating}
              onClick={() => {
                setTemplateName(`${input.category} ${input.format}`);
                setTemplateDesc('');
                setTemplateDialogOpen(true);
              }}
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span>Save as template</span>
            </Button>
          </div>
        </div>
      </form>

      {/* Save as Template Dialog */}
      <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save as Content Template</DialogTitle>
            <DialogDescription>
              Save your current category, tone, format, keywords, and counts locally for one-click reuse.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTemplate} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="tpl-name" className="text-sm font-medium">
                Template name
              </label>
              <Input
                id="tpl-name"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="e.g., Weekly AI Deep Dive"
                required
                maxLength={60}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="tpl-desc" className="text-sm font-medium">
                Description <span className="text-foreground-muted font-normal">(Optional)</span>
              </label>
              <Input
                id="tpl-desc"
                value={templateDesc}
                onChange={(e) => setTemplateDesc(e.target.value)}
                placeholder="Short note about when to use this setup"
                maxLength={140}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTemplateDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save template</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
};
