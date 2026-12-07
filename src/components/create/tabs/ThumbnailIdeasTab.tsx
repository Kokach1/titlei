import React from 'react';
import { Copy, Palette, Layout, Type, RefreshCw, Loader2 } from 'lucide-react';
import type { ThumbnailIdea } from '../../../../shared/schemas';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { copyToClipboard } from '@/lib/utils';
import { toast } from '@/stores/useToastStore';

interface ThumbnailIdeasTabProps {
  ideas: ThumbnailIdea[];
  isRegenerating: boolean;
  onRegenerateIdeas: () => void;
  onGenerateMissing?: () => void;
}

export const ThumbnailIdeasTab: React.FC<ThumbnailIdeasTabProps> = ({
  ideas,
  isRegenerating,
  onRegenerateIdeas,
  onGenerateMissing,
}) => {
  if (ideas.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-elevated/50 p-8 text-center">
        <p className="font-medium text-foreground">
          No thumbnail concepts generated for this mode.
        </p>
        <p className="mt-1 text-xs text-foreground-secondary">
          Generate visual composition, overlay text, and color direction ideas.
        </p>
        {onGenerateMissing && (
          <Button type="button" size="sm" className="mt-4" onClick={onGenerateMissing}>
            Generate Thumbnail Ideas
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-foreground-secondary">
          {ideas.length} visual thumbnail concepts
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRegenerateIdeas}
          disabled={isRegenerating}
        >
          {isRegenerating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          <span>Regenerate ideas</span>
        </Button>
      </div>

      <div className="space-y-3">
        {ideas.map((idea, idx) => (
          <article
            key={idx}
            className="rounded-md border border-border bg-surface-elevated p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground-muted">
                    Concept {idx + 1}
                  </span>
                  <Badge variant="primary" className="gap-1">
                    <Type className="h-3 w-3" />
                    {idea.text}
                  </Badge>
                </div>
                <p className="text-sm font-medium leading-snug text-foreground">
                  {idea.concept}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Copy thumbnail concept ${idx + 1}`}
                onClick={async () => {
                  const summary = `Thumbnail Text: ${idea.text}\nConcept: ${idea.concept}\nComposition: ${idea.composition}\nColors: ${idea.colors}`;
                  if (await copyToClipboard(summary)) {
                    toast('Thumbnail concept copied', { variant: 'success' });
                  }
                }}
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
              <div className="rounded-sm border border-border bg-surface p-3">
                <p className="mb-1 flex items-center gap-1.5 font-medium text-foreground-secondary">
                  <Layout className="h-3.5 w-3.5 text-primary" />
                  Visual composition
                </p>
                <p className="leading-relaxed text-foreground">{idea.composition}</p>
              </div>
              <div className="rounded-sm border border-border bg-surface p-3">
                <p className="mb-1 flex items-center gap-1.5 font-medium text-foreground-secondary">
                  <Palette className="h-3.5 w-3.5 text-secondary" />
                  Color direction
                </p>
                <p className="leading-relaxed text-foreground">{idea.colors}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
