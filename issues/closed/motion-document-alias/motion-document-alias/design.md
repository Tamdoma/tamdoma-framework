# Design: motion-document-alias

## Binding decisions, verbatim

Copied from the chart `issues/chart/design-lane-runs/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Checks and proofs, Q1 (#737) (forks/checks-and-proofs.md, Taken)

A's picks under full autopilot, 2026-11-19, after merged notes, one rebuttal each and the final-shape check (slots/checks-and-proofs-{merged,rebuttal-B,rebuttal-C,final-shape,final-check-B,final-check-C}.md). Not operator words.

Q1 (#737) 1a. A binding declared `const` and initialized directly from the unbound global `document`, with neither name shadowed, counts as `document` in `unwrapQuery`. The const check reads the declaration kind (as `collectLiteralBindings` does), not Babel's `binding.constant`. `unwrapQuery` receives the constant-binding context at all four call sites, including `extractObserverContract`. Corpus cases: const alias passes; reassigned `let` fails; outer-scope alias used inside a nested function passes; the existing shadowed-parameter case stays failing. Reason: simplest rule that fixes the reported form; no authored use of window.document or globalThis.document on main (B grep). Rejected: 1b (C's standing dissent: same false failure could hit Astro and pitch callers), 1c kit rule only.

### Signposts (forks/signposts.md, Taken), applicable lines

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

Options as asked (forks/signposts.md, Question):

- 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped.
- 3a at the point the wrong state is created (the declaring skill, the producer); no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on.
- 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf.
- 6a consumer repos are read as evidence and never edited; a producer that adds a field makes its consumer fail loud with no old-shape fallback; satellite fixes apply to future plans and open cycles, live sites are not migrated.

- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: the other leaves' fork answers: path-resolution Q1 and Q2 (one-mockup-layout), path-resolution Q3 (resolver-keeps-output-path), checks-and-proofs Q2 and Q5 (fable-design-pins), checks-and-proofs Q3 (underscore-deliverable-names), checks-and-proofs Q4 (impeccable-html-captures). #737 has no seed decision

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the alias rule has one right answer, so library corpus cases prove it, red first (charting-proofs P2: the alias form returns `MOTION_HIDE_WITHOUT_DRIVER` on main). No model stage.

## Held disagreements

- not a decision, the decision stands. Against forks/checks-and-proofs.md Taken Q1 (rejected 1b). C: `window.document` and `globalThis.document` aliases would fail the same way for the Astro and pitch callers, and about ten lines cover them (slots/checks-and-proofs-rebuttal-C.md). State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (`unwrapQuery` and its four call sites, including `extractObserverContract`; the constant-binding context from `collectBindingContext`), and the library's fixture corpus.

Interfaces: `unwrapQuery` gains the binding context it needs to resolve a `const` alias; every caller passes it (B: a worker must not patch one caller). The const test reads the declaration kind, as `collectLiteralBindings` does, not Babel's `binding.constant`, which is also true for unreassigned `let` and `var` (C).

Exclusions: `window.document`, `globalThis.document`, chains, `let`/`var` aliases; any design-kit authoring rule.

State changes and consumers: the shared function also serves `dev-build-astro/scripts/verify-motion-coverage.js` and `dev-create-pitch/scripts/verify-pitch-motion-coverage.js`, which get the same rule (intended).
