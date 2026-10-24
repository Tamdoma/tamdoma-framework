# Review B

Phase: check.review. Verdict: ready.

Base: `89cec7291cc8107c3fcca6f66991a64593c8451c`.
Reviewed head: `3205c36a8de461d6fb6fa9078a38d188a5ae14ba`.

## Findings

No Fixes, Nits or operator actions. Reviewed the complete two-file diff against the brief, design and plan. This is a debate:no leaf, with no positions-B.md or rebuttal-B.md.

The size leftover runs after current-map checks, uses the longest side and exempts logos. Its source-hash problem identity reuses the existing answer-preservation and freshness contracts. Proceed keeps the entry and derivative; fix holds. The map parser refuses entries missing any required size/kind field with the existing failed-result rerun message. Optimizer, recipe, map producer and downstream consumers remain unchanged.

Opened the reference index, hooks AREA, local-business info-gathering instructions and media/resolve-assets. Existing docs describe current-result approval and unsupported-upload triage without promising that those are the only holds. No conflicting documented behavior or broken pointer found. No AREA.md or lessons file is changed in the reviewed diff.

## Verification

Replayed the four exact plan proof commands on the reviewed head because the report grouped the green criterion proofs under a combined command. Read all cited proof logs back with `akrogon log`.

- `check dc1-blueprints: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-dc1-blueprints-1792844548263-368216.log` — all four real checkpoint approval paths hold, then release on proceed with entry and derivative retained.
- `check dc2-fix-replace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-dc2-fix-replace-1792844548663-368442.log` — fix holds, replacement creates a new problem, unchanged bytes retain proceed.
- `check dc3-floor: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-dc3-floor-1792844548981-368660.log` — literal 1920 boundary, undersized portrait and logo exemption pass.
- `check dc4-mapshape: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-dc4-mapshape-1792844549271-368830.log` — missing width, height or kind refuses with failed-result/rerun message.

Existing evidence retained and read back:

- `check photo-gate-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-photo-gate-suite-1792844410499-212836.log` — 15 pass, 0 fail, after the final F4 fixture change.
- `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-cheap-1792844464369-230088.log` — configured verify receipt reported green on reviewed head. No runner, filtering or configured check changes in the diff.
- `check dc1-blueprints: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-dc1-blueprints-1792844246405-97903.log` — before implementation, approval resolved instead of holding. This proves the new behavior test detects the missing implementation.
- `check dc4-mapshape: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-dc4-mapshape-1792844258339-100758.log` — before implementation, missing width incorrectly resolved.

Inspection trace: `check review-b-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-review-b-inspect-1792844503781-341305.log`. The contracts inspection logged exit 2 only because its final inventory requested a nonexistent optional slots directory; it ran no test/check suite. Debate artifacts are absent as expected.

## Test-Change trailers

The path `.claude/hooks/tests/validate-photo-intake.test.ts` matches the installed akrogon `src/test-files.ts` path rule. All three test-changing commits supply that exact path:

- `e7072410834494a2b9029b0d594925e5aa4c6264`: `Test-Change: .claude/hooks/tests/validate-photo-intake.test.ts brief criteria 1-4 — undersized hold across four blueprints with proceed release, fix/replaced/unchanged dispositions, floor and logo exemption, and map-shape refusal; approval-point fixtures reseeded at 2500x900 so 20x20 seeds stay undersized`. Accepted: brief criteria and design's explicit reseeding requirement justify the changed fixture bytes. Existing expectations remain intact.
- `a4262cb176a98aa1de67a8e4f8dcfea33ddeadee`: `Test-Change: .claude/hooks/tests/validate-photo-intake.test.ts DC2 — assert the rerun opens a new problem id instead of the old id leaving the record; applyTriageProblems upserts and never deletes, so the stale id persists while no longer gating (observed: readTriageProblems still contains the superseded id)`. Accepted: inspected `hook-state-core.ts` applyTriageProblems confirms upsert-only storage. The real rerun produces a new source-hash problem; the revised assertion tests the required new question without inventing deletion behavior.
- `3205c36a8de461d6fb6fa9078a38d188a5ae14ba`: `Test-Change: .claude/hooks/tests/validate-photo-intake.test.ts F4 — seed a.png 2500x900 so the fixture is not held by the new size check; observed red: released approval returned invalid-gate on the 20x20 undersized entry`. Accepted: same design-mandated reseed for an existing approval outcome. The retired-output refusal and recovery assertions remain intact.

