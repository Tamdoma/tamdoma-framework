# Brief 1: fixture-isolation — isolate two destructive test sites onto the suite temp root

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/fixture-isolation`

## 1. Goal

Implement plan decisions D1–D6 for leaf `fixture-isolation`: the two destructive sites in `.claude/hooks/tests/validate-handoff-schema.test.ts` must touch only the suite-owned temp root, and a new negative test must prove live-root decoys survive a deliberately failing assertion.

## 2. Acceptance criteria

1. `runParkDispatchCell` (:3180) and `cleanupParkedHandoffArtifacts` (:3201-3209) contain no `repoRoot()` call; every path they touch derives from the suite temp root via `resolveRepoPathField`/`rootSpecDir()`.
2. The `website/` mkdir/rmSync pair in the test at :4986-4995 derives from `tempRoot`, wrapped in a `withExistingProjectDir` helper whose `rmSync` sits in `finally`.
3. `freshness-predicates.ts` `resolveRepoRelativePath` routes first-segment `.spec` inputs through `resolveRepoPathField`; non-`.spec` inputs still join `repoRoot()`.
4. New negative test: decoys at `repoRoot()/.spec/workspaces/website/orchestrator/handoffs/park-blueprint-omitted-none-armed_gate.json`, an unrelated sibling file in that dir, and `repoRoot()/website/decoy.txt` remain byte-identical after `runParkDispatchCell(PARK_DISPATCH_ENCODINGS[0], 'armed_gate')`, `withExistingProjectDir(() => {})`, a caught `expect(true).toBe(false)`, and `cleanupParkedHandoffArtifacts()`.
5. `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` passes the affected cases; no test removed, no assertion changed.
6. `bun run hooks:parity && bun run contracts:verify` exit 0.

## 3. Read-first list

- `.claude/hooks/tests/validate-handoff-schema.test.ts` — sites at :3158-3209 (`runParkDispatchCell`, `cleanupParkedHandoffArtifacts`), :3697-3712 (`beforeAll` creating `project`/`tempRoot`), :4986-4995 (site 2), :4766-4774 (park-dispatch test), :5270-5275 (`afterAll`).
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` sets `TAMDOMA_TEST_SPEC_ROOT` to `<root>/.spec`.
- `.claude/hooks/infrastructure/deliverable-verification.ts:28-34` — the exact spec-aware `resolveRepoRelativePath` shape to copy.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `repoRoot()` caches the real worktree root; `specBaseDir()` reads `TAMDOMA_TEST_SPEC_ROOT` dynamically.
- `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` — `path.join(repoRoot(), '.spec'` is already sanctioned for this test file; `path.join(repoRoot(), 'website', ...)` matches no pattern.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

File A — `.claude/hooks/validation/freshness-predicates.ts`:
- Add `resolveRepoPathField` to the existing `import { repoRoot, repoRelativePath } from '../infrastructure/paths';` (:5).
- Rewrite `resolveRepoRelativePath` (:98-101) to mirror deliverable-verification: normalize, then `normalized.split('/')[0] === '.spec'` → `resolveRepoPathField(normalized)`, else `path.join(repoRoot(), normalized)`.

File B — `.claude/hooks/tests/validate-handoff-schema.test.ts`:
- :3180 `path.join(repoRoot(), candidatePath)` → `resolveRepoPathField(candidatePath)` (already imported at :32).
- :3201 `path.join(repoRoot(), '.spec')` → `rootSpecDir()` (in scope from the `paths` require at :2972). Keep the recursive `rmSync` and the empty-parent `rmdirSync` loop unchanged.
- Extract site 2's mkdir/rmSync into `withExistingProjectDir(action: () => void): void` — `fs.mkdirSync(path.join(tempRoot, 'website', 'existing-project'), { recursive: true })`, `try { action() } finally { fs.rmSync(path.join(tempRoot, 'website'), { recursive: true, force: true }) }`. Rewrite the :4986 test to call it around the unchanged expect loop.
- Add the negative test in the same describe, after the park-dispatch test (:4774). Plant the three decoys under `repoRoot()` recording which directories were created; `try` runs the cell, `withExistingProjectDir(() => {})`, a caught `expect(true).toBe(false)`, then `cleanupParkedHandoffArtifacts()`, then byte-identity assertions via `readFileSync`; `finally` removes decoy files with `fs.rmSync(f, { force: true })` and created dirs deepest-first with `fs.rmdirSync` catching only `ENOENT`/`ENOTEMPTY`.

## 5. Do-not, reasons and exceptions

- Do not touch `ROUTE_FIXTURE_DIR`/`writeRouteFixtureSkill` (:3709, :3261) — it writes into live `.claude/skills/` deliberately; the brief excludes other fixtures. No exception.
- Do not change `FIXTURE_ROOT`/`ARTIFACT_ROOT` constants (:1872-1875, :2560-2563) — brief keeps them repository-relative. No exception.
- Do not add a second temp root — `project.root` is the isolated root (D1). No exception.
- Do not change any existing assertion text or delete a test — locked by the design. No exception.
- Do not modify `hooks-selftest-hermeticity.test.ts` — the sanction entry already covers the decoy construction. If it fails anyway, return a mismatch with the output.
- Do not weaken or skip the negative test's byte-identity assertions. If a step makes them impossible, return a mismatch with evidence rather than adjusting scope.
- Restated: exclusions exist because scope is locked to the two named sites; the only exception path is a mismatch return to B with evidence.

## 6. Ordered steps

1. Edit file A per section 4 (criterion 3).
2. Edit file B sites 1 and 2 per section 4 (criteria 1-2). Run `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — park-dispatch and artifact-root tests must pass.
3. Add the negative test (criterion 4). Red evidence: temporarily revert the :3180 edit to `path.join(repoRoot(), candidatePath)`, run the file, confirm the negative test fails (decoy overwritten or deleted); restore the fix and confirm green. Paste both outputs.
4. Run `bun run hooks:parity && bun run contracts:verify` (criterion 6).
5. `git status --porcelain` — confirm no `website/` entry and no `.spec/` left in the worktree.

Advisory size: 2 files, under 25 turns.

## 7. Commands

Changed-test command (required): `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac bun run hooks:parity && bun run contracts:verify`

Targeted check for this unit (the configured command does not execute this test file): `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`

## 8. Done-when, evidence and report

All six criteria met; red/green evidence for the negative test pasted; parity and contracts output pasted; `git status` clean of `website/`/`.spec/` residue.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
