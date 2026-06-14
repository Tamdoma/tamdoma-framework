# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `02-runtime`
Issue root: `issues/open/extension-system/02-runtime/05p-walk-composition/`
Execution mode: parallel (files-disjoint with `04p-selection-flow`: this leaf owns orchestrator workflow runbook surfaces under `.claude/workflow/orchestrator/`; 04p owns the admin-select-blueprint skill surface)
Dependency barrier: all `01-contracts` leaves merged so the extension, blueprint, and state contracts exist. Confirmed satisfied on disk during synthesis grounding (`.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml`, `.claude/schemas/extension.schema.yaml`, `.claude/docs/extensions.md`).

## User Intent Snapshot

Requested change: Define how the orchestrator composes the effective phase sequence from the blueprint plus the selected extensions, how it detects the attach-point boundary, and how extension contributions merge into downstream phase handoffs.

Outcome sought: The effective sequence is deterministically derivable from blueprint plus state selections at any session boundary - including resume and crash recovery - and a selected extension's contributed subroutines and inputs visibly arrive in the named downstream phase's handoff through the existing handoff lanes.

Why this matters now: This is the semantic core of the whole mechanism - everything else (selection UX, verify gates, fixture proof) is wiring around the composition rule defined here. The verification wave is barrier-blocked on these semantics being fixed.

Constraints and exclusions: No hook or verify enforcement (the verification wave owns it), no nesting or divergent-branch behavior, no admin skill changes. Checkpoint semantics inside inserted bundles must remain the ordinary phase-lifecycle semantics - extensions get no special checkpoint treatment.

Decision trigger: The operator locked insert-or-skip composition with explicit named contributions riding existing handoff lanes during the 2026-06-10 grill (decisions 1, 3, 4); the composition rule must be settled and documented before the verification wave can encode it into blocking checks.

## Observed Symptom

The orchestrator only walks the static frontmatter `phases:` array, and nothing defines how selected extension phases join the walk or how their contributions reach later handoffs. Without a defined composition rule, the contracts from wave 01 are inert data.

## Expected Behavior

- The effective phase sequence is deterministically derivable from blueprint plus state selections at any session boundary - two derivations from the same inputs always agree.
- Selected extension phases join the walk at their blueprint-declared attach points as ordinary phases: same lifecycle, same checkpoint semantics, same verification-phase treatment per `.claude/docs/phase-lifecycle.md`.
- Contributed subroutines and inputs merge into the named downstream phase's handoff through the existing `inputs:`/`subroutines:` lanes, producing a handoff that is valid per the handoff schema - downstream skills cannot tell a contributed subroutine from a blueprint-declared one.
- An attach-point boundary predicate exists that the selection flow's add/remove gate can consume: a well-defined answer to "has the walk passed this attach point?".

## Scope Of The Leaf

