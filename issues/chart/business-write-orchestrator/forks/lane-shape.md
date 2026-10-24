# Shape of the late business-record lane

## Question

Q1: Which business files may the collection skill declare, and with what write scope?
Q2: What expresses the operator's approval?

### Carries

- [lane-home](lane-home.md) Taken: one named collection skill through the existing declared-output lane, any phase.
- #109 Taken (operator 2026-10-01): "no permissions for me to grant"; `from-client/` read-only; real paths resolved, symlinks and lookalikes rejected.
- Map: [slots/map-merged.md](../slots/map-merged.md) F2, M9; rebuttals [B](../slots/map-rebuttal-B.md) R3, R4, [C](../slots/map-rebuttal-C.md) F2.

## Findings

- (A,B,C) `classifyDeclaredBusinessPath` admits a `business_paths` entry only when it equals one of the dispatched skill's `produces` patterns; per-slug product records cannot match. `matchDeclaredBusinessOutput` matches exact paths from any live window, 1-hour TTL (`DECLARED_OUTPUT_WINDOW_TTL_MS`).
- (C) Exempting one named skill from produces equality keeps the handoff's exact list as authority. (B R3) dissent: the exact list then lets the orchestrator authorize any business file; constrain to chosen record families too.
- (C) Create-only must apply only to the new skill: `write-research-voc` legitimately rewrites `voc/research.md` on refresh (`ecommerce-website.md` Phase 1r).
- (C) An approval string written by the agent is self-attestation (`validate-handoff-schema.ts` `validateUserConfirmation` binds nothing); facts with sources are the substance. (B R4) dissent: procedural provenance is not verified consent; the fork must say so explicitly.
- (B,C) `matchDeclaredBusinessOutput` takes no caller identity; nested workers of a dispatch legitimately write under it, so binding a window to one agent is a cross-lane change (C). Recorded as pre-existing risk.
- (C, B M9) Off-phase dispatch: `validate-phase-sequence.ts` `validatePhaseSequence` allows a skill in no blueprint phase (`outside-blueprint`); `handoff-resolver.ts` `resolveExplicitPhaseIdentity` throws when a handoff names a phase whose skill differs, and blueprint mode requires a phase, so the lane dispatch is a handoff without phase or scope. Its effect on the open prep record and the phase close is unproven: a done-criterion, not a design assumption.
- (C) 69 records may exceed one window's hour; the procedure may split dispatches.
- Research: better-than-training, the files above read 2026-10-21. Model-knowledge: least-privilege for late writes is usually expressed as an operation bound (append/create) rather than an allow-list of resource names when the names cannot be known in advance; no practitioner source specific to this was found.

## Taken

A's pick under autopilot, 2026-10-21 (round 2 "1a 2a"):
- Q1 1a: one named collection skill, `admin-add-business-records`, may declare any exact file inside the business root outside `from-client/` (existing invalid, root, symlink, lookalike and from-client refusals stand); the gate allows that skill's declared writes only when the target file does not exist (create-only). Every other declared producer keeps its current exact-produces admission and its overwrite of its own file. Reason: create-only bounds the lane to adding records without changing facts earlier approvals rest on, with no list that drifts. Rejected: record-family allow-list (drifts on the next late-needed record, the #179/#333 pattern; B dissent stands), produces pattern matching for all skills (loosens every entry).
- Q2 2a: procedural approval: the operator supplies or approves the facts in chat; the handoff carries each fact with its source; the dispatch is logged as every dispatch is. No approval field. The hook verifies paths and create-only, never truth or consent; the chart states that plainly. Rejected: approval string (self-attestation, ceremony mistaken for proof later), verified arming record (reopens #109). B dissent: procedural provenance is not verified consent.
- Window caller binding stays a recorded pre-existing risk (Off route).
