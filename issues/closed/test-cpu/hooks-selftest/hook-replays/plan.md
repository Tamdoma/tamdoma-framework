# Plan: hook-replays

Brief: `brief.md` (sibling). Design: `design.md` (sibling). Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Debate: off; direct synthesis.

## Product being changed

The hook selftest itself. Owned files today take ~207 s summed in the committed junit timings (`.claude/hooks/selftest-timings.json`, per-file sum over the parallel run); the brief's 104 s baseline is the same measure from run `65c6a36e0`. Target: ≤ 40 s summed for owned files.

Baseline per file (ms, committed timings):
- capture-failure-mode 71248
- phase-advance-replays 45708
- subagent-stop-completion 42989
- client-voice-spine 16484
- media-intake-spine 10136
- session-lease-replay 9168
- composition-spine 3419
- check-satellite-live-replay 3001
- gate-receipts-live-replay 2713
- writer-proof 1354
- apply-change-proof 325
- extract-worker-reads-proof 170
- gate-route-binding-replay 24
- docs-identity-proof 15

## Decisions

- **D1 — Export `decide`, keep CLI `main`.** `.claude/workflow/scripts/advance-phase.ts` exports `decide(args, state, snapshot, content)` plus its `CliArgs` and `AdvanceDecision` types (currently private, L98/682). `main` stays: parseArgs → `withLeaseLock` → `withProgression` → print/exit. Tests call `withLeaseLock(null, () => withProgression((s,snap,c) => decide(args,s,snap,c)))` in-process. No behavior change.
- **D2 — Export the subagentstop handler.** `.claude/hooks/posttool/subagentstop-skill.ts`: move `main`'s body (:44-96, resolution/holding :54-67 and completion :80-92) into `export async function handleSubagentStop(raw: Record<string, unknown>): Promise<'held'|'completed'|'noop'>`; `main` reads stdin, calls it, `exitAllow()`, all under `if (import.meta.main)`. All handler deps are already exported (`holdPendingStop` hook-state-tracking.ts:744, `resolveDispatchByAgent` :522, `completeDispatch` skill-completion.ts:158, `waitForForkComplete` effort-evidence.ts:405). No other hook gains exports.
- **D3 — Root pinning is `setRepoRootOverride` + `resetRepoRootCache`, not env.** `repo-paths/index.ts` caches `repoRoot()` per process and `detectRepoRoot` refuses a `CLAUDE_PROJECT_DIR` in a different git checkout than cwd (L73-84, lesson 2026-10-10). In-process cases set the override per test and reset it; env-pinned spawned runs are unaffected. `--isolate` keeps this per-file.
- **D4 — Two real driver runs in capture-failure-mode; per-driver failure writers called in-process.** The shared path is identical for all 7 drivers: `createReplayConsumer` → `launchSkillSession` throws `claude exited 1` → driver catch → `finishEvidenceRun` cleanup (capture-shared.ts:411). Failure modes kept as real runs: caller mode and printed-default-root mode, both on `capture-verify.ts` (smallest driver; default run already constrained to it by L3 `112fef44a`). Per-driver evidence layout (each driver's own `writeRecording`/case-dir shape) is preserved by exporting that writer from each `capture-*.ts` driver and calling it in-process on a synthetic run record — fixture scripts are test fixtures, this is not product surface. The unique things still proven by a real run: real `bun install` consumer, real `claude exited 1` path, sentinel/trust-store/receipts cleanup, dirty-tree refusal.
- **D5 — Non-exported entrypoints keep spawned runs only where they assert something a hook-syntax generic spawn cannot.** `hook-syntax.test.ts` already spawns every entrypoint with a benign payload checking exit 0 only. So leaf files keep a spawned run per entrypoint only for: output/assertion classes that exit-0 alone cannot prove (subagentstop's `verification-gate-pass` print, userprompt queued-notice dedup text, posttool drain wiring, taskstop match, failure-hook evidence text, pretool lease refusal exit 2), plus real-boundary cases (lease-lock races, CLI usage exit 2, `advance-phase` stdout commit line). Everything else converts to in-process handler calls or direct state seeding via `mutateHookStateStrict`/`applyAnswerToState` (residue-triage.ts:186).
- **D6 — session-lease-replay shrinks to the spawn-only semantics.** Its unique coverage is cross-process lease take/release/admission races and the expiry boundary. c6a–c6d collapse to two race runs (release∥admission, release∥advance-phase); c5 expiry/refresh and c1 refusal/idle-boundary assert observable state, convert to in-process `refreshLease`/`leaseNow` reads; the pretool lease-take keeps one spawned case (the take is pretool-skill internals).
- **D7 — Coverage map is a plain table in the report, not new machinery.** For criterion 1, each owned file's rewrite lands with a named mapping (assertion → test) recorded in `implementation/report.md`. The mechanical piece is criterion proofs + the deliberate-break runs, not a scanner.
- **D8 — Fixture deletions are scoped to leaf-owned dirs.** Delete under `.claude/hooks/tests/fixtures/` only what no surviving test or fixture script references: the payload JSONs read only by deleted subagent-stop/session-lease cases, and client-voice-spine subtrees read only by deleted capture drivers (`research/{refresh,reuse}`, `local/sab-recording`, and any `recordings/` subset used only by cut tests). Shared dirs (`subagent-stop-completion` is also read by kept session-lease cases, `video-intake` belongs to video-fixtures leaf, `csp-spine`, `composition-spine/family`) keep files read by non-owned tests. Proof is a one-shot reference scan in the report plus green owned tests.
- **D9 — One deliberate break per retained real run.** Each kept spawned run is shown red on a planted defect during implement, reverted after; each rewritten in-process suite gets one planted product break too. Recorded in the report.

## Interface changes (product side)

1. `advance-phase.ts`: `export` on `decide`, `CliArgs`, `AdvanceDecision`. Nothing else.
2. `subagentstop-skill.ts`: `export async function handleSubagentStop(raw)`; `main` = stdin → handler → `exitAllow()`, under `import.meta.main`.
3. Fixture driver exports (test files, no product surface): each `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-{landing,local,research,website,review,stage-4-pitch}.ts` exports its failure-recording writer (e.g. `writeRecording`) needed for the in-process layout calls. `capture-stage-4-pitch` already exports `cleanupSuccessfulCapture`/`parseArgs` (consumed by pitch-capture-cleanup.test.ts) — same pattern.

Already exported, used by the rewrite: `withProgression` (hook-state-checkpoint.ts:563), `enterBlueprintChecked` (:757), `setCheckpointGate`/`resolveCheckpointGate`, `mutateHookStateStrict`, `applyAnswerToState` (residue-triage.ts:186), `setRepoRootOverride`/`resetRepoRootCache` (repo-paths/index.ts:16,21), `holdPendingStop`, `resolveDispatchByAgent`, `drainPendingStop` (hook-state-tracking.ts:772), `completeDispatch`, `waitForForkComplete`, `forkPromptEntry` (tests/harness/paged-prompt.ts:25).

NOT exported (do not touch): `advancePhaseFromSnapshot` (posttool stop-agent progression), `applyDeferredProgression`/`main` in effort-evidence-reconcile.ts (needed only by 2 spawned tests that stay spawned), enter-blueprint `main`, record-residue-acceptance `main` — its accept-path tests seed via `applyAnswerToState` and keep one spawned CLI run for arg parsing.

## Retained outcome coverage (criterion 1 inventory → covering test)

### phase-advance outcomes (asserted through `decide` unless noted)
- `refused` messages: not-current (two variants), missing phase_entered_at (two variants), checkpoint-phase refusal, plain-phase "advances on completion", repairs_with missing --gate-handoff, parallelizable missing --manifest, dual-flag needs both, pending_halt block, pending_verification_gate block, manifest coverage names missing unit, gate close without bound repairs.json, gate close with non-empty repairs list, triage refusals (residue/leftover/dispatch-attributed), unfinished dispatch records, unexcused failed record, expired unfinished record, deleted-records refusal, overlapping-window-key refusal, non-cohort-member refusal, cohort-waiting incomplete, invalid-selection, no-active-sequence.
- `advanced` transitions: single-phase close, parallelizable close with manifest, gate close with accepted repairs, cohort last-member close, TTL-old generation superseded close, accept-seeded closes (three accept tests seed via `applyAnswerToState`, one keeps spawned CLI), post-approval advance.
- `cohort-waiting` first-member record. `already-left` no-op. Exit-2 usage (spawned). `[step-commit]` stdout (spawned; `main`-only surface). Lease-race double-close (spawned, real concurrency). Checkpoint-gate-live refusal + single advance on approval (spawned). Enter-blueprint tuple/bindings/entry-phase cases → in-process `enterBlueprintChecked` + `decide`. Offer-walk family → `decide`. Effort fork deferral cases → seed forked dispatch + exported handler path, reconcile cases stay spawned (needs reconcile `main`).
- subagentstop-adjacent progression in this file (`advancePhaseFromSnapshot` via spawned stop hook): keep one spawned posttool/stop pair proving forked receipt → stop → advance wiring.

### subagent-stop outcomes
- held-stop paths: unknown agent hold + TTL prune, early stop drained by receipt (one spawned posttool-drain wiring test; variants 2c/delivery-e/effort-h covered by it + in-process handler cases), duplicated stop no-op, stop with no log → non-success + pending cleared, residue+HALT veto, pre-launch failure closes window (spawned posttool-failure), sync-return terminal path.
- delivery-a..h: spawn-kept only where the subject is a non-exported hook (posttool-failure f/g/h one spawned case; drain e folded into the drain test; checkpoint delivery arms gate — in-process via handler + `resolveCheckpointGate`).
- effort-a..o evidence statuses (verified/mismatch/unverified, deferred vs immediate progression): in-process handler calls against seeded dispatches; keep `effort-g` spawned (only place asserting `verification-gate-pass` stdout), keep one reconcile-driven spawned pair (needs reconcile `main`).
- taskstop: one spawned match-complete + one spawned unknown-no-op; spaced/fuzzy case converts to the same matcher via seeded dispatch where the matcher is importable, else stays spawned (pick at implement time; both are cheap).
- userprompt 3a/3b notice dedup: spawned (stdout is the assertion).
- ack-same/changed/none: posttool-read ack flow — keep `ack-changed` spawned (pending registration is posttool-read behavior), same/none assertions live on the seeded-state path in-process.

### capture-failure-mode outcomes
- caller mode: non-zero exit, `claude exited 1` marker, failure evidence under caller holder, sentinel survives, trust entries under root removed, no consumer node_modules/.claude trees, checkout gains no entries, dirty-tree refusal branch — all kept, on capture-verify.
- default mode: printed `evidence root:` under private TMPDIR kept as holder — kept, on capture-verify.
- per-driver evidence layout (landing/research/website `<case>/` recording copy, local flat recording, review `failures/<pin>-<lane>` + kept `record/`, pitch `failure.json` + `.spec/.temp` reduction) — in-process writer calls, one per driver.

## File split rule

Converted coverage goes into NEW sibling test files (committed red-first at synthesis), while the existing replay files shrink to their kept spawned runs. This keeps each file single-purpose: `*-replays`/`*-completion` keep only real-process cases; the new files hold in-process cases.

New files (created at synthesis, red on missing exports, extended by implementers):
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — in-process `decide` cases
- `.claude/hooks/tests/subagent-stop-handler.test.ts` — in-process `handleSubagentStop` cases
- `.claude/hooks/tests/capture-failure-layouts.test.ts` — in-process per-driver `writeRecording` layout cases

Synthesis red evidence (recorded 2026-10-14, before any product change):
- `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts` → FAIL `decide is not a function` (run b8cd37cb, then rerun after path fix: `TypeError: decide is not a function` at hook-state-checkpoint.ts:583). Intended red: `decide` unexported.
- `bun test ./.claude/hooks/tests/subagent-stop-handler.test.ts` → exit 0, zero tests ran, silent (runs 11f2d76f, 86c3eff8). Importing `subagentstop-skill.ts` executes `main()` unconditionally → `exitAllow()` kills the test process. Intended red: the file cannot even be imported until the `import.meta.main` guard lands — the stronger failure of the two.
- `bun test ./.claude/hooks/tests/capture-failure-layouts.test.ts` → PASS (run 05ce134b). The seed case is green-by-construction on the already-exported pitch path; its red comes at implement when per-driver writers are called — each such case is shown failing before its driver's export lands.

### Wave 1 (3 units, disjoint paths, no shared state)

- **W1-U1 advance-phase seam + phase-advance split.** Owns: `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts`, `.claude/hooks/tests/phase-advance-decisions.test.ts`. Export per D1; the ~30 decide-shaped cases live in the decisions file via `withLeaseLock(withProgression(decide))`; the replays file keeps only spawned runs: usage exit-2, step-commit stdout, the two race cases, the checkpoint-approval spawned pair, one record-residue-acceptance CLI run, one reconcile pair. Every refused/advanced/cohort outcome in the retained inventory maps to a named in-process test.
- **W1-U2 subagentstop handler + subagent-stop split.** Owns: `.claude/hooks/posttool/subagentstop-skill.ts`, `.claude/hooks/tests/subagent-stop-completion.test.ts`, `.claude/hooks/tests/subagent-stop-handler.test.ts`. Export per D2; ~19 seed+handler cases live in the handler file; the completion file keeps spawned runs per D5 (drain wiring, failure-hook text class, taskstop pair, userprompt dedup pair, effort-g print, one reconcile pair). Asserts land on state (`skill_dispatches`, `pending_skill_stops`, evidence jsonl) read via `readHookState`.
- **W1-U3 capture-failure-mode slim + driver writer exports + layouts file.** Owns: `.claude/hooks/tests/capture-failure-mode.test.ts`, `.claude/hooks/tests/capture-failure-layouts.test.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-*.ts` (export lines only, no behavior change). Two spawned runs (verify caller + verify default) stay in the mode file; six in-process layout cases in the layouts file call exported writers into a tmpdir. The exported writers already exist — the change is export lines.

### Wave 2 (3 units; none depends on wave-1 outputs)

- **W2-U4 session-lease-replay slim.** Owns: `.claude/hooks/tests/session-lease-replay.test.ts`. Per D6: two race runs spawned, expiry/refusal converted in-process, one spawned lease-take. Reads `fixtures/subagent-stop-completion/` payloads — coordinate with W3-U7 which payload files stay (union: the files lease + kept stop cases still read).
- **W2-U5 media-intake-spine + composition-spine cost trim.** Owns: `.claude/hooks/tests/media-intake-spine.test.ts`, `.claude/hooks/tests/composition-spine.test.ts`. Keep the one real ffmpeg encode + ffprobe + map assertion case (only place the video pipeline is real); collapse ISA assign/check replays to one assign + one check + recorded-verdict replays; single astro-build render proof stays once (real build is the boundary), duplicate builds drop. Composition: keep the page-map writer + astro build once, drop redundant checker respawns that re-prove recorded bytes.
- **W2-U6 client-voice-spine + proof/replay tail trim.** Owns: `.claude/hooks/tests/client-voice-spine.test.ts`, `check-satellite-live-replay.test.ts`, `gate-receipts-live-replay.test.ts`, `gate-route-binding-replay.test.ts`, `session-lease-replay` is excluded (W2-U4), `writer-proof.test.ts`, `apply-change-proof.test.ts`, `docs-identity-proof.test.ts`, `extract-worker-reads-proof.test.ts`. Hoist per-describe repeated transcript parses to shared parsed constants; drop assertions that re-verify the same recorded bytes a sibling asserts; `check-satellite-live-replay` builds the passing evidence tree once and applies per-fixture mutations (it already rebuilds per case — convert to build-once + clone) keeping each named failure red-checkable; `gate-receipts-live-replay` keeps the two real checker replays, drops redundant git-init rebuilds.

### Wave 3 (1 unit — serial tail)

- **W3-U7 fixture deletion + timings refresh.** Owns: deletions under `.claude/hooks/tests/fixtures/` per D8, `.claude/hooks/selftest-timings.json` refresh. Depends on every rewrite landing (a deleted file must be unread by the final suite). Runs the reference scan, deletes, runs owned files green.

Serial-solo note: wave 3 has one unit but waves 1-2 hold three, so this run is delegated, not serial-solo.

## Criterion → proof map

| # | Criterion | Proof command / evidence | Failure it catches | Size | Rerun trigger |
|---|-----------|------------------------|--------------------|------|----------------|
| 1 | every covered error code/transition still asserted | `bun test` on owned files green + per-file coverage table in `implementation/report.md` (assertion → test), plus W1/W2 deliberate-break runs red on each outcome class | a dropped assertion that nothing else covers | minutes | any owned test file or product seam changed |
| 2 | each settings.json entrypoint keeps one spawned exit+output test | `bun test` on owned files green — every entrypoint either keeps a named spawned case in a leaf file (table in report) or is covered by `hook-syntax` exit-0; where output is asserted only in leaf files, that spawned case stays (D5) | a leaf rewrite that drops the last spawned run of an entrypoint | seconds | entrypoint-touching test changed |
| 3 | each failure mode keeps one real driver run, red on break | two spawned capture-verify runs (caller + default) in `capture-failure-mode.test.ts`; shown red by stubbing `claude` differently (exit 2 / no evidence write) during implement, reverted | driver cleanup/handler regressions | seconds | capture drivers or cleanup shared code changed |
| 4 | unread fixture files deleted | scan: `git grep -l` each deleted path against surviving tests + scripts + `git status` clean; then owned files green | deleting a file a test still reads | seconds | fixture deletion set changed |
| 5 | owned files ≤ 40 s in a timings run | `bun test --timeout=30000 --isolate --parallel=8 --reporter=junit --reporter-outfile=<fresh> ./.claude/hooks/tests`, sum owned-file times from the junit XML, compare ≤ 40000; numbers pasted in report with baseline. Operator contract 2026-10-14 21:31: no idle-host precondition — run at any load and record it; a complete green run under cap passes; over cap → rerun once, judge the better run, still over is red | cost regressions in the leaf files | minutes | any owned file changed |

Checks: `cheap` (per config: `flock install + guard own-modules + framework:verify:cheap`) and `hooks:selftest` (`bun run hooks:selftest`) via `akrogon run-check` — required because the leaf changes hooks tests. Slow-run leaf: `hooks:selftest` is the slow run (~11 min today); restart boundary is the whole `bun run hooks:selftest` command — no partial rerun is evidence; on red, fix in-branch and rerun the same command. The junit timings run (criterion 5) is a separate, smaller slow run: restart boundary is the whole junit command.

## Read-first list (worker context)

- `brief.md`, `design.md` (leaf folder)
- `.claude/workflow/scripts/advance-phase.ts` (:98 CliArgs, :682 decide, :856 main)
- `.claude/hooks/posttool/subagentstop-skill.ts` (:44-96 main body)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (:563 withProgression, :757 enterBlueprintChecked)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (:522 resolveDispatchByAgent, :744 holdPendingStop, :772 drainPendingStop)
- `.claude/hooks/posttool/skill-completion.ts` (:158 completeDispatch)
- `.claude/hooks/infrastructure/effort-evidence.ts` (:405 waitForForkComplete)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (:16 setRepoRootOverride, :21 resetRepoRootCache, :64 detectRepoRoot)
- `.claude/hooks/tests/harness/run-hook.ts`, `harness/paged-prompt.ts`
- `.claude/hooks/tests/capture-failure-mode.test.ts` (full file; the two kept runs are its current first and last cases)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (:411 finishEvidenceRun), `capture-verify.ts` (:42,:168,:205)
- `.claude/hooks/selftest-timings.json` (baseline numbers)
- Learnings applied: `2026-10-10` env/cwd guard → D3; `2026-09-13` `bun test` needs `./` prefix → all commands use `./` paths.

## Notes for review (design vs brief conflicts and open limitations)

- The brief's "104 s" is measured differently from the committed timings sum (~207 s); criterion 5 is judged on the fresh junit run, not the committed file's absolute numbers.
- `record-residue-acceptance.ts` `main` is not exported (design caps product change at the two named seams): its arg-parsing is proven by one spawned accept run; accept-path state coverage is seeded via `applyAnswerToState`. If check finds this insufficient, the fix needs a locked-decision change.
- The `effort-evidence-reconcile` loop stays private → the two reconcile-dependent tests stay spawned (they are also the proof that reconcile's `main` wiring works).
- `fixtures/video-intake/` is shared with the excluded video-fixtures leaf: this leaf deletes no files under it.
- Coverage worth restating plainly: cutting five real driver runs drops their end-to-end layout proofs; the in-process writer calls preserve layout assertions but not the consumer-install path per driver. The shared path is one `createReplayConsumer`+`finishEvidenceRun`, proven on verify.

## Docs affected

- `.claude/hooks/AREA.md` — one line if the handler export changes the named key files list; likely unchanged (subagentstop already listed). Worker updates only if the export changes an existing claim.
- `.claude/workflow/AREA.md` — same rule for the `decide` export.
- `.claude/guides/testing.md` — no change (existing rules already cover this leaf).
- `.claude/hooks/tests/` file headers — each rewritten file's header comment is updated to say what it now proves (they are docstrings of record).
- `learnings/LESSONS.md` — append one line only if a reusable mechanism lesson emerges (e.g. the in-process handler pattern), with a history file per the lesson rule.

## Implementation notes

- 2026-10-14 (cost overrun repair): criterion 5 measured 47.7s on the committed head at load ~7. The tail is waits, not spawns: `waitForForkComplete` hard-polls 5s inside two in-process tests and one spawned stop test, and capture-failure-mode runs its two kept consumer builds sequentially (~7s each). Fixes: `waitForForkComplete` takes an optional `maxWaitMs` (default 5000 unchanged) threaded through `handleSubagentStop(raw, forkWaitMs?)` — an extension of the already-planned handler seam; spawned callers keep the real wait. The two capture-failure-mode tests merge into one test running both variants concurrently (both real runs stay; the mode boundary is unchanged). Only wait-bound in-process tests pass a bound.
