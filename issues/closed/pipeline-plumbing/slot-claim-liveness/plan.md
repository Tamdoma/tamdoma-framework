# Plan: slot-claim-liveness

Synthesis by slot A from `brief.md` + `design.md` (debate: no, direct synthesis).

## Decisions

D1 — `releaseSlotDispatch(sessionId, slot, toolUseId?)` becomes identity-scoped:
it deletes `slot_dispatches[sessionId + ':' + slot]` only when the releasing
call's `tool_use_id` is a string and equals the held claim's `tool_use_id`.
A release carrying no id, or a release whose id differs from the held claim's,
deletes nothing. `reconcileDeniedDispatchesInState`'s
`releaseAttemptSlotClaim` already enforces this equality and is reused
unchanged; no third caller gains a bypass.

D2 — `posttool-skill.ts` releases the attributed slot call's claim first:
inside `main`, after `skillName`/`toolUseId` are read and before
`getSkillByName`, when `isSlotSkillName(skillName) && sessionId && toolUseId`
it calls `releaseSlotDispatch(sessionId, skillName, toolUseId)`. This covers
the unknown-skill exit, receipt binding (bound, rejected or lease-refused),
inline deferral, and completion processing, including when a later step
throws — `main`'s catch runs after the claim is already gone.
`toolUseId`'s derivation moves up beside `skillName`/`argsPath` so the
release and the receipt binder share one read.

D3 — `claimSlotDispatch` gains `transcript_path?: string`. On a slot
collision it scans the *current hook input's* transcript (design correction:
never a caller transcript persisted on the claim) for a `tool_result`
carrying the held claim's `tool_use_id`, by reusing
`denialKindsForTranscript` — presence of the id in its resolved map counts,
success (`null` kind) or error alike; the `toolDenialKind` value is never
consulted. The scan runs before `mutateHookStateStrict`, never inside the
strict lock. Missing or unparseable transcripts resolve nothing and the
claim stays held, as do claims with no `tool_use_id`.

D4 — The claim mutation re-verifies inside the strict lock: the held claim's
`tool_use_id` must equal the id the scan just proved ended, else the new
claim is refused as `slot <name> occupied`. An ended claim is replaced in
place by the new record; a claim that changed between inspection and
mutation cannot be removed by the stale evidence. Order inside the
mutation: prune → re-verify-or-refuse → cap check → write, so a reclaimed
claim never counts toward the session cap.

D5 — `skill-completion.ts` `finalizeDispatchRecord` passes
`dispatch.tool_use_id` to `releaseSlotDispatch` (identity-checked later
release, not removed — it remains the completion path's own release for
records posttool never saw). `pretool-skill.ts` hoists its `toolUseId`
local above the claim try-block and passes it at both `releaseSlotDispatch`
call sites. A refused re-dispatch still releases nothing: `claimedSlot` is
false on the occupied throw.

D6 — Tests live in the existing `.claude/hooks/tests/slot-dispatch.test.ts`
(new `toolResultEntry`, `appendToolResult`, `runPosttool` helpers; seeded
claims through `claimSlotDispatch` and `mutateHookStateStrict`; spawned
`pretool-skill.ts` and `posttool-skill.ts` subprocesses mirroring
`runPretool`). The two existing tests that call `releaseSlotDispatch`
without an id now pass `tool_use_id` through claim and release — forced by
the D1 signature — and stay green on base. C5's interleave is reproduced
across processes: a swapper `bun -e` holds the state lock through its claim
swap while a claimant `bun -e`'s `claimSlotDispatch` mutation waits behind
it, so the lock-free inspection sees the ended claim and the locked
mutation sees the swapped claim; removing the locked identity comparison
turns the case red. The stale-evidence single-process case stays as the
unresolved-claim guard.

