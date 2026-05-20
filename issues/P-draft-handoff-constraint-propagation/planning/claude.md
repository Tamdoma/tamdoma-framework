# Position

The framework should grow exactly one new class of artifact — an **operator invariant** — and treat it as a first-class, run-scoped, workspace-mutable file under `/.spec/workspaces/<name>/orchestrator/invariants/<id>.md`, referenced from every handoff in the same run via a new optional typed array field on `handoff-v1`. Propagation should be enforced by extending the existing handoff-schema validator (`.claude/hooks/validation/validate-handoff-schema.ts`), and adherence should be enforced by exactly one new `test-verify` subroutine (`subroutines/verify/invariant-adherence.md`) that reads each referenced invariant file and applies its declared machine-checkable `verify_recipe`.

This shape is the minimal additive change that lands the seed's acceptance criteria without inventing a parallel framework. It reuses three precedents already in the host codebase (`.claude/workflow/orchestrator/handoff-schema.md`):

- `fidelity_sources` — a typed handoff field that points to authoritative artifacts on disk and pairs with a `force_load` library carrying operating instructions. This is the closest existing model for "a handoff field that propagates a contract by reference rather than by value".
- `verified_inputs[]` — a typed array hooks enforce; orchestrator-written, hook-rejected when keys are missing. This is the precedent for "a typed array on handoff-v1 that hooks check at write time".
- `/.spec/workspaces/<name>/orchestrator/handoffs/` — the workspace-mutable-runtime root that already houses per-run JSON artifacts. The new `invariants/` folder lives alongside it for the same reason: it is per-run state, scoped to one workspace, owned by the orchestrator at write time and read by skills at handoff time.

Treat the seed's improvised `downstream_constraints[]` inline-array convention as the wrong shape for the framework even though it survived the consumer-project run. Inline-array-in-every-handoff fails three host-codebase fits:

1. It duplicates data into every handoff JSON, which is exactly the pattern `fidelity_sources` was introduced to avoid (the handoff carries a path, the artifact lives on disk).
2. It puts a forward-binding rule in a per-spawn JSON that the orchestrator must remember to copy on every transition. The framework already pays this cost elsewhere (handoff hooks enforce the next-phase contract) and the right move is to lift the new contract into the same hook-enforced surface, not to add a new manual-copy convention.
3. It hides supersession. Inline arrays have no mechanism to declare an invariant retired mid-run except by silent omission, which the same hook now has to allow (or block) without enough information to decide.

The recommended shape resolves all six decision-framing questions in `plan.md`:

1. **Storage shape.** Sibling artifact under `/.spec/workspaces/<name>/orchestrator/invariants/<id>.md` is the canonical declaration. The handoff field is a path-array reference, not an inline payload. The `fidelity_sources` precedent in `handoff-schema.md` directly supports this shape (`.claude/workflow/orchestrator/handoff-schema.md`).
2. **Propagation enforcement.** Extend `.claude/hooks/validation/validate-handoff-schema.ts` with a propagation-drop check that compares the new handoff's invariant references against the union of unrescinded invariants from prior handoffs in the same run. The verifier subroutine layer enforces adherence, not propagation. Split responsibility cleanly: hooks own "is the contract carried?", verifier owns "is the contract honored?".
3. **Verification subroutine shape.** Add exactly one new `verify/invariant-adherence` subroutine. Do not thread invariant awareness into each existing `verify/*-coverage` subroutine. Each invariant's machine-checkable `verify_recipe` field, declared inline in the invariant file's YAML frontmatter, tells the verifier which artifacts to read and which check to run. This keeps the test-verify catalog uniform with the existing per-subroutine shape (`.claude/skills/test-verify/SKILL.md`).
4. **Relationship to `corrections.md`.** Separate surfaces forever. The vocabulary, the path, and the lifecycle all differ. `corrections.md` is cross-run reactive learning read at session startup (`.claude/workflow/orchestrator/startup.md`). Invariants are per-run proactive contracts read at handoff time. Merging them would force the framework to discriminate two unrelated lifecycles inside one file shape.
5. **Release/supersede semantics.** Every invariant declaration carries an optional `superseded_by` frontmatter field. When set, the hook treats the invariant as no longer required to propagate downstream and the verifier subroutine skips it. The supersession act itself is logged via the same execution-log surface that records skill runs, so the audit trail is preserved.
6. **Applicability bounding.** Every invariant declaration carries `applies_to.phases: string[]` and `applies_to.skills: string[]` selectors. The verifier subroutine only runs an invariant's `verify_recipe` against artifacts produced by phases or skills that match. An invariant with no `applies_to` selector binds the whole run.

