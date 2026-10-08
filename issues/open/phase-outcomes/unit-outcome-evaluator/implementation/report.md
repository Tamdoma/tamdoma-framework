# Implementation report: unit-outcome-evaluator

Base: `90b1701f7b0f3c46e2dcb9b060424bf42c877716` (AKROGON_BASE)
Head: `466dd06ce` on `unit-outcome-evaluator` (11 commits over base)
Delegated mode (`implement: subagents`); waves per plan.md.

## Changed files and reasons

**Evaluator core (U1, commit `859a515e2`)**
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — new module: `evaluateAttempt`, `unfinishedUnits`, `unitStatus`, `readOutcomes` (computed `current`), `requestIdFor`, `outcomesPath`; store at `<manifest-dir>/unit-outcomes.json`; per-`(request_id, attempt_id, unit_id)` idempotency; `attempts[]` history; done-in-any-attempt combine; family-review `sampled_scope` from `script_families`.
- `.claude/hooks/tests/unit-outcomes.test.ts` — 13 tests (criteria 1, 2, 4, 7, 8 store side).

**Worker instructions (U4, commit `ed53db9eb`)**
- `dev-extract-batch/SKILL.md` — Turn 2 `reviewed <unit_id>: PASS|CORRECTED|FAIL` body line replaced by `units[]` frontmatter results (PASS/CORRECTED → `done` with corrections in `findings[]`, FAIL → `failed`, unattempted → `not_run`).
- `write-satellite-batch/SKILL.md`, `test-rendered-satellite-batch/SKILL.md` — same `units[]` sentence; over-cap refusal now lists every unit `failed` in `units[]`.

