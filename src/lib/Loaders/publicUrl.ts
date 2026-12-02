/**
 * Prefixes root-relative public paths (e.g. `/json/config/items.json`) with the Vite `base`,
 * so the game keeps working when it's served from a sub-path. Other URLs are returned untouched.
 */
export function resolvePublicUrl(path: string): string {
  if (!path.startsWith('/') || path.startsWith('//')) {
    return path;
  }

  return `${import.meta.env.BASE_URL}${path.slice(1)}`;
}
