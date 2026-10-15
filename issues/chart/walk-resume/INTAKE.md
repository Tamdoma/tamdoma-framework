# Intake: walk-resume

## Scope
A project in progress can always close its current phase: after framework:update changes the blueprint, after a gate rerun or an accepted residue, after a rerun replaced an attempt that hit a hard break, when a skill was started as a typed slash command, and when design-system creation runs its token-contrast gate.

Grouping approved by operator 2026-10-15 ("1a | 2a |"). #261, #262 added by the new-seed grouping answer "1a | 2a |" the same day.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#240
- GitHub: Tamdoma/tamdoma-framework#241
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#261
- GitHub: Tamdoma/tamdoma-framework#262
- Operator: 2026-10-15 chart-issues door, "Let's also do the consulting for the new issues that just came in." Grouping answer "1a | 2a |".

## Source: Tamdoma/tamdoma-framework#240
# Blueprint resume after framework:update cannot close a phase: stale phase index, accepted residue still blocks, slash-prefixed gate paths, unbound findings never clear

Source: Tamdoma/tamdoma-framework#240
URL: https://github.com/Tamdoma/tamdoma-framework/issues/240

Unverified intake.

## Observation

On a project resumed after `framework:update` to release 02d7fcb8 (blueprint `local-business-website`, now v5.0.0), phase `development-page-assembly-finalize` (dev-build-astro) passed its own verification in two closing dispatches, but the framework will not close the phase or admit the next dispatch.

1. **Stale phase tuple.** Workspace `state.md` has `phase: development-page-assembly-finalize`, `current_phase_index: 32` and no `phase_entered_at`, written under an earlier blueprint version. In v5.0.0 that phase is index 36. `readEffectivePhaseSnapshot()` returns `currentPhaseIndex: 32, phaseEnteredAt: null`. Hand edits are refused by the tuple guard, and `enter-blueprint.ts local-business-website --at development-page-assembly-finalize` is refused with `ENTRY_PHASE_NOT_DECLARED`. Residue acceptances are stamped `entered_at: null`.
2. **Accepted residue still blocks completion.** `record-residue-acceptance.ts` returned `recorded` for every failing gate finding of the dispatch (none `open` or `refused`). `bun .claude/hooks/scripts/recheck-completion.ts --step development-page-assembly-finalize` still exits with `completion still blocked for step 'development-page-assembly-finalize': verification gate failed: script-execution`.
3. **Slash-prefixed handoff paths fail gate binding.** With `inputs.project_path: "/website"` every dist gate reports `GATE_DIST_ROOT_FOREIGN_BUILD: gate "<id>" project /website has no .build-published.json record`, although `website/.build-published.json` exists and post-dates the dispatch. Inputs in the `/.spec/...` form give `CONSENT_CONFIG_NOT_FOUND: /.spec/...` and `ANALYTICS_ID_CONFIG_NOT_FOUND: /.spec/...`. Bare relative values (`website`, `.spec/...`) bind. A handoff without `project_path` passes PreToolUse validation for route `page-assembly-finalize` and then every gate reports `GATE_INPUT_UNBOUND: ... placeholder "project_path" has no bound value`.
4. **Findings from unbound runs never clear.** The `GATE_INPUT_UNBOUND`, `GATE_DIST_ROOT_FOREIGN_BUILD` and `*_CONFIG_NOT_FOUND` findings stay in `pending_verification_gates` after the same gates later run with correct bindings. They then block every later dev-build-astro dispatch at PreToolUse. After an operator recorded `good enough` on all 11 of them (`{"recorded": 11, "open": 0, "refused": 0}`), PreToolUse still blocks with `Checker complaint checker:<gate>:<finding> is unresolved for phase development-page-assembly-finalize. Re-run its skill to resolve it.` for the same findings, plus some previously accepted ones (for example `checker:architecture-compliance:2bbc953bc9ae5648`, `checker:schema-conformance:521c38ada25673b4`).

Also seen in the same session:
- `admin-project-status` is blocked at PreToolUse: `[tamdoma][BLOCK][effort-pin-missing] skill frontmatter has no model/effort pin`.
- `bun run framework:update` fails with `Error: Bun's postinstall script was not run` because `node_modules/.bin/bun` resolves to the npm `bun` package. Running the updater script with the global bun works.
- `verify-csp-freshness.ts --project website --dist-root website/dist`, run from the repo root, reports `CSP_STALE reason=no_recorded_csp`. Run from `website/` with `--project . --dist-root dist`, it passes.

## Location

