# Planning Brief

Imported seed: `issues/open/spawn-admission-atomicity.md`

## User Intent Snapshot

- Requested change: Make the spawn-admission lifecycle honest end to end — a typed `PROCEED` must always reach the gate the spawn rule is blocking on, and the admission ledger must never record a spawn that the harness subsequently denied.
- Outcome sought: The operator types `PROCEED` as rarely as possible and, when they do, exactly one thing happens: the pending gate confirms, the next spawn attempt is admitted, and if anything outside the framework stops the spawn, a retry works without manual `.hook-state.json` surgery.
- Why this matters now: Both failure modes reproduced live, twice, in one dispatch; each recovery required hand-editing hook state. The operator additionally wants the PROCEED cadence reduced to big blueprint phase changes only — not subphases — which makes every single stranded PROCEED proportionally more damaging.
- Constraints and exclusions: The typed-PROCEED mechanism, the hard-gate tier, and the utility allowlist stay. The harness-side auto-mode classifier is upstream and untouched. The park-shape contract gap is seeded separately (`resume-dispatch-semantics`). The PROCEED-cadence reduction is operator-settled as a separate seeded issue (`reduce-proceed-cadence`) and excluded here.
- Decision trigger: All decision forks are resolved (grill 2026-07-22 plus planning synthesis 2026-07-22). Planning advances on operator approval of this synthesis.

## Scope

- `.claude/hooks/infrastructure/hook-state-gates.ts` — `confirmIntentGate` implicit lookup; `pending_spawn_gate_id` lifecycle; the admission writers (`consumeIntentGateAndAuthorize`, `consumeSpawnOverrideAndAuthorize`, `recordAuthorizedHandoff`) committing authorization irreversibly at PreToolUse.
- `.claude/hooks/infrastructure/hook-state-core.ts` — new `provisional_spawn_admissions` state key alongside the existing finalized `authorized_handoffs` ledger.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — `blockPendingGate` not re-arming the pointer; `classifySpawnAuthorization` treating `currentHandoffAuthorized` as an unconditional hard gate with no stranded-authorization discrimination.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `proceed-no-gate` branch reachable while a blocking gate exists; new ambiguity reason surfacing.
- `.claude/hooks/posttool/posttool-task.ts` — finalization site; currently exits before handoff resolution on empty output.
- `.claude/docs/reference-index.md` and `.claude/workflow/orchestrator/invoke-contract.md` — contract-surface updates so the index does not drift when the admission model changes.

## Non-Goals

- No change to the hard-gate tier model, the typed-PROCEED requirement, or the utility allowlist semantics.
- No fix to the harness auto-mode classifier; the framework becomes resilient to any post-hook denial regardless of source.
- No park/resume shape work beyond the gate-pointer durability interaction (`resume-dispatch-semantics` owns the rest).
- No gating-cadence policy change (`reduce-proceed-cadence` owns it). This issue must not add any new PROCEED prompt to any existing flow.
- No second finalization channel through the declared-output window: the window is keyed by handoff path, not handoff ID, and closing it parses the same handoff file `resolveTaskOutputContext` parses — it is not independent execution evidence.

## Deliverables

- Confirmability repair: a discriminated implicit-gate selector in `confirmIntentGate` plus a `blockPendingGate` pointer re-arm, so every blockable gate is confirmable and ambiguity is reported instead of guessed.
- Atomicity repair: two-phase admission with a separate `provisional_spawn_admissions` map — every PreToolUse admission lane writes provisional; PostToolUse for the same spawn moves the record into the finalized `authorized_handoffs` ledger.
- Preserved anti-replay: `authorized_handoffs` stays finalized-by-definition; a handoff whose spawn demonstrably ran still hard-gates on re-dispatch; legacy records need no migration.
- Contract-surface updates in `reference-index.md` and `invoke-contract.md` describing provisional-then-finalized admission.
- Regression coverage in the hook test suite for all scenarios in the acceptance criteria.

## Inputs Reviewed

- Seed report `issues/open/spawn-admission-atomicity.md` (imported; also the lifecycle `seed_path`).
- Live surfaces re-resolved during import and synthesis: `hook-state-gates.ts`, `hook-state-core.ts`, `spawn-gate.ts`, `userprompt-controls.ts`, `posttool-task.ts`, `gates.ts`, `hook-state.ts` header.
- Both planning consultant positions plus both rebuttal addendums (`planning/claude.md`, `planning/codex.md`).

