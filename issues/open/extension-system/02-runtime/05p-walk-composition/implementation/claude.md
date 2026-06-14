# Position

This is a documentation-only execution. The approved planning brief (D1-D9) locks every semantic decision; the implementation question is purely *how to land the prose* across one new runbook plus a small set of cross-reference edits without breaking existing runbook contracts or duplicating rules that already live elsewhere.

The deliverable surface is exactly four files, all markdown, no code:

1. **New:** `.claude/workflow/orchestrator/extension-composition.md` (the runtime rule: derivation, boundary predicate, multi-extension order, contribution merge, resume, worked example, forward handoff).
2. **Edit:** `.claude/workflow/orchestrator.md` - add one Runbook Trigger Map row (D6).
3. **Edit:** `.claude/docs/extensions.md` - point its `## Boundaries` "composition walk" sentence at the new runbook (D6); leave its `## Contribution Merge` section as the single-extension rule owner (D4 DRY boundary).
4. **Edit:** `.claude/workflow/orchestrator/state-and-modes.md` - link the boundary predicate from the line that already names `selected_extension_ids:`/`extension_selection_log:` (D6).

No `.ts`, no schema file, no hook, no verify script. That means the usual code-regression gates (`bun run hooks:typecheck`, `hooks:verify`) are not the verification surface here. The real regression risks are documentary: dead internal links, DRY drift against `extensions.md`, a worked example that does not actually reproduce the D1 algorithm, and a boundary-predicate wording that drifts from the live `## Phase Completion State` contract in `state-and-modes.md` (`.claude/workflow/orchestrator/state-and-modes.md`).

One genuine execution boundary needs a call before the leaf is execution-ready: D2 / Workstream B says the predicate "must be recorded verbatim in 04p-selection-flow's plan." Writing into `04p-selection-flow`'s issue artifacts from *this* leaf's execution would break the leaf's own files-disjoint claim with 04p. See Risks - my recommendation is that this runbook is the single canonical home and 04p cites it by anchor, with any verbatim copy performed as a 04p-owned edit, not as part of this leaf's change set.

# Recommended Direction

**Land the runbook first as the single source of truth, then wire the three references to it, then verify by hand-tracing the worked example.** Concrete execution order:

**Step 1 - Author `extension-composition.md` in the host single-concern runbook shape.** Mirror `mini-blueprint-plan.md`'s structure exactly (`.claude/workflow/orchestrator/mini-blueprint-plan.md`): open with `## Scope` (when to read it), a short ownership sentence, then one section per concern, and close with `## Non-Goals`. Proposed section map, one section per planning workstream:

- `## Scope` - read this when the current phase carries active extension selections; this runbook owns the runtime composition rule only.
- `## V1 Envelope` - insert-or-skip only; inserted phases are ordinary blueprint-shaped phase entries; no nesting; the composed sequence is derived, never persisted (Workstream A).
- `## Effective Sequence Derivation` - the D1 seven-step pure function against live field names `phases[]`, `extension_points[].after_phase`, `extension_points[].extension_ids`, `selected_extension_ids` (`.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml`), plus the determinism contract and the absent/empty-selection baseline case (Workstream A).
- `## Attach-Point Boundary Predicate` - D2 "passed = `after_phase` phase-complete," enumerating log registration, deterministic verification, shared-output promotion, and checkpoint approval when `checkpoint: true`; explicit not-passed list; resume-safe derivation from durable state. Anchor it to the live `## Phase Completion State` contract (`.claude/workflow/orchestrator/state-and-modes.md`) so the two never drift (Workstream B).
- `## Multi-Extension Ordering` - inter-extension order = `extension_ids` allowlist order filtered by selection; intra-extension = manifest `phases[]` order; name `02p-blueprint-attach-fields` as the owner of the ordering field (Workstream C).
- `## Contribution Merge` - merge timing (handoff-draft time only), merge order, and the two halt rules (halt on exact-duplicate final `subroutines` entry, halt on `inputs` key collision), tied to the verbatim-carry contract (`.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`, `#blueprint-phase-target-encoding`; `.claude/workflow/orchestrator/handoff-schema.md`). Reference `.claude/docs/extensions.md` `## Contribution Merge` for the single-extension append/collision rule; do not restate it (Workstream D, D4/D5).
- `## Resume` - startup/resume recompute the sequence from blueprint + registry + state; existing state, Recent Actions, handoffs, verification gates, and checkpoint gates decide completion; no new mode/gate/field (Workstream E).
- `## Checkpoint And Verification Phases` - inserted phases set checkpoint gates identically to ordinary phases (`.claude/docs/phase-lifecycle.md`); a bundle's semantic check is an ordinary inserted verification phase (`.claude/workflow/phase-decomposition-rules.md`) (Workstream F).
- `## Worked Example` - the yes/no walk (Workstream H, detailed below).
- `## Forward Verification Handoff` - the `06s-verify-gates` expectations (Workstream I, D9).
- `## Non-Goals` - no admin/hook/verify changes, no new handoff field, no runtime skill mutation, no nesting, no persisted composed sequence (preservation constraints).

