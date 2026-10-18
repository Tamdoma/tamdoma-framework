# Intake: walk-resume

## Scope
A project in progress can always close its current phase, and a fresh walk reaches its first real work phase without a fabricated dispatch. This holds after framework:update changes the blueprint, after a gate rerun or an accepted residue, after a rerun replaced an attempt that hit a hard break, when a forked skill needs operator decisions, and when design-system creation runs its token-contrast gate.

Grouping approved by operator 2026-10-15 ("1a | 2a |"). #261, #262 added by the new-seed grouping answer "1a | 2a |" the same day.

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): adds #290, #291, #293, #295 and #298, and takes #258 with its phase-zero fork from blueprint-walk, because deleting phase 0 shifts the phase indexes that phase-reconcile owns (B, agreed by A in rebuttal R5).

Autopilot split 2026-10-17T18:04:35Z, A's pick (not an operator answer): #241, #290, #291, #293 and #295 moved to [dispatch-records](../dispatch-records/CHART.md) with the typed-skill-entry fork. They share one stock, the skill dispatch record, and two of them need host checks before a fork can be taken, so this chart can hand off without waiting on them. Their provenance, source text and findings moved there.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#240
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#261
- GitHub: Tamdoma/tamdoma-framework#262
- Operator: 2026-10-15 chart-issues door, "Let's also do the consulting for the new issues that just came in." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#258
- GitHub: Tamdoma/tamdoma-framework#298
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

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

## Source: Tamdoma/tamdoma-framework#258
# Blueprint walk cannot leave phase 0 project-init (manual, system, no checkpoint): no completion path, so info-gathering is unreachable

Source: Tamdoma/tamdoma-framework#258
URL: https://github.com/Tamdoma/tamdoma-framework/issues/258

Unverified intake.

## Observation
A fresh blueprint walk stays at phase 0 `project-init` (`skill: manual`, `checkpoint: false`, `actor: system`) and cannot move on to `info-gathering`. The reporter found no completion path:
- The skill-completion hook matches a phase only when `phase.skill === skillName` (posttool-core.ts:125-140). No skill is named `manual`.
- `bun .claude/workflow/scripts/enter-blueprint.ts ...` was followed by `advance-phase.ts --from project-init`, which refuses with "advances from its completion" because no `skill_dispatches` record exists for the phase (advance-phase.ts:134-153, 750-754).
- Checkpoint approval needs a `checkpoint_gate`, and that gate is armed only for `manual` + `checkpoint: true` (hook-state-checkpoint.ts:217, 477-483).
- `enter-blueprint.ts --at <phase>` needs `entry_phases:`, which these blueprints do not declare.

The docs say non-checkpoint phases auto-advance from the completion hook (state-and-modes.md:27, orchestrator.md:34). A manual phase has no completion event, so that never happens.

Business writes stay blocked by `user-phase-write` during `project-init` (blank-template writes only), so intake cannot start.

## Location
The blueprint walk at phase 0 `project-init`. Seen in `landing-pages/advertising-landing-page`. The same phase 0 definition is in `website/ecommerce-website`, `website/local-business-website` and `website/national-brand-website`.

