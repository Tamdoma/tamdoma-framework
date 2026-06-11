# Position

Codex recommends a constrained **go**, with one important wording repair: the bar should be "no new phase-kind, no new mode, no new gate class, no hidden forked blueprint copy," not "no orchestrator behavior change at all." A blueprint-call/return feature necessarily adds an orchestrator composition rule, because today's runtime only advances one active blueprint's phase index after a phase completes; `advancePhase()` moves from the current phase to the next phase inside the resolved active blueprint and has no concept of entering another blueprint before returning. `.claude/hooks/infrastructure/hook-state.ts`, `.claude/workflow/orchestrator/state-and-modes.md`

That does not make the issue too large or conceptually unsafe. The existing model already separates the root activation sentinel from workspace runtime state, so switching the active workspace is a pointer change rather than destruction of the caller's runtime. `admin-activate-workspace` owns `workspace:` in the root sentinel, and `admin-select-blueprint` owns blueprint runtime state under the active workspace; neither command runs a blueprint by itself. `.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/admin-select-blueprint/SKILL.md`

The right design is a first-class return-frame contract implemented with additive metadata on ordinary blueprint phases and additive fields in workspace/root runtime state. It should not introduce a new phase kind. It should not turn blueprints into nested subroutines. It should not duplicate the SEO audit or the website fix blueprint. It should teach the orchestrator how to compose the existing primitives in a deterministic sequence: park caller, activate/select callee, run callee to completion, validate the handoff artifact, restore caller, and advance to the caller's next phase. `.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/workflow/orchestrator/startup.md`

The Technical SEO Audit flow is a strong first application because it exercises the two cases the mechanism must support: a cross-workspace call to `seo/technical-seo-audit`, then a same-workspace call to `website/technical-seo-fix`. The audit already writes a canonical pack under `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` and marks the triage deliverable as `ownership: shared`, while shared promotion derives the shared root from the active workspace deliverable path. `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, `.claude/hooks/infrastructure/shared-promotion.ts`

The website-side consumer already expects the promoted pack and applies approved fixes through `technical-seo-fix`; its own constraints explicitly say it does not alter `shared-promotion.ts`, the SEO workspace, or existing website build blueprints. That means the implementation should preserve both called blueprints and only append call phases to the three builder blueprints after `analytics-apply-execute`. `.claude/workspaces/website/blueprints/technical-seo-fix.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`

# Recommended Direction

Proceed with a general, one-level `invokes_blueprint` mechanism, but define it as **orchestrator-owned blueprint walk composition** rather than a skill phase pretending to run a blueprint inline.

Use ordinary phase entries. Add a small optional phase metadata object to `blueprint.schema.yaml`, tentatively:

```yaml
invokes_blueprint:
  workspace: seo
  blueprint: technical-seo-audit
  target_url_input: deployed_url
  return_to: next
  handoff:
    site_slug: <from deployment/URL normalization>
```

For the same-workspace fix call, the target can be:

```yaml
invokes_blueprint:
  workspace: website
  blueprint: technical-seo-fix
  consumes_shared_deliverable:
    category: seo
    name: technical-seo-audit
    site_slug: <from prior call>
  return_to: next
```

The exact key names can change during implementation, but the shape should be declarative, target-specific, and schema-verified. Do not encode this as a magic `skill: technical-seo-audit`, because blueprints are not skills in the existing hierarchy; the docs and schemas consistently model `Workspace > Blueprint > Phase > Skill`. `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/schemas/blueprint.schema.yaml`

Add one return-frame object to runtime state, either on the caller workspace state or the root sentinel plus caller workspace state. Codex prefers caller workspace state as the durable owner, with root sentinel carrying only active workspace as it does today. The return frame should record origin workspace, origin blueprint, origin phase name/index, call target workspace, call target blueprint, call sequence id, expected completion condition, and the deliverable path expected from the callee. Root state should remain the active-workspace sentinel, because `state-root.schema.yaml` only owns root activation fields and should not become a call-stack ledger. `.claude/schemas/state-root.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/workflow/orchestrator/state-and-modes.md`

Do not reuse `admin-create-resume-state` as-is for the return frame. Its schema is built for operator-initiated compaction and a single parked handoff with `user_confirmation.proceed: false`; call/return needs a runtime continuation contract that can cross workspace activation and continue after a callee completes. Reuse its freshness ideas, digesting pattern, and startup precedence, but create a separate call-return state field rather than overloading `awaiting_operator_resume`. `.claude/skills/admin-create-resume-state/SKILL.md`, `.claude/schemas/resume-state.schema.yaml`, `.claude/workflow/orchestrator/compact-boundary-resume.md`

Implementation should update these surfaces together:

- `blueprint.schema.yaml`: optional `invokes_blueprint` phase metadata, with target workspace/blueprint and handoff mapping.
- `state-workspace.schema.yaml`: optional call-return frame, plus a new `workflow_state` value only if absolutely required. Prefer avoiding a new `workflow_state` by letting normal phase/checkpoint state carry the active walk and using the frame as continuation data.
- Orchestrator startup/resume docs and enforcement: reconstruct active callee/caller state from disk and block ambiguous returns.
- Phase advancement logic: when a call phase is approved, write the return frame and activate/select the callee instead of simply advancing the caller; when the callee completes, validate the expected completion and restore the caller at the next phase.
- `contracts-verify` / `framework:verify`: validate target blueprint existence, target workspace existence, no nested call inside an active call, phase-contract classification for every appended phase, and call-return metadata shape.
- The three builder blueprints: append opt-in checkpoint, call `seo/technical-seo-audit`, call `website/technical-seo-fix`, and return/finalize gate after `analytics-apply-execute`.

The first builder tail should read like normal phase flow, not a hidden script:

```text
analytics-apply-execute
  -> technical-seo-audit-opt-in       (manual/user checkpoint)
  -> technical-seo-audit-call         (system call phase, invokes seo/technical-seo-audit)
  -> technical-seo-fix-call           (system call phase, invokes website/technical-seo-fix)
  -> technical-seo-return-finalize    (manual/user checkpoint)
