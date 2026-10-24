# Design: business-record-lane

## Binding decisions, verbatim

### lane-home (issues/chart/business-write-orchestrator/forks/lane-home.md), A's pick under autopilot 2026-10-21, round 1 "1a 2a"

- Q1 1a: one named collection skill writes missing business records through the existing declared-output lane in any phase, and ecommerce info-gathering collects team so the team halt stops recurring. Reason: only a late lane reaches a run past info-gathering without re-approval (destination), and the team gap is a blueprint omission every ecommerce run hits. Rejected: lane only (every ecommerce run still halts once on team), prevention only (fails the destination, korvat stays stuck), non-resetting return (adds suspended-phase state across tuple, checkpoints and dispatch records; B dissent: possible, only costlier), softened consumers (team gates generic copy on eight types), operator grant or arming record (reopens #109).
- Q2 2a: normal release; the operator updates korvat with `/admin-factory-update` and then uses the lane; acceptance is a disposable fixture seeded at `content-writing-prep` written through Write; the operator's manual write stays the stopgap for that one run. Rejected: pre-release korvat patch (separate approval and reconciliation).

### lane-shape (issues/chart/business-write-orchestrator/forks/lane-shape.md), A's pick under autopilot 2026-10-21, round 2 "1a 2a"

- Q1 1a: one named collection skill, `admin-add-business-records`, may declare any exact file inside the business root outside `from-client/` (existing invalid, root, symlink, lookalike and from-client refusals stand); the gate allows that skill's declared writes only when the target file does not exist (create-only). Every other declared producer keeps its current exact-produces admission and its overwrite of its own file. Reason: create-only bounds the lane to adding records without changing facts earlier approvals rest on, with no list that drifts. Rejected: record-family allow-list (drifts on the next late-needed record, the #179/#333 pattern; B dissent stands), produces pattern matching for all skills (loosens every entry).
- Q2 2a: procedural approval: the operator supplies or approves the facts in chat; the handoff carries each fact with its source; the dispatch is logged as every dispatch is. No approval field. The hook verifies paths and create-only, never truth or consent; the chart states that plainly. Rejected: approval string (self-attestation, ceremony mistaken for proof later), verified arming record (reopens #109). B dissent: procedural provenance is not verified consent.
- Window caller binding stays a recorded pre-existing risk (chart Off route).

### Prior binding decisions carried (#109, issues/chart/business-write-grant/forks/grant.md Taken, operator 2026-10-01)

- "no permissions for me to grant, just make it possible to write into during the info-gathering phase": no grant record, no magic words. `from-client/` stays read-only. Real paths resolved; symlinks and prefix lookalikes rejected. This leaf keeps all of these.

### Excluded here

- ecommerce-team decision (team in ecommerce intake) belongs to leaf `ecommerce-team-intake`.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: proofs run at the real hook boundary (PreToolUse stdin JSON through `.claude/hooks/index.ts` and Skill admission) on a temporary project root, using the existing hook test harness (`tests/harness/temp-project-root`, `run-hook`, state fixtures), which is not machinery. No model or outside call is needed: the subagent's writes are tool calls with an agent id. Each negative case in criterion 2 is a done-criterion written at charting. New behavior shows one deliberate break turning its test red (for example removing the create-only check makes the existing-file case pass wrongly). No test keeps a hand-copied list of skills or paths.

## Leaf architecture

Owned surfaces:
- New skill folder `.claude/skills/admin-add-business-records/` (SKILL.md and any subroutine it needs), registered where skills are registered so `getSkillByName` resolves it.
- `.claude/hooks/validation/validate-handoff-schema.ts` `validateBusinessPaths` and `.claude/hooks/validation/business-write-gate.ts` `classifyDeclaredBusinessPath`: for `admin-add-business-records` only, a file inside the business root outside `from-client/` classifies as declared without a `produces` match; every existing refusal (`invalid`: directory, root, from-client, symlink, lookalike) stays first.
- `.claude/hooks/validation/business-write-gate.ts` `decideBusinessWrite`: a declared write that came from this skill's window is allowed only as Write to a missing target; Edit or Write to an existing file is refused with a `user-phase-write` message naming create-only.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` `buildDeclaredOutputAuthority` / `matchDeclaredBusinessOutput` as needed to tell the gate which declared paths are create-only.
- The orchestrator's halt-handling text for `write-content` prep (`.claude/workflow/orchestrator.md` or the workflow file it routes halts through) and `write-content`'s halt messages if they need to point at the lane.

States and consumers the change alters:
- Declared-output window contents: consumed by `decideBusinessWrite` (write gate) and `businessReadDecision` (pretool-read). Open for the plan: whether create-only is carried as a separate list in `DeclaredOutputAuthority` or derived from the window's skill, and that `businessReadDecision` behaviour is unchanged.
- Lane dispatch identity (settled in fork lane-shape Findings, binding here) (A,C): the lane handoff names no phase and no scope, because `handoff-resolver.ts` `resolveExplicitPhaseIdentity` throws when a named phase's skill differs and blueprint mode requires a phase field; `validate-phase-sequence.ts` `validatePhaseSequence` admits a skill in no blueprint phase as `outside-blueprint`.
- State at lane time (C): a halted prep dispatch is already completed blocked (`posttool/skill-completion.ts` `HALT` branch of `blockedResult`) and its window closed. Open for the plan: what the outside-blueprint dispatch's completion writes to dispatch and phase records, so that criterion 1's unchanged-state result and the fresh prep admission hold.
- Held disagreement (B): B asks that criterion 1 also prove the rerun prep consumes the new records and clears the missing-data failures. Not taken: that consumption is `write-content`'s existing model-run prep (`extract-unit-specs.md` team read and Step 2.9), unchanged by this leaf, and proving it needs a live model run with no grant; the leaf proves the records are created with the supplied content and the rerun is admitted, and criterion 4 makes the skill write the supplied facts, never placeholders.
- Window lifetime: `DECLARED_OUTPUT_WINDOW_TTL_MS` is one hour. Open for the plan: whether the procedure splits large record sets across dispatches.

Exclusions with owners:
- Bash writes into the business root do not reach `decideBusinessWrite`; general Bash hardening is not this leaf (chart Off route). The skill and the proofs use Write only.
- Binding a window to its dispatching agent: chart Off route.
- Editing an existing record (`PURCHASE_FACT_MISSING`): chart Off route.
- `ecommerce-website.md` team intake: leaf `ecommerce-team-intake`.
- Updating korvat: operator, by `/admin-factory-update` after release.