**Step 2 - Build the worked example on the vocabulary that already exists.** `extensions.md` carries an illustrative `search-console-handoff` extension that inserts a `search-console-evidence` phase and contributes `validation/source-citation-check` plus a `search_console_evidence_path` input to a `render-report` target phase (`.claude/docs/extensions.md`). Reuse that exact shape so the runbook and the authoring page tell one story instead of two. Show: (a) a fixture blueprint with a `render-report` phase and an `extension_points[]` entry `{after_phase: <prior>, extension_ids: [search-console-handoff]}`; (b) the "not selected" derivation yielding the baseline `phases[]` verbatim; (c) the "selected" derivation yielding the spliced sequence; (d) the `render-report` handoff after merge, showing `subroutines` and `inputs` in `handoff-v1` shape (`.claude/workflow/orchestrator/handoff-schema.md`) with the contributed subroutine appended after the phase's own subroutines and indistinguishable from a blueprint-declared one.

**Step 3 - Wire the three references.** Add the trigger row to the existing table in `.claude/workflow/orchestrator.md` (`| Current phase carries active extension selections | [extension-composition.md](./orchestrator/extension-composition.md) | Derive effective sequence, detect attach-point boundary, merge contributions |`). In `.claude/docs/extensions.md` `## Boundaries`, the sentence "The composition walk is defined by the walk-composition leaf" becomes a link to the runbook. In `.claude/workflow/orchestrator/state-and-modes.md`, link the boundary predicate from the existing `selected_extension_ids:`/`extension_selection_log:` line.

**Step 4 - Verify by hand-trace and link-check** (see Checklist). No code gate applies; correctness is the worked example reproducing D1 and every link resolving.

# Risks

- **Cross-leaf write breaks files-disjoint (highest).** D2 and Workstream B say the predicate is "recorded verbatim in 04p's plan." If this leaf's execution edits `issues/open/extension-system/02-runtime/04p-selection-flow/`, it violates the parallel files-disjoint claim that lets 04p and 05p run concurrently (`issues/open/extension-system/02-runtime/05p-walk-composition/planning/plan.md`). Smallest safe fix: this leaf owns the canonical predicate prose in the runbook; 04p references it by anchor (or copies it under its own track). Verification: this leaf's change set touches no path under `04p-selection-flow/`.
- **DRY drift against `extensions.md` (high).** The runbook must not restate the single-extension append/collision rule that already lives in `extensions.md` `## Contribution Merge` (`.claude/docs/extensions.md`). It is easy to "explain merge fully" and silently duplicate it. Verification: a deliberate grep/read pass confirming the runbook references that section rather than reproducing its sentences.
- **Boundary-predicate wording drift (high).** `state-and-modes.md` `## Phase Completion State` lists log + deterministic verification + shared promotion, then checkpoint gate (`.claude/workflow/orchestrator/state-and-modes.md`). The runbook's predicate must read as the same contract plus the explicit checkpoint-approval clause, not a reworded near-copy that can diverge later. Verification: the runbook cites that section as the source of truth for completion.
- **Worked example that does not actually derive (medium).** A hand-waved example that asserts an output without walking D1 step by step is the most likely real defect for a docs leaf. Verification: trace the seven steps explicitly in the prose so a reader reproduces both outputs.
- **Dead or wrong relative links (medium).** `.claude/docs/extensions.md` links into `.claude/workflow/orchestrator/` cross a directory boundary; the relative path differs from the orchestrator-internal `./orchestrator/...` form. Verification: open each link target and confirm the heading exists.
- **Trigger-map ambiguity (low).** The new trigger ("current phase carries active extension selections") must not read as overlapping the `invokes_blueprint:` or mini-blueprint rows. Verification: the row's Key Protocol column scopes it to derivation/boundary/merge only.

