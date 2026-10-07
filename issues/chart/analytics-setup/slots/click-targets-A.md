# click-targets: A view (written before reading B)

HEAD 09f8b8047, 2026-10-06.

## Facts
- goal-to-gtm.md:155-190 has both payloads with the same `{{Click Element}}` cssSelector filter. The mapping picks by goal type, not by target.
- All Elements: {{Click Element}} is the innermost element clicked (event target). `a[href*=maps]` does not match a child `<svg>`. Undercount.
- Just Links: GTM listens for clicks and resolves to the nearest ancestor `<a>`, so {{Click Element}} is the link even when a child is clicked (A's understanding, needs source).

## D1
- 1a (recommended): one rule with no target kind field. Every click selector is emitted as `S, S *` (target or any descendant) on a Click - All Elements trigger. Works for links, buttons and divs alike. Fires once per physical click because GTM evaluates one Click Element per click.
- 1b: explicit target kind in the goal (link vs element). Link uses Just Links, element uses `S, S *`. Adds a field the planner must get right.
- 1c: infer link from a selector starting with `a`. Fragile (`.cta-phone` may be a link).

## D2 · Proof
- Browser test in local rendered review: load the built page with the GTM container in preview or a dataLayer listener, click the target text, a child icon and padding, assert one event each. Real GTM preview once before handoff as a pending proof.

## Risk
- `S *` widens matching. A selector that matches a large wrapper would count any click inside it. Planner selectors must target the actionable element.
- Just Links waitForTags delays navigation. All Elements does not wait; outbound link events may be lost on fast navigation unless GA4 uses beacon transport (GA4 default is beacon, needs source).
