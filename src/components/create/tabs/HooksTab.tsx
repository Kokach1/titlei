import React, { useState } from 'react';
import { Copy, Pencil, RefreshCw, Check, X, Loader2 } from 'lucide-react';
import { HOOK_TYPES } from '../../../../shared/schemas';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { copyToClipboard } from '@/lib/utils';
import { toast } from '@/stores/useToastStore';

interface HooksTabProps {
  hooks: string[];
  regeneratingIndex: number | null;
  onEditHook: (index: number, next: string) => void;
  onRegenerateHook: (index: number) => void;
  onGenerateMissing?: () => void;
}

export const HooksTab: React.FC<HooksTabProps> = ({
  hooks,
  regeneratingIndex,
  onEditHook,
  onRegenerateHook,
  onGenerateMissing,
}) => {
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [draft, setDraft] = useState('');

  if (hooks.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-elevated/50 p-8 text-center">
        <p className="font-medium text-foreground">No hooks generated for this mode.</p>
        <p className="mt-1 text-xs text-foreground-secondary">
          Generate spoken opening hooks tailored to your video format and audience.
        </p>
        {onGenerateMissing && (
          <Button type="button" size="sm" className="mt-4" onClick={onGenerateMissing}>
            Generate Opening Hooks
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-foreground-secondary">
        Spoken opening lines designed to hold viewer attention in the first 15 seconds.
      </p>

      {hooks.map((hook, idx) => {
        const isEditing = editingIdx === idx;
        const isRegen = regeneratingIndex === idx;
        const typeLabel = HOOK_TYPES[idx % HOOK_TYPES.length];

        return (
          <article
            key={idx}
            className="rounded-md border border-border bg-surface-elevated p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold tabular-nums text-foreground-muted">
                  Hook {idx + 1}
                </span>
                <Badge variant="secondary">{typeLabel}</Badge>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Copy hook ${idx + 1}`}
                  onClick={async () => {
                    if (await copyToClipboard(hook)) {
                      toast('Hook copied', { variant: 'success' });
                    }
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit hook ${idx + 1}`}
                  onClick={() => {
                    setEditingIdx(idx);
                    setDraft(hook);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Regenerate hook ${idx + 1}`}
                  disabled={isRegen}
                  onClick={() => onRegenerateHook(idx)}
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
                        onEditHook(idx, draft.trim());
                        toast('Hook updated');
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
              <p className="text-sm leading-relaxed text-foreground">{hook}</p>
            )}
          </article>
        );
      })}
    </div>
  );
};
