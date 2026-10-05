# Brief: size-fixture-boundary

## What
Move two size tests off the real `write-batch` skill text onto a fixed-size fixture skill: `.claude/hooks/tests/slot-render-fit.test.ts:39-52` (needs the real write-batch context to cross the slot render limit) and `.claude/hooks/tests/batch-size-fit.test.ts:192` and `:332-336` (need each batch to span 2 pages and the repair to split 3 then 2). The fixture's size is chosen so the same limits and splits are hit no matter how long write-batch is.

## Why
A correct, shorter rewrite of write-batch, write-content, `_shared/libraries/humanizer-contract/INDEX.md` or `_principles/principles-write.md` can make these tests fail, and rewrite commits may not change tests. Then a valid rewrite could never merge.

## Done-criteria
1. With the write-batch text shortened enough to change the old results (counterexample on a copy, not a commit), the old tests fail and the repaired tests still pass. (C)
2. On current code the repaired tests pass, and each fails on a named break of the limit or split logic (for example the slot render limit raised so the over-limit block never fires, or the repair splitting 2 then 3).
