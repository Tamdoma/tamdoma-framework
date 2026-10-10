# Plan: unit-outcome-evaluator

Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-outcomes/unit-outcome-evaluator`
Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator`
Synthesis: slot A, `debate: "no"` — derived directly from `brief.md` + `design.md` (binding decisions verbatim) against the live checkout at `90b1701f`. Dependency `log-facts-reader` is merged; its reader, contract text and recording pattern exist in this worktree.

## D1. One evaluator module, one store, one rule

New module `.claude/skills/_shared/scripts/unit-outcomes.ts` (precedent: `paths.ts` imports `_shared/libraries`; `context-build.ts` imports `hooks/infrastructure/log-facts`, so cross-tree import both directions is established). It owns:

- The disposition vocabulary `{pending | failed | complete | unresolved}` per `unit_id`, matching the design's return shape `{unit_id, kind, disposition, request_id, artifact_revision, evidence}`.
- The persisted store: one `<manifest-dir>/unit-outcomes.json` beside each lane's manifest (`_content-manifest.yaml` for write-satellite-content, `review-manifest.yaml` for rendered review, `manifest.yaml` for extraction). Records keep per-unit `disposition`, `request_id`, `attempt_id` (handoff `id` from `batchHandoffJson`: `<prefix>-r<round>-b<batch>`), `artifact_revision` (sha256 of the final artifact bytes), `input_revision` (sha256 fingerprint of the unit's review/requirement inputs), `evidence` (log path, result, outputs, findings) and an `attempts[]` history.
- `request_id` = sha256 fingerprint of the manifest's `{blueprint, output_dir, units[]}` prep result. Deterministic: re-running prep with identical units yields the same `request_id` (the resume path), and a change to request/requirements/inputs produces a new id — which is exactly what voids prior outcomes and creates distinguishable request/attempt evidence (criterion 4).
- `evaluateAttempt(handoffPath, logPath)` called once from `posttool/skill-completion.ts` after the existing `readLogFacts` call: resolves `inputs.manifest_path` from the handoff (already emitted: `batch-size-fit.ts:68-72`), loads the store, evaluates every `units[]` entry, writes dispositions. A missing log or an `UnresolvedLogFacts` refusal leaves every dispatched unit of that attempt `unresolved` and records the attempt anyway.
- `unfinishedUnits(units, manifestDir)` — the shared retry helper. Returns unit_ids whose current disposition is not `complete` (`pending`, `failed`, `unresolved`, or `complete`-but-voided by a revision mismatch). Replaces the file-presence filters at `batch-size-fit.ts:89-95` (`createBatchItems`'s `review_only || !fileExists(path)` clause) and `prepare-briefs.ts:711-713` (`pending`).
- `unitStatus(unit, manifestDir)` for prep status and batch-lane sync: maps `complete`→`complete`, everything else→`pending`. Sync (`batch-lane.ts:494-535`) keeps its line-binding rewrite but sources status from the store, and additionally records `stale` when a `complete` record's `artifact_revision`/`input_revision` no longer matches disk — it never downgrades a recorded disposition to write `pending`, it writes what the evaluator says.
- `recordOutcome` is idempotent per `(request_id, attempt_id, unit_id)`: re-reading the same log does not create a second attempt.

Consumers: retry builders, prep status (`renderManifest`'s `existsSync` status at `prepare-briefs.ts:839`), batch-lane `sync`, and phase-close-obligations (its leaf removes `advance-phase.ts:183-205` and reads this module — exclusion respected, not implemented here).

## D2. Disposition rule (identical for every batch unit)

Per `units[]` entry from `readLogFacts` (parsed against `contextFromHandoff`, which already enforces exact dispatched `unit_id` set — a refused/missing log marks all units `unresolved`, never partial):

- `done` + every `outputs[]` entry passes the kind's domain evidence → `complete`. `findings[]` (non-empty allowed) are stored in `evidence` for residue-triage; a `done` review with findings is `complete`, not retried.
- `failed` → `failed`.
- `not_run` → `unresolved`.
- `done` with a missing/failed domain-evidence output → `unresolved` (output-file presence alone never makes a unit complete; a `done` claim must still verify).

Domain evidence adapters (kind keyed by `batch.reads` mode / `unit_type`):

- Ordinary generation (create units, any batch lane): `outputs[]` files exist under the handoff's resolved `output_path` and are non-empty. (`assemble-page.ts` already gates page bodies; deeper domain checks stay with each kind's existing validators.)
- `dev-extract-batch` `review_only` (`review_for` set): `path` file exists and is non-empty; if the worker corrected it, `artifact_revision` binds to the post-correction bytes. Evidence carries `family` (`review_for`), `representative` (`unit_id`) and `sampled_scope` (`script_families[review_for]` read from the assignments file beside the manifest); sibling validation stays with `extract-template-family.ts`'s `checkRequiredFields` — the store records that as the sibling rule, no re-validation.
- `write-satellite-batch` update (`review_only` from `unitFor(..., exists)`): `path` page exists; `input_revision` includes the brief's `update.bound_body_sha256` semantics — a changed bound source voids.
- `test-rendered-satellite-batch` site review: `site-review.json` parses through `satellite-review-records`' `parseSiteReview`/`writeSiteReview` schema and every `p2[].compared_with[].capture_manifest_hash` it names still matches the live peer capture bytes. The verdict (`result: pass|fail`) is not domain evidence: per the design's result meanings (Q1-1a, line 41), a performed negative judgment is `done` with `findings[]` for triage, i.e. `complete` — a `fail` review retries only when it stops matching live peer inputs. `input_revision` = the unit's `capture_manifest_hash` plus each live compared-peer `capture_manifest_hash` rehashed from disk, so peer drift alone voids a recorded `complete`.

Voiding (criterion 4): `unitStatus`/`unfinishedUnits` compute `current` = `artifact_revision` matches the file on disk AND `input_revision` matches rehashed inputs AND `request_id` matches the current manifest fingerprint. Any mismatch → treated as not-complete (new obligation), old record kept as evidence. The reporting worker's own same-request correction lands under a later `attempt_id` with a fresh `artifact_revision`, so it voids nothing.

## D3. Prep resume and peer freshness

`prepare-briefs.ts` and `prepare-rendered-review.ts` gain a resume check at their `handoffsRoot`/`reviewDir`: a `request.json` carrying `{request_id, requirements_fingerprint}`.

- `prepare-briefs.ts`: fingerprint = sha256 over `{network_id, phase, affected sites, open update-cycle ids, per-unit input fields}`. Match → skip `briefWrites` recomposition and the choice deletes (prepared inputs kept), reuse manifest/assignments, emit unfinished units only under the next round (`nextRound` unchanged — new handoff ids `content-<net>-r<N>-b*`, round-1 ids never reused). Mismatch → full prep, new `request_id`, captures/briefs refreshed.
- `prepare-rendered-review.ts`: fingerprint = sha256 over `{affected site ids, per-site build_record_hash, dist_tree_hash, capture-manifest source inputs}`. Match → `captureSite` is skipped (no recapture — the expensive input), assignments/objective/handoffs re-emitted for unfinished units under an incremented round (replaces the hardcoded `"1"`). Mismatch → recapture, new `request_id`.
- Peer freshness (criterion 6): `satellite-review-records.ts` `reviewFreshness`/`reviewFreshnessSync` (`736-761`, `781-785`) gain a peer term: re-hash every `p2[].compared_with[].capture_manifest_hash` named by the stored `site-review.json` and compare to live bytes. Any peer drift → `stale`. This feeds the evaluator's `input_revision` check (a stale review's outcome stops being `current` → prep status lists it pending → next round re-dispatches it).

