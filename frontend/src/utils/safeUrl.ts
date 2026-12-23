/** Path of a link inside this site, null for anything else. Protects from redirects to other sites. */
export function toSafeInternalPath(url: unknown, origin: string = window.location.origin): string | null {
  if (typeof url !== 'string' || !url) return null;
  try {
    const parsed = new URL(url, origin);
    // A path like "/.//evil.test" becomes "//evil.test", which is an address of another site.
    if (parsed.origin !== origin || parsed.pathname.startsWith('//')) return null;
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return null;
  }
}
