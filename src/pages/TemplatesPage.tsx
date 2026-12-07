import React, { useState } from 'react';
import { Plus, Play, Pencil, Trash2, Lock } from 'lucide-react';
import {
  CATEGORIES,
  LANGUAGES,
  TARGET_AUDIENCES,
  TONES,
  VIDEO_FORMATS,
  type Category,
  type Language,
  type TargetAudience,
  type Tone,
  type VideoFormat,
} from '../../shared/schemas';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { PREDEFINED_TEMPLATES } from '@/data/predefinedTemplates';
import { useStudioStore } from '@/stores/useStudioStore';
import { toast } from '@/stores/useToastStore';
import type { TemplateItem } from '@/types/studio';

interface TemplateDraft {
  id?: string;
  name: string;
  description: string;
  category: Category;
  audience: TargetAudience;
  language: Language;
  tone: Tone;
  format: VideoFormat;
  keywordsText: string;
}

const EMPTY_DRAFT: TemplateDraft = {
  name: '',
  description: '',
  category: 'Technology',
  audience: 'General Audience',
  language: 'English',
  tone: 'Curiosity Driven',
  format: 'Explainer',
  keywordsText: '',
};

export const TemplatesPage: React.FC = () => {
  const customTemplates = useStudioStore((s) => s.customTemplates);
  const applyTemplate = useStudioStore((s) => s.applyTemplate);
  const createOrUpdateTemplate = useStudioStore((s) => s.createOrUpdateTemplate);
  const removeCustomTemplate = useStudioStore((s) => s.removeCustomTemplate);
  const navigate = useStudioStore((s) => s.navigate);

  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<TemplateDraft>(EMPTY_DRAFT);
  const [deleteTarget, setDeleteTarget] = useState<TemplateItem | null>(null);

  const handleLoad = (tpl: TemplateItem) => {
    applyTemplate(tpl);
    navigate('/');
    toast(`Loaded "${tpl.name}" template`, { variant: 'success' });
  };

  const openCreateModal = () => {
    setDraft(EMPTY_DRAFT);
    setEditorOpen(true);
  };

  const openEditModal = (tpl: TemplateItem) => {
    setDraft({
      id: tpl.id,
      name: tpl.name,
      description: tpl.description,
      category: tpl.config.category ?? 'Technology',
      audience: tpl.config.audience ?? 'General Audience',
      language: tpl.config.language ?? 'English',
      tone: tpl.config.tone ?? 'Curiosity Driven',
      format: tpl.config.format ?? 'Explainer',
      keywordsText: (tpl.config.keywords ?? []).join(', '),
    });
    setEditorOpen(true);
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      toast('Template name is required', { variant: 'warning' });
      return;
    }
    const keywords = draft.keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 15);

    await createOrUpdateTemplate(
      draft.name,
      draft.description || `${draft.category} · ${draft.format} · ${draft.tone}`,
      {
        category: draft.category,
        audience: draft.audience,
        language: draft.language,
        tone: draft.tone,
        format: draft.format,
        keywords,
      },
      draft.id,
    );
    setEditorOpen(false);
    toast(draft.id ? 'Template updated' : 'Template created', { variant: 'success' });
  };

  const renderTemplateCard = (tpl: TemplateItem) => (
    <article
      key={tpl.id}
      className="flex flex-col justify-between rounded-md border border-border bg-surface p-5"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-foreground">
            {tpl.name}
          </h3>
          {tpl.isPredefined ? (
            <Badge variant="default" className="shrink-0">
              <Lock className="h-3 w-3" />
              Preset
            </Badge>
          ) : (
            <Badge variant="primary" className="shrink-0">
              Custom
            </Badge>
          )}
        </div>

        <p className="text-sm leading-relaxed text-foreground-secondary">
          {tpl.description}
        </p>

        <div className="flex flex-wrap gap-1.5">
          {tpl.config.category && <Badge>{tpl.config.category}</Badge>}
          {tpl.config.format && <Badge>{tpl.config.format}</Badge>}
          {tpl.config.tone && <Badge>{tpl.config.tone}</Badge>}
          {tpl.config.audience && <Badge>{tpl.config.audience}</Badge>}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3.5">
        <Button type="button" size="sm" onClick={() => handleLoad(tpl)}>
          <Play className="h-3.5 w-3.5" />
          <span>Load template</span>
        </Button>

        {!tpl.isPredefined && (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={`Edit ${tpl.name}`}
              onClick={() => openEditModal(tpl)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={`Delete ${tpl.name}`}
              onClick={() => setDeleteTarget(tpl)}
              className="text-foreground-muted hover:text-danger"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </article>
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">
            Content Templates
          </h2>
          <p className="mt-1 text-sm text-foreground-secondary">
            Start faster with creator presets or save your own reusable studio configurations.
          </p>
        </div>

        <Button type="button" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          <span>Create custom template</span>
        </Button>
      </header>

      {/* Custom Templates */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-foreground">
            Your Custom Templates
          </h3>
          <span className="text-xs text-foreground-muted">
            {customTemplates.length} saved
          </span>
        </div>

        {customTemplates.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-surface p-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No custom templates yet
            </p>
            <p className="mt-1 text-xs text-foreground-secondary">
              Create one here or use &ldquo;Save as template&rdquo; directly inside the Create workspace.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {customTemplates.map(renderTemplateCard)}
          </div>
        )}
      </section>

      {/* Predefined Templates */}
      <section className="space-y-4">
        <h3 className="font-display text-lg font-semibold text-foreground">
          Creator Studio Presets
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PREDEFINED_TEMPLATES.map(renderTemplateCard)}
        </div>
      </section>

      {/* Create / Edit Dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {draft.id ? 'Edit Template' : 'Create Custom Template'}
            </DialogTitle>
            <DialogDescription>
              Configure default audience, language, tone, format, and keywords.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveDraft} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="t-name" className="text-sm font-medium">
                Name
              </label>
              <Input
                id="t-name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g., Malayalam Tech Review"
                required
                maxLength={60}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="t-desc" className="text-sm font-medium">
                Description
              </label>
              <Input
                id="t-desc"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Brief summary of this channel style"
                maxLength={160}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs text-foreground-secondary">Category</label>
                <Select
                  value={draft.category}
                  onValueChange={(v) => setDraft({ ...draft, category: v as Category })}
                >
                  <SelectTrigger>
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

              <div className="space-y-1">
                <label className="text-xs text-foreground-secondary">Audience</label>
                <Select
                  value={draft.audience}
                  onValueChange={(v) =>
                    setDraft({ ...draft, audience: v as TargetAudience })
                  }
                >
                  <SelectTrigger>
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

              <div className="space-y-1">
                <label className="text-xs text-foreground-secondary">Language</label>
                <Select
                  value={draft.language}
                  onValueChange={(v) => setDraft({ ...draft, language: v as Language })}
                >
                  <SelectTrigger>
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

              <div className="space-y-1">
                <label className="text-xs text-foreground-secondary">Tone</label>
                <Select
                  value={draft.tone}
                  onValueChange={(v) => setDraft({ ...draft, tone: v as Tone })}
                >
                  <SelectTrigger>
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

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs text-foreground-secondary">Format</label>
                <Select
                  value={draft.format}
                  onValueChange={(v) => setDraft({ ...draft, format: v as VideoFormat })}
                >
                  <SelectTrigger>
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

            <div className="space-y-1.5">
              <label htmlFor="t-keywords" className="text-sm font-medium">
                Default keywords (comma-separated)
              </label>
              <Input
                id="t-keywords"
                value={draft.keywordsText}
                onChange={(e) => setDraft({ ...draft, keywordsText: e.target.value })}
                placeholder="ai tools, review, tutorial"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save configuration</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Template Confirmation */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete custom template?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.name}&rdquo;? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={async () => {
                if (deleteTarget) {
                  await removeCustomTemplate(deleteTarget.id);
                  setDeleteTarget(null);
                  toast('Template deleted');
                }
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
