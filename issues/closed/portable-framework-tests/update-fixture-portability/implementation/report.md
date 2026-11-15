# Implementation report: update-fixture-portability

Base: `25067ae595254ea1b3bd5c7bddaf7d204270800c` (merge attempt's rebase target; earlier review base `379f1cc9a51071418ecabe8951d0d4c1acff4387`)
Committed head: `66b3ad3ac0b082f3a3ecbfcb78d0e58f63d97e94`
Plan: `plan.md` — implemented as D1–D7; one deviation (below).

## Changed files and reasons

- `02dba6522d` `run-fixtures-proof.test.ts` + `fixture-harness-proof.test.ts` — plan-time tests, committed at planning (Test-Change trailers on that commit).
- `e89e93eea4` `scripts/run-factory-update.ts` — `RESERVED_PATHS` export (`[MARKER_PATH, ".spec", "issues"]`); `isProtected`/`reservedPaths` read it, behavior identical. `test/fixture-harness.ts` — `FixtureSkip`, `cloneShared`, `cloneSharedFramework`, `publishFixtureRelease`, `requirePinned`, `RESERVED_PATHS` re-export (worker U1+U2 merged into one brief; brief-1).
- `213e61f4c1` `test/run-fixtures.ts` — per-run root `factory-update-run-<pid>` (dead-pid sweep at start, TMPDIR set pre-import, `finally` removal on pass/fail), `FixtureSkip` → `SKIP <file>: <reason>`, `P passed, S skipped, F failed` summary, header contract (worker U3; brief-2).
- `e4c97db4b2` `test/release-strip.fixtures.ts` — `SectionSkip`, `workflowStep` → `workflowShape` (marker → SKIP; missing workflow → FAIL) + `builderCheck` (always runs `EXPECTED_RUN`), sections renamed (worker U4; brief-3). Test-Change trailer on worker commit.
- `54ed36c9bd` `bun-pin-drop.fixtures.ts`, `63b8faba30` `project-wrangler.fixtures.ts`, `15481ca8b8` `transition-single.fixtures.ts`, `664d0459c8` `transition-five.fixtures.ts` — `cloneSharedFramework` + `requirePinned` + `publishFixtureRelease`, consumer clones `--shared`, bun-pin-drop header states full-history environment (workers U5–U8; briefs 4–7). Test-Change trailers on worker commits.
- `a5210877f0` `run-fixtures.ts` — removed `all N fixture files passed` line (ambiguous under skips; the counts line carries the summary). Deviation from plan D3's exact text: plan did not pin the old line; no test or criterion reads it (grep confirmed only the proof test's `fixture file(s) failed` assertion is locked).

## Commands run and results

- Workers' targeted runs: `check fixture-harness-proof: 0`, `check refusals-fixtures: 0`, `check protected-paths-fixtures: 0`, `check reserved-marker-fixtures: 0`, `check tsc-typecheck: 0` (U1); `check run-fixtures-proof: 0`, `check run-fixtures-tsc: 0` (U3); `check release-strip-local: 0` (U4); `check bun-pin-drop: 0`, `check project-wrangler: 0`, `check transition-single: 0`, `check transition-five: 0` (U5–U8).
- `check wave1-proof: 0` — both proof test files green on lane after cherry-picks.
- `check cheap-proofs-final: 0` — proof tests + refusal/protected/reserved fixtures green at final head.
- `check suite-worktree: 0` — `bun run test:factory-update` in the leaf worktree: `59 passed, 0 skipped, 0 failed`, ~5 min wall.
- `check suite-consumer-shape: 0` — suite in consumer-shaped scratch (path with space, tracked `.spec/state/x.md`, tracked `.claude/installed-release`, `release-branch.yml` removed, one consumer file): `59 passed, 0 skipped, 0 failed`; fixture output included `SKIP workflow-shape: installed consumer…` + `PASS builder-check`, ~6 min wall. Earlier run at the pre-fixture head showed the defect: `FAIL bun-pin-drop`/`project-wrangler` with `refusal: .claude/installed-release reserved, .spec reserved` — post-implementation the same shape exits 0 (criteria 1, 2, 3).
- `check suite-depth1: 0` — depth-1 clone of leaf head: `55 passed, 4 skipped, 0 failed`; `SKIP bun-pin-drop.fixtures.ts: pinned commit absent: 16d679d8…`, `SKIP project-wrangler…5234db46…`, `SKIP transition-five…fe45d4f0…`, `SKIP transition-single…5234db46…` (criterion 4; exit 0 recorded, criterion claims none).
- S2 (marker + stale workflow copy): slot A captured the planned fixture run during review: `check shape-s2-stale: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/update-fixture-portability/implementation/check-shape-s2-stale-1794609795203-3749509.log`. It shows SKIP workflow-shape, no PASS workflow-shape, PASS builder-check, and release-strip-ok. This kept run supersedes the earlier unkept direct observation.
- S3 (no marker + missing workflow): slot A captured the planned fixture run during review: `check shape-s3-nowf: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/update-fixture-portability/implementation/check-shape-s3-nowf-1794609805851-3752316.log`. It shows FAIL workflow-shape for the missing framework workflow, PASS builder-check, and the fixture's final one-section failure. Exit 1 is the expected acceptance observation. This kept run supersedes the earlier unkept direct observation.
- `akrogon verify` on `a5210877f0`: green receipt `verify leaf a5210877f0…: green` (runs `cheap` on a fresh checkout), ~4.5 min wall.

