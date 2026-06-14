# Implementation Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `02-runtime`
Issue root: `issues/open/extension-system/02-runtime/05p-walk-composition/`
Execution mode: parallel (files-disjoint with `04p-selection-flow`: this leaf owns orchestrator workflow runbook surfaces under `.claude/workflow/orchestrator/`; 04p owns the admin-select-blueprint skill surface)
Dependency barrier: all `01-contracts` leaves merged so the extension, blueprint, and state contracts exist. Confirmed satisfied on disk (`.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/schemas/extension.schema.yaml`, `.claude/docs/extensions.md`).

Status: Synthesized from approved planning decision (D1-D9) and both implementation consultant files. Awaiting operator approval to execute (`I-ready`).

## Inherited Intent Snapshot

- **Requested change:** Land the runtime composition rule as orchestrator documentation: how the effective phase sequence is derived from blueprint plus selected extensions, how the attach-point boundary is detected, and how extension contributions merge into downstream phase handoffs.
- **Execution outcome sought:** One new orchestrator runbook plus three cross-reference edits that, taken together, let two independent implementers derive the same effective sequence and the same merged handoffs, and let `04p` and a resumed session read the same attach-point boundary answer.
- **Why this implementation matters now:** This is the semantic core of the extension mechanism. The verification wave (`06s`) is barrier-blocked on these semantics being documented before it can encode them into blocking checks; `04p`'s add/remove gate is blocked on the boundary predicate.
- **Constraints and exclusions:** Documentation-only. No `.ts`, schema, hook, or verify-script changes. No admin-skill changes (04p owns the operator surface). No new handoff field. No persisted composed-sequence state field. No nesting or divergent-branch behavior. No runtime mutation of skills. Mini-blueprint behavior unchanged.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means one new runbook and three link edits, reusing the `search-console-handoff` illustration already printed in `.claude/docs/extensions.md` rather than authoring a second worked-example vocabulary.
- **Execution trigger:** Operator approval of this implementation synthesis (`I-ready`).

## Implementation Scope

A documentation-only change across exactly four markdown files:

1. **New:** `.claude/workflow/orchestrator/extension-composition.md` — the canonical runtime runbook (derivation, boundary predicate, multi-extension ordering, contribution merge, resume, checkpoint/verification semantics, worked example, forward verification handoff).
2. **Edit:** `.claude/workflow/orchestrator.md` — one Runbook Trigger Map row routing phases that carry active extension selections to the new runbook (D6).
3. **Edit:** `.claude/docs/extensions.md` — repoint the `## Boundaries` "composition walk is defined by the walk-composition leaf" sentence at the new runbook; leave its `## Contribution Merge` section as the single-extension append/collision rule owner (D4 DRY boundary).
4. **Edit:** `.claude/workflow/orchestrator/state-and-modes.md` — link the boundary predicate from the line that already names `selected_extension_ids:` / `extension_selection_log:` (D6).

Because no code is touched, the code-regression gates (`bun run hooks:typecheck`, `bun run hooks:verify`) are not the verification surface. The real regression risks are documentary: dead internal links, DRY drift against `extensions.md`, a worked example that does not reproduce the D1 algorithm, and boundary-predicate wording that drifts from the live `## Phase Completion State` contract in `state-and-modes.md`.

## Non-Goals

- No admin-select-blueprint or any operator-surface change (04p owns it).
- No hook source, no verify script, no `framework:verify` change (the verification wave / `06s` owns enforcement).
- No schema field added or modified — the consumed fields already exist (`extension_points[].{after_phase,extension_ids}`, `selected_extension_ids`, `extension_selection_log`, extension `phases[]`, `contributions[].{target_phase,subroutines,inputs}`).
- No new handoff field; contributions ride the existing `inputs:` / `subroutines:` lanes (decision 4).
- No persisted composed-sequence state field (D1: derive per step).
- No nesting or divergent-branch behavior (decision 1).
- No runtime mutation of skills (decision 5).
- No change to `mini-blueprint-plan.md` behavior — it remains the post-attach escape hatch.
- No verbatim write into any path under `04p-selection-flow/` (preserves the files-disjoint parallelization claim — see Risks and the 04p Boundary Recording Resolution).

## Deliverables

The new runbook `.claude/workflow/orchestrator/extension-composition.md`, authored in the host single-concern runbook shape (mirror `mini-blueprint-plan.md`: `## Scope` → concern sections → `## Non-Goals`), with these sections, each carrying its locked content from D1-D9:

- `## Scope` — read this when the current phase carries active extension selections; this runbook owns the runtime composition rule only. State the v1 envelope here (insert-or-skip only; inserted phases are ordinary blueprint-shaped phase entries; no nesting; the composed sequence is derived, never persisted), matching how `mini-blueprint-plan.md` states its no-new-mode envelope inside `## Scope`. Keep the "derived, never persisted" invariant prominent — promote it to its own line so it is not buried.
- `## Effective Sequence Derivation` (D1) — the seven-step pure function against the live field names (`phases[]`, `extension_points[].after_phase`, `extension_points[].extension_ids`, `selected_extension_ids`); the determinism contract; the absent/empty-selection baseline case.
- `## Attach-Point Boundary Predicate` (D2) — An attach point is passed when its `after_phase` is phase-complete under the normal phase lifecycle: execution log registered, deterministic deliverable verification passed, required shared-output promotion done, and checkpoint-gate approved when the anchor phase carries `checkpoint: true`. Also include the explicit not-passed list (active, blocked, failed, awaiting verification, checkpoint-waiting) and resume-safe derivation from durable state plus logs/gates. Cite `.claude/workflow/orchestrator/state-and-modes.md` `## Phase Completion State` as the completion source of truth so the two never drift.
- `## Multi-Extension Ordering` (D3) — inter-extension order = `extension_ids` allowlist order filtered by selection; intra-extension = manifest `phases[]` order; name `02p-blueprint-attach-fields` as the owner of the `extension_ids` ordering field without redefining it.
- `## Contribution Merge` (D4) — merge timing (only when drafting the target phase handoff, inside the existing resolver lane named by `.claude/workflow/orchestrator/handoff-drafting.md`); merge order (target phase's own `inputs`/`subroutines[]` first, then selected-extension `contributions[]` in insertion order and manifest contribution order); the two halt rules (halt on exact-duplicate final `subroutines` entry, halt on `inputs` key collision); tie to the verbatim-carry contract (`.claude/workflow/skill-shape-contract.md#blueprint-phase-target-encoding`, `#mode-independent-dispatch`; `.claude/workflow/orchestrator/handoff-schema.md`). Reference `.claude/docs/extensions.md` `## Contribution Merge` for the single-extension append/collision rule; do not restate it.
- `## Merged-Array Validation` (D5) — bind on-disk existence and verbatim-carry validation of the merged `subroutines` array to `skill-shape-contract.md#mode-independent-dispatch` and `#blueprint-phase-target-encoding` plus the handoff-schema `subroutines` field; cite mini-blueprint Subroutine Validation only as precedent; leave static/dangling enforcement to `06s`.
- `## Resume` (D7) — startup/resume recompute the sequence from blueprint + registry manifests + workspace state; existing state, Recent Actions, handoffs, verification gates, and checkpoint gates decide completion; no new mode, gate type, or composed-sequence field.
- `## Checkpoint And Verification Phases` (D8) — inserted phases set checkpoint gates identically to ordinary phases (`.claude/docs/phase-lifecycle.md`); a bundle's semantic check is an ordinary inserted verification phase (`.claude/workflow/phase-decomposition-rules.md`).
- `## Worked Example` (H) — the yes/no walk built on the existing `search-console-handoff` illustration, explicitly labeled illustrative/fixture-shaped so `07s-fixture-extension` remains the owner of the real registry fixture (see Ordered Execution Structure, Step 2).
- `## Forward Verification Handoff` (D9) — the `06s-verify-gates` expectations.
- `## Non-Goals` — the five preservation constraints.

Plus the three cross-reference edits in items 2-4 of Implementation Scope.

## Risks

- **Cross-leaf write breaks files-disjoint (highest).** Planning D2 / Workstream B says the predicate "must be recorded verbatim in `04p-selection-flow`'s plan." If this leaf's execution edits any path under `issues/open/extension-system/02-runtime/04p-selection-flow/`, it violates the parallel files-disjoint claim that authorizes 04p and 05p to run concurrently. Resolution (see 04p Boundary Recording Resolution below): this leaf owns the canonical predicate prose in the runbook; the verbatim recording into 04p's plan is a 04p-owned edit, not part of this leaf's change set. Verification: this leaf's diff touches no path under `04p-selection-flow/`.
- **DRY drift against `extensions.md` (high).** The runbook must reference, not restate, the single-extension append/collision rule that already lives in `.claude/docs/extensions.md` `## Contribution Merge`. Verification: a deliberate read pass confirming the runbook links that section rather than reproducing its sentences.
- **Boundary-predicate wording drift (high).** `state-and-modes.md` `## Phase Completion State` lists log + deterministic verification + shared promotion, then checkpoint gate. The runbook's predicate must read as the same contract plus the explicit checkpoint-approval clause, not a reworded near-copy that can diverge later. Verification: the runbook cites that section as the completion source of truth.
- **Worked example that does not actually derive (medium).** A hand-waved example that asserts outputs without walking D1 step by step is the most likely real defect for a docs leaf. Verification: trace the seven steps explicitly so a reader reproduces both outputs.
- **Dead or wrong relative links (medium).** `.claude/docs/extensions.md` links into `.claude/workflow/orchestrator/` cross a directory boundary; the relative path differs from the orchestrator-internal `./orchestrator/...` form. Verification: open each link target and confirm the heading exists.
- **Trigger-map ambiguity (low).** The new trigger ("current phase carries active extension selections") must not read as overlapping the `invokes_blueprint:` or mini-blueprint rows. Verification: the row's Key Protocol column scopes it to derivation/boundary/merge only.

## 04p Boundary Recording Resolution

Planning D2 and Workstream B carry an instruction that, taken literally, conflicts with this leaf's own parallelization claim: the boundary predicate "must be recorded verbatim in `04p-selection-flow`'s plan before either leaf is execution-ready," yet `04p-selection-flow/` is outside this leaf's files-disjoint surface. Both implementation consultants independently resolved this the same safe way, and synthesis adopts it:

- This leaf (`05p`) owns the **canonical** boundary-predicate prose, which lives in `.claude/workflow/orchestrator/extension-composition.md` `## Attach-Point Boundary Predicate` and is linked from `.claude/workflow/orchestrator/state-and-modes.md`.
- The "record verbatim in 04p's plan" step is a **04p-owned edit or synthesis carry-forward** — 04p cites the canonical predicate by anchor (or copies it under its own track). It is not part of `05p`'s execution change set.
- `05p` execution therefore touches no path under `04p-selection-flow/`, preserving the files-disjoint claim that authorizes the two leaves to run in parallel.

This reconciles the literal planning wording with the parallelization contract without weakening the predicate or the coupling: 04p and a resumed session still read one identical boundary answer, sourced from the canonical runbook prose.

## Ordered Execution Structure

**Step 1 — Author `extension-composition.md` as the single source of truth.** Create the runbook in the `mini-blueprint-plan.md` single-concern shape (`## Scope` → concern sections → `## Non-Goals`) with the section map listed under Deliverables. Write the D1 derivation as an explicit seven-step pure function against live field names, with the determinism contract and the absent/empty-selection baseline. Write the D2 predicate citing `state-and-modes.md` `## Phase Completion State`, with the explicit checkpoint clause and not-passed list. Write D3 ordering naming `02p-blueprint-attach-fields` as the field owner. Write D4 merge (resolver-lane timing per `handoff-drafting.md`, merge order, halt-on-duplicate-subroutine, halt-on-input-collision) and reference `extensions.md` `## Contribution Merge` without restating it. Write D5 validation provenance bound to `skill-shape-contract.md` + handoff schema. Write D7 resume and D8 checkpoint/verification sections. Write the D9 forward handoff. Write `## Non-Goals`.

**Step 2 — Build the worked example on the existing vocabulary, labeled illustrative.** `.claude/docs/extensions.md` carries an illustrative `search-console-handoff` extension that inserts a `search-console-evidence` phase and contributes `validation/source-citation-check` plus a `search_console_evidence_path` input to a `render-report` target phase. Reuse that exact shape so the runbook and the authoring page tell one story, and explicitly label the example fixture-shaped / illustrative so `07s-fixture-extension` remains the owner of the real registry fixture. Show: (a) a fixture blueprint with a `render-report` phase and an `extension_points[]` entry `{after_phase: <prior>, extension_ids: [search-console-handoff]}`; (b) the not-selected derivation yielding the baseline `phases[]` verbatim; (c) the selected derivation yielding the spliced sequence; (d) the `render-report` handoff after merge in `handoff-v1` shape (`.claude/workflow/orchestrator/handoff-schema.md`), with the contributed subroutine appended after the phase's own subroutines and indistinguishable from a blueprint-declared one.

**Step 3 — Wire the three references.** Add the trigger row to the existing table in `.claude/workflow/orchestrator.md`: `| Current phase carries active extension selections | [extension-composition.md](./orchestrator/extension-composition.md) | Derive effective sequence, detect attach-point boundary, merge contributions |`. In `.claude/docs/extensions.md` `## Boundaries`, turn the "composition walk is defined by the walk-composition leaf" sentence into a link to the runbook. In `.claude/workflow/orchestrator/state-and-modes.md`, link the boundary predicate from the existing `selected_extension_ids:` / `extension_selection_log:` line.

**Step 4 — Verify by hand-trace and link-check.** No code gate applies; correctness is the worked example reproducing D1 and every link resolving. Run the Regression Checklist below.

## Review Addendum

None yet.

## Regression Checklist

Docs-grade verification — no code gate applies; "no code gate" does not mean informal.

- [ ] Hand-trace the worked example through all seven D1 steps and confirm both walk outputs (not-selected baseline, selected spliced) match the prose.
- [ ] Open every internal link target and confirm the heading exists — especially the cross-directory `.claude/docs/extensions.md` → `.claude/workflow/orchestrator/extension-composition.md` link and its relative path form.
- [ ] Read-pass confirming the runbook references `.claude/docs/extensions.md` `## Contribution Merge` and does not restate the append/collision sentences (DRY).
- [ ] Confirm the boundary-predicate wording matches the live `## Phase Completion State` contract in `state-and-modes.md` plus the explicit checkpoint-approval clause.
- [ ] Confirm the merge section names the `handoff-drafting.md` resolver lane as the existing place the target handoff is produced (merge timing rides an existing path, not a new step).
- [ ] Confirm the worked example is explicitly labeled illustrative / fixture-shaped and does not read as the registry fixture contract owned by `07s`.
- [ ] Run `git --no-pager diff -- .claude/workflow/orchestrator/extension-composition.md .claude/workflow/orchestrator.md .claude/docs/extensions.md .claude/workflow/orchestrator/state-and-modes.md` and confirm the change set is exactly these four files.
- [ ] Confirm the change set touches no path under `issues/open/extension-system/02-runtime/04p-selection-flow/` (files-disjoint preserved).
- [ ] Confirm no admin skill, hook, verify script, schema, or `.ts` file was modified.

### Preservation constraints

- [ ] `mini-blueprint-plan.md` behavior unchanged (still the post-attach escape hatch).
- [ ] No new handoff field; contributions ride the existing `inputs:` / `subroutines:` lanes.
- [ ] No persisted composed-sequence state field introduced.
- [ ] No nesting or divergent-branch behavior.
- [ ] No runtime mutation of skills.

## Rollout Notes

Documentation-only and additive: one new runbook plus three link edits. No migration, no behavior change to running workflows, no schema or hook deployment. The runbook documents semantics the verification wave (`06s`) will later encode into blocking checks; until `06s` lands, the runbook is the authoritative human-readable contract and carries no enforcement of its own. No rollback artifact is needed beyond reverting the four-file diff.

## Done Means

The orchestrator has one documented runtime runbook that derives the effective phase sequence from blueprint plus selected extensions, defines when an attach point has been passed, and merges extension contributions into downstream handoffs through the existing lanes — precise enough that two independent implementers derive the same sequence and the same handoffs, and that `04p` and a resumed session read the same boundary answer. The runbook is registered in the orchestrator trigger map and cross-linked from `extensions.md` and `state-and-modes.md`, the worked example reproduces D1 step by step, and the change set is exactly the four documentation files with no path touched under `04p-selection-flow/`.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/docs/extensions.md`
- `.claude/docs/browser-packs.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/schemas/state-workspace.schema.yaml`
- `.claude/schemas/extension.schema.yaml`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/phase-decomposition-rules.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/orchestrator/handoff-drafting.md`
- `.claude/workflow/orchestrator/blueprint-call.md`
- `.claude/workflow/orchestrator/state-and-modes.md`
- `.claude/workflow/orchestrator/startup.md`
- `.claude/workflow/orchestrator/compact-boundary-resume.md`

## Doc/Code Tensions

- Resolved at planning synthesis and carried forward: the `01-contracts` field contracts are merged and live on disk despite empty `01-contracts/` issue planning folders; the composition rule is stated against the live field names.
- Resolved at planning synthesis and carried forward: subroutine-validation ownership. The mini-blueprint Subroutine Validation rule reads as a self-contained gate but defers to `skill-shape-contract.md#mode-independent-dispatch`; the durable owner is the skill-shape contract plus handoff schema, with mini-blueprint a precedent.
- Resolved at implementation synthesis: planning D2/Workstream B's "record verbatim in 04p's plan" instruction, taken literally, would force a cross-leaf write that breaks this leaf's files-disjoint claim. Reconciled by the 04p Boundary Recording Resolution above — 05p owns the canonical predicate; the verbatim recording into 04p is a 04p-owned edit, so 05p's change set stays within its own surface.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Both implementation consultant positions and rebuttal addendums written; convergent on a four-file documentation-only surface with no architectural fork.
- 2026-06-14: Implementation synthesis written — rewrote the scaffold into the execution contract from approved planning D1-D9 plus both consultant files. Adopts the four-file docs-only surface and the four-step execution order; folds in the convergent refinements (worked example reuses `search-console-handoff` and is labeled illustrative so `07s` owns the real fixture; merge timing anchored to the `handoff-drafting.md` resolver lane); and settles the 04p verbatim-vs-cite tension on the files-disjoint-safe side (05p owns the canonical predicate, 04p cites it). No decision fork remained; leaf left at `I-synth` pending approval to execute.
