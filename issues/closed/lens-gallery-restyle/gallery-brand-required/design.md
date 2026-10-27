# Design: gallery-brand-required

## Binding decisions, verbatim

From `issues/chart/lens-gallery-restyle/forks/gallery-brand.md` `## Taken` (A's pick under autopilot, 2026-10-26):

> 1. Both paths. Reason: the requirement removes the silent default for new rounds; restyle repairs korvat's live round 1 and later corrections. Rejected 1b (korvat stays generic, #401 stays true), 1c (omission repeats every project).

> 2. The handoff writer maps the project's `tokens.yaml` by judgment to six required gallery values (accent, on_accent, background, surface, text, font_family) and logs the source token paths. `generate-gallery.ts` refuses a missing or partial set; its defaults and hard-coded white chip text are deleted. A non-system font family loads in the gallery from its recorded resources without script tags, and the staged gallery passes the Step 2.9 font-delivery gate, extended to `index.html`; an explicit system stack is valid when no client font supplies the role. Required on every publish (round 1 and loop rounds) and on restyle; the ecommerce, local-business and national-brand blueprints name it in the Lens phase Input, sourced from the design system. Not persisted in `publish.json` (B's note; no consumer reads it). Rejected 2b mapping script (invents surface/light invariants, cannot fill an empty font role); rejected generic-fallback font rule (A's own; B R1: declares a brand family that never renders).

The advertising landing-page blueprint also runs `lens-client-review` through `connectors/publish` and has a design-system `tokens.yaml`, so decision 2's blueprint wiring covers it too.

Excluded here, owned by `gallery-restyle-route`: decision 3 (the `restyle` route). This leaf's required presentation and generator refusal apply to restyle by construction because restyle calls the same generator.

Operator locks, scope every chart this session and the handed list: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."; "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation: no model or outside stage and no live Lens call. Every criterion is deterministic and proven by the cheapest own test at the script boundary (`generate-gallery.ts`, `check-font-delivery.ts`) in the existing `test:lens-connector` / `test:font-delivery` suites; criteria 1 and 2 are a bug fix and show red before, green after. Criteria 3 and 4 are contract text in skill and blueprint files checked by the existing contract checks (`contracts:verify`, `skills:scan`) staying green, not by a new test that copies prose. No machinery is built.

Held disagreement (B, leaf review R1, `issues/chart/lens-gallery-restyle/slots/leaf-review-B.md`): B reads the operator lock literally as no automated tests, contract checks or live calls, with verification by inspection only. A holds the reading above: the lock rules out live and model runs; the lifecycle's own `checks` and merge verify cannot be skipped; the earlier handed leaf `accent-safe-slugs` uses the same reading. (A)

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`: `GalleryPresentation`/`BrandTokens` gain `on_accent`; `parsePresentation`/`parseBrandTokens` require all six values; `cssTokenLines` loses every `??` default; the chip rule uses `var(--gallery-on-accent)`; the CLI `--presentation` becomes required.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`: `brand_tokens` gains `on_accent`. The schema stays shared by every route, so it does not mark `gallery_presentation` required; the publish requirement lives in `connectors/publish` and the generator refusal.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` (input moves to required, Step 2 always passes `--presentation`, halt on missing), `.claude/skills/dev-lens-connector/SKILL.md` input description.
- `.claude/skills/_shared/scripts/check-font-delivery.ts` and its fixtures: the gate covers the staged `index.html`.
- `.claude/skills/dev-lens-connector/fixtures/gallery/presentation.json` and fixture/test callers in `scripts/verify-connector-fixtures.ts` and `test/` that run the generator without a presentation.
- Lens phase Input in `.claude/workspaces/website/blueprints/{ecommerce-website,local-business-website,national-brand-website}.md` and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.

Changed preconditions and their consumers:
- Generator now refuses without a complete presentation. Consumers: `connectors/publish` Step 2 (updated here), `verify-connector-fixtures.ts` gallery cases and `test/selection-publish.test.ts` (updated here), and `connectors/restyle` (built by `gallery-restyle-route` on this generator).
- `check-font-delivery.ts` now reads the gallery. Consumers: publish Step 2.9 and the variant and component-library callers of the same script, whose results must not change.

Open for the plan:
- How the gallery references a non-system family's recorded resources (the variants' font note `files` under `assets_root`, or `embed_url`) with no `<script>` tag, and how the gate learns the gallery's families, given the variant note is a `<script id="font-delivery">` block the gallery may not carry.
- Which halt literal publish uses for a missing presentation: `INVALID_HANDOFF` is in `scripts/libraries/connector-halt-codes.ts` and is preferred over a new code.

Exclusions: Lens app (no change; owner none). Restyle route (owner `gallery-restyle-route`). Persisting the presentation in `publish.json` (off route).
