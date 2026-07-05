# Position

Codex's independent implementation position is that this leaf should implement the planning decision as one new `design-create-mockup` phase subroutine plus the smallest required entrypoint/contract updates, then let the implementation synthesis rewrite `implementation/plan.md` before anyone executes the work.

The current implementation brief is still scaffold text, so it is not an execution contract yet. The approved planning synthesis is specific enough to guide implementation planning: add `phases/whole-skill-mockup-refine`, register it in `design-create-mockup/SKILL.md`, accept a machine-readable Lens annotation snapshot, apply homepage-scoped edits to `final.html`, write back annotation-backed content changes to the paired source content, append `_applied-annotations.json`, and verify mockup/content parity. The existing skill already delegates Direct Mode to `phases/whole-skill-page-mockups` when `chosen_variant_path` and `composition_maps_path` are both present, and to `phases/whole-skill-homepage-variants` when both are absent, so the implementation should extend that discriminator for `chosen_variant_path` + `annotations_path` + no `composition_maps_path` rather than adding a separate skill or controller path (`.claude/skills/design-create-mockup/SKILL.md`).

The implementation should mirror the shape of `whole-skill-page-mockups`: frontmatter with required/optional inputs, blocking Step 0 handoff load, blocking validation, numbered process steps, output validation, and a final execution log written to `handoff.outputs.log_path` (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md`). This fits the framework skill-shape contract: SKILL.md owns routing and universal guidance, while the new subroutine file owns the specific execution procedure (`.claude/workflow/skill-shape-contract.md`).

The content write-back must resolve targets from the writer manifest instead of hardcoding a path. `write-content` places the manifest at `[output_path]/manifest.yaml` and each unit carries a relative `path`; page artifacts use section markers and a required `<!-- METADATA -->` boundary, so refine should patch only the resolved body region before that delimiter while preserving frontmatter and section markers (`.claude/skills/write-content/kit/contracts.md`). The verification gate is strict in the writer-to-mockup direction: every non-skipped writer paragraph must appear in each paired mockup HTML file, so the implementation must write the same accepted replacement string to both surfaces before running coverage (`.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`).

The Lens input contract should be the JSON artifact written by the framework integration, not the human Markdown export. The framework artifact maps `/v1` snake_case annotation responses into camelCase `LensAnnotation` objects and writes `.temp/integrations/lens/<project-id>/annotations.latest.json` (`integrations/lens/shared.ts`; `integrations/lens/README.md`). The implementation should tolerate both that framework shape and the live Lens product target shape observed in the linked Lens checkout, where text targets carry `exact`/`prefix`/`suffix`, element targets carry selectors/xpath/old content details, and both target kinds can carry `replacement_image(s)` payloads (`C:/Code/tamdoma-lens/packages/shared/src/types.ts`).

# Recommended Direction

Implement the leaf in this order:

1. Update `design-create-mockup/SKILL.md` minimally:
   - Add optional `annotations_path`.
   - Add one subroutine catalog row for `phases/whole-skill-mockup-refine`.
   - Extend Direct Mode local planning so `chosen_variant_path` + `annotations_path` + absent `composition_maps_path` selects refine.
   - Preserve the explicit-subroutine behavior unchanged; when `handoff.subroutines` is non-empty the skill must still execute exactly those targets in order (`.claude/workflow/skill-shape-contract.md`).

2. Add `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`:
   - Required inputs: `chosen_variant_path`, `annotations_path`, `content_path`, `output_path`, `design_system_path`, `pages`.
   - Optional inputs: `ia_path`, `media_path`, and any existing project media/asset inputs the parent skill already recognizes.
   - Process: load handoff, validate inputs, read the chosen base (`variant-*.html` on the first run or `final.html` on re-entry), parse annotations, page-filter, classify, apply design edits, apply content edits, append the manifest round, run content coverage, write the execution log.

3. Define the refine manifest contract inside the subroutine:
   - `_applied-annotations.json` lives beside `final.html`.
   - It appends one round block per run.
   - It records base file, snapshot timestamp, pageUrl filter outcome, annotation ids, payload fingerprints, dispositions, touched files, and content section ids.
   - Use snake_case dispositions: `applied_design`, `applied_content`, `needs_operator`, `out_of_scope`, `already_applied`.

4. Add focused deterministic fixtures:
   - A tiny chosen variant HTML.
   - A tiny writer manifest plus one homepage content file.
   - A tiny annotations snapshot covering design-only, content-only, ambiguous, out-of-scope, non-resolving, replacement-image, already-applied, and changed-fingerprint cases.
   - A fixture runner or existing verifier hook that asserts final HTML, content write-back, manifest append behavior, and unchanged prior variant files.

5. Run the narrow checks first, then the broad framework gate:
   - The new fixture runner.
   - `bun run skills:scan --json`.
   - `bun run hooks:typecheck`.
   - `bun run framework:verify`.

# Risks

The largest implementation risk is editing the HTML and source content with two different strings. That would let the refined mockup look right while downstream build inputs stay wrong. The mitigation is to treat the accepted replacement as one value and write it to both surfaces before coverage runs; the mockup coverage gate then confirms writer paragraphs are still represented in HTML (`.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`).

A second risk is overusing `targeted/apply-change`. That shared subroutine is for one bounded edit to one artifact class, and it halts when the objective requires re-planning, upstream assumption changes, or rebuilding a larger artifact family. A Lens refinement round has filtering, classification, multiple dispositions, dual-surface write-back, manifest append behavior, and verification, so it needs its own phase subroutine (`.claude/skills/_shared/subroutines/targeted/apply-change.md`).

A third risk is selector or quote guesswork. Non-resolving local targets should not be "nearest matched"; they should become `needs_operator` with the target evidence recorded in the manifest. This keeps the operator checkpoint honest and avoids hidden layout/content corruption.

A fourth risk is blueprint drift. Both website and landing-page blueprints already consume `chosen_variant_path` at `.../final.html`, and both route mockups through `design-create-mockup` followed by mockup content verification, so this leaf should produce that existing file instead of adding a parallel output path (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`).