Tamdoma framework release 02d7fcb8ebe4fa2e8c8c8f6b73bed55192a9f8fc in a consumer project (blueprint `local-business-website` v5.0.0, workspace `website`). Involved: `.claude/hooks/posttool/skill-completion.ts` gate binding and completion, `.claude/hooks/scripts/recheck-completion.ts`, `.claude/workflow/scripts/record-residue-acceptance.ts`, `.claude/workflow/scripts/enter-blueprint.ts`, the PreToolUse verification-gate block in `pretool-skill.ts`, and `.claude/hooks/infrastructure/residue-triage.ts`.

## Reproduction

1. A project mid-blueprint whose `state.md` was written under an earlier version of the blueprint, run `framework:update` so the phase list changes (here the phase moved from index 32 to 36).
2. Dispatch dev-build-astro on route `page-assembly-finalize` with handoff inputs in the `/website` and `/.spec/...` form, or without `project_path`.
3. Rerun with correct relative inputs. The phase verifies, and some blocking gates fail with findings the operator accepts.
4. Record `good enough` for every failing finding with `record-residue-acceptance.ts`. Run `recheck-completion.ts --step development-page-assembly-finalize`, then dispatch the next phase skill (dev-build-astro, route `finalize/forms-declaration`).

Frequency: every attempt in this session.

## Expected behavior

- The phase tuple can be realigned to the current blueprint after an update without hand edits.
- A failing gate finding with a current operator acceptance does not block completion or the next dispatch, as the residue-triage runbook describes.
- Handoff paths in the documented `/`-prefixed repo-root form bind for gates the same way they do for skills. Missing gate inputs are caught when the handoff is validated.
- A gate run with correct bindings supersedes earlier binding-error findings for the same gate.

## Urgency

High for this project. The blueprint cannot advance past `development-page-assembly-finalize`, and no dev-build-astro dispatch is admitted, so `development-forms-declaration` and every later dev-build-astro phase are blocked. The workaround so far is running work as direct-mode handoffs outside the blueprint tuple. That is now blocked too for dev-build-astro by the unresolved-checker block.

## Source: Tamdoma/tamdoma-framework#241
# Skills started as user slash commands are never registered as dispatches, so their logs are refused and their dispatches never complete

Source: Tamdoma/tamdoma-framework#241
URL: https://github.com/Tamdoma/tamdoma-framework/issues/241

Unverified intake.

## Observation
Observed 2026-10-13 on archival-aesthetics, blueprint local-business-website, release 02d7fcb8.

The operator ran `/test-verify .spec/workspaces/website/orchestrator/handoffs/2026-10-13T17-30-00Z__render-verify.json` as a typed slash command. The skill ran its gates, but every write of its declared log was refused by `validate-log-route.ts` with `log-facts-context-missing: log_path is not the declared output of a dispatched handoff`. `.hook-state.json` `skill_dispatches` holds no entry for that handoff.

`/dev-build-astro .../2026-10-13T17-00-00Z__forms-declaration.json`, run the same way, wrote its log only because an earlier agent Skill call for the same handoff had registered the dispatch (pretool allowed it, then the permission layer denied the call). That dispatch still shows `completed_at: null`. A later agent Skill call for the same handoff is refused with `log-collision: Declared log path already holds a DONE log`, so the rerun needed a new handoff id and log path.

## Location
`.claude/hooks/pretool/pretool-skill.ts` (dispatch registration), `.claude/hooks/validation/validate-log-route.ts` (`log-facts-context-missing`), user-invoked forked skills `test-verify` and `dev-build-astro`.

## Reproduction
1. Prepare a valid blueprint handoff for any skill.
2. Type `/<skill> <handoff path>` in the prompt instead of having the agent call the Skill tool.
3. The skill runs. Its log write is blocked, or, if a prior agent call registered the handoff, the dispatch stays open.

## Expected behavior
A user-typed skill invocation that names a handoff is registered and completed like an agent Skill call, or it is refused up front with a message saying to dispatch through the agent.

## Urgency
Blueprint progress stalls whenever the agent's Skill calls are blocked by the permission mode and the operator runs the skill directly. Workaround: allow the Skill tool for the agent and re-dispatch with a fresh handoff id and log path.

## Source: Tamdoma/tamdoma-framework#261
# advance-phase.ts refuses to close a phase forever once any earlier attempt on that handoff hit a hard break, even after a successful rerun

Source: Tamdoma/tamdoma-framework#261
URL: https://github.com/Tamdoma/tamdoma-framework/issues/261

Unverified intake.

## Observation
`bun .claude/workflow/scripts/advance-phase.ts --from copy-verify` refuses with `failed record .spec/workspaces/landing-pages/orchestrator/handoffs/f338bb1f-....json for phase copy-verify is neither superseded nor accepted`.

