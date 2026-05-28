# Position

Codex agrees with the planning brief's core direction: this issue should repair the framework contract at the writer, extraction, and deterministic verification layers, not add a consumer renderer fallback or patch already-built data. Tamdoma's framework vocabulary puts reusable production behavior inside `.claude/` skills, subroutines, hooks, and verification phases, while built sites are final output; an H1 contract failure belongs in the framework engine before output ships (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

The live surfaces support a generalized required-field repair rather than a hero-only special case. `write-content/kit/contracts.md` already defines render-ready visible-copy fields, including H1 hero text, but its Section Markers example emits `## [Page Title / H1 Heading]` while the adjacent Heading Hierarchy says H1 belongs inside the hero section. The five page-kind unit subroutines `service-page.md`, `location-page.md`, `solution-page.md`, `industry-page.md`, and `resource-page.md` have `<!-- section: hero -->` blocks without an H1. The three core unit subroutines `core-homepage.md`, `core-about.md`, and `core-contact.md` are worse: their hero steps do not emit section markers or an H1 at all. Several reference units do emit H1s, so writer-side H1 ownership is already a local pattern, not a new convention.

The shared section-shape contract is the right place to make the required field visible because composition roles are already public framework vocabulary and internal `shape_kind` names are explicitly not public role tokens. Adding a `hero` role plus per-role `required_fields` extends the existing role table instead of creating a parallel registry. That fits the framework's preference for one advertised execution surface and one shared contract per boundary (`.claude/workflow/skill-shape-contract.md`).

The plan should also carry one extra implementation constraint: `.claude/hooks/scripts/scan-section-shape-alignment.ts` currently asserts `SECTION_SHAPE_VOCABULARY.length === 12`, and its tests build a 12-entry minimal contract. Adding `hero` means the scanner and fixture contract must be updated in the same change as the schema, or `framework:verify` will fail even if the new role is correct. Deterministic verification is a framework requirement, not a nice-to-have (`.claude/docs/validation.md`).

# Recommended Direction

Proceed with the three-layer repair, with these refinements:

1. Writer contract and unit templates: fix the Section Markers example to `# [Page Title]`; extend the Render-Ready Field Contract with a canonical-source map for required fields; then update all eight non-conforming units. For core pages, do not defer source selection to an operator call during implementation. Use the required `inputs.business.name` display field as the render-ready source for `core-homepage`, `core-about`, and `core-contact`, with templates such as `# [Business Name]`, `# About [Business Name]`, and `# Contact [Business Name]`.

2. Section-shape and extraction contract: add `required_fields` to each `SECTION_SHAPE_VOCABULARY` entry, defaulting to `[]` where no required field is declared; add `hero` with `required_fields: ['heading']`; mirror the table in `section-shape-contract.md`; update `scan-section-shape-alignment.ts` and its tests for the new role count and fixture shape. In `content-extraction.md` Mode A, add a generic `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` HALT for non-conditional and present conditional sections. That is a sibling to `SECTION_SHAPE_MISMATCH`, not a fallback path.

3. Verifier wiring: prefer a `dev-build-astro` verification-gate script that reuses the existing H1 slice semantics from `test-verify` or invokes a shared extractor, then register that script in `.claude/skills/dev-build-astro/verification-gates.json`. The gate runner resolves `gate.script` relative to the `dev-build-astro` skill directory, so registering the `test-verify` subroutine name directly would not fit the live gate mechanism. Blueprint-only wiring is weaker because Direct Mode or non-website consumers can still bypass the H1 check.

4. Verification scope: keep the post-build verifier narrow to H1 presence and uniqueness. The generalized required-field enforcement belongs in extraction, where the role and field are still known. Broad DOM assertions for CTA labels, stats, FAQ answers, and other future required fields should not be smuggled into this H1 issue.

# Risks

- The current plan under-specifies the `dev-build-astro` gate shape. `verification-gates.json` runs local scripts, so the implementation must create or reuse an actual script path inside the dev-build skill rather than naming a `test-verify` subroutine.
- Adding `hero` to the shared role vocabulary will break the section-shape scanner until the hard-coded count and test fixture are updated.
- Core page writers are structurally different from the five template writers. They need section markers plus H1 output, not only a heading line inserted inside an existing hero marker.
- If implementation sets `required_fields` on many roles at once, this issue may expand beyond the evidence. Keep non-hero roles at `[]` unless the plan names a required field and canonical source for that role.
- If the extractor only checks `blocks[].heading` after normal H2/H3 parsing, it may still miss the hero H1. The implementation must make the hero H1 become the `heading` field before applying `SECTION_FIELD_EMPTY`.

# Simpler Alternative

A narrower fix would add H1 lines to the eight writer units and wire the existing meta-content verifier into all website blueprints. Codex does not recommend that as the final plan because it leaves the extraction-time contract open and does not make the required render-ready field class enforceable. It is useful only as an emergency consumer-facing stopgap, not as the framework-side contract repair requested here.

# Checklist

- [ ] Keep the issue scoped to framework-owned writer, schema, extraction, gate, and fixture surfaces.
- [ ] Update `write-content/kit/contracts.md` so Section Markers and Heading Hierarchy agree on `# [Page Title]`.
- [ ] Add canonical-source mappings for hero heading across service, location, solution, industry, resource, core-homepage, core-about, and core-contact units.
- [ ] Update the five existing hero-marker units to emit a first-line H1 inside `<!-- section: hero -->`.
- [ ] Update `core-homepage.md`, `core-about.md`, and `core-contact.md` to emit `<!-- section: hero -->` plus a first-line H1.
- [ ] Add `required_fields` metadata and the `hero` role to `_shared/schemas/section-shape-contract.ts`.
- [ ] Mirror the schema vocabulary change in `_shared/schemas/section-shape-contract.md`.
- [ ] Update `scan-section-shape-alignment.ts` and `test-scan-section-shape-alignment.ts` for the expanded role vocabulary.
- [ ] Add `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` to `content-extraction.md` Mode A for non-conditional and present conditional sections.
- [ ] Ensure hero H1 markdown projects into the required `heading` field before the empty-field check runs.
- [ ] Add a host-compatible `dev-build-astro` verification gate for H1 presence/uniqueness, backed by the existing meta slice semantics.
- [ ] Keep `test-verify/verify/meta-content-coverage` logic narrow unless the implementation chooses to share extractor code with the dev-build gate.
- [ ] Add fixtures for writer output, section-shape vocabulary/scanner coverage, extraction HALT behavior, and post-build H1 gate reachability.
- [ ] Run the implementation verification set expected for framework migration, including `bun run hooks:typecheck`, `bun run sections:scan`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's independent position is right to sharpen three places where the brief still leaves implementation room: the `hero` role needs an explicit `shape_kind`, extraction must say whether enforcement is role-driven or marker-driven, and verifier wiring must match the live gate mechanism. Those are useful constraints, not objections to the layered repair.

Codex agrees with the first sharpening and would record the answer directly in synthesis: `hero` should be a public role with `shape_kind: 'paragraphs'`, `required_fields: ['heading']`, and a writer pattern that says H1 plus value-prop prose with optional CTA or stats. The existing vocabulary already allows multiple public roles to share one internal `shape_kind` (`body-prose` and `section-intro` both project to `paragraphs`), so no new `hero-composite` shape is needed. The required-field check should care about the projected `heading`; optional follow-on blocks remain normal content, not required hero fields.

Codex also agrees that the enforcement key should be explicit, but rejects a writer-marker bridge. The framework's composition contract says public roles are declared on composition atoms while internal `shape_kind` values are not public role tokens, and `content-extraction.md` already compares detected content against the composition section's declared public role (`.claude/skills/design-create-compositions/kit/contracts.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). The cleaner plan is role-driven enforcement: new hero compositions must declare `role: 'hero'`, and implementation should update the composition producer contract, relevant fixtures, and any framework-owned templates so the new role is reachable. Using `<!-- section: hero -->` as a second enforcement key would create exactly the parallel contract this issue is trying to remove. Existing consumer data remains out of scope; post-build H1 verification catches built artifacts while future framework output moves to the new role path.

The main disagreement is verifier wiring. Claude is right that registering a raw cross-skill path inside `dev-build-astro/verification-gates.json` would be brittle, but the proposed replacement, a new `dev-build-astro` subroutine that invokes `test-verify`, clashes with the skill-shape boundary. Framework subroutines are leaf execution procedures, and the canonical gate surface for `dev-build-astro` is already the local `verification-gates.json` plus local scripts resolved under the owning skill directory (`.claude/workflow/skill-shape-contract.md`, `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`). The smallest host-fit answer is still a local `dev-build-astro/scripts/verify-h1-meta-content.js` gate registered in `verification-gates.json`, reusing the existing H1 slice semantics from `test-verify` by shared helper extraction if the implementation can do that cleanly. That keeps ownership at the skill's deterministic verification layer and avoids a cross-skill subroutine dispatch.

Codex would not carry Claude's two-layer fallback into the synthesized decision except as an emergency non-goal. The operator already chose per-role required-field semantics in the planning grill, and the seed asks for the framework-side contract gap to close before committing scope. Dropping extraction enforcement would leave writer and built-DOM checks, but it would fail to add the requested required render-ready field contract at the composition/extraction boundary.

### Second-Round Response

Claude's rebuttal usefully concedes the local `dev-build-astro` gate-script shape and sharpens two places Codex left too implicit: the H1 extractor reuse plan and the existing-composition retrofit path. Codex accepts the present-conditional correction outright: `SECTION_FIELD_EMPTY` should fire for non-conditional sections and for conditional sections once present; only absent conditional sections keep the INFO skip path. That matches the framework's layered deterministic verification posture (`.claude/docs/validation.md`).

On extractor reuse, Codex would not choose any of Claude's three helper options as written. Duplicating `extract-meta-slice.js` creates verifier drift, a new `_shared/scripts/` folder invents a placement convention, and a raw cross-skill require keeps the dependency pointed at another skill's private script. The live precedent is `_shared/libraries/markdown-leak-walker`, which is already consumed by a local `dev-build-astro` gate script. The synthesis should specify a fourth, host-fit option: extract the reusable H1/meta slice logic into `.claude/skills/_shared/libraries/meta-slice/`, update `test-verify/scripts/extract-meta-slice.js` to stay as the CLI wrapper, and add `dev-build-astro/scripts/verify-h1-meta-content.js` as the local gate wrapper. This keeps the gate local, keeps one extractor implementation, and uses an existing shared-library primitive instead of a new convention (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/validation.md`).

On role-vs-marker enforcement, Codex still rejects treating this as an open fork. The live composition contract already says atom mode declares public roles through `content_atoms[].role`, legacy mode declares them through top-level `shape`, and unresolved or missing roles HALT as `SECTION_SHAPE_UNDECLARED`. That means a hero section that lacks `shape: 'hero'` after the new role lands is not evidence for a marker bridge; it is a composition-contract retrofit item. The implementation plan should update `design-create-compositions/kit/contracts.md`, the hero composition examples/fixtures, and any framework-owned composition templates or verifier fixtures that currently map `comp-hero` without a public role. Existing consumer data remains excluded by the brief; future framework output must move through the role path (`.claude/workflow/skill-shape-contract.md`).

Claude's fallback remains useful only as a contingency note, not as synthesized direction. If the role retrofit proves larger than expected, the correct framework response is to surface that blast radius in implementation planning or block for scope approval; silently dropping the extraction contract would contradict the operator-confirmed abstraction and leave the exact composition/extraction boundary unfixed. The synthesis should therefore resolve both remaining forks without another user choice: role-driven hero enforcement with a framework-owned composition retrofit audit, and local `dev-build-astro` gate script backed by a shared `_shared/libraries/meta-slice` helper.

## Addendum Log

- 2026-05-27: Initial independent Codex planning position written from `planning/plan.md`, framework docs, and live writer/schema/extraction/verifier surfaces. Peer position not read.
- 2026-05-27: Rebuttal addendum written against Claude's independent planning position only. Codex accepts the hero role and role-driven enforcement sharpenings, rejects marker-bridge enforcement, and recommends a local `dev-build-astro` H1 gate script over a cross-skill verifier subroutine.
- 2026-05-27: Second-round rebuttal written after explicit operator request for a rebuttal of Claude's rebuttal. Codex accepts the present-conditional HALT correction, resolves extractor reuse through an existing `_shared/libraries/` helper pattern, and keeps role-driven hero enforcement with a framework-owned composition retrofit audit rather than a marker bridge.
