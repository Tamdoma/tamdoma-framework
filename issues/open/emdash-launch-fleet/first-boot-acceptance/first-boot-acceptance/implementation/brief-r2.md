# Worker brief R2 — HTML entity decoder correctness

## 1. Goal

Repair two proven defects in `shared/html-entities.ts` (review-B F6): uppercase-X hexadecimal references (`&#X27;`) never decode because the regex only matches lowercase `#x`, and out-of-range numeric references throw inside `String.fromCodePoint` instead of decoding to U+FFFD per the HTML Standard. A regression test exists, is committed, and is red on head; your job is the smallest decoder fix that turns it green without touching any test.

## 2. Numbered acceptance criteria

1. `&#X27;` (uppercase X) decodes to `'` — proven through the served-page proof matching `Mila's bakery` against served HTML containing `Mila&#X27;s bakery`.
2. `&#1114112;` (above U+10FFFF) decodes to U+FFFD, never throws — proven through the same proof matching `broken \uFFFD glyph` in the same page.
3. Decode remains exactly one pass: `&amp;lt;` still decodes to `&lt;` literally, unknown references pass through unchanged, and all pre-existing tests in `served-page-proof.test.ts` stay green.

The planned test lives in `.claude/skills/dev-build-emdash/test/served-page-proof.test.ts`: `prove matches uppercase hexadecimal references and replaces out-of-range code points`. You write and edit no test: a wrong or persistently red planned test is a mismatch returned with evidence.

## 3. Read-first list

- `shared/html-entities.ts` — the whole file is ~40 lines.
- `.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` — the regression test.
- The HTML Standard's numeric-character-reference rules: uppercase X is valid hex notation; 0x00, surrogates (U+D800–U+DFFF), and values above U+10FFFF are parse errors replaced with U+FFFD.
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly one file: `shared/html-entities.ts`. Creation commit: `780107438d` (verify with `git log --oneline -1`).

1. Regex: accept uppercase X in hex references — `#x` becomes `#[xX]` in `ENTITY_PATTERN`.
2. `decodeReference`: before converting, replace with `"\uFFFD"` when the parsed code point is 0, in the surrogate range `0xD800–0xDFFF`, or above `0x10FFFF`; keep the existing NaN passthrough. Do not import any dependency. Do not implement the C1-control Windows-1252 mapping — out of scope, no test or real input needs it.
3. Everything else stays byte-identical: the single-pass contract, the named-entity table, the passthrough of unknown references.

Consumers gain the fix unchanged: `dev-build-emdash` content-update, audit scripts, migration planner. You touch none of them.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a red or wrong planned test is a mismatch returned to A. Reason: tests are locked. Exception: none.
- Do not widen the regex beyond `#[xX]` — entity syntax is fixed by the HTML Standard; over-matching would corrupt literal text. Exception: none.
- Do not add a second decode pass or re-scan output — single-pass is the locked contract. Exception: none.
- Do not implement the C1 Windows-1252 mapping or expand the named-entity table beyond what exists — YAGNI; no input in scope needs it. Exception: none.
- Do not run `git stash` in any form — shared stash across worktrees. To set work aside: WIP commit then `git reset --soft 780107438d` and one returned commit. Exception: none.
- Run every command unattended; no poll/sleep loops; re-express harness denials inside the same grant; never name env file paths on command lines. Exception: none.
- Never stop processes by command-line pattern. Exception: none.

These exclusions exist because tests are locked, the decode contract is itself the criterion, and no human answers a seat's command; the only exception ever is a revised brief from A.

## 6. Ordered steps

1. Read the file and the regression test. (criteria 1–3)
2. Apply the two edits. (criteria 1–2)
3. Run the targeted command in section 7. Expect 7 pass / 0 fail. Any red is yours or a mismatch.
4. One commit, conventional message, e.g. `fix(shared): decode uppercase hex entities and replace out-of-range references`. No test files changed by you → no `Test-Change:` trailer.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```
bun test --isolate ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts
```

through `akrogon run-check`. No other test command is yours.

## 8. Done-when, evidence and report

Done when the targeted command prints 7 pass / 0 fail. Keep output through `akrogon run-check --name r2-green -- <cmd>` and cite the printed `check r2-green: <exit> <path>` line; read back with `akrogon log <path>`; paste at most a short excerpt.

Fill in before returning:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