# Simpler Alternative

The leaf is already near-minimal (one new doc + three link edits), so the simplification worth weighing is *not adding a second worked-example vocabulary*: instead of authoring a fresh fixture, build the example entirely on the `search-console-handoff` shape already printed in `extensions.md`. That keeps the two pages mutually consistent and removes a maintenance surface. The fixture-extension leaf (`07s`) owns the real registry-resident fixture; this runbook only needs an illustrative trace, so borrowing the existing illustration is strictly less new material than inventing one.

A second simplification: rather than a standalone `## V1 Envelope` section, fold the envelope statement into `## Scope`'s opening, matching how `mini-blueprint-plan.md` states its no-new-mode envelope inside `## Scope` (`.claude/workflow/orchestrator/mini-blueprint-plan.md`). This trims one heading without losing any locked content. I would only take this if it does not bury the "derived, never persisted" invariant - that line is load-bearing and may justify its own section.

# Checklist

### Authoring

- [ ] Create `.claude/workflow/orchestrator/extension-composition.md` in the `mini-blueprint-plan.md` single-concern shape (`## Scope` -> concern sections -> `## Non-Goals`).
- [ ] Write the D1 derivation as an explicit seven-step pure function against live field names; state the determinism contract and the absent/empty-selection baseline.
- [ ] Write the D2 boundary predicate; cite `state-and-modes.md` `## Phase Completion State` as the completion source and add the explicit checkpoint-approval clause and not-passed list.
- [ ] Write multi-extension ordering (D3); name `02p-blueprint-attach-fields` as the `extension_ids` ordering-field owner without redefining it.
- [ ] Write contribution merge (D4): handoff-draft timing, merge order, halt-on-duplicate-subroutine, halt-on-input-collision; tie to the verbatim-carry contract; reference (do not restate) `extensions.md` `## Contribution Merge`.
- [ ] Write merged-array validation provenance (D5): bind to `skill-shape-contract.md` + handoff schema; cite mini-blueprint Subroutine Validation as precedent only; leave static/dangling checks to `06s`.
- [ ] Write resume (D7) and checkpoint/verification semantics (D8) sections.
- [ ] Write the `## Worked Example` reusing the `search-console-handoff` shape: baseline (not selected) and spliced (selected) sequences plus the post-merge `render-report` handoff in `handoff-v1` form.
- [ ] Write `## Forward Verification Handoff` recording the `06s` expectations (D9).
- [ ] Write `## Non-Goals` capturing all five preservation constraints.

### Wiring

- [ ] Add the Runbook Trigger Map row in `.claude/workflow/orchestrator.md`.
- [ ] Repoint the `## Boundaries` composition-walk sentence in `.claude/docs/extensions.md` to the runbook.
- [ ] Link the boundary predicate from the `selected_extension_ids:` line in `.claude/workflow/orchestrator/state-and-modes.md`.

### Verification (docs-grade, no code gate)

- [ ] Hand-trace the worked example through all seven D1 steps and confirm both walk outputs match the prose.
- [ ] Open every internal link target and confirm the heading exists (especially the cross-directory `extensions.md` -> `orchestrator/` link).
- [ ] Read-pass confirming the runbook references `extensions.md` `## Contribution Merge` and does not restate the append/collision sentences (DRY).
- [ ] Confirm the boundary-predicate wording matches the live `## Phase Completion State` contract plus the checkpoint clause.
- [ ] Confirm the change set touches no path under `04p-selection-flow/` (files-disjoint preserved).
- [ ] Confirm no admin skill, hook, verify script, schema, or `.ts` file was modified.

### Preservation

- [ ] `mini-blueprint-plan.md` behavior unchanged (still the post-attach escape hatch).
- [ ] No new handoff field; contributions ride existing `inputs:`/`subroutines:` lanes.
- [ ] No persisted composed-sequence state field introduced.

