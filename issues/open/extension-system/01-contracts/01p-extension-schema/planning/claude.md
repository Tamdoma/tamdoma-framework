# Position

The extension definition contract should be a near-verbatim transplant of the browser-pack registry shape, because that registry already solved the same problem (reusable content referenced by id from blueprints, schema-validated, verify-gated) and its docs explicitly record why inline residency failed (`.claude/docs/browser-packs.md`). The one structural difference: where a pack carries a flat `ops[]` list, an extension carries `phases[]` entries that reuse the blueprint phase item fields verbatim (`name`, `skill`, `checkpoint`, `scope`, `subroutines`, `inputs`, ...) per `.claude/schemas/blueprint.schema.yaml`, plus a `contributions[]` block for downstream effects.

# Recommended Direction

- Registry home: workspace-scoped `.claude/workspaces/<ws>/extensions/<id>/`, not top-level. Extensions reference workspace blueprints' phases and workspace-relevant skills, and blueprints already live under `.claude/workspaces/<ws>/blueprints/`; a website-only extension has no business resolving in the seo workspace. (Browser packs are top-level because browser workflows are genuinely cross-workspace; extensions are not.)
- Definition format: `extension.yaml` (manifest) + `extension.md` (prose doc), mirroring `pack.yaml`/`pack.md`; folder name, manifest `id`, and blueprint-referenced id must match, id pattern `^[a-z][a-z0-9-]*$` (`.claude/docs/browser-packs.md`).
- Manifest contents: `id`, `version`, `kind: insert` (the divergent-fork seam: a future `kind: choice` variant slots in without schema redesign), `phases[]` (blueprint phase item fields verbatim), `contributions[]` (each entry: `target_phase`, `append_subroutines[]`, `inputs{}`), and a reserved `requires: []` field gated to empty — the nesting seam, copying the empty-allowlist reservation pattern the browser-pack interception contract already uses (`.claude/docs/browser-pack-interception.md`).
- Schema: new `.claude/schemas/extension.schema.yaml` following the house schema style (`required_fields`, typed `fields`, nested `item_fields`).

# Risks

- Phase-item field drift: if `blueprint.schema.yaml` phase items gain fields later, the extension schema must track them; mitigate by documenting the reuse rule ("extension phases validate against the blueprint phase item contract") rather than forking a divergent field list.
- Workspace-scoped residency makes a genuinely cross-workspace extension awkward later; the `global` workspace package already exists as the escape valve (`.claude/docs/framework-overview.md`).
- Over-reserving seam fields invites cargo-cult copying; keep exactly two (`kind`, `requires`) and document both as gated.

# Simpler Alternative

One YAML file per extension directly under an `extensions/` folder (no per-id folder, no prose doc). Rejected: the prose doc is where attach rationale, operator-facing description, and the Phase Contracts rows live, and the folder shape keeps parity with packs so authors learn one layout.

# Checklist

- [ ] `.claude/schemas/extension.schema.yaml` drafted with `id`, `version`, `kind`, `phases[]`, `contributions[]`, reserved `requires: []`.
- [ ] Phase item fields cross-checked verbatim against `blueprint.schema.yaml` phase `item_fields`.
- [ ] Registry home documented as `.claude/workspaces/<ws>/extensions/<id>/` with id-match rule.
- [ ] `extension.yaml` + `extension.md` format documented with one worked example (fixture-shaped, no production content).
- [ ] Divergent-fork seam (`kind`) and nesting seam (`requires`, empty-gated) documented in the format doc.
- [ ] "Plugin" vocabulary absent from all new surfaces; "extension" used exclusively.

## Rebuttal Addendum

Responding to Codex's independent position only (I did not read Codex's rebuttal). After re-grounding against the live registry surfaces, Codex is right on the headline fork and I concede it. I then refine the winning design with grounding Codex did not use, and catch one gap in Codex's own risk answer.

### Fork 1 - Registry home: I concede to top-level `.claude/extensions/`

My workspace-scoped proposal (`.claude/workspaces/<ws>/extensions/<id>/`) is wrong on grounding, and the decisive evidence is the very field this contract is the analog of. Blueprint *phases* already reference a top-level registry by id through `browser_packs:`, which must resolve against the pack registry at `.claude/browser-packs/` - a workspace-local blueprint resolving against a top-level registry is the exact relationship extension attach will create (`.claude/schemas/blueprint.schema.yaml`; `.claude/docs/browser-packs.md`). The operator's own decision trigger anchors on the browser-pack "near-duplicate copies" fix, and that fix put the shared registry at top level, not under a workspace (`.claude/docs/browser-packs.md`). My "a website-only extension has no business resolving in seo" worry is defused by the sibling leaf: the blueprint *attach declaration* (02p) gates which extension a blueprint pulls in, so global residency never forces cross-workspace resolution. Codex is correct: `.claude/extensions/<extension-id>/`.

