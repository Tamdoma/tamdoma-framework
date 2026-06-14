# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `02-runtime`
Issue root: `issues/open/extension-system/02-runtime/04p-selection-flow/`
Execution mode: parallel (files-disjoint with `05p-walk-composition`: this leaf owns the `admin-select-blueprint` skill surface plus a new `admin-select-extensions` skill; 05p owns orchestrator workflow runbook surfaces)
Dependency barrier: all `01-contracts` leaves merged so the extension, blueprint, and state contracts exist.

## User Intent Snapshot

Requested change: Teach blueprint selection to ask the extension questions up front, and give the operator a pre-attach-point add/remove surface that writes the state fields from the contracts wave.

Outcome sought: At blueprint selection the operator answers per offered extension ("does the client need a CMS?" - the seed's motivating scenario), the answers land durably in workspace state, and before the walk reaches an attach point the operator can still add or remove an allowed extension with state updating accordingly. After the attach point, the surface refuses and names the mini-blueprint escape hatch.

Why this matters now: This is the operator-facing half of the runtime wave - the mechanism is useless until something actually asks the question and records the answer. The integration leaf's end-to-end proof (07s) walks through this surface.

Constraints and exclusions: No retro-insertion, no removal after extension phases executed, and the mini-blueprint mechanism is referenced in the refusal message but never modified. Selection is offered-extensions-only: the surface never offers an extension the blueprint's attach declarations do not list.

Decision trigger: The operator locked up-front selection with pre-attach-point add/remove during the 2026-06-10 grill (decision 6), explicitly choosing "up front at blueprint selection" and adding "the operator must be able to add the allowed plugins if the client asks for an upgrade" - which became the pre-boundary add/remove plus the documented mini-blueprint escape hatch after the boundary. (Operator-facing wording uses "extension", not "plugin", per decision 11; the quote is preserved as the operator's grill words.)

## Observed Symptom

Nothing asks the operator whether the client needs an offered optional capability, and no surface exists to change that answer before its phases run. The selection moment (blueprint binding) exists in `admin-select-blueprint`, but it knows nothing about extensions.

## Expected Behavior

- At blueprint selection the operator answers per offered extension, with each offer presented alongside its registry description so the operator decides from the definition's own prose.
- Answers are written to the workspace state selection fields (03p contract) through the validated state write path.
- Before the walk reaches an extension's attach point, the operator can add or remove that allowed extension; the change is recorded in state.
- At or after the attach point, add/remove refuses with a message that names the mini-blueprint mechanism as the escape hatch for post-attach-point upgrades.
- Selections survive session-boundary resume: a fresh session reads the same selection truth from state.

## Scope Of The Leaf

Two operator surfaces, files-disjoint from 05p:

- **`admin-select-blueprint` (extended).** After the blueprint is bound, the up-front extension ask runs: read the blueprint's `extension_points[]` (02p contract), resolve each offered id against the registry manifest (01p contract), present each offer grouped by `after_phase` with the manifest `description`, and write the operator's answers to `selected_extension_ids` through the validated state write path.
- **`admin-select-extensions` (new, user-invocable admin skill).** A narrow surface whose only job is pre-attach add/remove of an already-bound blueprint's allowed extensions. It mutates `selected_extension_ids` and appends `extension_selection_log` rows; it never copies a blueprint, never rewrites `/.spec/schema.md`, never flips `/.spec/config.md` mode, and never moves the active phase.
- **Shared selection logic (one named home).** "Resolve active blueprint -> read its `extension_points[]` -> write the selection fields" lives in one place that both surfaces call, resolving the blueprint through the existing `.claude/hooks/infrastructure/blueprint-resolution.ts` primitive rather than re-implementing the workspace-package fallback twice.
- State writes use the contracts-wave fields only; no new persistence.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 6: up-front selection; add/remove strictly before the attach point; the unmodified mini-blueprint mechanism is the documented post-boundary escape hatch.
- Decision 2: no self-injection - the ask iterates the blueprint's declared offers only.
- Decision 7: answers land in workspace state frontmatter via the 03p fields.
- Decision 11: operator-facing wording says "extension", never "plugin".

## Cross-Leaf Dependencies

- Consumes from `02p-blueprint-attach-fields`: the attach declaration fields the ask iterates - live as `blueprint.schema.yaml` `extension_points[]` with `after_phase` and ordered `extension_ids`.
- Consumes from `03p-state-selection-fields`: the state fields the ask and add/remove write - live as `state-workspace.schema.yaml` `selected_extension_ids` and `extension_selection_log`.
- Consumes from `05p-walk-composition`: the attach-point boundary predicate ("has the walk passed this attach point?"). This leaf *consumes* that predicate for its refusal gate; 05p *defines* it. `walk-composition` is now also at `P-synth`, so the predicate's exact signature must be cross-checked and recorded in both briefs before either leaf reaches execution.
- Coordinates with `06s-verify-gates`: per-id format and dangling-id resolution for `selected_extension_ids` are verified there (not this lane); the blueprint duplicate-`extension_id`-across-boundaries check (see Decision) is also owned there; and 06s must not assume the log carries initial-selection rows (see the log-semantics decision).
- Provides to `07s-fixture-extension`: the operator-facing flow the end-to-end proof walks.

## Judge Synthesis

Both consultants reached the same home decision after a full rebuttal round plus one operator-requested deeper round; the disagreement that remained was a single log-semantics micro-fork, now resolved on the schema text.

- **Independent positions.** Claude favored putting both the up-front ask and add/remove inside `admin-select-blueprint` via re-invocation (lowest skill count, shared logic in one place), with a separate skill only as a fallback. Codex favored splitting by lifecycle moment: extend `admin-select-blueprint` for the initial ask, add a narrow `admin-select-extensions` for add/remove, to avoid mixing "choose the playbook" with "change optional selection" and to avoid accidental blueprint/state reset.
- **Rebuttal round.** Claude conceded (correcting its own Risk #1) that the contracts already exist live and that the genuinely stale surface is `SERIES.md`'s empty `01-contracts` table, not the contracts; both sides aligned on an offer-driven ask grouped by `after_phase`, write-time refusal, 05p owning the predicate, and the mini-blueprint runbook being referenced but untouched. Codex conceded Claude's correction that the framework's dispatch discriminator is `handoff.subroutines`, not a mode flag.
- **Deeper round (operator-requested).** Reading the live `admin-select-blueprint` body settled the home fork: its one-time effects (copy blueprint -> `/.spec/schema.md`, flip `/.spec/config.md` to `mode: blueprint`, write execution state with phase reset) are steps 3-5 - the bulk of the skill - so a re-invocation guard would have to no-op most of the skill on re-entry, which is real blast-radius. Meanwhile Claude's main argument *for* re-invocation (DRY) is largely absorbed by the existing `blueprint-resolution.ts` infrastructure primitive, leaving only thin shared skill-level logic. Claude therefore conceded the home fork to Codex's split, attaching the binding condition that the thin shared logic gets one named home so the two surfaces cannot drift.
- **Log-semantics micro-fork.** Codex would log initial "yes" answers as `extension_selection_log` `add` rows; Claude reads the schema's "pre-attach *changes*" wording as the delta record only. The live schema is decisive: `selected_extension_ids` is the "Writer-owned current-selection list" and `extension_selection_log` is "Append-only pre-attach extension selection **changes**… **not a general event stream**." That favors the delta-only reading, and nothing in the validator lane requires a log row per selected id.

Through the six lenses: Intent favors the split (decision 11 - the later surface changes *extension selection*, not blueprint choice, so `admin-select-extensions` names the real intent). Systems/Security favor the split (no blueprint-copy/config/phase-reset blast radius on a state-only delta). DRY no longer opposes the split once the shared home is named and `blueprint-resolution.ts` is reused. QA/Scale are neutral. No lens now favors re-invocation.

## Decision

1. **Add/remove home: split surfaces.** Extend `admin-select-blueprint` with the up-front ask; add a new narrow user-invocable `admin-select-extensions` skill for pre-attach add/remove. (Resolves Open Question 1.)
2. **One shared home for the thin logic.** "Resolve active blueprint -> read `extension_points[]` -> write selection fields" is implemented once and called by both surfaces, resolving the blueprint via the existing `.claude/hooks/infrastructure/blueprint-resolution.ts`. This is a binding condition of accepting the split: without it the split carries DRY debt.
3. **Refusal-check timing: write-time.** `admin-select-extensions` re-reads workspace state and re-resolves the active blueprint immediately before the write, then evaluates the 05p boundary predicate against current state - never against prompt-time state. (Resolves Open Question 2.)
4. **Presentation: grouped by attach point.** Offers are grouped by `after_phase` so the operator reads them in execution order; each offer shows the extension id and the registry manifest `description` (single-line summary), not the full `extension.md`. (Resolves Open Question 3.)
5. **Log semantics: delta-only.** The up-front ask writes `selected_extension_ids` directly (the current-selection truth). `extension_selection_log` records only subsequent pre-attach add/remove changes made through `admin-select-extensions`. 06s-verify-gates must not assume a log row exists for every selected id. (Resolves the log-semantics micro-fork.)
6. **Boundary predicate: consumed, not defined.** The refusal gate uses the predicate 05p defines, cited not re-derived; its exact signature is agreed and recorded in both 04p and 05p plans before execution.
7. **Post-boundary refusal.** At or after the boundary, add/remove refuses with a plain final message naming `admin-design-mini-blueprint` as the post-attach-point upgrade path; `mini-blueprint-plan.md` is referenced, never modified.
8. **Offered-extensions-only.** Both surfaces offer only ids in the active blueprint's `extension_points[]` (decision 2 - no self-injection, no registry-wide offers).
9. **Duplicate-id rule (v1).** Each `extension_id` maps to exactly one attach boundary so the refusal predicate is unambiguous; v1 requires unique `extension_ids` across a blueprint's `extension_points[]`. Enforcement is owned by the verify lane (`framework:verify` / 06s), which today checks duplicate `after_phase` but not duplicate `extension_id`; 04p assumes uniqueness and cites the requirement.

## Detailed Checklist

### WS1 - Up-front ask in `admin-select-blueprint`

- [ ] After blueprint binding, invoke the shared selection logic (WS3) to read the bound blueprint's `extension_points[]`.
- [ ] Resolve each offered id against its registry manifest; present offers grouped by `after_phase`, each showing id + manifest `description`.
- [ ] Accept yes/no per offered extension; default no on decline (decision 2: never offer an id absent from `extension_points[]`).
- [ ] Write the accepted ids to `selected_extension_ids` via the validated state write path, alongside the existing blueprint state fields; write no `extension_selection_log` rows at initial selection (Decision 5).
- [ ] Preserve every existing `admin-select-blueprint` guarantee: no workspace activation/switching, no duplicate-slug guessing, no root-sentinel `mode:` writes, blueprint-copy/config-flip/phase-init unchanged.

### WS2 - New `admin-select-extensions` skill

- [ ] Author a user-invocable admin skill (`disable-model-invocation: true`, `user-invocable: true`) following host admin-skill conventions and the skill-shape contract.
- [ ] Require an active workspace and an already-bound blueprint; stop with a clear message otherwise.
- [ ] Restrict candidates to the active blueprint's `extension_points[]` ids; no registry-wide offers, no self-injection.
- [ ] `add`: append id to `selected_extension_ids` if not present, append an `extension_selection_log` row `{action: add, extension_id, recorded_at}`.
- [ ] `remove`: drop id from `selected_extension_ids`, append a row `{action: remove, extension_id, recorded_at}`.
- [ ] Must-not list: never copy a blueprint, never rewrite `/.spec/schema.md`, never flip `/.spec/config.md` mode, never move the active phase.

### WS3 - Shared selection logic (binding condition)

- [ ] Implement "resolve active blueprint -> read `extension_points[]` -> write selection fields" once; both WS1 and WS2 call it.
- [ ] Resolve the active blueprint through `.claude/hooks/infrastructure/blueprint-resolution.ts` rather than a second hand-rolled workspace-package fallback.
- [ ] Route every selection-field mutation through the single validated state write path (no direct frontmatter string surgery).

### WS4 - Boundary predicate integration (consume from 05p)

- [ ] Cite the 05p boundary predicate; do not define a parallel rule.
- [ ] Agree the exact predicate signature at execution-planning time and record it identically in both 04p and 05p implementation plans.
- [ ] `admin-select-extensions` evaluates the predicate at write time against freshly re-read state.

### WS5 - Refusal + escape hatch

- [ ] Pre-boundary deltas apply and log; at/after the boundary, add/remove refuses with a plain final message.
- [ ] Refusal names `admin-design-mini-blueprint` as the post-attach-point upgrade path.
- [ ] `mini-blueprint-plan.md` is untouched (verify no edit to it lands in this leaf).

### WS6 - Resume proof

- [ ] Demonstrate selections survive a session boundary: a fresh session re-reads `selected_extension_ids`/`extension_selection_log` from workspace state via the startup/resume runbook and reflects the same selection truth.
- [ ] Name the concrete runbook/status surface re-read as the resume proof. (Resolves Open Question 4.)

### WS7 - Cross-leaf coordination + dependency barrier

- [ ] Confirm the merged `01-contracts` field names before execution; remove any remaining placeholder framing.
- [ ] Record the duplicate-`extension_id` v1 requirement as a coordination item for `06s-verify-gates` (and `framework:verify`).
- [ ] Record the delta-only log semantics as a coordination item so 06s does not assume initial-selection log rows.

## Acceptance Criteria

- [ ] Blueprint selection presents every offered extension grouped by `after_phase` with its manifest description and writes the operator's answers to `selected_extension_ids` via the validated state write path.
- [ ] `admin-select-extensions` add/remove succeeds strictly before the attach point, updating `selected_extension_ids` and appending the matching `extension_selection_log` row.
- [ ] Add/remove at or after the attach point refuses with a message naming `admin-design-mini-blueprint`; `mini-blueprint-plan.md` is unmodified.
- [ ] Neither surface ever offers an extension absent from the blueprint's `extension_points[]`.
- [ ] The shared "resolve -> read -> write" logic has a single named home that both surfaces call, resolving the blueprint via `blueprint-resolution.ts`.
- [ ] `extension_selection_log` contains only pre-attach change rows; the initial selection is reflected in `selected_extension_ids`, not as log rows.
- [ ] Selections survive session-boundary resume, proven against the named resume runbook.
- [ ] The boundary predicate used by the refusal gate is the one defined by 05p, cited not re-derived, and recorded identically in both 04p and 05p plans.

## Constraints And Exclusions

No retro-insertion, no removal after extension phases executed, and the mini-blueprint mechanism is referenced but unmodified. No composition logic (05p owns it), no verify checks (06s owns them - including per-id format, dangling-id resolution, and the duplicate-`extension_id` blueprint check). State writes use the existing validated write path - no direct frontmatter string surgery. Operator-facing wording says "extension", never "plugin".

## Done Means

Blueprint selection asks the extension questions up front and records the answers in `selected_extension_ids`; a separate `admin-select-extensions` skill lets the operator add or remove allowed extensions before the attach point (logging each change) and refuses afterward pointing at the mini-blueprint path - all sharing one blueprint-resolution-and-write home, with selections surviving resume.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/extensions.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/schemas/state-workspace.schema.yaml`
- `.claude/schemas/extension.schema.yaml`
- `.claude/skills/admin-select-blueprint/SKILL.md`
- `.claude/hooks/infrastructure/blueprint-resolution.ts`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`
- `.claude/docs/phase-lifecycle.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `SERIES.md`'s `01-contracts` phase table is empty while the contract surfaces it gates are already merged into the codebase (`blueprint.schema.yaml` `extension_points[]`; `state-workspace.schema.yaml` `selected_extension_ids` + `extension_selection_log`; `extension.schema.yaml`; the registry). The series index is stale, not the contracts; the dependency barrier remains real for execution ordering, but planning consumes real field names, not placeholders. (diverged)
- The `extension_selection_log` description ("Append-only pre-attach extension selection *changes*… not a general event stream") was the deciding evidence for delta-only log semantics; resolved in Decision 5. (confirmed)
- `blueprint.schema.yaml` documents `framework:verify` coverage for duplicate `after_phase` but not for duplicate `extension_id` across boundaries; the v1 unique-id requirement (Decision 9) is therefore an unhomed check assigned to the verify lane. (confirmed gap)

## Addendum Log

- 2026-06-10: Leaf materialized from the parent seed; first independent Claude planning position written.
- 2026-06-14: Both rebuttal addendums written; an operator-requested deeper rebuttal-of-rebuttal round followed.
- 2026-06-14: Planning synthesis written. Home fork resolved to the split (`admin-select-blueprint` initial ask + new `admin-select-extensions`) with a single shared resolution/write home; log-semantics micro-fork resolved to delta-only on the schema text; duplicate-`extension_id` v1 requirement and 05p predicate agreement recorded as cross-leaf coordination. State stays `P-synth` pending approval to begin implementation planning.
