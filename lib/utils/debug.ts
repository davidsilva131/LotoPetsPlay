/**
 * Utility for debugging
 * Dev: logs automatically to browser console
 * Production: window.__DEBUG__ = true OR localStorage.setItem('debug', 'true')
 */
declare global {
  interface Window {
    __DEBUG__?: boolean;
  }
}

export function debug(...args: unknown[]) {
  if (typeof window !== 'undefined') {
    if (
      process.env.NODE_ENV === 'development' ||
      window.__DEBUG__ ||
      localStorage.getItem('debug') === 'true'
    ) {
      // eslint-disable-next-line no-console
      console.log('[DEBUG]', ...args);
    }
  } else {
    if (process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEBUG === 'true') {
      // eslint-disable-next-line no-console
      console.log('[DEBUG]', ...args);
    }
  }
}