```

Each new boundary needs `## Phase Contracts` rows, because the existing verifier requires every frontmatter phase to be classified and flags unknown or unclassified phases. `.claude/workflow/scripts/contracts-verify.ts`, `.claude/workspaces/website/blueprints/national-brand-website.md`

# Risks

The main risk is pretending this is "just metadata." It is not. The metadata is additive, but the orchestrator must learn a new composition rule. If the final synthesis preserves the phrase "no new orchestrator phase semantics" literally, Codex would change the recommendation to **kill** and use the manual fallback. The workable constraint is no new phase-kind/mode/gate, not no orchestrator behavior. `.claude/workflow/orchestrator.md`, `.claude/hooks/infrastructure/hook-state.ts`

The second risk is overloading compaction resume. `admin-create-resume-state` has the right family resemblance but the wrong lifecycle trigger and safety semantics. If call/return uses `awaiting_operator_resume`, the framework will confuse a deliberate blueprint excursion with a parked session waiting for operator dispatch. `.claude/workflow/orchestrator/compact-boundary-resume.md`, `.claude/schemas/resume-state.schema.yaml`

The third risk is corrupting active workspace assumptions during shared promotion. `shared-promotion.ts` derives the local and shared roots from the active workspace, so the SEO audit must complete while `seo` is active and the website fix must consume after `website` is active again. The return frame must not restore the caller before shared promotion and callee checkpoint completion have settled. `.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/workspaces/seo/blueprints/technical-seo-audit.md`

The fourth risk is same-workspace calls. Calling `website/technical-seo-fix` from a website builder means the return frame cannot be keyed only by workspace. It must distinguish caller blueprint from callee blueprint in the same workspace and preserve the caller's phase index separately from the callee's runtime progress. `.claude/workspaces/website/blueprints/technical-seo-fix.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`