## Reproduction
1. `/admin-activate-workspace landing-pages`
2. `/admin-select-blueprint advertising-landing-page`. Its steps were run by hand because the Skill call hit the effort-pin block (#256): wrote `.spec/schema.md`, set `mode: blueprint`, then ran `bun .claude/workflow/scripts/enter-blueprint.ts advertising-landing-page --bind offer_slug=<slug>`.
3. Try to reach `info-gathering`. `advance-phase.ts --from project-init` refuses, and nothing else advances the phase.

This happens every time on a fresh entry.

## Expected behavior
Once setup is done, `project-init` should complete and the walk should enter `info-gathering`, which arms its user checkpoint gate.

## Urgency
It blocks every walk of the affected blueprints at phase 0, so no intake or later phases can run. Known local workaround: add `entry_phases: [info-gathering]` to the blueprint and re-enter with `enter-blueprint.ts ... --at info-gathering`. A framework update reverts that edit.

## Source: Tamdoma/tamdoma-framework#298
# dev-cf-workers-setup and dev-cf-domain-purchase run forked but list AskUserQuestion and describe asking the operator

Source: Tamdoma/tamdoma-framework#298
URL: https://github.com/Tamdoma/tamdoma-framework/issues/298

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Found by code reading on 2026-10-17 at main d8815709c, not run.

- `.claude/skills/dev-cf-workers-setup/SKILL.md` and `.claude/skills/dev-cf-domain-purchase/SKILL.md` both set `context: fork` (line 12) and list `AskUserQuestion` in `tools` (line 9) and `allowed-tools` (line 13).
- `dev-cf-workers-setup/SKILL.md:46` describes the skill as "asking the operator only for secrets, approvals, dashboard actions, or external state".
- `dev-cf-domain-purchase/subroutines/phases/per-network.md:53` (Legacy contract, ledger `_schema_version: 0.3.0`) says to "present one network-level operator approval matrix" for `new`-mode sites. The current Renderer contract (0.4.0) at `:35-39` says the human gate is the sole approval, read from the ledger's `purchase_approval` record, with no selection prompt.
- Neither skill body calls `AskUserQuestion` by name.

## Location

Framework skills `dev-cf-workers-setup` and `dev-cf-domain-purchase`, SKILL.md frontmatter and the operator-interaction prose named above.

## Reproduction

Not provided. Not run. A run that reaches the asking step in `dev-cf-workers-setup`, or a legacy 0.3.0 ledger run of `dev-cf-domain-purchase` per-network for a `new`-mode site, would show it.

## Expected behavior

A forked skill's contract never depends on asking the operator mid-run. Approvals, secrets and choices arrive before dispatch or through a recorded file, and the frontmatter does not list a tool the forked run cannot use.

## Urgency

Low to medium, not yet seen failing. If the asking step is reached in a forked run, the run cannot ask and halts or guesses. That is the same mechanism that stalled analytics preflight in #179. Workaround: the operator supplies approvals, secrets and dashboard results before dispatch.

## Suspected cause

Supported hypothesis (agent view): both skills run with `context: fork`, where Claude Code removes `AskUserQuestion` from the subagent (code.claude.com/docs/en/sub-agents, read 2026-10-16 in the analytics-apply-declined chart), while their frontmatter still lists the tool and their prose still describes asking the operator. The domain-purchase current contract already moved approval to a ledger record, which suggests the listing and the legacy prose outlived that move.
Files read: both SKILL.md files (lines 1-15, workers-setup :46 and :76-77), `dev-cf-domain-purchase/subroutines/phases/per-network.md:29-54`, `dev-cf-domain-purchase/subroutines/prep/operator-approve.md`.
Not inspected: how `dev-cf-workers-setup` actually obtains each operator answer at run time, and whether any blueprint still dispatches a 0.3.0 ledger. A real forked run reaching either step would confirm or disprove this.
Related reports: Tamdoma/tamdoma-framework#179 (same forked `AskUserQuestion` mechanism in `arch-create-analytics-config` check-credentials, different skill). Searched Tamdoma/tamdoma-framework, `--state all`, query "AskUserQuestion fork", limit 10, plus the filing account's reports since 2026-10-15, limit 40.

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md).
- #240 S1 phase tuple (A,B,C): `phase-actor.ts:469-475` trusts the persisted index and allows a null entry time, and selection is by index (`:707`). readEffectivePhaseSnapshot needs the name at that index to match, and `enter-blueprint --at` refuses ENTRY_PHASE_NOT_DECLARED (C).
- #240 S2 acceptance (B,C): completion skips residueDisposition. failGate (`skill-completion.ts:1113-1138`, C) and the failure-evidence path (`:278-307`, B) ignore accepted-current findings that admission already honors (`verification-gate-failure.ts:36-38,62-64`). The mechanism needs no reproduction (A, revising map A F8).
- #240 S3 path binding (A,B,C): resolveGateProjectPath (`skill-completion.ts:970-978`) and resolveGateArg (`:1029-1054`) pass raw handoff strings, so `dist-dir.js` resolves `/website` at the filesystem root. Normalize declared path inputs with the existing repo-path resolver at the boundary (B,C). `output_path` versus `project_path` mismatch (C).
- #240 S4 finding replacement (B,C): clearGateFindings runs only on a pass (`:1478`). Replace the current finding set per gate run while keeping history (B). Refresh bindings on acceptance in `record-residue-acceptance.ts:127-149` (C).
- #240 side note on admin-project-status effort-pin-missing goes to script-lane-effort (B,C).
- Pitfall (B,C): one accepted-current evaluation shared by admission and completion, bound to evidence identity.

