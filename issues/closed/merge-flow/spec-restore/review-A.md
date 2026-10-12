# Review A: spec-restore

Base: `83e0a1a21c774425d61b92464c2feeb393702383`
Reviewed head: `2738f1fe4ac7ebc9ae92cbc7eb70c587dce3364f`
Mode: `debate: no` — no positions/rebuttal artifacts, expected.

## Scope checked

Full diff `83e0a1a21..2738f1fe4` (14 files): `paths.ts`, `paths.test.ts` annotation, 11 caller migrations, `spec-sandbox-paths.test.ts` planned tests plus migration and self-match fix. Against plan D1-D7, design Q1 1a, brief done-criteria 1-3.

## Evidence

- `grep -rn "resetTestSpecRoot" .claude/` (all extensions) → 0 hits. Criterion 1 caller half.
- `grep -rn "delete process.env" .claude/` for the var → the only live remover is the restore's `previous === undefined` branch in `paths.ts:320`; other sites are design-excluded inline test save/restore or top-of-script env scrubs, none exported. Criterion 1 export half.
- `bun test ./.claude/hooks/tests/spec-sandbox-paths.test.ts` → 10 pass (restore set-case and absent-case green). Criterion 2.
- `bun run hooks:selftest` → 3547 pass, 0 fail.
- Fresh-clone proof (report, criterion 3): clone at `2738f1fe4`, install, `hooks:selftest` 3547 pass, `test:satellite-network` 74 pass, `test ! -e .spec` pass.
- `checks` parity/contracts/test/test_changed/selftest/cheap all green per report; spot-ran parity + contracts, both green.
- `bun run hooks:typecheck` clean (worker); `paths.test.ts` annotation updated.
- Migration correctness traced per file: restore captured at each first-set site, invoked where `resetTestSpecRoot()` stood; `session-lease-held` `beforeEach`/`afterEach` pairing correct; `slot-render-fit` dynamic-copy binding updated; `v2-resume` comment reworded truthfully.
- Trailers: `616ae24b3` carries 12 `Test-Change:` lines citing locked design Q1 1a, one per modified test file; `2738f1fe4` and `a5e672a20` carry theirs. Path rule satisfied.
- Docs: no `*.md` outside `issues/` references either function; no `AREA.md` in diff; no documented behavior changed beyond the removed test-only API.
- Worker deviation (extra `delete` inside the pre-existing setter test) is the minimal correct migration: it preserves that test's absent-case assertions.

## Findings

No Fixes.

Nit 1 — `restoreSpecRoot ??=` in `context-paging-walk.test.ts` and `deliverable-verification.test.ts` skips the re-set (and thus `resetWorkspaceCache`) on later calls, a latent semantic difference if a caller's iterations ever needed a fresh cache. Deferred because: both files' loop states carry no `workspace:` field so `activeWorkspace()` caches `null` and behavior is identical today, and the suites pass. Promotes to a Fix if a future caller writes a `workspace:`-bearing state between `??=` calls in the same process.

Nit 2 — `slot-render-fit.test.ts` `afterAll` calls `restoreSpecRoot()` unguarded; a `beforeAll` failure before the capture would throw `TypeError` in teardown and mask the original failure. Deferred: cosmetic teardown ordering only, no current test change, and the peer files correctly use `?.()`.

Nit 3 — `spec-sandbox-paths.test.ts` setter test retains "reset must…" wording in two assertion messages after the rename to "restore". Deferred: message text only, no behavior.

## Verdict

`nits` — all three done-criteria proven with the leaf's own tests, the fresh-clone evidence, and green checks; findings are non-blocking.