No code edits or commits made during review.

## Merge attempt 2026-10-24

Attempt: `1fa5a837-5612-45c6-94c8-8773bc314e82`. Applied top and tested head: `3205c36a8de461d6fb6fa9078a38d188a5ae14ba`. Rebase target: `89cec7291cc8107c3fcca6f66991a64593c8451c`. Worktree clean; no rebase or code repair performed.

Land run `ff7b2c16-246a-40e3-bd24-276cf556a442` failed its configured merge command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read with `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-verify-1792846336163-1445178.log`. The cheap stage passed. Core failed: EmDash beforeEach/afterEach timed out (61243ms); hooks selftest had five failures in phase-capture setup, skill-shape replay setup, shallow-checkout replay (30000ms), effort-guard export (received null process exit after 122167ms), and capture second-prepare cleanup (120000ms timeout, received git-status failure instead of the injected setup error). Photo-gate tests passed. These failures have no plausible causal path from this leaf's gate-only production diff and isolated photo-test fixture changes.

Started the required unchanged-head retry: `akrogon verify --attempt 1fa5a837-5612-45c6-94c8-8773bc314e82`, run `4d2f7821-0ff5-456b-929c-9a94d7e9878d`.

Retry: exit 1, merge verification red on the same head. Read back `/home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-verify-1792846859770-2049635.log` through `akrogon log`. The identical configured command above failed in core, with cheap green. Failures: `a failing second prepareRun still removes the first scratch root` again timed out (136715ms) and received `Command failed: git status --porcelain --ignored` instead of the injected setup failure; `runParity is importable, injects one browser, and never launches its own` received child status 11 instead of 0 in `variant-parity-shared-browser.test.ts`. This also has no plausible cause in the leaf's two-file diff.

Started `akrogon verify --attempt 1fa5a837-5612-45c6-94c8-8773bc314e82 --known-red` for the required fresh-base comparison, run `cb77b858-d610-46c9-8a61-05090c2b5c58`.

### Resumed merge comparison and ending

The run IDs just above (`4d2f7821-0ff5-456b-929c-9a94d7e9878d` and `cb77b858-d610-46c9-8a61-05090c2b5c58`) identify invocation records. The completed verify receipts are head `855d3cf8-8cf4-4f6d-94b3-209bd7c42177` and base `fa341ef5-3c2a-48c0-81d5-c90925c7a1bd`, respectively. Both completed setup with exit 0 and the recorded failing command `bun run framework:verify` with exit 1. Base receipt explicitly compares the head receipt. Tested head remains `3205c36a8de461d6fb6fa9078a38d188a5ae14ba`; rebase target and fresh comparison base are `89cec7291cc8107c3fcca6f66991a64593c8451c`.

Read both complete command logs through `akrogon log`, then inspected the failures and runner endings. Head log: `implementation/check-verify-1792846859770-2049635.log`. Base log: `implementation/check-verify-1792847537625-2526207.log`. Both ran the cheap and core stages; cheap passed, core completed red. Head hooks ran 4582 tests, base hooks ran 4580 tests. Base has additional handoff-schema and timeout failures outside this leaf's diff.

The head's capture cleanup failure reproduces on base: `a failing second prepareRun still removes the first scratch root` times out and receives `Command failed: git status --porcelain --ignored` instead of `forced second-setup failure`. However, the head's other failure, `runParity is importable, injects one browser, and never launches its own`, passes on base. Head output is `{ status: 11, stderr: "" }` where status 0 was expected. Consequently the base does not cover every failing head unit, so the known-red comparison fails and cannot authorize merge. No plausible causal path connects that child-process failure to the two-file photo gate diff, but the required comparison does not establish it as a known base failure.

Evidence: `check merge-comparison-summary: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-merge-comparison-summary-1792847658881-3181096.log`; `check merge-comparison-verdict: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/undersized-photo-hold/undersized-photo-hold/implementation/check-merge-comparison-verdict-1792847668082-3181663.log`.

Ending: return to A through `check.fix` because the unchanged-head retry and required fresh-base comparison remain red. No code, test expectations, proof commands or commits changed in this merge pass. No push attempted. A should resolve the verification failure without weakening expectations or broadening this leaf's scope.
