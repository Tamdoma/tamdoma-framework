# Rebuttal D: test-portability

Disagreements only. Re-checks run at the main checkout, 2026-11-13.

## Changed my mind

- Q8: B is right, I named the wrong producer. `dev-cf-pages-deploy/test/_helpers/site-fixture.ts` writes the wrappers with bare `bun "${shimPath}"` in `createFixture` and again in the second fixture builder (4 sites: sh and cmd in each). `writeWranglerWrapper` in `deploy-core.test.ts` has the same pattern at 4 call sites but is not what the reported test uses. The leaf should fix all of them; one shared wrapper-line builder would stop the next copy.
- Q6: I yield to (a) `':!issues'`. B and C are right that my allowlist misses live root files (`CLAUDE.md`, `README.md`, `docs/`). My consumer-content worry is unobserved: 0 hits outside `issues/` in the three consumers I checked.
- Q3 count: my "17 files" was wrong. `grep -l 'mkdtempSync('` gives 19 files: 15 fixtures (10 with no `finally`, matching A and C) plus 4 helpers.

## Still disagree

- Q3 direction. I hold runner-owned `TMPDIR` plus dead-pid sweep over the per-fixture helper (A,B) and the registry (C).
  - It answers B's own unasked point. The nested dirs come from helpers that all call `tmpdir()`: `root-registry.ts` (`registry-pack-`, `reg-pair-`, `reg-cache-`), `replay-consumer.ts` (`replay-scratch-`, `replay-release-`, `replay-baseline-`), `fixture-harness.ts` (`factory-`). A helper or registry must migrate each of those sites; `TMPDIR` covers them and every child process with no fixture edit.
  - It meets B's "bind to the exact created root" rule: the sweep touches only `factory-update-run-<pid>` names the runner itself creates.
  - No fixture hard-codes `/tmp` or sets `TMPDIR` (`grep -rn "TMPDIR\|/tmp/" *.fixtures.ts`: no hits), so nothing escapes it.
- Q5 direction. I hold the `.claude`-scoped refusal. A's own check strengthens it: both live reads (`TRAP_SOURCE`, `seedFixtureNetwork`'s default `fixtureRoot`) are under `.claude`, so the scope is exactly the set of paths that can change a replay.
  - Against A's clean scratch source: it tests HEAD, not the working files, and adds a checkout to every `hooks:selftest`.
  - Against B's archive-only: two producers to re-source before the refusal can go, for the same result.
  - Against C's opt-out: a flag whose wrong default at a future call site removes the guard silently.
  - Mine fixes every caller that hits the same refusal in a mid-blueprint consumer or the main checkout, not only print-plan. It needs the same needs-sheet row as B's and C's.

## Misstated or dropped

- Q1 line 2 is accurate but understates the consequence I reported: the pinned-object skip is not only for consumers. A fresh or shallow framework clone lacks the same objects, so the skip is what keeps bun-pin-drop from throwing "published release object missing" there too (`bun-pin-drop.fixtures.ts`, the `cat-file -t` guard).
- Q4: no disagreement on hashing. Either method works without an object store; pick one and have the recorder write it.
