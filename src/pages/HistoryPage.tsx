import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  FolderOpen,
  CopyPlus,
  Download,
  Trash2,
  ArrowUpDown,
  History as HistoryIcon,
  FileText,
  FileJson,
  Star,
} from 'lucide-react';
import { CATEGORIES } from '../../shared/schemas';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { useStudioStore } from '@/stores/useStudioStore';
import { formatRelativeDate } from '@/lib/utils';
import { exportPackageAsJson, exportPackageAsTxt } from '@/lib/exportUtils';
import { toast } from '@/stores/useToastStore';
import type { HistoryEntry } from '@/types/studio';

export const HistoryPage: React.FC = () => {
  const history = useStudioStore((s) => s.history);
  const openHistoryEntry = useStudioStore((s) => s.openHistoryEntry);
  const duplicateHistoryEntry = useStudioStore((s) => s.duplicateHistoryEntry);
  const removeHistoryEntry = useStudioStore((s) => s.removeHistoryEntry);
  const navigate = useStudioStore((s) => s.navigate);

  const [searchRaw, setSearchRaw] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [deleteTarget, setDeleteTarget] = useState<HistoryEntry | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(searchRaw.trim().toLowerCase()), 180);
    return () => window.clearTimeout(timer);
  }, [searchRaw]);

  const filtered = useMemo(() => {
    const items = history.filter((entry) => {
      if (categoryFilter !== 'ALL' && entry.input.category !== categoryFilter) {
        return false;
      }
      if (!searchQuery) return true;
      const haystack = [
        entry.input.topic,
        entry.input.category,
        entry.input.format,
        ...entry.result.titles.map((t) => t.text),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(searchQuery);
    });

    return items.sort((a, b) =>
      sortOrder === 'newest'
        ? b.updatedAt.localeCompare(a.updatedAt)
        : a.updatedAt.localeCompare(b.updatedAt),
    );
  }, [history, categoryFilter, searchQuery, sortOrder]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">
            Generation History
          </h2>
          <p className="mt-1 text-sm text-foreground-secondary">
            Your previous ideas and generated content, stored privately in this browser.
          </p>
        </div>
        <span className="text-xs font-medium text-foreground-muted">
          {history.length} saved {history.length === 1 ? 'project' : 'projects'}
        </span>
      </header>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-md border border-border bg-surface p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-muted" />
          <Input
            value={searchRaw}
            onChange={(e) => setSearchRaw(e.target.value)}
            placeholder="Search topics, titles, or formats..."
            className="pl-9"
            aria-label="Search generation history"
          />
        </div>

        <div className="sm:col-span-3">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger aria-label="Filter by category">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Categories</SelectItem>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="sm:col-span-3">
          <Button
            type="button"
            variant="outline"
            className="w-full justify-between"
            onClick={() =>
              setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
            }
          >
            <span className="inline-flex items-center gap-2">
              <ArrowUpDown className="h-4 w-4 text-foreground-muted" />
              {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
            </span>
          </Button>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-surface p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-border bg-surface-elevated text-foreground-muted">
            <HistoryIcon className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-display text-base font-semibold text-foreground">
            {history.length === 0
              ? 'No generations saved yet'
              : 'No matching history items'}
          </h3>
          <p className="mt-1 text-sm text-foreground-secondary">
            {history.length === 0
              ? 'Generate your first YouTube content package in Create to see it here.'
              : 'Try adjusting your search keywords or category filter.'}
          </p>
          {history.length === 0 && (
            <Button type="button" className="mt-5" onClick={() => navigate('/')}>
              Go to Create
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((entry) => {
            const preferredTitle =
              entry.preferredTitleIndex !== null
                ? entry.result.titles[entry.preferredTitleIndex]?.text
                : entry.result.titles[0]?.text;

            return (
              <article
                key={entry.id}
                className="flex flex-col justify-between rounded-md border border-border bg-surface p-5 transition-colors hover:border-border/80"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="primary">{entry.input.category}</Badge>
                      <Badge variant="default">{entry.input.format}</Badge>
                      <Badge variant="default">{entry.input.language}</Badge>
                    </div>
                    <span className="shrink-0 text-xs text-foreground-muted">
                      {formatRelativeDate(entry.updatedAt)}
                    </span>
                  </div>

                  <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug text-foreground">
                    {entry.input.topic}
                  </h3>

                  {preferredTitle && (
                    <div className="rounded-sm border border-border bg-surface-elevated p-3">
                      <p className="mb-1 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-foreground-muted">
                        {entry.preferredTitleIndex !== null ? (
                          <>
                            <Star className="h-3 w-3 text-warning fill-warning" />
                            Preferred Title
                          </>
                        ) : (
                          'Top Title Preview'
                        )}
                      </p>
                      <p className="line-clamp-2 text-sm text-foreground">
                        {preferredTitle}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3 text-xs text-foreground-muted">
                    <span>{entry.result.titles.length} titles</span>
                    <span>{entry.result.hashtags.length} hashtags</span>
                    <span>{entry.result.hooks.length} hooks</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openHistoryEntry(entry)}
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span>Open</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        duplicateHistoryEntry(entry);
                        toast('Loaded idea configuration as a new draft');
                      }}
                    >
                      <CopyPlus className="h-3.5 w-3.5" />
                      <span>Duplicate</span>
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label="Export project"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onSelect={() => {
                            exportPackageAsTxt(
                              entry.input,
                              entry.result,
                              entry.preferredTitleIndex,
                            );
                            toast('Exported as TXT', { variant: 'success' });
                          }}
                        >
                          <FileText className="h-4 w-4 text-foreground-muted" />
                          <span>Export TXT</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => {
                            exportPackageAsJson(
                              entry.input,
                              entry.result,
                              entry.preferredTitleIndex,
                            );
                            toast('Exported as JSON', { variant: 'success' });
                          }}
                        >
                          <FileJson className="h-4 w-4 text-foreground-muted" />
                          <span>Export JSON</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Delete project"
                      onClick={() => setDeleteTarget(entry)}
                      className="text-foreground-muted hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete generation?</DialogTitle>
            <DialogDescription>
              This will permanently remove &ldquo;{deleteTarget?.input.topic.slice(0, 80)}&rdquo; from your local IndexedDB history.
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
                  await removeHistoryEntry(deleteTarget.id);
                  setDeleteTarget(null);
                  toast('Generation deleted');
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
