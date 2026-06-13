# Planning Brief

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `01-contracts`
Issue root: `issues/open/extension-system/01-contracts/01p-extension-schema/`
Execution mode: parallel (files-disjoint with `02p-blueprint-attach-fields` and `03p-state-selection-fields`)

## User Intent Snapshot

Requested change: Define the extension definition contract - a new extension schema under `.claude/schemas/`, the cross-blueprint extension registry folder home, and the manifest-plus-prose definition format extensions are authored in.

Outcome sought: An extension is declarable exactly once in a registry as ordered ordinary phase entries plus explicit named downstream contributions, schema-validated the way browser packs are, so blueprints can later reference it by id without carrying near-duplicate inline copies.

Why this matters now: This contract is the root dependency of the entire series - the blueprint attach fields (02p) reference extension ids this contract defines, the runtime wave composes the phase entries this contract shapes, and the verify gates (06s) validate against this schema. Nothing downstream can start until the artifact class exists.

Constraints and exclusions: No runtime behavior, no orchestrator changes, no real extension content, no skill changes. The term "plugin" stays reserved for the existing CSS/JS plugin-class contract at `.claude/skills/_shared/constants/plugin-class-catalogue.json`; all new surfaces use "extension" exclusively.

Decision trigger: The operator locked registry residency over inline residency during the 2026-06-10 planning grill, citing the documented inline-residency failure in `.claude/docs/browser-packs.md` ("near-duplicate copies"); the contract must be settled before any parallel leaf or downstream wave can bind to it.

## Observed Symptom

The framework has no artifact class that can describe an optional phase bundle, so optional capabilities (CMS, booking, multilingual, etc.) require authoring combinatorial near-duplicate blueprints. `blueprint.schema.yaml` has no conditional or attach construct, and there is no schema anywhere that could validate a reusable bundle of phases plus its downstream effects.

## Expected Behavior

An extension is declarable once in a registry as:

- ordered phase entries reusing the existing blueprint phase item shape (operator-locked decision 3 - no new sub-phase concept; `scope:`-disambiguated siblings per `.claude/workflow/phase-decomposition-rules.md`),
- plus an explicit contributions block naming target downstream phases, appended subroutines, and merged inputs (operator-locked decision 4 - contributions ride the existing handoff `inputs:`/`subroutines:` lanes),
- schema-validated the way browser packs are (id-named folder, manifest plus prose doc, id-match rule).

## Scope Of The Leaf

- New extension schema file `.claude/schemas/extension.schema.yaml` following the house schema style used by `blueprint.schema.yaml` (`required_fields`, typed `fields`, nested `item_fields`).
- The registry folder home for extension definitions, settled to top-level `.claude/extensions/<extension-id>/` (see `## Decision`), mirroring the top-level browser-pack registry.
- The definition format documentation: what files an extension definition consists of (`extension.yaml` manifest plus `extension.md` prose doc, per the browser-pack precedent), the id rules, the authoring shape, and the contribution merge contract.
- Documented future-seam fields for divergent-branch choice and nesting (operator-locked decisions 1 and 11): the format must leave explicit, gated room for both without implementing either.

## Non-Goals