## D4. Worker instructions (three kinds, A,B)

Each worker's SKILL.md gets one line naming its per-unit result in log frontmatter per the injected `## Log facts` section (`context-build.ts:325` already injects `renderLogFactsContract()`):

- `dev-extract-batch/SKILL.md` Turn 2 (`:55`): replace `log \`reviewed <unit_id>: PASS | CORRECTED | FAIL <reason>\`` with: record the unit under `units[]` — `result: done` for PASS or CORRECTED (a correction is done-with-findings; list each correction under `findings`), `result: failed` for FAIL with `findings` naming the reason, `not_run` for a unit not attempted. The old body line is deleted.
- `write-satellite-batch/SKILL.md` Log block (`:98`): add the same sentence — every `work.items` unit appears once in `units[]` with `result: done|failed|not_run`, `outputs`, and `findings`.
- `test-rendered-satellite-batch/SKILL.md` Log block: same sentence; the `handoff over the 10-site review cap` refusal lists every unit `failed` in `units[]` (replacing the body `Failed:` enumeration).

No change to `renderLogFactsContract()` (log-facts-reader owns the contract), so `contracts:verify` mirror stays clean.

## D5. Recorded runs and the spine

- Recording driver `run-unit-outcome-proof.ts` in `.claude/workflow/scripts/`, modeled on `run-log-facts-proof.ts`: `createAcceptanceConsumer` at `CONSUMER_ROOT` (`.temp/proof-34b/consumer` on main), `launchSkillSession` with `skipPermissions: false`, seeds each lane's fixture workspace, dispatches one batch per existing-file kind, reads the resulting log through `readLogFacts`, runs `evaluateAttempt`, and writes evidence `{argv, cwd, claude_version, session_id, started_at, finished_at, handoff, log, log_sha256, facts, dispositions, model, effort, date, capture_command, source_revision}` under `fixtures/unit-outcome/<kind>/`.
- **Design/code conflict (design wins, noted for review):** the design's recording recipe names "a Sonnet 5.5 child" for all three kinds. `batch-slot-pool.json` hard-fails `slot-worker-pin-mismatch` on any worker/effort mismatch, and `test-rendered-satellite-batch` is pinned `claude-opus-5-5/medium`. Each recording therefore dispatches through the slot matching that worker's own pin (`meta-batch-slot-6` sonnet/high for dev-extract-batch and write-satellite-batch; `meta-batch-slot-1` opus/medium for test-rendered-satellite-batch) — the 2.1.292 proof's tier check passes because it checks the worker's declared tier, and the leaf's property (worker writes a log the reader accepts) is proved per real kind.
- Replay test `check-unit-outcome-proof.test.ts` in `.claude/workflow/scripts/` replays each committed fixture through `parseLogFacts` + `contextFromHandoff` + `evaluateAttempt` into a temp store, asserting the recorded dispositions. Wired into the selftest suite by listing it in the spine test's file set.
- Spine test `.claude/hooks/tests/unit-outcome-spine.test.ts` (this leaf is the first stage-owning leaf to merge — the file does not exist): stages 1–4 real (hand-written log fixtures in log-facts format labelled hand-written stand in until stage-1 recordings land; stage-2 `readLogFacts` real; stage-3 evaluator real; stage-4 `unfinishedUnits`/`unitStatus` real) with stages 5–8 marked skipped/stand-in pending residue-triage, excluded-worker-stop, phase-close-obligations.
- Recordings never hand-patched; a worker-instruction change triggers re-recording via a checksum binding in the proof fixture.