New-seed map by A, B and C at 28d1f011c, 2026-10-15, covering seeds #260 to #268: [map-merged](../emdash-speed/slots/map-merged.md), [map-A](../emdash-speed/slots/map-A.md), [map-B](../emdash-speed/slots/map-B.md), [map-C](../emdash-speed/slots/map-C.md), rebuttals [B](../emdash-speed/slots/map-rebuttal-B.md) and [C](../emdash-speed/slots/map-rebuttal-C.md).
- #261 (A,B,C): hard breaks are always current (`residue-triage.ts:433-440`), acceptance checks every problem on the handoff key (`advance-phase.ts:216-227`), and isStaleHardBreak needs a clean window (`:520-528`), so a rerun that ends with accepted residue keeps the old hard break live (B,C). The plain-phase loop (`:749-764`) has no superseding check like the manifest path (`:396-403`) (B,C). `record-residue-acceptance.ts --print-report` (`:90-94`) lists stale entries (A,C).
- #261 fix (A,B,C): one shared rule for admission and close. A hard break is stale only when a later completed attempt on the same handoff, or a newer handoff for the same phase and skill, replaced it. An unfinished rerun or an unrelated handoff never clears it, and a still-live hard break stays blocking (locked, `phase-outcomes/forks/accepted-residue.md:33`). Same class as S2 above.
- #262 (A,B,C): token-contrast runs on every phase with three alternative paths (`design-create-design-system/verification-gates.json:15-24`), and resolveGateArg fails closed on the unbound `design_system_path` (`skill-completion.ts:1038-1044`, fail-closed locked by `split-phase-gates/gate-route-binding/plan.md:17` D5). Fix: split the gate by route with the existing `routes` field (`skill-completion.ts:1100-1111`), one tokens path per route (A,C).
- #262 trap (B, A checked): `verify-token-contrast.ts --verify` returns 0 when none of its candidate files exists, so each route's gate must require its file or the block becomes a false pass. `hooks/tests/verification-gates.test.ts:97` supplies the key the real run lacks (A). satellite-tokens-schema is pinned to `phase: per-site-design-system`, not every phase (A checked, against C).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- #298 (A,B): both SKILL.md files set `context: fork` and list AskUserQuestion. Same mechanism as #179, fixed in `issues/closed/analytics-apply-run/preflight-inputs/design.md`. Decisions are collected before fork dispatch (B).
- #258 (A,B,C, 2026-10-15 opening map, moved from blueprint-walk): project-init is phase 0 with `skill: manual`, `checkpoint: false`, `actor: system` in all four blueprints (C, A spot-check). posttool-core.ts needs a matching phase skill, `hook-state-checkpoint.ts:217` arms only manual checkpoints, and `advance-phase.ts:749-753` needs a completed dispatch (B,C). Phase 0 prose asks the operator to run commands that already ran before entry (C).
- Re-grounded at `e5c0d452d` (new-rules-pilot and declared-type-binding merged), 2026-10-17: current line cites, the post-pilot state and corrections are in each fork's Findings. The cites above are history.
- Moved 2026-10-17: the findings for #241, #290, #291, #293 and #295, the stuck-state loop and the new-rules-pilot dependency are in [dispatch-records INTAKE](../dispatch-records/INTAKE.md) `## Agent findings`.
