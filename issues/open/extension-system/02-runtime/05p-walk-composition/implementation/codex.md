# Position

Codex's implementation position is that this leaf should execute as a narrow orchestrator-documentation/runtime-contract change, not as hook, schema, admin-skill, or verification-script work. The implementation brief on disk is still a scaffold that says it is awaiting planning synthesis, while the sibling planning brief already contains the approved D1-D9 runtime decision; implementation synthesis should therefore rewrite `implementation/plan.md` from `planning/plan.md` before this leaf is marked execution-ready.

The execution surface should stay exactly where the planning synthesis placed it: create `.claude/workflow/orchestrator/extension-composition.md`, add one Runbook Trigger Map row in `.claude/workflow/orchestrator.md`, and add small cross-links from `.claude/docs/extensions.md` and `.claude/workflow/orchestrator/state-and-modes.md`. The existing schemas already expose the consumed fields: blueprint `extension_points[].{after_phase,extension_ids}`, workspace `selected_extension_ids` plus `extension_selection_log`, and extension `phases[]` plus `contributions[].{target_phase,subroutines,inputs}` (`.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/schemas/extension.schema.yaml`).

No implementation step should add a composed-sequence state field or materialize selected extension phases at selection time. The surrounding workflow precedent rebuilds runtime intent from durable state plus blueprint/resume surfaces, and handoff drafting already has a dedicated resolver lane for producing target handoffs at draft time (`.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/orchestrator/compact-boundary-resume.md`, `.claude/workflow/orchestrator/handoff-drafting.md`).

# Recommended Direction

Implement the synthesis as four small documentation edits after first repairing `implementation/plan.md` during implementation synthesis:

1. Create `.claude/workflow/orchestrator/extension-composition.md` as the single canonical runbook for effective-walk derivation, attach-boundary detection, contribution merging, resume behavior, and the worked yes/no selection example. This is a justified new file because the existing orchestrator runbooks are one-concern operational references and no current file owns extension composition (`.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`, `.claude/workflow/orchestrator/handoff-drafting.md`).
2. Register that runbook in `.claude/workflow/orchestrator.md` with one trigger-map row for phases that carry active extension selections, matching the existing trigger-map routing style (`.claude/workflow/orchestrator.md`).
3. Add a concise link from `.claude/docs/extensions.md` to the runbook while leaving the single-extension authoring and contribution-merge rule on that page as the DRY source for append/input-collision semantics (`.claude/docs/extensions.md`).
4. Add a concise link from `.claude/workflow/orchestrator/state-and-modes.md` near the extension selection fields to the runbook's attach-boundary predicate, so 04p and resume behavior share the same boundary vocabulary (`.claude/workflow/orchestrator/state-and-modes.md`).

The runbook should say the effective walk is derived per use from blueprint `phases[]`, blueprint `extension_points[]`, workspace `selected_extension_ids`, and the extension registry manifests. For each base phase, it should emit the base phase, find matching attach points by `after_phase`, iterate each attach point's `extension_ids` allowlist in blueprint order, filter to selected ids, then splice each selected extension manifest's `phases[]` in manifest order (`.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/schemas/extension.schema.yaml`).

The boundary predicate should be copied from planning D2 without weakening it: an attach point is passed only when the anchor `after_phase` is phase-complete, including log registration, deterministic verification, required shared-output promotion, and checkpoint approval when the phase carries `checkpoint: true`. A phase that is active, blocked, failed, awaiting verification, or checkpoint-waiting has not passed the attach point (`.claude/docs/phase-lifecycle.md`, `.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/orchestrator/startup.md`).

The contribution-merge section should describe only the runtime and multi-extension dimension: merge when drafting the target phase handoff, keep the target phase's own `inputs` and `subroutines[]` first, then append selected extension contributions in insertion order and manifest contribution order, halting on input-key collision or exact duplicate final subroutine entry. The duplicate-subroutine halt is necessary because `handoff.subroutines` is an ordered verbatim execution contract, not a deduped set (`.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/handoff-schema.md`).

The runbook should cite `.claude/docs/extensions.md` for the single-extension contribution-merge rule and should not restate that rule in parallel prose. Mini-blueprint can be cited as precedent for runtime validation against the skill-shape contract, but the owning validation contract is the skill-shape contract plus handoff schema (`.claude/docs/extensions.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/handoff-schema.md`).

# Risks

- The immediate risk is process drift: `implementation/plan.md` is still a placeholder despite the leaf being in `I-draft`. Execution should not start from that scaffold; synthesis must first turn the planning D1-D9 decision into the implementation contract.
- Duplicating `.claude/docs/extensions.md` contribution prose inside the new runbook would create two sources of truth for append and input-collision behavior. Keep the runbook focused on runtime timing, multi-extension order, and duplicate-subroutine rejection.
- A shortened boundary predicate would close 04p's add/remove gate too early, especially around checkpointed anchor phases and shared-output promotion. The implementation should preserve the full phase-complete wording.
- Adding schema fields, hook checks, verify scripts, or admin skill changes would exceed this leaf. The relevant schema fields already exist, admin selection belongs to 04p, and static/dangling enforcement belongs to 06s.
- The worked example can accidentally read like a fixture contract. Label it as fixture-shaped and illustrative so 07s remains the owner of the actual fixture proof.