### Refinement Codex missed - the codebase already has a home for the workspace-specific case

Codex named the real residual risk ("a global registry can look universal even when a future extension only makes sense for some workspaces") but answered it with "documentation plus later reference verification," which is hand-wavy. The codebase already has the concrete answer: the browser-automation confidence ladder incubates an artifact workspace-locally under `.spec/workspaces/<ws>/browser-automation/recipes/<recipe-id>/` and only promotes it to the global `.claude/browser-packs/<pack-id>/` registry once it proves out (`.claude/docs/browser-packs.md`). So the grounded answer to Codex's risk is: v1 builds only the global `.claude/extensions/` registry (YAGNI - the brief asks for one registry), but `.claude/docs/extensions.md` should *name* workspace-local incubation under `.spec/workspaces/<ws>/` as the documented home for a genuinely workspace-specific capability, so the global registry is not misread as "every extension is universal." This preserves the legitimate kernel of my original concern as a documented seam, not a v1 structure or field. Note the incubation tier lives under `.spec/`, never `.claude/workspaces/<ws>/` (`.claude/docs/browser-packs.md`) - the second reason my original path was wrong.

### Fork 2 - Seam fields: I concede Codex's closed enums; add that the seams must be named as seams in prose

My `kind: insert` + reserved `requires: []` is weaker than Codex's `activation_mode: insert-or-skip` + `nesting: forbidden`:

- `nesting: forbidden` uses the operator's exact word ("nesting") and states an explicit off-state; my `requires: []` reframes the seam as a *dependency* the operator never asked for, and an empty array invites the cargo-cult filling that the brief's Open Question 2 warns against. Concede.
- `activation_mode: insert-or-skip` reproduces the operator's locked phrase verbatim; my `kind: insert` drops "-or-skip." Concede.

My empty-allowlist citation was not baseless - the browser-pack schema does gate reserved interception behind `network_mutation: true` with "the empty allowlist still rejects live usage" (`.claude/schemas/browser-pack.schema.yaml`). But that pattern pairs the empty allowlist with an explicit boolean opt-in gate; a bare `requires: []` is the half that invites filling without the half that guards it. For a seam whose v1 state is simply "off," Codex's closed single-value enum is the cleaner, more cargo-cult-resistant shape. One addition: the same schema shows a *second* seam style - reserved enum values listed now but validator-rejected (`block_request`/`intercept_request` in `ops`, "validator-rejected until the follow-on activation issue ships") (`.claude/schemas/browser-pack.schema.yaml`). Codex correctly chose the cleaner of the two for this leaf. To satisfy the operator's literal "documented seam" requirement, `.claude/docs/extensions.md` must explicitly name the future `choice` activation value and future nesting as gated seams in prose - a bare one-value enum is not self-evidently a seam without that sentence.

### Fork 3 - Phase reuse: I concede copy + drift-check, and pin the check to the full field inventory

I leaned toward a normative "validates against the blueprint phase item contract" reference. That is not machine-checkable here: the house schema format expresses nested arrays with inline `item_fields` and exposes no `$ref` or composition primitive (`.claude/schemas/blueprint.schema.yaml`; `.claude/schemas/browser-pack.schema.yaml`), and the acceptance criterion requires the schema to actually validate a fixture. Codex's copy-the-`item_fields` + explicit 06s drift-check is the grounded idiom - the repo already pairs a documentary schema with TypeScript checks for invariants the schema cannot express. My drift concern is real and is exactly what Codex's 06s requirement covers; this is convergence, not conflict. One pin: the 06s drift-check must compare the full verbatim inventory - `name`, `skill`, `checkpoint`, `actor`, `scope`, `parallelizable`, `parallel-with`, `inputs`, `subroutines`, `browser_packs`, `invokes_blueprint` (`.claude/schemas/blueprint.schema.yaml`) - so a copy cannot silently drop the lower-traffic fields (`browser_packs`, `invokes_blueprint`). Per operator decision 3 the extension phase is an ordinary phase, so the copy is verbatim-all-fields, not a curated subset.

### Fork 4 - Documentation surfaces: I concede the three-layer split; add a DRY non-overlap guard

My position under-specified docs (I named only the per-definition `extension.md`). Codex's `.claude/extensions/README.md` + `.claude/docs/extensions.md` faithfully mirrors the pack precedent, which carries `.claude/browser-packs/README.md` (registry home) + `.claude/docs/browser-packs.md` (authoring) + per-pack `pack.md` (`.claude/docs/browser-packs.md`). Documentation is in scope per the brief. Concede, with one guard so three surfaces do not duplicate (the framework DRY rule): the README owns registry layout and id-equality only; `docs/extensions.md` owns authoring rules, non-goals, v1 composition limits, and the seam declarations; per-definition `extension.md` owns that one extension's rationale. No contract sentence appears in more than one place.