The fifth risk is schema drift. The frontmatter validator validates declared schema fields but does not reject unknown phase fields generically, while the schema is still the durable vocabulary surface. The implementation should add explicit schema fields and verifier coverage rather than relying on ignored unknown metadata. `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `.claude/schemas/blueprint.schema.yaml`, `.claude/workflow/scripts/contracts-verify.ts`

# Simpler Alternative

If synthesis decides the no-new-orchestrator-semantics bar is literal, use the manual fallback:

1. Append an opt-in checkpoint after `analytics-apply-execute`.
2. If approved, instruct the operator to run `admin-activate-workspace seo` and `admin-select-blueprint technical-seo-audit`.
3. Let `technical-seo-audit` promote its shared pack.
4. Instruct the operator to return to `website` and run `technical-seo-fix`.
5. Add a final website checkpoint that records the applied/follow-up state.

This fallback is lower implementation risk but loses the main product value: the builder walk no longer owns the round trip. It keeps today's mental model but leaves the operator doing the choreography manually, which is exactly the gap the issue was opened to remove. `.claude/workspaces/website/blueprints/technical-seo-fix.md`, `.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/admin-select-blueprint/SKILL.md`

# Checklist

- [ ] Reword the go/kill bar in synthesis from "no new orchestrator semantics" to "no new phase-kind, mode, gate class, or nested call stack; additive orchestrator composition rule allowed."
- [ ] Define the `invokes_blueprint` phase metadata in `blueprint.schema.yaml` with required `workspace`, `blueprint`, `return_to`, and explicit input/handoff mapping fields.
- [ ] Add verifier coverage that fails unknown target workspace/blueprint references, missing call metadata, nested active calls, unclassified appended phases, and missing Phase Contracts rows.
- [ ] Add a workspace-runtime return-frame field that records caller workspace, caller blueprint, caller phase/index, callee workspace, callee blueprint, call id, expected completion condition, and expected handoff/deliverable path.
- [ ] Keep root `/.spec/orchestrator/state.md` focused on active workspace selection; do not move call-stack ownership there unless implementation proves same-workspace calls cannot be represented otherwise.
- [ ] Preserve `admin-create-resume-state` for compaction resume; borrow its digest/freshness ideas without using `awaiting_operator_resume` as the call-return state.
- [ ] Specify the call start rule: on an approved call phase, write return frame, activate target workspace if needed, select target blueprint, and begin at its first phase.
- [ ] Specify the callee completion rule: after callee final checkpoint/verification, validate expected outputs, clear the callee side of the frame, reactivate the caller workspace, restore caller blueprint/index, and advance to the caller's next phase.
- [ ] Specify same-workspace behavior for `website` builder -> `website/technical-seo-fix`; caller and callee must be distinguished by blueprint and phase index, not workspace alone.
- [ ] Append the SEO tail to `national-brand-website`, `local-business-website`, and `ecommerce-website` after `analytics-apply-execute`.
- [ ] Keep `advertising-landing-page` and `technical-seo-fix` out of the builder append set.
- [ ] Keep `technical-seo-audit` and `technical-seo-fix` internals unchanged except for any narrowly required return-gate metadata surfaced by the orchestrator plan.
- [ ] Thread deployed URL from the deployment/analytics tail into `technical-seo-audit`.
- [ ] Thread site slug, shared audit pack path, Astro project path, and selected remediation pack into `technical-seo-fix`.
- [ ] Add Phase Contracts rows for opt-in, audit call, fix call, and return/finalize boundaries in all three builder blueprints.
- [ ] Verify shared promotion still happens while `seo` is active and consumption happens after `website` is restored.
- [ ] Add startup/resume documentation for recovering an interrupted call-return flow from persisted state, including cross-workspace and same-workspace calls.
- [ ] Add regression tests for skip path, successful cross-workspace audit call, successful same-workspace fix call, callee checkpoint preservation, shared-pack handoff, compaction/resume during active call, and nested-call rejection.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Claude's position is strong, and it changes one part of my recommendation: the return frame should probably live on the root activation sentinel, not primarily on the caller workspace state. My earlier preference for caller workspace ownership was based on keeping the sentinel focused on active workspace selection, but Claude correctly identifies the same-workspace call as the sharper test. `admin-select-blueprint` writes `blueprint`, `phase`, and `current_phase_index` into the active workspace runtime; for `website` builder -> `website/technical-seo-fix`, that is the caller's own runtime file, so a caller-workspace frame would sit in the same file that the callee selection overwrites. A nullable root-sentinel `blueprint_call` frame is the cleaner one-level lock and the better session-boundary lookup point. `.claude/skills/admin-select-blueprint/SKILL.md`, `.claude/schemas/state-root.schema.yaml`, `.claude/workflow/orchestrator/startup.md`

I also accept Claude's correction on `workflow_state`: do not extend it for v1 and do not use `awaiting_operator_resume`. The resume-state mechanism is a compaction dispatch park, and `compact-boundary-resume.md` says it blocks normal dispatch until the parked handoff is verified and explicitly authorized. That would be actively confusing during a same-workspace blueprint call, where the callee still needs to walk normally. The root frame should be the park; compaction resume should remain an orthogonal feature that can park the currently active callee if the operator asks to compact mid-excursion. `.claude/workflow/orchestrator/compact-boundary-resume.md`, `.claude/schemas/resume-state.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml`

Where I still want synthesis to be careful is Claude's phrase "no new walk semantics." The design is valid because it adds no new phase kind, no new gate class, and no nested call stack, but it still adds a new orchestrator composition rule: when a manual-shaped phase carries `invokes_blueprint`, the orchestrator does not treat that phase like an ordinary manual completion. It writes a frame, activates/selects a callee, walks that callee, restores the caller, and only then clears the frame. That is acceptable, but the plan should name it honestly so implementation does not under-spec the runbook, startup repair rule, and tests. `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`

I prefer an object-shaped `invokes_blueprint` field over a bare string unless implementation deliberately keeps all call context in ordinary `inputs`. Claude's `seo/technical-seo-audit` string is elegant and fits package-qualified resolution, but the issue's acceptance criteria require input threading and handoff expectations: deployed URL into the audit, promoted pack/site slug into the fix, and an expected completion/output condition for return. If those stay in normal phase `inputs` and root-frame `call_context`, a string is enough. If they need to be statically visible at the call site, use a small object. Either way, `framework:verify` must resolve the target workspace/blueprint, reject nested calls in v1, reject parallel call phases, and classify appended phases in `## Phase Contracts`. `.claude/schemas/blueprint.schema.yaml`, `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/validation/validate-yaml-frontmatter.ts`

