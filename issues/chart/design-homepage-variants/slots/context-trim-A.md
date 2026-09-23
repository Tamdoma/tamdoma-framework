# Context trim, slot A

## Findings
- Batch worker bundle (inject-context.ts:170-186 with design-variant-batch batch.libraries): principles-design 2.9 KB, quickref 3.7 KB, contracts 10.3 KB, animation-strategy 16.1 KB, gsap-patterns 17.8 KB, motion-patterns 10.6 KB, variant-builder 16.6 KB, about 78 KB before the worker reads its own files. It then reads the 10.6 KB template, tokens, content and assignments. The skill's full route also loads design-dna 50.2 KB (`design-create-mockup/SKILL.md:83-93`). Batch re-sends the whole context per turn, which is why the worker is forced into two turns (`design-variant-batch/SKILL.md` Work).
- Planner runs 2 mandatory WebSearches, ~15 KB each (`subroutines/prep/variant-planner.md:55,97-99,288-289`); the whole-skill route hardcodes "trends 2025" (`phases/whole-skill-homepage-variants.md:149-150`).
- Template: head plumbing (Tailwind Play CDN, Google Fonts link, CDN resilience for GSAP/Motion) plus a body skeleton nav → hero → "[ADD SECTIONS]" → footer (`kit/pattern-mockup-template.html:8-178`). Every variant starts from it (`variant-builder.md:158-160`).
- Research, practitioner: Anthropic engineering, "Effective context engineering for AI agents" (anthropic.com/engineering, read 2026-09-23): smallest set of high-signal tokens, retrieve just in time. Anthropic Applied AI frontend-design skill post: a ~400-token aesthetics prompt, other context on demand.

## K1
- A (recommended): research is the planner's call. It searches when the business or audience is unfamiliar and records what it learned in the briefs. No fixed queries, no year.
- B: keep 2 mandatory searches, drop the year.
- C: remove research. Loses real-world grounding for unfamiliar niches.

## K2
- A (recommended): worker gets its brief, content, client facts (palette, logo, fonts with delivery notes), a short functional contract (verbatim copy, Lens-safe paths, reduced motion, accessibility, output file), and the named-avoid list. Motion reference and other references only when it asks. Target under 20 KB injected.
- B: today's bundle minus DNA and engine libraries.

## K3
- A (recommended): keep only functional head plumbing (Tailwind, font delivery, reduced-motion baseline). Drop the body skeleton. The builder composes structure freely.
- B: keep the skeleton. Every variant starts nav → hero → sections → footer, which fights the lock.
