# Plan: blind-capture-consumer

Synthesis seat A, from `brief.md` and `design.md` in this folder. Scope: one shared exclusion list used by both consumer builders, staged couplings, per-driver strip-list deletion, the `issues/chart/` path removal, and the lesson retirement. No paid calls; no recapture of committed recordings.

## Read-first paths

- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `createReplayConsumer`, `offlineLedgerInitSpawn`, `seedFixtureNetwork`, `scriptEnv`.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer` (whole-folder delete under lane flock), `checkConsumerTrust`, `sweepAbandonedLanes`.
- `.claude/hooks/tests/satellite-replay-consumer.test.ts` — scratch-repo builder test harness (`makeSourceRepo`, `makeBunShim`).
- `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` — acceptance-builder fixture (`fixture()`, shim `bun`, trusted consumerRoot).
- `.claude/hooks/tests/recording-driver-inputs.test.ts` + `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` — `stage10Inputs`/`seedStage10Consumer` pattern to mirror for stage 2/6.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` — capture-side `seedTechPack` (line ~194) and `build-slice-technical-pack.ts`.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `LANDING_FIXTURE_SOURCE` at `:49` (the `issues/chart/` offender) and `REPLAY_TEST_RELS` at `:61`.
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts:125` (`CAPTURE_MACHINERY`), `.claude/workflow/scripts/run-satellite-live-replay.ts:1967` (`TRIAL_MACHINERY`), and the strip loops listed under U3.
- `learnings/LESSONS.md:187` + `learnings/history/2026-10-08-capture-child-reads-replay-test.md`.
- `issues/chart/test-proof-integrity/forks/blind-consumer.md` — binding decisions and the proven `git archive` pathspec form.
- `docs/reference-index.md` → `.claude/workflow/AREA.md`, `.claude/hooks/AREA.md`.

## Decisions

- **D1 — Shared list, one definition.** New file `.claude/workflow/scripts/lib/consumer-exclusions.ts` exports `CONSUMER_EXCLUDED_DIRS: readonly string[]`, `CONSUMER_EXCLUDED_RELS: readonly string[]` (verbatim files), `CONSUMER_EXCLUDED_GLOBS: readonly string[]` (repo-relative `**` glob patterns), and `CONSUMER_ARCHIVE_PATHSPECS: readonly string[]` = `['--', '.', ':(exclude)<dir>' per dir, ':(exclude,glob)<glob>' per glob, ':(exclude,glob)<file>' per verbatim file]`. Both builders and `run-satellite-cadence-capture.test.ts` import it. Reason: design decision 1 (one list, drivers and the cadence test import it, no copy). A `.ts` file under `lib/` survives into the consumer, which is fine — it names exclusions, not answers.
- **D2 — `git archive` pathspec exclusion, not delete-after-extract.** Proven at charting (readiness proof 1: 17072 of 55730 kept with the wider form). Verified here: `:(exclude)` matches trees; verbatim files need the `:(exclude,glob)<path>` form — `:(exclude)<file>` matches nothing (measured 2026-11-18). Both builders call `runGit(['archive', '-o', archivePath, revision, ...CONSUMER_ARCHIVE_PATHSPECS], sourceRoot)`, replacing `createAcceptanceConsumer`'s `':!issues'`.
- **D3 — `createReplayConsumer` refuses a non-empty destination.** Before `mkdirSync`: if `consumerRoot` exists and `fs.readdirSync(consumerRoot).length > 0`, throw `replay-consumer-destination` naming `consumerRoot`; no archive, no extraction, stale bytes untouched. `createAcceptanceConsumer` keeps the locked whole-folder delete (leaf-review correction: refusal would break crash recovery at the fixed trusted path; B's disagreement held, not adopted).
- **D4 — Exclusion list contents and reasons.**

  Dirs: `issues` (issue store: fork/design/brief text answers captures), `learnings` (lesson history describes expected behaviors), `.claude/hooks/tests/fixtures` (recorded judges and expected outputs), `.claude/workflow/scripts/fixtures` (capture snapshots/receipt fixtures), `.claude/workflow/scripts/recordings` (variant-count proofs), `.claude/workspaces/seo/satellite-network/test/fixture-network` (network fixture answers), `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings`, `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings` (recorded skill-kit answers).

  Glob: `**/*.test.*` (every replay/judge test). Keeps `init-preload.ts`, `harness/`, plain scripts, `bunfig.toml` (all verified kept in the measured probe).

  Verbatim files (today's per-driver machinery, non-test): `.claude/workflow/scripts/lib/satellite-trial.ts`, `lib/satellite-trial-ledger.ts`, `lib/satellite-trial-cases.ts`, `trial-segment-guard.ts`, `run-satellite-live-replay.ts`, `check-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts` — the union of `TRIAL_MACHINERY` and `CAPTURE_MACHINERY` entries not already covered (their `*.test.ts` and `fixtures/` entries are covered by the glob and dirs).

  Every per-driver strip-list entry is covered: client-voice `REPLAY_TEST_RELS`/`LOCAL_TEST_RELS`/`SPINE_TEST_RELS` = `*.test.*` + `fixtures/client-voice-spine`; composition/ia `STRIP_RELS` = `*.test.*` + `fixtures/{composition,ia,keyword-intent,schema}-spine`; `TRIAL_MACHINERY`/`CAPTURE_MACHINERY` = verbatim files + `*.test.*` + `workflow/scripts/fixtures`.
- **D5 — Couplings staged, not kept.**
  - `offlineLedgerInitSpawn`: `.claude/skills/arch-plan-satellite-network/test/init-preload.ts` stays in the consumer (not `*.test.*`, not in an excluded tree — leaf-review correction, verified in the measured archive). No staging; criterion 3 gets a resolution case.
  - `seedFixtureNetwork`: already reads `FRAMEWORK_ROOT` (driver checkout), writes `.spec` inside the consumer. Existing test proves; no code change.
  - Backlink `seedTechPack` (`capture-audit.ts:194`): change the spawn to run the framework's own `build-slice-technical-pack.ts` (`path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'backlink-audit-spine', 'scripts', 'build-slice-technical-pack.ts')`) with `consumer.root` as the workspaceRoot argument. The script resolves `EXPORT_DIR`/`MAPPER` from its own `import.meta.dir`, so inputs come from the driver checkout; the pack lands in the consumer. Export `seedTechPack` for the test and wrap the file's top-level `await main()` in `if (import.meta.main)` (required for import).
  - Composition-spine `capture.ts`: stage 2's handoff names `FAMILY_REL` inputs (component_library_path, component_map, content_path, ia_path, ia_pages, design_system_path) and stage 6's `context_paths`/`compositionRel`/`spec_path` sit under `FAMILY_REL`/`REC_REL` — all excluded now. New exported `seedFamilyConsumer(root, consumer)` (copy `FAMILY_REL` tree to same path) and `seedStage6Consumer(root, consumer)` (family + `REC_REL/stage-2/output/templates/service.json`); stage-10 stays on `seedStage10Consumer`. Stage 2's family staging is added on top of the design's stage-6 naming — same mechanism, same class of coupling (the brief's "each staging step" clause covers it). Stage-10's planted `rmSync` test lines go (glob covers them).
  - `run-satellite-cadence-capture.ts` / `run-satellite-live-replay.ts`: `restoreSnapshot`/`TRIAL_SNAPSHOT_DIR`/`SNAPSHOT_DIR` already read `ROOT` (driver checkout); only the machinery `rmSync` loops and lists are deleted.
- **D6 — `LANDING_FIXTURE_SOURCE` moves into the fixture tree.** Copy `issues/chart/client-voice-writing/fixtures/landing/{business/,campaign.md,README.md}` to `.claude/hooks/tests/fixtures/client-voice-spine/landing-inputs/` and set `LANDING_FIXTURE_SOURCE = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'client-voice-spine', 'landing-inputs')`. Both readers (`capture-landing.ts`, `capture-review.ts`) use the constant; no signature change. The chart-folder copy is left as is (a leaf diff carries no `issues/` change — design's open item resolved per its own answer).
- **D7 — Per-driver strip lists deleted.** Remove `REPLAY_TEST_RELS` (capture-shared, capture-landing, capture-research), `LOCAL_TEST_RELS` (capture-local, including its `...REPLAY_TEST_RELS` spread and import), `SPINE_TEST_RELS` (capture-stage-4-pitch), `STRIP_RELS` (capture-finalize, capture-landing-composition, capture-ia, capture-phrases, capture-reads, capture-seo-planning, capture-wireframes), `TRIAL_MACHINERY` (run-satellite-live-replay), `CAPTURE_MACHINERY` (run-satellite-cadence-capture, including its export — the test stops importing it), the two planted `rmSync` lines in `capture.ts` stage-10, and every `for (const rel of …)` strip loop. Keep `CONSUMER_KEPT`/`DIR_KEPT` (failure-evidence reducer, not a strip list) and every driver's `.env` sweep and `assertNoReplaySeams` (runtime guards, not strip lists).
- **D8 — Lesson retirement.** Remove `learnings/LESSONS.md:187` (the 2026-10-08 capture-child line) and append `Applied <YYYY-MM-DD> by .claude/workflow/scripts/lib/consumer-exclusions.ts: consumer builders exclude judges for every caller` to `learnings/history/2026-10-08-capture-child-reads-replay-test.md`. The builders are the only consumer constructors (`grep -l createReplayConsumer|createAcceptanceConsumer` call sites all use them), so the stop covers every reachable path. `merge=union` pitfall: merge seat verifies the line stays absent after rebase.
- **D9 — No `merge_checks`/whole-suite additions.** Proof stays at the leaf's own tests + `bun run framework:verify:cheap` (configured `checks.cheap`). The brief names no whole run.

### Design conflicts / held items

- Design decision 4 held correction is applied (D3): replay refuses, acceptance deletes — recorded for review.
- `verify-analysis-completion.ts` loses `kit/fixtures/recordings/` inside the consumer (design's accepted consequence: it runs only from the framework root).
- `.claude/hooks/tests/harness/prereq.ts:13` `MISSING_PREREQ` stays as is (known harmless, throws only in tests).
- Blocked-by `client-skill-verify` is still `issues/open/` — carried dependency, not a planning blocker; its criterion-1 evidence exists in this worktree (no `test:*` invocations in skill text; `admin-emdash-fleet`'s `alert-test` is a route name, not a test command).

## Interfaces

```ts
// .claude/workflow/scripts/lib/consumer-exclusions.ts (new)
export const CONSUMER_EXCLUDED_DIRS: readonly string[];
export const CONSUMER_EXCLUDED_RELS: readonly string[];   // verbatim files
export const CONSUMER_EXCLUDED_GLOBS: readonly string[];  // '**/*.test.*' etc.
export const CONSUMER_ARCHIVE_PATHSPECS: readonly string[];