- No id-resolution *enforcement* (that is `06s-verify-gates`; this leaf documents the rules only).
- No registry-resident production extension content (that is `07s-fixture-extension`; any example here is illustrative).
- No blueprint attach fields (that is `02p-blueprint-attach-fields`; placement is not the definition's job).
- No composition walk algorithm (that is `05p-walk-composition`; this leaf pins the declarative merge contract, not the walk mechanics).
- No workspace-local incubation lane, second registry, or v1 resolver path (named only as a deferred non-goal in docs).
- No runtime behavior, orchestrator change, hook change, skill change, or existing-schema behavior change.

## Operator-Locked Decisions In Force

From the parent seed's 2026-06-10 grill (binding, not re-litigable in leaf planning):

- Decision 2: registry residency mirroring browser packs; blueprints declare attach points by id; no self-injection, no auto-discovery.
- Decision 3: multi-phase bundles reuse the existing blueprint phase item shape; no new sub-phase concept.
- Decision 4: explicit named downstream contributions riding existing handoff `inputs:`/`subroutines:` lanes.
- Decision 1 + 11: insert-or-skip only in v1; divergent-branch choice and nesting are documented seams, not behavior.
- Decision 11: concept name is **extension**; "plugin" is reserved.

## Inputs Reviewed

- This leaf's `planning/plan.md` brief and both consultant positions (`planning/claude.md`, `planning/codex.md`), including both rebuttal addendums and the operator-requested round-2 addendums.
- Live grounding surfaces: `.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/browser-pack.schema.yaml`, `.claude/docs/browser-packs.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/phase-decomposition-rules.md`.
- Parent seed `issues/open/extension-system.md` and the series master state.

## Cross-Leaf Dependencies

- Provides to `02p-blueprint-attach-fields`: the extension id format and id-match rule that blueprint attach declarations reference.
- Provides to `05p-walk-composition`: the phase-entry shape, the contributions-block shape, and the declarative merge contract (append-only subroutines, merge-with-reject inputs) the composition walk must implement.
- Provides to `06s-verify-gates`: the schema file that check (b) validates definitions against, the registry layout that check (a) resolves ids into, the full-inventory phase-field drift check, the contribution subroutine append-order check, and the contribution `inputs` collision-rejection check.
- Provides to `07s-fixture-extension` and `08s-meta-create-extension`: the format the fixture is hand-authored in and the authoring skill scaffolds.
- Consumes from no other leaf: this leaf has no upstream dependency inside the series.

## Findings

- The browser-pack registry already solves this exact problem (reusable content referenced by id from blueprints, schema-validated, verify-gated) and lives at the **top level** `.claude/browser-packs/<pack-id>/`, not under a workspace (`.claude/docs/browser-packs.md`).
- Workspace-local blueprints already reference the top-level pack registry by id through the phase `browser_packs:` field, which "must resolve against the pack registry at .claude/browser-packs/" (`.claude/schemas/blueprint.schema.yaml`). A workspace-local blueprint resolving against a top-level registry is precisely the relationship extension attach will create - so a workspace-scoped extension registry is the wrong analog.
- The house schema format expresses nested arrays with inline `item_fields` and exposes no `$ref` or schema-composition primitive (`.claude/schemas/blueprint.schema.yaml`; `.claude/schemas/browser-pack.schema.yaml`). A normative "validates against the blueprint phase contract" reference is therefore not machine-checkable; the repo's idiom is to pair a documentary schema with TypeScript checks (`.claude/hooks/tests/test-blueprint-pack-refs.ts`).
- The blueprint phase `item_fields` set is 11 fields: `name`, `skill`, `checkpoint`, `actor`, `scope`, `parallelizable`, `parallel-with`, `inputs`, `subroutines`, `browser_packs`, `invokes_blueprint` (`.claude/schemas/blueprint.schema.yaml`).
- The canonical selected-target field is `handoff.subroutines`; runtime readers consume the plural ordered array through the centralized subroutine registry helper, and a non-empty array means "mandatory exact ordered execution in array order" (`.claude/workflow/orchestrator/handoff-schema.md`). A forked `append_subroutines` name would bypass that centralized reader.
- Because subroutine order is runtime-significant and a composed phase carries exactly one array, the *merge* of contributed subroutines and inputs onto a target phase is a real contract that neither consultant's independent position pinned (`.claude/workflow/orchestrator/handoff-schema.md`).
- The browser-pack model already separates global registry residency from project-local incubation: recipes incubate under `.spec/workspaces/<ws>/browser-automation/recipes/<recipe-id>/` and only promote to the top-level pack registry once proven (`.claude/docs/browser-packs.md`). This is the documented answer to "what about a workspace-specific extension," and it is a deferred non-goal, not a v1 structure.

## Judge Synthesis

Both consultants grounded their positions in the same live registry surfaces, and by the end of the rebuttal rounds they converged on every fork. The judge weighs the merged contract through host-codebase fit (does it mirror the proven browser-pack registry?), DRY (does it avoid parallel vocabulary and duplicated doc prose?), and the brief's four Open Questions.

- **Registry home (Open Question 1):** Codex argued top-level `.claude/extensions/`; Claude initially argued workspace-scoped and then conceded. Decisive evidence: blueprint phases already reference the top-level pack registry by id while themselves being workspace-local. Top-level wins; the "website-only extension in the seo workspace" worry is handled by the 02p attach declaration gating which extension a blueprint pulls in, not by registry residency.
- **Seam fields (Open Question 2):** Codex's closed single-value enums `activation_mode: insert-or-skip` and `nesting: forbidden` beat Claude's `kind` + reserved `requires: []`. They reproduce the operator's locked phrases verbatim and state an explicit off-state, where `requires: []` reframes a seam as a dependency and an empty array invites cargo-cult filling. Both agree the seams must additionally be *named as seams in prose* (`extensions.md`), because a one-value enum is not self-evidently a seam.
- **Phase reuse (Open Question 3):** Both converged on copying the blueprint phase `item_fields` into the extension schema (no `$ref` primitive exists) plus an explicit `06s` drift-check. Claude's pin holds: the drift-check compares the *full 11-field inventory* so a copy cannot silently drop lower-traffic fields (`browser_packs`, `invokes_blueprint`); per decision 3 the extension phase is an ordinary phase, so the copy is verbatim-all-fields.
- **Contributions shape and field name (Open Question 4):** The field is the canonical `subroutines` (Claude conceded `append_subroutines` because the centralized registry helper reads `handoff.subroutines`). Each contribution entry is `target_phase` + optional ordered `subroutines` (`<partition>/<name>`) + optional `inputs`; no wildcard targeting, conditionals, loops, retries, or templates.
- **Contribution merge semantics (synthesis addition, within Open Question 4):** Claude surfaced in round 2 that conceding the field *name* exposes the question the name hid - how contributed `subroutines` and `inputs` *merge* onto a target phase that may already carry its own. Codex never saw this point. The judge adopts it because the field is "mandatory exact ordered execution in array order," so the merge is a real contract that `05p` and `06s` both bind to. Placement respects the leaf boundary: **this leaf states the declarative contract** (subroutines are append-only after the phase's own, in `contributions[]` order; inputs merge with reject-on-collision), **`05p-walk-composition` implements the walk**, and **`06s-verify-gates` enforces both**. This needs no manifest field and no user decision.
- **Documentation (in scope per the brief):** Both converged on the browser-pack three-layer split with Claude's DRY non-overlap guard - `.claude/extensions/README.md` owns registry layout and id-equality; `.claude/docs/extensions.md` owns authoring rules, non-goals, v1 composition limits, the merge contract, and the seam declarations; per-definition `extension.md` owns that one extension's rationale. No contract sentence appears in more than one surface.
- **Incubation:** Reconciled to a one-line non-goal in `extensions.md` ("v1 extensions are global; workspace-specific incubation is deferred to a later contract"), naming the `.spec/`-tier precedent without building a second registry or v1 resolver path.

No real fork remains unresolved; every choice resolves on grounded evidence, so the phase is ready to approve.

## Decision

**Registry home.** Top-level `.claude/extensions/<extension-id>/`, mirroring `.claude/browser-packs/<pack-id>/`. Each definition folder contains `extension.yaml` (manifest) + `extension.md` (prose doc). Folder name, manifest `id`, and blueprint-referenced id must match; id pattern `^[a-z][a-z0-9-]*$`. Manifest carries no placement field - placement is the 02p attach surface's job.

**Schema.** New `.claude/schemas/extension.schema.yaml` in house style (`required_fields`, typed `fields`, nested `item_fields`). Required fields:

- `id` - string, pattern `^[a-z][a-z0-9-]*$`.
- `version` - string, semver pattern `^[0-9]+\.[0-9]+\.[0-9]+$`.
- `description` - single-line string.
- `activation_mode` - enum, v1 values `[insert-or-skip]` (closed; divergent-branch choice is a future enum value, named as a seam in `extensions.md`).
- `nesting` - enum, v1 values `[forbidden]` (closed; nested-extension support is a future value, named as a seam in `extensions.md`).
- `phases` - ordered array; `item_fields` is a verbatim copy of the blueprint phase `item_fields` (all 11: `name`, `skill`, `checkpoint`, `actor`, `scope`, `parallelizable`, `parallel-with`, `inputs`, `subroutines`, `browser_packs`, `invokes_blueprint`).
- `contributions` - ordered array; each entry: `target_phase` (string - a composed phase `name`), optional `subroutines` (ordered `<partition>/<name>` array, reusing the canonical field name and pattern `^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$`), optional `inputs` (handoff input object). No wildcard targeting, conditionals, loops, retries, or template expansion.

**Contribution merge contract (declarative; implemented by 05p, enforced by 06s).**

- `subroutines` are append-only: a contribution's subroutines append *after* the target phase's own, and multiple contributions to the same phase append in `contributions[]` array order. The composed phase carries exactly one ordered array, keeping "exact ordered execution" verifiable.
- `inputs` merge with reject-on-collision: a contribution's inputs merge into the target phase's inputs; a key collision is a composition error, never a silent override, because inputs feed verified handoff inputs.
- Subroutine reference format and resolution are the existing `<partition>/<name>` lane consumed by the centralized subroutine registry helper; this leaf reuses that lane and does not redefine resolution.

**Phase-reuse mechanism.** Copy `item_fields` into the schema (no `$ref`/composition primitive exists in the house format). `06s-verify-gates` compares the full 11-field inventory against `blueprint.schema.yaml` and fails on drift.

**Documentation (three-layer, DRY non-overlap).** `.claude/extensions/README.md` = registry layout + id-equality only. `.claude/docs/extensions.md` = authoring rules, non-goals, v1 composition limits, the merge contract, the two seam declarations, and the one-line incubation non-goal. Per-definition `extension.md` = that extension's rationale only.

**Enforcement handoff to 06s.** Validate every `extension.yaml` against the schema; compare extension phase `item_fields` against blueprint's full inventory; resolve blueprint extension references against `.claude/extensions/<id>/extension.yaml`; reject unmatched folder/manifest/referenced id; verify contribution subroutine append-order; reject contribution `inputs` key collisions.

## Detailed Checklist

- Registry and file contract:
  - [ ] Define `.claude/extensions/<extension-id>/` as the registry home (top-level, parallel to `.claude/browser-packs/`).
  - [ ] Require `extension.yaml` and `extension.md` in every definition folder.
  - [ ] Require folder name, manifest `id`, and blueprint-referenced id to match; id pattern `^[a-z][a-z0-9-]*$`.
  - [ ] Keep all placement fields out of the manifest.
- Schema contract (`.claude/schemas/extension.schema.yaml`):
  - [ ] Follow house style (`required_fields`, typed `fields`, nested `item_fields`).
  - [ ] Require `id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, `contributions`.
  - [ ] `activation_mode` enum restricted to `insert-or-skip` in v1.
  - [ ] `nesting` enum restricted to `forbidden` in v1.
  - [ ] `phases` item_fields = verbatim copy of the 11 blueprint phase fields (`name`, `skill`, `checkpoint`, `actor`, `scope`, `parallelizable`, `parallel-with`, `inputs`, `subroutines`, `browser_packs`, `invokes_blueprint`).
  - [ ] `contributions` entries = `target_phase` + optional ordered `subroutines` (`<partition>/<name>`) + optional `inputs`; no wildcard/implicit/conditional/loop/retry/template constructs.
  - [ ] Cross-check the copied phase fields verbatim against `blueprint.schema.yaml` phase `item_fields` at authoring time.
- Contribution merge contract (declarative documentation, no field):
  - [ ] Document subroutines as append-only after the phase's own, in `contributions[]` order.
  - [ ] Document inputs as merge-with-reject-on-collision (collision is an error, not an override).
  - [ ] State that the walk mechanics belong to `05p-walk-composition` and enforcement to `06s-verify-gates`.
- Documentation contract (three-layer, DRY non-overlap):
  - [ ] `.claude/extensions/README.md` documents registry layout and id-equality only.
  - [ ] `.claude/docs/extensions.md` documents authoring rules, non-goals, v1 composition limits, the merge contract, and both seam declarations (future `choice` activation, future nesting).
  - [ ] `.claude/docs/extensions.md` names workspace-specific incubation as a one-line deferred non-goal, citing the `.spec/`-tier precedent.
  - [ ] State that placement belongs to blueprint attach fields (02p), not the extension definition.
  - [ ] State that id-resolution enforcement belongs to the verify-gates leaf (06s).
  - [ ] State that any example is illustrative only; no registry-resident production extension is created here.
  - [ ] Verify no contract sentence is duplicated across the three surfaces.
- Verification handoff for later leaves (record in the brief, do not implement):
  - [ ] `06s-verify-gates` validates every `extension.yaml` against the schema.
  - [ ] `06s-verify-gates` compares extension phase `item_fields` against the full blueprint inventory and fails on drift.
  - [ ] `06s-verify-gates` resolves blueprint extension references against `.claude/extensions/<id>/extension.yaml` and rejects unmatched folder/manifest/referenced id.
  - [ ] `06s-verify-gates` verifies contribution subroutine append-order and rejects contribution `inputs` key collisions.
- Preservation constraints:
  - [ ] No runtime behavior, orchestrator change, hook change, skill change, or existing-schema behavior change.
  - [ ] No implicit targeting, auto-discovery, conditionals, loops, retries, or nested-extension behavior.
  - [ ] "Plugin" vocabulary absent from all new surfaces; "extension" used exclusively.

## Acceptance Criteria

- [ ] `.claude/schemas/extension.schema.yaml` exists, follows the house style, and validates a fixture-shaped example definition (no production content).
- [ ] Registry id-resolution rules are documented: folder name, manifest id, and blueprint-referenced id must agree; id pattern `^[a-z][a-z0-9-]*$` documented.
- [ ] Phase entries reuse the existing blueprint phase item fields, verifiably cross-checked against `blueprint.schema.yaml`'s 11 phase `item_fields`, with copy-plus-06s-drift-check recorded as the reuse mechanism.
- [ ] The contributions block names target phases, appended subroutines (canonical `subroutines`), and merged inputs explicitly - no implicit or wildcard targeting.
- [ ] The contribution merge contract is documented: subroutines append-only in deterministic order, inputs merge with reject-on-collision.
- [ ] The divergent-fork seam (`activation_mode`) and the nesting seam (`nesting`) are closed single-value enums in v1 and are named as gated seams in `.claude/docs/extensions.md`.
- [ ] The three documentation surfaces exist with no duplicated contract prose, and workspace incubation appears only as a deferred non-goal.
- [ ] The word "plugin" appears nowhere in the new schema, registry docs, or format documentation.
- [ ] No orchestrator, hook, skill, or existing-schema behavior changes.

## Constraints And Exclusions

No runtime behavior, no orchestrator changes, no real extension content; the term plugin stays reserved for the existing CSS/JS plugin-class contract. Id-resolution *enforcement* belongs to `06s-verify-gates`; this leaf only documents the rules. The composition *walk* belongs to `05p-walk-composition`; this leaf only states the declarative merge contract. The fixture extension itself belongs to `07s-fixture-extension`; any example in this leaf's docs is illustrative, not registry-resident. Workspace-specific incubation is a deferred non-goal, not a v1 structure.

## Done Means

The extension definition contract is settled: a top-level `.claude/extensions/<id>/` registry of `extension.yaml`+`extension.md`, a new `.claude/schemas/extension.schema.yaml` reusing the 11 blueprint phase fields plus a closed-enum-seamed manifest and an explicit contributions block with a documented append-only / reject-on-collision merge contract, and a three-layer DRY documentation split - all with "plugin" reserved and every downstream dependency (02p, 05p, 06s, 07s, 08s) able to bind to a stable shape.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/schemas/browser-pack.schema.yaml`
- `.claude/docs/browser-packs.md`
- `.claude/workflow/phase-decomposition-rules.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- "Plugin" term collision resolved to **extension**: the live codebase reserves "plugin" for the CSS/JS plugin-class contract at `.claude/skills/_shared/constants/plugin-class-catalogue.json` (dev-build-astro Check 15; test-verify css-output-coverage). This leaf's schema and docs must use "extension" exclusively.
- No `$ref`/schema-composition primitive in the house schema format (`.claude/schemas/blueprint.schema.yaml`; `.claude/schemas/browser-pack.schema.yaml`): confirmed - phase reuse must be a verbatim `item_fields` copy plus a TypeScript drift-check in 06s, not a normative schema reference.
- `handoff.subroutines` is the canonical ordered field consumed by the centralized subroutine registry helper, with array order runtime-significant (`.claude/workflow/orchestrator/handoff-schema.md`): confirmed - contributions reuse the `subroutines` name (not `append_subroutines`) and require a deterministic append-order merge contract so "exact ordered execution" stays verifiable.

## Addendum Log

- 2026-06-10: Issue materialized during series breakdown; planning brief seeded from the parent extension-system seed.
- 2026-06-13: Claude and Codex independent planning positions, rebuttal addendums, and operator-requested round-2 addendums completed; state at P-synth.
- 2026-06-13: Planning synthesis written into `plan.md`. Both consultants converged on every fork (top-level registry, closed-enum seams, copy+drift-check phase reuse, canonical `subroutines`, three-layer DRY docs); the judge adopted Claude's round-2 contribution merge contract (append-only subroutines, reject-on-collision inputs) and placed the walk in 05p and enforcement in 06s. No unresolved fork; phase awaits approval to begin implementation planning.
