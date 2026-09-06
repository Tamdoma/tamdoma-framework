#!/usr/bin/env bun

// Self-test for the pure estimator. It owns no fixture repository and reads no file: the input is a
// plan's markdown and the output is a number, which is exactly the surface the merge-verdict write
// depends on.

import type { CheckOverlapFinding } from './check-overlap';
import { estimateCheckOverlap, findingAnchors, findingsMatch, parseSlotFindings } from './check-overlap';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const PLAN = [
  '# Implementation Plan',
  '',
  '## Review Addendum',
  '',
  '### Review - A',
  '',
  '- Checked by slot: A',
  '',
  '#### Fix Checklist',
  '- [ ] `issues/.scripts/lifecycle/run-status-store.ts` drops the lock on the error path',
  '  - [ ] add the regression test',
  '- [x] `issues/.scripts/verification.ts:118` clears the wrong store',
  '- [ ] `docs/operations.md` does not state the new gate',
  '',
  '### Review - B',
  '',
  '- Checked by slot: B',
  '',
  '#### Fix Checklist',
  '- [ ] The lock is released twice in `issues/.scripts/lifecycle/run-status-store.ts`',
  '- [ ] `issues/.scripts/verification.ts:124` names a store the contract does not carry',
  '',
  '## Addendum Log',
  '',
  '- 2026-08-14 slot A reviewed.',
  ''
].join('\n');

function findings(...texts: readonly string[]): readonly CheckOverlapFinding[] {
  return texts.map((text) => ({ text, anchors: findingAnchors(text) }));
}

function runParseSelfTests(): void {
  const a = parseSlotFindings(PLAN, 'a');
  const b = parseSlotFindings(PLAN, 'b');
  assert(a.length === 3, `expected three slot-A findings with the sub-step folded into its parent, got ${a.length}`);
  assert(a[0].text.includes('add the regression test'), 'expected a sub-step to belong to the finding above it');
  assert(b.length === 2, `expected two slot-B findings, got ${b.length}`);
  assert(
    parseSlotFindings('# Plan\n\nNo addendum yet.\n', 'a').length === 0,
    'expected a plan with no review addendum to yield no findings'
  );
}

function runRootFileAnchorSelfTests(): void {
  const anchors = findingAnchors('`issues/.scripts/verification.ts:118` clears the wrong store');
  assert(
    anchors.length === 1 && anchors[0].kind === 'band' && anchors[0].path === 'issues/.scripts/verification.ts',
    'expected a path:line citation to anchor to a line band of that file'
  );
  assert(
    findingsMatch(findings('`a/b.ts:118` wrong')[0], findings('`a/b.ts:124` wrong')[0]),
    'expected two citations in the same neighbourhood to match across a band edge'
  );
  assert(
    !findingsMatch(findings('`a/b.ts:10` wrong')[0], findings('`a/b.ts:400` wrong')[0]),
    'expected two citations far apart in one file not to match'
  );
  assert(
    findingsMatch(findings('`a/b.ts` is wrong')[0], findings('`a/b.ts:400` wrong')[0]),
    'expected a whole-file finding to match any finding in that file'
  );
  assert(
    !findingsMatch(findings('`a/b.ts` `parseThing` is wrong')[0], findings('`a/b.ts` `renderThing` wrong')[0]),
    'expected two findings on different symbols of one file not to match'
  );
  assert(
    findingsMatch(findings('`a/b.ts` `parseThing()` wrong')[0], findings('`parseThing` in `a/b.ts` wrong')[0]),
    'expected the same symbol to match whether or not it was written with call parentheses'
  );
  const rootFile = findingAnchors('`README.md` documents the setting');
  assert(
    rootFile.length === 1 && rootFile[0].kind === 'file' && rootFile[0].path === 'README.md',
    'expected a root-level markdown file citation to be a file anchor'
  );
  const rootFileLine = findingAnchors('`package.json:12` has the wrong entry');
  assert(
    rootFileLine.length === 1 && rootFileLine[0].kind === 'band' && rootFileLine[0].path === 'package.json',
    'expected a root-level package citation with a line to be a band anchor'
  );
  for (const rootName of ['Makefile', 'Dockerfile', 'LICENSE', '.gitignore', 'bun.lock']) {
    const namedRootFile = findingAnchors(`\`${rootName}\` has the wrong setting`);
    assert(
      namedRootFile.length === 1 && namedRootFile[0].kind === 'file' && namedRootFile[0].path === rootName,
      `expected ${rootName} to be an explicit root-level file anchor`
    );
    assert(
      findingsMatch(findings(`\`${rootName}\` is wrong`)[0], findings(`\`${rootName}:12\` is wrong`)[0]),
      `expected ${rootName} whole-file and line citations to match`
    );
  }
}

