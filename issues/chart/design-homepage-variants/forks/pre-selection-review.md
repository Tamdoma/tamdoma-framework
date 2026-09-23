# Pre-selection review

## Question
P1 · Which checks must the 3 variants pass before they are published to Lens?
P2 · Is there a check that the 3 variants are actually different, and what happens when two look alike?
P3 · What is checked on the live Lens host after upload?

### Carries
- Lock (INTAKE, operator 2026-09-23): no hardcoded design; libraries and instructions stay loose.
- motion-design M2 addition: every variant always goes to the client through Lens; motion must play there and must not block the annotation widget.
- client-fonts T4-A: missing font rights stop the run before variants are shown.
- context-trim K5-A: impeccable taste rules are advisory; real contrast failures block.
- Blueprint order today: mockups → mockups-content-verify → mockups-impeccable-audit → lens-client-review (`.claude/workspaces/website/blueprints/local-business-website.md:67-75,485-487`).

## Findings
Full round: slots/pre-selection-review-A.md, slots/pre-selection-review-B.md, slots/pre-selection-review-merged.md (F28-F32 and rebuttal resolution), slots/pre-selection-review-rebuttal-B.md.
- P3 added by B.

## Taken
Operator 2026-09-23: "1a | 2a | 3b"

- P1-A: content verify, file count and the structural motion-coverage CLI stay. The existing impeccable audit phase becomes the rendered functional review of all 3 variants at desktop and mobile on the agreed browser floor: copy visible, brand facts used, fonts rendered, assets loaded, readable layout, real contrast, keyboard/touch and CTAs working, signature motion running, reduced motion and failed JS leaving content visible. Taste rules report as advisory. Taste and engine greps are removed. No browser means missing evidence, never a pass. Evidence is tied to the tested files by the publish.json hashes. Foreclosed: split ownership (B), source checks only (C).
- P2-A: the same reviewer compares the 3 rendered pages and briefs on structure, type, color use, imagery and motion and names concrete overlaps. A converged variant gets one revised brief and one isolated rebuild with the named overlap, never sibling HTML, then a recheck. Persistent convergence stops for the operator. No thresholds or quotas. Client colors, fonts and re-skin structure are legitimate overlap. Foreclosed: advisory only (B), loop until distinct (C).
- P3-B: no served smoke test on the live Lens host. Lens behavior is checked locally in an environment that mimics the Lens prefix and widget, and the connector's existing gallery identity check is trusted after upload. Accepted limit: real Lens CSP and widget behavior are not proven before the client sees the variants. Foreclosed: post-upload served smoke test (A).

## Correction (Lens testing dropped)
Operator 2026-09-23: "keep fable review, but remove the tests, forget about lens for now". Clarified by choice: "Lens testing only". Then: "I meant, lens testing only".

- P3-B's local Lens simulation (mimicked Lens prefix and widget) is removed. No Lens-specific check runs before or after upload. Variants still go to the client through Lens, and the Lens-safe output rules stay (relative paths, allowed file types, no custom cursor, scroll lock or preloader).
- P1-A and P2-A are unchanged.
