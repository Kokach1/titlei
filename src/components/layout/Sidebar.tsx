import React from 'react';
import {
  WandSparkles,
  History,
  LayoutTemplate,
  Settings,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { TitleiLogo } from '@/components/brand/TitleiLogo';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/Tooltip';
import { cn } from '@/lib/utils';
import type { RoutePath } from '@/types/studio';

interface NavItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  route: RoutePath;
  badge?: number;
}

interface SidebarProps {
  currentRoute: RoutePath;
  collapsed: boolean;
  historyCount: number;
  showDrawerHeader?: boolean;
  onNavigate: (route: RoutePath) => void;
  onToggleCollapse: () => void;
  className?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  collapsed,
  historyCount,
  showDrawerHeader = false,
  onNavigate,
  onToggleCollapse,
  className,
}) => {
  const primaryNav: NavItem[] = [
    { label: 'Create', icon: WandSparkles, route: '/' },
    {
      label: 'History',
      icon: History,
      route: '/history',
      badge: historyCount > 0 ? historyCount : undefined,
    },
    { label: 'Templates', icon: LayoutTemplate, route: '/templates' },
  ];

  const footerNav: NavItem[] = [
    { label: 'Settings', icon: Settings, route: '/settings' },
    { label: 'About TITLEi', icon: Info, route: '/about' },
  ];

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = currentRoute === item.route;

    const button = (
      <button
        key={item.route}
        type="button"
        onClick={() => onNavigate(item.route)}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'group flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          isActive
            ? 'border border-border bg-surface-elevated text-foreground'
            : 'border border-transparent text-foreground-secondary hover:bg-surface-elevated/60 hover:text-foreground',
          collapsed && 'justify-center px-2',
        )}
      >
        <Icon
          className={cn(
            'h-[18px] w-[18px] shrink-0 transition-colors',
            isActive
              ? 'text-primary'
              : 'text-foreground-muted group-hover:text-foreground',
          )}
        />
        {!collapsed && (
          <>
            <span className="flex-1 truncate text-left">{item.label}</span>
            {item.badge !== undefined && (
              <span className="rounded-sm bg-surface-hover px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-foreground-secondary">
                {item.badge}
              </span>
            )}
          </>
        )}
      </button>
    );

    if (collapsed) {
      return (
        <Tooltip key={item.route} delayDuration={150}>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent side="right">
            <span>{item.label}</span>
          </TooltipContent>
        </Tooltip>
      );
    }

    return button;
  };

  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        'flex h-full shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-normal',
        collapsed ? 'w-[68px]' : 'w-[232px]',
        className,
      )}
    >
      {showDrawerHeader && (
        <div className="flex h-14 items-center border-b border-border px-4">
          <TitleiLogo />
        </div>
      )}

      {/* Main Nav */}
      <nav className="flex-1 space-y-1 p-3" aria-label="Workspace">
        <div
          className={cn(
            'flex items-center pb-1.5',
            collapsed ? 'justify-center' : 'justify-between px-2',
          )}
        >
          {!collapsed && (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-muted">
              Workspace
            </p>
          )}
          {!showDrawerHeader && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden rounded-sm p-1.5 text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
        {primaryNav.map(renderItem)}
      </nav>

      {/* Footer Nav */}
      <div className="space-y-1 border-t border-border p-3">
        {footerNav.map(renderItem)}
      </div>
    </aside>
  );
};