## Rebuttal Addendum

Measured against the same host surfaces, Codex's independent implementation position and mine reach the same execution shape. There is no architectural fork. We agree on the exact four-file deliverable surface (`extension-composition.md` plus the three cross-reference edits), on the orchestrator single-concern runbook form, on copying the D2 phase-complete predicate without weakening it, on the DRY boundary (reference `.claude/docs/extensions.md` `## Contribution Merge`, never restate it), on the halt-on-duplicate-subroutine rule forced by the verbatim-carry contract (`.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/handoff-schema.md`), and on the exclusions (no schema/hook/verify/admin/mini-blueprint changes). Where we differ is coverage, not direction.

**I concede Codex's process point and it improves my position.** My position treated the deliverable surface as the whole of execution and under-weighted that `implementation/plan.md` is still a "awaiting planning synthesis" scaffold while the leaf already sits at `I-draft`. Codex is right that the next synthesis pass must rewrite `implementation/plan.md` from the approved D1-D9 decision before any `I-ready` approval, because the lifecycle model treats `implementation/plan.md` as the execution contract, not `planning/plan.md` (`issues/.scripts/lifecycle.ts`). I adopt this: the execution-readiness gate is "implementation synthesis has turned D1-D9 into the execution plan," not "the four files are understood."

**I adopt Codex's worked-example discipline.** Codex's instruction to label the worked example fixture-shaped and illustrative so `07s-fixture-extension` remains the owner of the real registry fixture is a sharper version of my "reuse the existing illustration" point. Reusing the `search-console-handoff` shape already printed in `.claude/docs/extensions.md` and explicitly marking it illustrative satisfies both concerns at once: one vocabulary across the two pages, and no accidental fixture-contract reading.

**Codex's resolver-lane citation strengthens the merge-timing claim.** Codex grounds handoff-draft-time merging in the existing resolver lane (`.claude/workflow/orchestrator/handoff-drafting.md`), which is a better anchor than my generic "at handoff-draft time." The runbook's `## Contribution Merge` section should name that lane as the existing place where the target handoff is produced, so the merge is described as happening inside a path that already exists rather than a new step.

**The one point Codex does not address — and the only thing left for synthesis to settle.** Planning D2 and Workstream B state the predicate "must be recorded verbatim in `04p-selection-flow`'s plan" (`issues/open/extension-system/02-runtime/05p-walk-composition/planning/plan.md`). Codex's step 4 instead adds a boundary-vocabulary link from `state-and-modes.md` "so 04p and resume behavior share the same boundary vocabulary," which is the canonical-home-plus-cite reading I also recommend — but Codex never names that this *reading* quietly diverges from the literal "record verbatim in 04p's plan" instruction, nor that a verbatim copy executed from this leaf would touch `04p-selection-flow/` and break the files-disjoint claim that authorizes the two leaves to run in parallel. Both of our positions implicitly resolve it the same safe way (this runbook owns the canonical predicate; 04p cites it by anchor). Synthesis should make that explicit and reconcile it with the planning Workstream-B wording, so the implementation plan does not inherit an instruction that, taken literally, violates the leaf's own parallelization claim.

Net: merge both positions. The execution surface and rules are settled; synthesis should (1) record that implementation synthesis must first rewrite `implementation/plan.md` from D1-D9, (2) fold in the illustrative-example labeling and the resolver-lane anchor, and (3) settle the 04p verbatim-vs-cite reading on the files-disjoint-safe side.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Initial independent Claude implementation position written against approved planning decision (D1-D9). Frames the leaf as a documentation-only change (one new runbook + three cross-reference edits), proposes a section map mirroring `mini-blueprint-plan.md`, recommends reusing the `extensions.md` illustrative extension as the worked example, and flags the 04p verbatim-record step as a files-disjoint boundary risk to resolve before execution-ready.
- 2026-06-14: Claude implementation rebuttal addendum written against Codex's independent position. Confirms convergence on the four-file docs-only surface; concedes Codex's process point that `implementation/plan.md` must be synthesized from D1-D9 before `I-ready`; adopts the illustrative-example labeling and the handoff-drafting resolver-lane anchor; and presses the unaddressed 04p verbatim-vs-cite tension as the only item left for synthesis to reconcile.