The first dispatch on that handoff failed validation with a hard break (`handoff-schema-invalid: Required path input "proper_noun_evidence_path" is not listed in verified_inputs`, problem 21cfc641e7a63e7, `dispatch` = the handoff key). The handoff was corrected and re-dispatched. The rerun completed, and its verify log PASSED with no findings.

The hard-break problem stays in `triage_problems`. `recordExcusedByAcceptance` (advance-phase.ts:216) counts every problem attributed to the dispatch key. `residueDisposition` always returns `hard-break` for hard breaks, so the record can never be excused. The comment at advance-phase.ts:518 says "same-handoff reruns overwrite the window", and `isStaleHardBreak` exists, but `recordExcusedByAcceptance` does not use it. Writing a new handoff does not help either, because `blueprintPhaseRecords` still returns the old failed record.

`record-residue-acceptance.ts --print-report` also still lists the stale hard breaks for already-fixed dispatches (copy-review 3072ac73, and copy-verify `--handoff` path form).

## Location
`.claude/workflow/scripts/advance-phase.ts` (`recordExcusedByAcceptance` at line 216, refusal at line 761). `.claude/hooks/infrastructure/residue-triage.ts` `residueDisposition` (line 433).

## Reproduction
1. Dispatch a non-parallelizable blueprint phase with a handoff that fails schema validation (missing a verified input).
2. Fix the handoff file and re-dispatch, so the run completes.
3. If the rerun leaves any residue, accept it with record-residue-acceptance.ts.
4. Run advance-phase.ts --from <phase>. It refuses permanently.
Seen 2026-10-15, release 02952c8ef.

## Expected behavior
A hard break that a later completed run of the same dispatch resolved is treated as superseded, so the phase can close.

## Urgency
The phase is permanently stuck. State fields cannot be hand-edited (the tuple guard refuses them), so there is no workaround inside the workflow. The operator has to run later phases outside phase tracking.

## Source: Tamdoma/tamdoma-framework#262
# design-create-design-system token-contrast gate always fails GATE_INPUT_UNBOUND on design_system_path for create runs

Source: Tamdoma/tamdoma-framework#262
URL: https://github.com/Tamdoma/tamdoma-framework/issues/262

Unverified intake.

## Observation
A direct-mode `design-create-design-system` run (route `default`) completed and wrote `tokens.yaml`. `verify-token-contrast.ts --verify <deliverable_dir>/tokens.yaml` exits 0 when run by hand. The `token-contrast` verification gate still recorded a blocking finding:

`GATE_INPUT_UNBOUND: gate "token-contrast" arg 3 placeholder "design_system_path" has no bound value`

The gate args in `.claude/skills/design-create-design-system/verification-gates.json` are `["--verify", "${deliverable_dir}/tokens.yaml", "${output_path}/05-design-system/tokens.yaml", "${design_system_path}"]`. `design_system_path` is only an input of the `targeted/apply-change` route (SKILL.md:183). No blueprint phase for this skill binds it (landing-pages advertising-landing-page, website ecommerce / national-brand / local-business), and `handoff-resolver.ts draft design-create-design-system` does not draft it. `resolveGateArg` in `.claude/hooks/posttool/skill-completion.ts` now fails on any unbound placeholder (its comment says the empty-string drop of unresolved args is gone), so create runs cannot pass this gate.

The pending finding then blocks the next skill at PreToolUse: `[tamdoma][BLOCK][verification-gate] Verification gate "token-contrast" finding b530ea00d76a26df failed for design-create-design-system. Re-run skill "design-create-design-system" to fix and clear the gate.` Re-running the skill with the same inputs would hit the same unbound placeholder.

Related to #240 (unbound gate findings), but this one comes from the gate definition itself and hits every design-system create run.

## Location
`design-create-design-system` verification gate `token-contrast`, gate arg binding in `.claude/hooks/posttool/skill-completion.ts`. Next skill blocked: `test-audit-design-impeccable`. Release 02952c8ef.

## Reproduction
1. Dispatch `design-create-design-system` with route `default` and a handoff with `inputs.output_path` and `outputs.deliverable_dir`, without `inputs.design_system_path` (as the blueprints and resolver produce).
2. Let it complete. The gate records `GATE_INPUT_UNBOUND`.
3. Dispatch `test-audit-design-impeccable`. PreToolUse blocks it.
Happened on the first try. Frequency otherwise not provided.

## Expected behavior
Create runs pass the `token-contrast` gate when the produced `tokens.yaml` passes `verify-token-contrast.ts --verify`, and the next design phase can start.

