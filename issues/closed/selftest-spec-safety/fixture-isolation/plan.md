# Plan: fixture-isolation

Move the two destructive sites in `.claude/hooks/tests/validate-handoff-schema.test.ts` onto the suite-owned temp root so `hooks:selftest` can never delete live `.spec/workspaces/website/orchestrator/handoffs/` or `website/` again, and add the mandatory negative test proving live-root decoys survive a deliberately failing assertion.

## Read first

- `.claude/hooks/tests/validate-handoff-schema.test.ts` — the only test file in scope. Sites: `runParkDispatchCell` write at :3180, `cleanupParkedHandoffArtifacts` at :3201-3209, `website/` mkdir/rmSync at :4988/:4994, suite `beforeAll`/`afterAll` at :3697/:5270.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` already does per-suite `mkdtempSync` + `TAMDOMA_TEST_SPEC_ROOT`/`CLAUDE_PROJECT_DIR` env rebind + recursive cleanup. This is the isolated root; do not create a second one.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `repoRoot()` caches at first call (real worktree root for the whole test process); `specBaseDir()` reads `TAMDOMA_TEST_SPEC_ROOT` dynamically. This split is why `repoRoot()` paths hit the live tree while `.spec` paths hit the sandbox.
- `.claude/hooks/validation/freshness-predicates.ts` — `resolveRepoRelativePath` (:98) joins everything under `repoRoot()`, ignoring the spec-root seam. The predicate `predicateParkedHandoffRole` (:300) reads the parked handoff through it.
- `.claude/hooks/infrastructure/deliverable-verification.ts` — its `resolveRepoRelativePath` (:28) is the sanctioned spec-aware shape to mirror: `.spec` first segment routes through `resolveRepoPathField`, everything else joins the repo root.
- `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` — classifier allowlist already sanctions `path.join(repoRoot(), '.spec'` in this test file; decoy construction under `.spec` stays green. `path.join(repoRoot(), 'website', ...)` matches no pattern.
- `issues/chart/selftest-spec-safety/forks/isolation.md` — the negative-test scenario: pre-existing handoff sharing a fixture name plus unrelated files under the live dirs, unchanged after a deliberately failing assertion.

## Decisions

- D1 — Reuse the existing per-suite root. `project.root` (`tempRoot`) created by `createTempProjectRoot` in `beforeAll` (:3697) is the isolated root the design describes: real `mkdtempSync`, per-suite, removed in `afterAll` via `project.cleanup()`. No second temp root.
- D2 — Site 1 write: in `runParkDispatchCell` (:3180) replace `path.join(repoRoot(), candidatePath)` with `resolveRepoPathField(candidatePath)`. `candidatePath` starts with `.spec`, so it resolves under `TAMDOMA_TEST_SPEC_ROOT` = `<tempRoot>/.spec` — the same seam the production resolver uses.
- D3 — Site 1 cleanup: in `cleanupParkedHandoffArtifacts` (:3201) replace `path.join(repoRoot(), '.spec')` with `rootSpecDir()` (in scope via the `paths` require at :2972). Keep the recursive `rmSync` on the handoffs dir and the empty-parent `rmdirSync` loop unchanged — under the temp root they are safe and preserve the cleanup narrative the negative test exercises.
- D4 — Helper under test: make `freshness-predicates.ts` `resolveRepoRelativePath` spec-aware by mirroring `deliverable-verification.ts:28`: first segment `.spec` → `resolveRepoPathField(normalized)`, else `path.join(repoRoot(), normalized)`. This is the env route the design allows, production-neutral (`TEST_SPEC_ROOT_ENV` unset → `resolveInRepo('.spec')` = today's result), and removes the split-brain where `.spec` paths bypassed the sandbox seam. No signature change; `evaluateResumeReadiness` callers (`userprompt-controls.ts`, `validate-orchestrator-work.ts`) are unaffected in production and no test exercises them against `.spec` paths expecting the repo root.
- D5 — Site 2: extract the mkdir/rmSync pair at :4988/:4994 into `withExistingProjectDir(action: () => void)` — `fs.mkdirSync(path.join(tempRoot, 'website', 'existing-project'), { recursive: true })`, `try { action() } finally { fs.rmSync(path.join(tempRoot, 'website'), { recursive: true, force: true }) }`. The original test calls it wrapping the existing expect loop; assertions unchanged. `finally` keeps the temp dir clean on a failing assertion.
- D6 — Negative test (criterion 2): new `test(...)` in the same describe, after the park-dispatch test. Decoys are planted at `repoRoot()` — the fork's "live dirs" and the only placement that catches the historical regression (decoys under `tempRoot` would be clobbered by the cell's own legitimate writes, making the test unable to fail). Decoys: `<repoRoot>/.spec/workspaces/website/orchestrator/handoffs/park-blueprint-omitted-none-armed_gate.json` (same fixture name the cell writes), an unrelated sibling file in that dir, and `<repoRoot>/website/decoy.txt`. Record which directories planting created; in `finally`, `unlinkSync` the decoy files then `rmdirSync` created dirs deepest-first — `rmdirSync` only removes empty dirs, so pre-existing structure can never be deleted. Body: `runParkDispatchCell(PARK_DISPATCH_ENCODINGS[0], 'armed_gate')` → `withExistingProjectDir(() => {})` → `try { expect(true).toBe(false) } catch {}` → `cleanupParkedHandoffArtifacts()` → assert all three decoys `readFileSync` byte-identical. The failing assertion lands before cleanup, reproducing the incident sequence; catching it keeps the suite green.
- D7 — No other fixtures touched. `ROUTE_FIXTURE_DIR` (:3709) writing into live `.claude/skills/` is out of scope (brief: other fixtures excluded). `FIXTURE_ROOT`/`ARTIFACT_ROOT` constants stay repository-relative per the brief.

## Note for review

Brief criterion 2 writes decoy paths as `<tempRepoRoot>/...`; the fork's "under the live dirs" resolves this to `repoRoot()` (the live worktree root). Read literally as the suite temp root, the same-name decoy is overwritten by the cell's own write and the test cannot fail. D6 follows the fork.

## Ordered checklist

1. `.claude/hooks/validation/freshness-predicates.ts` — add `resolveRepoPathField` to the `paths` import; update `resolveRepoRelativePath` per D4. Criterion: `.spec` inputs resolve under `TAMDOMA_TEST_SPEC_ROOT`, non-`.spec` inputs unchanged.
2. `.claude/hooks/tests/validate-handoff-schema.test.ts` — D2 edit at :3180, D3 edit at :3201. Criterion: no `repoRoot()` remains in either function.
3. Same file — D5: extract `withExistingProjectDir`, rewrite the :4986 test to call it. Criterion: test body assertions byte-identical, no `repoRoot()` in the site.
4. Same file — D6: add the negative test. Criterion: passes; decoys verified byte-identical after a caught failing assertion and `cleanupParkedHandoffArtifacts()`.
5. Verify: `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — affected cases pass, no case removed; record any remaining baseline failures in the report (selftest-green-baseline owns them).
6. Verify: `bun run hooks:parity && bun run contracts:verify` exit 0.
7. Verify live-root cleanliness: after the run, `git status --porcelain` shows no `website/` entry and `.spec/` still absent in the worktree.

## Implementation notes

- 2026-09-16 — Negative-test cleanup tolerance (refines D6): the `finally` decoy removal must tolerate paths already deleted by a regression (`fs.rmSync(file, { force: true })` for files; `fs.rmdirSync(dir)` catching only `ENOENT`/`ENOTEMPTY` for created dirs, deepest-first). A regression that deletes decoys must still fail the byte-identity assertion, not the cleanup.
- 2026-09-16 — `withExistingProjectDir` (refines D5) wraps its action in `try/finally` so the temp `website/` dir is removed even when the wrapped assertions throw.

- 2026-09-16 — Decoy planting must be fail-safe (refines D6, from review-B F1): the three decoy `writeFileSync` calls use `{ flag: 'wx' }` so a real file at the fixture path fails loudly instead of being overwritten; planting moves inside the `try`; `finally` removes only files recorded in a `plantedFiles` list (pushed after each successful write), so a pre-existing real file is never deleted.

## Open limitation

The negative test itself writes decoys under the live worktree root (gitignored `.spec/`, plus a transient `website/`). If it is killed mid-run (not merely failed), decoys can be left behind; the `finally` + `rmdirSync`-only cleanup bounds this to empty dirs and three known files.
