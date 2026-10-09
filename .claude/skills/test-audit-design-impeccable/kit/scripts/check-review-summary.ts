// Validates a rendered-variant-review summary.json against the state rules.
// Usage:
//   bun check-review-summary.ts --summary <path>   check one summary file (exit 0/1)
//   bun check-review-summary.ts --self-test        run inline fixtures (exit 0/1)
import { readFileSync } from 'node:fs';

const SCHEMA = 'variant-review-summary-v1';
const P1_VALUES = new Set(['pass', 'fail']);
const P2_VALUES = new Set(['distinct', 'converged', 'not_applicable']);
const REPAIR_VALUES = new Set(['none', 'pending', 'repaired', 'halted']);

interface SummaryVariant {
  id: string;
  file: string;
  files: Array<{ path: string; sha256: string }>;
  p1: 'pass' | 'fail';
  p2: 'distinct' | 'converged' | 'not_applicable';
  repair: 'none' | 'pending' | 'repaired' | 'halted';
  evidence: string;
  // Optional rendered motion-probe record name (variant-NN-probe.json);
  // absent or null when no probe map was authored for the artifact.
  probe?: string | null;
  // Optional rendered playback-probe record name (variant-NN-playback.json);
  // absent or null when no playback probe map was authored for the artifact.
  playback_probe?: string | null;
}

