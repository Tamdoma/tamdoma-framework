# Footer support hub

## Question

Q1. At launch, is the support hub an indexable minimal page, a noindex page, or a reserved route whose footer link appears with the first article? Map I5; reuse of the content-hub mapping.

### Carries

- Same carries as forks/page-plan.md; merged map issues/chart/serp-wireframing/slots/map-merged.md.

## Findings

Blind notes slots/tail-{A,B,C,D}.md, merged slots/tail-merged.md, rebuttals slots/tail-rebuttal-{B,C,D}.md (2026-11-15).

## Taken

A's pick 2026-11-15 (autopilot; S14, S15):
- At build IA writes no hub page, route, plan row, navigation entry or footer link (A,B,C,D). The page-plan nav placement field for the hub is dropped (D rebuttal 9). `footer_support_hub` stays in the role enum for the later change, under the same reader condition as `trust_credentials_page` (D rebuttal 4).
- The first article arrives through IA's existing `targeted/apply-change`, which adds the hub row, the article row and their navigation entries, then reruns the duplicate and plan checks. The footer link itself is a downstream design/dev chrome change triggered by that targeted change, not IA output (C rebuttal 1).
- National `mapping/content-hub` stays for real pillar and spoke articles planned at launch (A,B,C,D). The hub row exists only when that mapping returns at least one article row (D). The placeholder Resources branch in `kit/architecture-template-b2b.md` and `-b2c.md` and empty spoke placeholders are removed (C).
- Off route: who starts the post-launch add-an-article chain (monthly SEO). The end-to-end test in serp-wireframing includes one page added through the targeted route (D).
- Final-shape fills 2026-11-15 (slots/tail-final-check-{B,C,D}.md): no hub ships without its first article: the hub row, the article row and the footer entry are added in one targeted change and ship in the same build (B). The footer entry is IA output: the targeted change writes it in the navigation file's `## Footer Navigation` section, and design and dev render it (D; corrects the earlier "not IA output" line). `structure/url-design` Hub Pages ("`/resources` or `/blog`") takes the same at-least-one-article condition (D). C agreed.
