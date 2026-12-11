import { config } from "./env.js";

/**
 * Turns a database image path (for example `uploads/foo.webp`) into an absolute
 * URL. Absolute URLs are returned unchanged.
 */
export function assetUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  try {
    return new URL(path.replace(/^\/+/, ""), config.assetBaseUrl).toString();
  } catch {
    return path;
  }
}

/**
 * Parses a JSON array stored in a `longtext` column. Returns an empty array for
 * null, invalid or non-array values.
 */
export function parseJsonArray(value: string | null | undefined): unknown[] {
  if (!value) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