// capture-audit.ts — export + import.meta.main guard added; arg unchanged:
export function seedTechPack(consumer: ReplayConsumer): TechPackSeed;

// capture.ts (composition-spine) — new exported helpers, same signature shape as seedStage10Consumer:
export function seedFamilyConsumer(root: string, consumer: string): void;
export function seedStage6Consumer(root: string, consumer: string): void;
```

## Waves

Serial-solo risk: waves 2 and 3 must land in order; wave 2 splits into up to 3 units per wave.

### Wave 1 — builders + shared list (1 unit)

- **U1** `.claude/workflow/scripts/lib/consumer-exclusions.ts` (new), `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (pathspecs + nonempty refusal), `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (pathspecs replacing `':!issues'`), `.claude/hooks/tests/satellite-replay-consumer.test.ts` (new cases), `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` (new cases). Criteria 1, 2, 3(preload), 3(seedFixtureNetwork).

### Wave 2 — couplings + drivers (3 units, disjoint paths, no shared test resource)

- **U2** backlink: `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts` (seedTechPack framework-root run, export, `import.meta.main` guard), new `.claude/hooks/tests/backlink-capture-seeds.test.ts`. Criterion 3(seedTechPack).
- **U3** composition-spine: `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` (seed helpers + rm-line removal), `.claude/hooks/tests/recording-driver-inputs.test.ts` (new cases). Criterion 3(stages 2/6/10).
- **U4** strip-list deletion + client-voice source: `capture-shared.ts` (LANDING_FIXTURE_SOURCE + REPLAY_TEST_RELS), `capture-landing.ts`, `capture-local.ts`, `capture-research.ts`, `capture-review.ts`, `capture-stage-4-pitch.ts`, `capture-verify.ts`, `capture-website.ts`, `capture-finalize.ts`, `capture-landing-composition.ts`, `capture-ia.ts`, `capture-phrases.ts`, `capture-reads.ts`, `capture-seo-planning.ts`, `capture-wireframes.ts`, `run-satellite-live-replay.ts`, `run-satellite-cadence-capture.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/landing-inputs/` (new files, committed as test-input fixture), `run-satellite-cadence-capture.test.ts`. Criteria 4, 5.

### Wave 3 — lesson (1 unit)

- **U5** `learnings/LESSONS.md`, `learnings/history/2026-10-08-capture-child-reads-replay-test.md`. Criterion 6. Depends on U1 (the mechanism that retires it).

Docs: one line each — `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` header comment updated for the refusal + pathspecs; `.claude/hooks/tests/fixtures/client-voice-spine/landing-inputs/README.md` carries the copied chart README (kept verbatim); no other agent or human doc is affected.

## Criterion → proof mapping

| # | Criterion (mechanical result) | Observation proving it | Command | Size | Rerun trigger |
|---|------------------------------|------------------------|---------|------|----------------|
| 1 | Excluded entries absent, kept entries present, both builders | Scratch repo commits one file per excluded class + kept set (`harness/`, `init-preload.ts` shape, plain script, `bunfig.toml`, verbatim machinery name); consumer listing shows excluded absent / kept present; `tracked_bytes` and install shim still pass | `bun test --isolate ./.claude/hooks/tests/satellite-replay-consumer.test.ts` and `bun test --isolate ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts` | minutes | Builder or exclusion-list change; deliberate break = drop the pathspec arg |
| 2 | Destination handling | Replay: non-empty `consumer/` → throw naming the path, stale file bytes unchanged, no archive extracted. Acceptance: planted stale excluded file gone after build; lock/crash-recovery tests unchanged | same two commands | minutes | Builder destination logic change |
| 3 | Couplings reach staged inputs offline | (a) `offlineLedgerInitSpawn` argv `--preload` path exists in a built filtered consumer; (b) `seedTechPack` against a scratch consumer with no `.claude` tree returns `{pack_root, findings_sha256}` with `findings.json` materialized under `consumer/.spec/...`; (c) `seedStage6Consumer`/`seedFamilyConsumer`/`seedStage10Consumer` copy to consumer `REC_REL`/`FAMILY_REL` paths | `bun test --isolate ./.claude/hooks/tests/satellite-replay-consumer.test.ts` (a), `bun test --isolate ./.claude/hooks/tests/backlink-capture-seeds.test.ts` (b), `bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts` (c) | seconds–minutes | Driver seed functions, exclusion list, or fixture tree change |
| 4 | No per-driver strip list; cadence test reads shared list | Diff removes every `*_TEST_RELS`/`STRIP_RELS`/`TRIAL_MACHINERY`/`CAPTURE_MACHINERY` decl + strip loop (reviewing seat reads); test asserts every `CONSUMER_EXCLUDED_DIRS`/`RELS`/`GLOBS` entry exists in repo | `bun test --isolate ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` | seconds | Exclusion list or machinery file renames |
| 5 | No permanent script under `.claude/` names `issues/chart/` for inputs | `grep -rn "issues/chart" .claude/` at leaf head: only comments, READMEs, transcripts, one test's assertion message — no executable input path | `cd <worktree> && grep -rn "issues/chart" .claude/` | seconds | Any `.claude/` script change |
| 6 | Lesson line removed, history appended | Diff: LESSONS.md line absent; history file gains `Applied <date> by …` | `git diff` + `grep -n "capture-child-reads-replay-test" learnings/LESSONS.md` (empty) | seconds | — |

Each proof command runs existing machinery (`bun test` + the repo's `bun:test` toolkit) or one direct product invocation — no new proof machinery needed.

## Planned tests (write before product code)

1. `satellite-replay-consumer.test.ts` — extend `makeSourceRepo` to commit: `issues/note.md`, `learnings/note.md`, `x.test.ts`, `.claude/hooks/tests/fixtures/f/x`, `.claude/hooks/tests/harness/h.ts`, `.claude/hooks/tests/plain.ts`, `.claude/workflow/scripts/fixtures/f/x`, `.claude/workflow/scripts/recordings/f/x`, `.claude/workspaces/seo/satellite-network/test/fixture-network/f/x`, `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/r/x`, a verbatim-machinery-named file, `bunfig.toml` + its preload, and a file under `.claude/skills/arch-plan-satellite-network/test/` named `init-preload.ts`. Cases:
   - excluded absent / kept present in the built consumer (criteria 1, 3-preload);
   - `createReplayConsumer` throws naming the destination on a non-empty `consumer/` and leaves its bytes (criterion 2);
   - `offlineLedgerInitSpawn` argv preload path resolves inside the consumer (criterion 3).
   Red-first: all fail until U1 lands (module does not exist).
2. `context-acceptance-consumer-lock.test.ts` — one new case: `fixture('exclusion')` source commits `issues/note.txt` (already) plus a `*.test.ts` and a `fixtures/` marker; build; excluded absent, planted stale excluded file under destination gone after rebuild (criteria 1, 2). Red-first.
3. `backlink-capture-seeds.test.ts` — new: scratch consumer with no `.claude` tree; exported `seedTechPack` runs the driver-side script; `pack_root` findings file exists under consumer `.spec` with a 64-hex `findings_sha256`. Red-first (export + guard missing).
4. `recording-driver-inputs.test.ts` — add cases for `seedFamilyConsumer`/`seedStage6Consumer` landing family + stage-2 composition under the same consumer rels. Red-first.
5. `run-satellite-cadence-capture.test.ts` — replace `CAPTURE_MACHINERY` import/assertion with `CONSUMER_EXCLUDED_*` existence assertions. Red-first (module missing).

New test files need no trailer; cases added to existing test files carry `Test-Change` trailers.

### Red-first observations (committed on the leaf branch before product code)

- `check replay-consumer-tests` exit 1: `excluded judge survived: issues` and `expect(thrown).not.toBeNull()` on the destination refusal — both planned red. The `offlineLedgerInitSpawn` case passed pre-change (kept-path proof, regression). Log: `implementation/check-replay-consumer-tests-1795001143653-3185432.log`.
- `check acceptance-consumer-tests` exit 1: `excluded path survived: learnings` — planned red; the stale-excluded-file case already passes (locked delete behavior). Log: `implementation/check-acceptance-consumer-tests-1795001154505-3193476.log`.
- `check backlink-seeds` exit 1: `Export named 'seedTechPack' not found` — planned red for the missing export + `import.meta.main` guard. Log: `implementation/check-backlink-seeds-1795001156724-3196215.log`.
- `check driver-inputs` exit 1: `Export named 'seedFamilyConsumer' not found` — planned red. Log: `implementation/check-driver-inputs-1795001161055-3197985.log`.
- `check cadence-test` exit 1: `Cannot find module './lib/consumer-exclusions'` — planned red. Log: `implementation/check-cadence-test-1795001161271-3198221.log`.

## Condition check (decision × criterion conditions)

- D3 refusal must not happen *between* mkdir and extract for empty dirs: the check is `existsSync && readdirSync>0` before `mkdirSync`; case = non-empty dir → throw, bytes unchanged (planned test 1). Empty/nonexistent still builds (existing tests).
- D2 pathspecs must apply to *every* archived entry: per-class files in the fixture repo + negative kept-assertions (planned tests 1–2); a deliberate break (builders called without the pathspec arg) turns the excluded-absent assertions red.
- D5 staging must happen *before* the session reads inputs: staging runs inside `buildConsumer`/before `runSession` in the same process; coupling tests exercise the seed functions in isolation against the same consumer paths the handoffs name.
- D7 deletions must not leave a strip loop reading a deleted constant: `bun run hooks:typecheck`-style compile of touched drivers is covered by `checks.cheap` (`bun run framework:verify:cheap`) run at implementation.
- D6 resolution must not depend on machine-local absolute paths: `path.join(ROOT, …)`; the criterion-5 grep is the observation.

## Verification

- `akrogon run-check --name tests -- bun test --isolate ./.claude/hooks/tests/satellite-replay-consumer.test.ts` (red-first: planned cases fail pre-U1)
- `akrogon run-check --name acceptance-tests -- bun test --isolate ./.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`
- `akrogon run-check --name backlink-seeds -- bun test --isolate ./.claude/hooks/tests/backlink-capture-seeds.test.ts`
- `akrogon run-check --name driver-inputs -- bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts`
- `akrogon run-check --name cadence-test -- bun test --isolate ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts`
- `akrogon run-check --name cheap -- bun run framework:verify:cheap` (configured `checks.cheap`)
- Criterion-5 grep and criterion-6 grep as recorded ad-hoc commands at implementation.

## Risks

- **R1** Verbatim machinery files (`run-satellite-*.ts` etc.) excluded only by `:(exclude,glob)` — verified working 2026-11-18; test 5 asserts list entries exist so renames fail loudly, though a rename also silently un-excludes nothing (the file itself would move, not reappear).
- **R2** `bunfig.toml` preload: `spec-sandbox-preload.ts` is kept under `harness/` — verified in the measured archive; the synthetic-repo test also commits a `bunfig.toml`+preload pair and asserts it lands.
- **R3** `run-satellite-update-replay.ts`'s default `--evidence-dir` under `.temp/<HEAD>` makes a same-revision fresh rerun hit the new refusal — intended per design (no stale judge on retry); `--from-stage` resumes via saved state and never rebuilds (verified at `:2490`).
- **R4** A `stageArtifacts` reader could copy consumer-side paths post-exclusion — checked: every `stageArtifacts.from` in the drivers is driver-side absolute (`path.join(FIXTURE…/ROOT…)`).
