# Position

Codex recommends adding a third advertised `design-create-mockup` route for client-approved refinement rather than stretching the existing variant, page-mockup, or targeted edit paths. The existing skill already dispatches between whole-skill homepage variants and whole-skill page mockups from resolved handoff inputs, and it already lists subroutines as the mechanism for explicit routes, so refine belongs in that dispatch table as a first-class mode with its own contract. `.claude/skills/design-create-mockup/SKILL.md`

The key distinction is that refine is not just "edit this HTML." It consumes a chosen mockup, consumes Lens's machine-readable annotations snapshot, writes the canonical `final.html`, records annotation disposition, and updates the source content that downstream phases and coverage verification read. The current `targeted/apply-change` wrapper is intentionally a thin focused edit lane for existing mockup artifacts, so using it as the main contract would hide the content write-back and applied-annotation outputs this issue needs. `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md`

The planning brief is correct that the codebase already has a contract gap: website and landing-page blueprints reference `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html` as the chosen variant path for downstream development, while the mockups phase currently advertises only variant HTML files and notes as outputs. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

The safest planning decision is therefore:

- Add `phases/whole-skill-mockup-refine` as the local-planning route when a chosen variant path, Lens annotations artifact path, and refine objective are present.
- Add a lower-level subroutine such as `finalize/refined-variant` or `phases/whole-skill-mockup-refine` depending on how much execution the implementation plan wants in one file, but keep the public advertised id singular and explicit.
- Write `final.html` at the existing `chosen_variant_path`.
- Write `_applied-annotations.json` beside `final.html` in the mockups deliverable folder.
- Patch only the paired source content file that the producer handoff and coverage verifier already use, such as `core-pages/homepage.md` for website homepage content or the landing-page copy file for landing-page projects.
- Re-run `verify/mockup-content-coverage` after the content patch and refined HTML are both written.

# Recommended Direction

Use an in-place content patch, plus a durable manifest, rather than a standalone content-delta artifact that another skill must later apply.

The repo already treats the writer deliverable as the source read by the mockup skill and by the mockup coverage verifier. `write-content` page artifacts have required frontmatter, section markers, a parser boundary at `<!-- METADATA -->`, and a manifest at `[output_path]/manifest.yaml`; the mockup verifier reads the writer content manifest and paired mockup HTML from the design-create-mockup producer handoff. `.claude/skills/write-content/kit/contracts.md`; `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`

A content-delta artifact would create a new pending state that no current downstream phase consumes. In-place patching keeps the existing pipeline honest: `design-create-compositions`, `dev-build-astro`, and `verify/mockup-content-coverage` can keep reading the same content surface without learning a parallel delta format. `.claude/docs/llm-context.md`; `.claude/skills/write-content/SKILL.md`

The refine subroutine should still record every content mutation in `_applied-annotations.json`. That manifest should include annotation id, source target, disposition (`applied_design`, `applied_content`, `ambiguous`, `skipped_out_of_scope`), touched file path, and the exact source section id when content changed. This gives leaf 04 the ids it needs for batched resolve without coupling this leaf to Lens write commands. `integrations/lens/README.md`

For ambiguous annotations, use both surfaces: put `ambiguous` entries in `_applied-annotations.json` and stop at the checkpoint with a concise operator-facing list. The manifest gives machine durability; the checkpoint list gives the human the decision surface the loop needs. `integrations/lens/README.md`; `.claude/docs/framework-overview.md`

For re-entry, make the refined output the new base when `final.html` already exists. The second run should consume the latest Lens JSON snapshot, load `_applied-annotations.json`, skip already-applied ids unless their annotation payload changed, and apply only open new or changed annotations. That preserves the client's approved design direction while keeping the loop repeatable. `.claude/skills/design-create-mockup/SKILL.md`

# Risks

The largest scope risk is letting refine become a general content rewriting engine. The implementation plan should forbid broad rewrite passes and limit content mutations to annotation-backed changes in the paired source page before `<!-- METADATA -->`. `.claude/skills/write-content/kit/contracts.md`

The second risk is silently breaking content-quality expectations after client edits. Because `write-content` relies on paragraph structure and downstream content-quality validation, refine should preserve section markers, frontmatter, the metadata delimiter, and existing section order, then include content-quality verification or a named follow-up verification when the patch changes visible copy. `.claude/skills/write-content/SKILL.md`

The third risk is target-shape drift. Lens `/v1` returns snake_case API fields that the integration maps back into the camelCase artifact shape, and `target.type` can be `element`, `text`, or `page`; refine should pin itself to the JSON artifact and avoid deriving behavior from the human Markdown export. `integrations/lens/README.md`