## Findings

- `confirmIntentGate` (hook-state-gates.ts) resolves implicit PROCEED only through `pending_spawn_gate_id`; a lost pointer makes a live gate unconfirmable. `getDefaultPendingIntentGate` exists but is too broad to call directly: it returns aliased batch gates and silently picks the first of several. Confirmed live.
- `blockPendingGate` (spawn-gate.ts) re-blocks on a gate found by scope key without restoring `pending_spawn_gate_id`, so the deadlock is self-sustaining. Confirmed live.
- All admission lanes — continuation, delta, session-grant, utility, override, and confirmed-gate — converge on direct `authorized_handoffs` writes at PreToolUse; `getAuthorizedHandoff` truthiness is simultaneously the duplicate-rejection predicate and the delta-parent-trust predicate (spawn-gate.ts `resolveRuntimeAuthorization`). A post-hook denial therefore strands a "finalized" record for a spawn that never ran.
- `posttool-task.ts` `main` drains and exits before `resolveTaskOutputContext` when the tool output is empty; PostToolUse firing at all means the tool executed, so empty, HALT, and failure-text outputs are executed spawns that must still finalize.
- `normalizeAuthorizedHandoffs` (hook-state-core.ts) carries legacy records forward unchanged — any in-record status marker would give absence two incompatible meanings (legacy-finalized vs new-provisional).
- Delta timing: `deltaParentId` comes from `handoff.delta.base_handoff_id` (spawn-gate.ts `resolveRuntimeAuthorization`); a delta is authored from its base worker's output, which only exists after the base's PostToolUse fired. Finalized-only parent trust therefore denies no legitimate delta spawn.

## Judge Synthesis

Both consultants independently converged on the confirmability shape and the two-phase behavioral model; the rebuttal round resolved every remaining fork on evidence, with each side conceding once:

1. Confirmability shape (the brief's one open fork) — settled by agreement: both fixes. A discriminated selector (pointer hit / sole alias-less fallback / none / ambiguous) in `confirmIntentGate`, plus a dedicated hook-state mutation called from `blockPendingGate` to re-arm `pending_spawn_gate_id` for the exact alias-less gate being blocked. Plain `PROCEED` never confirms an aliased `B<n>` gate; multi-candidate ambiguity gets its own reason (`ambiguous_pending_gates`) surfaced by `handleAcceptedProceed` instead of `proceed-no-gate`.
2. Provisional-state storage — Codex's separate `provisional_spawn_admissions` map, conceded by Claude: an optional in-record marker would make every present `authorized_handoffs` row look finalized unless every caller adds a check, and legacy rows lack the marker. The separate map preserves the existing `getAuthorizedHandoff` contract with zero migration.
3. Admission breadth — Codex's generalization, endorsed by Claude: all lanes write provisional, with authority consumption and provisional creation in one persisted mutation. Repairing only the confirmed-gate lane would leave the identical false-finalization bug in the others.
4. Finalization site and ordering — Claude's site, Codex's ordering: finalize in `posttool-task.ts` by moving the provisional record into `authorized_handoffs`, placed before the empty-output early return and before progression/log analysis. No declared-output-window second channel (Codex's refutation adopted; recorded under Non-Goals). If PostToolUse finds no matching provisional, emit a specific structured warning; never synthesize a finalized record.
5. Reclaim window — operator override (2026-07-22, post-synthesis): no TTL at all. The synthesis had weighed Codex's 30 s against Claude's 300 s and chosen 300 s; the operator then rejected any timer. A provisional record persists until a same-ID PreToolUse pass supersedes it (riding the original PROCEED) or a matching PostToolUse finalizes it. Accepted tradeoff, wider than the grill-locked version: an unintended same-ID re-dispatch at any later time also rides the old confirmation — no expiry ever forces a fresh PROCEED. Abandoned provisional rows persist in hook state until reclaimed or finalized; both consultants' TTL positions are superseded.
6. Delta-parent trust — Codex's finalized-only rule adopted; Claude's open verification item closed by grounding: a delta references `delta.base_handoff_id` and is authored from the base worker's output, which postdates the base's PostToolUse finalization. Residual exposure (parent finalization write failed) is covered by the finalization diagnostic, not by weakening the trust rule.
7. Reclaim visibility — Claude's addition adopted: a same-ID PreToolUse pass that supersedes a provisional emits a distinct `spawn-reclaimed` notice so the log records that a denial happened; silent refresh would hide the very event this issue exists to make survivable.

## Decision

Two workstreams, no open forks:

- Workstream A (confirmability): discriminated implicit-gate selector in `hook-state-gates.ts` with pointer repair on fallback hit; facade-level re-arm mutation called from `blockPendingGate`; `ambiguous_pending_gates` reason wired through `handleAcceptedProceed`; aliased-gate semantics untouched.
- Workstream B (two-phase admission): `provisional_spawn_admissions` map in `HookStateData` keyed by handoff ID with source/parent/session provenance plus `admittedAt`; all admission lanes write provisional in the same mutation that consumes authority; `classifySpawnAuthorization` takes a three-state authorization input (none / provisional / finalized) — provisional hit reclaims with `spawn-reclaimed`, finalized hit hard-gates as `duplicate-handoff-id`; PostToolUse finalization before the empty-output early return with a no-matching-provisional warning; no TTL — provisional records persist until superseded by a same-ID retry or finalized by PostToolUse (operator override); `reference-index.md` and `invoke-contract.md` updated in the same change.

## Detailed Checklist

- Workstream A — confirmability
  - [ ] Discriminated implicit-gate selector in `hook-state-gates.ts`: valid `pending_spawn_gate_id` target → sole unconsumed alias-less gate → `none` / `ambiguous`.
  - [ ] Fallback hit repairs `pending_spawn_gate_id` as a side effect; explicit-ID and `B<n>` confirmation behavior preserved.
  - [ ] Aliased gates excluded from plain-PROCEED fallback; `ambiguous_pending_gates` reason surfaced by `handleAcceptedProceed`, never downgraded to `proceed-no-gate`.
  - [ ] Facade mutation to re-arm `pending_spawn_gate_id` for an existing alias-less unconsumed gate; called from `blockPendingGate` before emitting the block.
  - [ ] `proceed-no-gate` unreachable while any alias-less spawn block is outstanding.
- Workstream B — two-phase admission
  - [ ] `provisional_spawn_admissions` added to `HookStateData` (handoff-ID-keyed; source, optional parent/session, `admittedAt`); `authorized_handoffs` stays finalized-only with legacy records normalized unchanged.
  - [ ] Continuation, delta, session-grant, utility, override, and confirmed-gate admissions all write provisional records; authority consumption and provisional creation persist in one mutation.
  - [ ] Partial batch gates keep existing consume accounting (`consumeCount` / `consumeLimit`); provisionalizing a handoff never finalizes or deletes a multi-consume gate early.
  - [ ] `classifySpawnAuthorization` three-state input: none / provisional / finalized. Provisional same-ID pass supersedes and refreshes the provisional without consuming new authority and emits `spawn-reclaimed`; finalized hit stays `hard-gate / duplicate-handoff-id`. No time-based expiry anywhere: a provisional persists until superseded or finalized.
  - [ ] PostToolUse finalization in `posttool-task.ts`: resolve the handoff ahead of the empty-output return, move the matching provisional into `authorized_handoffs` before progression/log analysis, finalize regardless of provisional age, and emit a specific structured warning when no matching provisional exists (never synthesize a finalized record).
  - [ ] Delta authorization continues to trust only finalized parents.
  - [ ] `reference-index.md` hook rows and `invoke-contract.md` spawn steps updated to the provisional-then-finalized contract.
- Workstream C — regression coverage
  - [ ] Orphaned-pointer confirmation; dangling-pointer confirmation; block-time pointer re-arm (`test-spawn-gate-rule.ts`).
  - [ ] Implicit PROCEED vs aliased-gates ambiguity: multiple alias-less gates error distinctly; batch aliases unaffected.
  - [ ] Denied-after-admission retry without a second typed PROCEED, including `spawn-reclaimed` notice (`test-spawn-authorization-controls.ts`).
  - [ ] PostToolUse finalization for empty, HALT, and ordinary outputs; one finalized row and no provisional row after observed completion.
  - [ ] Finalized-handoff replay rejection; finalized-parent-only delta authorization.
  - [ ] Reclaim-after-arbitrary-delay test: a stranded provisional written with an old `admittedAt` still reclaims without a new PROCEED (no expiry behavior to cover).
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Acceptance Criteria

- With a gate present in `intent_gates` and `pending_spawn_gate_id` absent, a blocked spawn followed by a typed `PROCEED` confirms that exact gate (hook emits `intent-gate-confirmed` with the blocking `gateId`); `proceed-no-gate` is unreachable while any alias-less spawn block is outstanding; multiple pending alias-less gates yield a distinct ambiguity response.
- A park/resume cycle (or `cleanupPendingIntentGates` run) between gate creation and confirmation no longer produces an unconfirmable gate.
- After a PreToolUse-admitted spawn whose tool call is denied by the harness, re-attempting the same handoff — at any later time — succeeds without manual edits to `.hook-state.json` and without a second typed PROCEED, and the authorization ledger ends with exactly one finalized entry for the handoff once a spawn actually runs.
- A handoff whose spawn completed (PostToolUse observed, including empty/HALT/failure outputs) still blocks re-dispatch as `duplicate-handoff-id`.
- Regression coverage in the hook test suite for every Workstream C item.

## Done Means

A hard-gated spawn confirmed by one typed `PROCEED` is admitted exactly once, survives any post-hook denial with a working retry at any later time, and never requires hand-editing `.hook-state.json`.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; keyword-scanned for gate/spawn/hook-state rows (none exist for the gate ledger); scheduled for update in Workstream B.
- `.claude/hooks/infrastructure/hook-state-gates.ts` - intent-gate ledger: issue/confirm/consume lifecycle, `pending_spawn_gate_id` handling, admission writers.
- `.claude/hooks/infrastructure/hook-state-core.ts` - `HookStateData`, `SpawnAuthorizationRecord`, `normalizeAuthorizedHandoffs` legacy-record behavior.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - spawn admission tiers, delta-parent lookup, block paths, PreToolUse admission commit.
- `.claude/hooks/userprompt/userprompt-controls.ts` - typed-PROCEED handling and the `proceed-no-gate` branch.
- `.claude/hooks/posttool/posttool-task.ts` - PostToolUse Task pass: handoff resolution, empty-output early exit, finalization site.
- `.claude/hooks/infrastructure/gates.ts` - `TIMING_DEFAULTS` timing convention, consulted while the TTL option was weighed; no new key after the operator dropped the timer.
- `.claude/hooks/infrastructure/hook-state.ts` - facade whose header documents the state-file path.
- `issues/.scripts/lifecycle.ts` - issue state creation (`createIssueState`) used at import.

## Doc/Code Tensions

- `hook-state.ts:7` documents the state file as `/.spec/orchestrator/.hook-state.json`, but the live file is workspace-scoped under `.spec/workspaces/<workspace>/orchestrator/`. Re-confirmed at import: the header still carries the root path only.
- `hook-state-gates.ts` exports `getDefaultPendingIntentGate` as a fallback scan, implying implicit confirmation degrades gracefully — but `confirmIntentGate` never calls it, and the scan is too broad (aliased gates, silent first-match) to call safely. Re-confirmed at import and synthesis.
- `spawn-gate.ts` block messaging promises "Type PROCEED to continue", which `confirmIntentGate` cannot honor whenever `pending_spawn_gate_id` is absent. Re-confirmed at import against `blockPendingGate` and `handleAcceptedProceed`.
- `reference-index.md` and `invoke-contract.md` accurately describe the current immediate-ledger admission; they will diverge when the two-phase model lands unless updated in the same implementation (scheduled in Workstream B).
- Seed's `paths.ts` anchor re-resolution deferred: not re-read at import; carried as seed-confirmed.

## Addendum Log

- 2026-07-22: Imported from seed `issues/open/spawn-admission-atomicity.md`; operator requested a planning grill and stated a PROCEED-minimization goal (big blueprint phase changes only, not subphases).
- 2026-07-22: Grill round 1 — operator locked: cadence goal to separate seed `reduce-proceed-cadence`; two-phase provisional admission; retry rides original PROCEED; reclaim via supersede-on-retry plus short TTL.
- 2026-07-22: Planning synthesis — all forks resolved from both consultant positions plus rebuttals: both confirmability fixes with discriminated selector; separate `provisional_spawn_admissions` map; all lanes provisionalized; PostToolUse finalization before empty-output exit; 300 s TTL pruned at PreToolUse only; finalized-only delta trust; `spawn-reclaimed` notice; contract-doc updates in scope.
- 2026-07-22: Operator override post-synthesis — no reclaim TTL of any length; provisional records persist until superseded by a same-ID retry or finalized by PostToolUse. Supersedes the grill-locked "short TTL" reclaim component and both consultants' TTL recommendations.
