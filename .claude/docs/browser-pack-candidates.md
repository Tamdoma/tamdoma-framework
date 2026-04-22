# Browser Pack Candidates

Forward-planning inventory of browser-pack work. This doc now tracks two
distinct promotion pipelines because they have different verification
bars.

## Proving workflows

Verification bar: tolerant of DOM rot and site drift. These may stay
`candidate` indefinitely if the browser workflow is still useful but the
target site changes often.

### Authored now: `local-business-competitor-search`

- Status: shipped in `.claude/browser-packs/local-business-competitor-search/`
- Purpose: search for local competitors while overriding Chrome's
  geolocation to the client's coordinates
- Ops: `open_tab` -> `set_geolocation` -> `navigate` -> `type` ->
  `click` -> `snapshot` -> `html`
- Inputs: `search_query` (string), `client_latitude` (string),
  `client_longitude` (string), `max_competitors` (integer, default `"3"`)
- Outputs: `results_snapshot` (json), `results_html` (string)
- Non-goals: no login, no click-through, no captcha handling, no paid
  result capture, no persistent session

### Spec only: `amazon-add-to-cart`

- Follow-on status: consequential-pack issue, not invokable yet
- Ops: `navigate` -> `snapshot` -> `click` add-to-cart button -> `screenshot`
- Inputs: `product_url` (string), `quantity` (integer, default `"1"`)
- Outputs: `page_snapshot` (json), `cart_screenshot` (file)
- Non-goals: no checkout, no login, no payment entry, no order placement
- Approval boundary: pack doc must say that cart mutation is the end of
  automation and the downstream blueprint phase must keep
  `checkpoint: true`

### Spec only: `amazon-review-extract`

- Follow-on status: extraction-pack issue, not invokable yet
- Ops: `navigate` -> repeated bounded `html` captures across review pages
- Inputs: `product_url` (string), `max_pages` (integer, default `"3"`)
- Outputs: `reviews_raw` (json), `pages_captured` (integer)
- Non-goals: no sentiment scoring, no login, no unbounded crawl
- Note: `max_pages` is a good candidate for a future bounded-repeat
  `browser-core` op if issue 07 adds one

### Design unblocked: `auth_basic`

- Follow-on status: issue 09 shipped the reserved credential surface;
  the canonical-op follow-on still owns implementation and activation
- Shape target: `username` remains literal or `{ input: "<name>" }`;
  `password` becomes the first allowlisted `{ secret_env }` field in the
  follow-on issue
- Non-goals: no secret-store backend choice here, no blueprint
  shorthand commitment here, no runtime resolver yet
- Review note: authentication alone does not force `checkpoint: true`;
  consequential action still sets the approval boundary

## Internal subroutine promotions

Verification bar: once a second real caller exists and the shared pack
removes duplication without hiding skill-specific interpretation, these
should move quickly to `verified`.

| # | Subroutine | Path | Callers today | Verdict | Rationale |
|---|------------|------|---------------|---------|-----------|
| 1 | `validation/above-the-fold` | `.claude/skills/design-create-mockup/subroutines/validation/above-the-fold.md` | `design-create-mockup` | **needs analysis** | Clear browser-recipe shape (load URL, capture viewport, evaluate above-fold geometry), but output interpretation is mockup-specific. Consider promoting the capture+measure portion and keeping the verdict heuristic in the skill. |
| 2 | `validation/mobile-first` | `.claude/skills/design-create-mockup/subroutines/validation/mobile-first.md` | `design-create-mockup` | **needs analysis** | Two-viewport capture is a natural pack (render at mobile + desktop widths; return both screenshots). Mobile-first verdict logic stays skill-local. |
| 3 | `validation/visual-validation` | `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md` AND `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` | `design-create-mockup`, `design-create-components` | **promote** | Two skills already own near-duplicate copies. Core workflow is pure browser recipe (render, screenshot, diff-prep). Unifying under a shared pack removes the duplication the subroutine shape was supposed to prevent. |
| 4 | `validation/form-integration` | `.claude/skills/_shared/subroutines/validation/form-integration.md` | All skills that ship forms | **keep skill-local** | Mixed mode: structure-check static analysis + optional browser live-submit probe. Fallback path is load-bearing. Packing it would hide the fallback from callers. |
| 5 | `validation/page-speed` | `.claude/skills/_shared/subroutines/validation/page-speed.md` | Development skills | **keep skill-local** | Fallback-heavy. Browser measurement is one of several modes; the subroutine's value is the mode-selection logic. |
| 6 | `validation/build-check` | `.claude/skills/_shared/subroutines/validation/build-check.md` | Development skills | **keep skill-local** | Cross-system probe (build system + browser). Pack layer is deliberately not a generic orchestrator; this belongs outside the pack surface. |
| 7 | `research/page-section-intelligence` | `.claude/skills/arch-create-wireframe/subroutines/research/page-section-intelligence.md` | `arch-create-wireframe` | **promote** | Repeated navigate-and-extract pattern used multiple times inside one skill, each time against a different live URL. Packing the navigate+snapshot+html extraction once lets the skill focus on interpretation. Will need one generic pack with `url` and `selector` inputs. |

## References

- Pack layer architecture: `.claude/docs/browser-packs.md`
- Pack authoring guide: `.claude/docs/browser-pack-authoring.md`
- Review bar: `.claude/docs/browser-pack-review.md`
- Underlying connector:
  `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
