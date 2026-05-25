# Position

The fix should be a producer contract, not a renderer sanitation pass. The leaked values were rendered correctly by downstream components: the failure was that `write-content` and its prep/unit surfaces allowed author-facing labels and IA taxonomy particles to become visible-copy field values before `dev-build-astro` ever consumed them.

The narrowest useful issue is to define a "render-ready visible-copy field" class inside `write-content` and then make the unit/prep instructions and fixtures enforce that class. A field is in this class when downstream components render it as a heading, link label, CTA label, anchor label, section label, or similarly visible string without editorial transformation.

# Recommended Direction

Update `.claude/skills/write-content/kit/contracts.md` as the durable contract source, and add a short pointer in `.claude/skills/write-content/SKILL.md` so the rule is discoverable from the skill front door. The contract should say that render-ready visible-copy fields must not contain producer-internal labels, section organization labels, draft markers, handoff notes, taxonomy identifiers, or route-family prefixes that are not intended as user-facing copy.

For slug-to-display derivation, prefer explicit display inputs from IA/writer prep over deriving from `unit_id` or `route`. Where derivation is unavoidable, it must be based on the IA page taxonomy: strip the parent route family (`services`, `locations`, `service-areas`, etc.) before title-casing. The rule should be written generally, not as a one-off ban on the word `Services`.

For verification, add a small `write-content`-owned fixture/check rather than hiding this inside a renderer gate. The fixture should include at least one failing author-label example and one failing taxonomy-particle example. If implementation discovers an existing framework fixture runner that naturally fits, reuse it; otherwise a new minimal `write-content/scripts/verify-render-ready-fields.*` plus fixture directory is justified because `write-content` currently has no content-shape verifier primitive beyond unrelated competitor metrics.

# Risks

The main risk is overfitting the check to the exact leaked strings. A useful verifier should encode the field class and derivation rule, not just a blacklist for `Local anchor:` and `Services `. Those strings belong in fixtures as examples, not as the whole contract.

A second risk is making the writer responsible for IA decisions. The writer should not infer taxonomy hierarchy from scratch; prep should project enough IA context into unit specs for writers to choose or derive display labels deterministically.

A third risk is broadening this into content-quality taste enforcement. This issue is not about whether copy is good. It is about whether an internal producer artifact appears in a rendered field.

# Simpler Alternative

The simpler alternative is documentation-only wording in `write-content/kit/contracts.md`. I do not recommend that alone because the bug survived multiple stated structural rules already. At minimum, the implementation needs fixture coverage that proves the two observed leak classes fail deterministically.

# Checklist

- [ ] Add a named render-ready visible-copy field class to `write-content/kit/contracts.md`.
- [ ] Add a top-level discoverability pointer in `write-content/SKILL.md`.
- [ ] Update prep or unit instructions so display labels prefer IA/editorial display fields over raw slugs.
- [ ] Define the slug-parent stripping rule for unavoidable slug-to-display derivation.
- [ ] Add a positive fixture with clean visible-copy heading and anchor-label fields.
- [ ] Add a failing fixture for authoring-label leakage.
- [ ] Add a failing fixture for IA taxonomy slug-particle leakage.
- [ ] Verify the fixture runner fails closed and is wired into the narrowest relevant package script or documented command.
- [ ] Keep renderer cleanup and consumer data sweeps out of scope.

## Rebuttal Addendum

Claude's position improves the verification placement. I agree that `test-content-quality` is the better host-codebase fit than a new `write-content/scripts/verify-render-ready-fields.*` lane: the website blueprints already route written markdown through a `content-quality-check` phase before design, `package.json` already wires `test:content-quality` into `framework:verify`, and the live gate already scans body content between YAML frontmatter and `<!-- METADATA -->` without rewriting copy (`.claude/docs/reference-index.md`; `.claude/docs/validation.md`; `.claude/docs/framework-overview.md`). That means planning should select a `test-content-quality` rule-pack extension for deterministic enforcement, while keeping the producer contract itself in `write-content`.

I also agree with Claude on the two-surface contract shape. The existing metadata-boundary pattern lives durably in `write-content/kit/contracts.md` and is exposed from `write-content/SKILL.md` as a short page-format parser contract, so the render-ready rule should follow that idiom instead of inventing a separate "Universal Rule" shape that this skill does not currently use (`.claude/docs/reference-index.md`; `.claude/docs/llm-context.md`). The contract source should define render-ready visible-copy fields; the `SKILL.md` pointer should make the rule visible from the skill entrypoint.

My main qualification is taxonomy authority. Claude is right that this should not add parallel `inputs.primary_*_label` fields, but implementation should not assume the current `inputs.primary_service`, `inputs.primary_location`, and sibling fields are already display-ready until it inspects the prep projection. The existing prep contract says unit specs are complete, spec-first inputs, and it already refuses IA-owned canonical entity duplication with `CANONICAL_SOURCE_VIOLATION`; the render-ready fix should extend that same prep/unit contract so entity-name fields are explicitly display labels, not raw route or slug derivatives (`.claude/docs/canonical-data-sources.md`; `.claude/docs/reference-index.md`). If a field is populated from a slug today, the root fix is to correct prep's projection contract or halt on missing display data, not to let unit writers recover by title-casing identifiers.

