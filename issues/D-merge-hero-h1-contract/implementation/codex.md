# Position

Codex's implementation position is that the issue is ready for independent implementation planning, but the current `implementation/plan.md` is still a scaffold and must not be treated as execution authority yet. The inherited planning synthesis is specific enough to write an execution-grade implementation plan, but the first implementation-synthesis duty should be to promote that planning decision into `implementation/plan.md` with concrete file targets, fixture targets, verification commands, and reference-index maintenance.

The implementation should preserve the planning decision's single-contract shape: writer templates produce a real hero H1, composition declares the public `hero` role, extraction enforces role-owned required fields, and the dev-build gate catches built HTML regressions. This fits the framework's layered deterministic verification model rather than replacing one failed layer with another isolated check (`.claude/docs/validation.md`).

The core implementation risk is not conceptual disagreement; it is sequencing. If the schema expands before the scanner, if the composition retrofit lands after extraction enforcement, or if the shared meta extractor changes behavior while the new gate is added, `framework:verify` and downstream build gates can fail for avoidable reasons. The execution plan should therefore order changes around invariants and tests, not around the document order of the planning brief.

# Recommended Direction

Codex recommends a six-slice implementation plan.

1. First, migrate the scaffolded implementation brief from "pending planning synthesis" into a real execution contract. The implementation plan should inherit the planning synthesis, restate the non-goals, and list target files with exact acceptance and verification. This is necessary because `plan.md` is the canonical judge file for the phase under the consult workflow, and implementation execution should not run from a placeholder brief (`.claude/docs/framework-overview.md`).

2. Land the section-shape schema and scanner as one atomic slice. Add `required_fields` to every `SECTION_SHAPE_VOCABULARY` entry, default non-hero roles to `[]`, add `hero` with `required_fields: ['heading']`, and update both `.claude/hooks/scripts/scan-section-shape-alignment.ts` and `.claude/hooks/tests/test-scan-section-shape-alignment.ts` in the same edit. The scanner currently treats the 12-entry vocabulary as a contract, so the schema cannot safely move alone (`.claude/docs/validation.md`).

3. Update writer contracts and unit subroutines as the producer slice. Fix the Section Markers example to use `# [Page Title]`, add the canonical-source clause to the Render-Ready Field Contract, update the five page-kind units that already have `<!-- section: hero -->`, and update the three core units that currently have neither marker nor H1. Keep the per-unit wording thin and reference the central contract; do not duplicate the full source table into each unit.

4. Run the composition retrofit before extraction enforcement. The composition contract already says atom mode uses `content_atoms[].role` and legacy mode uses top-level `shape`; those public role tokens must resolve through the shared section-shape vocabulary. Hero consumers should therefore move through `role: 'hero'` or `shape: 'hero'`, not through a second marker bridge (`.claude/workflow/skill-shape-contract.md`). The retrofit should audit only framework-owned buckets: `design-create-compositions/kit/contracts.md`, composition fixtures under `design-create-compositions/`, and framework-owned dev/composition/shared fixtures or templates that already use `comp-hero-*` or `<!-- section: hero -->`.

5. Add extraction required-field enforcement after role declarations exist. The new `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` language belongs in Mode A immediately after shape matching and after composition overrides, before data output. Fire for non-conditional sections and present conditional sections; preserve INFO skip for absent conditional sections. This matches the framework's HALT-over-fallback posture for deterministic verification (`.claude/docs/validation.md`).