I am not convinced the first application should collapse the return gate into `seo-fix-call` without an explicit synthesis decision. Claude's three-phase tail is lower phase count, and checkpoint-after-call can plausibly serve as the return gate. My four-phase tail keeps the operator-confirmed return/finalize moment visible as its own phase, which better matches the planning brief's "return gate back in the builder" language and gives Phase Contracts a named boundary for "the excursion is summarized and the builder is done." The implementation plan can choose either, but it must not hide the return gate inside callee completion prose. `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`

My revised synthesis recommendation is therefore: **go**, adopt Claude's root-sentinel `blueprint_call` frame and no-`workflow_state` extension, keep the feature framed as an explicit orchestrator runbook plus verifier coverage, and decide the phase-tail shape by visibility versus phase count. The manual fallback remains only a no-go fallback; Claude is right that it cannot provide true mid-walk re-entry because `admin-select-blueprint technical-seo-fix` would overwrite the website builder's runtime without a frame. `.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/admin-select-blueprint/SKILL.md`, `.claude/workspaces/website/blueprints/technical-seo-fix.md`

### Rebuttal Of Rebuttal

This extra round mostly closes the engineering forks rather than opening new ones. I accept Claude's clarification that my "phase advancement logic" wording should not be implemented as a change to `hook-state.ts`; the call-return rule should live in the new runbook, with deterministic hook advancement left intact for ordinary skill phases and checkpoint approvals. `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/posttool/posttool-core.ts`

I also accept the v1 string shape for `invokes_blueprint`. My object-shaped sketch was trying to make input threading visible, but Claude's validator point is decisive for lowest net complexity: nested phase item objects are only shallow-checked today, while a package-qualified string can be pattern-checked immediately and target-resolved by `framework:verify`. The synthesis should keep input/default threading in ordinary `inputs` plus root-frame `call_context`, and reserve a structured object for a later issue only if a called blueprint lacks its own input checkpoint. `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `.claude/workflow/scripts/contracts-verify.ts`, `.claude/schemas/blueprint.schema.yaml`

I accept "no hook enforcement changes" only in that narrow sense. The implementation still needs explicit verifier work, startup/runbook rules, and Phase Contracts rows; otherwise `invokes_blueprint` becomes ignored metadata. This is not a disagreement with Claude's position so much as a wording guard for synthesis. `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/workflow/orchestrator/startup.md`

On the return gate, I no longer think the fourth phase should block synthesis. Claude's three-phase tail is the lower-complexity v1 if the `seo-fix-call` checkpoint is named and presented as the builder return gate after the callee has completed, and if the Phase Contracts row makes that boundary explicit. If synthesis cannot make that visibility clear, the explicit `technical-seo-return-finalize` phase remains the safer fallback; but I would now choose the three-phase tail first. `.claude/hooks/infrastructure/hook-state.ts`, `.claude/workflow/scripts/contracts-verify.ts`

Claude's new git-signal finding should become an implementation acceptance criterion. A called blueprint finishing is still a real blueprint completion, so the runbook must let existing final-phase commit/merge signal handling settle before restoring the caller and clearing `blueprint_call`; otherwise the return could race the callee's normal completion machinery. `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/posttool/posttool-core.ts`

My final recommendation after the extra debate is: go with root-sentinel `blueprint_call`, string `invokes_blueprint`, no workspace-state frame, no `workflow_state` extension, no `hook-state.ts` advancement changes, a `blueprint-call.md` runbook, hard `framework:verify` coverage, and the three-phase builder tail with explicit return-gate wording. `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/skills/admin-select-blueprint/SKILL.md`, `.claude/schemas/state-root.schema.yaml`

## Addendum Log

- 2026-06-11: Placeholder created during issue scaffold.
- 2026-06-11: Codex wrote an independent detailed planning position from `planning/plan.md` and configured live grounding, without reading the peer consultant file.
- 2026-06-11: Codex wrote the planning rebuttal addendum after reading Claude's independent position only, conceding the root-sentinel frame and preserving the remaining synthesis forks.
- 2026-06-11: Codex wrote the explicit rebuttal-of-rebuttal addendum, accepting the narrowed v1 shape and leaving synthesis to codify the remaining return-gate wording.
