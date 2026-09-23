# Pre-selection review, slot A

## Findings
- The assembler's per-variant checks are grep patterns (`design-create-mockup/subroutines/finalize/variant-assembler.md:126-156`). Several now hardcode design or contradict locks: Google Fonts required, "Bold aesthetic" title check, 3+ breakpoint mentions, CDN resilience for GSAP/Motion, animation-mechanism grep. The comparison table in notes is DNA-shaped (`:100-114`), and mockup notes require a Trends Applied table (`:117-124`).
- No rendered check runs on the homepage route: `validation/visual-validation.md`, `above-the-fold.md` and `mobile-first.md` exist, but only landing-variants routes two of them (`design-create-mockup/SKILL.md:180-190`). The client is the first to see the pages rendered.
- No check compares the 3 variants to each other.
- Research, practitioner: Anthropic, "Harness design for long-running application development" (anthropic.com/engineering, read 2026-09-23): a separate evaluator looking at the rendered result catches what the generator misses; evaluators can also pull designs toward one taste; extra loops cost time. Anthropic prompting-claude-opus-5-5 (read 2026-09-23): feedback naming the specific observed pattern works better than generic critique.

## P1 options
- A (recommended): functional gates only, run on the rendered pages at desktop and mobile: approved copy present (existing content-verify), brand facts used, fonts render (T4), assets and paths resolve under Lens rules, motion runs and reduced motion leaves content visible, no real contrast failures, no broken layout. Taste rules report as advisory. Grep checks that encode taste or old engines are removed.
- B: keep the grep checklist minus DNA fields.

## P2 options
- A (recommended): one separate reviewer looks at the 3 rendered pages side by side. If two read as the same page, it names the specific shared pattern, and that one variant is rebuilt once from its brief plus that note. No second loop. The reviewer judges sameness, not taste.
- B: no sameness check; trust isolated briefs. The client may see near-duplicates.
- C: repeat until distinct. Costly and pulls toward the reviewer's taste.