## Read-first paths

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `claimSlotDispatch`,
  `releaseSlotDispatch`, `releaseAttemptSlotClaim`, `denialKindsForTranscript`,
  `hasToolResultFor`, `transcriptLines`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SlotDispatch`
  (`tool_use_id?` already present), `mutateHookStateStrict`.
- `.claude/hooks/infrastructure/hook-state.ts` — facade export list.
- `.claude/hooks/pretool/pretool-skill.ts` — `runAdmission` claim, its
  `claimedSlot` flag and both release call sites.
- `.claude/hooks/posttool/posttool-skill.ts` — `main` order: stdin → lease
  refresh → `captureSkillResponse` → `getSkillByName` early exit → handoff
  parse → receipt binding → deferral → `completeDispatch`.
- `.claude/hooks/posttool/skill-completion.ts` — `finalizeDispatchRecord`
  release at ~line 936.
- `.claude/hooks/tests/slot-dispatch.test.ts` — fixture root, `runPretool`,
  `writeTranscript`, `seedResumedDispatch`, denied-dispatch precedent.
- `.claude/workflow/orchestrator/parallel.md` — operator-facing slot
  semantics (occupied block → next slot; cap → wait). Unchanged by this leaf.

## Needed interfaces

- `claimSlotDispatch(input: { session_id: string; slot: string; handoff_path: string; tool_use_id?: string; transcript_path?: string })`
- `releaseSlotDispatch(sessionId: string, slot: string, toolUseId?: string)` — identity-scoped
- `denialKindsForTranscript(transcriptPath, wanted)` — reused, unmodified; presence in the result map = ended
- `releaseAttemptSlotClaim(state, record)` — reused, unmodified

## Checklist (implementation units)

| Wave | Unit | Owns | Depends on |
|------|------|------|-----------|
| 1 | U1 claim/release core | `.claude/hooks/infrastructure/hook-state-tracking.ts` | — |
| 2 | U2 call-site wiring | `.claude/hooks/posttool/posttool-skill.ts`, `.claude/hooks/posttool/skill-completion.ts`, `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/infrastructure/hook-state.ts` (export line only if signatures change the re-export — they do not) | U1 (new signatures) |

Every wave holds one unit: serial-solo run, A implements the plan itself.
The test commit `473a7cc8` (this pass) landed before any product code.

Docs: no agent or human doc describes claim release timing or identity;
`parallel.md`'s occupied/cap rules keep their wording — one line, no doc
affected.

## Verification — criterion → observation

Runner for every criterion: `bun test ./.claude/hooks/tests/slot-dispatch.test.ts`
(runner exists at `AKROGON_BASE`; no new proof machinery). Size: seconds.
Rerun trigger: any change to `hook-state-tracking.ts` claim/release code or
to posttool/pretool ordering. No model or outside stage, so no recorded
outputs.

C1 (ended call's claim does not block re-dispatch; red on base `occupied`):
new tests `a claim whose call already has a tool_result is replaced by the
next admission` (success shape) and `a pretool-blocked call whose error
tool_result is stamped frees its claim-only orphan` (is_error shape, claim
with no dispatch record — the #467 orphan). Boundary: real `pretool-skill.ts`
subprocess + real `.hook-state.json`. Failure caught: a finished or
hook-blocked batch leaking its slot for 60 minutes.

C2 (call with no tool_result still blocks):
`a claim whose call has no tool_result yet still blocks the next admission`
(spawned, exit 2, claim untouched) plus `claims without tool_use_id or
transcript stay held until the TTL` (no `tool_use_id`; id with no result;
unreadable transcript — each held). Holds on base; guards the reclaim
against over-freeing.

C3 (posttool releases before binding, deferral, unknown-skill exit and
completion, incl. failures/early returns):
`posttool releases the call's claim on the inline-deferral path without
completing a dispatch` (the deferral branch is itself a return-without-
completing), `posttool releases the call's claim on the forked-receipt path
without a dispatch record` (lease-refused receipt path → exit), and
`posttool still releases the call's claim when the deferral write fails`
(seeded `pending_inline_completions: 'corrupt'` makes the deferral write
throw inside `main`'s catch; the claim is already gone). Boundary: spawned
`posttool-skill.ts`. Failure caught: any earlier posttool step skipping or
erroring strands the claim — the reported stall mechanism.

C4 (an older call's release never removes a newer claim):
`releaseSlotDispatch deletes only the claim whose tool_use_id matches the
releasing call` (mismatch keeps, match deletes, id-less release deletes
nothing), `posttool releasing an older call never removes a newer claim on
the slot` (spawned late release), `a completed older call's release never
removes a newer claim on the slot` (completion path via
`completeDispatchResult` on a seeded record — red on base), and `a refused
re-dispatch never frees the claim it collided with` (`claimedSlot` stays
false on the occupied throw).

C5 (stale collision evidence cannot remove a different claim):
`a claim replaced between collision inspection and the mutation refuses as
occupied` — the interleave reproduced across processes via the held state
lock (per D6); `evidence of an ended older call cannot replace a newer
claim on the slot` stays as the unresolved-claim guard beside it.

## Condition checks (decision × criterion)

- D2/D5 vs C3 "release before later steps, including when they fail":
  release is sequenced first in `main` (code order) and identity-scoped, so
  no later exception can precede it — proven by the failing-deferral case;
  the receipt and deferral return-without-completing cases prove the normal
  exits. The unknown-skill exit shares the same early placement (release
  precedes `getSkillByName`) — traced, not separately spawned: a
  `meta-batch-slot-*` name absent from the registry is a shape the fixture
  cannot distinguish from a registered one in any observable way beyond
  exit 0.
- D3/D4 vs C1 "ended → free": both result shapes (success, `is_error`)
  free; presence-not-kind is the mechanism. The scan never runs inside the
  lock — code order in `claimSlotDispatch`; traced.
- D3 vs C2 "not ended → held": no result, no id, unreadable transcript —
  three held variants, each a case, not a count over passes.
- D1 vs C4 "release deletes only its own claim": mismatch, id-less release,
  late posttool release, older completion release — each a case at the API
  and at both call sites.
- D4 vs C5 "evidence must bind the claim it removes": the re-verify inside
  `mutateHookStateStrict` compares `tool_use_id`s under the lock; the
  stale-evidence case fails on its violation (a replace that ignored it
  would admit). The strict-lock placement is code order — traced.
- D4 vs C1 ordering "reclaimed claim must not eat the cap": the cap counts
  live claims after the replace; a replaced claim is gone before the count
  — same code order, exercised by every reclaim case under `live >= cap`
  conditions being absent in fixture (cap 5, 1 claim). Traced: the reclaim
  writes exactly one record, so `live` can only shrink.

## Intended red evidence (this pass, before product code)

- `check slot-liveness-tests: 1 implementation/check-slot-liveness-tests-1793227701763-1645539.log`
  — 7 fail on base: ended-claim re-dispatch refused (`occupied`), claim-only
  orphan not reclaimed, posttool deferral path leaves the claim, posttool
  receipt path leaves the claim, posttool failing-deferral leaves the
  claim, mismatched/id-less `releaseSlotDispatch` deletes by `session:slot`,
  older completion release deletes the newer claim. Held-claim (C2),
  stale-evidence (C5), late-release and refused-redispatch guards (C4)
  pass on base, pinning the behavior that must not change.

## Limitations

A `tool_result` in *this call's* transcript is the proof; a claim whose
call ended in another transcript stays held until the TTL — accepted
same-session scope (B's persist-the-caller-transcript alternative was
rejected). The scan reuses `denialKindsForTranscript`: it reads the
transcript's own `sessionId` field, so a transcript belonging to another
session resolves nothing and the claim stays held. The C5 lock interleave
is covered by the stale-evidence equivalent, not by a true race.

## Implementation notes

2026-10-28 — check.review F1 (both seats): the replaced claim counted
toward the session cap because `live` was computed before the replace.
B repaired in `81e7a19ea` (delete inside the mutation before the count)
with reproduction `0ba234dd9`; D4's order is now prune → re-verify-or-
refuse → delete held → cap check → write.

2026-10-28 — check.review F2 (B, handed to A): the original C5 case only
covered the unresolved-claim guard (C2-equivalent); the interleave proof
now reproduces the real inspection→mutation swap across two processes
(test `e26c8ed76`), shown red under a deliberate break removing the
locked identity comparison
(`implementation/check-c5-guard-break-1793228404237-2145803.log`).

## Blockers

None — `env_names: []`, `akrogon status` reports no `Missing:` lines.