# Simpler Alternative

The tempting simpler alternative is to document refine as a `targeted/apply-change` usage and have operators manually patch `final.html` plus content files. I reject that for implementation because it would not provide the page-scope filter, manifest queue for leaf 04, re-entry semantics, or one-shared-string parity rule. It also exceeds the shared targeted-change contract, which is intentionally one objective and one bounded artifact class (`.claude/skills/_shared/subroutines/targeted/apply-change.md`).

The smallest acceptable alternative is still a new phase subroutine, but without helper TypeScript libraries on the first pass. Keep the logic procedural in the markdown contract and add only fixture files/scripts if the existing verifier surface cannot assert the new behavior cleanly.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis before execution; the current file is only a scaffold.
- [ ] Update `design-create-mockup/SKILL.md`:
  - [ ] Add `annotations_path` as an optional input.
  - [ ] Add `phases/whole-skill-mockup-refine` to the subroutine table.
  - [ ] Extend Direct Mode local planning for `chosen_variant_path` + `annotations_path` + no `composition_maps_path`.
  - [ ] Preserve explicit `handoff.subroutines` dispatch exactly as-is.
- [ ] Add `subroutines/phases/whole-skill-mockup-refine.md`:
  - [ ] Use blocking Step 0 handoff load.
  - [ ] Validate chosen base, annotations snapshot, content manifest, design system, output path, and log path.
  - [ ] Treat `annotations.latest.json` as the machine contract.
  - [ ] Page-filter by `pageUrl` before classification.
  - [ ] Classify open in-scope annotations into design, content, or ambiguous.
  - [ ] Route ambiguous, non-resolving, redesign, and changed-known-payload cases to `needs_operator`.
  - [ ] Treat replacement-image payloads as design/media swaps.
  - [ ] Preserve layout identity and existing variant files.
- [ ] Implement output behavior in the contract:
  - [ ] Write `final.html` at `chosen_variant_path`.
  - [ ] Patch only the resolved paired content file before `<!-- METADATA -->`.
  - [ ] Preserve frontmatter and `<!-- section: {id} -->` markers.
  - [ ] Use one accepted replacement string for HTML and content write-back.
  - [ ] Append `_applied-annotations.json` round blocks instead of overwriting prior rounds.
