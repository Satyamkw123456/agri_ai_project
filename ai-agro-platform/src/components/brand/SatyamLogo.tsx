'use client';

import Image from 'next/image';
import Link from 'next/link';
import { clsx } from 'clsx';

export type LogoVariant =
  | 'header'
  | 'sidebar'
  | 'footer'
  | 'mobile'
  | 'login'
  | 'stacked'
  | 'admin'
  | 'symbol'
  | 'mono';

interface AssetSpec {
  src: string;
  width: number;
  height: number;
}

/**
 * Intrinsic dimensions match each SVG's natural viewBox exactly so logos
 * never stretch or distort across desktop, tablet, or mobile viewports:
 * - satyam-agrotech-horizontal.svg : 580 x 96  (6.04:1)
 * - satyam-agrotech-logo/light/dark/mono.svg : 560 x 140 (4.00:1)
 * - satyam-agrotech-stacked.svg    : 360 x 296 (1.22:1)
 * - satyam-agrotech-symbol.svg     : 240 x 240 (1.00:1)
 */
const VARIANT_CONFIG: Record<LogoVariant, { light: AssetSpec; dark: AssetSpec }> = {
  header: {
    light: { src: '/brand/satyam-agrotech-horizontal.svg', width: 218, height: 36 },
    dark: { src: '/brand/satyam-agrotech-dark.svg', width: 152, height: 38 },
  },
  sidebar: {
    light: { src: '/brand/satyam-agrotech-logo.svg', width: 168, height: 42 },
    dark: { src: '/brand/satyam-agrotech-dark.svg', width: 168, height: 42 },
  },
  footer: {
    light: { src: '/brand/satyam-agrotech-light.svg', width: 184, height: 46 },
    dark: { src: '/brand/satyam-agrotech-dark.svg', width: 184, height: 46 },
  },
  mobile: {
    light: { src: '/brand/satyam-agrotech-symbol.svg', width: 36, height: 36 },
    dark: { src: '/brand/satyam-agrotech-symbol.svg', width: 36, height: 36 },
  },
  stacked: {
    light: { src: '/brand/satyam-agrotech-stacked.svg', width: 160, height: 132 },
    dark: { src: '/brand/satyam-agrotech-dark.svg', width: 184, height: 46 },
  },
  login: {
    light: { src: '/brand/satyam-agrotech-stacked.svg', width: 170, height: 140 },
    dark: { src: '/brand/satyam-agrotech-dark.svg', width: 196, height: 49 },
  },
  admin: {
    light: { src: '/brand/satyam-agrotech-horizontal.svg', width: 181, height: 30 },
    dark: { src: '/brand/satyam-agrotech-dark.svg', width: 144, height: 36 },
  },
  symbol: {
    light: { src: '/brand/satyam-agrotech-symbol.svg', width: 40, height: 40 },
    dark: { src: '/brand/satyam-agrotech-symbol.svg', width: 40, height: 40 },
  },
  mono: {
    light: { src: '/brand/satyam-agrotech-mono.svg', width: 180, height: 45 },
    dark: { src: '/brand/satyam-agrotech-mono.svg', width: 180, height: 45 },
  },
};

export interface SatyamLogoProps {
  variant?: LogoVariant;
  /** Render the light-ink dark-surface variant explicitly (safe regardless of OS prefers-color-scheme). */
  dark?: boolean;
  /** Target link URL. Pass null or empty string to render without a link wrapper. */
  href?: string | null;
  /** Optional square pixel override for symbol / mobile variants, or explicit width override maintaining aspect ratio. */
  size?: number;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
  alt?: string;
}

export function SatyamLogo({
  variant = 'header',
  dark = false,
  href = '/',
  size,
  className,
  imageClassName,
  priority = false,
  alt = 'Satyam Agrotech',
}: SatyamLogoProps) {
  const asset = dark ? VARIANT_CONFIG[variant].dark : VARIANT_CONFIG[variant].light;
  const aspectRatio = asset.width / asset.height;

  const renderWidth = size ? (variant === 'symbol' || variant === 'mobile' ? size : Math.round(size * aspectRatio)) : asset.width;
  const renderHeight = size ?? asset.height;

  const content = (
    <span className={clsx('inline-flex items-center shrink-0 select-none', className)}>
      <Image
        src={asset.src}
        alt={alt}
        width={renderWidth}
        height={renderHeight}
        priority={priority}
        unoptimized
        className={clsx('max-w-full object-contain', imageClassName)}
        style={{ width: `${renderWidth}px`, height: 'auto' }}
      />
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label={`${alt} Home`}
      className="inline-flex items-center shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#49B6D6] focus-visible:ring-offset-2"
    >
      {content}
    </Link>
  );
}
