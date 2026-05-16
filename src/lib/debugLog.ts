import { versionLine } from './version';

interface LogEntry {
  ts: string;
  level: 'error' | 'warn';
  message: string;
}

const BUFFER: LogEntry[] = [];
const MAX = 50;

/** Append an entry to the in-memory ring buffer (oldest dropped past MAX). */
export function recordDebug(level: LogEntry['level'], message: string): void {
  BUFFER.push({ ts: new Date().toISOString(), level, message });
  if (BUFFER.length > MAX) BUFFER.shift();
}

function header(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
  return [
    `PMOSync ${versionLine()}`,
    `Generated ${new Date().toISOString()}`,
    `UA: ${ua}`,
  ].join('\n');
}

/**
 * Render the buffer as plain text for the Settings "Debug log" view.
 * The header (version, commit, timestamp, UA) is always included so a
 * pasted log identifies the build without the user having to add it.
 */
export function getDebugLog(): string {
  const body =
    BUFFER.length === 0
      ? 'No errors recorded this session.'
      : BUFFER.map(
          (e) => `[${e.ts}] ${e.level.toUpperCase()}: ${e.message}`,
        ).join('\n');
  return `${header()}\n\n${body}`;
}

/**
 * Wire global error handlers into the buffer. Zero-telemetry means errors
 * only live locally — this gives users something to paste into an issue.
 * Call once from main.tsx before render.
 */
export function installDebugCapture(): void {
  window.addEventListener('error', (e) => {
    recordDebug('error', e.message);
  });
  window.addEventListener('unhandledrejection', (e) => {
    recordDebug('error', `Unhandled rejection: ${String(e.reason)}`);
  });
}
