import React from 'react';
import {
  Menu,
  Sun,
  Moon,
  Monitor,
  MoreHorizontal,
  Plus,
  Download,
  Keyboard,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { TitleiLogo } from '@/components/brand/TitleiLogo';
import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/Tooltip';
import { cn } from '@/lib/utils';
import type { GenerationStatus } from '@/stores/useStudioStore';
import type { RoutePath, ThemePreference } from '@/types/studio';

interface TopbarProps {
  currentRoute: RoutePath;
  status: GenerationStatus;
  theme: ThemePreference;
  hasResult: boolean;
  onNavigateHome: () => void;
  onOpenMobileMenu: () => void;
  onCycleTheme: () => void;
  onNewIdea: () => void;
  onExportTxt: () => void;
  onShowShortcuts: () => void;
  onNavigateAbout: () => void;
}

const ROUTE_META: Record<RoutePath, { title: string; parent?: string }> = {
  '/': { title: 'Create', parent: 'Studio' },
  '/history': { title: 'History', parent: 'Studio' },
  '/templates': { title: 'Templates', parent: 'Studio' },
  '/settings': { title: 'Settings', parent: 'Preferences' },
  '/about': { title: 'About TITLEi', parent: 'Studio' },
};

export const Topbar: React.FC<TopbarProps> = ({
  currentRoute,
  status,
  theme,
  hasResult,
  onNavigateHome,
  onOpenMobileMenu,
  onCycleTheme,
  onNewIdea,
  onExportTxt,
  onShowShortcuts,
  onNavigateAbout,
}) => {
  const meta = ROUTE_META[currentRoute];

  const themeIcon =
    theme === 'dark' ? (
      <Moon className="h-4 w-4" />
    ) : theme === 'light' ? (
      <Sun className="h-4 w-4" />
    ) : (
      <Monitor className="h-4 w-4" />
    );

  const themeLabel =
    theme === 'dark' ? 'Dark theme' : theme === 'light' ? 'Light theme' : 'System theme';

  return (
    <header className="sticky top-0 z-40 flex h-14 sm:h-16 w-full shrink-0 items-center justify-between border-b border-border bg-surface/95 px-4 sm:px-6 backdrop-blur-sm">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Always-visible site logo on navbar */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
          className="shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="TITLEi Home"
        >
          <TitleiLogo />
        </a>

        <div className="hidden h-5 w-px bg-border sm:block" aria-hidden="true" />

        <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-sm sm:flex">
          {meta.parent && (
            <>
              <span className="text-foreground-muted">{meta.parent}</span>
              <span className="text-foreground-muted" aria-hidden="true">
                /
              </span>
            </>
          )}
          <h1 className="truncate font-display text-sm font-semibold text-foreground">
            {meta.title}
          </h1>
        </nav>
      </div>

      <div className="flex items-center gap-2">
        {/* Generation Status Indicator */}
        <div
          aria-live="polite"
          className={cn(
            'hidden sm:inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium',
            status === 'generating' &&
              'border-primary/40 bg-primary/10 text-primary',
            status === 'ready' &&
              'border-success/30 bg-success/10 text-success',
            status === 'error' &&
              'border-danger/30 bg-danger/10 text-danger',
            status === 'idle' &&
              'border-border bg-surface-elevated text-foreground-secondary',
          )}
        >
          {status === 'generating' && (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Crafting</span>
            </>
          )}
          {status === 'ready' && (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Ready</span>
            </>
          )}
          {status === 'error' && (
            <>
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Attention needed</span>
            </>
          )}
          {status === 'idle' && (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-foreground-muted" />
              <span>Studio ready</span>
            </>
          )}
        </div>

        {/* Theme Toggle */}
        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onCycleTheme}
              aria-label={`Switch theme (current: ${themeLabel})`}
            >
              {themeIcon}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Theme: {themeLabel}</TooltipContent>
        </Tooltip>

        {/* More Options */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="More workspace options"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onNewIdea}>
              <Plus className="h-4 w-4 text-foreground-muted" />
              <span>New video idea</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onExportTxt} disabled={!hasResult}>
              <Download className="h-4 w-4 text-foreground-muted" />
              <span>Export current (.txt)</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onShowShortcuts}>
              <Keyboard className="h-4 w-4 text-foreground-muted" />
              <span>Keyboard shortcuts</span>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onNavigateAbout}>
              <ShieldCheck className="h-4 w-4 text-foreground-muted" />
              <span>Privacy &amp; AI notice</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
