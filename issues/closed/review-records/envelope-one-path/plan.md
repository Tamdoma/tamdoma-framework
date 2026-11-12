# Plan: envelope-one-path

Slot A, plan.synthesis, 2026-11-12. Sources: brief.md, design.md (locked shape), readiness.yaml proofs, live surfaces listed below.

## Read-first paths

- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkArtifactRoot`, home of the new export.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — owns the private `reviewEnvelopePath` (line ~167) and `parseReviewEnvelope(Value)`.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — writer: `verifyRenderedReview(networkId, gateHandoffPath)`, `gateRunDir` write at ~1127, stamp `repairs: repairs.length` at ~1206.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `gateReceiptDirs`, `gateRunDir`.
- `.claude/workflow/scripts/advance-phase.ts` (~571) — scans `gateReceiptDirs`, binds by `gate_handoff_id`.
- `.claude/skills/_shared/scripts/batch-lane.ts` (~451) — `repair` membership check against `gateReceiptDirs`.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `envelopeForApproval` → `parseReviewEnvelope(networkArtifactRoot(id))`; unchanged.
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` (~178) — literal `08-review/repairs.json` read.
- `.claude/skills/admin-satellite-discard/scripts/discard-update.ts` (~133) — literal `08-review/repairs.json` delete.
- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` — `gateRunDirOf` (~58) consumer-root copy of `gateRunDir`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `reviewGateHandoff` (~2297) sets `report_dir` (the #589 mask), `advancePhaseCase` (~2512), `stageReviewNetwork`/`expectVerifyHalt`.
- `.claude/hooks/tests/satellite-review-spine.test.ts` — `gateHandoff` (~208): hand-built, `inputs: {}`, wrong `skill`.
- `.claude/workflow/orchestrator/parallel.md` (~199) — `run-dir` lives only in the direct-dispatch lane.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (~71) — `network-review-verify`: skill `test-audit-satellite-network`, `repairs_with: test-rendered-satellite-batch`, `bindings: [network_id]` (~10).
- `learnings/LESSONS.md` — 2026-10-10 env/cwd root-binding lesson (relevant to `setRepoRootOverride` use in fixture cases); 2026-09-30 fixture-temp-parent lesson.

## Grounding gaps

- No `grounding.index` exists in this repo; `.claude/README.md` is the index and was used.

## Decisions

- D1 — Canonical export. `reviewEnvelopePath(networkRoot: string): string` lives in `network-paths.ts`, `join(networkRoot, '08-review', 'repairs.json')`. `satellite-review-records.ts` drops its private copy and imports it. Answers review-facts Q1 (pick 1a).
- D2 — Writer input contract. `verifyRenderedReview(gateHandoffPath: string): Promise<RenderedReviewEnvelope>`. `readGateHandoff` additionally requires `inputs.network_id` to be a non-empty string, else `INVALID_GATE_HANDOFF`; `networkId` derives from it, `networkRoot = networkArtifactRoot(networkId)`. CLI `main` takes exactly one arg (`<gate_handoff_path>`); the positional `network_id` and its fallback are gone. (Q1, criterion 5.)
- D3 — Start-of-run removal. After `readGateHandoff` succeeds and before `rerunComparison`, the writer removes `reviewEnvelopePath(networkRoot)` (`rmSync {force:true}`). A HALT at any later point leaves no file; a refusal on an invalid handoff happens before removal and never deletes a good envelope. Post-write failures (acceptance stamp, STATUS render, log write) leave this run's envelope, per the final-shape wording. (Criterion 2.)
- D4 — Writer output. `writeJsonAtomic(reviewEnvelopePath(networkRoot), envelope, ENVELOPE_SCHEMA)`; the `gateRunDir` import is dropped. The write ignores `outputs.report_dir`/`run_dir`/`deliverable_dir`/`log_path` entirely. (Fixes #589's write leg.)
- D5 — Design acceptance `review_record` derives from the export: `path.relative(networkRoot, reviewEnvelopePath(networkRoot))`.
- D6 — Gate log stamp. `repairs: envelope.repairs.length` in the JSON stamp line; `result: DONE` stays. (Q2, criterion 4.)
- D7 — `gateReceiptDirs`: when `handoff.phase === 'network-review-verify'` and `handoff.inputs?.network_id` is a non-empty string, `dirname(reviewEnvelopePath(networkArtifactRoot(inputs.network_id)))` is pushed as the first candidate, before `report_dir`. Without the string id: no candidate, never throws. All other phases and the rest of the candidate chain are untouched. `gateRunDir` unchanged (still serves `verify-network.ts`/content gates).
- D8 — `satellite-trial-ledger.ts`: keep the local `gateRunDirOf` (the shared `gateRunDir` resolves declared outputs through the *detected* repo root, not `consumerRoot`; a root parameter would fork `resolveRepoPathField`'s marker semantics for one consumer — the reason recorded here). Signature gains the handoff record; for `phase === 'network-review-verify'` with non-empty `inputs.network_id` it returns `path.dirname(reviewEnvelopePath(path.join(consumerRoot, 'seo', 'satellite-network', networkId)))`; otherwise the existing chain. Answers the root-parameter open question: local copy kept.
- D9 — `run-dir` repair-loop question resolved: `parallel.md`'s `run-dir` call is the direct-dispatch lane only (`repairs_with` naming a direct owner). `network-review-verify`'s `repairs_with` is `test-rendered-satellite-batch` — a batch skill — so the loop runs `batch-lane repair`, which binds receipts through `gateReceiptDirs`. No orchestrator change; nothing replaces the `run-dir` call because this gate never reaches it.
- D10 — Spine fixture correction: `satellite-review-spine.test.ts` `gateHandoff` skill `'test-rendered-satellite-batch'` → `'test-audit-satellite-network'` (the blueprint row for `network-review-verify`), and its handoff becomes blueprint-shaped.
- D11 — Caller shape. Hand-built `network-review-verify` gate handoffs become blueprint-shaped: `phase`, `skill: 'test-audit-satellite-network'`, `inputs.network_id`, `outputs.log_path`, no `report_dir`/`run_dir`/`deliverable_dir`. `runGatePhase` in the three replay scripts and `record-homepage-chain.ts` gains a per-leg flag for this gate that omits `outputs.report_dir` and drops the positional `networkId` spawn arg; the review legs' `scriptRepairsAbs` literals switch to `reviewEnvelopePath`. `inputs.mode:'verify'`/`verified_inputs` retained in replay handoffs.
- D12 — `rendered-review-verify.md`: command becomes one-arg; `inputs.network_id` entry removed (the script reads the id from the handoff); the `outputs.report_dir` "should" sentence goes; `repairs_envelope` description states the real semantics — absent on HALT before the write, this run's envelope persists on post-write failure and is re-verified on the next run.
- D13 — Unchanged consumers: `advance-phase.ts`, `batch-lane.ts`, `resolve-gate.ts`, `check-satellite-live-replay.ts`, `parallel.md`. They bind the new first candidate by construction.
- D14 — Test literals stay literals: fixtures that *write* `<net>/08-review/repairs.json` (`resolve-gate.test.ts`, `manual-gate-entry.test.ts`, `satellite-review-records.test.ts`, `admin-satellite-discard/test/fixture.ts`, `cast-satellite-status-report/test/run-fixtures.ts`, `client-voice-spine.test.ts`) stage the file the readers prove; they are not readers. Noted for review.
- D15 — Held limitation (kept, not fixed): envelopes previously written under `<deliverable_dir>/_variant-review` are skipped by `gate_handoff_id` binding; affected networks re-verify rather than migrate (signpost 6a).
- D16 — Brief/design conflict: none found. Brief criterion 5's "no CLI fallback" is satisfied by D2's single-arg CLI and inputs-only id.

## Condition checks (decision → condition → case or trace)

- D3 removal: condition "a HALT before the envelope write leaves no file". Case T2 (below) reruns into a halt and asserts absence. Red today: the file persists (no removal exists).
- D4 write path: condition "the envelope lands at the canonical path whatever `outputs` hold". Case T1a sets `outputs.deliverable_dir` to a non-`08-review` dir and asserts canonical present + `_variant-review` absent. Traced: `envelopePath` is a pure join on `networkRoot`, no branch on outputs. Red today: file lands under `_variant-review`.
- D2/D7 id binding: condition "no non-string `network_id` reaches the network root". Cases T5a (writer refuses) and T5b (no candidate, no throw). Red today: writer uses the CLI arg; `gateReceiptDirs` never returns `08-review`.
- D7 other gates: condition "other phases' candidate lists are unchanged". Same T5b case asserts identical lists for `content-verify` and a phase-less handoff. Traced: the new branch is guarded by `phase === 'network-review-verify'`.
- D6 stamp: condition "stamp equals the final envelope's `repairs.length` including design repairs". Case T4 reads the written log and envelope. Red today: stamp counts only `repairs` (chrome kind), missing design entries.
- D8 ledger: condition "the archived receipt comes from `<consumer>/seo/satellite-network/<id>/08-review`". Case T3 archives a planted envelope and asserts `links.failed_units`. Red today: `gateRunDirOf` resolves `_variant-review`/log dirs, archives nothing.
- D2 CLI: condition "no CLI fallback". Traced: `main` parses one arg; there is no second id source left to test. T5a covers the boundary refusal.
- D3 ordering: `rm` sits after handoff validation — an invalid handoff is refused without touching a prior envelope (deliberate, not a violation of criterion 2: the criterion scopes to *a rerun* of the gate, and deleting on a refused invocation would be worse).

## File/criterion checklist (waves)

### Wave 1

**U1 — canonical path export.** Paths: `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`, `.claude/skills/_shared/libraries/satellite-review-records.ts`. Depends on: none. Shared test resource: none.

### Wave 2 (needs U1)

**U2 — writer + docs + all callers.** Paths: `verify-rendered-review.ts`, `subroutines/phases/rendered-review-verify.md`, `test-audit-satellite-network/SKILL.md` (input table row), `test/run-fixtures.ts`, `test/verify-rendered-review.test.ts`, `hooks/tests/satellite-review-spine.test.ts`, `workspaces/seo/satellite-network/test/run-fixture-network.ts`, `workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts`, `workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, `record-homepage-chain.ts`. Depends on: U1. Shared test resource: none (fixture temp roots).

