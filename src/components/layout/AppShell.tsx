import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useStudioStore } from '@/stores/useStudioStore';
import { exportPackageAsTxt } from '@/lib/exportUtils';
import { toast } from '@/stores/useToastStore';
import type { RoutePath } from '@/types/studio';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const currentRoute = useStudioStore((s) => s.currentRoute);
  const status = useStudioStore((s) => s.status);
  const result = useStudioStore((s) => s.result);
  const input = useStudioStore((s) => s.input);
  const preferredTitleIndex = useStudioStore((s) => s.preferredTitleIndex);
  const historyCount = useStudioStore((s) => s.history.length);
  const navigate = useStudioStore((s) => s.navigate);
  const resetInput = useStudioStore((s) => s.resetInput);

  const theme = usePreferencesStore((s) => s.theme);
  const sidebarCollapsed = usePreferencesStore((s) => s.sidebarCollapsed);
  const cycleTheme = usePreferencesStore((s) => s.cycleTheme);
  const toggleSidebar = usePreferencesStore((s) => s.toggleSidebar);

  const handleNavigate = (route: RoutePath) => {
    navigate(route);
    setMobileOpen(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b' && !isEditing) {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleSidebar]);

  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip bg-background text-foreground pb-[env(safe-area-inset-bottom)]">
      {/* Persistent Top Navbar with Always-Visible Site Logo */}
      <Topbar
        currentRoute={currentRoute}
        status={status}
        theme={theme}
        hasResult={Boolean(result)}
        onNavigateHome={() => handleNavigate('/')}
        onOpenMobileMenu={() => setMobileOpen(true)}
        onCycleTheme={cycleTheme}
        onNewIdea={() => {
          resetInput();
          navigate('/');
          toast('Workspace cleared', { description: 'Ready for a fresh video idea.' });
        }}
        onExportTxt={() => {
          if (!result) return;
          exportPackageAsTxt(input, result, preferredTitleIndex);
          toast('Exported as TXT', { variant: 'success' });
        }}
        onShowShortcuts={() => setShortcutsOpen(true)}
        onNavigateAbout={() => navigate('/about')}
      />

      <div className="flex min-w-0 flex-1">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)] lg:self-start">
          <Sidebar
            currentRoute={currentRoute}
            collapsed={sidebarCollapsed}
            historyCount={historyCount}
            onNavigate={handleNavigate}
            onToggleCollapse={toggleSidebar}
          />
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <div
              className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 flex h-full w-[260px] flex-col bg-surface shadow-xl">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="absolute right-3 top-3.5 z-20 rounded-sm p-1.5 text-foreground-muted hover:bg-surface-hover hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
              <Sidebar
                currentRoute={currentRoute}
                collapsed={false}
                historyCount={historyCount}
                showDrawerHeader
                onNavigate={handleNavigate}
                onToggleCollapse={() => {}}
                className="w-full"
              />
            </div>
          </div>
        )}

        {/* Main Workspace Container optimized for PC & Mobile */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>

      {/* Keyboard Shortcuts Dialog */}
      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Keyboard Shortcuts</DialogTitle>
            <DialogDescription>
              Speed up your workflow across the TITLEi studio.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5 text-sm">
            {[
              { keys: 'Ctrl / Cmd + Enter', action: 'Generate content (when focused in topic)' },
              { keys: 'Ctrl / Cmd + B', action: 'Toggle sidebar collapse' },
              { keys: 'Ctrl / Cmd + /', action: 'Open keyboard shortcuts' },
              { keys: 'Enter', action: 'Add keyword chip in Target keywords' },
              { keys: 'Escape', action: 'Close active dialog or inline editor' },
            ].map((row) => (
              <div
                key={row.keys}
                className="flex items-center justify-between gap-4 rounded-sm border border-border bg-surface-elevated px-3 py-2"
              >
                <span className="text-foreground-secondary">{row.action}</span>
                <kbd className="shrink-0 rounded border border-border bg-surface px-2 py-0.5 font-mono text-xs text-foreground">
                  {row.keys}
                </kbd>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