Vocabulary: use `invariant` with `INV-N` identifiers parallel to `COR-N` in `corrections.md`. The term is already implicit in the framework's "make illegal states unrepresentable" posture (`.claude/skills/_principles/principles-test.md`-adjacent and the broader `_principles/*` posture). Disambiguate from type-system invariants via the canonical storage path; the noun is local to this surface and concepts.md will pin it.

# Recommended Direction

Land six additive changes, in this order, with the planning brief's Workstreams A through E as the natural decomposition:

1. **New artifact class: operator invariant.** Documented in `.claude/docs/concepts.md` and `.claude/docs/llm-context.md`. Vocabulary noun: `invariant`. Identifier shape: `INV-N`. Storage: `/.spec/workspaces/<name>/orchestrator/invariants/INV-<n>.md`. On-disk shape: YAML frontmatter (id, declared_at, declared_by_handoff_id, applies_to.phases[], applies_to.skills[], verify_recipe, superseded_by, intent_prose_summary) plus a prose body explaining the operator intent in plain language. A schema entry under `.claude/schemas/` (e.g. `invariant.schema.yaml`) makes the shape machine-validatable.

2. **New `handoff-v1` field: `invariants: string[]`.** Optional. Carries absolute file paths to active operator-invariant declarations. Documented in `.claude/workflow/orchestrator/handoff-schema.md` next to `fidelity_sources` and `verified_inputs`. Field semantics: if a handoff in a blueprint run references an invariant by path, the framework treats that invariant as active for every subsequent handoff in the same run unless the invariant is superseded. The orchestrator writes the field; hooks enforce it.

3. **Hook propagation-drop check.** Extend `.claude/hooks/validation/validate-handoff-schema.ts` (or add a sibling validator under `.claude/hooks/validation/`) with a check that compares each new handoff's `invariants[]` against the union of unrescinded invariants from prior handoffs in the same blueprint run, where "the same run" is determined by workspace boundary plus blueprint state. Reject any handoff that drops an unrescinded invariant with an error message citing the originating handoff id and the invariant id. The workspace-state-tracked active set lives in `/.spec/workspaces/<name>/orchestrator/.hook-state.json` next to existing gate state (`.claude/docs/architecture.md`).

4. **New `verify/invariant-adherence` subroutine in `test-verify`.** File at `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` following the existing per-subroutine shape (read inputs, cross-reference, PASS threshold, FAIL threshold). Reads `phase_handoff_path`, enumerates the `invariants[]` field, for each referenced invariant file reads the YAML frontmatter, applies `applies_to` filtering, runs the declared `verify_recipe`, and emits PASS/FAIL with citations per `_principles/principles-test.md` ("Specificity Over Vagueness", "Reproduce Before Report"). Register the new subroutine in the `## Subroutines` catalog of `.claude/skills/test-verify/SKILL.md`. Update `.claude/workflow/orchestrator/verification.md` to list it under the recommended subroutines.

5. **Documentation updates and reference-index registration.** Update `.claude/docs/concepts.md` (add `Operator invariant` entry), `.claude/docs/llm-context.md` (add the new artifact class to the quick reference), `.claude/docs/framework-overview.md` (one short paragraph in the existing flow describing where invariants fit between handoff and verification), `.claude/workflow/orchestrator/handoff-schema.md` (new field in the contextual fields table plus a dedicated subsection), `.claude/workflow/orchestrator/startup.md` (note: invariants live under workspace runtime state; they are not read at session startup; `corrections.md` remains the startup read), and `.claude/docs/reference-index.md` (entries for the new schema, the new verifier subroutine, and the new validator file).