## D6. Negative cases kept (all in unit tests)

Missing worker report → dispatched units `unresolved`; present output without `done` → `unresolved`; post-record artifact edit by another actor → `complete` voids until re-evaluation; changed request/inputs → new `request_id`, old evidence preserved under `attempts[]`.

## Read-first

- `.claude/hooks/infrastructure/log-facts.ts` — reader, `LogFacts`, `UNIT_RESULT_VALUES`, `contextFromHandoff`, refusal shape.
- `.claude/hooks/posttool/skill-completion.ts` — the read site the evaluator hooks.
- `.claude/skills/_shared/scripts/batch-lane.ts` — `emitHandoffs`, `create`, `sync` (`494-535`), `validateBatchReads`.
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `batchHandoffJson` (`51-80`), `createBatchItems` (`85-101`).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `unitFor` (`283-294`), `resolveSiteIdeas`, `pending` (`711`), `renderManifest` (`827-850`), `nextRound`.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `prepareRenderedReview` (`123-267`), hardcoded `"1"` round, `review_only` at `:158`.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `ReviewResult`, `reviewFreshness`/`reviewFreshnessSync`, `writeSiteReview`.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — peer-hash contract (`:98`, `:129`).
- `.claude/skills/dev-extract-batch/SKILL.md` (`:55`), `.claude/skills/write-satellite-batch/SKILL.md` (`:98`), `.claude/skills/test-rendered-satellite-batch/SKILL.md` — instruction edit sites.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (`:104-106`, `:205`) — `review_for`/`script_families` semantics.
- `.claude/workflow/scripts/run-log-facts-proof.ts`, `check-log-facts-proof.test.ts`, `lib/session-trace.ts`, `lib/context-acceptance-consumer.ts` — recording/replay pattern.
- `learnings/LESSONS.md` — `bun install` in the leaf worktree before merge checks; seeded-workspace sentinels (`validate-spec-path`, `deliverable_dir`, `workspace:`); recording checksum refreshes; live-gate evidence = route completion.

## Interfaces needed

- `evaluateAttempt(handoffPath: string, logPath: string | null): UnitOutcome[]` — new.
- `unfinishedUnits(manifestDir: string, units: Unit[]): Set<string>` — new, consumed by `createBatchItems` and `prepare-briefs`.
- `unitStatus(manifestDir: string, unit: { unit_id: string }): 'complete' | 'pending'` — new, consumed by `renderManifest`, `sync`, `prepare-rendered-review`.
- `reviewFreshness*` — extended signature unchanged (`"stale"` already covers peer drift).
- No schema/frontmatter changes; `unit-outcomes.json` schema owned by the evaluator.

