/**
 * Build identity. `APP_VERSION` is the semver from package.json;
 * `BUILD_COMMIT` is the short git SHA (or 'dev' when git isn't reachable).
 * Both come from Vite's `define` — see vite.config.ts.
 *
 * Surface them anywhere a user might quote them back: the Settings About
 * card and the auto-prefixed Debug log header are the canonical spots.
 */
export const APP_VERSION: string = __APP_VERSION__;
export const BUILD_COMMIT: string = __BUILD_COMMIT__;

/** One-line identifier suitable for UI + bug-report copy-paste. */
export function versionLine(): string {
  return `v${APP_VERSION} · ${BUILD_COMMIT}`;
}
