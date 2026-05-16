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

/** Render the buffer as plain text for the Settings "Debug log" view. */
export function getDebugLog(): string {
  if (BUFFER.length === 0) return 'No errors recorded this session.';
  return BUFFER.map(
    (e) => `[${e.ts}] ${e.level.toUpperCase()}: ${e.message}`,
  ).join('\n');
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