function runAnchorSelfTests(): void {
  runRootFileAnchorSelfTests();
  const ordinarySpans = findingAnchors('`README.md` `parseThing` in `object.property` is wrong');
  assert(
    ordinarySpans.every((anchor) => anchor.kind === 'symbol') &&
      ordinarySpans.some((anchor) => anchor.kind === 'symbol' && anchor.symbol === 'parseThing') &&
      ordinarySpans.some((anchor) => anchor.kind === 'symbol' && anchor.symbol === 'object.property'),
    'expected ordinary symbol spans to stay symbols rather than becoming root-level paths'
  );
}

// The hand-computed case, kept small enough to check by eye: three findings against two, one pair
// matching. Lincoln–Petersen gives 3 * 2 / 1 = 6 total against a union of 4, so two remain.
function runEstimateSelfTests(): void {
  const estimate = estimateCheckOverlap({
    a: parseSlotFindings(PLAN, 'a'),
    b: parseSlotFindings(PLAN, 'b'),
    floor: 0.5
  });
  assert(
    estimate.matched === 2 && estimate.found === 3,
    `expected the two shared locations to match and the union to be three, got ${estimate.matched}/${estimate.found}`
  );
  assert(
    estimate.estimatedTotal === 3 && estimate.estimatedRemaining === 0,
    `expected 3 * 2 / 2 = 3 estimated against 3 found, got ${String(estimate.estimatedTotal)}`
  );
  assert(estimate.verdict === 'sufficient', `expected a well-overlapped cycle to release, got ${estimate.reason}`);
  const disjoint = estimateCheckOverlap({
    a: findings('`a/one.ts` broken'),
    b: findings('`a/two.ts` broken'),
    floor: 0.5
  });
  assert(
    disjoint.matched === 0 && disjoint.estimatedTotal === null && disjoint.verdict === 'insufficient',
    'expected two disjoint finding sets to bound no population and to route the cycle back'
  );
  const oneSided = estimateCheckOverlap({ a: findings('`a/one.ts` broken'), b: [], floor: 0.5 });
  assert(
    oneSided.verdict === 'insufficient' && oneSided.overlapRatio === 0,
    'expected one inspector finding everything and the other nothing to read as no overlap'
  );
  const clean = estimateCheckOverlap({ a: [], b: [], floor: 0.5 });
  assert(
    clean.verdict === 'sufficient' && clean.matched === 0,
    'expected a cycle neither inspector found anything in to release: there is no sample to estimate from'
  );
  const belowFloor = estimateCheckOverlap({
    a: findings('`a/one.ts` broken', '`a/two.ts` broken', '`a/three.ts` broken', '`a/four.ts` broken'),
    b: findings('`a/one.ts` also broken', '`a/five.ts` broken', '`a/six.ts` broken'),
    floor: 0.5
  });
  assert(
    belowFloor.matched === 1 && Math.abs(belowFloor.overlapRatio - 1 / 3) < 1e-9,
    `expected one match against a smaller set of three, got ${belowFloor.matched}/${belowFloor.overlapRatio}`
  );
  assert(
    belowFloor.verdict === 'insufficient' && belowFloor.reason.includes('below the configured floor'),
    `expected an overlap below the floor to route the cycle back, got ${belowFloor.reason}`
  );
  assert(
    estimateCheckOverlap({ a: findings('`a/one.ts` broken'), b: [], floor: 0 }).verdict === 'sufficient',
    'expected a floor of zero to disable the gate outright'
  );
}

export function runCheckOverlapSelfTests(): void {
  runParseSelfTests();
  runAnchorSelfTests();
  runEstimateSelfTests();
}
