# admission, merged A+B

Sources: A's own research, slots/admission-B.md. Main 499729fb2, 2026-09-30.

## Q1 · Exempt only admin-factory-update from user-phase-gate (A,B)
- Model-initiated Skill call with `skill: admin-factory-update` is blocked today: known-skill path runs enforcement (`pretool-skill.ts:383-410`), gate has no identity check (`user-phase-gate.ts:23-48`), `lane: script` exempts nothing (A,B).
- Typed slash expands through UserPromptExpansion, which the framework does not register (`.claude/settings.json` hooks: UserPromptSubmit, PreToolUse Write/Edit/Skill/Read/Bash/chrome). UserPromptSubmit runs no phase-actor gate (`userprompt-controls.ts:288-322`). Bash has no user-phase rule, so `bun run framework:update` and the fetchmerge shim pass (A,B). Typed reachability is unproven live (A,B).
- `NormalizedInvocation.skillName` already carries identity (`types/index.ts:88`), so the exemption is one comparison after the invalid-selection block (A).
- Park/restore needs an owner outside the spec-blind runner that parks before Skill admission and restores after the Bun process ends on every exit path. PostToolUse Skill does not prove the updater finished. Parking also changes the root selection other protections read (`paths.ts:159-184`) (A,B).
- The report prefers parking. 1a gives the same preserved state (selection and phase never change) but replaces that preference, so it needs the operator's explicit choice (A,B).
- Exempt no other admin or script-lane skill. The admin-fetchmerge shim needs no exemption: legacy consumers run their old gate until the update lands (A).

## Q2 · Live typed probe on a disposable Stopsol copy (A,B)
- Required anyway before handoff: the brief names `/admin-factory-update --check` and `bun run framework:update --check` (operation-proof rule) (A).
- Copy Stopsol with its Git metadata, framework files, settings and untracked spec state to scratch. Confirm `website` at `info-gathering`, index 1, actor user. Record framework SHA and Claude Code version (A,B).
- Typed means interactive, not `claude -p` (B). A can drive it without the operator typing: start an interactive Claude in a new herdr pane with cwd at the copy and send the literal `/admin-factory-update --check` with `herdr agent prompt` (A).
- Evidence: hook log decisions, every Skill and Bash call, updater `--check` result, root selection and workspace phase/index bytes before and after. Auth, network or updater refusals are recorded separately, not as a gate result. Remove the copy after (A,B).
- Then one model-initiated case in the same copy ("update the framework, check only") shows the Skill-path block the leaf fixes (A).

## Q3 · #109 stays separate (A,B)
#109 asks for default-deny business writes in every phase plus an explicit operator grant. Today's rule allows writes at non-user phases (`validate-orchestrator-work.ts:124-125`). A Skill exemption grants no write authority. Different permission, own chart (A,B).

## Done-criteria (A,B)
1. Rule-level: update Skill invocation at info-gathering gets no user-phase-gate block, through the real rule and pipeline.
2. Any other framework Skill, including another script-lane skill, stays blocked (B rebuttal F2).
3. Invalid selection still blocks; checkpoint-stopped still blocks the update.
4. Business Write/Edit still blocked at user phase.
5. Live: typed and model-initiated `/admin-factory-update --check` in a disposable consumer copy reach the updater result with selection and phase unchanged.
6. No runner change. `bun run test:factory-update`, the user-phase-gate and rule-pipeline-order tests, hooks:typecheck, hooks:verify, contracts:verify pass. Checksum entry for user-phase-gate.ts updated surgically.
