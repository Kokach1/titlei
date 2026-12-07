import React, { useState } from 'react';
import { Copy, Plus, X, Check, RefreshCw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { copyToClipboard } from '@/lib/utils';
import { toast } from '@/stores/useToastStore';

interface TagsTabProps {
  tags: string[];
  isRegenerating: boolean;
  onUpdateTags: (next: string[]) => void;
  onRegenerateTags: () => void;
  onGenerateMissing?: () => void;
}

export const TagsTab: React.FC<TagsTabProps> = ({
  tags,
  isRegenerating,
  onUpdateTags,
  onRegenerateTags,
  onGenerateMissing,
}) => {
  const [customTag, setCustomTag] = useState('');
  const [copiedAll, setCopiedAll] = useState(false);

  if (tags.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-elevated/50 p-8 text-center">
        <p className="font-medium text-foreground">
          No YouTube tags generated for this mode.
        </p>
        <p className="mt-1 text-xs text-foreground-secondary">
          Generate primary keywords, related search phrases, and long-tail tags.
        </p>
        {onGenerateMissing && (
          <Button type="button" size="sm" className="mt-4" onClick={onGenerateMissing}>
            Generate Tags
          </Button>
        )}
      </div>
    );
  }

  const totalChars = tags.join(', ').length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customTag.trim();
    if (!clean) return;
    if (tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      toast('Tag already exists', { variant: 'warning' });
      setCustomTag('');
      return;
    }
    onUpdateTags([...tags, clean]);
    setCustomTag('');
  };

  const handleCopyAll = async () => {
    const ok = await copyToClipboard(tags.join(', '));
    if (ok) {
      setCopiedAll(true);
      toast('All YouTube tags copied', { variant: 'success' });
      window.setTimeout(() => setCopiedAll(false), 1600);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-foreground-secondary">
          {tags.length} tags · {totalChars}/500 YouTube tag characters
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRegenerateTags}
            disabled={isRegenerating}
          >
            {isRegenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>Regenerate</span>
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={handleCopyAll}>
            {copiedAll ? (
              <Check className="h-3.5 w-3.5 text-success" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedAll ? 'Copied all' : 'Copy all'}</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 rounded-md border border-border bg-surface-elevated p-4">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground"
          >
            <button
              type="button"
              onClick={async () => {
                if (await copyToClipboard(tag)) toast(`Copied "${tag}"`, { variant: 'success' });
              }}
              className="hover:text-primary"
            >
              {tag}
            </button>
            <button
              type="button"
              onClick={() => onUpdateTags(tags.filter((t) => t !== tag))}
              aria-label={`Remove tag ${tag}`}
              className="text-foreground-muted hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <Input
          value={customTag}
          onChange={(e) => setCustomTag(e.target.value)}
          placeholder="Add a custom search tag"
          maxLength={60}
          aria-label="Add custom tag"
        />
        <Button type="submit" variant="secondary" disabled={!customTag.trim()}>
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </Button>
      </form>
    </div>
  );
};
