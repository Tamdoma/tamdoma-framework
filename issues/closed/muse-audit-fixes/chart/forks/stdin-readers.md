# Stdin readers

## Question
Q6 Is S16 dropped or kept as a corrected leaf?

### Carries
None.

## Findings
(both) hook-logger.ts readers already share parseRawHookStdin/hookStdinData; duplicate field extraction at :159/:196; error contracts differ at :182/:190/:211, one returns parsed raw after field failure. (A) gain too small for ten entry points. (B, RB3) a corrected leaf can share extraction while keeping contracts.

## Taken
Operator 2026-09-14: "6a". S16 dropped. Foreclosed: a stdin-parsing leaf under hook-validation-surface.
