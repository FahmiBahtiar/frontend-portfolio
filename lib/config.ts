/**
 * Centralized runtime configuration. Single source of truth for environment
 * values so call sites don't each re-read process.env with their own fallback
 * (which drifts and hides typos). Safe to import from server, client, and edge
 * code — NEXT_PUBLIC_* values are inlined at build time.
 */

const RAW_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'https://api.blimbing.me'
    : 'http://localhost:3001');

/** Public site origin (used for SEO: canonical, sitemap, robots, metadata). */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://blimbing.me';

function resolveClientApiBaseUrl(): string {
  if (typeof window !== 'undefined' && RAW_API_BASE_URL.startsWith('http')) {
    try {
      const apiOrigin = new URL(RAW_API_BASE_URL).origin;
      if (apiOrigin !== window.location.origin) {
        if (process.env.NODE_ENV === 'development') {
          return '/api/dev-proxy';
        }
        const siteOrigin = new URL(SITE_URL).origin;
        if (window.location.origin !== siteOrigin) {
          return '/api/public';
        }
      }
    } catch {
      // Fall back to raw URL if parsing fails
    }
  }
  return RAW_API_BASE_URL;
}

/** Base URL of the NestJS backend API (uses same-origin proxy in browser when cross-origin on non-production origins). */
export const API_BASE_URL = resolveClientApiBaseUrl();

/** Server-side internal API URL for server-to-server calls (falls back to RAW_API_BASE_URL). */
export const INTERNAL_API_URL =
  process.env.INTERNAL_API_URL || RAW_API_BASE_URL;
