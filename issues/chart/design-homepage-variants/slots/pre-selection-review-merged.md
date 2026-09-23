# Pre-selection review, merged (A + B)

## Findings
- F28 The assembler's per-variant checks are greps (`design-create-mockup/subroutines/finalize/variant-assembler.md:126-156`). Several encode taste or old engines (Google Fonts URL, "bold aesthetic" title, 3 breakpoint mentions, GSAP/Motion CDN guards), and missing variants are only documented (`:79-86`). Notes carry a DNA comparison table and a Trends Applied table (`:99-124`). (both)
- F29 Browser evidence exists in one place: the impeccable audit captures desktop/mobile (`test-audit-design-impeccable/SKILL.md:102-110`), but it judges rule findings, not interactions. The validation subroutines exist but no website route runs them (`design-create-mockup/SKILL.md:176-190`), and the landing validators accept a static fallback (`validation/above-the-fold.md:18,28-50`, `mobile-first.md:18,28-50`). (B, corrects A's "no rendered check")
- F30 Content verify proves the approved text is present in the HTML, not that it is visible on screen (`test-verify/subroutines/verify/mockup-content-coverage.md:35-50`, `mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts:7-16`). (B)
- F31 Nothing compares the 3 variants to each other. "No same pattern twice" in visual-validation is within one page (`validation/visual-validation.md:100`). (both)
- F32 Lens publish uploads, ensures the link and checks only the gallery title and links (`dev-lens-connector/subroutines/connectors/publish.md:57-91`). Nothing proves each served variant works with the widget and the Lens CSP. The review link is reused, so a new upload is visible to link holders at once (`:73`). (B)

## Research
- Practitioner, Prithvi Rajasekaran, Anthropic, "Harness design for long-running application development" (read 2026-09-23): a separate evaluator using the running page catches what self-review misses. Evaluator wording can pull designs together, and long loops cost time and sometimes make designs worse. (both)
- Primary, Anthropic prompting-claude-opus-5-5 (read 2026-09-23): feedback naming the specific observed pattern works. (A)
- Primary, Playwright screenshots docs (read 2026-09-23): a full-page capture is visual evidence, not an interaction test. (B)

## P1 · Checks before Lens
- A (recommended, both): content verify and file-count checks stay. The existing impeccable audit phase becomes the rendered functional review of all 3 at desktop and mobile: copy visible, brand facts used, fonts actually rendered, assets loaded, readable layout, real contrast, keyboard/touch and CTAs working, signature motion running, reduced motion and failed JS leaving content visible. Taste rules report as advisory (K5). Taste and engine greps are removed. No browser means missing evidence, never a pass.
- B: the assembler owns browser review and the audit stays taste-only. Splits the evidence.
- C: source checks only, and the client finds rendered defects.

## P2 · Are the 3 actually different?
- A (recommended, both): the same reviewer compares the 3 rendered pages and their briefs on structure, type, color use, imagery and motion, and names concrete pairwise overlaps. If two converge, the planner revises that one brief, and the variant is rebuilt once in its own worker with its brief and the named overlap, never sibling HTML. Recheck. If they still converge, stop and ask the operator. No thresholds or quotas. Client colors, fonts and re-skin structure are legitimate overlap.
- B: advisory comparison only, the operator decides whether to repair.
- C: loop until distinct. Costly and pulls toward the reviewer's taste.

## P3 · Check on the live Lens host (new, B)
- A (recommended, B): after upload, smoke-test all 3 served variants before calling them ready to share: fonts, assets, signature motion and the annotation controls under the real Lens host. A failure means repair, republish, recheck.
- B: test locally with a simulated Lens environment and trust the gallery check. It can't prove Lens's real serving or widget behavior.
- Pitfall: the reused link shows new uploads immediately. If the client must never see an unchecked upload, that needs a staging step the connector doesn't have today.

## Rebuttal resolution (slots/pre-selection-review-rebuttal-B.md)
- D1 accepted: the assembler also runs a mandatory structural motion-coverage CLI (`variant-assembler.md:128-134`). It stays. Only taste and engine greps go.
- D2 accepted: signature-motion review runs on the agreed browser floor (M4), not only Chrome at two viewports.
- D3 accepted: review evidence is tied to the tested files through the existing publish.json hashes (`publish.md:81-85`). Changed files need fresh evidence before readiness.
