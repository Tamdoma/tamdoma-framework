import { ValidatorHalt, type SkipMarker, type Violation } from './types';

const SKIP_PATTERN = /^<!--\s*pv-skip:\s*(.*?)\s*-->$/;

export function parseSkipMarker(line: string, lineNumber: number): SkipMarker | null {
  const match = line.trim().match(SKIP_PATTERN);
  if (!match) return null;
  const reason = match[1].trim();
  if (reason.length === 0) throw new ValidatorHalt('EMPTY_SKIP_REASON', `Empty pv-skip reason at line ${lineNumber}`);
  return { line: lineNumber, reason };
}

export function noTargetViolation(file: string, line: number): Violation {
  return {
    file,
    line,
    paragraph_excerpt: '<!-- pv-skip -->',
    rule: 'skip-marker-no-target',
    evidence: 'Safe-skip marker has no following paragraph target.'
  };
}