The fourth risk is overusing the existing `targeted/apply-change` wrapper. It is useful as a pattern for bounded edits, but it does not own final.html creation, content write-back, manifest durability, or re-entry semantics, so the new route needs its own advertised contract. `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md`

# Simpler Alternative

The simplest acceptable version is one new whole-skill refine subroutine that performs the whole pass serially:

- Validate `chosen_variant_path`, `content_path`, and `annotations_path`.
- Copy the chosen variant to `final.html` when needed.
- Apply non-ambiguous design and content annotations.
- Patch only the paired homepage or landing-page source file.
- Write `_applied-annotations.json`.
- Halt with a checkpoint list if any ambiguous annotations remain.
- Run the mockup content coverage verifier against the refined output.

Do not split refine into prep, batch, and finalize until a real implementation need appears. The current issue asks for a canonical feedback loop, not parallel refinement infrastructure.

# Checklist

- [ ] Extend `design-create-mockup` inputs with an explicit Lens annotations artifact path and refine route requirements.
- [ ] Register one advertised refine subroutine in `.claude/skills/design-create-mockup/SKILL.md`.
- [ ] Add the refine subroutine under the existing subroutine layout instead of creating a new skill.
- [ ] Define direct dispatch rules so local planning can distinguish homepage variants, page mockups, targeted edits, and refine mode.
- [ ] Define `_applied-annotations.json` beside `final.html` with annotation ids, dispositions, target summaries, touched files, section ids, and re-entry metadata.
- [ ] Define content write-back as an in-place patch to the paired source content file before `<!-- METADATA -->`.
- [ ] Preserve writer frontmatter, section markers, heading hierarchy, `<!-- METADATA -->`, and manifest semantics.
- [ ] Preserve chosen variant layout identity: same section set and top-level structure unless an annotation explicitly requests a bounded content or design edit.
- [ ] Treat `element`, `text`, and `page` targets from the JSON artifact as supported input types.
- [ ] Route ambiguous annotations to both the manifest and the operator checkpoint; do not guess.
- [ ] Keep Lens resolve out of scope; leaf 04 consumes `_applied-annotations.json`.
- [ ] Add fixtures for chosen variant plus Lens JSON annotations that cover design-only, content-only, ambiguous, skipped, and second-run cases.
- [ ] Verify `final.html` exists at the blueprint-referenced `chosen_variant_path`.
- [ ] Verify the paired source content file reflects content annotations.
- [ ] Verify `verify/mockup-content-coverage` passes after refine.
- [ ] Verify existing variant-generation behavior remains unchanged.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's independent position usefully tightens three parts of my recommendation.

First, I agree that the route should be selected by the existing Direct Mode discriminator: `chosen_variant_path` present, `composition_maps_path` absent, and a Lens annotations artifact present should no longer fall into the ambiguous branch. The current `design-create-mockup` dispatch already distinguishes page mockups from homepage variants on exactly those first two inputs, so refine should extend that local-planning branch instead of creating a new orchestration vocabulary. `.claude/skills/design-create-mockup/SKILL.md`

Second, I agree that page-scope filtering is not optional. Lens artifacts group annotations by deployed `pageUrl`, and website and landing-page mockups are deployed for client preview before selection, so a snapshot can plausibly contain comments from a non-chosen variant or older round. Refine should record those annotations as `out_of_scope` in `_applied-annotations.json` rather than silently ignoring or applying them. `integrations/lens/shared.ts`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

Third, I agree with re-anchoring the target-shape contract to live code. The integration writes `annotations.latest.json` with camelCase `LensAnnotation` fields, parses `target_json`, and preserves `target` as an object while its Markdown summary is only a human export; implementation planning should cite `integrations/lens/shared.ts` plus the integration README instead of the removed `issues/open/lens-target-summary.md`. `integrations/lens/shared.ts`; `integrations/lens/README.md`

My main correction to Claude's recommendation is the content write-back target. The plan should not hard-code `/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/homepage.md`. The write-content contract defines page outputs under `core-pages/[slug].md` for all scopes, while the landing-page blueprint uses `deliverables/writing/landing-page-copy/[project]/landing-page.md`; the verifier reads the writer manifest and paired mockup handoff rather than a single universal homepage filename. The safer synthesis is: refine must resolve the paired source content file from the producer handoff and writer manifest, then patch that exact homepage or landing-page artifact before `<!-- METADATA -->`. `.claude/skills/write-content/SKILL.md`; `.claude/skills/write-content/kit/contracts.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`

