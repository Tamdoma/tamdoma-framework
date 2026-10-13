// Type surface for playback-probe.mjs (sibling). hooks/tests/playback-probe.test.ts imports this module.

export interface PlaybackProbeMap {
  schema: string;
  artifact: { path: string; sha256: string };
  items: Record<string, unknown>[];
}

export interface PlaybackProbeRecord {
  schema: string;
  artifact: { path: string; sha256: string };
  items: Record<string, unknown>[];
  [key: string]: unknown;
}

export function validatePlaybackMap(map: unknown): string[];
export const TOGGLE_POINT_EXPR: (sel: string) => string;
export const PAUSE_AWAY_EXPR: (sel: string) => string;
export const PAUSE_BACK_EXPR: (sel: string) => string;
export function measurePausePersist(browser: unknown, target: string, sel: string): Promise<Record<string, unknown>>;
export function runPlaybackProbe(browser: unknown, url: string, map: PlaybackProbeMap, requests?: unknown): Promise<PlaybackProbeRecord>;