**Consumers (U2, commit `3ec3d5dd1`)**
- `batch-size-fit.ts` — `createBatchItems` intersects batch `unit_ids` with `unfinishedUnits(manifestDir, manifest)`; file-presence clause removed (fixes #158/#159 mechanics).
- `batch-lane.ts` — `loadDeclaredBatches` passes manifest dir/object; `sync` sources `status:` from `unitStatus` (line-binding rewrite unchanged).
- `unit-outcomes.ts` — `requestIdFor` excludes `units[].status` from the fingerprint (a sync write must not void the request's own records).
- `skill-completion.ts` — `evaluateAttempt(argsPath, logPath)` for `inputs.manifest_path` handoffs before the killed-run early return; errors join `failure_evidence` without reordering failure classes.
- `unit-outcome-consumers.test.ts` (new), `batch-scripts.test.ts`, `batch-lane-fixtures.test.ts` — consumer coverage; fixtures seed via real `evaluateAttempt`.

**Satellite prep (U3, commit `5f897a55e`)**
- `prepare-briefs.ts` — `pending` and `renderManifest` status from the evaluator store; `content-handoffs/request.json` `{request_id, requirements_fingerprint}` resume: match → briefs/choices untouched, only unfinished units emitted under `nextRound`; mismatch → full prep.
- `test/prepare-briefs.test.ts` — resume test; AC4.4/F1.2 seed outcomes via `evaluateAttempt`.

**Rendered review (U5, commit `2c25b8105`)**
- `satellite-review-records.ts` — `reviewFreshness`/`reviewFreshnessSync` compare each `p2[].compared_with[].capture_manifest_hash` to live peer manifest bytes; drift/missing → `stale`.
- `prepare-rendered-review.ts` — `08-review/request.json` fingerprint resume: match → no browser/capture, manifest frozen, unfinished-only emit at next free round (hardcoded `"1"` removed); `_dispatch-manifest.yaml` per-round narrowing for `validatePartition`.
- `run-fixtures.ts` resume case; `satellite-review-records.test.ts` peer cases; `rendered-review-prep.md` updated.

**A reconciliation (commit `eb76eccd8`)** — dropped U3's `_request-manifest.yaml` (redundant after U2's status-insensitive fingerprint; `create` consumes `_content-manifest.yaml` directly); moved rendered-review `request.json` out of `handoffs/` to `08-review/` (handoffs dir consumers glob `*.json`); F1.1 test re-targeted to outcome-based completion.

**Extraction docs (U6, commit `ea800f761`)** — `compute-content-batch-assignments.md`: status/retry/family-evidence semantics.

**Recordings (U7, commits `ba6062283`, `bd05a6a30`)**
- `run-unit-outcome-proof.ts` — driver: `createAcceptanceConsumer` + `launchSkillSession(skipPermissions:false)` per kind (slot 6 sonnet/high for dev-extract-batch and write-satellite-batch; slot 1 opus/medium for test-rendered-satellite-batch per slot-pin rule — design's "Sonnet 5.5" recipe read as worker's own pin), seeds a one-unit workspace per kind, evaluates with the real evaluator, copies evidence.
- `check-unit-outcome-proof.test.ts` — replay: sha256 snapshot materialization, `parseLogFacts`, `evaluateAttempt`, `checkChildTier`, `log_sha256`.
- `fixtures/unit-outcome/{extraction-review,satellite-update,rendered-review}/` — recorded evidence (3 live runs, all PASS), incl. `.spec`/`.temp` mirror entries.
- `.gitignore` — unignore `.spec`/`.temp` under `fixtures/unit-outcome/**` only (they are committed evidence bytes).
- `context-build.ts` — `return null` on the `section` helper (pre-existing TS2366 surfaced by `run-unit-outcome-proof.ts` statically importing `context-acceptance-consumer`; was latent because `validate-handoff-schema.ts` uses untyped `require`).

**Spine (U8, commits `661ee1394`, `f429ee652`)**
- `unit-outcome-spine.test.ts` — stages 1–4 real for all three recorded kinds + ordinary-batch hand-written stand-in (labelled; log-facts-proof fixture has no manifest so it could not be reused); stages 5–8 as labelled `test.todo` for their owner leaves.
- `fixtures/unit-outcome/ordinary-batch/` — hand-written two-round stand-in.

**Docs** — `AREA.md` (unit-outcomes + sync source), `write-content/SKILL.md` + `sync-manifest.md` (outcome-based status wording).

## Commands run

- `bun test .claude/hooks/tests/unit-outcomes.test.ts` — 13 pass.
- `bun test .claude/hooks/tests/unit-outcome-consumers.test.ts` — 5 pass.
- `bun test .claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — 29 pass.
- `bun test .claude/skills/_shared/libraries/satellite-review-records.test.ts` — 28 pass.
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — 143 PASS, 0 FAIL.
- `bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` — 15 pass.
- `bun test .claude/hooks/tests/unit-outcome-spine.test.ts` — 15 pass, 4 todo.
- `AKROGON_BASE=… bun run hooks:selftest` — 2341 pass, 4 todo, 0 fail (159 files, ~113s).
- `bun run hooks:parity` — 23 pass; `bun run contracts:verify` — ok; `bun run hooks:typecheck` — clean.
- `bun .claude/workflow/scripts/run-unit-outcome-proof.ts` — live record, ~4.5 min wall, all 3 kinds PASS (extraction 45s, satellite-update 60s, rendered-review 90s; consumer rebuild ~90s).

## Slow-run record

One live run (the recording driver): three `claude -p` dispatches at `.temp/proof-34b/consumer` rebuilt from lane HEAD `ba6062283` + fixture evidence commit layered on top via mirror copy; in-branch fixes during it: none (all three kinds passed first try). Reused stages: none.

## Done-criteria map

1→`unit-outcomes.test.ts` + `unit-outcome-consumers.test.ts` + spine stage 4. 2→`unit-outcomes.test.ts` (done+findings = complete, findings in evidence). 3→consumer test (sync leaves recorded complete across later attempt). 4→`unit-outcomes.test.ts` (kept: post-correction revision re-recorded under new attempt; voided: external edit + input change). 5→`prepare-briefs.test.ts` resume case + `run-fixtures.ts` resume case. 6→`satellite-review-records.test.ts` peer-drift cases + `run-fixtures.ts` `PEER_REVIEW_STALE`. 7→`unit-outcomes.test.ts` family evidence + recorded extraction-review evidence.json (`family`, `representative`, `sampled_scope`). 8→`unit-outcomes.test.ts` two-attempt/missing-log/refused-log cases + spine ordinary-batch. 9→committed recordings + `check-unit-outcome-proof.test.ts` replay in selftest. 10→`unit-outcome-spine.test.ts` stages 1–4 real, 5–8 stand-ins.

## Known limitations

- `test.failing`/`test.skip` remnants removed; extraction-review spine stages run real on the committed snapshot after the `.gitignore` fixture exception.
- `_dispatch-manifest.yaml` (U5) narrows the request under which later-round outcomes file; the request manifest stays the full set — documented in code comments.
- `bun test` without `--isolate` has a pre-existing cross-file `repoRoot()` cache coupling (reproduces on base with unrelated files); `hooks:selftest` uses `--isolate` and is green.
- Unit result quality (judgment correctness) is not proven by recordings — the chain proves log→reader→evaluator→disposition, as designed.
- Spine stages 5–8 are `test.todo` stand-ins owned by residue-triage, excluded-worker-stop, phase-close-obligations.

## Unverified criteria

None. `merge_checks` (`bun run framework:verify`) not run — deferred to merge per skill rule.

## check.fix merge repairs (2026-10-08, slot A)

Before: `651535705d6a37b7fa685649fd98ec33fdfe3218` (merge attempt `cf92c575`, rebased onto `4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57`).
After: `85d82b8fbab5514f9441de65603e5056feb0c1d6` (2 commits over before, worktree clean).
Base for this pass: `4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57` (AKROGON_BASE from `akrogon config`).

Delegated mode fell back to inline: two repair sub-briefs (`implementation/brief-9.md` for F7, `brief-10.md` for F8) were written and two workers spawned (`sa-1`, `sa-2`) plus one retry (`sa-3`), but all three completed with zero tool calls claiming no filesystem access (transcripts in `~/.pi/agent/sessions/...unit-outcome-evaluator-u9...` and `...-u10...`). Worker worktrees were removed unused. A repaired directly on the lane per the one-line/small-diff allowance and recorded the harness failure here.

### Changed files and reasons

- `.gitignore` (commit `15af82242`, F8): moved the two `!.claude/hooks/tests/fixtures/unit-outcome/**/.spec` and `.temp` unignores plus their comment from after `# <<< tamdoma-framework <<<` to just before it. Restores the marker-last shape pinned by `admin-factory-update/test/root-meta.fixtures.ts` with no pattern change; evidence stays tracked.
- `.claude/skills/write-satellite-content/test/phase-close.test.ts` (commit `85d82b8fb`, F7): added `seedComplete` helper (copied from `batch-lane-fixtures.test.ts`, sanitizing `/` in unit ids for temp filenames) and seeded both units via real `evaluateAttempt` after `writeUnitFiles`. Replaces the stale file-presence expectation with evaluator-recorded outcomes per binding design "Output-file presence alone never makes a unit complete". Close assertions unchanged. Carries `Test-Change:` trailer.
- F6 (deploy EPIPE) needed no code change: `deploy-core.test.ts:6255` failed once with `asset fetch failed ... EPIPE: broken pipe` for `/offer-b`, but the leaf touches no deploy file and deploy code never imports the evaluator, batch lane, or completion hook. Single-test rerun passes (see below), proving transient infrastructure flake.

### Commands run

- `bun .claude/skills/admin-factory-update/test/root-meta.fixtures.ts` before: threw `root .gitignore last line is not the end marker` (exit 1). After: `meta-gitignore-ok`, `meta-project-init-ok`, `meta-print-block-ok`, `meta-print-blockless-ok` (exit 0).
- `git check-ignore -q` after F8: fixture `.spec/x` exit 1 (not ignored), fixture `.temp/x` exit 1, `.spec/x` exit 0, `.temp/x` exit 0.
- `bun test ./.claude/skills/write-satellite-content/test/phase-close.test.ts` before: 3 pass, 1 fail (`2 pending` at line 401, exit 1). After: 4 pass, 0 fail (exit 0). Deliberate break (seeding removed): 3 pass, 1 fail with `2 pending`; restored to 4/0.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped"` on leaf: 1 pass, 266 filtered, 0 fail in 61.67s (exit 0). Log: `/tmp/akrogon-1000/unit-outcome-fix-f6-leaf/single-rerun.log`.
- `bun .claude/skills/admin-factory-update/test/run-fixtures.ts`: all 46 fixture files passed (exit 0). Log: `/tmp/akrogon-1000/unit-outcome-evaluat-26b2f8bbed43/factory-update-tests/2026-10-08T10-10-53.215Z.log`.
- `bun test ./.claude/skills/write-satellite-content/test/`: 260 pass, 0 fail across 19 files in 26.56s (exit 0).
- `bun test --isolate` evaluator set (`unit-outcomes`, `unit-outcome-consumers`, `unit-outcome-spine`, `check-unit-outcome-proof`): 54 pass, 4 todo, 0 fail (exit 0).
- `bun test --isolate` prep set (`prepare-briefs`, `satellite-review-records`): 57 pass, 0 fail (exit 0).
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: 143 PASS (exit 0).
- `flock ... bun install --frozen-lockfile && : guard && bun run hooks:parity && bun run contracts:verify` (test_changed): parity 23 pass, contracts ok with pre-existing backlink warnings (exit 0).
- `flock ... bun install --frozen-lockfile && bun run hooks:selftest`: 2524 pass, 6 todo, 0 fail across 176 files in 156.61s (exit 0).
- `bun run hooks:typecheck`: clean (exit 0). `git diff --check 4a9e87c..HEAD`: clean.

Full `bun run framework:verify` was not rerun here (2.5h slow run with a known flaky deploy case); the three failing suites from `merge-evidence/verify.log` each pass in isolation above. Merge reruns the full check.

### Known limitations (repairs)

- F6 remains a flaky browser asset-fetch (EPIPE) with no leaf cause; a future full verify may flake again on the same or another browser test.
- Worker subagents were unavailable this pass (zero tool calls); repairs were done inline by A with the same briefs and proof.

### Unverified criteria (repairs)

None. All ten done-criteria keep their prior passing proofs (evaluator, consumer, spine, prep, peer, recording replay suites all green above); F7/F8 touch only test shape and gitignore placement, not dispositions.
