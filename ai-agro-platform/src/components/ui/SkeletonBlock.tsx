import React from 'react';
import { clsx } from 'clsx';

interface SkeletonBlockProps {
  h?: string;
  w?: string;
  rounded?: string;
  className?: string;
}

export function SkeletonBlock({ h, w, rounded = 'rounded', className }: SkeletonBlockProps) {
  const style: React.CSSProperties = {};
  if (h && !h.startsWith('h-')) style.height = h;
  if (w && !w.startsWith('w-')) style.width = w;

  return (
    <div
      style={style}
      className={clsx(
        'animate-pulse bg-gray-200',
        h && h.startsWith('h-') ? h : '',
        w && w.startsWith('w-') ? w : 'w-full',
        rounded,
        className
      )}
    />
  );
}

interface SkeletonCardProps {
  lines?: number;
  className?: string;
}

export function SkeletonCard({ lines = 3, className }: SkeletonCardProps) {
  return (
    <div className={clsx('bg-white rounded-2xl shadow-sm border border-border p-6', className)}>
      <div className="flex gap-4 mb-6">
        <SkeletonBlock h="h-12" w="w-12" rounded="rounded-xl" />
        <div className="flex-1 space-y-2 py-1">
          <SkeletonBlock h="h-4" w="w-1/3" />
          <SkeletonBlock h="h-3" w="w-1/4" />
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <SkeletonBlock key={i} h="h-3" w={i === lines - 1 ? 'w-2/3' : 'w-full'} />
        ))}
      </div>
    </div>
  );
}
