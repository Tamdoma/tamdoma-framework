# Plan: mockup-file-coverage

#752 item 2, ported from Buffalo Exterminators commit 61909e327 (consumer repo, read-only; already inspected via `git show`). One-line mechanism: `checkComponentCoverage` must treat a `--mockup-path` that is a file as a single input, not a directory to walk.

## Red-before (verified 2026-11-20)

- Main: `structure-checks.js` `checkComponentCoverage` calls `walkFiles(mockupPath, '.html')`; `walkFiles` runs `fs.readdirSync(dir)`, which throws `ENOTDIR` when `mockupPath` is a file. The call at `verify-astro-architecture.js:1312` is unguarded, so the CLI crashes before printing Check 7.
- Consumer (61909e327): `const htmlFiles = fs.statSync(mockupPath).isFile() ? [mockupPath] : walkFiles(mockupPath, '.html');` with the comment `mockup_path is a file in handoffs and a folder in older callers.`
- `component-map.js` `componentMapCandidateDirs` already applies the same `isFile() ? dirname : dir` shape, confirming the contract: `--mockup-path` may be a file or a folder.

## Decisions

- D1: In `checkComponentCoverage`, resolve inputs as `fs.statSync(mockupPath).isFile() ? [mockupPath] : walkFiles(mockupPath, '.html')` (port of consumer 61909e327). Everything else in the function is unchanged. The `!fs.existsSync` guard above already returns the skip message for missing paths, so `statSync` cannot throw ENOENT on a path that passed the guard; a directory still goes through `walkFiles` unchanged.
- D2: The proof lives in `runSourceChecksSelfTest` in `verify-astro-architecture.js`, one new case beside the existing `coverage-ratio-*` cases: materialize the fixture, write a `mockups/` dir with two files (passed file: 2 `<section>`s; sibling file: 2 `<section>`s), run the CLI with `--mockup-path <one.html>` in normal and strict modes, assert exit 0 and the Check 7 block carries `Component coverage: 0/2`. The `0/2` (not `0/4`) proves the file case counts that file's sections only; exit 0 in both modes proves check 7 runs to completion instead of ENOTDIR.
- D3: No change to `verify-astro-architecture.js` main flow, `pre-page-gate.md`, `component-map.js`, or `walk-files.js`. `pre-page-gate.md` already documents `mockup_path` as a path input and passes it through; the consumer diff touched only `structure-checks.js` and the doc needs no edit (it never claimed folder-only).
- D4: Exclusions hold: items 1 and 3 of the #752 source decision belong to `status-page-schema-graph`. No other hunk of 61909e327 is ported.

## Checked conditions

Criterion 1 carries two conditions. Each is traced, and each gets a self-test case that fails on its violation:

- C1: with a file path, check 7 runs (no ENOTDIR) and counts that file's sections only. Trace: `mockupPath` reaches `checkComponentCoverage` → D1's file branch makes it the single entry → counted sections = that file's `<section>` tags = 2, not the folder's 4. Case: `coverage-file-path-normal`/`coverage-file-path-strict` assert exit 0 and `0/2`. Shown red at planning: before D1 the CLI dies with ENOTDIR (exit 1, no Check 7 block); the assertion is on the Check 7 block so a regression to whole-folder counting (`0/4`) also fails. Red output recorded below.
- C2: with a folder path it walks the folder as before. Trace: D1's else branch is the unchanged `walkFiles` call; the existing `coverage-ratio-normal` and `coverage-ratio-strict` cases already assert exit 0 and the ratio line on a folder path (4 sections across two files), which fails if the else branch breaks (ENOTDIR or missing ratio line). No new case needed; existing cases stand as the regression guard. Traced reason recorded here: a folder `mockupPath` takes `isFile() === false` and reaches the identical `walkFiles` call.

## Read-first