- [ ] Add deterministic fixture coverage:
  - [ ] First-run refine from chosen variant.
  - [ ] Second-run refine from existing `final.html`.
  - [ ] Out-of-scope, ambiguous, non-resolving, replacement-image, already-applied, and changed-fingerprint cases.
  - [ ] Assertion that variant source files are unchanged.
- [ ] Run verification:
  - [ ] New focused fixture runner or existing verifier fixture path.
  - [ ] `bun run skills:scan --json`.
  - [ ] `bun run hooks:typecheck`.
  - [ ] `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position usefully tightens the execution plan. I would merge most of it into the synthesis: a prose subroutine alone cannot make the manifest and re-entry contracts deterministic, so the implementation plan should require a small fixture runner in the existing empty `design-create-mockup/scripts/` folder and wire it into `package.json` as a fast `test:mockup-refine` gate. The repo already has the matching pattern: package scripts register many `test:*` and validator fixture runners, and `framework:verify` chains them as repository gates (`package.json`). The shared mockup paragraph coverage library already exposes normalization and matching helpers, so the refine fixture runner should import that behavior instead of hand-rolling parity logic (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer.ts`; `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts`).

I also accept Claude's fingerprint proposal with one implementation-level tightening: the synthesis should pin the canonical payload recipe in both the subroutine contract and the fixture runner, but the runner should validate the manifest's recorded fingerprints rather than becoming a parallel refine engine. Hashing canonical JSON for `{ comment, targetType, target }` is the right boundary because those fields define the requested edit in the framework Lens artifact, while status and timestamps can change without changing the requested edit (`integrations/lens/shared.ts`). The live Lens shape keeps the edit payload inside `target`, including `replacement_image` and `replacement_images`, so image swaps are naturally included by that recipe (`C:/Code/tamdoma-lens/packages/shared/src/types.ts`).

I agree with normalizing the two Lens target shapes once during annotation load. That keeps later process steps simple: page filtering, classification, application, and manifest writing should consume one internal record instead of repeatedly branching over framework-vs-live target fields. This respects the planning synthesis while staying inside the single-subroutine shape: SKILL.md owns routing, and the new `phases/whole-skill-mockup-refine` file owns the specific process (`.claude/workflow/skill-shape-contract.md`).

Two cautions should survive into synthesis. First, the fixture runner should verify contract outcomes, not attempt to simulate the LLM's visual edit judgment. It should assert manifest schema, snake_case dispositions, append-per-round behavior, fingerprint routing, unchanged variant sources, and shared-string coverage; it should avoid brittle golden-file assertions for the entire `final.html` unless the implementation discovers a truly stable fixture format. Second, SKILL.md changes should stay as bounded as Claude says: add `annotations_path`, add one catalog row, add one Direct Mode discriminator branch, bump the additive version, and add only the minimal universal/prohibited rows needed to advertise refine invariants. Existing routing branches and existing rules should remain byte-identical where possible because the current SKILL.md already has the correct local-planning contract for the two existing modes (`.claude/skills/design-create-mockup/SKILL.md`).

The only place I would soften Claude's wording is the "A blocks B" sequencing. Authoring the subroutine before registration is the clean order for `skills:scan`, but the implementation plan does not need a heavy dependency ceremony. The safe practical order is: write the subroutine, register it, add the fixture runner and package script, then run `bun run skills:scan --json`, the new fixture test, `bun run hooks:typecheck`, and `bun run framework:verify`. This is a better execution contract than my independent position because it turns the subtle re-entry and manifest rules into executable checks while preserving the same small architectural move: one new refine phase subroutine, no new skill, no Lens API work, and no blueprint wiring in this leaf.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Codex independent implementation position written from the implementation scaffold, the approved planning synthesis, and focused grounding surfaces; Claude's implementation position was not read.
- 2026-07-05: Codex rebuttal addendum written against Claude's independent implementation position; Claude's rebuttal addendum was not read.
