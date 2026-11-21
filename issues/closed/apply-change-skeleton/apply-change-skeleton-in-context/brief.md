# Brief: apply-change-skeleton-in-context

## What

The context builder (`.claude/skills/_shared/scripts/context-build.ts`) adds `/.claude/skills/_shared/subroutines/targeted/apply-change.md` as its own section whenever a selected subroutine file names that path, so every apply-change worker receives the shared Steps 1-6, the log step included, without having to Read the file. The shared skeleton gains one rule: a run that finds nothing to change still writes the standard log with no affected files and does not halt `AFFECTED_FILES_UNAVAILABLE`.

## Why

#731: 3 of 6 write-content apply-change forks on 2026-11-19 never wrote their log and ended NO_LOG. The rendered context holds only the wrapper line "thin wrapper over `_shared/.../apply-change.md`"; all 8 consumer forks made zero Read calls, so none saw "Step 6: Write the Standard Log". The same gap holds for all 11 wrapper skills. The two skip shapes were a one-pass scripted edit and a run that found nothing to change.

## Done-criteria

1. For every skill whose resolved apply-change route selects a subroutine file that names `_shared/subroutines/targeted/apply-change.md` (read from the skills' route maps, not a hand-kept list), rendering that route through `inject-context.ts` exits 0 and yields context containing the shared skeleton's "Step 6: Write the Standard Log" exactly once, under its own section title; one deliberate break (the injection removed) turns that check red. (A,B,C)
2. Rendering arch-research-keywords' route `targeted` (its apply-change file is not a wrapper) yields no shared skeleton section. (A,C)
3. The shared skeleton states that a run changing nothing writes the standard log with no affected files and returns its parent's reply format, and Step 5's `AFFECTED_FILES_UNAVAILABLE` applies only when the changed list cannot be determined, not when it is empty.
