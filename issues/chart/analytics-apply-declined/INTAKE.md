# Intake: analytics-apply-declined

## Scope
Analytics apply runs end to end on both branches, including no Google OAuth: the operator's apply/decline election and existing IDs are recorded through an allowed path, execute needs only values that exist at dispatch, and gates that take output paths read the real repo files.

Grouping approved by operator 2026-10-10 ("1a").

Split and proof approved by operator 2026-10-17 ("1a | 2a |"): issue `analytics-apply-run` (#179, #180) with parallel leaves `preflight-inputs` and `execute-entry`, and issue `gate-path-binding` (#181) with one leaf, lifecycle route. The execute route is proven by one live run of the decline branch on the existing session launcher (`.claude/workflow/scripts/lib/session-trace.ts`), judged by plain code over the files it writes, where any Google call fails the proof, plus plain-code checks for the rest.

Handoff review approved by operator 2026-10-17 ("1a | 2a | 3a | 4a"): 1a keeps four live runs, two per analytics leaf, side by side per leaf on `createReplayConsumer` (`.claude/workflow/scripts/lib/satellite-replay-consumer.ts`), every run with placeholder or absent Google credentials; 2a notes the #240 item 3 overlap in both charts; 3a files a seed for the two fork skills that list `AskUserQuestion`; 4a hands off with no grants, no seat block and debate no.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#179
- GitHub: Tamdoma/tamdoma-framework#180
- GitHub: Tamdoma/tamdoma-framework#181
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."

## Source: Tamdoma/tamdoma-framework#179
# Analytics preflight requires a business integrations file the user-phase-write hook blocks in that phase

Source: Tamdoma/tamdoma-framework#179
URL: https://github.com/Tamdoma/tamdoma-framework/issues/179

Unverified intake.

## Observation
`arch-create-analytics-config` preflight (`subroutines/api/check-credentials.md`) reads the operator's apply/decline election and the existing GTM/GA4 IDs from `.spec/shared/business/integrations/google-analytics.yaml`. When the file is absent and OAuth is missing, the forked skill cannot ask (no AskUserQuestion in a fork) and halts with `NEEDS_OPERATOR_DECISION`, telling the operator to create that file. The `user-phase-write` hook blocks the write in phase analytics-apply-preflight: "Business writes open only during info-gathering". Nothing in info-gathering or analytics-config asks for these values, so the blueprint has no phase where the file can be written. The orchestrator cannot record the decision, and the operator has to write the file outside the agent.

## Location
Stopsol, blueprint local-business-website, phase analytics-apply-preflight (42), 2026-10-06. `arch-create-analytics-config` `subroutines/api/check-credentials.md` Step 2 and Step 4, and the `user-phase-write` hook.

## Reproduction
Reach analytics-apply-preflight with no `GOOGLE_OAUTH_*` env vars and no `google-analytics.yaml`. The skill halts and asks for the file. Writing it from the orchestrator is blocked. Every time.

## Expected behavior
The apply/decline election and the existing container and measurement IDs can be recorded in this phase. Either the integrations file is writable in analytics-apply phases, or the handoff carries the election and IDs as inputs.

## Urgency
Medium. Every blueprint run without Google OAuth stops here. Workaround: the operator creates the file by hand (for example with a `!` shell command) and preflight is rerun.

## Source: Tamdoma/tamdoma-framework#180
# Analytics execute handoff requires API-derived workspace_path/container_path and inline desired_state

Source: Tamdoma/tamdoma-framework#180
URL: https://github.com/Tamdoma/tamdoma-framework/issues/180

Unverified intake.

## Observation
The handoff for `arch-create-analytics-config` route `execute` (phase analytics-apply-execute) is rejected by pretool-skill unless it carries `desired_state` (an object, not a path), `workspace_path` and `container_path`. These are the `apply/execute-api-sequence` subroutine's required inputs. `workspace_path` and `container_path` come only from GTM API calls (workspace-resolver, container creation or resolve-target). On the declined branch that preflight records (no OAuth, operator imports the container by hand), no API call ever happens, so these values cannot exist. SKILL.md says the declined branch "continues plan-only through Phase 5 (execute-api-sequence no-ops when api_mode="disabled")", but the handoff gate blocks the run before that. `desired_state` duplicates `gtm-desired-state.json`, which is already a deliverable, and must be inlined as a 5 KB object.

Stopsol workaround: passed `"declined-branch:no-api (...)"` marker strings for both paths and inlined the desired state.

## Location
Stopsol, blueprint local-business-website, phase analytics-apply-execute (43), 2026-10-06. `arch-create-analytics-config` `subroutines/apply/execute-api-sequence.md` inputs, as enforced by `pretool-skill` handoff validation.

## Reproduction
Run preflight with `analytics_apply.decision: declined`, then dispatch the execute route with the plan-phase inputs. Validation fails with "Missing required input: desired_state / workspace_path / container_path". Every time.

## Expected behavior
Internal values produced between subroutines are not handoff inputs. The declined branch can be dispatched with the same inputs as the plan and preflight phases, and execute reads the desired state from the deliverable dir.

## Urgency
Medium. Every declined analytics apply needs hand-made placeholder inputs. The apply-elected branch has the same problem, because the orchestrator cannot know `workspace_path` or `container_path` before the API run either.

## Source: Tamdoma/tamdoma-framework#181
# Gate args ${deliverable_dir} and ${log_path} pass leading-slash repo paths raw, so gate scripts resolve them to the filesystem root

Source: Tamdoma/tamdoma-framework#181
URL: https://github.com/Tamdoma/tamdoma-framework/issues/181

Unverified intake.

## Observation
`resolveTemplateValue` in `.claude/hooks/posttool/skill-completion.ts` (about lines 469-484) substitutes `handoff.outputs.deliverable_dir` and `handoff.outputs.log_path` into verification-gate args unchanged. Handoffs use the repo-rooted form `/.spec/...` (required by output parity, related #173). Gate scripts that call `path.resolve` on that arg resolve it against the filesystem root, not the repo.

Example: `arch-create-analytics-config` gate `analytics-apply-output` (`scripts/verify-analytics-apply.js:159`, `path.resolve(parsed.deliverableDir)`) received `/.spec/workspaces/website/deliverables/architecture/analytics-config/stopsol/` and failed with `ANALYTICS_APPLY_BRANCH_MISSING: /.spec/workspa…`, although `analytics-apply-branch.json` exists in the repo deliverable dir. The same script passes when run by hand with the repo-relative path. Phase `analytics-apply-execute` did not advance.

Local fix applied in Stopsol: both branches return `resolveRepoPathField(...)` (already imported in skill-completion.ts). It resolves `/.spec/...`, `.spec/...`, `website/`, `/website/` and native absolute paths to the absolute repo path.

## Location
Stopsol consumer repo, blueprint `local-business-website`, phase `analytics-apply-execute` (index 43), 2026-10-06. Hook `.claude/hooks/posttool/skill-completion.ts` `resolveTemplateValue`. Any gate using `${deliverable_dir}` or `${log_path}` with a leading-slash handoff output is affected.

## Reproduction
1. Handoff with `outputs.deliverable_dir: "/.spec/workspaces/website/deliverables/architecture/analytics-config/stopsol/"`.
2. Run `arch-create-analytics-config` route execute in blueprint mode.
3. Completion runs gate `analytics-apply-output` with `--deliverable-dir /.spec/...` and fails. Every time.

## Expected behavior
Gate template placeholders resolve to the absolute repo path, so the same handoff form passes both output parity and the gate scripts.

## Urgency
Blocks auto-advance of any phase whose blocking gate takes `${deliverable_dir}` or `${log_path}` from a leading-slash handoff. Workaround: patch `resolveTemplateValue` locally as above, or use repo-relative paths in handoff outputs (conflicts with #173 parity).

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).