## Per-criterion proof

1. C1 — consumer-shaped suite exit 0 + worktree suite: `check suite-consumer-shape: 0`, `check suite-worktree: 0`. The four fixtures pass in both shapes (all pinned commits resolve through shared alternates).
2. C2 — `fixture-harness-proof` "reserved record is one object shared with the updater" (`toBe` identity) + "carries no reserved path"; the consumer-shape refusal at pre-fixture head and clean run post-fixture is the end-to-end read. `check cheap-proofs-final: 0`.
3. C3 — `cloneSharedFramework` alternates case + every fixture clone in the suite runs used `--shared` (no object-store copy; scratch framework clone was 6.8 MB vs multi-GB).
4. C4 — runner-proof skip/fail cases + `check suite-depth1: 0` SKIP lines naming each absent sha.
5. C5 — S1 `SKIP workflow-shape` + `PASS builder-check` (inside the consumer-shape suite log); S2 identical on a stale copy; S3 `FAIL workflow-shape` on no-marker.
6. C6 — runner-proof run-root/TMPDIR/log/sweep cases + failing-run removal (`check cheap-proofs-final: 0`); suite logs confirm `log:` under `<tmp>/factory-update-tests/` outside the root.

## Doc updates

- `bun-pin-drop.fixtures.ts` header — supported-environment sentence (plan-named doc line).
- `run-fixtures.ts` header — temp-ownership + skip contract + nothing-configured line (plan-named).
- No other doc/agent file affected (checked SKILL.md, docs/, guides).

## Known limitations

- A suite run killed by SIGKILL leaves its run root; the next run's start sweep removes it once the pid is dead (accepted by design Q3).
- Depth-1 suite reports SKIP lines only per criterion 4; unrelated fixtures still pass (55 passed observed).
- `process.kill` probe treats non-ESRCH codes as alive — a foreign-uid root is kept, not swept (correct-conservative).
- No model or outside stage; no grants used; env_names empty — no credential blockers.

## Refresh record

- Pass-start refresh: base `048383df` → `379f1cc9a5`; leaf `fcf42d1847` → `02dba6522d` (test commit replayed).


## Criterion 5 evidence reconciliation, 2026-11-13

Slot B resolved review F1 by reading both slot A review logs with `akrogon log` and matching their completed exits against `issues/timings.jsonl`. Both ran against shared clones of branch `update-fixture-portability` at source head `88fe84fda545118752d3bdf8a1a3313103e48ae9`. The branch and all proof inputs remain unchanged. No new run or product repair was needed.

The setup commands in A's review session establish these disposable shapes:

- S2: `/var/tmp/ufp-c5`, checked out from the leaf branch. Committed `.claude/installed-release` containing a placeholder, `.spec/state/x.md`, `consumer/file.md`, and a stale workflow containing only `name: stale copy`. Installed with `bun install --frozen-lockfile --backend=copyfile`. Ran `akrogon run-check --name shape-s2-stale -- sh -c 'cd /var/tmp/ufp-c5 && bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts'` from the registered leaf worktree.
- S3: `/var/tmp/ufp-c5b`, checked out from the same branch, removed the workflow, left the installed marker absent, committed the deletion plus `.spec/state/x.md` and `consumer/file.md`, and installed with the same command. Ran `akrogon run-check --name shape-s3-nowf -- sh -c 'cd /var/tmp/ufp-c5b && bun .claude/skills/admin-factory-update/test/release-strip.fixtures.ts'` from the registered leaf worktree.

