# Position

Codex's implementation position is: execute this leaf as a narrow schema-and-template contract update, but do not treat the current `implementation/plan.md` scaffold as execution-ready until implementation synthesis rewrites it from the approved planning decision. The planning brief is now specific enough to inherit: add optional top-level `extension_points:` to blueprint frontmatter, document its authoring shape, and leave verifier/runtime behavior to later leaves.

The eventual code patch should touch only `.claude/schemas/blueprint.schema.yaml` and `.claude/workspaces/global/blueprints/_template.md`. The schema already centralizes blueprint frontmatter fields under the top-level `fields:` map and keeps phase-only fields under `phases.item_fields`, so `extension_points` should be a top-level sibling of `phases`, not another phase item field (`.claude/schemas/blueprint.schema.yaml`). The template already keeps richer examples in fenced YAML blocks rather than live frontmatter, so the attach-point example should be fenced guidance, not a real field in the template frontmatter (`.claude/workspaces/global/blueprints/_template.md`).

Do not change validator, phase parser, or verifier code in this leaf. The frontmatter validator checks required `item_fields` and primitive item-field types, but it does not validate array-typed item fields or nested `items`, and its only cross-item phase reference check is hardcoded to `parallel-with`; that makes deep `extension_ids` correctness a verifier responsibility, not a schema-validator fix here (`.claude/hooks/validation/validate-yaml-frontmatter.ts`). `parseBlueprintPhases()` reads only `frontmatter.phases` and selected phase item fields, so top-level `extension_points` must be consumed later by runtime leaves through full frontmatter reads rather than forced into this per-phase parser (`.claude/hooks/infrastructure/phase-actor.ts`). Existing `browser_packs` pack-reference tests show the repo already accepts verifier-side nested id resolution when the frontmatter validator cannot recurse into nested `items` (`.claude/hooks/tests/test-blueprint-pack-refs.ts`).

# Recommended Direction

Rewrite the implementation plan first, then implement the small patch it should describe:

1. In `.claude/schemas/blueprint.schema.yaml`, add `extension_points` under top-level `fields:` as an optional array. Its `item_fields` should require `after_phase` as a string and `extension_ids` as an array declaration with string `items.pattern: "^[a-z][a-z0-9-]*$"` for the stored extension id shape (`.claude/schemas/blueprint.schema.yaml`).
2. Write the `extension_points` description to state that id resolution, `after_phase` existence, duplicate `after_phase`, and empty `extension_ids` rejection are enforced by `bun run framework:verify`, matching the existing `browser_packs` delegation style and the validator's nested-item limitation (`.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`).
3. In `.claude/workspaces/global/blueprints/_template.md`, add one fenced `yaml` example and short authoring notes for source of extension ids, `extension_ids` declaration order, after-last append permission, and no before-first attach point (`.claude/workspaces/global/blueprints/_template.md`).
4. Leave every production blueprint untouched. The schema is optional and additive, and the current repo has no existing `extension_points`, `after_phase`, or `extension_ids` declarations under `.claude/workspaces` or `.claude/schemas`, so this patch should not create migration churn.
5. Verify with targeted schema/frontmatter checks plus the repo's existing verification lane names from `package.json`: at minimum prove the schema parses, existing blueprints remain valid, a synthetic blueprint with `extension_points` passes presence validation, and `bun run framework:verify` remains the canonical full gate (`package.json`).

# Risks

- The largest implementation risk is accidentally over-scoping into verifier behavior. The planning decision explicitly delegates deep checks to `06s-verify-gates`, and current `framework:verify` phase-name logic is focused on Phase Contracts and `parallel-with`, not this new field (`.claude/workflow/scripts/contracts-verify.ts`).
- A schema-only declaration of `extension_ids.items.pattern` can look stronger than it is. The current validator will require the `extension_ids` field but will not enforce nested array item pattern from `item_fields`; the description and later verifier tests must carry that truth honestly (`.claude/hooks/validation/validate-yaml-frontmatter.ts`).
- Adding the example to live template frontmatter would make fake ids look production-owned. Keep the example fenced in the body, where the existing template already places structural examples (`.claude/workspaces/global/blueprints/_template.md`).
- Changing `parseBlueprintPhases()` now would create a mixed responsibility surface and invite downstream leaves to rely on a per-phase view for top-level allowlist data. That would conflict with the planning decision that runtime leaves must read full blueprint frontmatter (`.claude/hooks/infrastructure/phase-actor.ts`).

