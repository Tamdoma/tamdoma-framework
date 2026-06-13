# Implementation Brief

Status: Implemented and verified; advanced to `C-ready` for independent review.

## Inherited Intent Snapshot

- **Requested change:** Add one additive optional **top-level** `extension_points:` array to the blueprint frontmatter schema (`.claude/schemas/blueprint.schema.yaml`), plus authoring guidance in `.claude/workspaces/global/blueprints/_template.md`. Each item carries a required `after_phase` (string) boundary and a required `extension_ids` (array of kebab-case ids) allowlist.
- **Execution outcome sought:** A blueprint can declare, in its own frontmatter, which extension ids may attach after a named phase, as an auditable allowlist that mirrors the `browser_packs:` posture; every existing blueprint validates completely unchanged; deep correctness is delegated to `bun run framework:verify`.
- **Why this implementation matters now:** This is the blueprint half of the contracts wave. `04p-selection-flow` reads these fields to know what to offer the operator and `05p-walk-composition` reads them to know where selected extension phases splice in; both runtime leaves are barrier-blocked on this contract existing.
- **Constraints and exclusions:** No edits to any existing blueprint; no id-resolution/existence enforcement here (the verify leaf `06s` owns it); no validator, phase-parser, or verifier code changes; no orchestrator composition behavior; no self-injection (an extension id absent from a blueprint's `extension_ids` can never attach there — operator-locked decision 2); the word "plugin" appears nowhere.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The schema's existing top-level-array mechanism already covers the need; this leaf adds no new abstraction.
- **Execution trigger:** Operator approval of this implementation synthesis (`I-ready`).

## Implementation Scope

A schema-and-template contract update plus one small validator-targeted regression test, and nothing more:

1. `.claude/schemas/blueprint.schema.yaml` — add the optional top-level `extension_points:` array under the `fields:` map.
2. `.claude/workspaces/global/blueprints/_template.md` — add one fenced worked example and authoring notes in the body.
3. `.claude/hooks/tests/test-blueprint-extension-points.ts` — one new validator-targeted regression test exercising `validateYamlFrontmatter` over in-memory frontmatter strings.
4. `package.json` — wire the new test into the `hooks:selftest` chain next to `test-browser-packs-phase-field.ts`.

The patch is additive: the schema field is optional and absent from `required_fields`, the template change is body guidance not live frontmatter, and the repo currently has no `extension_points`/`after_phase`/`extension_ids` declarations anywhere under `.claude/workspaces` or `.claude/schemas`, so there is no migration churn.

## Non-Goals

- No edit to any existing blueprint file (`.claude/workspaces/**/blueprints/*.md`). The fixture blueprint that actually uses the field belongs to `07s-fixture-extension`.
- No change to `phases:`, `browser_packs:`, `subroutines:`, `parallel-with`, or any other existing schema field.
- No change to validator code (`validate-yaml-frontmatter.ts`), the phase parser (`phase-actor.ts`), or the contracts verifier (`contracts-verify.ts`). The top-level-array mechanism already exists; this leaf does not add an array case to the item-field type switch.
- No deep `06s` checks implemented early: id-pattern/registry resolution, `after_phase` existence, duplicate-boundary rejection, and empty-`extension_ids` rejection stay with `framework:verify` in `06s-verify-gates`.
- **No parser-surface test and no synthetic-workspace fixture in this leaf.** `parseBlueprintPhases(blueprintName)` reads from disk by blueprint name (`.claude/hooks/infrastructure/phase-actor.ts:106-107`) and reads only `frontmatter.phases` (`phase-actor.ts:112`), so asserting it does not surface a top-level field would require the full backup/manifest/blueprint/cache-reset/teardown machinery the browser-packs test uses (`.claude/hooks/tests/test-browser-packs-phase-field.ts:42-109`) wrapped around a surface this leaf does not change — to prove an absence the parser's own code already guarantees. The parser-invisibility contract is carried as an inherited cross-leaf dependency for `04p`/`05p` (planning brief `## Cross-Leaf Dependencies`), not tested here.

## Deliverables

- **D1 — Schema field.** `extension_points:` added to `.claude/schemas/blueprint.schema.yaml` as a top-level key under `fields:` (two-space indent, sibling of `phases:`), placed after the `phases:` block closes (after line 86), `type: array`, omitted from `required_fields`. Item fields: `after_phase` (`type: string`, required), `extension_ids` (`type: array`, required, with `items.type: string` and `items.pattern: "^[a-z][a-z0-9-]*$"`). Description mirrors the `browser_packs:` delegation wording (`blueprint.schema.yaml:69-78`): optional; ids resolve against the extension registry; `bun run framework:verify` owns id-pattern/registry resolution, `after_phase` existence, duplicate-`after_phase` rejection, and empty-`extension_ids` rejection; the validator does not recurse into nested `items:`.
- **D2 — Template guidance.** A `## Extension Points` section in `_template.md`, in the authoring-guidance cluster (after `## Verification Phases`, before `## Phases`), with one fenced ` ```yaml ` worked example (not in the live frontmatter, so fake ids never read as production-owned — the convention Sub-Phase Conventions already follows). Documents: where ids come from (the `01p-extension-schema` id format / registry), the `extension_ids` declaration-order insertion rule, and that `after_phase` may name the final phase (append) while before-first attachment is out of scope for this wave.
- **D3 — Regression test.** `.claude/hooks/tests/test-blueprint-extension-points.ts` importing `validateYamlFrontmatter` from `.claude/hooks/validation/validate-yaml-frontmatter.ts`, reusing the inline-frontmatter-string + pass/fail-counter machinery from `test-browser-packs-phase-field.ts:15-40` (counters and `test()` helper, **not** the synthetic-workspace block).
- **D4 — Test wiring.** The new test appended to the `hooks:selftest` chain in `package.json` (line 8), next to `test-browser-packs-phase-field.ts`.

## Risks

- **Indentation slip turns a top-level field into a phase-item field.** Adding `extension_points:` under `phases.item_fields` instead of under `fields:` would still validate but silently invert the planning decision (the field would flow through `parseBlueprintPhases`, breaking the `04p`/`05p` cross-leaf contract). Mitigation: the schema diff is reviewed against `blueprint.schema.yaml:11-86`, where `phases:` sits at the `fields:` top level and `browser_packs`/`subroutines`/`parallel-with` sit one level deeper under `phases.item_fields`; the well-formed-validates and presence-rejection test cases lock the field's item shape at the validator layer.
- **`items.pattern` reads as enforced but is not.** The validator's item-field type switch covers enum/string/boolean/object/datetime only — there is no array case — and it never recurses into a nested `items:` block (`validate-yaml-frontmatter.ts:283-339`). So `extension_ids` gets presence-only validation and the kebab pattern on its items is documentation-grade until `framework:verify` enforces it. The field description must keep the delegation explicit so authors do not assume the schema catches bad ids. This is the same fidelity ceiling `browser_packs` already accepts.
- **`after_phase` gets no existence or duplicate check from the validator.** The only cross-item integrity pass is hard-gated on `parallel-with` (`validate-yaml-frontmatter.ts:341-352`). A dangling or duplicated `after_phase` is silently accepted by the schema validator and caught only by `06s`. The description and template note must say so.
- **`framework:verify` is a long gate.** It chains the entire hook, contracts, docs, skills, and validator suite (`package.json:45`). Running it on every iteration wastes time; scope iteration to `hooks:verify` + `contracts:verify` and reserve the full gate for the pre-`I-ready` proof.

## Ordered Execution Structure

1. **Schema (`.claude/schemas/blueprint.schema.yaml`).** Add `extension_points:` as a new top-level key under `fields:`, two-space indent, after the `phases:` block ends (after line 86). Shape: `type: array`; do **not** add it to `required_fields` (lines 5-9 untouched). Give it `item_fields`:
   - `after_phase`: `type: string` (required — do not set `required: false`), description naming it as a reference to an existing phase in the same blueprint.
   - `extension_ids`: `type: array` (required), with `items.type: string` and `items.pattern: "^[a-z][a-z0-9-]*$"`, mirroring the `browser_packs` items pattern (`blueprint.schema.yaml:79-81`).
   - Description mirrors the `browser_packs` delegation wording (`blueprint.schema.yaml:72-78`): optional; ids resolve against the extension registry; `bun run framework:verify` owns id-pattern/registry resolution, `after_phase` existence, duplicate-`after_phase`, and empty-`extension_ids` rejection; the validator does not recurse into nested `items:`.
2. **Template (`.claude/workspaces/global/blueprints/_template.md`).** Add one `## Extension Points` section in the body after `## Verification Phases` and before `## Phases`, with a fenced ` ```yaml ` worked example (not live frontmatter). Document the id source (`01p` registry id format), the `extension_ids` declaration-order insertion rule, and the after-last-allowed / no-before-first boundary rule.
3. **Regression test (`.claude/hooks/tests/test-blueprint-extension-points.ts`).** Import `validateYamlFrontmatter`; reuse the counter + `test()` helper from `test-browser-packs-phase-field.ts:15-40`; pass inline frontmatter strings with a blueprint-shaped file path. Assert exactly the contract this leaf owns:
   - a blueprint with **no** `extension_points:` validates (additive proof);
   - a blueprint with a well-formed `extension_points:` (one item with `after_phase` + non-empty `extension_ids`) validates;
   - a blueprint whose item omits `after_phase` is rejected, and one whose item omits `extension_ids` is rejected (presence enforcement, mirroring `validate-yaml-frontmatter.ts:298-302`).
   - Add one-line comments documenting — not asserting — that bad id format, unknown `after_phase`, duplicate `after_phase`, and empty `extension_ids` are accepted by the validator and belong to `06s`. Do **not** create a synthetic workspace and do **not** call `parseBlueprintPhases`.
4. **Wiring (`package.json`).** Append `bun .claude/hooks/tests/test-blueprint-extension-points.ts` to the `hooks:selftest` chain (line 8), adjacent to `test-browser-packs-phase-field.ts`.
5. **Verification.** Iterate with `bun run hooks:verify` (typecheck + selftest incl. the new test and the existing blueprint tests) and `bun run contracts:verify` (`package.json:11,63`). Run the full `bun run framework:verify` (`package.json:45`) once before declaring `I-ready`.

## Review Addendum

### QA Reviewer Pass - 2026-06-13

Findings:
- No blocking contract findings in the implementation diff. `extension_points:` is optional and top-level under `fields:`, the template guidance is fenced body prose only, and the validator-targeted test is wired next to the browser-packs phase-field test.
- Scope matches the plan: production blueprint files are untouched, validator/parser/verifier code is untouched, and the word `plugin` does not appear in the new schema, template, or test surfaces.
- The operator-requested baseline browser-pack test failure is fixed: the canonical op allowlist, browser-pack schema enum, connector docs, and browser docs now agree on the documented operation surface, and the stale future-op negative fixture now uses an actually unknown op.
- The worktree-only parity crash is fixed by tightening `activeWorkspace()` frontmatter parsing so a blank `workspace:` value cannot capture the next key.
- Verification is green: `bun run contracts:verify`, `bun run hooks:verify`, and full `bun run framework:verify` pass with existing contract warnings only.

## Regression Checklist

- [x] Every existing production blueprint validates unchanged; the explicit blueprint validation sweep checked 10 production blueprint files with zero failures, and the blueprint pack/call reference suites passed.
- [x] Issue-owned changes are limited to `.claude/docs/reference-index.md`, `.claude/schemas/blueprint.schema.yaml`, `.claude/workspaces/global/blueprints/_template.md`, `.claude/hooks/tests/test-blueprint-extension-points.ts`, and `package.json`. Additional browser-pack and workspace-path fixes are present because the operator requested the unrelated baseline test failure be fixed first.
- [x] No production blueprint file is edited; only `.claude/workspaces/global/blueprints/_template.md` changed under `.claude/workspaces`.
- [x] No change to `phases:`, `browser_packs:`, `subroutines:`, `parallel-with`, or any other existing blueprint schema field.
- [x] No change to `validate-yaml-frontmatter.ts`, `phase-actor.ts`, or `contracts-verify.ts`.
- [x] `extension_points` is under `fields:` (top level), **not** under `phases.item_fields`.
- [x] `extension_points` is absent from `required_fields` (a blueprint without it still validates).
- [x] The word "plugin" appears nowhere in the new field, its description, or the template guidance.
- [x] `bun run hooks:verify`, `bun run contracts:verify`, and full `bun run framework:verify` are green with existing contract warnings only.

## Rollout Notes

Additive and optional, so there is no migration step and no rollback risk to existing blueprints. The field is inert until `04p`/`05p` consume it and `06s` enforces it. The only ordering dependency is the contracts-wave barrier: the `extension_ids` kebab pattern must match the extension id format defined by `01p-extension-schema`; if the two leaves land in either order the pattern is reconciled at the barrier.

## Done Means

`blueprint.schema.yaml` carries an optional top-level `extension_points:` array with required `after_phase` (string) + `extension_ids` (array, kebab item pattern) and a `framework:verify` delegation description; `_template.md` documents the authoring shape with one fenced example plus the ordering and boundary rules; a committed validator-targeted test proves additive validity, well-formed validity, and presence enforcement, and documents the delegation boundary; the test is wired into `hooks:selftest`; every existing blueprint still validates unchanged; and `04p`/`05p`/`06s` have an unambiguous, named contract to consume.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/hooks/validation/validate-yaml-frontmatter.ts`
- `.claude/hooks/infrastructure/phase-actor.ts`
- `.claude/hooks/tests/test-browser-packs-phase-field.ts`
- `.claude/hooks/tests/test-blueprint-pack-refs.ts`
- `.claude/workspaces/global/blueprints/_template.md`
- `package.json`

## Doc/Code Tensions

None observed during the implementation grounding pass. Every contract the consultant files cited resolved against its live surface: the schema's top-level `fields:` map vs `phases.item_fields` nesting (`blueprint.schema.yaml:11-86`), the validator's no-array-case item-field switch and `:298-302` presence enforcement, the `parallel-with`-only cross-item pass (`:341-352`), the parser's name-based disk read and `frontmatter.phases`-only view (`phase-actor.ts:106-112`), and the `hooks:selftest`/`hooks:verify`/`contracts:verify`/`framework:verify` script names (`package.json:8,11,45,63`). The validator's presence-only fidelity for array item fields is a documented limitation already accepted by `browser_packs`, not a doc-versus-code mismatch.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Implementation synthesis written from the approved `planning/plan.md` `## Decision`, both implementation consultant positions, and both implementation rebuttal addendums. Converged shape adopted: schema + template patch, top-level `extension_points` (sibling of `phases`), required `after_phase` string + `extension_ids` array with kebab pattern, `framework:verify` delegation, no validator/parser/verifier code change, fenced template example, no production blueprint edits. Adopted Codex's "rewrite the scaffold before execution" precondition (this rewrite). Resolved the one residual fork — the committed test's shape — in Codex's favor on host evidence: the test targets `validateYamlFrontmatter` with inline strings only (additive validity, well-formed validity, presence enforcement); the `parseBlueprintPhases` parser-invisibility assertion is dropped because it would require the synthetic-workspace fixture machinery (`test-browser-packs-phase-field.ts:42-109`) around an unchanged surface to prove an absence the parser code already guarantees (`phase-actor.ts:112`). Deep id-resolution/existence/duplicate/empty-list cases pushed to `06s`. Confirmed all cited contracts against live surfaces; no divergence.
- 2026-06-13: Implementation completed in the `blueprint-attach-fields` worktree and QA-reviewed. The operator requested the unrelated baseline `test-browser-pack-schema.ts` failure be fixed first; the fix reconciled documented browser-core operations with the runtime allowlist/schema/docs, corrected the stale future-op negative fixture, accepted the regenerated context-loading coverage row, and tightened blank-workspace parsing in `activeWorkspace()` for worktree parity. Auto-commit created implementation commit `8219a3ed` with 13 files and intentionally skipped this issue-folder plan path. The series leaf was advanced to `C-ready`.
