# Brief: drop-source-text-pins

## What

Delete the hook tests that read hook source text and match names, order or substrings, so a refactor that keeps behavior passes verify.

## Why

In #996 a behavior-preserving hook refactor failed verify on source-text assertions. These tests pin how code is written, not what it does.

## Done-criteria

1. None of the cases named in the design exists, and this leaf adds no test that reads the text of a hook `.ts` source file. Other files' source reads are outside this leaf (#996 names only these cases).
2. The implementation report lists each deleted case with either the runtime test that still catches the same harm, or the statement that it pinned source text only. (B,C)
