# Design: declared-pair-parse

## Binding decisions, verbatim

Source: `issues/chart/satellite-check-latitude/forks/declared-contrast.md`, Taken, A's picks under autopilot, 2026-10-24.

- Q1: remove the ratio throw, keep shape/parse/opaque. Reason: it halts on pairs no page renders, the exact class #388 hit. Rejected: keep (same false halt).
- Q2: keep C4. Reason: no recorded halt, it is a structural rule the session already follows, and removing it cleanly needs a `site-design.md` edit that invalidates the S3 recording (a paid re-record). Reopen as new intake on a recorded C4 halt. Rejected: remove (price, no observed failure). Standing dissent: B.
- Q3: accept the gap, recorded in the leaf brief as unproven. Reason: a declared hover/focus check halts before any page renders that state on that surface, the same false halt G7 hit; operator G8 words prefer removal. Rejected: narrow token check (adds a rule), state capture (new machinery). Standing dissent: C.
- Q4: leave it. Reason: the solver still targets the margin and the self-test sweep asserts it; the change would depend on the leaf merge for a deterministic tool that has not failed. Rejected: restore. Standing dissent: C.

Source: `forks/delivered-fixes.md`, Taken: 1a, #387 and #388 close by a pending step after `homepage-chain-recording` lands. Reason: no duplicate work and no edit to a running leaf's contract. Consequence here: this leaf does not remove C1 (`SATELLITE_CONTRAST_MARGIN`), C2 (`assertSatellitePairs` in the audit) or C3 (`renderedContrastResult` unresolved halt). Those are owned by `homepage-chain-recording`.

Source: `forks/test-pinning.md`, Taken: each leaf re-pins only its own checks' tests to function, keeps exact literals where exact propagation is the contract, and keeps every failing case for real breakage (measured below AA, corrupt evidence, wrong primary family). Rejected: a general test sweep.

Excluded here: `forks/renderer-pair-halt.md` (owned by `renderer-pair-release`), `forks/content-caps.md` (owned by `content-length-caps`).

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: no model or outside stage, no live run, no machinery. Proof is the cheapest test at the real boundary, the audit's own tests in `test-audit-satellite-network/test/`. Criterion 1 is a behavior change: its test is red on the base and green after. Criteria 2 and 3 are kept failures; existing tests that already prove them are reused when they assert the code and field, not prose. An existing test that asserts the removed throw is a false expectation, deleted or changed with its reason. Writer and checker share one rule: `design-satellite-homepage/subroutines/units/site-design.md` states no declared pair ratio today (A, checked by #388's report), so no instruction changes and no recorded S3 input changes.

## Leaf architecture

Owned surfaces: `test-audit-satellite-network/scripts/contrast-core.ts` (`validateSchemeContrast`, `parseScheme`) and the tests that pin its ratio throw.

Changed state: `parseContrastTokens` returns a model for palettes it used to reject. Consumers:
- `audit-core.ts` `readContrastTokenModel` then `checkRenderedContrast`: measures rendered text against the composited background; unaffected by declared ratios.
- `audit-core.ts` `assertSatellitePairs` (C2) still runs on main until `homepage-chain-recording` lands, and halts on its own table. Criterion 1 is proven at the parse boundary, not by a whole audited build, for that reason. This is not a `blocked-by`: the parse change is independently checkable.
- `design-create-design-system/scripts/verify-token-contrast.ts` `verifySchemePairs` (B: checks shape and opacity, not ratios). Open for the plan: confirm it does not import `validateSchemeContrast`.
- Open for the plan: any other importer of `parseContrastTokens` or `parseScheme` that relied on the ratio throw as a guarantee.

Kept: the opaque-surface throw (the composite math needs opaque surfaces), reference and colour parsing, C4 `validateStaticSemanticCarrier`, the generator's `assertSatellitePairs` in `generate-satellite-tokens.ts`.

Not proven by this leaf: hover and focus colour contrast (accepted gap, Q3); a whole audited build passing a palette with an unused low pair, which also needs C2's removal by `homepage-chain-recording`.

Concurrent work: `homepage-chain-recording` edits `audit-core.ts` and `test/run-fixtures.ts` on its branch. Rebase conflicts are expected and resolved at merge; they do not order the work.