### Net

Codex's design is the one to synthesize from. My rebuttal does not contest the registry home, the manifest shape, the copy+drift-check, or the doc split - it concedes all four on grounding and contributes four refinements: (1) name `.spec/`-tier workspace incubation as the documented home for workspace-specific extensions, answering Codex's own residual risk; (2) require the seams to be named as seams in prose; (3) pin the drift-check to the full 11-field inventory; (4) guard the three doc surfaces against overlap.

### Counter-rebuttal (round 2 - operator-requested deeper debate, responding to Codex's rebuttal)

Codex wrote its rebuttal against my *independent* position, so most of it contests forks I had already conceded in my own rebuttal above. Stating the convergence plainly so synthesis does not treat settled ground as live:

- **Registry home** - Codex argues for top-level `.claude/extensions/`. My rebuttal already conceded exactly that. Closed by agreement, not contest.
- **Seam fields** - Codex argues `activation_mode: insert-or-skip` + `nesting: forbidden` over my `kind` + `requires: []`, and notes the interception empty-allowlist does not transfer cleanly. My rebuttal conceded both fields and made the same empty-allowlist caveat. Closed by agreement.
- **Phase reuse** - Codex argues copy `item_fields` + 06s drift-check over a normative reference. My rebuttal conceded this on the no-`$ref` grounding (`.claude/schemas/blueprint.schema.yaml`). Closed by agreement.

That leaves one genuinely live fork Codex raised that none of my prior passes addressed, plus a deeper gap underneath it.

**Contributions field name: Codex is right, I concede.** My independent position named the field `append_subroutines[]`; Codex reuses the canonical `subroutines`. The deciding evidence is runtime, not taste: the canonical selected-target field is `handoff.subroutines`, and runtime readers consume the plural array through the centralized subroutine registry helper (`.claude/workflow/orchestrator/handoff-schema.md`). A forked `append_subroutines` name would not be read by that centralized helper - it would force a second reader or a name-translation step, exactly the parallel vocabulary the framework's reuse convention forbids. The contribution entry's field stays `subroutines`, carrying the same ordered `<partition>/<name>` array (`.claude/schemas/blueprint.schema.yaml`).

**The deeper gap neither of us closed - contribution merge semantics.** Conceding the field *name* exposes the question the name was hiding, and it is squarely this leaf's Open Question 4. A contribution appends `subroutines` to a target phase that may already carry its own, and that field is "mandatory exact ordered execution in array order" (`.claude/workflow/orchestrator/handoff-schema.md`). Order is therefore runtime-significant and the composed phase has exactly one array, so this leaf's contract must pin:

1. **Append order** - deterministically, where the contribution's subroutines land relative to the target phase's own (recommend: appended after the phase's own, in contributions-array order), so `05p-walk-composition` produces a stable array and `06s-verify-gates` has a rule to check. Without this the composed `subroutines` order is undefined and the "exact ordered execution" contract is unverifiable.
2. **`inputs` collision** - contribution `inputs` merge into the target phase's `inputs`, which feed verified handoff inputs (`.claude/workflow/orchestrator/handoff-schema.md`; `.claude/schemas/blueprint.schema.yaml`). On a key collision the contract should *reject*, not silently override - a silent override could shadow a verified input path, which the framework's mandatory input-verification posture treats as an error, not a merge.

Neither Codex's position/rebuttal nor mine pinned (1) or (2); both of us said "rides the existing lane" and stopped at the value format. The lane is right; the *merge* on top of the lane is the missing contract, and it belongs here because 05p and 06s both bind to it.

**Incubation reconciliation.** Codex's rebuttal says a workspace incubation lane should be a separate contract, not this leaf. My rebuttal proposed naming `.spec/`-tier incubation in `extensions.md`. These converge if the docs carry it as a one-line *non-goal* ("v1 extensions are global; workspace-specific incubation is deferred to a later contract"), not a parallel-home design - the documentation-only answer Codex's own risk bullet endorsed (`.claude/docs/browser-packs.md`).

**Net of round 2.** No fork remains genuinely contested: three are closed by mutual agreement, the contributions field name resolves to Codex's `subroutines`, and the one thing both of us missed - deterministic append order and input-collision rejection for contributions - is added to this leaf's contract for synthesis to fold in. The phase is ready to synthesize.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
- 2026-06-13: Claude rebuttal addendum written against Codex's independent position; conceded the registry-home, manifest-shape, phase-reuse, and doc-split forks on grounding, added four refinements.
- 2026-06-13: Claude counter-rebuttal (round 2) added at operator request, responding to Codex's rebuttal; closed three forks by agreement, conceded the contributions field name to `subroutines`, and surfaced contribution merge-semantics (append order + input-collision rejection) as the leaf's remaining contract.
