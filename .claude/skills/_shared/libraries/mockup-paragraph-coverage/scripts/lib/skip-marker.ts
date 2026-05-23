import { CoverageHalt, type SkipMarker } from './types';

const markerPattern = /^<!--\s*mockup-skip:\s*(.*?)\s*-->$/;

export function readSkipMarker(line: string, lineNumber: number): SkipMarker | undefined {
  const match = line.match(markerPattern);
  if (match === null) return undefined;
  const reason = match[1].trim();
  if (reason.length === 0) {
    throw new CoverageHalt('MARKER_EMPTY_REASON', `mockup-skip marker at line ${lineNumber} has an empty reason`);
  }
  return { line: lineNumber, reason };
}

export function haltNoTarget(marker: SkipMarker): never {
  throw new CoverageHalt('MARKER_NO_TARGET', `mockup-skip marker at line ${marker.line} has no following paragraph`);
}
