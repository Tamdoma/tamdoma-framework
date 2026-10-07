# Motion coverage recognition

## Question
Q1: Does the motion verifier recognize only a declared reveal contract (plus script-type filtering), or broader click-driven drivers?

### Carries
None.

## Findings
- B C04-Q1 recommends declared reveal contract; A treats script-type filtering as a point fix and driver recognition as design.
- Round 10 exchange (2026-10-06): A view slots/motion-analysis-A.md, B blind round slots/motion-analysis-B.md, merged slots/motion-analysis-merged.md (B rebuttal F1-F3 applied), rebuttal slots/motion-analysis-rebuttal-B.md.
- #125 belongs to phase-outcomes close-rule (taken), not this fork (B).

## Taken
Operator 2026-10-06: "1a | 2a |"

Reason (operator): a narrow checker with one job, plus a real browser test of what the visitor sees.

- Common fix: scripts classified by the HTML spec before parsing (classic: absent/empty type, JS MIME labels case-insensitive, legacy `language`; plus module). Data blocks (JSON, JSON-LD, importmap, speculationrules, others) are not parsed and keep their own gates. `src` script bodies are not driver evidence. Real JS parse errors keep locations.
- Static checker scope (1a): declared `data-animate` reveals only, on both shared entry points (mockups and Astro/pitch checkers, index.js:758-763, verify-motion-coverage.js:30-32, verify-pitch-motion-coverage.js:30-32). The "hidden + transition = reveal" inference (index.js:142-145, inline hidden styles) is removed. Custom-reveal fixtures migrate. README states the scope and that undeclared motion is not statically checked.
- Rendered probes (2a) in initial rendered review via existing Blepsis/page-measure: inventory from the writer's content and requirements, independent of motion/ARIA markup; each required item maps to a rendered target and reachable state; per-item visibility covers opacity, zero scale, ancestor hiding and geometry; scroll for reveals, activate mapped controls for widgets (before/after state, aria-expanded, focus; modals open/close/focus return); fresh reduced-motion and JS-off loads. Collapsed content checked in its opened state. Unmapped or unsupported items stay unknown with a next action. Agent judges.
- Finalize records the structural result, review records behavior, both on the active set and bound to the selected revision. Complaints follow per-occurrence triage. Refine rounds keep their review exemption and do not claim probe evidence. No claim of complete page-motion coverage. Video playback probes stay separate.
- Done-criteria: font JSON beside a reveal; data-block vs executable classification; broken declared reveal fails; working and disconnected triggers; ancestor-state drawer; accordion; reduced-motion and JS-off states.

Foreclosed: ARIA-based widget exemption inside the static checker (1b); click-handler relationship analyzer (1c); manual click-through review (2b); Stopsol three-value script filter.
