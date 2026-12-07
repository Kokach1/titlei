import React, { useEffect, useState } from 'react';
import {
  Moon,
  Sun,
  Monitor,
  Trash2,
  Download,
  HardDrive,
  RotateCcw,
} from 'lucide-react';
import {
  CATEGORIES,
  GENERATION_MODES,
  LANGUAGES,
  TONES,
  VIDEO_FORMATS,
  type Category,
  type GenerationMode,
  type Language,
  type Tone,
  type VideoFormat,
} from '../../shared/schemas';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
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
import {
  clearAllIndexedDBData,
  getStorageMetrics,
  listCustomTemplates,
  listFavourites,
  listHistoryEntries,
  type LocalStorageMetrics,
} from '@/lib/storage';
import { downloadTextFile, cn } from '@/lib/utils';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useStudioStore } from '@/stores/useStudioStore';
import { toast } from '@/stores/useToastStore';
import type { ThemePreference } from '@/types/studio';

export const SettingsPage: React.FC = () => {
  const prefs = usePreferencesStore();
  const clearAllHistory = useStudioStore((s) => s.clearAllHistory);
  const hydrateStorage = useStudioStore((s) => s.hydrateStorage);

  const [metrics, setMetrics] = useState<LocalStorageMetrics | null>(null);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const refreshMetrics = async () => {
    const data = await getStorageMetrics();
    setMetrics(data);
  };

  useEffect(() => {
    void refreshMetrics();
  }, []);

  const handleExportLocalData = async () => {
    const [history, templates, favourites] = await Promise.all([
      listHistoryEntries(),
      listCustomTemplates(),
      listFavourites(),
    ]);
    const payload = {
      exportedBy: 'TITLEi (तितली)',
      exportedAt: new Date().toISOString(),
      preferences: {
        theme: prefs.theme,
        defaultLanguage: prefs.defaultLanguage,
        defaultTone: prefs.defaultTone,
        defaultCategory: prefs.defaultCategory,
        defaultFormat: prefs.defaultFormat,
        defaultTitleCount: prefs.defaultTitleCount,
        defaultHashtagCount: prefs.defaultHashtagCount,
        defaultMode: prefs.defaultMode,
      },
      history,
      customTemplates: templates,
      favourites,
    };
    downloadTextFile(
      'titlei-local-backup.json',
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    );
    toast('Local data exported', { variant: 'success' });
  };

  const formattedBytes = metrics
    ? metrics.estimatedBytes < 1024
      ? `${metrics.estimatedBytes} B`
      : `${(metrics.estimatedBytes / 1024).toFixed(1)} KB`
    : 'Calculating...';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">
            Settings
          </h2>
          <p className="mt-1 text-sm text-foreground-secondary">
            Manage studio defaults, theme appearance, and local browser storage.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            prefs.resetPreferences();
            toast('Defaults restored');
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset defaults</span>
        </Button>
      </header>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(
              [
                { id: 'dark', label: 'Dark theme', icon: Moon },
                { id: 'light', label: 'Light theme', icon: Sun },
                { id: 'system', label: 'System theme', icon: Monitor },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = prefs.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    prefs.setTheme(opt.id as ThemePreference);
                    toast(`Switched to ${opt.label}`);
                  }}
                  className={cn(
                    'flex items-center gap-3 rounded-sm border p-3.5 text-left text-sm font-medium transition-colors',
                    active
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-surface-elevated text-foreground-secondary hover:text-foreground',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4',
                      active ? 'text-primary' : 'text-foreground-muted',
                    )}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground-secondary">
              Default language
            </label>
            <Select
              value={prefs.defaultLanguage}
              onValueChange={(v) => prefs.updatePreferences({ defaultLanguage: v as Language })}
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

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground-secondary">
              Default tone
            </label>
            <Select
              value={prefs.defaultTone}
              onValueChange={(v) => prefs.updatePreferences({ defaultTone: v as Tone })}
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

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground-secondary">
              Default category
            </label>
            <Select
              value={prefs.defaultCategory}
              onValueChange={(v) => prefs.updatePreferences({ defaultCategory: v as Category })}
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

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground-secondary">
              Default video format
            </label>
            <Select
              value={prefs.defaultFormat}
              onValueChange={(v) => prefs.updatePreferences({ defaultFormat: v as VideoFormat })}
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
        </CardContent>
      </Card>

      {/* Generation */}
      <Card>
        <CardHeader>
          <CardTitle>Generation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground-secondary">
              Default generation mode
            </label>
            <Select
              value={prefs.defaultMode}
              onValueChange={(v) =>
                prefs.updatePreferences({ defaultMode: v as GenerationMode })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GENERATION_MODES.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-foreground-secondary">Default title count</span>
              <span className="font-semibold tabular-nums">{prefs.defaultTitleCount}</span>
            </div>
            <Slider
              min={5}
              max={15}
              step={1}
              value={[prefs.defaultTitleCount]}
              onValueChange={([v]) => prefs.updatePreferences({ defaultTitleCount: v })}
              aria-label="Default title count"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-foreground-secondary">Default hashtag count</span>
              <span className="font-semibold tabular-nums">
                {prefs.defaultHashtagCount}
              </span>
            </div>
            <Slider
              min={5}
              max={30}
              step={1}
              value={[prefs.defaultHashtagCount]}
              onValueChange={([v]) =>
                prefs.updatePreferences({ defaultHashtagCount: v })
              }
              aria-label="Default hashtag count"
            />
          </div>
        </CardContent>
      </Card>

      {/* Storage */}
      <Card>
        <CardHeader>
          <CardTitle>Storage</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-sm border border-border bg-surface-elevated p-3">
              <p className="text-xs text-foreground-muted">Usage</p>
              <p className="mt-1 flex items-center gap-1.5 font-display text-base font-semibold">
                <HardDrive className="h-4 w-4 text-primary" />
                {formattedBytes}
              </p>
            </div>
            <div className="rounded-sm border border-border bg-surface-elevated p-3">
              <p className="text-xs text-foreground-muted">History items</p>
              <p className="mt-1 font-display text-base font-semibold tabular-nums">
                {metrics?.historyCount ?? 0}
              </p>
            </div>
            <div className="rounded-sm border border-border bg-surface-elevated p-3">
              <p className="text-xs text-foreground-muted">Custom templates</p>
              <p className="mt-1 font-display text-base font-semibold tabular-nums">
                {metrics?.templateCount ?? 0}
              </p>
            </div>
            <div className="rounded-sm border border-border bg-surface-elevated p-3">
              <p className="text-xs text-foreground-muted">Favourites</p>
              <p className="mt-1 font-display text-base font-semibold tabular-nums">
                {metrics?.favouriteCount ?? 0}
              </p>
            </div>
          </div>

          <p className="text-xs text-foreground-muted">
            All history, templates, and preferences are stored strictly in your local browser (IndexedDB &amp; LocalStorage) and are not synced across devices.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={handleExportLocalData}>
              <Download className="h-3.5 w-3.5" />
              <span>Export local data</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmClearHistory(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear generation history</span>
            </Button>

            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setConfirmDeleteAll(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete all local data</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Clear History Dialog */}
      <Dialog open={confirmClearHistory} onOpenChange={setConfirmClearHistory}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear generation history?</DialogTitle>
            <DialogDescription>
              This removes all saved generations from IndexedDB on this device. Custom templates and preferences will be kept.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmClearHistory(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={async () => {
                await clearAllHistory();
                await refreshMetrics();
                setConfirmClearHistory(false);
                toast('Generation history cleared');
              }}
            >
              Clear history
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete All Data Dialog */}
      <Dialog open={confirmDeleteAll} onOpenChange={setConfirmDeleteAll}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete all local data?</DialogTitle>
            <DialogDescription>
              This permanently erases all history, custom templates, favourites, and preferences from this browser.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDeleteAll(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={async () => {
                await clearAllIndexedDBData();
                prefs.resetPreferences();
                await hydrateStorage();
                await refreshMetrics();
                setConfirmDeleteAll(false);
                toast('All local data deleted');
              }}
            >
              Delete everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
