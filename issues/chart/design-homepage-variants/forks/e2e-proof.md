# E2E proof

## Question
Operator 2026-09-23: "let's not do the 3 test variations inside of the lifecycle. I'm using different models for the buildout. I'll give it to you here, so you can mimic it, because I'm using you as the model (Claude Opus 5.5)."

E1 · How far does the in-session test go: 3 reviewed variants, or also one variant through components and an Astro build?
E2 · How are the 3 builds isolated in-session?
E3 · Who judges the result, and is there a baseline run of the current process?
E4 · What input is the operator supplying, and what does A create for the synthetic clinic?
E5 · Where do the variants live so the operator can see the motion, and what happens to them afterwards?
E6 · Which browsers form the floor, and what does the prototype cover?

### Carries
- INTAKE mid-turn addition: medical aesthetics company, injectables and lasers; exploration-freedom Q4-A: 3 variants.
- B D4 (slots/map-rebuttal-B.md), kept parts: synthetic company clearly labelled, no invented credentials, testimonials or treatment results.
- motion-design M2/M4 and B M5: motion exercised in a browser; agreed browser floor.
- client-fonts T4: fonts actually render.
- context-trim K4-A: the in-session run records files loaded, usage and wall time.
- pre-selection-review P1-A/P2-A/P3-B: rendered functional review, one distinctness repair, local Lens simulation.

## Findings
Full round: slots/e2e-proof-A.md, slots/e2e-proof-B.md, slots/e2e-proof-merged.md (F33-F36 and rebuttal resolution), slots/e2e-proof-rebuttal-B.md.
- E6 added by B: no browser floor was ever named in motion-design M4 or pre-selection P1.

## Taken
Operator 2026-09-23: "1a | 2a - you do it without the lifecycle (other models are involved there) | 3a | 4b | 5a | 6a"

- E1-A: the test stops at 3 isolated, reviewed, interactive variants shown to the operator, named "in-session variant-process proof". Components, Astro, lifecycle wiring and real Lens serving are listed as untested and move to implementation verification. No framework files change. Foreclosed: scratch Astro build (B).
- E2-A: A runs it outside the lifecycle (operator: other models run the lifecycle). A writes the plan and 3 briefs, freezes the shared input pack, starts 3 fresh non-fork Opus subagents (each gets the functional contract, its own brief, the shared facts and copy, its own output folder), and a 4th fresh reviewer subagent with browser access runs P1/P2 with at most one repair. Model requested and resolved is recorded. Foreclosed: A builds all 3 (B).
- E3-A: reviewer checks function and sameness, operator judges quality and picks a direction. No old-process baseline, no "better than before" claim. Files loaded, usage (or "unavailable") and wall time recorded (K4). Foreclosed: baseline arm (B).
- E4-B: the operator delegates the whole input pack to A: clearly fictional clinic name, logo, palette, fonts, homepage copy, navigation and imagery with source notes. Still no clinician credentials, patient quotes, before/after results or medical promises; booking is demo only. Accepted limit: this tests a model-authored brief, not fidelity to a real client packet. Foreclosed: operator-supplied packet (A).
- E5-A: scratchpad files checked in local Chrome under a clinic sub-path with the Lens review CSP, loading the real widget scripts if possible, else an overlay labelled "overlay-only, widget contract untested". Then one private Artifact with a chooser. Input pack, briefs, tested HTML, hashes, review notes and measurements stay with the chart until handoff; helpers are deleted. Foreclosed: synthetic Lens project (B).
- E6-A: production floor is current stable Chrome, Edge, Firefox and Safari (macOS and iOS). The prototype is a Chrome-only exception and reports as passing its limited scope. Human-only prerequisite: the operator names who tests real Safari and on what environment before implementation handoff. Tested versions are recorded. Foreclosed: Playwright engines in the prototype (B).

## Correction
Operator 2026-09-23, after the pre-implementation run had started: "Why are you doing this before the actual work on the framework? I thought that we were gonna do the testing when the framework updates have been merged through the lifecycle. The only thing that I wanted to say was that I didnt want the lifecycle itself to do the E to E testing, but the actual framework process. This is okay now. Don't stop it. I'm just telling you what I wanted."

- The E2E runs after the framework changes merge through the lifecycle. It runs the updated framework process itself (shared planner, 3 isolated workers, shared review), started in-session by A, not as a lifecycle phase. E1-E6 apply to that post-merge run.
- The run started on 2026-09-23 before implementation is a prototype. It is kept as a measurement: it tests the contract and brief shape with hand-written briefs, not the framework. Its evidence stays in this chart, labelled "pre-implementation prototype".
- The post-merge E2E does not block handoff. It is the acceptance check after merge.

## Prototype evidence (2026-09-23)
Files: prototype/ (input pack, briefs, tested variants, review/review.md, review/measurements.md, hashes). Chooser: https://claude.ai/artifact/374LZTepSwkkhHvqCP4tXH (private).

- P1: v1, v2 and v3 pass all 11 functional checks in headless Chrome 153. Firefox, Safari and Edge were not run. The Lens widget scripts load under the review CSP but only start with a review token, so the widget is "overlay-only, widget contract untested".
- P2: type, colour, imagery and motion differ across all 3. Structure does not: v3 reused v1's section order and layouts and v2's step and closing layouts. All 3 share the FAQ style and header. This happened with full build isolation, so the cause is loose structure in the brief, not leakage. The one repair (briefs/v3-r1.md: new section order plus named banned layouts) produced v3r1. The reviewer did not re-check v3r1.
- Finding for implementation: the planner must give each variant a different section order and name the layouts to avoid, not only a different look.
- Cost: builds 129.5k, 145.9k and 143.0k tokens, the reviewer 174.3k, the repair 202.0k. Total 794.6k. Wall time was 21.9 min for the parallel builds, 11.5 min for the review and 27.1 min for the repair. Every builder also ran its own headless Chrome checks, and the reviewer then repeated them.
- Finding for implementation: builder self-testing duplicates the shared review and is the largest avoidable cost.

## Correction 2 (browsers)
Operator 2026-09-23: "don't worry about the browsers, we're gonna be fixing it anyways. Just finish the testing and give me the results, so we can kick off the build"

- The E6-A human-only prerequisite (naming a real-Safari tester) is dropped. It no longer blocks handoff. Browser gaps found later are fixed as they come.

## Correction 3 (post-merge E2E removed)
Operator 2026-09-23: "keep fable review, but remove the tests, forget about lens for now". Clarified by choice: remove the post-merge E2E only, and Lens testing only.

- The post-merge E2E (E1-E6 and Correction) is removed. The prototype evidence above is the only in-session run. Implementation leaves keep their own verification.

## Operator verdict on the prototype
Operator 2026-09-23: "All of those are pretty bad designs, but there has been no guidance, so I suppose that's okay?" Then, after the design-quality fork was proposed: "Yeah, that's fine, there was no real input inside. So that's fine. And no images."

- The weak quality is put down to the synthetic input and the lack of images. No design-quality fork is opened.
