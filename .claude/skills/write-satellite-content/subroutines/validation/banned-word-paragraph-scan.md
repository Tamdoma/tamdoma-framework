# Banned-Word Paragraph Scan

## Purpose

Scan generated paragraphs for banned tokens and drive deterministic rerolls.

## Procedure

1. Tokenize each paragraph using the Leaf 9-compatible tokenizer contract.
2. If no banned token is present, keep the paragraph.
3. On a banned token, reroll with seed `sha256(<page-seed>:paragraph-<N>:reroll-<M>)`.
4. Halt with `BANNED_WORD_REROLL_EXHAUSTED` when the paragraph budget is exhausted.
5. Halt with `WEAVER_REROLL_CEILING_EXCEEDED` when the run-level ceiling is exceeded.

## Output

Return clean paragraphs plus reroll counts for the manifest.
