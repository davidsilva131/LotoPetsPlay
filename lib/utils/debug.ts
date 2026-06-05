/**
 * Utility for debugging - only logs when NEXT_PUBLIC_DEBUG=true
 * In production (flag not set), this function is a no-op
 */
export function debug(...args: unknown[]) {
  if (process.env.NEXT_PUBLIC_DEBUG === 'true') {
    // eslint-disable-next-line no-console
    console.log('[DEBUG]', ...args);
  }
}
