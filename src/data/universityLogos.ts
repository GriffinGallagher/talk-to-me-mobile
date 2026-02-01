/**
 * Optional fallback logo URLs when a university has no logo_url in the database.
 * Keys must match university names from the universities table exactly.
 * Only add URLs you've verified load correctly (e.g. from your own storage or a reliable CDN).
 * If a URL fails to load, the UI will show the graduation cap icon instead.
 */
export const UNIVERSITY_LOGO_URLS: Record<string, string> = {
  // Add entries here once you have working logo URLs (e.g. from Supabase Storage or a CDN).
  // Example: "Ohio State University": "https://your-cdn.com/osu-logo.png",
};

/**
 * Returns the logo URL for a university: prefers the database logo_url,
 * then falls back to the static map. Returns null if neither is available.
 */
export function getUniversityLogoUrl(
  name: string | null | undefined,
  dbLogoUrl: string | null | undefined
): string | null {
  if (dbLogoUrl) return dbLogoUrl;
  if (!name) return null;
  return UNIVERSITY_LOGO_URLS[name] ?? null;
}
