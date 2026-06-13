# Implementation Brief

Status: Synthesized; awaiting operator approval to execute (`I-synth` -> `I-ready`).

## Inherited Intent Snapshot

- **Requested change:** Author the extension definition contract as declarative framework surfaces - a new `.claude/schemas/extension.schema.yaml`, the top-level `.claude/extensions/` registry home, and the `extension.yaml`+`extension.md` authoring format documentation - per the approved `planning/plan.md` decision.
- **Execution outcome sought:** An extension is declarable once in a top-level registry as ordered ordinary blueprint phase entries plus an explicit `contributions` block, schema-shaped the way browser packs are, so downstream leaves (02p, 05p, 06s, 07s, 08s) can bind to a stable contract.
- **Why this implementation matters now:** This is the root dependency of the whole series; nothing downstream can start until the artifact class and its schema exist.
- **Constraints and exclusions:** No runtime behavior, no orchestrator/hook/skill change, no existing-schema behavior change, no registry-resident production extension. "Plugin" stays reserved for the CSS/JS plugin-class contract; new surfaces use "extension" exclusively.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This leaf is pure declarative authoring with zero runtime surface; its discipline is mostly in what it refuses to build.
- **Execution trigger:** Operator approval of this implementation synthesis (`I-ready`).

## Implementation Scope

Author four durable surfaces plus one illustrative example, mirroring the proven browser-pack registry shape without copying its runtime machinery:

1. `.claude/schemas/extension.schema.yaml` - the manifest schema in house style.
2. `.claude/extensions/README.md` - the top-level registry home (layout + id-equality only).
3. `.claude/docs/extensions.md` - the authoring doc (rules, non-goals, v1 limits, merge contract, the two seam declarations, incubation non-goal) carrying one inline illustrative example.
4. Reference-index rows in `.claude/docs/reference-index.md` wiring all three surfaces into the configured `grounding.index`.

Two execution facts shape every deliverable, both grounded in the live registry this contract mirrors:

- **A new schema file is inert until 06s wires it.** The house has no schema auto-discovery: `framework:verify` validates `pack.yaml` only because that check is hand-wired (`.claude/docs/browser-packs.md`), and the frontmatter validator inspects only `.md` frontmatter through a closed `SCHEMA_MAP`, selects nothing under `.claude/extensions/`, and does not recurse into nested item-field arrays (`.claude/hooks/validation/validate-yaml-frontmatter.ts`). So the planning acceptance line "validates a fixture-shaped example definition" is met in this leaf only by a throwaway synthetic check; the committed automated gate is `06s-verify-gates`. The docs must say so explicitly.
- **"Verbatim copy of the 11 blueprint phase `item_fields`" is a structural-shape copy, not a prose copy.** Two blueprint phase fields carry blueprint-runtime-specific descriptions - `browser_packs` ("must resolve against the pack registry at .claude/browser-packs/ ... delivered by `bun run framework:verify`") and `inputs` ("Copied into generated blueprint-mode handoffs") (`.claude/schemas/blueprint.schema.yaml`). Copying those descriptions verbatim into an extension schema imports false claims. The copy is field-shape-faithful (names, `type`, `pattern`, `required`, enum `values`, nested `items:`); the two runtime-specific descriptions are neutralized to each field's structural meaning. This constrains how 06s writes its drift-check - inventory-plus-shape, not prose identity - so it is a recorded cross-leaf handoff.

## Non-Goals