I also accept Claude's append-per-round manifest shape, with one naming adjustment: use snake_case disposition values in the JSON artifact (`applied_design`, `applied_content`, `needs_operator`, `out_of_scope`, `already_applied`) so the artifact is easy to consume consistently from scripts. The round block should keep the base file, Lens snapshot timestamp, annotation ids, dispositions, touched files, section ids, and payload fingerprints. That preserves leaf 04's resolve queue across multiple client loops without making this leaf call Lens write commands. `integrations/lens/README.md`

One framing caveat: "atomic" should mean one refine invocation is responsible for both the HTML edit and the source-content patch, not that the filesystem needs transaction machinery. The verifier's contract is still the real guard: after refine, every non-skipped writer paragraph must appear in the paired mockup HTML. `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`

So my revised synthesis posture is mostly converged with Claude: add the explicit refine route, keep one whole-skill phase subroutine, add pageUrl filtering, append round-stamped manifest entries beside `final.html`, patch the resolved paired content artifact in place, and re-run mockup content coverage. The one point I would carry into synthesis as a correction is content-path discovery from handoff/manifest rather than a fixed website-only homepage path.

### Rebuttal Of Rebuttal - 2026-07-05

Claude's rebuttal addendum closes most of the remaining gaps, and I would carry its sharper process rules into synthesis with two small corrections.

I agree that the page-scope filter must be a named step, not just a disposition vocabulary. The Lens artifact exposes `pageUrl` on every annotation and the preview flow deploys mockups for client review, so refine must map each annotation to the chosen variant or current `final.html` before classification; non-matching annotations get an `out_of_scope` disposition in `_applied-annotations.json`. `integrations/lens/shared.ts`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

I also agree that my earlier "skip already-applied ids unless their annotation payload changed" wording is too loose. A repeated annotation id with a changed payload should not be re-applied automatically against an already-mutated base. The safer rule is: prior id plus identical payload becomes `already_applied`; prior id plus changed payload becomes `needs_operator` with the old and new payload fingerprints recorded, and the client can express the intended correction as a fresh annotation on the refreshed preview. `integrations/lens/shared.ts`; `integrations/lens/README.md`

Claude is right to make append-per-round manifest blocks explicit. My prior addendum named a round block, but synthesis should state the invariant directly: never overwrite prior rounds because leaf 04 needs every applied id until batch resolve runs. Each round should carry the base file, Lens snapshot timestamp, pageUrl filter result, annotation ids, payload fingerprints, dispositions, touched files, and content section ids. `integrations/lens/README.md`

I agree with the one-shared-string parity rule. If a content annotation changes visible copy, refine should derive one accepted replacement string and write that same string into both the HTML and the resolved source content artifact before `<!-- METADATA -->`; any quality or normalization pass that changes text after only one side is written is forbidden unless it is immediately re-synced to the other side before coverage runs. The coverage verifier is strict: every non-skipped writer paragraph must appear in each paired mockup HTML file. `.claude/skills/write-content/kit/contracts.md`; `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`

On naming and shape, I accept Claude's concession: use one route and one subroutine at `subroutines/phases/whole-skill-mockup-refine.md`, matching the existing `whole-skill-homepage-variants` and `whole-skill-page-mockups` pattern, with no extra `finalize/refined-variant` split. The existing Direct Mode discriminator should choose that route when `chosen_variant_path` and `annotations_path` are present and `composition_maps_path` is absent. `.claude/skills/design-create-mockup/SKILL.md`; `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md`

My one verification correction: `framework:verify` does include `hooks:verify`, `skills:scan`, lifecycle self-tests, contract verification, fixture suites, and more, but it does not literally replace the `skills:scan --json` invocation named by `design-create-mockup`'s own completion contract. Synthesis should keep the explicit local skill checks where the skill asks for them and also run `bun run framework:verify` as the broad repo gate. `.claude/skills/design-create-mockup/SKILL.md`; `package.json`

Net for synthesis: adopt Claude's pageUrl filter, changed-payload to `needs_operator`, append-only round manifest, and one-shared-string parity rule; adopt Codex's manifest-resolved content target, parser-boundary preservation, whole-skill-mockup-refine naming, and explicit local-plus-framework verification set. With those merged, I do not see a remaining user-choice fork in planning.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Codex independent planning position added from the phase brief and grounded framework surfaces.
- 2026-07-05: Codex rebuttal added after reading Claude's independent planning position.
- 2026-07-05: Codex rebuttal-of-rebuttal added after reading Claude's rebuttal addendum at the operator's explicit request.
