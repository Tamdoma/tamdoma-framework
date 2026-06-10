# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `02-runtime`
Issue root: `issues/open/extension-system/02-runtime/04p-selection-flow/`
Execution mode: parallel (files-disjoint with `05p-walk-composition`: this leaf owns the admin-select-blueprint skill surface; 05p owns orchestrator workflow runbook surfaces)
Dependency barrier: all `01-contracts` leaves merged so the extension, blueprint, and state contracts exist.

## User Intent Snapshot

Requested change: Teach blueprint selection to ask the extension questions up front, and give the operator a pre-attach-point add/remove surface that writes the state fields from the contracts wave.

Outcome sought: At blueprint selection the operator answers per offered extension ("does the client need a CMS?" - the seed's motivating scenario), the answers land durably in workspace state, and before the walk reaches an attach point the operator can still add or remove an allowed extension with state updating accordingly. After the attach point, the surface refuses and names the mini-blueprint escape hatch.

Why this matters now: This is the operator-facing half of the runtime wave - the mechanism is useless until something actually asks the question and records the answer. The integration leaf's end-to-end proof (07s) walks through this surface.

Constraints and exclusions: No retro-insertion, no removal after extension phases executed, and the mini-blueprint mechanism is referenced in the refusal message but never modified. Selection is offered-extensions-only: the surface never offers an extension the blueprint's attach declarations do not list.

Decision trigger: The operator locked up-front selection with pre-attach-point add/remove during the 2026-06-10 grill (decision 6), explicitly choosing "up front at blueprint selection" and adding "the operator must be able to add the allowed plugins if the client asks for an upgrade" - which became the pre-boundary add/remove plus the documented mini-blueprint escape hatch after the boundary.

## Observed Symptom

Nothing asks the operator whether the client needs an offered optional capability, and no surface exists to change that answer before its phases run. The selection moment (blueprint binding) exists in `admin-select-blueprint`, but it knows nothing about extensions.

## Expected Behavior

- At blueprint selection the operator answers per offered extension, with each offer presented alongside its registry description so the operator decides from the definition's own prose.
- Answers are written to the workspace state selection fields (03p contract) through the validated state write path.
- Before the walk reaches an extension's attach point, the operator can add or remove that allowed extension; the change is recorded in state.
- At or after the attach point, add/remove refuses with a message that names the mini-blueprint mechanism as the escape hatch for post-attach-point upgrades.
- Selections survive session-boundary resume: a fresh session reads the same selection truth from state.

## Scope Of The Leaf

- The `admin-select-blueprint` skill's up-front extension ask, reading the blueprint attach declarations (02p contract) and the registry definitions (01p contract).
- The add/remove admin surface. Whether this is a re-invocation mode of `admin-select-blueprint`, a new admin skill, or an extension of another existing admin surface is a leaf-planning decision to be resolved against host admin-skill conventions.
- State writes through the contracts-wave fields only; no new persistence.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 6: up-front selection; add/remove strictly before the attach point; the unmodified mini-blueprint mechanism is the documented post-boundary escape hatch.
- Decision 2: no self-injection - the ask iterates the blueprint's declared offers only.
- Decision 7: answers land in workspace state frontmatter via the 03p fields.
- Decision 11: operator-facing wording says "extension", never "plugin".

## Cross-Leaf Dependencies

- Consumes from `02p-blueprint-attach-fields`: the attach declaration fields the ask iterates.
- Consumes from `03p-state-selection-fields`: the state fields the ask and add/remove write.
- Consumes from `05p-walk-composition`: the attach-point boundary predicate ("has the walk passed this attach point?"). This leaf *consumes* that predicate for its refusal gate; 05p *defines* it. This is the one semantic coupling between the two parallel runtime leaves - the leaves stay files-disjoint, but the predicate definition must be agreed at synthesis time and recorded in both briefs' plans before execution.
- Provides to `07s-fixture-extension`: the operator-facing flow the end-to-end proof walks.

## Recommended Direction

Extend admin-select-blueprint with the up-front ask over the blueprint's allowed extensions and resolve whether add/remove is a new admin skill or an extension of an existing admin surface against host conventions.

## Open Questions For Planning

Consultants must resolve these in their positions; they are deliberately unsettled in this brief:

1. Add/remove home: re-invoke `admin-select-blueprint` in an adjust mode, or a separate small admin skill? Argue from how existing admin skills handle "change a previous answer" and from the skill shape contract's dispatch partitioning.
2. Refusal-check timing: the boundary must be checked at state-write time, not at prompt time, or a live walk can advance past the attach point between the prompt and the write - confirm how the chosen surface guarantees that.
3. Presentation: how the ask groups multiple offers (per attach point? flat list?) and what it shows per offer.
4. Resume proof: what concretely demonstrates that selections survive a session boundary (which runbook or status surface is re-read).

## Acceptance Criteria

- [ ] Blueprint selection presents every offered extension and writes the operator's answers to the 03p state fields via the validated state write path.
- [ ] Add/remove succeeds strictly before the attach point, recording the change in state.
- [ ] Add/remove at or after the attach point refuses with a message naming the mini-blueprint escape hatch; `mini-blueprint-plan.md` is unmodified.
- [ ] The surface never offers an extension absent from the blueprint's attach declarations.
- [ ] Selections survive session-boundary resume, proven against the resume runbook.
- [ ] The boundary predicate used by the refusal gate is the one defined by 05p, cited not re-derived.

## Constraints And Exclusions

No retro-insertion, no removal after extension phases executed, and the mini-blueprint mechanism is referenced but unmodified. No composition logic (05p owns it), no verify checks (06s owns them). State writes use the existing validated write path - no direct frontmatter string surgery.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/docs/phase-lifecycle.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