## Urgency
Blocks the design-system to audit to mockups path in every blueprint that uses this skill. Workaround: operator accepts the finding as residue, or adds `design_system_path` to the handoff by hand and re-runs the skill.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Source: operator 2026-10-15 new seeds
Let's also do the consulting for the new issues that just came in. Map them out and consult with slot B and C so we can resolve those as well.

Grouping answer: "1a | 2a |" (#260 into blueprint-walk, #261 and #262 into walk-resume, #265 into check-accuracy, new charts emdash-speed for #263 and #264, video-range for #266 and redirect-inventory for #267; #268 checked with one fresh test run before closing).

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md).
- #240 S1 phase tuple (A,B,C): `phase-actor.ts:469-475` trusts the persisted index and allows a null entry time, and selection is by index (`:707`). readEffectivePhaseSnapshot needs the name at that index to match, and `enter-blueprint --at` refuses ENTRY_PHASE_NOT_DECLARED (C).
- #240 S2 acceptance (B,C): completion skips residueDisposition. failGate (`skill-completion.ts:1113-1138`, C) and the failure-evidence path (`:278-307`, B) ignore accepted-current findings that admission already honors (`verification-gate-failure.ts:36-38,62-64`). The mechanism needs no reproduction (A, revising map A F8).
- #240 S3 path binding (A,B,C): resolveGateProjectPath (`skill-completion.ts:970-978`) and resolveGateArg (`:1029-1054`) pass raw handoff strings, so `dist-dir.js` resolves `/website` at the filesystem root. Normalize declared path inputs with the existing repo-path resolver at the boundary (B,C). `output_path` versus `project_path` mismatch (C).
- #240 S4 finding replacement (B,C): clearGateFindings runs only on a pass (`:1478`). Replace the current finding set per gate run while keeping history (B). Refresh bindings on acceptance in `record-residue-acceptance.ts:127-149` (C).
- #240 side note on admin-project-status effort-pin-missing goes to script-lane-effort (B,C).
- #241 (A,B,C): only `pretool-skill.ts:375-381` opens the declared-output window (openDeclaredOutputAuthority, `declared-output-window.ts:16`). Typed slash commands bypass the Skill pretool, and `validate-log-route.ts:92-99` blocks the log write later. A real host probe is needed before choosing a hook (B). Keep skill-fork-lifecycle's per-worker completion lock (B).
- Pitfall (B,C): one accepted-current evaluation shared by admission and completion, bound to evidence identity.

New-seed map by A, B and C at 28d1f011c, 2026-10-15, covering seeds #260 to #268: [map-merged](../emdash-speed/slots/map-merged.md), [map-A](../emdash-speed/slots/map-A.md), [map-B](../emdash-speed/slots/map-B.md), [map-C](../emdash-speed/slots/map-C.md), rebuttals [B](../emdash-speed/slots/map-rebuttal-B.md) and [C](../emdash-speed/slots/map-rebuttal-C.md).
- #261 (A,B,C): hard breaks are always current (`residue-triage.ts:433-440`), acceptance checks every problem on the handoff key (`advance-phase.ts:216-227`), and isStaleHardBreak needs a clean window (`:520-528`), so a rerun that ends with accepted residue keeps the old hard break live (B,C). The plain-phase loop (`:749-764`) has no superseding check like the manifest path (`:396-403`) (B,C). `record-residue-acceptance.ts --print-report` (`:90-94`) lists stale entries (A,C).
- #261 fix (A,B,C): one shared rule for admission and close. A hard break is stale only when a later completed attempt on the same handoff, or a newer handoff for the same phase and skill, replaced it. An unfinished rerun or an unrelated handoff never clears it, and a still-live hard break stays blocking (locked, `phase-outcomes/forks/accepted-residue.md:33`). Same class as S2 above.
- #262 (A,B,C): token-contrast runs on every phase with three alternative paths (`design-create-design-system/verification-gates.json:15-24`), and resolveGateArg fails closed on the unbound `design_system_path` (`skill-completion.ts:1038-1044`, fail-closed locked by `split-phase-gates/gate-route-binding/plan.md:17` D5). Fix: split the gate by route with the existing `routes` field (`skill-completion.ts:1100-1111`), one tokens path per route (A,C).
- #262 trap (B, A checked): `verify-token-contrast.ts --verify` returns 0 when none of its candidate files exists, so each route's gate must require its file or the block becomes a false pass. `hooks/tests/verification-gates.test.ts:97` supplies the key the real run lacks (A). satellite-tokens-schema is pinned to `phase: per-site-design-system`, not every phase (A checked, against C).
