# Plan: residue-triage

Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-outcomes/residue-triage`
Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/residue-triage`
Synthesis: slot A, `debate: "no"` — derived directly from `brief.md` + `design.md` against the live checkout at `AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911`.
Dependency `unit-outcome-evaluator` is merged: its store (`unit-outcomes.ts`), per-unit dispositions, `findings[]` evidence and the spine file (`unit-outcome-spine.test.ts` with stages 5–6 as `test.todo` stand-ins) exist in this worktree. Triage names obligations and units from them. No execution ordering remains.

Design-vs-live notes (design wins; for review, no scope conflict):
- Design cites `skill-completion.ts:510-517,728-741`; live line numbers drifted. Actual sites: `failGate` ~684–693 with `.slice(0, 2000)` truncation at :690, emit previews `.slice(0, 500)` at ~924/~995, per-gate `return failGate` (stop-at-first) at ~736–999, runner-error fallback at ~1020–1035, resolve-on-pass checks at ~935–937 and ~1008–1010.
- Design cites `advance-phase.ts:347-388`; live `pendingRefusals` is at :346–369. Same function.
- Design cites `effort-evidence-reconcile.ts:145-155`; live `writeFailure` is at ~134–143. Same function.
- All non-test call sites of `set/get/resolveVerificationGate` live in files this leaf owns (`skill-completion.ts`, `verification-gate-failure.ts`, `advance-phase.ts` reads the state field directly), so D3 changes the functions outright; test call sites update in the same units.

## D1. One triage module owns record, recommendation, answer, freshness and disposition

New `.claude/hooks/infrastructure/residue-triage.ts`, imported by hooks rules, posttool, the reconcile script and workflow scripts (precedent: `advance-phase.ts` already imports `hooks/infrastructure`). It owns the `TriageProblem` record `{problem_id, kind, location, effect, recommendation, evidence, uncertainty, evidence_revision, scope, acceptable, answer?, answered_by?, date?}`, where `scope` names the obligations, artifact revision and accepting operator. State additions in `hook-state-core.ts` are additive keys only (`pending_verification_gates` map, `triage_problems`, `residue_acceptances`, `hard_breaks`); no existing reader changes verdict except through the disposition function.

## D2. Problem identity and the recommendation rule live in code, not prose

`problem_id` is a stable hash of `{kind, location, obligation-or-unit, evidence_revision}`. `recommend()` returns `harmless` only with cited evidence plus a named uncertainty; unproven harmlessness returns `fix`. The orchestrator renders plain words from the record; model output never sets the recommendation. The triage report is one JSON record per problem carrying the criterion 1 fields (location, downstream effect, recommendation, evidence, uncertainty).

## D3. Per-finding gate identity replaces the singleton on write

`pending_verification_gate` becomes `pending_verification_gates: Record<findingKey, FindingGate>` with `findingKey = gateId + finding identity` (checker finding id, else evidence hash). `setPendingVerificationGate` writes one map entry, `listPendingVerificationGates()` lists all, `resolveVerificationGate(findingKey)` clears one. No compat shim: every call site is owned by U1/U3/U4. An accepted finding never reads as passed; a second finding from the same gate still blocks.

## D4. The runner keeps every failure, truncates nothing, and reports unrun as unknown

`runVerificationGates` collects per-gate results, records every failure with full output (all `.slice` calls on gate output removed), continues through all gates, and returns the blocked boolean. Gates skipped by route/phase binding are recorded as `kind: unknown` problems, never as passed. Script, evidence, binding-failure and runner-error paths funnel through one record call.

## D5. Hard breaks come from structured facts written at four originating boundaries

`recordHardBreak(boundary, {category, detail, phase, dispatch})` is called: inside `recordDispatchFailure` (execution) and inside `setEffortFailure` (effort) in `hook-state-tracking.ts`, covering all their call sites with no per-site edit; at the non-pass `checkContextDelivery` verdict site in `skill-completion.ts` (context delivery); on refuse in the `handoff-schema` enforcement rule (contract/input validity). Triage marks these `acceptable: false`; the acceptance CLI refuses them by id with a named error. No classification from gate names or stderr wording; a test pins that a checker named like a hard break stays triage-eligible.

## D6. One scope-aware disposition function is read by close, admission and reconciliation