6. Add the built-HTML gate through a shared library, not through cross-skill script coupling. Extract the reusable DOM slice logic from `test-verify/scripts/extract-meta-slice.js` into `_shared/libraries/meta-slice/`, keep the existing `test-verify` script as a CLI wrapper, add local `dev-build-astro/scripts/verify-h1-meta-content.js`, and register it in `dev-build-astro/verification-gates.json`. A local gate script backed by a shared library matches the existing `markdown-leak-walker` pattern and keeps skill boundaries clean (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/validation.md`).

# Risks

1. The implementation brief is stale. If another agent executes directly from `implementation/plan.md` as currently written, it has no file-level contract, no checklist, and no verification plan.

2. The schema/scanner count is an immediate break point. The live scanner exits with an error unless `SECTION_SHAPE_VOCABULARY.length === 12`; adding `hero` without the scanner and test update will break `sections:scan`.

3. The retrofit audit is broader than it first looks. `comp-hero-*` appears in composition docs, dev-build contracts, and fixture data; the implementation plan should require an audit count and should separate content-shape fixtures from image-slot fixtures so image-only fixtures are not over-edited.

4. The meta-slice extraction can accidentally change `test-verify` semantics. The existing `extract-meta-slice.js` emits JSONL records with route, title, description, H1 count, first non-empty H1, and robots content. The shared library extraction must preserve that output exactly for the existing CLI.

5. The new dev-build gate needs fixture coverage that proves reachability outside the three website blueprints. The planning synthesis is specifically closing the gap where `meta-content-coverage` exists only in website blueprint render-verify phases; the new gate must run from `dev-build-astro/verification-gates.json` for any dev-build consumer.

6. Reference-index drift is part of the implementation, not cleanup. New shared library and new gate script rows, plus related-doc updates for touched contracts and scripts, should be in the same implementation branch.

# Simpler Alternative

The smallest acceptable implementation is still the full six-slice path, but it can stay narrow by avoiding generalized required-field support beyond the `hero` role. Add `required_fields` everywhere for shape compatibility, set only `hero` to `['heading']`, and keep non-hero fields empty until a future issue names specific required fields. That gives the framework the abstraction hook without expanding the behavior surface beyond the actual bug.

The simpler unacceptable alternative is a post-build H1 gate only. That would catch empty H1s later, but it would leave writer drift, composition role ambiguity, and extraction-time required-field semantics unresolved. The planning synthesis rejected that as emergency-only contingency, not as the implementation path.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold to execution contract before any implementation execution.
- [ ] Preserve planning non-goals: no `meta.title` fallback, no consumer renderer change, no consumer JSON repair, no non-H1 SEO expansion.
- [ ] Update `_shared/schemas/section-shape-contract.ts` and `.md` with `required_fields` and the new `hero` role.
- [ ] Update `scan-section-shape-alignment.ts` and `test-scan-section-shape-alignment.ts` atomically with the schema change.
- [ ] Fix `write-content/kit/contracts.md` Section Markers and Render-Ready Field Contract.
- [ ] Update the five existing hero-marker page-kind unit subroutines with first-line hero H1 output.
- [ ] Update the three core unit subroutines with hero marker plus first-line H1 output sourced from `inputs.business.name`.
- [ ] Audit the six already-conforming unit subroutines and leave them unchanged unless a direct regression is found.
- [ ] Retrofit framework-owned hero composition contracts, examples, and fixtures to declare `hero` through public role fields.
- [ ] Add `SECTION_FIELD_EMPTY` documentation and fixtures for present required-field emptiness and absent conditional INFO skip.
- [ ] Extract `_shared/libraries/meta-slice/` and keep `test-verify/scripts/extract-meta-slice.js` behavior unchanged.
- [ ] Add `dev-build-astro/scripts/verify-h1-meta-content.js` and register the blocking development gate in `verification-gates.json`.
- [ ] Add fixture coverage for writer H1 output, section-shape required-fields, extraction HALT/skip, gate reachability, and composition retrofit.
- [ ] Update `.claude/docs/reference-index.md` for all added or changed framework files.
- [ ] Verify with `bun run hooks:typecheck`, `bun run sections:scan`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position is directionally right: it does not reopen the planning forks, it correctly treats schema/scanner movement as the most fragile dependency, and it adds useful host-codebase detail around the shared-library precedent and the narrow `SECTION_FIELD_EMPTY` insertion point. Codex agrees that implementation synthesis should promote those details into the execution plan, especially the `markdown-leak-walker` directory shape and the requirement to preserve the existing `extract-meta-slice.js` JSONL CLI output.

Codex would tighten four parts before synthesis.

1. The implementation brief migration should remain the first durable implementation operation, not an implied product of the synthesis. Claude says the synthesized implementation `plan.md` should reorganize the planning checklist around stages, but the live `implementation/plan.md` is still a scaffold. The consult workflow treats `plan.md` as the canonical judge file, so the execution plan should explicitly start with replacing the scaffold before any stage language is treated as authority (`.claude/docs/framework-overview.md`).

2. The schema/scanner update is atomic, but the meta-slice library is not part of that same atomic dependency. Claude's Stage 1 combines schema, scanner, and meta-slice extraction into one "foundation" commit. The schema and scanner must move together because the live scanner hard-codes `SECTION_SHAPE_VOCABULARY.length === 12` and resolves roles through the schema-derived map. The meta-slice library has a different failure mode: it must preserve CLI output and feed a later local gate. Synthesis should either split Stage 1 into `1A schema + scanner` and `1B meta-slice library`, or describe the combined stage as convenience, not dependency. That keeps the execution plan honest about what must never be separated versus what can be reviewed independently (`.claude/docs/validation.md`).

3. The scanner fixture target needs correction. Claude says the minimal-contract fixture lives under `.claude/hooks/scripts/fixtures/section-shape-alignment/`, but the hard-coded 12-entry minimal contract used by the scanner regression tests lives in `.claude/hooks/tests/test-scan-section-shape-alignment.ts`. The implementation plan should still update any real fixture JSON that needs `hero`, but it must name the test file explicitly; otherwise a contributor can update the script fixture directory and still leave the test suite broken (`.claude/docs/validation.md`).

4. The new gate script should accept the same `project_path` argument shape as the existing `verification-gates.json` entries. Claude's Stage 4 first says to resolve a dist path from `process.argv[2]`, then later registers `args: ["${project_path}"]`. The local precedent `verify-markdown-leak.js` resolves the project path from the positional argument and then joins `dist` internally. The H1 gate should do the same: `process.argv[2]` is the project path, and the script derives `dist` from it. That keeps the new gate compatible with the post-skill verification gate runner's existing local script contract (`.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`).

Codex also supports Claude's self-test parity requirement for the new gate, with one small boundary: it should be recorded as host-codebase convention discovered from `verify-markdown-leak.js`, not as a new general framework contract. Adding pass/fail/missing/empty fixtures is low-complexity and improves reviewability, but the synthesis should avoid implying that every future local gate must now grow exactly that fixture shape unless a separate framework contract says so.

On stage ordering, Codex accepts Claude's main dependency chain with one rewrite: composition retrofit must precede extraction enforcement, and final reference-index maintenance must happen after the added files exist but before final verification. The final implementation plan can be five stages if it preserves those prerequisites, but it should label "Stage 3 must not land until Stage 2's retrofit audit passes" as a hard gate, not just a recommended order.

The net recommendation is therefore a merged execution shape: migrate `implementation/plan.md`; land schema/scanner/test updates atomically; land writer plus bounded composition retrofit; extract the meta-slice helper while preserving the existing CLI byte-for-byte; activate `SECTION_FIELD_EMPTY` only after role declarations exist; add the local H1 gate with project-path-compatible arguments and self-tests; then update `reference-index.md` and run the full verification set. That keeps Claude's useful staging detail while preserving Codex's smaller dependency boundaries and the exact live test targets.

## Addendum Log

- 2026-05-27: Independent Codex implementation position written from the scaffolded implementation brief plus inherited planning synthesis. Codex flags the implementation brief as stale, recommends migrating it before execution, and proposes a six-slice implementation order grounded in live schema, scanner, writer, composition, extraction, and verification-gate surfaces.
- 2026-05-27: Rebuttal addendum written against Claude's independent implementation position. Codex agrees with Claude's non-relitigation stance and host-codebase details, but tightens the execution plan around explicit brief migration, true schema/scanner atomicity, the actual scanner test fixture target, and the `dev-build-astro` gate argument contract.