## File/criterion checklist

### Wave 1

- **U1** Evaluator core + retry helper + unit tests.
  - Owns: `.claude/skills/_shared/scripts/unit-outcomes.ts`, `.claude/hooks/tests/unit-outcomes.test.ts`, `.claude/hooks/tests/fixtures/unit-outcome/` (hand-written log fixtures).
  - Covers: D1, D2, D6, criteria 1, 2, 8.
  - Deps: none.
- **U4** Worker instruction edits.
  - Owns: `.claude/skills/dev-extract-batch/SKILL.md`, `.claude/skills/write-satellite-batch/SKILL.md`, `.claude/skills/test-rendered-satellite-batch/SKILL.md`.
  - Covers: D4.
  - Deps: none (text-only edits, no shared files with U1/U2/U3).

### Wave 2 (need U1)

- **U2** Batch-lane consumers: `createBatchItems` retry filter, `sync`, and the `skill-completion.ts` evaluator call.
  - Owns: `.claude/skills/_shared/scripts/batch-size-fit.ts`, `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/hooks/posttool/skill-completion.ts`.
  - Covers: criteria 1 (retry round), 3 (sync never overwrites), 10 hook-in.
  - Deps: U1.
- **U3** Satellite prep: pending/status switch, request-resume in `prepare-briefs.ts`.
  - Owns: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`.
  - Covers: criteria 1, 5 (content lane).
  - Deps: U1.
- **U5** Rendered review prep + peer freshness + resume.
  - Owns: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`, `.claude/skills/_shared/libraries/satellite-review-records.ts`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` (the `--round 1` and `units=` contract text).
  - Covers: criteria 5 (review lane), 6.
  - Deps: U1.
- **U6** Extraction prep + family-review labeling doc.
  - Owns: `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (manifest/retry/status prose).
  - Covers: criterion 7 wording, retry contract for the extraction lane.
  - Deps: U1 (store semantics for the "status from evaluator" text).

### Wave 3 (need U1, U2)

- **U7** Recorded runs.
  - Owns: `.claude/workflow/scripts/run-unit-outcome-proof.ts`, `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`, `.claude/hooks/tests/fixtures/unit-outcome/{extraction-review,satellite-update,rendered-review}/`.
  - Covers: criterion 9.
  - Deps: U1 (evaluator), U4 (the instructions the recording proves).
- **U8** Outcome spine.
  - Owns: `.claude/hooks/tests/unit-outcome-spine.test.ts` (+ any spine fixtures).
  - Covers: criterion 10 (stages 1–4 real, 5–8 stand-ins).
  - Deps: U1, U7.

Note: `rendered-satellite-review.md` needs no edit — the review's `p2.compared_with[].capture_manifest_hash` already exists (`:129`); freshness consumes it.

## Verification

`AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716`. Slow-run leaf: recordings (U7) are the only minutes-scale step; restart boundaries are per-unit per wave — every unit's check is independently re-runnable. `bun install` before any merge check (lesson 2026-10-05).

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 done/failed/not_run → complete/failed/unresolved; retry carries unfinished only | `bun test .claude/hooks/tests/unit-outcomes.test.ts` + `unit-outcome-spine.test.ts` | per-unit disposition mis-map, re-emitted review units (#158), skipped written units (#159) | seconds | evaluator, retry helper, sync |
| 2 `done`+findings complete, findings to triage; unrun review stays unresolved | `bun test .claude/hooks/tests/unit-outcomes.test.ts` | findings-treated-as-failure, silent never-run review | seconds | evaluator |
| 3 sync after a later round leaves an earlier disposition | `bun test .claude/hooks/tests/unit-outcomes.test.ts` (sync fixture) | sync overwriting recorded `complete` | seconds | `sync`, `unitStatus` |
| 4 same-request correction keeps outcome (post-correction revision); later external edit voids; changed inputs → new obligation | `bun test .claude/hooks/tests/unit-outcomes.test.ts` | voiding on the worker's own fix; stale review accepted after edit/input change | seconds | `artifact_revision`/`input_revision`/`request_id` code |
| 5 prep rerun in same walk+phase resumes request, no recapture, no round-1 id reuse | `bun test .claude/hooks/tests/prepare-briefs-resume.test.ts` + rendered-review resume case | recapture on rerun, duplicate round-1 handoff ids | seconds | request fingerprint, resume path |
| 6 peer capture hash change → stale; prep status lists it | `bun test .claude/hooks/tests/unit-outcomes.test.ts` + `satellite-review-records` freshness tests | peer drift ignored (stale review kept) | seconds | `reviewFreshness` peer term |
| 7 family review names representative + sampled scope; siblings keep script validation | `bun test .claude/hooks/tests/unit-outcomes.test.ts` + `compute-content-batch-assignments` contract tests | unlabelled sample; sibling re-review | seconds | evidence writer, extraction prep doc |
| 8 two-attempt ordinary generation; present-without-`done` stays unresolved; refused/missing log → all dispatched units unresolved | `bun test .claude/hooks/tests/unit-outcomes.test.ts` | attempt-mixing regression, output-presence rule, silent omission | seconds | evaluator combine logic |
| 9 one recorded real run per existing-file kind, reader-accepted, replayed in selftest | `bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` (replay); live: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts` | recording drift, instruction/reader contract skew | replay: seconds; record: minutes | worker SKILL.md edits, reader contract changes |
| 10 spine adds evaluator + retry/prep-status stages, deletes stand-ins, imports real `readLogFacts` | `bun run hooks:selftest` | stand-in stages left wired | seconds (replays) | any stage-owned change |

Blocking checks after implementation: `bun run hooks:selftest` (criterion 10 + all unit tests), `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:typecheck`. No credential/env values are named by the design (`akrogon status` shows no `Missing:` lines) — no human-only blockers.

## Open limitation (preserved)

- Rendered-review recordings prove the batch+log+disposition chain, not review judgment quality (the 2.1.292 launcher proof covered a positional probe only).
- Sibling extraction validation stays the extraction script's mechanical result; a family review certifies only its representative.
- `review_for`/`script_families` evidence joins manifest and assignments — a lane running `create` with a hand-built manifest lacking `script_families` records `sampled_scope` as the unit's own `path` only.

## Implementation notes (2026-10-08, slot A)

- `evaluateAttempt` is called by `posttool/skill-completion.ts` for handoffs carrying `inputs.manifest_path` — one dispatch point, run after the existing `readLogFacts` call in `completeDispatch`; a refused or missing log still evaluates (all dispatched units `unresolved`). Refines D1's "called once" without changing it.
- `request_id` is the manifest fingerprint defined in D1, stored as `sha256:` + hex. No new id scheme.
- `artifact_revision` = sorted `{path: sha256}` map over `outputs[]` + `path`; `input_revision` = sha256 over `{spec_path bytes, context_paths bytes, plus compared_with peer capture hashes for rendered site units}`. Voiding never deletes records.
- Model-pin deviation already recorded under D5 stands: each recording uses the worker's own slot-group pin.
- Workers must `bun install` inside their detached worktree before running changed tests (lesson 2026-10-05).

## check.fix reconciliation (2026-10-08, slot A)

- F4: D2's rendered-review bullet required `result === "pass"`, contradicting design Q1-1a / "Result meanings" (a performed review is `done` regardless of verdict; findings go to triage). B repaired `unit-outcomes.ts` (commits `7553ed1b2`, `9d024fb31`): schema-valid judgment + live compared-peer hashes is the evidence, verdict is not. D2 corrected above; disposition rule and criteria 2/6 unchanged in intent — a negative `done` records `complete` with `findings`, and peer drift voids it.

## check.fix merge repairs (2026-10-08, slot A)

- F6 (deploy EPIPE): `framework:verify` reported `deploy-core.test.ts:6255` failing with `asset fetch failed ... EPIPE: broken pipe` instead of `UNCHANGED_OUTPUT_FAILED`. Leaf diff touches no deploy file and deploy code never imports the evaluator, batch lane, or completion hook, so no plausible leaf cause. Single-test rerun on the leaf passes (1 pass, 61s), proving transient infrastructure flake. No plan or code change; full verify rerun after F7/F8 supplies green evidence.
- F7 (phase-close): `write-satellite-content/test/phase-close.test.ts` asserted file presence completes units, contradicting binding design "Output-file presence alone never makes a unit complete" (brief What, D1/D2). Repair updates that one test to seed real `evaluateAttempt` outcomes (copying the `batch-lane-fixtures.test.ts` `seedComplete` pattern), keeping close assertions. No criterion weakened.
- F8 (gitignore): D5 fixtures added `!.claude/hooks/tests/fixtures/unit-outcome/**/.spec` and `.temp` after `# <<< tamdoma-framework <<<`, breaking `admin-factory-update` `root-meta.fixtures.ts` which pins the end marker last. Repair moves those two lines inside the block with no content change, so evidence stays tracked and the marker shape holds.