`residueDisposition(state, problemId)` returns `{status: 'accepted' | 'fix' | 'open' | 'void' | 'hard-break', current: boolean}`. Freshness rechecks walk currency (`phase_entered_at`, re-entry), attempt/requirements currency, and artifact bytes against `evidence_revision` under the state boundary; a changed artifact or re-entry voids the acceptance. No private copies in any reader.

## D7. Close enforces, admission defers, reconcile refuses; none execute gates

- `verification-gate-failure` rule: a finding with accepted-current disposition does not block; other findings from the same gate still block.
- `pending-halt` rule: consults disposition; a halt without a current acceptance still blocks.
- `advance-phase.ts` `pendingRefusals`: accepted-current problems do not refuse. Required-gate coverage: a required gate with no run record against the accepted revision refuses close naming the gate; the normal rerun path executes it. Close never executes gate scripts.
- `effort-evidence-reconcile.ts`: applies a deferred progression only when the dispatch's problems are accepted-current (recording the acceptance ref, never `verified`); open and hard-break problems refuse.
- Acceptance writes only `residue_acceptances`; nothing writes a retirement record (retirement belongs to excluded-worker-stop).

## D8. The acceptance CLI is the one checked operation for record-plus-transition

New `.claude/workflow/scripts/record-residue-acceptance.ts --report <triage-report> --answers <operator-answers> [--operator <id>]` parses per-problem answers (`good enough` → accept, `fix` → repair/rerun path), leaves ambiguous batched lines open, records operator words verbatim beside the recommendation, problem identity, evidence revision, operator and date, refuses hard-break ids, and attempts the allowed transition in the same checked state-boundary operation.

## D9. Instructions, recording, replay and spine

Triage instructions live in a new orchestrator runbook `.claude/workflow/orchestrator/residue-triage.md` (plain-words report, per-problem answer, batched-reply mapping, hard breaks never offered), with a trigger-map row in `orchestrator.md` and a pointer in `verification.md`. Driver `run-residue-triage-proof.ts` follows `run-unit-outcome-proof.ts`: trusted consumer `.temp/proof-34b/consumer`, `launchSkillSession` with `skipPermissions: false`, Sonnet 5.5 child, criterion-1 fixture (two worker leftovers, one checker complaint). Evidence keeps model, date, source revision and capture command. Replay asserts every problem listed with location/effect/recommendation/evidence/uncertainty and `fix` for the unproven one; a hand-written operator answer drives the real CLI from D8. The spine test gains stage 5 (replay) and stage 6 (real acceptance + disposition); the two `test.todo` stand-ins are deleted. Recordings are never hand-patched; an instruction edit re-records.

## Read-first

