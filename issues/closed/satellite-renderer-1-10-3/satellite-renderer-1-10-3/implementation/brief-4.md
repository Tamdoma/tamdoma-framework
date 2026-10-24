# brief-4: check-colour-allowlist.ts hero-scoped allowance (U4, wave 1)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-renderer-1-10-3-u4

## 1. Goal

Plan D7: narrow the colour allowlist so exactly the hero's fixed literals pass, and nothing else. File: `.claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts` only (self-test fixtures already committed; you implement the checker change).

## 2. Numbered acceptance criteria

1. `bun .claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts --self-test` exits 0: scoped positive passes, all 10 negatives still produce matching findings.
2. `background-color: #fff` (and `white`) is allowed ONLY on selectors containing `.hero-has-photo`.
3. On selectors containing `.hero-scrim`: `background`/`background-color` value `rgba(0,0,0,.65)` allowed, `--fg-heading`/`--fg-muted` literal `#fff`/`white` allowed (these would otherwise trip "token redefinition" or "literal colour"), `color: var(--fg-*)` passes through the existing alias branch. Any OTHER literal on `.hero-scrim` (e.g. `color: #123456`, `background: rgba(1,2,3,.5)`) still flags.
4. Function-valued colours are now inspected: `rgb()`, `rgba()`, `hsl()` etc. in a declaration value flag as literal colours UNLESS they are the `.hero-scrim` background case in (3) or a `var()`/`calc()` without literal colour arguments. (Current code skips function nodes entirely, which is why `background: rgba(1,2,3,.5)` currently produces no finding — the negative "hero scrim wrong scrim value" exists to catch exactly this.)
5. `--fg-heading:#fff` on `.hero-lede` (a hero class but not `.hero-scrim`) still flags; `#fff` on `.site-footer` still flags; `background: var(--x)` keeps passing everywhere.
6. The positive shipped-stylesheet check (the first `checkStylesheet` call in `selfTest`, running current styles.ts which does not yet emit hero rules) must keep passing — your allowance must not require the hero rules to exist.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts` — `checkStylesheet`, the declaration walker (search `valueParser`/`postcss-value-parser`), the alias branch (`--fg-` props), `NEGATIVES`/`POSITIVES` self-test tables (do not edit them — they are committed tests).
- `postcss-value-parser` node types: word/function/string/space/divider; a function node's `nodes` carry its arguments; `node.value` is the function name.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts`. Land first: none. Other waves: U1 edits styles.ts in parallel and adds `.hero-has-photo`/`.hero-scrim` rules whose literals are exactly the allowed set — keep your implementation free of any styles.ts edit.

Mechanics: where the walker inspects each declaration's value nodes, add (a) hero-selector scoping (`selector` string contains `hero-has-photo` or `hero-scrim`) and (b) function-node handling. Literal colour detection should classify: named colours, hex, and `rgb|rgba|hsl|hsla|lab|lch|oklch|oklab|color(...)` function nodes. `var()`/`calc()`/`url()` functions: recurse into `calc` arguments only if cheap, else treat non-colour functions as non-literals — the negative cases only need rgb-family classification plus var pass-through.

Normalization: accept `rgba(0,0,0,.65)` with any whitespace and `0.65` vs `.65` spelling; reject any other channel values on `.hero-scrim` background/background-color.

Keep finding messages in the existing vocabulary (`literal colour <x>`, `token redefinition outside the generated block`, `colour value must be var(--token) of a generated token`) — the negative regexes match those.

## 5. Do-not, reasons and exceptions

- Do not touch `NEGATIVES`/`POSITIVES` or any test file — they are the committed red proofs; changing them voids the proof.
- Do not widen the allowance to other selectors, other properties on `.hero-scrim`, or other rgba values — the negatives pin the scope exactly.
- Do not edit styles.ts — U1 owns it this wave.
- A test expectation you believe is wrong: return a mismatch with evidence; exception is a revised brief from A. Restated: return a mismatch instead of changing scope or interfaces; exception is a revised brief from A.

## 6. Ordered steps

1. Read the checker and locate the value walker and alias branch.
2. Implement selector-scoped allowance + function-node literal classification per section 4.
3. Run the self-test; iterate to green.
4. Commit only the script. Return the report.

Advisory size: 1 file, under 20 turns.

## 7. Commands

- `akrogon run-check --name u4-allowlist -- bun .claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts --self-test`

No other test commands; do not run `akrogon verify` or the bun suite.

## 8. Done-when, evidence and report

Self-test prints `[PASS] colour allowlist self-test` and exits 0. Commit on detached HEAD: `feat(satellite-renderer-1-10-3): allowlist hero-scoped scrim and alias literals (#371/#366)`. Cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