# Simpler Alternative

If implementation synthesis wants the absolute smallest viable patch, add only the schema field and a minimal fenced example in `_template.md`, with no synthetic test fixture in this leaf. I do not recommend going smaller than that, because the template note is what prevents authors from misreading the stored field as runtime composition behavior rather than an allowlist declaration.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning decision before execution; the current implementation brief is still the scaffold.
- [ ] Add optional top-level `fields.extension_points` to `.claude/schemas/blueprint.schema.yaml`.
- [ ] Add required `item_fields.after_phase` as a string.
- [ ] Add required `item_fields.extension_ids` as an array declaration with string item pattern `^[a-z][a-z0-9-]*$`.
- [ ] Include a description that delegates id resolution, phase-name existence, duplicate boundary, and empty list checks to `bun run framework:verify`.
- [ ] Add a fenced YAML example to `.claude/workspaces/global/blueprints/_template.md`.
- [ ] Document declaration-order insertion, after-last append allowance, no before-first boundary, and extension id source.
- [ ] Confirm no production blueprint file is edited.
- [ ] Confirm no validator, phase parser, or verifier code is changed in this leaf.
- [ ] Verify existing blueprints still validate unchanged.
- [ ] Verify a synthetic `extension_points` example passes the current presence-level schema validation.
- [ ] Run the appropriate repo verification commands recorded in the synthesized implementation plan.

## Rebuttal Addendum

Claude's implementation position is strongest where it turns the abstract "schema plus template" patch into a concrete failure mode: an indentation slip under `phases.item_fields` would silently create a phase-item field, and a `browser_packs`-style parser test would test the wrong surface because `parseBlueprintPhases()` returns phase items rather than top-level blueprint frontmatter (`.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/infrastructure/phase-actor.ts`). I agree those two points should be carried into implementation synthesis.

I also accept adding one validator-targeted regression test if the plan keeps it as proof of the declared boundary, not as new enforcement. The planning decision already requires proving that existing blueprints without the field remain valid, a well-formed `extension_points` block validates, required `after_phase` and `extension_ids` presence is enforced, and deeper correctness belongs to `framework:verify`; encoding that in a small `validateYamlFrontmatter()` test is a durable version of the same proof (`.claude/hooks/validation/validate-yaml-frontmatter.ts`; `package.json`). This is the one place I would revise my narrower schema-and-template-only posture.

The test should be smaller than Claude's full belt-and-suspenders version. It should use inline blueprint strings passed to `validateYamlFrontmatter()` with a blueprint-shaped file path, and it should not create a synthetic workspace or call `parseBlueprintPhases()`; parser invisibility is already a direct consequence of the parser reading only `frontmatter.phases`, and testing that absence would add fixture machinery around a surface this leaf should not change (`.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/tests/test-browser-packs-phase-field.ts`). If a test exists, it should document the current validator ceiling honestly: missing `after_phase` or `extension_ids` rejects, while bad id format, unknown `after_phase`, duplicate `after_phase`, empty `extension_ids`, and nested item-pattern violations stay outside the validator and belong to the later verifier leaf (`.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`).

So my rebuttal is not "no test"; it is "yes to Claude's validator proof, no to parser-surface testing, and no to letting the test redefine the leaf's scope." The synthesized implementation plan should make the target surfaces explicit as schema, template, one small validation-boundary test, and `package.json` wiring only if that test is added. It should still exclude production blueprint edits, validator/parser/verifier code changes, and any attempt to implement the 06s deep checks early.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Codex independent implementation position written from the synthesized planning decision and live schema/template/validator/verifier surfaces.
- 2026-06-13: Codex implementation rebuttal added; accepted Claude's validator-proof point while narrowing parser-test and scope expansion.
