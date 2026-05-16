export type Platform = 'android' | 'ios' | 'desktop' | 'other';

export function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (
    /iphone|ipad|ipod/i.test(ua) ||
    // iPadOS 13+ reports as MacIntel — touch points disambiguate it.
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
    return 'ios';
  if (/Macintosh|Windows|Linux/i.test(ua)) return 'desktop';
  return 'other';
}

/** True when running as an installed PWA rather than a browser tab. */
export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari exposes this non-standard flag instead.
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}