**U3 — receipt dirs.** Paths: `.claude/skills/_shared/scripts/gate-repairs.ts`, `.claude/hooks/tests/gate-repairs-adapter.test.ts`. Depends on: U1.

**U4 — readers + skill doc.** Paths: `gather-network-state.ts`, `discard-update.ts`, `admin-satellite-discard/SKILL.md`. Depends on: U1.

### Wave 3

**U5 — trial ledger.** Paths: `.claude/workflow/scripts/lib/satellite-trial-ledger.ts`, `.claude/hooks/tests/satellite-trial-ledger.test.ts`. Depends on: U1 (uses the export; isolated from W2 by path ownership).

Not serial-solo: waves 2 and 3 hold ≤4 units with disjoint paths.

### Doc checklist

- `rendered-review-verify.md` — command, inputs, envelope output text (U2).
- `test-audit-satellite-network/SKILL.md` — subroutine inputs row (U2).
- `admin-satellite-discard/SKILL.md` — step 4 (U4).
- `satellite-network-v2.md`, `parallel.md`, `runbook.md` — unchanged (D9, D13).
- Human docs: none affected.

## Done-criteria → proof

| Criterion | Observation | Test | Command (via `akrogon run-check`) | Size / rerun trigger |
|---|---|---|---|---|
| 1 | Canonical `repairs.json` written on a blueprint-shaped handoff; `advance-phase` closes it by `gate_handoff_id`; approval accepts the canonical envelope | T1a new `run-fixtures` case; T1b blueprint `advancePhaseCase`; approval covered by `resolve-gate.test.ts` 'renderer approval binds to reviewed bytes…' + `manual-gate-entry.test.ts` advance+approve | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`; `bun test ./.claude/hooks/tests/resolve-gate.test.ts ./.claude/hooks/tests/manual-gate-entry.test.ts` | minutes; writer, gate-repairs, network-paths, advance-phase diffs |
| 2 | No file at `reviewEnvelopePath` after a halted rerun; approval refuses | T2 new `run-fixtures` case; refusal covered by `resolve-gate.test.ts` 'refuses without a review envelope' | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`; `bun test ./.claude/hooks/tests/resolve-gate.test.ts` | minutes; writer diff |
| 3 | STATUS, discard, acceptance `review_record` reach the written envelope; trial ledger resolves `08-review` inside `consumerRoot` | T3 new `satellite-trial-ledger.test.ts` case; existing `test:cast-satellite-status-report`, `test:satellite-update-discard`, spine stage-4 acceptance assertions | `bun test ./.claude/hooks/tests/satellite-trial-ledger.test.ts`; `bun run test:cast-satellite-status-report`; `bun run test:satellite-update-discard`; `bun test ./.claude/hooks/tests/satellite-review-spine.test.ts` | seconds–minutes; ledger/reader diffs |
| 4 | Log stamp `repairs` equals `envelope.repairs.length` with and without design repairs | T4 new `run-fixtures` design-blocked case + existing two-repair chrome stamp case | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | minutes; stamp diff |
| 5 | Writer refuses missing/non-string `inputs.network_id` `INVALID_GATE_HANDOFF`; `gateReceiptDirs` adds nothing, never throws; other gates unchanged | T5a new tests in `verify-rendered-review.test.ts`; T5b new `gateReceiptDirs` cases in `gate-repairs-adapter.test.ts` | `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`; `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` | seconds; writer/gate-repairs diffs |

