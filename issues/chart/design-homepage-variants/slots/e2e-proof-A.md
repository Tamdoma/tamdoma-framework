# E2E proof, slot A

## Findings
- The operator moved the test out of the lifecycle, so it proves the process design (briefs, isolation, loose instructions, motion, review), not the implemented skill files. Components and Astro build are lifecycle work.
- Isolation (Q3-A) cannot be mimicked by A building all 3 in one context. The Agent tool can start separate subagents with `model: opus`, each seeing only what it is given.
- A private Artifact can host HTML with scripts from cdn.jsdelivr.net/npm and Google Fonts, so the operator can open each variant and watch the motion. The local Chrome tool can check desktop/mobile and reduced motion.

## E1
- A (recommended): stop at 3 reviewed variants: plan → 3 isolated builds → rendered review (P1) → distinctness check with at most one repair (P2) → local Lens-style check (P3-B). The build-side motion carry becomes an implementation verification item.
- B: also take one variant through components and Astro. That is lifecycle work, which the operator excluded.

## E2
- A (recommended): A writes the plan and 3 briefs, then starts 3 separate Opus 5.5 subagents. Each gets the functional contract, its own brief, the brand facts and the copy, nothing else. A separate reviewer subagent does P1/P2.
- B: A builds all 3 itself. Cheaper, but it isn't isolated and doesn't prove Q3-A.

## E3
- A (recommended): the reviewer subagent checks function and sameness, and the operator judges quality. No baseline run of the old DNA process, since the operator already knows its outputs repeat.
- B: also run the current process on the same brief for a side-by-side comparison.

## E4
- A (recommended): the operator supplies what a real client would (palette, logo, fonts) if available. A writes a clearly labelled fictional clinic name, homepage copy and treatment list with no credentials, results or testimonials presented as real. Photos: none, or clearly marked placeholders.
- B: A invents all brand facts too.

## E5
- A (recommended): files in the session scratchpad, checked in local Chrome, published as one private Artifact gallery with the 3 variants so the operator sees the motion. The results and measurements (K4) go in the chart as evidence. Scratch files are deleted after handoff.
- B: local files only, with screenshots in the reply. Motion can't be seen.
