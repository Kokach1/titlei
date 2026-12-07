import React from 'react';
import { cn } from '@/lib/utils';

interface ButterflyMarkProps {
  className?: string;
  size?: number;
}

/**
 * Minimal geometric butterfly-inspired brand symbol representing
 * the transformation of raw ideas into refined creative titles.
 */
export const ButterflyMark: React.FC<ButterflyMarkProps> = ({
  className,
  size = 28,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <path
        d="M18 14.5C15.6 8.2 8.2 5.4 5.2 8.8C2.8 11.5 5.2 17.5 11.8 18.6C7.4 20.1 6.4 25.8 9.4 28.1C12.3 30.2 16.5 26.4 18 21.2"
        stroke="var(--color-primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18 14.5C20.4 8.2 27.8 5.4 30.8 8.8C33.2 11.5 30.8 17.5 24.2 18.6C28.6 20.1 29.6 25.8 26.6 28.1C23.7 30.2 19.5 26.4 18 21.2"
        stroke="var(--color-secondary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="18"
        y1="11.5"
        x2="18"
        y2="25.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="18" cy="8.5" r="1.4" fill="var(--color-primary)" />
    </svg>
  );
};

interface TitleiLogoProps {
  collapsed?: boolean;
  compact?: boolean;
  className?: string;
}

export const TitleiLogo: React.FC<TitleiLogoProps> = ({
  collapsed = false,
  compact = false,
  className,
}) => {
  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-elevated text-foreground">
        <ButterflyMark size={22} />
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-[17px] font-bold tracking-tight text-foreground">
            TITLE<span className="text-primary">i</span>
          </span>
          {!compact && (
            <span className="mt-1 hidden text-[10px] font-medium uppercase tracking-wider text-foreground-muted sm:block">
              Content Studio
            </span>
          )}
        </div>
      )}
    </div>
  );
};
