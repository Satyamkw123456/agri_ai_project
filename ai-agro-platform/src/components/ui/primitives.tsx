'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { clsx } from 'clsx';
import Link from 'next/link';
import {
  Loader2,
  AlertCircle,
  CheckCircle2,
  Info,
  AlertTriangle,
  X,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';

// ============================================
// BUTTON
// ============================================
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface DSButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const BTN_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-[#0E4D5C] text-white hover:bg-[#0D3B46] active:scale-[0.99] shadow-xs border border-transparent',
  secondary: 'bg-[#EAF1EF] text-[#0E4D5C] hover:bg-[#DCE7E4] active:scale-[0.99] border border-[#CAD8D4]',
  outline: 'bg-white text-[#172D32] hover:bg-[#EAF1EF] active:scale-[0.99] border border-[#9CB3AD]',
  ghost: 'bg-transparent text-[#496168] hover:bg-[#EAF1EF] hover:text-[#172D32] active:scale-[0.99] border border-transparent',
  danger: 'bg-[#B42318] text-white hover:bg-[#912018] active:scale-[0.99] border border-transparent shadow-xs',
};

const BTN_SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3.5 text-xs gap-1.5 rounded-[8px]',
  md: 'min-h-[44px] px-4 text-sm gap-2 rounded-[9px]',
  lg: 'min-h-[48px] px-6 text-base gap-2 rounded-[10px]',
};

export function DSButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: DSButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center font-semibold transition-all duration-[120ms] ease-out cursor-pointer whitespace-nowrap',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#237A3B] focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        BTN_VARIANTS[variant],
        BTN_SIZES[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}

// ============================================
// CARDS
// ============================================
export function DSCard({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        'bg-white border border-[#CAD8D4] rounded-[12px] shadow-[0_1px_2px_rgba(8,30,38,0.04)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function DSCardHeader({
  className,
  children,
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={clsx('px-5 py-4 border-b border-[#DCE7E4] flex items-center justify-between gap-3', className)}>
      {children}
    </div>
  );
}

export function DSCardContent({
  className,
  children,
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx('p-5', className)}>{children}</div>;
}

// ============================================
// BADGES
// ============================================
export type BadgeTone = 'forest' | 'sage' | 'amber' | 'terracotta' | 'danger' | 'neutral' | 'info';

const BADGE_TONES: Record<BadgeTone, string> = {
  forest: 'bg-[#0E4D5C] text-white border-[#0E4D5C]',
  sage: 'bg-[#E6F1F3] text-[#0E4D5C] border-[#BDD8DC]',
  amber: 'bg-[#FBF3DE] text-[#80560A] border-[#EED59B]',
  terracotta: 'bg-[#FDF0E5] text-[#9A4D16] border-[#F0C9AA]',
  danger: 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]',
  neutral: 'bg-[#EAF1EF] text-[#496168] border-[#CAD8D4]',
  info: 'bg-[#EBF5FB] text-[#1D74A8] border-[#B8DAF0]',
};

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap',
        BADGE_TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function DataStatusBadge({ status }: { status?: string | null }) {
  const s = String(status || 'unavailable').toLowerCase();
  if (s === 'live' || s === 'healthy' || s === 'connected') return <Badge tone="sage">● Live</Badge>;
  if (s === 'cache') return <Badge tone="info">Cached</Badge>;
  if (s === 'delayed' || s === 'degraded') return <Badge tone="amber">Delayed</Badge>;
  if (s === 'stale' || s === 'stale-cache') return <Badge tone="terracotta">Stale Data</Badge>;
  if (s === 'manual') return <Badge tone="info">Manual Entry</Badge>;
  if (s === 'seed') return <Badge tone="amber">Sample Seed</Badge>;
  if (s === 'unconfigured' || s === 'mock') return <Badge tone="neutral">Not Configured</Badge>;
  return <Badge tone="danger">Unavailable</Badge>;
}

// ============================================
// FORM CONTROLS
// ============================================
export function Label({
  htmlFor,
  required,
  className,
  children,
}: {
  htmlFor?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className={clsx('block text-xs font-semibold text-[#496168] mb-1.5', className)}>
      {children}
      {required && <span className="text-[#B42318] ml-0.5">*</span>}
    </label>
  );
}