- No `framework:verify` wiring or committed verification test (that is `06s-verify-gates`).
- No composition walk algorithm (that is `05p-walk-composition`; this leaf states the declarative merge contract only).
- No blueprint attach fields (that is `02p-blueprint-attach-fields`; placement is not the definition's job).
- No registry-resident production extension content or real `.claude/extensions/<id>/` definition folder (that is `07s-fixture-extension`; the example here is inline-illustrative only).
- No `pack-registry.ts` clone, no extension reference resolver, no auto-discovery, no implicit/wildcard targeting, no conditionals/loops/retries/templates, no nested-extension behavior.
- No runtime behavior, orchestrator change, hook change, skill change, or existing-schema behavior change.

## Deliverables

- `.claude/schemas/extension.schema.yaml` (new).
- `.claude/extensions/README.md` (new; ships the otherwise-empty registry folder).
- `.claude/docs/extensions.md` (new; carries the one inline illustrative example).
- Three rows in `.claude/docs/reference-index.md` (schema row, registry-folder row, doc row).

## Complexity Posture

Lowest net complexity that satisfies the contract. Four authored artifacts plus an inline example, all declarative; no new code, no new abstraction type, no new placement convention - every surface follows an existing browser-pack precedent. The single intentional addition beyond Codex's original three-surface scope is the reference-index rows, justified because the configured `grounding.index` *is* `.claude/docs/reference-index.md` (`issues/config.yaml`) and an unindexed schema/registry/doc trio would be invisible to every later leaf's grounding pass - the same registration convention browser-packs already follow, not new machinery.

## Risks

- **Prose-verbatim copy imports false claims (high).** Copying the `browser_packs`/`inputs` descriptions verbatim asserts blueprint-mode runtime an extension does not have, and pre-commits 06s to a prose-exact drift-check that fails on honest neutralization. Mitigation: copy field *shape* verbatim, neutralize runtime-specific prose, record the inventory-plus-shape drift-check handoff for 06s.
- **Mistaking schema delivery for validation (high).** Because packs are validated by a hand-wired check, a reader may assume the new schema is enforced and treat 06s as optional. Mitigation: the "documentary until 06s" sentence in `extensions.md` is a required deliverable.
- **Scope bleed into 06s/07s (medium).** "Validate a fixture-shaped example" tempts wiring a real validator or dropping a real definition folder. Mitigation: example stays inline-illustrative; the synthetic validation script stays uncommitted (see Rollout Notes).
- **DRY duplication across three surfaces (medium).** README, doc, and example can each restate id-equality or the merge contract. Mitigation: README owns layout+id-equality; doc owns authoring+merge+seams; example owns nothing normative; a duplicate-sentence check enforces it.
- **Reference-index omission (low, easy to miss).** Step 5 is the deliverable most likely dropped because the planning checklist did not enumerate it. Mitigation: it is an explicit deliverable here.
- **Empty registry folder (low).** `.claude/extensions/` ships with only `README.md`; git tracks it because the README is non-empty and no existing check references the folder. Confirm inertness via the `framework:verify` smoke run rather than assuming.

## Ordered Execution Structure

Author in dependency order; each artifact describes the one before it.

1. **Pre-flight.**
   - [ ] Confirm `.claude/schemas/extension.schema.yaml`, `.claude/extensions/`, and `.claude/docs/extensions.md` are absent before creating them.

2. **`.claude/schemas/extension.schema.yaml` (house style).** Mirror `browser-pack.schema.yaml`: top-level `name`/`version`/`description`, then `required_fields:`, then a `fields:` map (`.claude/schemas/browser-pack.schema.yaml`).
   - [ ] `required_fields`: `id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, `contributions`.
   - [ ] `id`: `type: string`, `pattern: "^[a-z][a-z0-9-]*$"`.
   - [ ] `version`: `type: string`, `pattern: "^[0-9]+\\.[0-9]+\\.[0-9]+$"`.
   - [ ] `description`: `type: string`, single-line.
   - [ ] `activation_mode`: `type: enum`, `values: ["insert-or-skip"]` (closed in v1).
   - [ ] `nesting`: `type: enum`, `values: ["forbidden"]` (closed in v1).
   - [ ] `phases`: `type: array`, `item_fields:` = the 11 blueprint phase fields (`name`, `skill`, `checkpoint`, `actor`, `scope`, `parallelizable`, `parallel-with`, `inputs`, `subroutines`, `browser_packs`, `invokes_blueprint`) copied shape-faithfully - preserve each field's `type`, `required`, enum `values` (for `actor`), and nested `items:` pattern blocks for `subroutines` (`^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$`) and `browser_packs` (`^[a-z][a-z0-9-]*$`) (`.claude/schemas/blueprint.schema.yaml`).
   - [ ] Neutralize the `browser_packs` and `inputs` descriptions so neither asserts blueprint-mode runtime.
   - [ ] `contributions`: `type: array`, `item_fields:` = `target_phase` (`type: string`, a composed phase `name`), optional `subroutines` (`type: array`, `items:` with the same `<partition>/<name>` pattern, so the centralized subroutine reader can consume it, `.claude/workflow/orchestrator/handoff-schema.md`), optional `inputs` (`type: object`). No wildcard/conditional/loop/retry/template keys.
   - Note: the structural depth needed (object-array `item_fields` whose member is itself a scalar array with `items:`) already exists in `blueprint.schema.yaml`'s `phases.subroutines`, so no validator change is required.

3. **`.claude/extensions/README.md` (registry home).** Copy the shape of `.claude/browser-packs/README.md`.
   - [ ] `## Layout` block: `<extension-id>/` containing `extension.yaml` + `extension.md`.
   - [ ] Id-equality rule: folder name = manifest `id` = blueprint-referenced id; pattern `^[a-z][a-z0-9-]*$`.
   - [ ] `## Contracts` block pointing at the schema and `.claude/docs/extensions.md`.
   - [ ] No authoring rules and no merge contract here (those live in the doc) - keep the three-layer split DRY.

4. **`.claude/docs/extensions.md` (authoring doc + inline example).** The only place the conceptual contract lives in prose.
   - [ ] Authoring shape: `extension.yaml` (raw YAML manifest) + `extension.md` (per-definition rationale).
   - [ ] Phases reuse the ordinary blueprint phase entry.
   - [ ] Contribution merge contract: subroutines append-only *after* the target phase's own and across `contributions[]` in array order; inputs merge with reject-on-collision (a key collision is a composition error, never a silent override, because inputs feed verified handoff inputs - `.claude/workflow/orchestrator/handoff-schema.md`).
   - [ ] Both seams named *as seams*: future `activation_mode` divergent-branch value; future `nesting` value (a one-value enum is not self-evidently a seam without the prose).
   - [ ] One-line workspace-incubation non-goal citing the `.spec/`-tier recipe precedent (`.claude/docs/browser-packs.md`).
   - [ ] Boundary statements: placement -> 02p; enforcement -> 06s; fixture -> 07s; **the schema is documentary until 06s wires it into `framework:verify`**.
   - [ ] One small inline illustrative example definition, hand-built against the Step-2 schema, labeled illustrative-only - not a fourth doc, not a real `.claude/extensions/<id>/` folder. This is the exact artifact the Step-6 synthetic check validates, so the proven and documented artifacts are one.

5. **`.claude/docs/reference-index.md` (catalog maintenance).**
   - [ ] `## Schemas` row for `extension.schema.yaml`.
   - [ ] Registry-folder row for `.claude/extensions/` (mirror the `.claude/browser-packs/` row).
   - [ ] Docs row for `.claude/docs/extensions.md`.

6. **Verification.**
   - [ ] Throwaway synthetic check: parse `extension.schema.yaml` with `js-yaml`; validate the exact inline example from `extensions.md` against required fields, id/version patterns, enum values, phase-field presence, and contribution shapes. The script is uncommitted and removed after use (see Rollout Notes).
   - [ ] Shape-diff the copied `phases.item_fields` against `blueprint.schema.yaml` phase `item_fields`; fail on any missing or extra field (inventory + shape, not prose).
   - [ ] Grep all new surfaces for "plugin" (must be absent); confirm "extension" is used exclusively.
   - [ ] Confirm no contract sentence is duplicated across README / doc / example.
   - [ ] `bun run framework:verify` passes unchanged with the new inert schema, new folder, and new docs present.
   - [ ] `git --no-pager diff -- .claude/schemas/extension.schema.yaml .claude/extensions/ .claude/docs/extensions.md .claude/docs/reference-index.md` shows only the four intended deliverables - no scope creep.

## Review Addendum

None yet.

## Regression Checklist

- [ ] No change to `blueprint.schema.yaml` or any existing schema.
- [ ] No change to `framework:verify`, any hook, any skill, or the orchestrator.
- [ ] `bun run framework:verify` result is identical before and after (new surfaces are inert).
- [ ] The frontmatter validator's behavior is unchanged - it neither selects nor rejects anything under `.claude/extensions/` (`.claude/hooks/validation/validate-yaml-frontmatter.ts`).
- [ ] "Plugin" vocabulary appears in no new surface; the reserved CSS/JS plugin-class contract is untouched.
- [ ] No registry-resident production extension exists; `.claude/extensions/` contains only `README.md`.

## Rollout Notes

- The schema ships **documentary and inert**. It enforces nothing until `06s-verify-gates` wires `extension.yaml` validation into `framework:verify`; `extensions.md` must state this so 06s is not read as optional.
- The Step-6 synthetic validation is a one-off throwaway, not the frontmatter validator (which is `.md`-only, closed-map, and non-recursive on nested arrays) and not a committed framework test (committed validation is 06s). Per the global cleanup rule, remove the script after it proves the example conforms; it leaves no residue.
- The empty `.claude/extensions/` registry folder is intentional and inert; the first real definition lands in `07s-fixture-extension`.

## Cross-Leaf Handoff (record, do not implement)

- **To 06s-verify-gates:** validate every `extension.yaml` against the schema; compare extension phase `item_fields` against the full blueprint inventory **by inventory and shape, not prose** (because two descriptions are intentionally neutralized); resolve blueprint extension references against `.claude/extensions/<id>/extension.yaml` and reject unmatched folder/manifest/referenced id; verify contribution subroutine append-order; reject contribution `inputs` key collisions.
- **To 05p-walk-composition:** implement the declarative merge contract (append-only subroutines in `contributions[]` order; reject-on-collision inputs) this leaf documents.
- **To 02p-blueprint-attach-fields:** the extension id format and id-match rule blueprint attach declarations reference.
- **To 07s / 08s:** the format the fixture is hand-authored in and the authoring skill scaffolds.

## Done Means

Four declarative surfaces exist - `.claude/schemas/extension.schema.yaml` in house style, `.claude/extensions/README.md` as the indexed registry home, `.claude/docs/extensions.md` with the merge contract, both seam declarations, the documentary-until-06s statement and one inline illustrative example, and three reference-index rows - with "plugin" reserved, no runtime/hook/skill/schema behavior change, `framework:verify` unchanged, and every downstream leaf (02p, 05p, 06s, 07s, 08s) able to bind to a stable shape.

## Grounding Anchors

- `.claude/schemas/browser-pack.schema.yaml`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/browser-packs/README.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/reference-index.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/hooks/validation/validate-yaml-frontmatter.ts`
- `issues/config.yaml`

## Doc/Code Tensions

- Blueprint phase `browser_packs` and `inputs` descriptions assert blueprint-mode runtime (pack-registry resolution; "generated blueprint-mode handoffs") that an extension manifest does not have (`.claude/schemas/blueprint.schema.yaml`): resolved by copying field *shape* verbatim and neutralizing the two runtime-specific descriptions, with the 06s drift-check defined over inventory + shape rather than prose.
- A new schema file is not auto-discovered or enforced: `framework:verify` is hand-wired to `pack.yaml`, and the frontmatter validator is `.md`-only through a closed `SCHEMA_MAP` with no `.claude/extensions/` selection and no nested-array recursion (`.claude/docs/browser-packs.md`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`): resolved by stating the schema is documentary until 06s and proving the example only via an uncommitted synthetic check.
- No `$ref`/schema-composition primitive in the house format (`.claude/schemas/blueprint.schema.yaml`; `.claude/schemas/browser-pack.schema.yaml`): confirmed - phase reuse is a shape-faithful `item_fields` copy plus a TypeScript drift-check in 06s, not a normative schema reference.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Implementation synthesis written from the approved `planning/plan.md` decision and both implementation consultant positions plus rebuttal addendums. Both consultants converged on the contract-only core; the synthesis folds in the reference-index rows as a fourth deliverable (Codex conceded in rebuttal), qualifies the phase-field copy to shape-not-prose (Codex conceded), adopts Codex's synthetic-manifest validation as an uncommitted one-off pointed at the inline doc example (Claude conceded), and keeps the inline illustrative example as a deliverable so the proven and documented artifacts are one. No operator decision fork; phase awaits approval to execute (`I-synth` -> `I-ready`).
