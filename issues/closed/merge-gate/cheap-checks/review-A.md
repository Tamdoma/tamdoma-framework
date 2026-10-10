# Review A: cheap-checks

Base: `5cb74c3c6002f12a5d463e5728dd5763cd828188`
Reviewed head: `718f68beab50406a082b780766bcceaff634de33` (5 commits)

## Verdict: ready

## Findings

None blocking.

## Verification evidence

- Diff inspected in full (`git diff 5cb74c3c6..718f68be`): 7 files, +312/-25. `package.json` composition matches plan D1 exactly (cheap order, assert first, fast = cheap+selftest, lint rescoped, `test:schema-version-bumps` out of rest-a and still defined as a script). `schema-producer-gate.ts` resolves `--base` > `AKROGON_BASE`, `UsageError` names both when absent, `baseline` records `base_input`/`base_ref`/`merge_base`; no `main` fallback remains. `verify-bun-pin.ts` is a minimal ordered assert with named JSON errors; `import.meta.dir` root binding, pure reads.
- Criterion proofs re-verified against the report and logs: cheap clean exit 0 (26.3s); lint/type/schema plants each exit ≠0 with the failure named by its step; missing `AKROGON_BASE` → `UsageError` naming both knobs; lint exits 0 with a nested-`biome.json` `.temp` copy and fails on a `.claude` plant; gate fixtures 13/13 `-ok`; assert green under `node_modules/.bin/bun` and `BunRuntimeRevisionMismatch`/`BunPinMismatch`/`BunPinMissingRevisionHash`/`BunPinPackageMissing` each reproduced; wall times recorded (cheap 26.3s, selftest 200.1s, fast 7m0s).
- Test judgment: existing expectations changed in two test files both cite criterion 2 / design Taken 1a (flat fast list contradicts the locked composition) — sanctioned. New tests are at the real boundary (spawned CLI, synthetic git repos). Missing-test check: no criterion lacks a covering run.
- `Test-Change:` trailers present on all three commits touching existing test files; messages cite sources.
- Selftest: 3497 pass / 1 fail — `video-intake-optimizer` C8. Reproduced red on detached base `5cb74c3c6` under identical material conditions (worktree nested at `issues/worktrees/` depth, deps installed): `createRequire` escapes the hidden worktree `node_modules/ffmpeg-static` up to `framework/node_modules`. Pre-existing, no touched file on its path; recorded in report.md with both log paths. Per the base-run rule this is a completed base comparison establishing pre-existing red, not a `failed` stop cause — the rule's `failed` applies when base red explains a leaf failure that blocks; here the leaf's own criteria all pass and C8 names no criterion or check this leaf owns. Report documents it for intake.
- Docs: `.claude/skills/AREA.md:27` remains true (fixture tests still reach core via `test:factory-update` in rest-a). No other doc names the changed surfaces — one line: no documented behavior changed.

## Nits (non-blocking)

- N1: `UsageError` message retains the shared class's "Expected 2 arguments, received 0" prefix, so the missing-base error reads slightly wrong before the usage string names both knobs. Deferred: `UsageError` is shared with `run-version-check.ts` whose 2-arg contract is real; changing the class text for a 0-arg call would falsify its other user. Evidence promoting it: a reviewer or user actually misreading the error.
- N2: `verify-bun-pin.ts` uses `console.error`/`process.exit` rather than the `stderr`-write style of `schema-producer-gate.ts`. Cosmetic; no behavioral consequence today.
- N3: `batch-scripts.test.ts` writes the tracked `test-bsf-scripts-batch/SKILL.md` and deletes it in `afterAll` — an interrupted run leaves a dirty/deleted tracked file (observed transiently during selftest). Pre-existing, outside this leaf's diff; recorded for intake.
- N4: The schema gate still diffs index/worktree against `merge_base(<base>, HEAD)` rather than `<base>` itself; a non-ancestor base could diff the wrong side. Deferred: `AKROGON_BASE` is by construction an ancestor in every configured flow (merge base of lane vs main); no configured caller supplies a non-ancestor today.