export function Input(
  { className, ...props }: React.InputHTMLAttributes<HTMLInputElement>
) {
  return (
    <input
      className={clsx(
        'w-full min-h-[44px] px-3.5 rounded-[8px] bg-white border border-[#9CB3AD] text-sm text-[#172D32] placeholder:text-[#5B737A]',
        'focus:outline-none focus:border-[#0E4D5C] focus:ring-2 focus:ring-[#0E4D5C]/20 transition-colors duration-[120ms]',
        'disabled:bg-[#EAF1EF] disabled:text-[#496168] disabled:cursor-not-allowed',
        className
      )}
      {...props}
    />
  );
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={clsx(
        'w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#9CB3AD] text-sm text-[#172D32] placeholder:text-[#647C82]',
        'focus:outline-none focus:border-[#237A3B] focus:ring-2 focus:ring-[#237A3B]/20 transition-colors',
        'disabled:bg-[#EAF1EF] disabled:text-[#536B72]',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={clsx(
        'w-full min-h-[44px] px-3.5 rounded-[8px] bg-white border border-[#9CB3AD] text-sm text-[#172D32]',
        'focus:outline-none focus:border-[#0E4D5C] focus:ring-2 focus:ring-[#0E4D5C]/20 transition-colors duration-[120ms]',
        'disabled:bg-[#EAF1EF] disabled:text-[#496168]',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

// ============================================
// PROFESSIONAL CARD SYSTEM (6 Variants)
// Inspired by IBM Carbon & Dell Design System
// ============================================

/** 1. Navigation Card — clear icon, title, short desc, visible action, keyboard focus */
export function NavCard({
  href,
  icon,
  title,
  description,
  actionLabel = 'Open',
  badge,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  badge?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col justify-between gap-3 p-4 sm:p-5 rounded-[12px] bg-white border border-[#CAD8D4] hover:border-[#0E4D5C] hover:bg-[#FAFDFC] active:scale-[0.995] transition-all duration-[140ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4D5C] focus-visible:ring-offset-2 min-h-[120px]"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="w-10 h-10 rounded-[10px] bg-[#EAF1EF] border border-[#CAD8D4] text-[#0E4D5C] flex items-center justify-center shrink-0">
            {icon}
          </div>
          {badge}
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#172D32]">{title}</h3>
          <p className="text-xs text-[#496168] mt-1 leading-relaxed">{description}</p>
        </div>
      </div>
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E4D5C] group-hover:underline pt-1">
        {actionLabel} <ChevronRight className="w-3.5 h-3.5" />
      </span>
    </Link>
  );
}

/** 2. Information Card — calm surface with source & last updated metadata */
export function InfoCard({
  title,
  primary,
  details,
  source,
  updatedAt,
  badge,
  children,
}: {
  title: string;
  primary?: React.ReactNode;
  details?: React.ReactNode;
  source?: string;
  updatedAt?: string | null;
  badge?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <DSCard className="p-4 sm:p-5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#496168]">{title}</h3>
        {badge}
      </div>
      {primary && <div className="text-xl sm:text-2xl font-bold text-[#172D32] tabular-nums">{primary}</div>}
      {details && <div className="text-xs text-[#496168] leading-relaxed">{details}</div>}
      {children}
      {(source || updatedAt) && (
        <div className="pt-2.5 border-t border-[#EAF1EF] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#536B72]">
          {source && <span>Source: <strong className="text-[#172D32]">{source}</strong></span>}
          {updatedAt && <span>Updated: {updatedAt}</span>}
        </div>
      )}
    </DSCard>
  );
}

/** 3. Action Card — explicit primary action CTA */
export function ActionCard({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <DSCard className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FAFDFC]">
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-[10px] bg-[#0E4D5C] text-white flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#172D32]">{title}</h3>
          <p className="text-xs text-[#496168] mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="shrink-0">{action}</div>
    </DSCard>
  );
}

/** 4. Analytics Card — metric, range, comparison, selectable highlight */
export function AnalyticsCard({
  label,
  value,
  dateRange,
  comparison,
  explanation,
  selected = false,
  onSelect,
}: {
  label: string;
  value: React.ReactNode;
  dateRange?: string;
  comparison?: string;
  explanation?: string;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const Tag = onSelect ? 'button' : 'div';
  return (
    <Tag
      type={onSelect ? 'button' : undefined}
      onClick={onSelect}
      aria-pressed={onSelect ? selected : undefined}
      className={clsx(
        'text-left w-full p-4 sm:p-5 rounded-[12px] bg-white transition-all duration-[140ms] flex flex-col justify-between gap-2',
        selected ? 'border-2 border-[#0E4D5C] bg-[#F4F9F8]' : 'border border-[#CAD8D4]',
        onSelect && 'cursor-pointer hover:border-[#0E4D5C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4D5C]'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#496168]">{label}</span>
        {dateRange && <span className="text-[10px] font-medium text-[#536B72]">{dateRange}</span>}
      </div>
      <div className="text-2xl sm:text-3xl font-extrabold text-[#172D32] tabular-nums">{value}</div>
      {(comparison || explanation) && (
        <div className="space-y-0.5 text-[11px] text-[#496168]">
          {comparison && <p className="font-semibold text-[#0E4D5C]">{comparison}</p>}
          {explanation && <p className="leading-snug">{explanation}</p>}
        </div>
      )}
    </Tag>
  );
}

/** 5. Status Card — explicit status label + icon + recovery CTA */
export function StatusCard({
  tone = 'amber',
  title,
  statusLabel,
  description,
  action,
}: {
  tone?: 'amber' | 'danger' | 'info' | 'sage';
  title: string;
  statusLabel: string;
  description: string;
  action?: React.ReactNode;
}) {
  const styles = {
    amber: 'bg-[#FBF3DE] border-[#EED59B] text-[#6B4506]',
    danger: 'bg-[#FEF3F2] border-[#FECDCA] text-[#912018]',
    info: 'bg-[#EBF5FB] border-[#B8DAF0] text-[#155A84]',
    sage: 'bg-[#EAF1EF] border-[#CAD8D4] text-[#0E4D5C]',
  }[tone];
  const Icon = tone === 'danger' ? AlertCircle : tone === 'amber' ? AlertTriangle : tone === 'info' ? Info : CheckCircle2;
  return (
    <div role="status" className={clsx('p-4 rounded-[12px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3', styles)}>
      <div className="flex items-start gap-3">
        <Icon className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-[#172D32]">{title}</h3>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/80 border border-current/20">
              {statusLabel}
            </span>
          </div>
          <p className="text-xs mt-1 leading-relaxed">{description}</p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** 6. Selectable Card — farm, crop, or report selection with 2px active border & accessible state */
export function SelectableCard({
  selected,
  onSelect,
  title,
  subtitle,
  meta,
  badge,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  subtitle?: string;
  meta?: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={clsx(
        'text-left w-full p-4 rounded-[12px] transition-all duration-[180ms] ease-out active:scale-[0.99] cursor-pointer min-h-[72px]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4D5C] focus-visible:ring-offset-2',
        selected
          ? 'bg-[#F0F7F6] border-2 border-[#0E4D5C]'
          : 'bg-white border border-[#CAD8D4] hover:border-[#9CB3AD] hover:bg-[#FAFDFC]'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={clsx(
                'w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0',
                selected ? 'border-[#0E4D5C] bg-[#0E4D5C]' : 'border-[#9CB3AD] bg-white'
              )}
              aria-hidden="true"
            >
              {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </span>
            <span className="text-sm font-bold text-[#172D32] truncate">{title}</span>
          </div>
          {subtitle && <p className="text-xs text-[#496168] mt-1 pl-6 truncate">{subtitle}</p>}
        </div>
        {badge}
      </div>
      {meta && <div className="mt-2.5 pl-6">{meta}</div>}
    </button>
  );
}

// ============================================
// STAT / KPI CARD
// ============================================
export function StatCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'sage',
}: {
  label: string;
  value: React.ReactNode;
  sublabel?: string;
  icon?: React.ReactNode;
  tone?: 'sage' | 'amber' | 'danger' | 'info';
}) {
  const iconBg = {
    sage: 'bg-[#E6F1F3] text-[#0E4D5C]',
    amber: 'bg-[#FBF3DE] text-[#80560A]',
    danger: 'bg-[#FEF3F2] text-[#B42318]',
    info: 'bg-[#EBF5FB] text-[#1D74A8]',
  }[tone];

  return (
    <DSCard className="p-5 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#536B72]">{label}</span>
        {icon && <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', iconBg)}>{icon}</div>}
      </div>
      <div>
        <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172D32] tabular-nums">{value}</div>
        {sublabel && <p className="text-xs text-[#536B72] mt-1">{sublabel}</p>}
      </div>
    </DSCard>
  );
}

// ============================================
// PAGE HEADER & BREADCRUMBS
// ============================================
export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
}: {
  title: string;
  description?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#536B72] mb-2 flex-wrap">
            {breadcrumbs.map((bc, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />}
                {bc.href ? (
                  <Link href={bc.href} className="hover:text-[#0E4D5C] font-medium transition-colors">
                    {bc.label}
                  </Link>
                ) : (
                  <span className="text-[#0E4D5C] font-semibold">{bc.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172D32]">{title}</h1>
        {description && <p className="text-sm text-[#496168] mt-1 max-w-3xl">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

// ============================================
// EMPTY / ERROR / LOADING STATES
// ============================================
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-[#9CB3AD] bg-[#F3F6F5]/60">
      <div className="w-12 h-12 rounded-2xl bg-[#E6F1F3] text-[#0E4D5C] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-base font-bold text-[#172D32] mb-1">{title}</h3>
      <p className="text-sm text-[#496168] max-w-md mb-5">{description}</p>
      {action}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
  className,
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={clsx(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-sm',
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <DSButton variant="outline" size="sm" onClick={onRetry} className="border-[#FECDCA] text-[#B42318] hover:bg-white">
          Retry
        </DSButton>
      )}
    </div>
  );
}

export function InfoBanner({
  children,
  tone = 'sage',
  className,
}: {
  children: React.ReactNode;
  tone?: 'sage' | 'amber' | 'info';
  className?: string;
}) {
  const styles = {
    sage: 'bg-[#E6F1F3] border-[#BDD8DC] text-[#0E4D5C]',
    amber: 'bg-[#FBF3DE] border-[#EED59B] text-[#7A4F07]',
    info: 'bg-[#EBF5FB] border-[#B8DAF0] text-[#1D74A8]',
  }[tone];
  const Icon = tone === 'amber' ? AlertTriangle : Info;
  return (
    <div className={clsx('flex items-start gap-2.5 p-3.5 rounded-xl border text-xs sm:text-sm leading-relaxed', styles, className)}>
      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
      <div className="flex-1">{children}</div>
    </div>
  );
}

export function LoadingSkeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse bg-[#DFE9E8] rounded-xl', className)} aria-hidden="true" />;
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading table data">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <LoadingSkeleton key={c} className="h-5" />
          ))}
        </div>
      ))}
    </div>
  );
}

// ============================================
// PAGINATION
// ============================================
export function Pagination({
  page,
  pages,
  total,
  onPageChange,
}: {
  page: number;
  pages: number;
  total?: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (pages <= 1 && !total) return null;
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3 border-t border-[#DCE7E4] text-xs text-[#496168]">
      <span className="tabular-nums">
        Page <strong className="text-[#172D32]">{page}</strong> of <strong className="text-[#172D32]">{Math.max(1, pages)}</strong>
        {typeof total === 'number' && ` · ${total.toLocaleString()} records`}
      </span>
      <div className="flex items-center gap-2">
        <DSButton variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="w-4 h-4" /> Prev
        </DSButton>
        <DSButton variant="outline" size="sm" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
          Next <ChevronRight className="w-4 h-4" />
        </DSButton>
      </div>
    </div>
  );
}

// ============================================
// ACCESSIBLE MODAL & CONFIRM DIALOG
// ============================================
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const maxW = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#081E26]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={clsx('w-full bg-white rounded-2xl border border-[#CAD8D4] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden', maxW)}>
        <div className="px-6 py-4 border-b border-[#DCE7E4] flex items-start justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-[#172D32]">{title}</h2>
            {description && <p className="text-xs text-[#536B72] mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[#536B72] hover:bg-[#EAF1EF] hover:text-[#172D32] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto custom-scroll">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-[#496168] leading-relaxed mb-6">{description}</p>
      <div className="flex items-center justify-end gap-2">
        <DSButton variant="outline" onClick={onClose} disabled={loading}>
          Cancel
        </DSButton>
        <DSButton variant={destructive ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </DSButton>
      </div>
    </Modal>
  );
}

// ============================================
// TOAST NOTIFICATION SYSTEM
// ============================================
interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

interface ToastContextValue {
  notify: (message: string, type?: ToastItem['type']) => void;
}

const ToastContext = createContext<ToastContextValue>({ notify: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismiss = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-4 right-4 z-[120] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((t) => {
          const styles = {
            success: 'bg-[#0E4D5C] text-white border-[#0D3B46]',
            error: 'bg-[#B42318] text-white border-[#912018]',
            warning: 'bg-[#80560A] text-white border-[#6E4707]',
            info: 'bg-[#1D74A8] text-white border-[#155A84]',
          }[t.type];
          const Icon =
            t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : t.type === 'warning' ? AlertTriangle : Info;
          return (
            <div
              key={t.id}
              className={clsx(
                'pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm',
                styles
              )}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="flex-1 leading-snug">{t.message}</span>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss notification" className="opacity-80 hover:opacity-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