- Orchestrator workflow runbook surfaces under `.claude/workflow/orchestrator/` covering:
  - the composition rule (how blueprint phases plus selected extension phases become the effective sequence),
  - attach-point boundary detection (the predicate 04p's gate consumes),
  - the handoff contribution merge (ordering, conflict handling, validity per handoff schema).
- A worked yes/no selection example demonstrating both walk outcomes over a fixture-shaped blueprint.
- No admin skill changes, no hook changes, no verify scripts.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 1: insert-or-skip only; divergent-branch choice is a documented seam, not composition behavior.
- Decision 3: extension phases are ordinary blueprint-shaped phase entries; no sub-phase concept; `scope:` siblings per `phase-decomposition-rules.md`.
- Decision 4: contributions are explicit and named, riding the existing handoff `inputs:`/`subroutines:` lanes - no new handoff field.
- Decision 5: no runtime mutation of skills - contributions reference skill-owned subroutines that must already exist on disk.
- Decision 6: the boundary predicate must support the pre-attach add/remove gate.

## Cross-Leaf Dependencies

- Consumes from `01p-extension-schema`: the phase-entry and contributions-block shapes - live as `phases[]` and `contributions[].{target_phase,subroutines,inputs}` (`.claude/schemas/extension.schema.yaml`).
- Consumes from `02p-blueprint-attach-fields`: the attach declarations and the multi-extension insertion-order source - live as `extension_points[].{after_phase,extension_ids}` (`.claude/schemas/blueprint.schema.yaml`).
- Consumes from `03p-state-selection-fields`: the selection fields the derivation reads - live as `selected_extension_ids` plus the append-only `extension_selection_log` (`.claude/schemas/state-workspace.schema.yaml`).
- Provides to `04p-selection-flow`: the attach-point boundary predicate - the one semantic coupling between the two parallel runtime leaves; defined in Decision D2 below and to be recorded verbatim in 04p's plan before execution.
- Provides to `06s-verify-gates`: the composition semantics the Phase Contracts coverage check encodes (see Forward Verification Handoff).
- Provides to `07s-fixture-extension`: the composition rule the end-to-end walk proof exercises.

## Findings

Synthesis grounding against the live codebase established the facts the decision rests on:

- The `01-contracts` field contracts are merged and live on disk; the empty `01-contracts/` issue planning folders are not evidence of unmaterialized contracts. The consumed surfaces exist exactly: blueprint `extension_points[].{after_phase,extension_ids}` (ordered allowlist), workspace `selected_extension_ids` (writer-owned current selection) plus append-only `extension_selection_log` (pre-attach change log, not composed-walk history), and extension `phases[]` / `contributions[].{target_phase,subroutines,inputs}`.
- The host codebase resolves composed shapes at use time rather than persisting them: mini-blueprint crash resume re-parses the on-disk `## Phase Plan` block (`.claude/workflow/orchestrator/mini-blueprint-plan.md`, Session-Crash Resume), and browser packs resolve against the registry at invoke time rather than copying ops into the blueprint or state (`.claude/docs/browser-packs.md`). Startup/resume already rebuild intent from durable state plus the active blueprint before spawning (`.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator/state-and-modes.md`).
- The single-extension contribution-merge contract already exists in `.claude/docs/extensions.md` (Contribution Merge): subroutine contributions append after the target phase's own `subroutines[]`, contributions process in manifest order, and colliding input keys are composition errors, never overrides.
- `handoff.subroutines` is an exact ordered execution contract carried verbatim into the spawned handoff with no compress/split/filter/reorder/substitute (`.claude/workflow/skill-shape-contract.md#blueprint-phase-target-encoding`, `#mode-independent-dispatch`; `.claude/workflow/orchestrator/handoff-schema.md`). The durable owner of subroutine validation is the skill-shape contract: the mini-blueprint Subroutine Validation rule explicitly defers to it ("The rule comes from `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`").
- Phase completion is defined more narrowly than "a log exists": a phase is complete only after log registration, deterministic deliverable verification, required shared-output promotion, and checkpoint-gate approval where applicable (`.claude/docs/phase-lifecycle.md`, `.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/orchestrator/startup.md`).

## Judge Synthesis

Both consultants converged on the same architecture; there is no open decision fork. The two independent positions differed at three points, and in every case the rebuttal round resolved the difference on codebase evidence, not authorship:

1. **Field naming.** Claude's independent position abstracted the composition rule away from concrete field names, on the premise that the `01-contracts` schema fields were unsettled (empty issue folders). That premise was false - the schemas are merged. Codex read them; the merged plan states the rule directly against the live field names.
2. **Boundary predicate.** Claude's independent position used a thinner "tracked log + passed verification" signal. Codex's fuller "phase-complete including checkpoint approval and shared promotion" is the correct one - the thinner version would let 04p's add/remove gate close too early on a checkpointed anchor phase. The merged plan adopts the fuller predicate.
3. **Subroutine-validation provenance.** Claude's independent position routed the merged subroutine array through the mini-blueprint Subroutine Validation gate as if that were the owning contract. It is a derived application - the rule itself defers to `skill-shape-contract.md#mode-independent-dispatch`. The merged plan binds validation to the skill-shape contract and the handoff schema, citing mini-blueprint only as precedent.

Claude's distinct value-adds survive into the merged plan: the verbatim-carry rationale for rejecting duplicate subroutine entries (the skill will not dedupe, so a duplicate would double-execute), the DRY constraint that the runbook reference `extensions.md`'s single-extension merge rule rather than copy it, and the orchestrator.md Runbook Trigger Map row (which Codex independently endorsed).

## Decision

**D1 - Derive per step, never materialize.** The effective phase sequence is a pure function recomputed from three durable inputs wherever it is needed: blueprint `phases[]`, blueprint `extension_points[]`, and workspace `selected_extension_ids`. No composed sequence is persisted to state. This keeps a single source of truth, stays resume-safe, satisfies decision 6 (a late pre-attach add/remove edits selections without re-materializing and re-syncing a stored copy), and matches the host precedents (mini-blueprint re-parse, browser-pack invoke-time resolution). Materialize-at-selection is rejected on host-codebase fit: it creates a second source of truth that drifts on late add/remove and diverges from both precedents.

Derivation algorithm (pure function):

1. Start from blueprint `phases[]` in declaration order.
2. After emitting each phase `P`, find every `extension_points[]` entry whose `after_phase == P.name`.
3. For that attach point, iterate its `extension_ids` allowlist in blueprint order; keep only ids present in workspace `selected_extension_ids`.
4. For each kept extension, splice its manifest `phases[]` (in manifest order) immediately after `P`.
5. If no selected extension applies at `P`, emit nothing extra.
6. Inserted extension phases are ordinary blueprint-shaped phase entries - identical lifecycle, checkpoint, verification, parallel, handoff, and spawn semantics.
7. With absent or empty `selected_extension_ids`, the output equals the baseline blueprint sequence verbatim.

**D2 - Attach-point boundary predicate (the single 04p coupling).** An attach point is *passed* when its `after_phase` is **phase-complete** under the normal phase lifecycle: execution log registered, deterministic deliverable verification passed, required shared-output promotion done, and checkpoint-gate approved when the anchor phase carries `checkpoint: true`. A phase that is active, blocked, failed, awaiting verification, or sitting at a checkpoint gate has not passed the attach point. The answer is reconstructible from durable state plus logs and gates (never conversation memory), so 04p's pre-attach add/remove refusal gate and a resumed session always agree. This predicate must be recorded verbatim in `04p-selection-flow`'s plan before either leaf is execution-ready.

**D3 - Multi-extension insertion order.** When several selected extensions share one attach point, inter-extension order follows the blueprint `extension_points[].extension_ids` allowlist order, filtered by selection - never selection timestamp, never alphabetical. Intra-extension phase order follows each manifest's `phases[]` order. The ordering *source field* is owned by `02p-blueprint-attach-fields` (`extension_ids`); this leaf owns the *composition rule* that derivation follows that allowlist order, and references the field rather than redefining it.

**D4 - Contribution merge at handoff-draft time.** Contributions merge only when constructing the named downstream target phase's handoff, not at selection time. Start from the target phase's own `inputs` and `subroutines[]`; then apply each selected extension's `contributions[]` whose `target_phase` names this phase, in insertion order (the same allowlist order as D3) and within each extension in manifest `contributions[]` order. Contributed subroutines append after the target phase's own subroutines; contributed input keys merge into the target `inputs`. Conflict behavior: **halt** on an exact-duplicate final `subroutines` entry (`<partition>/<name>`) and **halt** on an `inputs` key collision - never dedupe, never override. Both are authoring-contract errors surfaced at merge time, forced by the verbatim-carry contract: because `handoff.subroutines` is executed in array order with no dedupe, a duplicate would double-execute a mandatory target and a silent override would invisibly change which file a downstream skill reads.

DRY boundary: the single-extension append/collision semantics already live in `.claude/docs/extensions.md` (Contribution Merge). The runbook references that page and owns only the runtime and multi-extension dimension - derivation, boundary predicate, multi-extension ordering, and duplicate-subroutine rejection. It must not restate the append/collision rule.

**D5 - Merged-array validation provenance.** On-disk existence and verbatim-carry validation of the merged `subroutines` array binds to the durable contract: `.claude/workflow/skill-shape-contract.md#mode-independent-dispatch` and `#blueprint-phase-target-encoding`, together with the handoff-schema `subroutines` field. The mini-blueprint Subroutine Validation rule is cited only as a parallel precedent that applies the same contract, not as its owner. Static registry and dangling-reference enforcement stay with `06s-verify-gates`.

**D6 - Runbook home and routing.** Write one new orchestrator runbook `.claude/workflow/orchestrator/extension-composition.md`, matching the one-concern placement of `mini-blueprint-plan.md`, `blueprint-call.md`, and `handoff-drafting.md`. Register it as a Runbook Trigger Map row in `.claude/workflow/orchestrator.md` (trigger: "current phase carries active extension selections" -> `extension-composition.md`). `.claude/docs/extensions.md` stays the authoring/vocabulary page and links to the runbook; `.claude/workflow/orchestrator/state-and-modes.md` links to the boundary predicate where it names the extension-selection fields. Mini-blueprint behavior is untouched - it remains the post-attach escape hatch.

**D7 - Resume.** Because composition is derivation, no new resume artifact is needed. A fresh session recomputes the same effective sequence from blueprint + registry manifests + workspace state, then uses existing state, Recent Actions, handoffs, verification gates, and checkpoint gates to decide what has completed and what is next. No new state-machine mode, gate type, or composed-sequence field.

**D8 - Checkpoint and verification-phase semantics inside bundles are unchanged.** An inserted extension phase declares `checkpoint:` like any phase and the orchestrator sets the checkpoint gate identically; a bundle that needs a semantic check inserts its own verification phase by the ordinary decomposition rule (`.claude/docs/phase-lifecycle.md`, `.claude/workflow/phase-decomposition-rules.md`).

**D9 - Forward verification handoff to `06s-verify-gates`.** Record that verify-gates must assert: deterministic composition from the same blueprint plus the same state; rejection of `inputs` key collisions and exact-duplicate final `subroutines` entries; and that inserted extension phases retain ordinary lifecycle semantics. Dangling `after_phase` / `target_phase` reference checks are the `06s` backstop and must land before any live walk.

No decision fork remains; this brief is ready for approval.

## Detailed Checklist

### Workstream A - New runbook `.claude/workflow/orchestrator/extension-composition.md`

- [ ] Create the runbook and state the v1 envelope: insert-or-skip only; extension phases are ordinary blueprint-shaped phase entries; no nested-extension behavior; the composed sequence is derived, never persisted as a separate state field.
- [ ] Document the D1 derivation algorithm step by step against the live field names (`phases[]`, `extension_points[].after_phase`, `extension_points[].extension_ids`, `selected_extension_ids`).
- [ ] State the determinism contract: same blueprint + same registry manifests + same state always derives the same effective sequence.
- [ ] Treat absent/empty `selected_extension_ids` as no selected extensions and produce the baseline sequence verbatim.

### Workstream B - Attach-point boundary predicate (D2)

- [ ] Define "passed attach point" as `after_phase` phase-complete, enumerating: log registration, deterministic verification, required shared-output promotion, and checkpoint approval when `checkpoint: true`.
- [ ] State explicitly that active, blocked, failed, pending-verification, and checkpoint-waiting phases have not passed.
- [ ] State that the answer is derived from durable workspace state plus logs/gates, not conversation memory (resume-safe).
- [ ] Export the predicate in prose for `04p-selection-flow` to cite, and record it verbatim in 04p's plan as the shared coupling.

### Workstream C - Multi-extension ordering (D3)

- [ ] Document inter-extension order as blueprint `extension_ids` allowlist order filtered by selection (not timestamp, not alphabetical).
- [ ] Document intra-extension order as manifest `phases[]` order.
- [ ] Reference `02p-blueprint-attach-fields` as the owner of the `extension_ids` ordering field; do not redefine the field.

### Workstream D - Contribution merge (D4, D5)

- [ ] Document merge timing: only when drafting the target phase handoff.
- [ ] Document merge order: target phase's own `inputs`/`subroutines[]` first, then selected-extension `contributions[]` in insertion order and manifest contribution order.
- [ ] State halt-on-duplicate-subroutine and halt-on-input-key-collision; never dedupe, never override.
- [ ] Tie the halt rules to the verbatim-carry contract (`skill-shape-contract.md#blueprint-phase-target-encoding`, `#mode-independent-dispatch`) and the handoff-schema `subroutines`/`inputs` semantics.
- [ ] Reference `.claude/docs/extensions.md` (Contribution Merge) for the single-extension append/collision rule; do not restate it in the runbook (DRY).
- [ ] Bind merged-array on-disk existence + verbatim-carry validation to the skill-shape contract and handoff schema; cite mini-blueprint Subroutine Validation only as precedent; leave static/dangling enforcement to `06s`.

### Workstream E - Resume and recovery (D7)

- [ ] Document that startup/resume recompute the effective sequence from blueprint + registry + state.
- [ ] Document that existing state, Recent Actions, handoffs, verification gates, and checkpoint gates decide completion.
- [ ] State the non-goals: no new state-machine mode, no new gate type, no composed-sequence artifact.

### Workstream F - Checkpoint/verification semantics (D8)

- [ ] Confirm inserted extension phases set checkpoint gates identically to ordinary phases against `phase-lifecycle.md`.
- [ ] Confirm a bundle's semantic check is an ordinary inserted verification phase per `phase-decomposition-rules.md`.

### Workstream G - Routing and cross-references (D6)

- [ ] Add the Runbook Trigger Map row in `.claude/workflow/orchestrator.md`.
- [ ] Link `.claude/docs/extensions.md` to the runbook.
- [ ] Link `.claude/workflow/orchestrator/state-and-modes.md` to the boundary predicate where it names the selection fields.
- [ ] Confirm `.claude/workflow/orchestrator/mini-blueprint-plan.md` behavior is left unchanged.

### Workstream H - Worked example

- [ ] Include a fixture-shaped blueprint with one attach point, one downstream target phase, and one allowed extension.
- [ ] Show the "no extension selected" path yielding the baseline sequence verbatim.
- [ ] Show the "extension selected" path yielding the spliced sequence.
- [ ] Show the downstream handoff's `subroutines` and `inputs` after contribution merge, demonstrating that a contributed subroutine is indistinguishable from a blueprint-declared one.

### Workstream I - Forward handoff (D9)

- [ ] Record the `06s-verify-gates` expectations: deterministic composition, collision/duplicate rejection, ordinary lifecycle for inserted phases, dangling-reference checks.

### Preservation constraints

- [ ] No admin skill changes (04p owns the operator surface).
- [ ] No hook or verify scripts (the verification wave owns enforcement).
- [ ] No new handoff field (decision 4: contributions ride existing `inputs:`/`subroutines:` lanes).
- [ ] No runtime mutation of skills (decision 5: contributed subroutines must already exist on disk).
- [ ] No nesting or divergent-branch behavior (decision 1).

## Acceptance Criteria

- [ ] The composition rule is documented with a worked yes/no selection example over a fixture-shaped blueprint: "no" yields the baseline sequence verbatim; "yes" shows the spliced sequence.
- [ ] Attach-point boundary detection is defined as `after_phase` phase-complete (including checkpoint approval and shared promotion), precise enough for the add/remove gate and resume to agree, and is recorded where 04p can cite it.
- [ ] The contribution merge produces a valid handoff per the handoff schema, with merge order (target-own first, then insertion-order contributions) and conflict behavior (halt on duplicate subroutine, halt on input-key collision) explicitly stated.
- [ ] The runbook references `.claude/docs/extensions.md` for the single-extension append/collision rule rather than duplicating it.
- [ ] Merged-array validation is bound to `skill-shape-contract.md` and the handoff schema, with mini-blueprint cited as precedent only.
- [ ] Checkpoint and verification-phase semantics inside inserted bundles are confirmed unchanged against `phase-lifecycle.md`.
- [ ] The resume path is documented: how a fresh session reconstructs the effective sequence from blueprint plus state alone.
- [ ] Determinism is stated as a contract: same blueprint plus same state always derives the same effective sequence.

## Constraints And Exclusions

No hook or verify enforcement (the verification wave owns it) and no nesting or divergent-branch behavior. No admin skill changes (04p owns the operator surface). No modification of the mini-blueprint contract - it remains the post-attach-point escape hatch exactly as documented. No new persisted composed-sequence state field. All five operator-locked decisions (1, 3, 4, 5, 6) bind this leaf and are not re-litigable.

## Done Means

The orchestrator has a single documented runtime rule that derives the effective phase sequence from blueprint plus selected extensions, detects when an attach point has been passed, and merges extension contributions into downstream handoffs through the existing lanes - precise enough that two independent implementers derive the same sequence and the same handoffs, and that 04p and a resumed session read the same boundary answer.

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
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Resolved during synthesis grounding: the `01-contracts` field contracts are merged and live on disk despite empty `01-contracts/` issue planning folders; the empty folders are not evidence of unmaterialized contracts. The composition rule is stated against the live field names.
- Resolved during synthesis grounding: subroutine-validation ownership. The mini-blueprint Subroutine Validation rule reads as a self-contained runtime gate but explicitly defers to `skill-shape-contract.md#mode-independent-dispatch`; the durable owner is the skill-shape contract plus handoff schema, with mini-blueprint a precedent.

## Addendum Log

- 2026-06-10: Leaf materialized from the parent seed during series materialization.
- 2026-06-14: Both planning consultant positions and rebuttal addendums written; an operator-requested rebuttal-of-rebuttal round confirmed convergence and corrected the subroutine-validation provenance citation.
- 2026-06-14: Planning synthesis written - rewrote the brief into one decision (D1-D9) resolving all five open planning questions: derive-per-step, phase-complete boundary predicate (incl. checkpoint approval), blueprint-allowlist multi-extension ordering, handoff-time merge with halt-on-conflict, and a new `extension-composition.md` runbook registered in `orchestrator.md`. No decision fork remained; leaf left at `P-synth` pending approval to begin implementation planning.
