import React, { useState } from 'react';
import { Copy, Pencil, RefreshCw, Check, X, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { copyToClipboard } from '@/lib/utils';
import { toast } from '@/stores/useToastStore';

const COMMENT_LABELS = ['Engagement Question', 'Discussion Starter', 'Call to Action'];

interface PinnedCommentTabProps {
  comments: string[];
  regeneratingIndex: number | null;
  onEditComment: (index: number, next: string) => void;
  onRegenerateComment: (index: number) => void;
  onGenerateMissing?: () => void;
}

export const PinnedCommentTab: React.FC<PinnedCommentTabProps> = ({
  comments,
  regeneratingIndex,
  onEditComment,
  onRegenerateComment,
  onGenerateMissing,
}) => {
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [draft, setDraft] = useState('');

  if (comments.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-elevated/50 p-8 text-center">
        <p className="font-medium text-foreground">
          No pinned comments generated for this mode.
        </p>
        <p className="mt-1 text-xs text-foreground-secondary">
          Generate thoughtful community prompts to pin below your video.
        </p>
        {onGenerateMissing && (
          <Button type="button" size="sm" className="mt-4" onClick={onGenerateMissing}>
            Generate Pinned Comments
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-foreground-secondary">
        Natural community prompts ready to pin in your YouTube comments.
      </p>

      {comments.map((comment, idx) => {
        const isEditing = editingIdx === idx;
        const isRegen = regeneratingIndex === idx;
        const label = COMMENT_LABELS[idx] ?? `Option ${idx + 1}`;

        return (
          <article
            key={idx}
            className="rounded-md border border-border bg-surface-elevated p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <Badge variant="default">{label}</Badge>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Copy pinned comment ${idx + 1}`}
                  onClick={async () => {
                    if (await copyToClipboard(comment)) {
                      toast('Pinned comment copied', { variant: 'success' });
                    }
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit pinned comment ${idx + 1}`}
                  onClick={() => {
                    setEditingIdx(idx);
                    setDraft(comment);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Regenerate pinned comment ${idx + 1}`}
                  disabled={isRegen}
                  onClick={() => onRegenerateComment(idx)}
                >
                  {isRegen ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            </div>

            {isEditing ? (
              <div className="space-y-2">
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  className="min-h-[76px]"
                  autoFocus
                />
                <div className="flex justify-end gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingIdx(null)}
                  >
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (draft.trim()) {
                        onEditComment(idx, draft.trim());
                        toast('Pinned comment updated');
                      }
                      setEditingIdx(null);
                    }}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-foreground">{comment}</p>
            )}
          </article>
        );
      })}
    </div>
  );
};
