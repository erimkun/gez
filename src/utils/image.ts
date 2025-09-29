/**
 * Utility helpers for working with remote image URLs.
 */

const GOOGLE_PHOTO_SIZE_REGEX = /=s\d+$/i;

/**
 * Normalize remote image URLs to reduce the chance of provider-specific errors.
 */
export function sanitizeRemoteImageUrl(rawUrl: string): string {
  if (!rawUrl) return rawUrl;
  const prefixed = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl;
  if (prefixed.startsWith('/')) return prefixed;

  if (prefixed.includes('lh3.googleusercontent.com')) {
    return prefixed.replace(GOOGLE_PHOTO_SIZE_REGEX, '=s640');
  }

  if (prefixed.includes('streetviewpixels-pa.googleapis.com')) {
    try {
      const url = new URL(prefixed);
      const thumbFov = url.searchParams.get('thumbfov');
      if (thumbFov && /^s\d+$/i.test(thumbFov)) {
        url.searchParams.set('thumbfov', thumbFov.slice(1));
      }
      url.searchParams.set('w', url.searchParams.get('w') ?? '400');
      url.searchParams.set('h', url.searchParams.get('h') ?? '400');
      return url.toString();
    } catch (error) {
      console.debug('[image-utils] failed to normalize streetview url', error);
      return prefixed;
    }
  }

  return prefixed;
}

/**
 * Wrap remote URLs with the images.weserv.nl proxy to mitigate hotlink restrictions.
 */
export function buildProxiedImageUrl(rawUrl: string): string {
  if (!rawUrl) return rawUrl;
  const sanitized = sanitizeRemoteImageUrl(rawUrl);
  if (sanitized.startsWith('/')) return sanitized;
  return `https://images.weserv.nl/?url=${encodeURIComponent(sanitized)}&w=400&h=400&fit=cover&output=webp&dpr=1`;
}
