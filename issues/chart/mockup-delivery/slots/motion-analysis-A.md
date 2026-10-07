# motion-analysis: A view (before reading B)

Evidence HEAD 09f8b8047, motion-vocabulary/index.js:
- Purpose (README.md:1-45): framework-owned reveal vocabulary `data-animate`; constraint "do not ... hide content without a connected runtime driver and visible terminal state".
- Parse bug: index.js:76 treats every <script> as JS, incl. type="application/json" font-delivery note. HTML spec: a script is classic JS only when type is absent, empty, or a JavaScript MIME essence; "module" is a module script; anything else (application/json, importmap, speculationrules, text/template) is a data block and not executed. Filter must follow that rule (case-insensitive, trimmed), not an allowlist of three strings.
- Candidate selection is broad: any rule with opacity:0 / visibility:hidden / scale(0) whose selector mentions reveal/motion/data-animate OR has transition/animation/will-change (index.js:142-145). Drawers and accordions with a transition become reveal candidates. Native states (:hover, :focus-visible, :checked, :target, [open]) are already exempt (index.js:138-140).
- Driver recognition only inside forEach/for...of over a resolved collection (index.js:609-669); terminal only on the target compound selector (index.js:690-721).

View:
- Q1 script filter: point fix per HTML spec. No option.
- Q2 scope:
  - 1a (recommended) The verifier owns reveal motion only. Interactive disclosure (drawer, accordion, menu, tabs, modal) is recognized by its accessible state contract and left out of reveal candidacy: native <details>/[open], `hidden` attribute, or a control with aria-expanded + aria-controls pointing at the hidden element (WAI-ARIA APG disclosure pattern). Parent-state selectors keyed on that state count as terminal. Content hidden with no reveal and no disclosure contract stays a finding.
  - 1b Extend the static analyzer to recognize any single-element classList toggle and any ancestor-state class. Cost: unbounded JS pattern-matching; every new coding style is a new false positive or a missed driver.
  - 1c Rendered check: click every control and observe. Cost: new runtime harness inside finalize; heavier than the problem.
- Remaining false positives follow accepted-residue triage per occurrence (orchestrator reports, operator decides).
