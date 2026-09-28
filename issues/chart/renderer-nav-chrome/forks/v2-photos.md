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
Blind round 2026-09-28: slots/v2-photos-A/B/C.
Operator 2026-09-28 (QY): "2 - We need the gate part for the operator so that it asks the operator to input the photos for all websites in the satellite network at once. Some kind of a folder structure that the agent can create during that particular phase. This is optional of course. Just creates a small kind of warning that using images would be the best because the layouts will look different and better. But if there are no photos then the layouts might look a bit more stale, although they shouldn't with better models like Opus 5.5 (you)"
Operator 2026-09-28 (QZ): "3 - This should be completely random. We don't want any patterns. Some images should be hero backgrounds, some should be normal pictures, some should be normal background pictures, etc. This should be completely randomized and up to the agent to deise them and to create them the best as possible and put them and integrate them into the design."

- QY-O1 with a gate: one optional photo step creates drop folders for every site in the network at once, asks the operator to add photos, and warns that photos make layouts look better and more varied. The operator may skip. Photos survive rebuilds. No photo means no placeholder.
- QZ (operator's own option): an agent decides each photo's use and placement (hero background, plain picture, section background and others) per site, with no pattern across the network, and integrates it into the design.
- Settled in the round (both): unused raster prompts go. Logo, background and OG SVGs stay.
