# Content form caps

## Question

Q1. Which content and network checks change: C8 body h1, C9 display lines > 3, C10 meta description > 180, C11 one disclaimer sentence, C12 nav label 22 chars, C13 one body-link sentinel, C14 design_system_uniqueness, C15 "exactly/verbatim" instructions, C17 `unknownProperNoun`?

### Carries

- Operator #389 words.
- The leaf's spine records S1 display copy (`record-homepage-chain.ts` `s1-display-copy`); `display-copy.md` is its model-facing input.
- Chrome copy and content repair instructions are loaded by `write-satellite-content` prep and repair phases, not by any recorded chain stage (A, grep 2026-10-24).

## Findings

- C10 remove the upper bound in `assemble-page.ts` and `verify-network.ts`, keep non-empty, update repair text. (A,B,C)
- C11 remove the one-sentence cap, keep the verbatim `includes` and body hash. (A,B,C)
- C12 remove the 22-char cap in `_shared/libraries/chrome-copy.ts` and the `verify-network.ts` repair brief limit, keep non-blank; overflow is measured by `verify-rendered-review.ts` `measuredStateFailures`. (B,C; A after checking)
- C8 keep: repair path exists (`body_h1` finding, paragraph repair), G3 was a stale fixture. (C; A after B and C corrected #389) Remove everywhere (B).
- C9 remove (B,C). A: the cap is stated in `display-copy.md`, the S1 model-facing input, and enforced by its parser, so writer and checker agree; removing it forces a paid S1 re-record.
- C13 keep. (A,B,C)
- C14 keep, scoped as palette identity (tokens hash). (A,C) Remove (B).
- C15 keep machine and evidence literals, change only text tied to removed caps. (A,C) B also relaxes duplicate dilutor-link rejection.
- C17 keep (A): it is a repair finding guarding invented entity names, and one caller is S1's `home-display.ts`. Remove the hard rejection (B).

## Taken

A's pick under autopilot, 2026-10-24: change C10, C11 (count only) and C12; keep C8, C9, C13, C14, C15, C17. Reason: the three changed checks cost repair rounds for no visitor defect and touch no recorded stage; the kept ones guard a real defect (C8, C13, C14, C17), or their change forces a paid re-record (C9, C17's S1 caller) with no recorded failure. Rejected: B's wider removals (price, and C14/C17 guard real identity defects). Standing dissent: B on C8, C9, C14, C15 dilutor duplicates, C17.

Correction, A under autopilot, 2026-10-24T09:40Z (binding for C12 only): keep C12. Research redone: `dev-render-satellite/header-measurements.json` holds sticky header heights measured by `scripts/measure-header-offsets.ts` from the chrome harness, whose fixture labels are sized to `MAX_LABEL_LENGTH` (`test/fixture-ctx.ts`). A longer label can wrap the nav and push the header past the measured offset, hiding content under it: a visible defect, not form. The changed set is now C10 and C11 (count only). Standing dissent: B and C both proposed removing C12 before this evidence.