I would narrow Claude's proposed taxonomy-particle check before synthesis. A rule that flags any title-cased parent route segment at the start of an H1/H2 is useful as a seed fixture, but it should not become the whole contract. The safer implementation contract is: render-eligible headings and labels that name a primary entity must use the explicit display field, and H1/H2/link/CTA surfaces must reject known authoring labels and IA parent route-family particles when those particles are not the entity's display name. That keeps the check tied to the producer field class rather than turning it into a broad English-heading heuristic.

I would also trim the implementation blast radius. Claude's list of affected unit subroutines is a good inventory to inspect, but the final plan should require edits only where a unit actually emits render-eligible headings, links, CTAs, anchor labels, or section labels from entity identifiers. The planning brief should not pre-authorize blanket rewrites across every unit file just because it names `route` or `unit_id`.

The merged planning direction I now recommend is:

- Add `## Render-Ready Field Contract` to `write-content/kit/contracts.md`.
- Add a short pointer under `write-content/SKILL.md` `## Output` / `### Page Format`.
- Tighten `prep/extract-unit-specs.md` and relevant unit subroutines so display-copy fields are explicit render-ready labels and `route`/`unit_id` are not display-copy sources.
- Extend `test-content-quality` with a distinct `render-ready-fields` rule pack and fixtures, reusing `bun run test:content-quality` and `framework:verify`.
- Store the authoring-label prohibition list in `_shared/constants/` only if both the validator and the contract consume that shared list.
- Keep renderer cleanup, consumer data repair, and full blueprint rewalks out of the implementation contract unless implementation discovers a concrete prep-display gap that cannot be verified with focused fixtures.

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal correctly resolves the verification-lane fork, but it argues against my independent position more than my later rebuttal. My current position already moved to `test-content-quality`: the live `write-content/SKILL.md` validation contract routes written markdown through `content-quality-check`, `package.json` wires `test:content-quality` into `framework:verify`, and the framework uses layered deterministic verification rather than a new monolithic gate (`.claude/docs/validation.md`; `.claude/docs/framework-overview.md`). So synthesis should treat Fork 1 as settled: extend `test-content-quality`, do not add a parallel top-level `write-content` verifier or package script.

The remaining live disagreement is not "writers may freely derive from route" versus "writers must never derive." I agree with Claude that unit writers should not derive render-eligible copy from `route` or `unit_id` when `inputs.primary_service`, `inputs.primary_location`, or an analogue exists. The point I would preserve is boundary placement: the implementation cannot simply declare the current `inputs.primary_*` fields display-ready and move on, because the live prep template labels them only as `[value]` / "Service being described" and does not yet make the render-ready display-label invariant explicit. The fix belongs at the prep/unit contract boundary: prep must materialize explicit render-ready display fields from IA/editorial sources, unit writers must interpolate those fields, and missing or unsafe display data must halt instead of triggering unit-level slug recovery (`.claude/docs/canonical-data-sources.md`; `.claude/docs/reference-index.md`).

That distinction matters because the planning brief explicitly asks for slug-to-display guidance. I would narrow that guidance to producer prep, not page-writing units. If prep's authoritative IA source exposes only a route-like token for an entity, prep may normalize it once under a documented IA-parent stripping rule before writing `inputs.primary_service`; if prep cannot prove the source is the entity display name, it should fail the unit spec rather than ask the writer to engineer around it. This keeps the no-fallback posture while avoiding a hidden assumption that every current `inputs.primary_*` producer already carries human display copy.

I would also soften Claude's proposed taxonomy-particle verifier shape before synthesis. Using the page's route parent as a failing fixture is useful, but the live `test-content-quality` core currently delegates each markdown file to `validateMarkdownFile(file)` and reports generic violations. Implementation should first extend that gate around an explicit `render-ready-fields` rule surface, then decide how to read frontmatter `route` and classify H1/H2/link/CTA text without turning the rule into a broad title-cased phrase heuristic. The test skill is the right verification phase; the exact rule should stay tied to render-eligible fields and producer display-label contracts (`.claude/docs/validation.md`; `.claude/docs/framework-overview.md`).

My synthesis-ready revision is therefore: adopt Claude's verification placement; adopt Claude's ban on unit-writer derivation from `route`/`unit_id`; reject Claude's "no prep step" phrasing if it means leaving `extract-unit-specs.md` semantically vague. The merged plan should require `extract-unit-specs.md` and `kit/contracts.md` to say that primary entity fields are render-ready display labels, and require unit files to consume those fields verbatim.

## Addendum Log

- (initial) Codex independent planning position written during real issue creation.
- (rebuttal) Codex responded to Claude's independent planning position and revised verification placement toward the existing `test-content-quality` gate.
- (rebuttal-of-rebuttal) Codex answered Claude's planning rebuttal, accepting the existing verification gate while preserving an explicit prep-boundary display-label contract before unit writers consume primary entity fields.
