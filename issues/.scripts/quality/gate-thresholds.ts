import * as fs from 'node:fs';
import * as path from 'node:path';
import * as yaml from 'js-yaml';

// The complexity thresholds are config values and nothing else: issues/config.yaml carries the five
// numbers under `gate.thresholds`, the gate writes them beside its effective tsconfig, and
// eslint.config.mjs reads that file. No copy of a threshold lives in code. The lifecycle codec drops
// unknown top-level keys, so the block is read here from the raw file rather than through readConfig.
export interface GateThresholds {
  readonly cyclomatic: number;
  readonly cognitive: number;
  readonly max_depth: number;
  readonly function_lines: number;
  readonly params: number;
}

export const GATE_THRESHOLD_KEYS = ['cyclomatic', 'cognitive', 'max_depth', 'function_lines', 'params'] as const;

// The complexity family: the lint rules whose findings are scoped to the item's diff, each with the
// threshold key that bounds it.
export const COMPLEXITY_RULES: Readonly<Record<string, keyof GateThresholds>> = {
  complexity: 'cyclomatic',
  'sonarjs/cognitive-complexity': 'cognitive',
  'max-depth': 'max_depth',
  'max-lines-per-function': 'function_lines',
  'max-params': 'params'
};

export const EFFECTIVE_THRESHOLDS_FILE = 'gate-thresholds.json';

function thresholdInteger(record: Record<string, unknown>, key: string, source: string): number {
  const value = record[key];
  if (!Number.isInteger(value) || (value as number) <= 0) {
    throw new Error(`Expected ${source}.gate.thresholds.${key} to be a positive integer, got ${JSON.stringify(value)}`);
  }
  return value as number;
}

export function parseGateThresholds(raw: string, source: string): GateThresholds {
  const document = yaml.load(raw);
  const gate = (document as { gate?: unknown } | null)?.gate;
  if (typeof gate !== 'object' || gate === null) throw new Error(`Expected ${source} to declare a gate block`);
  const thresholds = (gate as { thresholds?: unknown }).thresholds;
  if (typeof thresholds !== 'object' || thresholds === null) {
    throw new Error(`Expected ${source}.gate to declare thresholds`);
  }
  const record = thresholds as Record<string, unknown>;
  const unknown = Object.keys(record).filter((key) => !(GATE_THRESHOLD_KEYS as readonly string[]).includes(key));
  if (unknown.length > 0) throw new Error(`Unexpected ${source}.gate.thresholds keys: ${unknown.join(', ')}`);
  return {
    cyclomatic: thresholdInteger(record, 'cyclomatic', source),
    cognitive: thresholdInteger(record, 'cognitive', source),
    max_depth: thresholdInteger(record, 'max_depth', source),
    function_lines: thresholdInteger(record, 'function_lines', source),
    params: thresholdInteger(record, 'params', source)
  };
}

export function readGateThresholds(repoRoot: string): GateThresholds {
  const configPath = path.join(repoRoot, 'issues', 'config.yaml');
  return parseGateThresholds(fs.readFileSync(configPath, 'utf8'), 'issues/config.yaml');
}

// Written into the directory the effective tsconfig lives in; eslint.config.mjs finds it as that
// file's sibling, so every lint invocation carrying ISSUES_QUALITY_TSCONFIG carries the thresholds.
export function writeEffectiveThresholds(effectiveTsconfig: string, thresholds: GateThresholds): string {
  const target = path.join(path.dirname(effectiveTsconfig), EFFECTIVE_THRESHOLDS_FILE);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(thresholds, null, 2)}\n`);
  return target;
}

export function readEffectiveThresholds(effectiveTsconfig: string): GateThresholds {
  const source = path.join(path.dirname(effectiveTsconfig), EFFECTIVE_THRESHOLDS_FILE);
  return JSON.parse(fs.readFileSync(source, 'utf8')) as GateThresholds;
}
