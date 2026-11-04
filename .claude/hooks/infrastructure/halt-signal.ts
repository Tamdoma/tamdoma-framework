/**
 * HALT SIGNAL MATCHER
 *
 * The one exported halt/failed line matcher. A halt is a line starting
 * with `HALT:` (uppercase, column 0); a failed signal is a whole trimmed
 * `status: failed` line (case-insensitive). The earliest matching line in
 * text order wins; `line` is the raw untrimmed line for consumers to
 * compare and interpolate.
 */

export function matchHaltSignal(text: string): { kind: 'halt' | 'failed'; line: string } | null {
  for (const line of text.split('\n')) {
    if (line.startsWith('HALT:')) {
      return { kind: 'halt', line };
    }
    if (/^status:\s*failed$/i.test(line.trim())) {
      return { kind: 'failed', line };
    }
  }
  return null;
}
