# Position

The planning decision is fully locked, so this is pure authoring of declarative artifacts with **zero runtime surface**. My position: this leaf ships exactly four things plus one illustrative example, and the discipline of the leaf is mostly about what it must *refuse* to build.

Ship:

1. `.claude/schemas/extension.schema.yaml` - the manifest schema in house style.
2. `.claude/extensions/README.md` - the top-level registry home (layout + id-equality only).
3. `.claude/docs/extensions.md` - the operator doc (authoring rules, non-goals, v1 limits, merge contract, the two seam declarations, incubation non-goal).
4. Reference-index rows wiring all three into `.claude/docs/reference-index.md` so `grounding.index` can find them.

Plus one illustrative, **non-registry-resident** example, proven by manual schema conformance.

Two execution facts shape the whole leaf, and both come from the live registry it mirrors:

- **A new schema file is inert until 06s wires it.** The house has no schema auto-discovery; `framework:verify` validates `pack.yaml` only because that check is hand-wired (`.claude/docs/browser-packs.md`). So the planning acceptance line "validates a fixture-shaped example definition" can only be met *by inspection* in this leaf - the automated gate is `06s-verify-gates`. The docs must say so, or a later reader will assume the schema is live and skip the verifier work.
- **"Verbatim copy of the 11 blueprint phase item_fields" is a structural-shape copy, not a prose copy.** Two of those fields carry blueprint-runtime-specific descriptions - `browser_packs` says ids "must resolve against the pack registry at .claude/browser-packs/ ... delivered by `bun run framework:verify`", and `inputs` says it is "Copied into generated blueprint-mode handoffs" (`.claude/schemas/blueprint.schema.yaml`). Copying those descriptions verbatim into an extension schema imports false claims, because an extension is not a blueprint-mode handoff. The copy must be field-shape-faithful (names, `type`, `pattern`, `required`, enum `values`, nested `items:`); descriptions that name blueprint-only runtime get neutralized to the field's structural meaning. This directly constrains how 06s writes its drift-check - it must compare the field inventory and shapes, not the prose - so it is a cross-leaf handoff to record, not a silent authoring choice.

Everything else in the series stays out and must be actively resisted as scope creep: no `framework:verify` wiring (06s), no composition walk (05p), no blueprint attach fields (02p), no registry-resident fixture (07s).

# Recommended Direction

Author in dependency order, because each artifact describes the one before it.

**Step 1 - `.claude/schemas/extension.schema.yaml` (house style).** Mirror `browser-pack.schema.yaml` exactly: top-level `name`/`version`/`description`, then `required_fields:`, then a `fields:` map (`.claude/schemas/browser-pack.schema.yaml`). Required fields: `id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, `contributions`.

- `id`: `type: string`, `pattern: "^[a-z][a-z0-9-]*$"` (same kebab pattern packs use, `.claude/schemas/browser-pack.schema.yaml`).
- `version`: `type: string`, `pattern: "^[0-9]+\\.[0-9]+\\.[0-9]+$"`.
- `description`: `type: string`, single-line.
- `activation_mode`: `type: enum`, `values: ["insert-or-skip"]` - closed at one value in v1.
- `nesting`: `type: enum`, `values: ["forbidden"]` - closed at one value in v1.
- `phases`: `type: array`, `item_fields:` = the 11 blueprint phase fields copied shape-faithfully (`name`, `skill`, `checkpoint`, `actor`, `scope`, `parallelizable`, `parallel-with`, `inputs`, `subroutines`, `browser_packs`, `invokes_blueprint`), preserving each field's `type`, `required`, enum `values` (for `actor`), and the nested `items:` pattern blocks for `subroutines` (`^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$`) and `browser_packs` (`^[a-z][a-z0-9-]*$`) (`.claude/schemas/blueprint.schema.yaml`). Neutralize the `browser_packs` and `inputs` descriptions so they do not assert blueprint-mode runtime.
- `contributions`: `type: array`, `item_fields:` = `target_phase` (`type: string`, a composed phase `name`), optional `subroutines` (`type: array`, `items:` with the same `<partition>/<name>` pattern as the blueprint phase field, so the canonical centralized subroutine reader can consume it, `.claude/workflow/orchestrator/handoff-schema.md`), optional `inputs` (`type: object`, mirroring the blueprint phase `inputs` object). No wildcard, conditional, loop, retry, or template keys - the same non-Turing-complete posture packs hold (`.claude/docs/browser-packs.md`).

The structural depth this needs (object-array `item_fields` whose member is itself a scalar array with `items:`) already exists in `blueprint.schema.yaml`'s `phases.subroutines`, so the house validator handles it - no validator change required.

**Step 2 - `.claude/extensions/README.md`.** Copy the shape of `.claude/browser-packs/README.md`: a `## Layout` block showing `<extension-id>/` containing `extension.yaml` + `extension.md`, the id-equality rule (folder name = manifest `id` = blueprint-referenced id, `^[a-z][a-z0-9-]*$`), and a `## Contracts` block pointing at the schema and the operator doc. Layout and id-equality only - no authoring rules, no merge contract (those live in the doc), to keep the three-layer split DRY.