- `.claude/hooks/infrastructure/residue-triage.ts` — does not exist yet; this leaf creates it.
- `.claude/hooks/infrastructure/hook-state-core.ts` (`PendingVerificationGateState`, `HookStateData`) and `hook-state-tracking.ts` (`set/get/resolveVerificationGate`, `recordDispatchFailure`, `setEffortFailure`).
- `.claude/hooks/posttool/skill-completion.ts` (`failGate`, `runVerificationGates`, delivery-verdict site, dispatch-failure site).
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, `pending-halt.ts`, `handoff-schema.ts`.
- `.claude/workflow/scripts/advance-phase.ts` (`pendingRefusals`, `decide`).
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` (`writeFailure`, `main`).
- `.claude/hooks/infrastructure/log-facts.ts` (`LogFacts`, residue obligations, `findings[]`) and `.claude/skills/_shared/scripts/unit-outcomes.ts` (`UnitOutcome`, `findings`, dispositions).
- `.claude/hooks/tests/unit-outcome-spine.test.ts` (stages 5–6 stand-ins), `verification-gates.test.ts` (gate fixtures to extend).
- `.claude/workflow/scripts/run-unit-outcome-proof.ts`, `check-unit-outcome-proof.test.ts`, `lib/session-trace.ts`, `lib/context-acceptance-consumer.ts` — recording/replay pattern.
- `.claude/workflow/orchestrator.md`, `orchestrator/verification.md`, `orchestrator/interaction-checkpoints.md` — instruction edit sites.
- `learnings/LESSONS.md` — `bun test` needs `./` prefix; `bun install` before merge checks; surgical checksums via `generateChecksum` after the final hook-tree edit; issue artifacts go to the authoritative checkout, never the worktree `issues/` tree.

## Interfaces needed

- `buildTriageProblems(input: {leftovers, gateFindings, unrunChecks, hardBreaks}): TriageProblem[]` — new (D2).
- `recommend(problem): 'fix' | 'harmless'` — new (D2).
- `recordAnswer(problemId, answer, operator): Acceptance | {refused, reason}` — new (D8 core; CLI wraps it).
- `residueDisposition(state, problemId): {status, current}` — new (D6), imported by close, admission, reconciliation.
- `recordHardBreak(boundary, fact): void` — new (D5).
- `setPendingVerificationGate(finding)`, `listPendingVerificationGates()`, `resolveVerificationGate(findingKey)` — changed shape (D3).
- CLI: `record-residue-acceptance.ts --report <path> --answers <path> [--operator <id>]` — new (D8).
- No schema or frontmatter changes; triage/acceptance/hard-break state shapes owned by this leaf.

## File/criterion checklist

### Wave 1

- **U1** Triage core + per-finding state + fact writers + unit tests.
  - Owns: `.claude/hooks/infrastructure/residue-triage.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/hooks/infrastructure/hook-state.ts` (facade re-export), `.claude/hooks/tests/residue-triage.test.ts`, `.claude/hooks/tests/fixtures/residue-triage/`.
  - Covers: D1, D2, D3, D5 (record + execution/effort writers), D6, criteria 1, 2 (record shape), 4 (classification), 6, 7 (function).
  - Deps: none. Shared test resource: none (spec-sandbox only).
- **U2** Orchestrator triage instructions.
  - Owns: `.claude/workflow/orchestrator/residue-triage.md`, `.claude/workflow/orchestrator.md` (trigger-map row), `.claude/workflow/orchestrator/verification.md` (pointer).
  - Covers: D9 instructions, criterion 9 (wording the recording proves).
  - Deps: none. Shared test resource: none.

### Wave 2 (needs U1)

- **U3** Gate runner keep-all + delivery fact + runner tests.
  - Owns: `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/tests/residue-gate-runner.test.ts`.
  - Covers: D4, D5 (delivery site), criteria 3 (per-finding records), 5.
  - Deps: U1. Shared test resource: none.
- **U4** Disposition branches in admission, close and reconciliation + branch tests.
  - Owns: `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, `.claude/hooks/infrastructure/enforcement/rules/pending-halt.ts`, `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/scripts/effort-evidence-reconcile.ts`, `.claude/hooks/tests/residue-disposition-branches.test.ts`.
  - Covers: D6 readers, D7, criteria 3 (proceed on accepted, block on second finding), 7, 8.
  - Deps: U1. Shared test resource: none.
- **U5** Acceptance CLI + answer mapping + CLI tests.
  - Owns: `.claude/workflow/scripts/record-residue-acceptance.ts`, `.claude/workflow/scripts/tests/record-residue-acceptance.test.ts` (or `.claude/hooks/tests/` if the workflow-tests dir does not exist; implementer pins one).
  - Covers: D8, criteria 2, 4 (refusal).
  - Deps: U1 (imports `recordAnswer`, `residueDisposition`); reads U2 mapping rules as text. Shared test resource: none.

### Wave 3

- **U6** Contract/input hard-break boundary + criterion-4 negative tests.
  - Owns: `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`, `.claude/hooks/tests/residue-hard-break.test.ts`.
  - Covers: D5 (contract/input site), criterion 4 (all four categories reported-but-never-offered; acceptance attempt refused).
  - Deps: U1. Shared test resource: none.
- **U7** Recording + replay + spine stages 5–6.
  - Owns: `.claude/workflow/scripts/run-residue-triage-proof.ts`, `.claude/workflow/scripts/check-residue-triage-proof.test.ts`, `.claude/hooks/tests/fixtures/residue-triage-proof/`, `.claude/hooks/tests/unit-outcome-spine.test.ts` (stages 5–6 added, stand-ins deleted).
  - Covers: D9 proof, criteria 9, 10.
  - Deps: U1, U2, U5 (real triage code, real instructions, real CLI). Shared test resource: `.temp/proof-34b/consumer` live consumer, exclusive to this unit.