A removed both clones after the runs. B confirmed both paths absent with `test ! -e /var/tmp/ufp-c5 && test ! -e /var/tmp/ufp-c5b`. These are historical fixture identities, not newly created repair paths. Local scratch operations used no credentials or grants. The kept commands are the existing plan C5 direct fixture invocations, with no test filtering, changed expectations, or proof-command correction.

## check.fix — merge repair F2, 2026-11-14

Rejected run (attempt `769862e6-59a7-4634-b9fa-34e23ef436b5`): base `25067ae595254ea1b3bd5c7bddaf7d204270800c`, head `24bdff02b3075a2fb49bde0c5a5f26a7453b473e`. Failing configured command `bun run framework:verify`; kept receipts `check verify: 1 .../check-verify-1794614711117-1604126.log` and rerun `check verify: 1 .../check-verify-1794615511673-1940434.log`. F2: `verify-aliases` reports `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` under `unwired` — the file is new in this leaf and no `framework:verify` step's `bun test` reached it (`test:factory-update` only runs the `*.fixtures.ts` runner).

Reproducing command (narrowest red on the rejected head): `env AKROGON_BASE=25067ae595254ea1b3bd5c7bddaf7d204270800c bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`. Red on rejected head `24bdff02b3`: `check repro-closure-unwired: 1 .../check-repro-closure-unwired-1794615598551-2326773.log` (exit 1, same unwired list). The seat's env carried a stale `AKROGON_BASE`; the rejected run's base was pinned explicitly.

Repair (slot A, serial, no workers): `66b3ad3ac0` changes `package.json` only — new `test:factory-update-proofs` script added to `framework:verify:rest-b` after `test:factory-update`: `bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts && bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts`. Both leaf proof files now run under the configured closure, matching plan D7's proof command. First attempted as one `bun test --isolate` over both files — that ran the files as concurrent processes and `fixture-harness-proof`'s shared-clone checkouts hit bun's 5s default test timeout (`check proofs-step-runs: 1 .../check-proofs-step-runs-1794615705703-2414922.log`); split into two sequential invocations with `--timeout=30000`, matching the sequential shape of the green D7 run (`check proofs-step-runs-2: 0 .../check-proofs-step-runs-2-1794615768963-2468311.log`, 9 pass). No test file changed → no `Test-Change:` trailer (package.json is not a `src/test-files.ts` path). Plan note appended under `## Implementation notes` in `plan.md`.

Post-repair refresh: fetch + rebase onto `origin/main` (`25067ae5`); already current, no move — prior reviewed base `379f1cc9a5`, prior reviewed head `24bdff02b3`; handed-off base `25067ae595254ea1b3bd5c7bddaf7d204270800c`, handed-off head `66b3ad3ac0b082f3a3ecbfcb78d0e58f63d97e94`.

Reproducing-command rerun on committed head `66b3ad3ac0`: `check repro-rerun-head: 0 .../check-repro-rerun-head-1794615798318-2509682.log` (30 pass, 0 fail; earlier `check repro-closure-fixed: 0` on the uncommitted repair). Returns to review.

Configured checks: `akrogon verify` on `66b3ad3ac0` green — `verify leaf 66b3ad3ac0b082f3a3ecbfcb78d0e58f63d97e94: green`, ~4.5 min wall (setup + `cheap` on fresh checkout; receipts `check setup: 0 .../check-setup-1794615802927-2511444.log`, `check cheap: 0` in the same run).

Done-criteria rerun rule: the repair touched only `package.json`; no criterion's test, proof command or exercised files changed, so prior green evidence (criteria 1–6 above) stays current. The proof files themselves reran green inside `test:factory-update-proofs`.

Unrelated reds from the rejected merge run (none caused by this leaf's diff; `git diff 25067ae5...66b3ad3ac0` touches only factory-update files plus `package.json`):
- `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` — inconsistent: retry green on `66b3ad3ac0`, `check retry-discard: 0` (52 pass). The merge log's two timed-out/0-vs-1 edge cases did not recur.
- `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts` — inconsistent: retry green on `66b3ad3ac0`, `check retry-seo-ingest: 0` (16 pass). The rerun log's missing-Address timeout did not recur.
- `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` — inconsistent: retry green on `66b3ad3ac0`, `check retry-hero-paint: 0` (all gate cases). The `hidden-scroll-io` miss did not recur.
No `--known-red` run needed (all retries green); no base-red filing. No grants, credentials or operator actions. No `merge_checks` run — that stays with the merge turn.
