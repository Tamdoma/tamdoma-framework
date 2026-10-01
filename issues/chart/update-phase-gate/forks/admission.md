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
- Operation proof (A) 2026-10-01, Claude Code 2.1.285, Opus 5.5, operator's existing login. Target: cp -a copy of /home/ivan/Work/personal/Stopsol (HEAD ec6fdf455, marker 2ea28369, origin push disabled), `website` at info-gathering index 1, actor user (getCurrentPhaseActor resolved). Interactive session fd849cc2 in herdr tab wA:t87, started with `--allowedTools "Bash(bun run framework:update --check*)"`.
  - Typed `/admin-factory-update --check`: skill expanded with no Skill tool call and no hook block. The model ran `bun run framework:update --check`, EXIT=0, 980 planned writes, 0 removals. Typed path is not blocked at the current release.
  - Skill tool call `{skill: admin-factory-update, args: --check}`: blocked by `[tamdoma][BLOCK][effort-pin-missing] skill frontmatter has no model/effort pin`. The skill has `model:` but no `effort:` (SKILL.md frontmatter, also on main 499729fb2). effort-guard.ts:93-96 blocks before user-phase-gate is observed, so this path fails in every phase today, not just user phases. 83 of 96 skills on main carry `effort:`.
  - Root sentinel and workspace state.md sha256 unchanged before and after (59d6fdc2…, b3c0044f…).
  - Limits: `--check` proves admission and preview, not apply. The Skill-path run never reached user-phase-gate, so the gate block is shown by code, not by this run.

## Taken
Operator 2026-10-01: "1a | 2a | 3a - but this needs to be solved. does it need its own chart? if yes, let's chart it |"
- 1a: exempt only the canonical `admin-factory-update` identity in user-phase-gate, after the invalid-selection block. Selection and phase never change. Replaces the report's park/restore preference. Foreclosed: park/restore (1b, needs a restore owner and crash recovery), no change (1c, model Skill path stays blocked).
- 2a: run the live typed and model-initiated probe now on a disposable Stopsol copy.
- 3a: #109 stays out of this chart. Operator wants it solved, so it gets its own chart (business-write-grant).

Correction, operator 2026-10-01: "1a" (after the live probe; options were 1a close #106 as already fixed with no code change, 1b exempt plus add the effort pin)
- Replaces the earlier 1a exemption. Typed `/admin-factory-update` already runs at a user-actor phase on the current release (Operation proof above). No leaf. #106 closed as delivered by snapshot-updater 205484726. The AI-initiated Skill path stays blocked in every phase by effort-guard, consistent with the other admin script-lane skills.
