import React, { useState } from 'react';
import {
  Copy,
  Pencil,
  Star,
  MoreVertical,
  RefreshCw,
  Check,
  X,
  Pin,
  Info,
  Loader2,
} from 'lucide-react';
import type { TitleItem } from '../../../../shared/schemas';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/Tooltip';
import { cn, copyToClipboard } from '@/lib/utils';
import { toast } from '@/stores/useToastStore';

interface TitlesTabProps {
  titles: TitleItem[];
  preferredIndex: number | null;
  favouriteIndices: number[];
  regeneratingIndex: number | null;
  onEditTitle: (index: number, nextText: string) => void;
  onToggleFavourite: (index: number) => void;
  onSetPreferred: (index: number | null) => void;
  onRegenerateTitle: (index: number, instruction?: string) => void;
  onGenerateMissing?: () => void;
}

export const TitlesTab: React.FC<TitlesTabProps> = ({
  titles,
  preferredIndex,
  favouriteIndices,
  regeneratingIndex,
  onEditTitle,
  onToggleFavourite,
  onSetPreferred,
  onRegenerateTitle,
  onGenerateMissing,
}) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftText, setDraftText] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (titles.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-elevated/50 p-8 text-center">
        <p className="font-medium text-foreground">No titles generated for this mode.</p>
        <p className="mt-1 text-xs text-foreground-secondary">
          Generate a title set for this video topic whenever you need it.
        </p>
        {onGenerateMissing && (
          <Button type="button" size="sm" className="mt-4" onClick={onGenerateMissing}>
            Generate Titles
          </Button>
        )}
      </div>
    );
  }

  const handleCopy = async (text: string, idx: number) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedIndex(idx);
      toast('Title copied to clipboard', { variant: 'success' });
      window.setTimeout(() => setCopiedIndex(null), 1600);
    }
  };

  const startEdit = (idx: number, current: string) => {
    setEditingIndex(idx);
    setDraftText(current);
  };

  const commitEdit = (idx: number) => {
    const clean = draftText.trim();
    if (clean.length >= 2) {
      onEditTitle(idx, clean);
      toast('Title updated');
    }
    setEditingIndex(null);
  };

  const scoreVariant = (score: number) => {
    if (score >= 85) return 'success';
    if (score >= 70) return 'primary';
    return 'warning';
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-secondary">
        <span>{titles.length} title variations</span>
        <span className="inline-flex items-center gap-1 text-foreground-muted">
          <Info className="h-3.5 w-3.5" />
          Scores reflect AI writing quality heuristics, not YouTube CTR predictions.
        </span>
      </div>

      <div className="space-y-2.5">
        {titles.map((title, idx) => {
          const isEditing = editingIndex === idx;
          const isPreferred = preferredIndex === idx;
          const isFavourite = favouriteIndices.includes(idx);
          const isRegenerating = regeneratingIndex === idx;
          const charLen = title.text.length;

          return (
            <article
              key={`${idx}-${title.text.slice(0, 16)}`}
              className={cn(
                'group rounded-md border bg-surface-elevated p-4 transition-colors duration-fast',
                isPreferred
                  ? 'border-primary/60 bg-primary/[0.04]'
                  : 'border-border hover:border-border/80 hover:bg-surface-hover/50',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-xs font-semibold tabular-nums text-foreground-secondary">
                    {idx + 1}
                  </span>

                  <div className="min-w-0 flex-1 space-y-2">
                    {isEditing ? (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <Input
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitEdit(idx);
                            } else if (e.key === 'Escape') {
                              setEditingIndex(null);
                            }
                          }}
                          maxLength={180}
                          autoFocus
                          aria-label={`Edit title ${idx + 1}`}
                        />
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => commitEdit(idx)}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Save
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingIndex(null)}
                          >
                            <X className="h-3.5 w-3.5" />
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[15px] lg:text-base font-medium leading-snug text-foreground break-words">
                        {isRegenerating ? (
                          <span className="inline-flex items-center gap-2 text-foreground-secondary">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            Rewriting title...
                          </span>
                        ) : (
                          title.text
                        )}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">{title.style}</Badge>

                      <span
                        className={cn(
                          'text-xs tabular-nums',
                          charLen <= 60
                            ? 'text-foreground-secondary'
                            : charLen <= 75
                              ? 'text-warning'
                              : 'text-foreground-muted',
                        )}
                      >
                        {charLen} chars{charLen <= 60 ? ' · mobile-friendly' : ''}
                      </span>

                      <Tooltip delayDuration={150}>
                        <TooltipTrigger asChild>
                          <span className="inline-flex cursor-help">
                            <Badge variant={scoreVariant(title.quality_score)}>
                              Quality {title.quality_score}/100
                            </Badge>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="font-medium">Writing Quality Heuristic</p>
                          <p className="mt-1 text-foreground-secondary">
                            {title.reasoning}
                          </p>
                        </TooltipContent>
                      </Tooltip>

                      {isPreferred && (
                        <Badge variant="primary">
                          <Pin className="h-3 w-3" />
                          Preferred
                        </Badge>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-foreground-muted">
                      {title.reasoning}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleCopy(title.text, idx)}
                    aria-label={`Copy title ${idx + 1}`}
                    disabled={isRegenerating}
                  >
                    {copiedIndex === idx ? (
                      <Check className="h-4 w-4 text-success" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onToggleFavourite(idx)}
                    aria-label={
                      isFavourite
                        ? `Remove title ${idx + 1} from favourites`
                        : `Favourite title ${idx + 1}`
                    }
                    aria-pressed={isFavourite}
                    className={cn(
                      'sm:opacity-75 sm:group-hover:opacity-100 focus-visible:opacity-100',
                      isFavourite && 'opacity-100 text-warning',
                    )}
                  >
                    <Star
                      className={cn('h-4 w-4', isFavourite && 'fill-warning text-warning')}
                    />
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => startEdit(idx, title.text)}
                    aria-label={`Edit title ${idx + 1}`}
                    disabled={isRegenerating}
                    className="sm:opacity-70 sm:group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`More actions for title ${idx + 1}`}
                        disabled={isRegenerating}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onSelect={() => onSetPreferred(isPreferred ? null : idx)}
                      >
                        <Pin className="h-4 w-4 text-primary" />
                        <span>
                          {isPreferred ? 'Unset preferred title' : 'Use as preferred title'}
                        </span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => onRegenerateTitle(idx)}>
                        <RefreshCw className="h-4 w-4 text-foreground-muted" />
                        <span>Regenerate title</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() =>
                          onRegenerateTitle(idx, 'Make it shorter and punchier under 55 characters')
                        }
                      >
                        <RefreshCw className="h-4 w-4 text-foreground-muted" />
                        <span>Make shorter</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() =>
                          onRegenerateTitle(idx, 'Use a stronger curiosity-driven angle without clickbait')
                        }
                      >
                        <RefreshCw className="h-4 w-4 text-foreground-muted" />
                        <span>More curiosity-driven</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() =>
                          onRegenerateTitle(idx, 'Optimize for clear YouTube search intent')
                        }
                      >
                        <RefreshCw className="h-4 w-4 text-foreground-muted" />
                        <span>More SEO-focused</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