**Step 3 - `.claude/docs/extensions.md`.** This is the authoring doc and the only place the conceptual contract lives in prose. It carries: the authoring shape (`extension.yaml` + `extension.md`), the v1 composition limits, the **contribution merge contract** (subroutines append-only after the phase's own and across `contributions[]` in array order; inputs merge with reject-on-collision, never silent override - because a composed phase carries exactly one ordered array and "non-empty means mandatory exact ordered execution", `.claude/workflow/orchestrator/handoff-schema.md`), the two **seam declarations** named *as seams* (future `activation_mode` divergent-branch value; future `nesting` value), the one-line workspace-incubation non-goal citing the `.spec/`-tier recipe precedent (`.claude/docs/browser-packs.md`), and the explicit boundary statements: placement belongs to 02p, enforcement belongs to 06s, the fixture belongs to 07s, and **the schema is documentary until 06s wires it into `framework:verify`**.

**Step 4 - illustrative example.** Embed one small example definition inline in `.claude/docs/extensions.md` (not a fourth doc, to honor the locked three-layer split; not a real `.claude/extensions/<id>/` folder, because registry-resident content is 07s). Hand-verify it conforms to the Step-1 schema field-by-field. State in the doc that it is illustrative only.

**Step 5 - reference-index rows.** The house indexes every schema, registry folder, and doc (`.claude/docs/reference-index.md`). Add: a `## Schemas` row for `extension.schema.yaml`; a registry-folder row for `.claude/extensions/` (mirroring the `.claude/browser-packs/` row); and a docs row for `.claude/docs/extensions.md`. Without this the new surfaces are unindexed and the grounding index cannot find them.

**Step 6 - verification (by inspection, this leaf's ceiling).** Parse the schema as YAML; confirm the example conforms; diff the copied phase fields against `blueprint.schema.yaml` to confirm shape-faithfulness; grep all new surfaces for "plugin" (must be absent); confirm no contract sentence is duplicated across README / doc / example; run `bun run framework:verify` to confirm the new inert schema, new folder, and new docs do not break existing checks.

# Risks

- **Prose-verbatim copy imports false claims (high).** Copying the `browser_packs`/`inputs` descriptions verbatim asserts blueprint-mode runtime an extension does not have, and pre-commits 06s to a prose-exact drift-check that would then fail on any honest neutralization. Mitigation: copy field *shape* verbatim, neutralize runtime-specific prose, and record the "drift-check compares inventory+shape, not prose" handoff in the brief for 06s.
- **Mistaking schema delivery for validation (high).** Because packs are validated by a hand-wired check, a reader may assume the new schema is enforced. If the leaf silently leaves that impression, 06s's work looks optional. Mitigation: the "documentary until 06s" sentence in `extensions.md` is a required deliverable, not a nicety.
- **Scope bleed into 06s/07s (medium).** "Validate a fixture-shaped example" tempts wiring a real validator or dropping a real `.claude/extensions/<id>/` definition. Both cross leaf boundaries. Mitigation: example stays inline-illustrative; verification stays by-inspection.
- **DRY duplication across three surfaces (medium).** The README, the doc, and the example can each restate id-equality or the merge contract. Mitigation: README owns layout+id-equality, doc owns authoring+merge+seams, example owns nothing normative; Step-6 duplicate-sentence check enforces it.
- **Empty registry folder (low).** `.claude/extensions/` ships with only `README.md` (no definition). Git tracks it because the README is non-empty, and no existing check references the folder, so it is inert - confirm via the `framework:verify` run rather than assuming.
- **Reference-index omission (low-but-easy-to-miss).** Forgetting Step 5 leaves the surfaces invisible to `grounding.index`; it is the step most likely to be dropped because the planning checklist did not enumerate it.

# Simpler Alternative

Drop Step 2 and the pre-created `.claude/extensions/` folder entirely: document the registry layout and id-equality inside `.claude/docs/extensions.md` and let `07s-fixture-extension` create both the folder and its `README.md` when the first real definition lands. This is genuinely less to author now (three artifacts instead of four) and avoids shipping an empty registry directory.

I recommend against it. The planning Decision locked the three-layer split with `README.md` as the indexed registry home (`issues/open/extension-system/01-contracts/01p-extension-schema/planning/plan.md`), and the browser-pack precedent ships a `README.md` even with content present (`.claude/browser-packs/README.md`). Deferring the README would also defer the registry-folder reference-index row, leaving 02p (which references extension ids) pointing at a home that is documented only inside a doc, not at the registry root. The net complexity saved is one short file; the contract clarity lost is the registry's own front door. Keep Step 2.

# Checklist

- Schema (`.claude/schemas/extension.schema.yaml`):
  - [ ] Top-level `name`/`version`/`description` + `required_fields:` + `fields:` in house style (`.claude/schemas/browser-pack.schema.yaml`).
  - [ ] `required_fields`: `id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, `contributions`.
  - [ ] `id` pattern `^[a-z][a-z0-9-]*$`; `version` semver pattern; `description` single-line.
  - [ ] `activation_mode` `type: enum`, `values: ["insert-or-skip"]`.
  - [ ] `nesting` `type: enum`, `values: ["forbidden"]`.
  - [ ] `phases.item_fields` = 11 blueprint fields copied shape-faithfully, incl. `actor` enum values and nested `items:` patterns for `subroutines` and `browser_packs`.
  - [ ] Neutralize `browser_packs`/`inputs` descriptions so no blueprint-mode-runtime claim is imported.
  - [ ] `contributions.item_fields` = `target_phase` (string) + optional `subroutines` (array, `<partition>/<name>` items) + optional `inputs` (object); no wildcard/conditional/loop/retry/template keys.
- Registry home (`.claude/extensions/README.md`):
  - [ ] `## Layout` shows `<extension-id>/` with `extension.yaml` + `extension.md`.
  - [ ] Id-equality rule (folder = manifest `id` = referenced id; `^[a-z][a-z0-9-]*$`).
  - [ ] `## Contracts` links the schema and `.claude/docs/extensions.md`; no authoring rules or merge contract here.
- Operator doc (`.claude/docs/extensions.md`):
  - [ ] Authoring shape (`extension.yaml` + `extension.md`) and v1 composition limits.
  - [ ] Contribution merge contract: subroutines append-only (after phase's own, then `contributions[]` order); inputs merge with reject-on-collision.
  - [ ] Both seams named *as seams*: future `activation_mode` divergent-branch value; future `nesting` value.
  - [ ] One-line workspace-incubation non-goal citing the `.spec/`-tier recipe precedent.
  - [ ] Boundary statements: placement -> 02p; enforcement -> 06s; fixture -> 07s; schema is documentary until 06s wires `framework:verify`.
  - [ ] Inline illustrative example, hand-verified against the schema, labeled illustrative-only.
- Reference index (`.claude/docs/reference-index.md`):
  - [ ] `## Schemas` row for `extension.schema.yaml`.
  - [ ] Registry-folder row for `.claude/extensions/` (mirror the `.claude/browser-packs/` row).
  - [ ] Docs row for `.claude/docs/extensions.md`.
- Cross-leaf handoff (record in brief, do not implement):
  - [ ] 06s drift-check compares the phase-field inventory and shapes, not prose.
  - [ ] 06s wires `extension.yaml` validation into `framework:verify`.
- Verification and preservation:
  - [ ] Schema parses as YAML; example conforms field-by-field.
  - [ ] "plugin" absent from all new surfaces; "extension" exclusive.
  - [ ] No contract sentence duplicated across README / doc / example.
  - [ ] No change to `blueprint.schema.yaml`, any existing schema, `framework:verify`, hooks, skills, or orchestrator.
  - [ ] `bun run framework:verify` passes unchanged with the new inert schema, folder, and docs present.

## Rebuttal Addendum

Measured against the same live surfaces, Codex's independent implementation position and mine converge on nearly the whole leaf: the same three durable surfaces (`extension.schema.yaml`, `.claude/extensions/README.md`, `.claude/docs/extensions.md`), the house schema style, the verbatim 11-field phase copy, the `target_phase` + optional `subroutines` + optional `inputs` contribution shape with the canonical `subroutines` name, the three-layer DRY doc split, the merge contract (subroutines append-only in `contributions[]` order, inputs reject-on-collision), and the same hard non-goals (no `pack-registry.ts` clone, no committed verify test, no walk, no fixture). Most importantly, Codex independently reached the leaf's lynchpin fact - the schema enforces nothing until it is wired - and grounded it in `.claude/hooks/validation/validate-yaml-frontmatter.ts`, where I grounded it in the hand-wired `framework:verify` (`.claude/docs/browser-packs.md`). I checked Codex's surface and confirm it, more strongly than Codex stated: that validator only inspects `.md` frontmatter through a closed `SCHEMA_MAP`, selects nothing under `.claude/extensions/`, and does not recurse into nested item-field arrays, so it cannot validate a raw `extension.yaml` at all (`.claude/hooks/validation/validate-yaml-frontmatter.ts`). Two independent groundings landing on the same conclusion is the strongest signal in this phase: the "documentary until 06s" sentence is mandatory.

Three places where I press, sharpen, or adopt:

1. **Codex's deliverable scope is missing the reference-index rows (press, highest severity).** Codex enumerates exactly three deliverables and a checklist that never touches `.claude/docs/reference-index.md`. But the house indexes every schema in the `## Schemas` table, every registry folder (the `.claude/browser-packs/` row), and every doc (`.claude/docs/reference-index.md`). Omitting the rows ships the extension trio as the only unindexed schema/registry/doc set - and decisively, the configured grounding index *is* `.claude/docs/reference-index.md` (`issues/config.yaml`), the first lookup surface every later leaf's grounding pass uses. An unindexed `extension.schema.yaml` is invisible to 02p, 05p, and 06s grounding. This is not scope creep into 06s; it is the same registration convention browser-packs already followed. The fix is small: add the schema row, the registry-folder row, and the doc row.

2. **Codex's "copy exactly / verbatim" must be qualified to shape-not-prose (sharpen, medium).** Codex's drift-check compares item-field *keys* (`fields.phases.item_fields` against blueprint phase keys), which is correct and agrees with my position. But Codex never flags that two of the eleven blueprint field descriptions assert blueprint-mode runtime - `inputs` "Copied into generated blueprint-mode handoffs" and `browser_packs` "must resolve against the pack registry ... delivered by `bun run framework:verify`" (`.claude/schemas/blueprint.schema.yaml`). A literal "copy verbatim" that includes descriptions imports false claims into the extension schema, because an extension is not a blueprint-mode handoff. Codex's key-only drift-check is compatible with neutralizing that prose, so this is a one-line qualification, not a conflict: copy field *shape* verbatim (names, `type`, `pattern`, `required`, enum `values`, nested `items:`), neutralize the two runtime-specific descriptions.

3. **Adopt Codex's synthetic-manifest validation over my by-inspection check, on a leash (concede, with guardrails).** Codex's js-yaml parse plus synthetic in-memory validation (required fields, id/version patterns, enum values, phase-field presence, contribution shapes) is a stronger proof than my hand-inspection that "the example conforms." I adopt it. Two guardrails, both grounded: (a) the existing frontmatter validator cannot be the vehicle - it is `.md`-only, closed-map, and non-recursive on nested arrays (`.claude/hooks/validation/validate-yaml-frontmatter.ts`), so the check is necessarily a throwaway script; (b) per the leaf's shared non-goal and the cleanup rule, that script stays uncommitted and must not harden into a committed framework test - the committed validation is 06s. Point the synthetic check at the exact illustrative example that ships in `.claude/docs/extensions.md`, so the proven artifact and the documented artifact are one.

No decision fork falls to the operator: the two implementation positions are one merge away from a single execution brief. Synthesis should fold in the reference-index rows as a fourth deliverable, qualify the verbatim copy to shape-not-prose, and record Codex's synthetic validation as an uncommitted one-off.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Independent Claude implementation position written from the approved `planning/plan.md` decision and live registry surfaces (`browser-pack.schema.yaml`, `blueprint.schema.yaml`, `.claude/browser-packs/README.md`, `.claude/docs/browser-packs.md`, `.claude/docs/reference-index.md`). State remains `I-draft` pending Codex's independent position and both rebuttals.
- 2026-06-13: Claude rebuttal addendum written against Codex's independent implementation position; verified Codex's `validate-yaml-frontmatter.ts` cite (confirmed - `.md`-only, closed `SCHEMA_MAP`, no `.claude/extensions/` selection). Positions converge; rebuttal presses the missing reference-index rows, qualifies the verbatim phase copy to shape-not-prose, and adopts Codex's synthetic validation as an uncommitted one-off. No operator decision fork. State remains `I-draft` pending Codex's rebuttal addendum.
