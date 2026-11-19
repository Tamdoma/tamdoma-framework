# Final check 2 B: mockup-content-evidence (#708)

Checked 2026-11-19 at HEAD 682e96b9e.

- X1 ([c2] item 2 refusal, small trap). The rule "an `applied_content` entry that pairs a rendered path with a non-rendered path is the mockup shape" holds only while no built-site round touches an `.html` source. Today that is true by instruction, not by code: "paths name Astro source owners only, never `dist/`" (`dev-build-astro/subroutines/targeted/apply-site-annotations.md:75`). A built-site content edit that touches a static `.html` file would halt asking for `--content-dir`. It fails loud, so I do not ask for a change. The leaf should name it as a known limit beside the other three.

Checked and found sound:
- The only producers of `edit_evidence` are the mockup refine and `apply-site-annotations.md` (grep today), so the two shapes cover every producer.
- `integrations/tests/lens-verify-closures.test.ts` uses `final.html` alone in its fixtures (`:15-21,58,209`), so the per-root rule and the new halt do not break its existing cases.

No other defect.
