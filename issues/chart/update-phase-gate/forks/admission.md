# Update admission at a user-actor phase

## Question
Q1: When the active workspace sits at a user-actor phase, does a framework update park and restore the root workspace selection, or is the update skill exempt from user-phase-gate?

### Carries
- Report's stated preference: park the active workspace for the update, then restore the same sentinel value and phase (INTAKE.md, #106 Expected behavior).
- Lock: the snapshot runner never reads or writes the spec tree (issues/closed/framework-update-snapshot/snapshot-updater/design.md, Spec boundary Q5; issues/closed/update-ownership/file-ownership/design.md:17,20).
- Split: ../legacy-update-adoption/forks/split.md.

## Findings
- (A,B) Gate blocks every Skill call at a user-actor phase with no skill identity check (user-phase-gate.ts:23,31,43,48).
- (A,B) Parking cannot live inside the skill: the gate fires before the skill body runs. It needs an owner outside the spec-blind runner that parks before admission and restores on every exit (B: root selection is cached per process, paths.ts:160).
- (A,B) Never exempt all admin-* or all positional skills; admin-satellite-* do real work.
- (A) Typed slash commands fire UserPromptExpansion, not PreToolUse Skill (code.claude.com/docs/en/hooks-guide, read 2026-09-30); unproven live.
- Round 2026-09-30, full merge in slots/admission-merged.md, B rebuttal F1-F3 accepted (slots/admission-rebuttal-B.md):
  - (A,B) Model-initiated Skill `admin-factory-update` is blocked today (pretool-skill.ts:383-410, user-phase-gate.ts:23-48). Typed slash, direct Bash and the fetchmerge shim have no user-phase admission block, though other enforcement can still refuse them (B F1). UserPromptSubmit runs no phase-actor gate (userprompt-controls.ts:288-322).
  - (A,B) Recommend a one-identity exemption after the invalid-selection block. `skillName` is already on the invocation (types/index.ts:88). Park/restore needs a lifecycle owner outside the runner and changes the root selection other protections read (paths.ts:159-184).
  - (A,B) Live typed probe on a disposable Stopsol copy is required before handoff by the operation-proof rule. Interactive only, not `claude -p` (B). The model-initiated case counts only with an observed Skill call (B F3).
  - (A,B) #109 stays separate: it asks for default-deny business writes in all phases plus an operator grant (validate-orchestrator-work.ts:124-125).