- `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js` (`checkComponentCoverage`, lines ~268-306)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (`runSourceChecksSelfTest`, ~748-1104; check 7 report at ~1311)
- `.claude/skills/dev-build-astro/scripts/lib/walk-files.js` (readdirSync → ENOTDIR source)
- `.claude/skills/dev-build-astro/scripts/lib/component-map.js` (existing file-or-dir precedent)
- `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` (`mockup_path` contract; unchanged consumer)

## Interfaces

- `checkComponentCoverage(projectPath, mockupPath)` → `{ ok, mockupSections, componentCount, coveragePercent, message }`; unchanged signature and return shape.
- CLI flag `--mockup-path <path>` where path may be a file or directory; unchanged.

## Waves

### Wave 1 (single unit — serial-solo)

- **U1: Port file-or-folder branch + fixture case**
  - Owns: `.claude/skills/dev-build-astro/scripts/lib/architecture/structure-checks.js`, self-test case inside `runSourceChecksSelfTest` in `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`.
  - Shared test resource: none (fixtures materialize to `os.tmpdir()`).
  - Depends on: nothing. The test lands first (red), then the fix.
  - Docs: `pre-page-gate.md` already documents `mockup_path` as a path (file or folder); SKILL.md's flag row is generic. One line: no agent or human doc is affected.

## Done-criterion proofs

1. `#752 Done when, clause 3: verify-astro-architecture.js <project> --mockup-path <file.html> runs check 7; file path counts that file's sections only; folder path walks the folder as before.`
   - Observation: real boundary is the CLI: `runCli` spawns `verify-astro-architecture.js <project> --mockup-path <file>`; before = crash with ENOTDIR and no `--- Check 7` block; after = exit 0, Check 7 block with `Component coverage: 0/2`. Product failure caught: pre-page-gate passing a mockup file crashes the gate's automated check.
   - Command: `npm run -s test:sb-arch-source-checks` (brief's named proof; runs `node verify-astro-architecture.js --self-test-source-checks`, which includes the new case plus existing folder cases).
   - Size: seconds. Rerun trigger: any edit to `structure-checks.js`, `walk-files.js`, or the self-test file.
   - Red evidence (observed, run `akrogon run-check --name sb-arch-source-checks`, exit 1): `[FAIL] coverage-file-path-normal got: exit 1; check7: --- Check 7: Component Coverage --- ... Error: ENOTDIR: not a directory, scandir '.../mockups/one.html'` and the identical failure for `coverage-file-path-strict`. `coverage-ratio-normal`/`coverage-ratio-strict` (folder path) pass in the same run. Log: `implementation/check-sb-arch-source-checks-1795231601781-2101104.log`.
   - Checked conditions C1/C2 and their cases/traced reasons are listed above.
   - No model stage, no paid/live operation, no recordings. Not a model-choice criterion.

## Environment

`env_names: []`; `akrogon status` shows no `Missing:` lines. No credentials needed.

## Test plan

New self-test case in `runSourceChecksSelfTest` (added as the test commit, before product code):

```js
// #752: --mockup-path may be a file (pre-page-gate handoff) or a folder.
{
  const project = materialize('coverage-file');
  const mockups = path.join(project, 'mockups');
  const file = path.join(mockups, 'one.html');
  write(mockups, 'one.html', '<html><body><section>a</section><section>b</section></body></html>');
  write(mockups, 'two.html', '<html><body><section>c</section><section>d</section></body></html>');
  for (const [mode, extra] of [['normal', []], ['strict', ['--strict']]]) {
    const run = runCli(project, ['--mockup-path', file, ...extra]);
    report(`coverage-file-path-${mode}`, run.status === 0
      && run.blockOf('Check 7').includes('Component coverage: 0/2'),
      `exit ${run.status}; check7: ${run.blockOf('Check 7').slice(0, 200)}`);
  }
}
```

Red proof at planning: on unported code, `walkFiles` throws ENOTDIR → exit 1, empty Check 7 block → `[FAIL] coverage-file-path-*`. Green after D1.
