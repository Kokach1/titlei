import React, { useEffect, useState } from 'react';
import { ShieldCheck, Sparkles, Lock, Smartphone, ArrowRight } from 'lucide-react';
import { TitleiLogo } from '@/components/brand/TitleiLogo';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useStudioStore } from '@/stores/useStudioStore';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const AboutPage: React.FC = () => {
  const navigate = useStudioStore((s) => s.navigate);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(Boolean(standalone));

    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
      setInstallPrompt(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-md border border-border bg-surface p-6 sm:p-8">
        <TitleiLogo />
        <h2 className="mt-5 font-display text-2xl font-bold text-foreground sm:text-3xl">
          Your ideas. Better titles.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground-secondary sm:text-base">
          <strong className="text-foreground">TITLEi</strong> (
          <span className="font-devanagari">तितली</span>, meaning{' '}
          <em>butterfly</em>) is built around the idea of transformation: taking a rough
          video concept and shaping it into clear, compelling YouTube metadata without
          clickbait or clutter.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button type="button" onClick={() => navigate('/')}>
            <span>Open Create Studio</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
          {installPrompt && !isInstalled && (
            <Button type="button" variant="outline" onClick={() => void handleInstall()}>
              <Smartphone className="h-4 w-4" />
              <span>Install App (PWA)</span>
            </Button>
          )}
          {isInstalled && (
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-success/30 bg-success/10 px-3 py-1.5 text-xs font-medium text-success">
              <Smartphone className="h-3.5 w-3.5" />
              Installed as App
            </span>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              AI Output &amp; Heuristic Scores
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-relaxed text-foreground-secondary">
            <p>
              All content packages are generated server-side via Google Gemini using
              structured output schemas and strict validation.
            </p>
            <p>
              Quality scores shown on generated titles are AI-assisted writing quality
              heuristics (clarity, readability, relevance, audience fit). They are{' '}
              <strong className="text-foreground">not</strong> predictions of YouTube
              search ranking, impressions, or click-through rate.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-secondary" />
              Privacy Notice
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-relaxed text-foreground-secondary">
            <p>
              TITLEi requires no login, no account, and no registration. We do not use
              third-party advertising trackers or store your content in a remote database.
            </p>
            <p>
              Your history, custom templates, and preferences stay locally in your
              browser via IndexedDB and LocalStorage. You can export or delete your local
              data at any time in Settings.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" />
            Security Architecture
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-foreground-secondary">
          All AI requests are proxied through Vercel Serverless Functions with strict
          input validation, distributed rate limiting, and plain-text rendering. API
          credentials remain strictly server-side and are never exposed to the browser.
        </CardContent>
      </Card>
    </div>
  );
};
