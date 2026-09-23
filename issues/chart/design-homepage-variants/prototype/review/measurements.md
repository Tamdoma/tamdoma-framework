# Build measurements (K4), pre-implementation prototype

| Variant | Subagent tokens | Tool uses | Duration | Files read | Files written |
|---|---|---|---|---|---|
| v1 | 129,512 | 39 | 702.5 s | contract, brief v1, brand, copy, logo, logo-light, motion-reference (7) | index.html, styles.css, sketch.js, notes.md, logo.svg, logo-light.svg |
| v2 | 145,878 | 30 | 739.5 s | contract, brief v2, brand, copy, logo, logo-light, motion-reference (7), plus its own screenshots | index.html, styles.css, main.js, notes.md, logo-light.svg |
| v3 | 142,979 | 43 | 1,316.6 s | contract, brief v3, brand, copy, logo, logo-light, motion-reference (7), plus its own files and screenshots | index.html, styles.css, main.js, grain.svg, notes.md, logo.svg, logo-light.svg |

Notes:
- v1 did its own headless Chrome checks at 1440/800/360, plus a run with CSS scroll-timeline off. It left test files outside proof/ (shots/, v1test/, v1shots/). Its rm -rf was denied.
- v1's notice says background work was still running when it stopped. Its result may be interim.
- v2 checked 360/768/1440, no-JS, reduced motion and the forced no-animation-timeline path in headless Chrome. It left scratchpad/v2-shots/. Its delete was denied.
- v3 checked 360/768/1440, both motion paths, reduced motion, no-JS, keyboard and computed contrast in headless Chrome.
- Total build: 418,369 subagent tokens, 112 tool uses. The builds ran in parallel, so wall time is set by the slowest: 21.9 min (v3).
- Every build read only the shared 7 inputs plus its own brief. Frozen inputs were unchanged after the builds (sha256 -c).
- Reviewer (P1/P2): 174,259 tokens, 51 tool uses, 688.3 s. Headless Chrome 153 via CDP (the Chrome extension was not connected). It left rev/ and cr.py in the scratchpad. Its delete was denied.
- Repair v3r1: 202,013 tokens, 70 tool uses, 1,626.1 s. It read only its repair brief and the shared 7 inputs. It removed its own scratch folder.
- Total including the reviewer and the repair: 794,641 subagent tokens.
- Effective model and effort, from the subagent transcripts (`message.model`, `effort`): every builder, the reviewer and the repair ran claude-opus-5-5 at effort high. These are high-effort numbers.
