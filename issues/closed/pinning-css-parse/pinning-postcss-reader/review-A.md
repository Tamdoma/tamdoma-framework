# Review A: pinning-postcss-reader

Base: `e429308afb` | Reviewed head: `8b7c83995` (2 leaf commits:
`cb10c9146` tests, `8b7c83995` product).

## Diff scope

Three files, all inside plan D10 / design leaf-architecture:

- `.claude/skills/_shared/libraries/site-design.ts` — `checkPackagePinning`
  rewritten on postcss (D1–D8 honored: per-source parse up front after the
  early returns, one parse violation per failed source with
  `reason (line L, column C)`, comment-stripped `list.comma` split,
  `walkRules` at-rule recursion, lowercased `position`/`PINNING_POSITIONS`
  compare, verdict lines and signature unchanged).
- `site-design.test.ts` + `check-site-design.test.ts` — the 9 planned
  cases, all green on head.
- No frozen renderer file, no `page-measure.mjs`, no `freeze-renderer.ts`,
  no doc page touched (plan names none; the `checkPackagePinning` signature
  and `SITE_PACKAGE_RULES` text are unchanged → no documented behavior
  changed).

## Verification evidence

- `check lib-pinning-green: 0` — 29 pass (`8b7c83995`).
- `check cli-pinning-green: 0` — 42 pass, committed fixtures included
  (`8b7c83995`).
- `akrogon verify` — `verify leaf 8b7c8399...: green`.
- `git diff --name-only base..HEAD` — the three files only.
- Live probes during review: `header::before` still throws in css-select and
  is caught per-selector; `position: sticky ! important` normalizes to
  `value "sticky"` + `important`; `<style>` `rawText` entities are not
  decoded (harmless for CSS text).

## Fixes

None.

## Nits

- **N1 — postcss refuses `<!--` / `-->` browser-comment tokens.**
  `postcss.parse` throws `CssSyntaxError` on `<!--`/`-->` wrappers that
  browsers accept (probe: `<!-- header { position: sticky } -->` →
  `Unknown word --> 1:34`). A package stylesheet carrying them becomes a
  `SITE_PACKAGE_PINNING` parse violation instead of a verdict. Deferred:
  no committed fixture uses them, and the brief explicitly asks for
  "CSS that cannot be parsed fails the check" — the strict-read outcome
  is the designed failure, only its reach is wider than a browser's.
  Promotion evidence: a real authored package (a design-prep output or a
  shipped client package) carrying `<!--`/`-->` and failing the save check.

- **N2 — `error.line ?? '?'` / `error.column ?? '?'` null-fallbacks.**
  postcss's d.ts types `line`/`column` optional; parse-time errors always
  carry them (probes: `Unclosed block` 1:1, `Unexpected }` 1:12,
  `Unclosed comment` 1:3). Deferred: display-only fallback in a message
  string; promotion evidence: a `CssSyntaxError` reaching the check with
  `line` undefined printing `(line ?, column ?)`.

## Verdict

`ready`. Every done-criterion has a green proof on the reviewed head;
criteria 1–4 land in the committed tests, criterion 5 in the committed-
fixture greens plus the restricted diff.
