# Context trim

## Question
K1 · Industry research: keep the mandatory WebSearches in the planner, make them the planner's choice, or remove them?
K2 · What does each isolated variant worker load?
K3 · Does every variant still start from the shared HTML skeleton `kit/pattern-mockup-template.html`?
K4 · What proves the trim helped?
K5 · Do the always-injected design principles and blocking impeccable taste rules stay?

### Carries
- Lock (INTAKE, operator 2026-09-23): no hardcoded design; libraries and instructions stay loose.
- exploration-freedom Q3-A/Q4-A: planner writes one brief per variant, 3 variants, each in its own worker; DNA deleted.
- motion-design M1-A: motion reference loaded on demand only; the three engine libraries are replaced.
- client-fonts T3-A: fonts arrive with a delivery note, not a Google Fonts URL.
- Operator's original goal (INTAKE): "doesn't waste that many tokens while also getting great variations".

## Findings
Full round: slots/context-trim-A.md, slots/context-trim-B.md, slots/context-trim-merged.md (F22-F27 and rebuttal resolution), slots/context-trim-rebuttal-B.md.
- K4 added by B, K5 added by A from B's K3 pitfall.
- Operator E2E correction arrived during this round (INTAKE): K4 measurements apply to the in-session run.

## Taken
Operator 2026-09-23: "1a | 2a | 3a | 4a - do the prototyping yourself, or leave it for the lifecycle part | 5a |"

- K1-A: the planner researches only to fill a real gap (unfamiliar audience, business, reference) and keeps the finding and source in the brief. No fixed queries, trend counts, year or per-variant searches. Foreclosed: no research (B), mandatory searches (C).
- K2-A: each worker gets a short functional contract and its own brief injected, with readable exact paths to brand facts, font delivery notes, homepage copy, navigation, assets and any re-skin reference. Motion and other references are read on demand. The batch wrapper's two-turn/allow-list rule changes so those reads work, one unit per worker is real, each worker sees only its own brief, and the direct whole-skill route follows the same isolation. Foreclosed: planner packs everything into unit specs (B).
- K3-A: no mandatory template. Functional needs move into the injected contract, useful wiring becomes an optional example, and the fixed layout rules in `variant-builder.md:178-200` are removed. Foreclosed: required shell (B).
- K4-A: before/after injected bytes per source, plus files loaded, token/cache usage, wall time and repairs, with variation judged on rendered pages and no byte target. Operator left the placement to A. A's choice: the in-session prototype run (e2e-proof) records the files it loads, usage and time for the new process, and the implementation leaf records before/after injected bytes, because the bytes only change when the skill files change. Foreclosed: bytes plus pass/fail only (B).
- K5-A: `principles-design.md` is rewritten to cover function only: accessibility, brand fidelity, readable content, working interactions and fidelity to the selected artifact through extraction and build. Taste mandates removed. side-tab, gradient-text, ai-color-palette, overused-font and gray-on-color become advisory named-avoid hints, with rule metadata and audit expectations updated. Real contrast failures stay blocking. Reaches every design-* skill. Foreclosed: keep blocking rules with per-occurrence exceptions (B).
