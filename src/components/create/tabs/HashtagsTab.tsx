import React, { useState } from 'react';
import { Copy, Plus, X, Check, RefreshCw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { copyToClipboard } from '@/lib/utils';
import { toast } from '@/stores/useToastStore';

interface HashtagsTabProps {
  hashtags: string[];
  isRegenerating: boolean;
  onUpdateHashtags: (next: string[]) => void;
  onRegenerateHashtags: () => void;
  onGenerateMissing?: () => void;
}

export const HashtagsTab: React.FC<HashtagsTabProps> = ({
  hashtags,
  isRegenerating,
  onUpdateHashtags,
  onRegenerateHashtags,
  onGenerateMissing,
}) => {
  const [customTag, setCustomTag] = useState('');
  const [copiedAll, setCopiedAll] = useState(false);

  if (hashtags.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-elevated/50 p-8 text-center">
        <p className="font-medium text-foreground">No hashtags generated for this mode.</p>
        <p className="mt-1 text-xs text-foreground-secondary">
          Generate relevant broad, niche, and topic-specific hashtags.
        </p>
        {onGenerateMissing && (
          <Button type="button" size="sm" className="mt-4" onClick={onGenerateMissing}>
            Generate Hashtags
          </Button>
        )}
      </div>
    );
  }

  const formatTag = (raw: string) => {
    const clean = raw.trim().replace(/^#+/, '').replace(/\s+/g, '');
    return clean ? `#${clean}` : '';
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = formatTag(customTag);
    if (!formatted) return;
    if (hashtags.some((h) => h.toLowerCase() === formatted.toLowerCase())) {
      toast('Hashtag already exists', { variant: 'warning' });
      setCustomTag('');
      return;
    }
    onUpdateHashtags([...hashtags, formatted]);
    setCustomTag('');
  };

  const handleRemove = (tag: string) => {
    onUpdateHashtags(hashtags.filter((h) => h !== tag));
  };

  const handleCopySingle = async (tag: string) => {
    const ok = await copyToClipboard(tag);
    if (ok) toast(`Copied ${tag}`, { variant: 'success' });
  };

  const handleCopyAll = async () => {
    const ok = await copyToClipboard(hashtags.join(' '));
    if (ok) {
      setCopiedAll(true);
      toast('All hashtags copied', { variant: 'success' });
      window.setTimeout(() => setCopiedAll(false), 1600);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-foreground-secondary">
          {hashtags.length} hashtags · Click any hashtag to copy
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRegenerateHashtags}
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
        {hashtags.map((tag) => (
          <div
            key={tag}
            className="inline-flex items-center rounded-sm border border-border bg-surface text-xs font-medium text-foreground transition-colors hover:border-primary/40"
          >
            <button
              type="button"
              onClick={() => handleCopySingle(tag)}
              className="px-2.5 py-1.5 text-left hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-l-sm"
              title={`Copy ${tag}`}
            >
              {tag}
            </button>
            <button
              type="button"
              onClick={() => handleRemove(tag)}
              aria-label={`Remove ${tag}`}
              className="border-l border-border px-1.5 py-1.5 text-foreground-muted hover:bg-surface-hover hover:text-foreground rounded-r-sm"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <Input
          value={customTag}
          onChange={(e) => setCustomTag(e.target.value)}
          placeholder="Add custom hashtag (e.g. YouTubeTips)"
          maxLength={40}
          aria-label="Add custom hashtag"
        />
        <Button type="submit" variant="secondary" disabled={!customTag.trim()}>
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </Button>
      </form>
    </div>
  );
};
