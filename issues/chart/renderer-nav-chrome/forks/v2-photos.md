# Does v2 ship raster photos?

## Question
Q1 · Do v2 satellites ship raster photos?
- A No. Keep SVG and text, and stop the bootstrap from emitting unused subjectless prompts.
- B Add a v2 fill step with alt text authored from image purpose, never the prompt.

### Carries
- Token-only colour lock Q34 (satellite-network-simplify).

## Findings
- v2 ships only the SVG logo, background and OG card (site-dist.ts:19,294,404). (A,B,C)
- site-dist.ts:355 still runs bootstrap and build-image-model.mjs:58,69 emits subjectless prompts. (B)
- B and C recommend A. C pitfall: photo-less sites are their own pattern.
- Research: better-than-training · W3C WAI Images Tutorial, accessed 2026-09-28 (B) · alt follows image purpose, empty for decoration.

## Taken
Operator note, 2026-09-28 (verbatim, during legacy-route-retirement round): "The photos will be created manually for now." Not yet taken. Open point for this round: are hand-made photos placed through the renderer (an input slot with purpose-based alt text), or added to the sites by hand outside the system?