6. **Worked example.** Add one canonical worked example to `.claude/workflow/orchestrator/handoff-schema.md`. Use a realistic operator invariant (e.g., the consumer-project geo-page uniqueness invariant from the seed). Show the YAML frontmatter, three sequential handoff JSON payloads showing the path-array propagation, a `verify/invariant-adherence` PASS log, and a final deliberate-violation handoff showing the hook rejection error. Cite the example from `concepts.md` and `framework-overview.md`.

The skill-shape contract (`.claude/workflow/skill-shape-contract.md`) is unaffected: `test-verify` gains one new advertised subroutine, nothing else changes about dispatch behavior. The leaf-executor rule still holds.

# Risks

- **Folklore-verifier risk.** If `verify_recipe` is optional or accepts only prose, the verifier subroutine becomes an LLM judging prose against prose, which violates `_principles/principles-test.md` ("Specificity Over Vagueness", "Reproduce Before Report"). Mitigation: make `verify_recipe` mandatory in the schema, with a small typed grammar of supported recipe kinds (e.g., `kind: grep`, `kind: matrix-coverage`, `kind: skill-output-contains`, `kind: subroutine-dispatch` that defers to another verifier subroutine, plus a documented `kind: human-review` escape valve that halts for operator review and never silently passes). Reject pure free-text recipes at schema validation time.
- **Operator-blocking risk from over-aggressive propagation.** If hooks block any handoff that drops an invariant and supersession is the only release valve, an operator who deliberately scope-narrows mid-run gets stuck. Mitigation: the `superseded_by` field plus a documented user-confirmation flow at supersession time, so the act of releasing an invariant is auditable but never forces a manual file edit during a live run.
- **Cross-workspace leakage.** Invariants must be scoped to the workspace whose orchestrator state declared them. If the active-invariant set is keyed only by blueprint run id, a parallel workspace running the same blueprint could collide. Mitigation: key the active set by `(workspace, blueprint, run_id)` triple, and store the file under the workspace's own `/.spec/workspaces/<name>/orchestrator/invariants/` so the path itself enforces the scope.
- **Vocabulary collision.** "Invariant" is a loaded computer-science term that already means "type-system or runtime guarantee". Operators may read it as "the framework will run a static check for me". Mitigation: pin the noun in `concepts.md` as "operator invariant" (with the qualifier in the first sentence of the entry) and use `INV-N` identifiers consistently. The canonical storage path also disambiguates: anything under `/.spec/workspaces/<name>/orchestrator/invariants/` is an operator invariant.
- **Schema-version pressure.** Adding a new typed field to `handoff-v1` is additive, but if the new field becomes mandatory (which it should not at the schema level — a blueprint with zero invariants must validate identically), the framework drifts toward needing `handoff-v2`. Mitigation: keep the field optional in `handoff-v1` and rely on the hook propagation-drop check to make it effectively mandatory only when an upstream handoff declared invariants. This preserves the additive guarantee from the seed's constraints and exclusions section.
- **Verifier coupling to artifact shapes.** Each `verify_recipe` kind has to know how to read the artifact it checks. If recipe kinds grow unbounded, the verifier subroutine accretes complexity. Mitigation: cap the initial recipe-kind grammar to four kinds (grep, matrix-coverage, skill-output-contains, subroutine-dispatch), and require new kinds to land via their own follow-up issues so each addition gets explicit review.
- **`SKILL.md` size pressure.** Adding one subroutine plus a catalog row in `test-verify/SKILL.md` is well within the recommended size guideline (`.claude/workflow/skill-shape-contract.md`), but the new subroutine file itself must stay aligned with the existing six verifier subroutines' compact shape. Mitigation: the new file follows the four-section shape used by `component-coverage.md` and siblings.

# Simpler Alternative

Ship workstreams A, B, and D only — declaration artifact, hook propagation check, vocabulary and docs — and defer the verifier subroutine (workstream C) to a follow-up issue. Acceptance criterion 3 (verifier subroutines enumerate active invariants) and criterion 7 (worked example showing verification at phase M) become explicitly deferred-to-follow-up.

This simpler path lands the most expensive part of the seed's value (the framework now has a vocabulary for operator invariants, hooks propagate them automatically, and orchestrator improvisation goes away) without committing to a `verify_recipe` grammar before we have a second worked example to test it against. The risk is that the framework ships a constraint surface no verifier reads, and consumer projects route around it the same way they routed around the missing surface in the first place. The acceptance criteria explicitly require a verifier, so this path requires the user to accept narrower acceptance criteria for the initial ship.

