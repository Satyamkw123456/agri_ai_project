/**
 * Product Experience Mode Helper
 *
 * - Default ('web'): Public website + Farmer app (/dashboard) + Web-only Admin portal (/admin)
 * - Farmer-only ('farmer'): Intended for packaged Android APK / AAB builds.
 *   Excludes ALL admin UI links, admin login buttons, and admin routes completely.
 *   Backend RBAC enforces authorization independently regardless of frontend mode.
 */
export const APP_MODE = (process.env.NEXT_PUBLIC_APP_MODE || 'web').toLowerCase();

export function isFarmerOnlyBuild(): boolean {
  return APP_MODE === 'farmer';
}
