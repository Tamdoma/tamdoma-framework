# Declared contrast layer in the audit

## Question

Q1. C16 `test-audit-satellite-network/scripts/contrast-core.ts` `validateSchemeContrast` (called by `parseScheme` from `audit-core.ts` `readContrastTokenModel`) halts when any declared surface x role pair is under 4.5, used or not. Remove the ratio throw?
Q2. C4 `validateStaticSemanticCarrier` / `assertStaticContrastCarrier`: every text element needs exactly one `bg-surface-*` and one `text-role-*` class. Remove or keep?
Q3. R1: once the pair table is gone, hover and focus colours are not measured. Accept the gap, or add a narrow hover/focus token check?
Q4. The generator's real CLI guard uses the shared `checkSatellitePairs`, which the leaf branch de-margined. Restore the margin?

### Carries

- Operator #389: "only fail when something real breaks ... Do not constrain the LLM so tightly it cannot breathe."
- Operator G8 relay: "resolved on this branch by removing brittle checks, not by adding rules".
- Standing design: a change to a model-facing input (instructions) invalidates recordings of the stages it feeds; the leaf's spine records S3 per-site-homepage-design from `site-design.md`.

## Findings

- Q1 remove the ratio throw, keep shape, reference, colour-parse and opaque-surface checks (the measurement math needs opaque surfaces). (A,B,C) It survives the leaf's C2 removal (C verified on the leaf).
- Q2 remove (A map, B): once C16 and C5 lose ratios, C4 proves class presence only. Keep (C): only static guard on unsampled pages, no G1-G8 halt attributed to it, and its rule lives in `design-satellite-homepage/subroutines/units/site-design.md`, so a clean removal edits an S3 model-facing input and forces a paid re-record.
- Q3 accept (A,B); narrow check at WCAG minimums (C), citing G7's hover 1.0 and focus 1.37. The watch's G7 analysis says those pairs were on `surface.elevated` where no visitor saw them.
- Q4 restore (C): the real CLI path guard is `assertSatellitePairs` at write. Leave (B): the solver targets the margin, so output keeps it. The line exists only on the leaf branch.
- Tier: better-than-training, main `9586d0127` and leaf `6eab20dae` read 2026-10-24.

## Taken

A's picks under autopilot, 2026-10-24:
- Q1: remove the ratio throw, keep shape/parse/opaque. Reason: it halts on pairs no page renders, the exact class #388 hit. Rejected: keep (same false halt).
- Q2: keep C4. Reason: no recorded halt, it is a structural rule the session already follows, and removing it cleanly needs a `site-design.md` edit that invalidates the S3 recording (a paid re-record). Reopen as new intake on a recorded C4 halt. Rejected: remove (price, no observed failure). Standing dissent: B. A changed from its own map after C's evidence.
- Q3: accept the gap, recorded in the leaf brief as unproven. Reason: a declared hover/focus check halts before any page renders that state on that surface, the same false halt G7 hit; operator G8 words prefer removal. Rejected: narrow token check (adds a rule), state capture (new machinery). Standing dissent: C.
- Q4: leave it. Reason: the solver still targets the margin and the self-test sweep asserts it; the change would depend on the leaf merge for a deterministic tool that has not failed. Rejected: restore (small value, adds an ordering dependency). Standing dissent: C.