Checksum note: U1, U3, U4, U6 each update only their own `checksums.json` entries via the exported `generateChecksum` after their final hook-tree edit; U7 verifies with the parity/selftest runs below.

Docs affected:
- Agent doc `.claude/workflow/orchestrator/residue-triage.md`: new triage runbook (plain-words report, per-problem answer, batched-reply mapping, hard breaks never offered).
- Agent docs `.claude/workflow/orchestrator.md` and `orchestrator/verification.md`: one trigger-map row and one pointer line to the new runbook.
- Human docs: none — the operator answers in plain chat; no operator-facing doc changes.

## Verification

Slow-run leaf: only U7 records live (minutes). Restart boundaries are per unit per wave — every check below reruns independently; the recording reruns as one fixture; recordings are never hand-patched.

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 triage lists all three with location/effect/recommendation/evidence/uncertainty; unproven → fix | `bun test ./claude/hooks/tests/residue-triage.test.ts` | dropped problem, missing field, harmless-without-evidence | seconds | residue-triage.ts, U2 wording |
| 2 good-enough records one acceptance with operator words/recommendation/identity/revision; fix routes; ambiguous stays open | `bun test ./claude/workflow/scripts/tests/record-residue-acceptance.test.ts` (pinned path per U5) | lost operator words, wrong routing, matched ambiguity | seconds | CLI, recordAnswer |
| 3 accepted reads as operator-accepted never passed; admission + close proceed; second finding blocks | `bun test ./claude/hooks/tests/residue-disposition-branches.test.ts` + `bun test ./claude/hooks/tests/residue-gate-runner.test.ts` | passed-impersonation, over-broad accept, under-broad accept | seconds | branches, per-finding state |
| 4 hard breaks reported never offered; acceptance attempt refused | `bun test ./claude/hooks/tests/residue-hard-break.test.ts` | offered hard break, accepted hard break, name-inferred classification | seconds | recordHardBreak sites, CLI |
| 5 runner reports every failing check untruncated; unrun → unknown | `bun test ./claude/hooks/tests/residue-gate-runner.test.ts` | stop-at-first, truncated evidence, unrun-as-passed | seconds | skill-completion.ts runner |
| 6 changed artifact or re-entry voids acceptance | `bun test ./claude/hooks/tests/residue-triage.test.ts` | stale acceptance covering new bytes | seconds | disposition freshness |
| 7 close, admission, reconciliation agree on accepted/rejected/open | `bun test ./claude/hooks/tests/residue-disposition-branches.test.ts` | reader-private rule drift | seconds | any of the three readers |
| 8 skipped required checks run against accepted revision before close; never retirement | `bun test ./claude/hooks/tests/residue-disposition-branches.test.ts` | close without coverage, acceptance-as-retirement | seconds | advance-phase branch |
| 9 recorded orchestrator run; replay in selftest; hand-written answer drives real CLI | `bun run hooks:selftest` (replay file) + evidence inspection (model, date, source revision, capture command) | unlisted problem, unproven-not-fix, mocked acceptance | minutes record / seconds replay | instructions, triage code, CLI |
| 10 spine stages 5 (replayed) + 6 (real); stand-ins deleted | `bun run hooks:selftest` (spine file) | missing stage, surviving stand-in | seconds replay | spine test, U7 fixtures |
| Rule edits keep enforcement green | `bun run hooks:parity` | admission/halt/schema verdict drift | seconds | U3, U4, U6 |
| Types green | `bun run hooks:typecheck` | new-module type errors | seconds | any TS edit |

No `merge_checks` (`framework:verify`) and no whole-suite requirement beyond what the brief names (`hooks:selftest` in criteria 9–10).

Credentials: the design names no credential variable; `akrogon status residue-triage` shows no `Missing:` lines. No human-only blockers.

## Implementation notes (2026-10-08, slot A)

Refinements only; no locked decision changed.

