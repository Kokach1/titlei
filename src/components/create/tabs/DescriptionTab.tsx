import React, { useState } from 'react';
import { Copy, RefreshCw, RotateCcw, Save, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { cn, copyToClipboard } from '@/lib/utils';
import { toast } from '@/stores/useToastStore';

interface DescriptionTabProps {
  description: string;
  descriptions?: string[];
  originalDescription: string;
  isRegenerating: boolean;
  onChangeDescription: (next: string) => void;
  onResetDescription: () => void;
  onRegenerateDescription: () => void;
  onSave: () => void;
  onGenerateMissing?: () => void;
}

export const DescriptionTab: React.FC<DescriptionTabProps> = ({
  description,
  descriptions,
  originalDescription,
  isRegenerating,
  onChangeDescription,
  onResetDescription,
  onRegenerateDescription,
  onSave,
  onGenerateMissing,
}) => {
  const [copied, setCopied] = useState(false);
  const [activeVariant, setActiveVariant] = useState(0);

  if (!description) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-elevated/50 p-8 text-center">
        <p className="font-medium text-foreground">
          No description generated for this mode.
        </p>
        <p className="mt-1 text-xs text-foreground-secondary">
          Generate a structured, YouTube Studio-ready description for this idea.
        </p>
        {onGenerateMissing && (
          <Button type="button" size="sm" className="mt-4" onClick={onGenerateMissing}>
            Generate Description
          </Button>
        )}
      </div>
    );
  }

  const variants =
    descriptions && descriptions.length > 1
      ? [description, ...descriptions.slice(1)]
      : [description];

  const activeText = activeVariant === 0 ? description : variants[activeVariant] ?? description;

  const handleCopy = async () => {
    const ok = await copyToClipboard(activeText);
    if (ok) {
      setCopied(true);
      toast('Description copied to clipboard', { variant: 'success' });
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const hasChanges = description !== originalDescription;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {variants.length > 1 && (
            <div className="flex items-center gap-1 rounded-sm border border-border bg-surface-elevated p-0.5">
              {variants.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveVariant(i)}
                  className={cn(
                    'rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors',
                    activeVariant === i
                      ? 'bg-primary text-primary-foreground'
                      : 'text-foreground-secondary hover:text-foreground',
                  )}
                >
                  Option {i + 1}
                </button>
              ))}
            </div>
          )}
          <span className="text-xs tabular-nums text-foreground-muted">
            {activeText.length} / 5000 YouTube limit
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopy}
            disabled={isRegenerating}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-success" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRegenerateDescription}
            disabled={isRegenerating}
          >
            {isRegenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>Regenerate</span>
          </Button>

          {hasChanges && activeVariant === 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetDescription}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
          )}

          <Button type="button" variant="secondary" size="sm" onClick={onSave}>
            <Save className="h-3.5 w-3.5" />
            <span>Save</span>
          </Button>
        </div>
      </div>

      <Textarea
        value={activeText}
        onChange={(e) => {
          if (activeVariant === 0) {
            onChangeDescription(e.target.value);
          }
        }}
        readOnly={activeVariant !== 0}
        aria-label="Generated video description"
        className="min-h-[340px] font-sans text-sm leading-relaxed"
      />

      <p className="text-xs text-foreground-muted">
        You can edit this description directly before copying it into YouTube Studio. Any edits are preserved when saved.
      </p>
    </div>
  );
};
