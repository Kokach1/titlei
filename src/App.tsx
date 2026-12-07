import React, { Suspense, useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { TooltipProvider } from '@/components/ui/Tooltip';
import { Toaster } from '@/components/ui/Toast';
import { AppShell } from '@/components/layout/AppShell';
import { CreatePage } from '@/pages/CreatePage';
import {
  applyThemeToDocument,
  usePreferencesStore,
} from '@/stores/usePreferencesStore';
import { useStudioStore } from '@/stores/useStudioStore';
import type { RoutePath } from '@/types/studio';

const HistoryPage = React.lazy(() =>
  import('@/pages/HistoryPage').then((m) => ({ default: m.HistoryPage })),
);
const TemplatesPage = React.lazy(() =>
  import('@/pages/TemplatesPage').then((m) => ({ default: m.TemplatesPage })),
);
const SettingsPage = React.lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const AboutPage = React.lazy(() =>
  import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);

const VALID_ROUTES: RoutePath[] = [
  '/',
  '/history',
  '/templates',
  '/settings',
  '/about',
];

function resolvePath(pathname: string): RoutePath {
  return VALID_ROUTES.includes(pathname as RoutePath)
    ? (pathname as RoutePath)
    : '/';
}

const PageLoader: React.FC = () => (
  <div className="space-y-4 py-8" aria-busy="true" aria-label="Loading page">
    <div className="h-8 w-56 animate-pulse rounded bg-surface-elevated" />
    <div className="h-4 w-80 animate-pulse rounded bg-surface-elevated" />
    <div className="grid grid-cols-1 gap-4 pt-4 md:grid-cols-2">
      <div className="h-40 animate-pulse rounded-md border border-border bg-surface" />
      <div className="h-40 animate-pulse rounded-md border border-border bg-surface" />
    </div>
  </div>
);

export const App: React.FC = () => {
  const currentRoute = useStudioStore((s) => s.currentRoute);
  const navigate = useStudioStore((s) => s.navigate);
  const hydrateStorage = useStudioStore((s) => s.hydrateStorage);
  const theme = usePreferencesStore((s) => s.theme);

  useEffect(() => {
    const initial = resolvePath(window.location.pathname);
    if (initial !== currentRoute) {
      navigate(initial);
    }
    void hydrateStorage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onPopState = () => {
      navigate(resolvePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [navigate]);

  useEffect(() => {
    applyThemeToDocument(theme);
    if (theme !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeToDocument('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  const renderPage = () => {
    switch (currentRoute) {
      case '/':
        return <CreatePage />;
      case '/history':
        return <HistoryPage />;
      case '/templates':
        return <TemplatesPage />;
      case '/settings':
        return <SettingsPage />;
      case '/about':
        return <AboutPage />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={200}>
        <AppShell>
          <Suspense fallback={<PageLoader />}>{renderPage()}</Suspense>
        </AppShell>
        <Toaster />
      </TooltipProvider>
    </MotionConfig>
  );
};

export default App;