1. D3 compat (refines U1): five existing test files call the singleton gate functions (`verification-gates`, `effort-evidence`, `effort-failures`, `gate-route-binding`, `gate-route-binding-live-list`). U1 keeps `setPendingVerificationGate` (new optional `finding_id`, default identity when absent), `getPendingVerificationGate` (earliest entry or null) and `resolveVerificationGate` (no-arg clears all, with key clears one) working on top of the per-finding map, and adds `listPendingVerificationGates()`. New code uses the map functions; old tests stay green untouched. Disk reads tolerate a legacy `pending_verification_gate` field as one map entry; writes use the map only.
2. U5 test path pinned: `.claude/workflow/scripts/check-residue-acceptance.test.ts` (the `check-*.test.ts` convention in that dir). Criterion 2 proof uses that path. The CLI test must not touch the real `.spec` (temp spec root or sandbox).
3. Criterion 9 replay path: `hooks:selftest` executes only `./.claude/hooks/tests`, so the committed recording is replayed inside selftest through spine stage 5 (mirroring unit-outcome-spine stages 1–4); `check-residue-triage-proof.test.ts` beside the driver is the standalone replay runner. Both read the fixture root from `RESIDUE_TRIAGE_FIXTURES` env or default to the committed dir, and fail helpfully when fixtures are absent.
4. U7 live recording runs in the lane by A, not by the worker: `.env` is untracked (absent in worker worktrees), `CONSUMER_ROOT` is absolute to the main checkout, and the driver header restricts live runs to the operator lane. The U7 worker ships driver, check test and spine stages validated via `--dry-run` plus synthetic fixtures under `$TMPDIR` through the env override; A records live, commits the evidence, then replays.
5. `recordHardBreak` is idempotent per `(boundary, phase-or-dispatch, detail-hash)` in a keyed map: parity and repeated runs must not duplicate facts.
7. D4 correction (deadlock, honors the design's own words): a gate skipped by route/phase binding is not applicable and records no problem. Treating it as `unknown` would refuse close on a problem for a check that can never run in that phase. `unknown` covers only checks that should have run but did not: the runner-error catch (U3 `recordRunnerUnknown`) and required gates with no run record at close (U4 coverage check). Brief-3 criterion 2 implemented as binding-skipped-runs-nothing.

8. check.fix B-F1 (2026-10-08, slot A): failed records are excused from the manifest supersede rule and the gate failure_evidence rule when every attributed triage problem is accepted-current (dispatch linkage, log-path fallback). Plain phases with completed work close through advance-phase once pending, unfinished, failed and triage checks pass; phases with no completed records keep the legacy completion refusal. File-presence coverage never consults acceptance (sibling rule intact).
9. check.fix B-F2 (2026-10-08, slot A): acceptable problems bind unit artifact bytes, lane manifest bytes and the recording handoff id plus canonical inputs; disposition voids on mismatch (missing infra files skip, missing artifacts void). Gate runs record unit artifact revisions; coverage requires them current. Identity (ids, keys) independent of bindings.
10. check.fix B-F6 (2026-10-08, slot A): checks skipped by terminal failure (residue, halt, delivery, skill failure, killed run) record stable unknown problems via the shared binding match; any gate execution clears its unknowns. Binding-skipped stays unrecorded; config errors still fail closed through findings.
11. check.fix round 2 B-F2 case 2 (2026-10-08, slot A): unit problems pin evaluator scope (manifest, live request, obligated units) rechecked against the store's live currency; dist-inspecting gates bind published build identity plus dist tree hash, rechecked on disposition and coverage. Missing store/request/infra files skip to the direct floor; dropped units, new requests, edited output and rebuilds void. Dist hashing lazy per gate use; recorders use minimal store reads.

6. CLI exit contract (refines D8): exit 0 with a JSON summary `{recorded[], routed[], open[], refused[]}` to stdout on a successful run; exit 1 only on usage, bad report schema, or state-write failure. Hard-break targets land in `refused[]` and write nothing for those ids; valid answers in the same run are still recorded. The same state-boundary mutation also deletes the accepted findings' gate entries (the allowed transition).

Open limitation: the disposition consumers in later leaves (photo-intake-optimizer, video-intake-optimizer, image-slot-assignment, phase-close-obligations, log-contract deliverable-obligations) integrate after this leaf; same-verdict agreement beyond close/admission/reconciliation is proven when they merge. The recorded session pins the current instruction wording; any triage-instruction edit re-records.