Caller-shape regression surface (not done-criteria, kept green): `bun run test:satellite-network`, `bun run test:satellite-fixture-network`, `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts`, `bun run hooks:typecheck`. The configured `cheap` check covers typecheck and `test:satellite-fixture-network`.

## New tests (write at plan stage, commit before product code)

- T1a `run-fixtures.ts` case `'blueprint-shaped handoff writes the canonical repairs envelope'`: `stageReviewNetwork` two passing sites; gate handoff `{id, skill:'test-audit-satellite-network', phase:'network-review-verify', inputs:{network_id, network_root}, outputs:{log_path, deliverable_dir:'<net>/deliverables'}}`; `verifyRenderedReview(networkId, gatePath)`; assert `<net>/08-review/repairs.json` exists and `<net>/deliverables/_variant-review/repairs.json` absent. Observed red: `canonical repairs.json not written` — file written under `_variant-review`.
- T1b `run-fixtures.ts` `advancePhaseCase` variant `'advance-phase closes network-review-verify from the canonical envelope dir'`: blueprint-shaped gate handoff (no `report_dir`, `inputs.network_id:'fixture-review-advance'`, `log_path`), envelope planted at `<sandbox>/seo/satellite-network/fixture-review-advance/08-review/repairs.json` bound to the gate id, expect advance. Observed red: `advance-phase: refused: no repairs.json bound to gate handoff gate-bp-1 for phase network-review-verify` — `08-review` is not a receipt dir.
- T2 `run-fixtures.ts` case `'halted rerun leaves no repairs envelope'`: accepted first run, mutate to stale, rerun halts `SITE_REVIEW_STALE`, assert canonical file absent. Observed red: `stale envelope survives a halted rerun`.
- T3 `satellite-trial-ledger.test.ts` case `'network-review-verify gate receipts resolve inside the consumer root'`: consumer handoff `phase:'network-review-verify'`, `inputs.network_id`, `outputs.log_path`; envelope planted at `consumer/seo/satellite-network/<id>/08-review/repairs.json` with one repair; assert archived copy and `links.failed_units`. Observed red: `failed_units` `[]` vs `['site-1/chrome']` — nothing archived from the canonical path.
- T4 `run-fixtures.ts` case `'gate log stamp counts design repairs'`: two designed sites, `repairs_used:1`, `same_design` pair → one `design-blocked` entry; parse `outputs.log_path` stamp; assert `stamp.repairs === envelope.repairs.length`. Observed red: `stamp.repairs 0 !== envelope.repairs.length 2` (two design-blocked rows; the stamp counts only dispatched chrome repairs).
- T5a `verify-rendered-review.test.ts`: `verifyRenderedReview` on a handoff missing `inputs.network_id` and on `network_id: 7` throws `INVALID_GATE_HANDOFF`. Observed red: `ENOENT … satellite-network-config.json` — the CLI arg supplies the id and the writer reaches config before any handoff check.
- T5b `gate-repairs-adapter.test.ts`: `gateReceiptDirs` on `phase:'network-review-verify'` + `inputs.network_id` returns `<pinned>/seo/satellite-network/<id>/08-review` first (root pinned via `setRepoRootOverride(scratch.root)`); missing/non-string `network_id` → no such candidate, no throw; `content-verify` and phase-less handoffs return byte-identical lists to before. Observed red: bound case's first dir is `_variant-review`, not canonical `08-review`; the unbound and other-gates cases pass unchanged.