interface ReviewSummary {
  schema: string;
  accepted: boolean;
  variants: SummaryVariant[];
  recheck: { repaired: string | null; p1: unknown[]; p2: unknown[] };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0;

function checkSummary(raw: unknown): string[] {
  const violations: string[] = [];
  if (!isRecord(raw)) return ['summary is not an object'];
  if (raw.schema !== SCHEMA) violations.push(`schema must be ${SCHEMA}`);
  if (typeof raw.accepted !== 'boolean') violations.push('accepted must be a boolean');
  if (!Array.isArray(raw.variants)) violations.push('variants must be an array');
  const recheck: unknown = raw.recheck;
  if (!isRecord(recheck)) {
    violations.push('recheck must be an object');
  } else {
    if (!(recheck.repaired === null || isNonEmptyString(recheck.repaired))) {
      violations.push('recheck.repaired must be a variant id or null');
    }
    if (!Array.isArray(recheck.p1)) violations.push('recheck.p1 must be an array');
    if (!Array.isArray(recheck.p2)) violations.push('recheck.p2 must be an array');
  }
  if (violations.length > 0 || !Array.isArray(raw.variants)) return violations;

  const variants = raw.variants as unknown[];
  const ids = new Set<string>();
  for (const entry of variants) {
    if (!isRecord(entry)) {
      violations.push('variant entry is not an object');
      continue;
    }
    const label = isNonEmptyString(entry.id) ? entry.id : '<unknown>';
    if (!isNonEmptyString(entry.id)) violations.push('variant missing id');
    if (ids.has(label)) violations.push(`duplicate variant id: ${label}`);
    ids.add(label);
    if (!isNonEmptyString(entry.file)) violations.push(`${label}: file must be a non-empty string`);
    if (!Array.isArray(entry.files) || !entry.files.every((f) => isRecord(f) && isNonEmptyString(f.path) && isNonEmptyString(f.sha256))) {
      violations.push(`${label}: files must be an array of {path, sha256}`);
    }
    if (typeof entry.p1 !== 'string' || !P1_VALUES.has(entry.p1)) violations.push(`${label}: p1 must be pass|fail`);
    if (typeof entry.p2 !== 'string' || !P2_VALUES.has(entry.p2)) violations.push(`${label}: p2 must be distinct|converged|not_applicable`);
    if (typeof entry.repair !== 'string' || !REPAIR_VALUES.has(entry.repair)) violations.push(`${label}: repair must be none|pending|repaired|halted`);
    if (!isNonEmptyString(entry.evidence)) violations.push(`${label}: evidence must be a non-empty string`);
    if (entry.probe !== undefined && entry.probe !== null && !isNonEmptyString(entry.probe)) {
      violations.push(`${label}: probe must be a non-empty string or null`);
    }
    if (entry.playback_probe !== undefined && entry.playback_probe !== null && !isNonEmptyString(entry.playback_probe)) {
      violations.push(`${label}: playback_probe must be a non-empty string or null`);
    }
  }
  if (violations.length > 0) return violations;

  const list = variants as SummaryVariant[];
  if (list.length < 1) violations.push(`variants must contain at least 1 entry, found ${list.length}`);
  for (const v of list) {
    if (list.length === 1 && v.p2 !== 'not_applicable') {
      violations.push(`${v.id}: p2 must be not_applicable for a single-artifact review`);
    }
    if (list.length > 1 && v.p2 === 'not_applicable') {
      violations.push(`${v.id}: p2 not_applicable requires a single-artifact set`);
    }
  }

  const acceptedExpected = list.every((v) => v.p1 === 'pass' && v.p2 !== 'converged');
  if (raw.accepted !== acceptedExpected) {
    violations.push(`accepted is ${String(raw.accepted)} but verdicts imply ${acceptedExpected}`);
  }

  const repairedId = isRecord(recheck) && isNonEmptyString(recheck.repaired) ? recheck.repaired : null;
  const repairedVariant = repairedId === null ? undefined : list.find((v) => v.id === repairedId);
  if (repairedId !== null && repairedVariant === undefined) {
    violations.push(`recheck.repaired names unknown variant: ${repairedId}`);
  }
  if (repairedVariant !== undefined && repairedVariant.repair !== 'repaired' && repairedVariant.repair !== 'halted') {
    violations.push(`${repairedId}: recheck.repaired names a variant with repair ${repairedVariant.repair}; a variant gets at most one repair`);
  }
  for (const v of list) {
    if ((v.repair === 'repaired' || v.repair === 'halted') && v.id !== repairedId) {
      violations.push(`${v.id}: repair ${v.repair} is not recorded in recheck.repaired`);
    }
    if (v.repair === 'repaired' && v.p2 === 'converged') {
      violations.push(`${v.id}: converged again after repair: repaired; repair must be halted`);
    }
  }
  return violations;
}

const variant = (id: string, p1: 'pass' | 'fail', p2: SummaryVariant['p2'], repair: SummaryVariant['repair'], probe?: string | null, playbackProbe?: string | null): SummaryVariant => ({
  id,
  file: `${id}-fixture.html`,
  files: [{ path: `${id}-fixture.html`, sha256: '0'.repeat(64) }],
  p1,
  p2,
  repair,
  evidence: `_variant-review/${id}.json`,
  ...(probe !== undefined ? { probe } : {}),
  ...(playbackProbe !== undefined ? { playback_probe: playbackProbe } : {})
});

const summary = (accepted: boolean, variants: SummaryVariant[], recheck: ReviewSummary['recheck']): ReviewSummary => ({
  schema: SCHEMA,
  accepted,
  variants,
  recheck
});

const SELF_TEST_CASES: Array<{ name: string; summary: ReviewSummary; expectValid: boolean }> = [
  {
    name: 'all-3-present-accepted',
    summary: summary(true, [variant('variant-01', 'pass', 'distinct', 'none'), variant('variant-02', 'pass', 'distinct', 'none'), variant('variant-03', 'pass', 'distinct', 'none')], { repaired: null, p1: [], p2: [] }),
    expectValid: true
  },
  {
    name: 'shared-hard-requirement-section-accepted',
    // All three variants share the required hero+contact structure; shared
    // hard-requirement structure is never a repair target, so all are distinct.
    summary: summary(true, [variant('variant-01', 'pass', 'distinct', 'none'), variant('variant-02', 'pass', 'distinct', 'none'), variant('variant-03', 'pass', 'distinct', 'none')], { repaired: null, p1: [], p2: [] }),
    expectValid: true
  },
  {
    name: 'isolated-repair-recheck',
    summary: summary(true, [variant('variant-01', 'pass', 'distinct', 'none'), variant('variant-02', 'pass', 'distinct', 'repaired'), variant('variant-03', 'pass', 'distinct', 'none')], { repaired: 'variant-02', p1: ['pass'], p2: ['distinct'] }),
    expectValid: true
  },
  {
    name: 'repaired-then-converged-halted',
    summary: summary(false, [variant('variant-01', 'pass', 'distinct', 'none'), variant('variant-02', 'pass', 'converged', 'halted'), variant('variant-03', 'pass', 'distinct', 'none')], { repaired: 'variant-02', p1: ['pass'], p2: ['converged'] }),
    expectValid: true
  },
  {
    name: 'single-variant-not-applicable-accepted',
    summary: summary(true, [variant('variant-01', 'pass', 'not_applicable', 'none')], { repaired: null, p1: [], p2: [] }),
    expectValid: true
  },
  {
    name: 'single-variant-distinct-rejected',
    summary: summary(true, [variant('variant-01', 'pass', 'distinct', 'none')], { repaired: null, p1: [], p2: [] }),
    expectValid: false
  },
  {
    name: 'two-variant-not-applicable-rejected',
    summary: summary(true, [variant('variant-01', 'pass', 'distinct', 'none'), variant('variant-02', 'pass', 'not_applicable', 'none')], { repaired: null, p1: [], p2: [] }),
    expectValid: false
  },
  {
    name: 'zero-variants',
    summary: summary(true, [], { repaired: null, p1: [], p2: [] }),
    expectValid: false
  },
  {
    name: 'probe-null-accepted',
    summary: summary(true, [variant('variant-01', 'pass', 'not_applicable', 'none', null)], { repaired: null, p1: [], p2: [] }),
    expectValid: true
  },
  {
    name: 'probe-path-accepted',
    summary: summary(true, [variant('variant-01', 'pass', 'not_applicable', 'none', 'variant-01-probe.json')], { repaired: null, p1: [], p2: [] }),
    expectValid: true
  },
  {
    name: 'probe-empty-string-rejected',
    summary: summary(true, [variant('variant-01', 'pass', 'not_applicable', 'none', '')], { repaired: null, p1: [], p2: [] }),
    expectValid: false
  },
  {
    name: 'playback-probe-null-accepted',
    summary: summary(true, [variant('variant-01', 'pass', 'not_applicable', 'none', undefined, null)], { repaired: null, p1: [], p2: [] }),
    expectValid: true
  },
  {
    name: 'playback-probe-path-accepted',
    summary: summary(true, [variant('variant-01', 'pass', 'not_applicable', 'none', undefined, 'variant-01-playback.json')], { repaired: null, p1: [], p2: [] }),
    expectValid: true
  },
  {
    name: 'playback-probe-empty-string-rejected',
    summary: summary(true, [variant('variant-01', 'pass', 'not_applicable', 'none', undefined, '')], { repaired: null, p1: [], p2: [] }),
    expectValid: false
  },
  {
    name: 'accepted-mismatch',
    summary: summary(true, [variant('variant-01', 'pass', 'distinct', 'none'), variant('variant-02', 'fail', 'distinct', 'pending'), variant('variant-03', 'pass', 'distinct', 'none')], { repaired: null, p1: [], p2: [] }),
    expectValid: false
  },
  {
    name: 'second-repair-per-variant',
    summary: summary(false, [variant('variant-01', 'pass', 'distinct', 'none'), variant('variant-02', 'pass', 'converged', 'pending'), variant('variant-03', 'pass', 'distinct', 'none')], { repaired: 'variant-02', p1: ['pass'], p2: ['converged'] }),
    expectValid: false
  },
  {
    name: 'repaired-then-converged-not-halted',
    summary: summary(false, [variant('variant-01', 'pass', 'distinct', 'none'), variant('variant-02', 'pass', 'converged', 'repaired'), variant('variant-03', 'pass', 'distinct', 'none')], { repaired: 'variant-02', p1: ['pass'], p2: ['converged'] }),
    expectValid: false
  }
];

function selfTest(): number {
  let failed = 0;
  for (const testCase of SELF_TEST_CASES) {
    const violations = checkSummary(testCase.summary);
    const ok = violations.length === 0;
    const pass = ok === testCase.expectValid;
    if (!pass) failed += 1;
    console.log(`${pass ? 'PASS' : 'FAIL'} ${testCase.name}`);
    if (!pass) for (const violation of violations) console.log(`  ${violation}`);
  }
  return failed === 0 ? 0 : 1;
}

const args = process.argv.slice(2);
if (args[0] === '--self-test') {
  process.exit(selfTest());
}
if (args[0] === '--summary' && typeof args[1] === 'string') {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(args[1], 'utf8'));
  } catch (error) {
    console.error(`check-review-summary: cannot read ${args[1]}: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
  const violations = checkSummary(parsed);
  for (const violation of violations) console.error(`check-review-summary: ${violation}`);
  process.exit(violations.length === 0 ? 0 : 1);
}
console.error('usage: check-review-summary.ts --self-test | --summary <path>');
process.exit(2);
