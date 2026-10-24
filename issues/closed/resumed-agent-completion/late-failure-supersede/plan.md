# Plan: late-failure-supersede

## Scope

`advance-phase.ts` units-path supersession: a failed record carrying units is
superseded by a clean completion of the same worker (matched by the handoffs'
`skill`, same blueprint and phase) opened after the failed record opened, when
every unit is proven complete at the current revision. Every other caller of
`recordSuperseded` keeps the opened-after-closed rule and `record.skill`
identity. Debate was off (`debate: no`); this plan synthesizes the brief and
locked design directly.

## Read first

- `.claude/workflow/scripts/advance-phase.ts` — `recordSuperseded` (:226),
  `unitsProvenComplete` (:356), `checkManifestRule` (:403), `checkGateRule`
  (:491), `triageRefusals`/`supersededWindows` (:578, :694).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — fixture helpers
  (`blueprintState`, `seedRecord`, `writeManifest`, `writeRepairs`,
  `setHookField`, `runDecide`) and the existing supersede/gate tests.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateAttempt`,
  `unitStatus`, `readOutcomes`, `liveRequestIds`, `revisionsMatch` (what
  "complete at the current revision" computes).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` —
  `SLOT_SKILL_PATTERN`, `claimSlotDispatch`, `preserveAttemptRecord`; where
  `record.skill` (invoked name, possibly `meta-batch-slot-N`) vs
  `handoff.skill` (worker name) comes from.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`,
  `AttemptRecord` field shapes.
- `.claude/workflow/orchestrator/parallel.md` — slot dispatch model and the
  close contract (:116-120).
- `issues/seeds/314-resumed-slot-worker-completion-checks.md` and
  `issues/chart/resumed-agent-completion/forks/late-failure-supersede.md` —
  the #314 evidence this fixes.

## Decisions

- **D1** — Add `recordSupersededByRerun(entry, records, state): boolean`
  beside `recordSuperseded`, called only from `unitsProvenComplete`. A clean
  record counts when `other.handoff.skill === entry.handoff.skill`, same
  `handoff.blueprint` and `handoff.phase`, `other.record.opened_at >
  entry.record.opened_at`, `completed_at !== undefined`,
  `failure_evidence === undefined`. The `state.attempt_records` branch mirrors
  the same scan with identity `handoff.skill` and bound `attempt.opened_at >
  entry.record.opened_at`. Splitting the function (not a mode flag) satisfies
  the design's no-logic-switching-flag instruction.
- **D2** — `recordSuperseded` is untouched: same callers (the no-units branch
  of `checkManifestRule`, `checkGateRule`'s failed-record loop, the
  plain-phase loop, the triage filter `replaced` set), same
  opened-after-closed bound, same `record.skill` / `attempt.skill ??
  handoff.skill` identity.
- **D3** — Inside `unitsProvenComplete`, the hard-break `replacements` filter
  moves its skill comparison to `other.handoff.skill ===
  entry.handoff.skill`: it is the same units-path worker-identity question.
- **D4** — Gate paths keep `record.skill`. A gate record cannot be a slot
  dispatch: gate phases are direct `Skill` invocations by the orchestrator
  (`parallel.md` invokes `meta-batch-slot-N` only for batch lanes), so the
  design's open question resolves to "leave them". Limitation preserved for
  review: a *failed repair dispatch* in a `repairs_with` phase is
  slot-dispatched with units, but `checkGateRule`'s failed-record loop still
  applies the no-units rule to it (a pure gate phase yields no `manifestDir`,
  so it has no units path); unchanged by this leaf, matching the design's
  caller list.
- **D5** — Tests seed slot-dispatched records by overriding `record.skill` to
  `meta-batch-slot-N` while `handoff.skill` stays the worker name, exactly
  what `claimSlotDispatch` + admission produce in the field.
- **D6** — No doc edits: `orchestrator/halt.md` describes the unchanged
  plain/gate rule ("a later same-skill dispatch supersedes"), and
  `parallel.md:120`'s "excused by acceptance or proof" wording still holds
  under the refined proof. Docs checklist: none affected.
- **D7** — Design-vs-code note for review: the design says the
  `attempt_records` branch "already falls back to `handoff.skill`; keep its
  behaviour". The fallback expression `attempt.skill ?? handoff.skill` is
  kept in `recordSuperseded` (D2); in `recordSupersededByRerun` the identity
  is uniformly `handoff.skill`, because `attempt.skill` copies
  `record.skill` (the slot name) and would never match a units-path worker —
  the fallback shape preserved verbatim would make the attempts branch dead
  for the exact rerun class this leaf fixes. The preserved structure (scan,
  ordering checks, null-handoff bail) is unchanged.

## Interfaces

No new exports. `recordSupersededByRerun` is module-internal to
`advance-phase.ts`; `ParsedHandoff.skill` is `string` (non-nullable), so no
missing-skill guard is needed. `AttemptRecord` exposes `handoff_path`,
`opened_at`, `completed_at`, `failure_evidence` already read by
`recordSuperseded`.

## Checklist

Every implementation wave holds exactly one unit, so the run is serial-solo:
A implements the plan itself with no workers.

### Wave 1 — U1: units-path supersede predicate

Owns:

- `.claude/workflow/scripts/advance-phase.ts` — new
  `recordSupersededByRerun` per D1; `unitsProvenComplete` calls it instead of
  `recordSuperseded`; `replacements` filter matches `handoff.skill` per D3.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — three new tests
  (added and committed red in this plan pass, before product code).
- Doc audit (D6): `orchestrator/halt.md`, `orchestrator/parallel.md` —
  confirmed unchanged.

No shared test resource (each test builds its own `TEMP_ROOT` spec root) and
no prerequisite from another unit.

## Acceptance criteria and proofs

Proof commands run the repo runner `bun test` over the existing decision
file; all machinery exists at base.

- **C1** — A failed units-path record that closed after a clean same-worker
  rerun opened, with all units complete at the current revision, no longer
  blocks; the same state is refused on the base commit.
  Test: `phase-advance-decisions.test.ts` —
  "a failed slot-dispatched units record is superseded by a same-worker rerun
  opened before it closed" (failed `meta-batch-slot-6` record opened E+1
  closed E+20; clean `meta-batch-slot-7` rerun of `test-pa-worker` opened E+10
  closed E+11; assert `advanced`).
  Command: `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'a failed slot-dispatched units record'`
  Size: seconds. Rerun trigger: this command, red on any regression of the
  predicate; no model or outside stage.
  Red at base: `Expected: "advanced", Received: "refused"` —
  check c1-late-rerun-red: 1
  `implementation/check-c1-late-rerun-red-1792570782456-2275617.log`

- **C2** — The rerun matches by worker skill even when it ran through a
  different `meta-batch-slot-N`.
  Test: "worker identity is handoff.skill, so a same-slot rerun of another
  worker never supersedes" — same slot (`meta-batch-slot-6`) carrying a
  different `handoff.skill` refuses "not superseded"; then the same worker
  through `meta-batch-slot-8` advances.
  Command: `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'worker identity is handoff.skill'`
  Size: seconds. Rerun trigger: same command; the cross-slot advance half is
  red at base under `record.skill` identity, so the test fails at base.
  Red at base: `Expected: "advanced", Received: "refused"` (the same-worker
  `meta-batch-slot-8` rerun refuses; the same-slot other-worker refusal
  passes) — check c2-worker-identity-red: 1
  `implementation/check-c2-worker-identity-red-1792570784844-2275762.log`

- **C3** — A unit of the failed record not complete at the current revision
  still blocks.
  Test: "a failed record whose unit is not complete at the current revision
  still blocks" — manifest rewritten from `[u1, u2]` to `[u1]` (the round-1
  request goes dead), the failed record's `u2` is never provable, a clean
  same-worker rerun completes `u1`; assert refused naming `u2`.
  Command: `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'not complete at the current revision'`
  Size: seconds. Preservation criterion — green at base (the proof gate
  precedes supersession); no missing behavior to redden.
  Base result: pass (0) — check c3-unproven-unit: 0
  `implementation/check-c3-unproven-unit-1792570791195-2276083.log`

- **C4** — A failed gate record without units is superseded only by a clean
  run opened after it closed.
  Test: "a failed gate record keeps the opened-after-closed supersede rule" —
  `review` phase; clean record opened E+10 vs failed closed E+20 refuses
  "failure_evidence"; after its `opened_at` moves to E+30 the close advances.
  Command: `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts -t 'opened-after-closed supersede rule'`
  Size: seconds. Preservation criterion — green at base.
  Base result: pass (0) — check c4-gate-closed-rule: 0
  `implementation/check-c4-gate-closed-rule-1792570791333-2276150.log`

No `merge_checks`-style additions; `checks.cheap` runs at the end of
implementation as usual.

## Credentials

`readiness.yaml` declares no inputs/produces/grants; `akrogon status
late-failure-supersede` prints no `Missing:` env lines. Nothing to unblock.

## Open limitations

- Gate-phase failed repair records keep the old rule (D4); a resumed repair
  worker's late completion in a pure gate phase can still miss supersession.
  Recorded for review, not fixed here.
