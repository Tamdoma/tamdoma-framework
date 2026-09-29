# Slot B prompt: kit-canonical-url / existing-sites

Blind, independent, read-only; write only your output file. Do NOT read `issues/chart/kit-canonical-url/forks/` or slot files other than the ones you wrote or were shown (`canonical-derivation-merged.md`, `canonical-gates-merged.md`).

## Question
Q1. Is rebuilding client sites already built from the kit in scope for this chart's leaves, or an operator step after the fix merges? What exactly happens to an existing client site on its next build through the framework workflow after the fix and the new gates merge?

### Carries (locks)
- canonical-derivation taken: "1a | 2b - add all of those opengraph modifications." One shared helper; canonical, og:url, twitter:url share it and noindex suppression in layout, SEO library example and test fixture.
- canonical-gates taken 2026-09-29: "1a | 2a | 3a | 4a". sitemap-shape gate checks all three tags per built page (indexable: equal to clean sitemap URL; noindex: none); verify-404 requires noindex and no tags; override must equal own URL on indexable pages; blocks the framework post-build workflow only.
- A leaf branch carries framework code only; it cannot edit consumer client repositories or anything under `issues/`.

## Task
Research how kit templates reach a consumer site (copied once at build, re-copied on rebuild, updated by framework update?) with file:line, and what an already-built client site experiences on its next workflow build. Same round shape (opening paragraph, question with evidence, Research lines, 1a (recommended)/1b..., Pitfalls, Challenge check, Other material forks or fog).

Write to: /home/ivan/Work/infra/tamdoma/framework/issues/chart/kit-canonical-url/slots/existing-sites-B.md
Then stop.