Reject this simpler alternative for the initial implementation unless the planning synthesis surfaces concrete evidence that the four-kind `verify_recipe` grammar is the wrong shape. The seed's "machine-enforced rather than orchestrator-discipline-enforced" framing is exactly the bar criterion 3 sets; shipping without a verifier ships the surface but not the enforcement.

# Checklist

### Storage shape and vocabulary

- [ ] Pin the noun "operator invariant" in `.claude/docs/concepts.md` with the disambiguator in the first sentence of the entry
- [ ] Pin the identifier scheme `INV-N` parallel to `COR-N`
- [ ] Pin the canonical storage path `/.spec/workspaces/<name>/orchestrator/invariants/INV-<n>.md`
- [ ] Add `.claude/schemas/invariant.schema.yaml` with required frontmatter fields: `id`, `declared_at`, `declared_by_handoff_id`, `applies_to.phases[]`, `applies_to.skills[]`, `verify_recipe`, `superseded_by` (optional), `intent_prose_summary`
- [ ] Define the four-kind `verify_recipe` grammar (`grep`, `matrix-coverage`, `skill-output-contains`, `subroutine-dispatch`) plus the `human-review` halt escape valve, all enforced at schema-validation time

### Handoff-v1 field and propagation enforcement

- [ ] Add `invariants: string[]` to `handoff-v1` as an optional typed field
- [ ] Document the field in `.claude/workflow/orchestrator/handoff-schema.md` next to `fidelity_sources` and `verified_inputs`
- [ ] Extend `.claude/hooks/validation/validate-handoff-schema.ts` (or add a sibling validator under `.claude/hooks/validation/`) to compare new handoff `invariants[]` against the workspace-state-tracked active set
- [ ] Track the active set in `/.spec/workspaces/<name>/orchestrator/.hook-state.json` keyed by `(workspace, blueprint, run_id)`
- [ ] Emit hook-rejection error messages that cite the originating handoff id and the invariant id
- [ ] Honor `superseded_by` by removing the invariant from the active set when the supersession is written

### Verification subroutine

- [ ] Add `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` following the existing per-subroutine four-section shape
- [ ] Register the new subroutine in the `## Subroutines` table of `.claude/skills/test-verify/SKILL.md`
- [ ] Update `.claude/workflow/orchestrator/verification.md` recommended-subroutines list
- [ ] Confirm PASS/FAIL citation format aligns with `_principles/principles-test.md` ("Specificity Over Vagueness", "Reproduce Before Report")

### Documentation

- [ ] Add `Operator invariant` entry to `.claude/docs/concepts.md`
- [ ] Add the new artifact class to `.claude/docs/llm-context.md`
- [ ] Add one short paragraph to `.claude/docs/framework-overview.md` placing invariants between handoff and verification
- [ ] Update `.claude/workflow/orchestrator/startup.md` to clarify invariants are workspace runtime state, not a startup read
- [ ] Add reference-index rows for the new schema, the new verifier subroutine, and the new validator file in `.claude/docs/reference-index.md`

### Worked example and regression coverage

- [ ] Add a canonical worked example to `.claude/workflow/orchestrator/handoff-schema.md` covering declaration, propagation across three handoffs, verifier PASS, and deliberate-violation rejection
- [ ] Confirm a blueprint that declares zero invariants validates identically before and after the change
- [ ] Confirm parallel workspaces running the same blueprint do not cross-pollute invariant sets

### Preservation constraints

- [ ] No changes to `corrections.md` shape, path, or `COR-N` vocabulary
- [ ] No new mode beyond `blueprint` or `direct`
- [ ] `fidelity_sources` and `verified_inputs[]` shapes unchanged
- [ ] `test-verify` dispatch contract unchanged (one new advertised subroutine, no change to local-planning rules)
- [ ] Existing six `verify/*-coverage` subroutines unchanged

## Rebuttal Addendum

Pending rebuttal addendum against Codex's independent planning position.

## Addendum Log

- Independent planning position written on 2026-05-20 from the planning brief and the live `.claude/` surfaces named in `## Framework Anchors`. Did not read `codex.md`.
