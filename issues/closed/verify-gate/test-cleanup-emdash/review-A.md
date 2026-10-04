# Review A: test-cleanup-emdash

- Base: `23fe386316be7f45e4d79e3eb171c936653a109c` (merge-base; `origin/main` has moved 13 commits ahead, none overlapping this diff)
- Reviewed head: `06865b93d` (10 commits, 24 files: 3 production fixes, 20 test files + 1 new split file + 1 deletion)
- Implementation report: `implementation/report.md` with verdict tables, mapping tables, seeded-break pairs, and per-criterion proof logs under `implementation/evidence/`

## What was verified

- Diff read in full. Every deletion has a named surviving proof or a dead-check argument consistent with design fork 1a/2a/3a; no check was removed without a replacement landing in the same commit.
- Production fixes are real and tested: `verify-first-boot.ts` now calls `registerSecret` for the client-env-file token (previously unredacted in findings), `run-acceptance.ts` redacts thrown error bodies, `spine.ts` adds a `listHeadFiles` replay dep (scratch project is not a git repo — the real dep deterministically failed `LAUNCH_GUARD_FAILED`) and fixes `runStep`'s merged-tail truncation that could slice the coded error away.
- Criterion 3 proof exists and passed: new `run-gates reports two independent gate failures in one run` asserts exit 1 plus both `default-404: FAIL` and `sitemap-shape: FAIL` (347/0 in the final whole-dir run, `proof-conversion-final.log`).
- Area scripts: `test:emdash-fleet` 253/0, `test:emdash-upgrade` 25/0, `test:emdash-launch` 133/0, `test:emdash-content-fixes` 22/0 + self-test ok, `test:emdash-conversion` 347/0 (1023.9 s), `test:e2e:emdash-conversion` 3/3. `hooks:parity` 17/0, `contracts:verify` ok. All logs pasted in report.
- `overlap-deploy-core.test.ts` deletion verified red on base myself: stripped hash `a2c58240…` on both base and HEAD vs pinned `dc80b3b…` — permanently-red hash-pin, no named consumer, typed imports cover the surface. Correct `delete`.
- Branch carries no `issues/` paths; all 20 changed test files cite `Test-Change:` trailers on `06865b93d`.
- Doc sweep: no SKILL.md/subroutine/README claim describes the deleted or reworded assertions; `run-gates` is still documented as part of convert. No documented behavior changed.

## Findings

No Fix-level findings.

N1 (Nit): `route-fidelity.test.ts` sets `BROWSER_CORE_RUNTIME_DIR` to the fixed path `/tmp/bc-rf` (unlike `simple-banner`'s `tmpdir()`-joined name), so two concurrent instances of that file share a daemon runtime and could collide mid-retry. Deferred: the file currently runs once per suite, the three-attempt retry absorbs a collision, and the same shape was already accepted in `simple-banner.test.ts`/`spine.test.ts`. Promotion evidence: a run where two route-fidelity processes race the daemon socket and fail after all retries.

N2 (Nit): `launch-sequence.test.ts` replaced `sleeps toEqual([20000])` with `sleeps.length === 1 && sleeps[0] > 0`, so the propagation-pause duration is no longer pinned. Deferred: design 2a makes the pause's existence, not its tuned length, the guarantee; a future change to `POST_CLOSE_WAIT_MS` is an operator decision, not a regression the suite should block. Promotion evidence: an incident or design note naming 20 s as a contract.

N3 (Nit): the new first-boot leak test `findings never echo the env token…` sets `process.env["EMDASH_TOKEN"]` and deletes it in `finally`, so a caller-set value would be clobbered; within this suite no earlier test sets it. Deferred: bun runs this file's tests sequentially with their own stubs. Promotion evidence: a suite-ordering change that makes the env restore matter.

## Verdict

`nits` — every done-criterion carries pasted green proof, the diff matches the locked design, and the three Nits are documented limitations or intended semantics, not defects with a realistic source today.
