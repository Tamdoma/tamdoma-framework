# check.review — slot A

Base: `379f1cc9a51071418ecabe8951d0d4c1acff4387`
Reviewed head: `88fe84fda5` (verify green receipt recorded on `a5210877f0`; head adds a trailer-only commit)

## Verification evidence

- `check cheap-proofs-final: 0` — all proof tests green at final head.
- `check suite-worktree: 0` — full suite in worktree, `59 passed, 0 skipped, 0 failed`.
- `check suite-consumer-shape: 0` — full suite in consumer shape, `59 passed, 0 skipped, 0 failed` (SKIP workflow-shape inside release-strip).
- `check suite-depth1: 0` — `55 passed, 4 skipped, 0 failed`, SKIP lines name the absent shas.
- `check shape-s2-stale: 0` — rerun this pass under run-check: `SKIP workflow-shape` + `PASS builder-check` with marker + stale workflow copy (same outcome as the transcript's S2).
- `check shape-s3-nowf: 1` — rerun under run-check: `FAIL workflow-shape: .github/workflows/release-branch.yml missing in a framework checkout` + `PASS builder-check` (expected red on the planted shape; the defect is the planted missing file, not the leaf).

## Judgment against plan, brief, design

- D1/D2: `RESERVED_PATHS` exported once from `run-factory-update.ts`; `isProtected`/`reservedPaths` read it with identical semantics (`RESERVED_PATHS.indexOf(top)` where `top` never equals `MARKER_PATH` — same behavior). Harness helpers match D2 signatures; `publishFixtureRelease` drops `RELEASE_DROPS + RESERVED_PATHS`.
- D3: run-root ownership, dead-pid sweep (signal-0 existence probe, no kill), `finally` removal on pass and fail, `FixtureSkip` counting and `P passed, S skipped, F failed` summary, log outside the root — all present. `process.exit(1)` after `insideFixture = false` reaches `realExit(1)`.
- D4/D5: all four fixtures use `cloneSharedFramework` + `requirePinned` + `publishFixtureRelease`; consumer clones `--shared`. `workflowShape`/`builderCheck` split matches; `builderCheck` runs the `EXPECTED_RUN` literal and writes a stub workflow inline, keeping the release's workflow-drop assertion meaningful.
- Deviation recorded in report (dropped `all N fixture files passed`): nothing parses that line (grep over `.claude` and `docs` finds no reader); the counts line carries the summary. Accepted.
- Criteria coverage: every done-criterion has a test or recorded proof that would catch its failure; the skipped case (shallow) is proven by `check suite-depth1`; C5 by `shape-s2-stale`/`shape-s3-nowf`.
- Doc check: headers of `run-fixtures.ts` and `bun-pin-drop.fixtures.ts` updated (plan-named); no other doc describes the changed behavior — SKILL.md and docs/ carry no claim about fixture temp dirs, the output line, or clone method.
- AREA.md: none in diff. Ponytail: helpers reuse `git`, `configRepo`, `publishRelease`, `WORKDIR`; no new dependency; smallest working diff.
- `learnings/LESSONS.md`: not reviewed as input; no lesson removal in diff.
- Count: check logs under `implementation/` match the run-check names; suite runs accounted; no grants used.

## Nits

- **Nit (parseInt tolerance)**: `Number.parseInt` in the sweep accepts non-digit suffixes (`factory-update-run-123x` sweeps when pid 123 dies). Only this runner creates the prefix and only with a pure-pid name, so no reachable defect today; a stricter `Number()` check would harden it. Deferred as style-level; evidence to promote: a non-runner writer creating such a directory.
- **Nit (shell helpers in proof test)**: `fixture-harness-proof.test.ts` shells `mkdir`/`echo` via `execFileSync` where `mkdirSync`/`writeFileSync` would be shorter. Test-file style only; no behavior consequence. Promotes only if the portability claim is extended to run the suite on non-POSIX hosts, which the brief does not name.

## Verdict

nits
