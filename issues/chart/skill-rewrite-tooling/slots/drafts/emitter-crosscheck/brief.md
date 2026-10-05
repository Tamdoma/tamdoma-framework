# Brief: emitter-crosscheck

## What
Fix the dead emitter cross-check in `.claude/skills/test-verify/scripts/verify-spec-contracts.ts:141-146`. It looks for codes written as `` `META_X` `` in `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`, but that file writes them as `` `META_H1_EMPTY:${...}` `` (`:27,30`), so the set is always empty and the check never fires. After this leaf it reads the codes the emitter really writes, and it fails when it finds no code at all or when the emitter file is missing (`readOr` at `:179` today turns a missing file into a skipped check).

## Why
A rewrite of the test-verify spec could drop a declared code that the emitter still writes, and nothing would catch it. (C)

## Done-criteria
1. With an emitter that writes an undeclared code (counterexample, for example `META_H1_BOGUS:`), the old check returns no failure and the repaired check returns one naming the code.
2. With the real emitter and spec, the repaired check returns no failure, and the set of codes it read is exactly `META_H1_EMPTY` and `META_H1_DUPLICATE` (pinned as a literal list in the test).
3. An emitter text with no code, or a missing emitter file, gives a failure, not a skip. Each shown failing before the fix and passing after. (B)
