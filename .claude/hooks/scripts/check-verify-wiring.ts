#!/usr/bin/env bun

// check-verify-wiring.ts — the cheap static wiring check. Exits 1 and names
// every violation when:
//   1. a tracked *.test.* file (outside issues/) is in no verify lane/step
//      and not on the on-demand list, or in two of them;
//   2. a kept spine listed in .claude/hooks/tests/kept-spines.txt resolves
//      to no executing lane;
//   3. any lane or verify-closure script breaks a shape rule: a root without
//      a ./ prefix, --pass-with-no-tests anywhere, a parallel lane missing
//      the **\/*.spec.* ignore, a computed (non-./ ) root, a core member
//      carrying --sequential, or a core script that is not one
//      `bun run --parallel` list (a core script of any other shape gets
//      no per-lane expansion, so the lane limit would silently not reach
//      core's lanes).
// It runs no tests. Exit 0 means the tree is wired.

import * as fs from 'fs';
import * as path from 'path';
import {
  effectiveSteps,
  expandScriptFiles,
  laneRoots,
  listTrackedTestFiles,
  readOnDemandList,
  worktreeTree,
  directTokens,
  parseLaneList,
  isCompositionAlias,
  bunTestInvocations,
  type PackageManifest,
} from './verify-lanes';

const root = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as PackageManifest;
const tree = worktreeTree(root);
const violations: string[] = [];

// ---- shape rules over the framework:verify closure ----
const closureSteps = effectiveSteps(manifest.scripts, 'framework:verify');
const allStepNames = new Set<string>([...closureSteps, 'framework:verify:cheap', 'framework:verify:core']);

for (const [name, body] of Object.entries(manifest.scripts)) {
  if (body.includes('--pass-with-no-tests')) {
    violations.push(`${name}: carries --pass-with-no-tests`);
  }
}

if (parseLaneList(manifest.scripts['framework:verify:core'] ?? '')?.mode !== 'parallel') {
  violations.push('framework:verify:core: not one bun run --parallel list');
}

const coreTokens = directTokens(manifest.scripts['framework:verify:core'] ?? '');
for (const token of coreTokens) {
  const body = manifest.scripts[token];
  if (body === undefined) {
    violations.push(`framework:verify:core member ${token} has no script`);
    continue;
  }
  if (body.includes('--sequential')) {
    violations.push(`core member ${token}: carries --sequential`);
  }
}

// Lane shape: each test:lane-* script is one bun test invocation over ./
// roots with the spec ignore and a timeout of exactly 10000.
const laneNames = Object.keys(manifest.scripts).filter((name) => name.startsWith('test:lane-'));
for (const name of laneNames) {
  const body = manifest.scripts[name];
  const lane = laneRoots(body);
  if (lane === null) {
    violations.push(`${name}: not a single bun test invocation over ./ roots`);
    continue;
  }
  if (!lane.ignorePatterns.some((pattern) => pattern === '**/*.spec.*')) {
    violations.push(`${name}: missing the **/*.spec.* ignore`);
  }
  if (lane.timeoutMs !== 10000) {
    violations.push(`${name}: timeout is ${lane.timeoutMs}, expected 10000`);
  }
}

// every core lane/selftest member executes: a lane root that matches no
// tracked file names the lane (Bun fails the run itself; this catches a
// lane rooted at a path that does not exist at all)
for (const name of laneNames) {
  const lane = laneRoots(manifest.scripts[name]);
  if (lane === null) continue;
  for (const laneRoot of lane.roots) {
    if (!tree.isDirectory(laneRoot) && !tree.isFile(laneRoot)) {
      violations.push(`${name}: root ${laneRoot} matches nothing in the tree`);
    }
  }
}

// ---- ownership: every tracked test file in exactly one executing step, or on demand ----
const coverage = new Map<string, string[]>();
for (const stepName of closureSteps) {
  let files: string[] = [];
  try {
    files = expandScriptFiles(manifest.scripts, stepName, tree);
  } catch (error) {
    violations.push(`${stepName}: ${(error as Error).message}`);
    continue;
  }
  for (const file of files) {
    const owners = coverage.get(file) ?? [];
    if (!owners.includes(stepName)) owners.push(stepName);
    coverage.set(file, owners);
  }
}

const onDemand = new Set(readOnDemandList(root));
const tracked = listTrackedTestFiles(root);
for (const file of tracked) {
  const owners = coverage.get(file) ?? [];
  const executing = owners.filter((name) => allStepNames.has(name) || closureSteps.has(name));
  if (onDemand.has(file)) {
    if (executing.length > 0) violations.push(`${file}: on-demand but executed by ${executing.join(', ')}`);
    continue;
  }
  if (executing.length === 0) violations.push(`${file}: in no area lane or on-demand list`);
  else if (executing.length > 1) violations.push(`${file}: in two executing steps (${executing.join(', ')})`);
}

// ---- kept spines resolve to an executing lane ----
const spinesPath = path.join(root, '.claude', 'hooks', 'tests', 'kept-spines.txt');
if (fs.existsSync(spinesPath)) {
  const spines = fs.readFileSync(spinesPath, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
  for (const spine of spines) {
    if (!tree.isFile(spine)) {
      violations.push(`kept spine ${spine}: not a file in the tree`);
      continue;
    }
    const owners = (coverage.get(spine) ?? []).filter((name) => closureSteps.has(name));
    if (owners.length === 0) violations.push(`kept spine ${spine}: resolves to no executing lane`);
  }
} else {
  violations.push('.claude/hooks/tests/kept-spines.txt: missing');
}

// ---- on-demand entries must exist and stay out of every lane ----
for (const entry of readOnDemandList(root)) {
  if (!tree.isFile(entry)) violations.push(`on-demand entry ${entry}: not a file in the tree`);
}

// ---- no test file reached twice across cheap+core (composition aliases excluded above) ----
if (violations.length > 0) {
  for (const violation of violations) console.error(`wiring: ${violation}`);
  console.error(`wiring: ${violations.length} violation(s)`);
  process.exit(1);
}
console.log(`wiring: ok (${tracked.length} tracked test files, ${laneNames.length} lanes)`);
process.exit(0);