# Simpler Alternative

The tempting smaller path is to expand `.claude/docs/extensions.md` with the whole runtime rule and skip a new orchestrator runbook. I do not recommend that. `extensions.md` is the authoring/vocabulary page, while the runtime walk belongs with orchestrator runbooks and needs trigger-map routing for operator use (`.claude/docs/extensions.md`, `.claude/workflow/orchestrator.md`).

An even smaller path is to leave the implementation brief as-is and rely on the planning synthesis during implementation. I also reject that. The lifecycle model treats `implementation/plan.md` as the execution plan, so the next synthesis pass should repair that canonical file before any `I-ready` approval (`issues/.scripts/lifecycle.ts`).

# Checklist

- [ ] In implementation synthesis, rewrite `implementation/plan.md` from the planning D1-D9 decision before any execution-ready transition.
- [ ] Keep the implementation target list to `.claude/workflow/orchestrator/extension-composition.md`, `.claude/workflow/orchestrator.md`, `.claude/docs/extensions.md`, and `.claude/workflow/orchestrator/state-and-modes.md`.
- [ ] In the new runbook, document derived effective-walk composition, blueprint-order multi-extension insertion, ordinary phase semantics for inserted phases, and the absent/empty-selection baseline.
- [ ] Copy the full phase-complete attach-boundary predicate from planning D2, including checkpoint approval and shared-output promotion.
- [ ] Document handoff-time contribution merge order and halt-on-conflict behavior without duplicating the single-extension rule already owned by `.claude/docs/extensions.md`.
- [ ] Include a fixture-shaped yes/no example that shows baseline sequence, spliced sequence, and target handoff contributions.
- [ ] Verify with `git --no-pager diff -- .claude/workflow/orchestrator/extension-composition.md .claude/workflow/orchestrator.md .claude/docs/extensions.md .claude/workflow/orchestrator/state-and-modes.md`.
- [ ] Verify with targeted `rg` checks that the new runbook is linked from the orchestrator trigger map, `extensions.md`, and `state-and-modes.md`.
- [ ] Do not change schemas, hooks, verify scripts, admin-select-blueprint surfaces, or mini-blueprint behavior in this leaf.

## Rebuttal Addendum

Claude's implementation position is compatible with Codex's core direction: four markdown surfaces, one new orchestrator runbook, three cross-reference edits, no schema/hook/admin/verify-script changes, and docs-grade verification rather than code-regression gates. I agree with that execution shape because the live consumed fields already exist in the blueprint, workspace-state, and extension schemas, while the orchestrator trigger map is the right routing surface for a new runtime runbook (`.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/schemas/extension.schema.yaml`, `.claude/workflow/orchestrator.md`).

Claude improves my initial position in one material way: the implementation plan must prevent D2's "record verbatim in 04p" wording from becoming a cross-leaf edit by this leaf. The planning brief explicitly says this leaf is files-disjoint from `04p-selection-flow` because this leaf owns orchestrator workflow runbook surfaces while 04p owns the admin-select-blueprint/operator-selection surface; therefore 05p execution should put the canonical predicate in `.claude/workflow/orchestrator/extension-composition.md`, link it from `.claude/workflow/orchestrator/state-and-modes.md`, and verify the change set touches no path under `issues/open/extension-system/02-runtime/04p-selection-flow/`. Any verbatim copy into 04p's plan should be a 04p-owned edit or synthesis carry-forward, not part of this leaf's implementation.

I also agree with reusing the existing `search-console-handoff` illustrative shape for the worked example. It is already the extension authoring example, including an inserted `search-console-evidence` phase, a `render-report` target, a contributed `validation/source-citation-check` subroutine, and a `search_console_evidence_path` input, so reusing it avoids inventing a second vocabulary and keeps the new runbook aligned with the authoring page (`.claude/docs/extensions.md`).

Two details should stay crisp during synthesis. First, "no code gate applies" should not become "verification is informal"; the execution plan still needs explicit docs verification: scoped `git --no-pager diff`, internal-link target checks, a hand trace of the D1 example, a DRY check against `.claude/docs/extensions.md`, and a no-04p-paths check. Second, I would keep the V1 envelope visible as its own runbook section unless synthesis can preserve the same prominence inside `## Scope`, because "derived, never persisted" is the load-bearing invariant behind resume safety and late pre-attach add/remove behavior (`.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/orchestrator/compact-boundary-resume.md`).

Net: Claude's position should be adopted as a refinement, not as a competing path. The implementation synthesis should merge Codex's stale-plan warning and four-surface scope with Claude's files-disjoint guardrail, existing-example reuse, and docs-specific verification checklist.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Codex independent implementation position written from the placeholder implementation brief plus the approved planning synthesis, without reading `implementation/claude.md`.
- 2026-06-14: Codex rebuttal addendum written against Claude's independent implementation position; Claude's rebuttal addendum was not read.
