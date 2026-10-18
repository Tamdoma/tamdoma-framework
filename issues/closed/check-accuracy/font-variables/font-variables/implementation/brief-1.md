# Brief 1: var() declaration resolver in check-font-delivery.ts

## 1. Goal

Implement plan decisions D1, D2, D5 for leaf `font-variables`: the font-delivery check resolves `font-family: var(--x)` through the custom property declarations in the same file, checks the union of every declaration's families, resolves nested `var()` fallbacks recursively, and emits the new finding code `FONT_VAR_UNRESOLVED` when a `var()` reference ends with no usable family. Note, local-file, license and provider checks stay unchanged.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir .claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan` exits 0 (3 recorded variants pass; variants 01 and 03 set fonts through `--font-*` custom properties).
2. `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir .claude/workflow/scripts/recordings/variant-count-proofs/cases/one-design/plan` exits 0.
3. `bun run test:font-inputs` prints `[PASS]` for every row, including `synthetic-var-nested-fallback`, `synthetic-var-undeclared-fallback`, `synthetic-var-generic-only` (pass cases), `synthetic-var-undeclared-no-fallback` (expects `FONT_VAR_UNRESOLVED file=variant-x.html var=--never-declared`), `synthetic-custom-prop-stale-inactive` (expects `FONT_NOTE_STALE file=variant-x.html family=Sneaky Sans`), and the two `variant-count-proofs/...` recording rows. All 11 pre-existing rows keep passing.
4. No change to `gateEntry`, `parseNote`, the `_font-delivery.json` path, or any existing finding line format other than adding the new `FONT_VAR_UNRESOLVED` form.

## 3. Read-first

- `.claude/skills/_shared/scripts/check-font-delivery.ts` — the whole file (~250 lines). You own it.
- `.claude/skills/_shared/scripts/fixtures/font-delivery/synthetic-var-undeclared-no-fallback/variant-x.html` — the expected `FONT_VAR_UNRESOLVED` shape.
- `.claude/skills/_shared/scripts/fixtures/font-delivery/synthetic-var-nested-fallback/variant-x.html` — nested `var()` chains + inline `style=` override.
- `.claude/skills/_shared/scripts/fixtures/font-delivery/synthetic-custom-prop-stale-inactive/variant-x.html` — `--font-heading` redeclared under `@media` to `Sneaky Sans`.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/scripts/check-font-delivery.ts` only. Fixtures and `SELF_TEST_CASES` already exist (committed at planning); do not touch them.

Replace `cssFamilies`/`htmlFamilies` with a two-pass per-file resolver:

- Pass 1: collect every declaration of every custom property `--name: value` across `<style>` block contents and inline `style=` attribute values into `Map<name, values[]>` (all declarations kept; union semantics, no cascade). Declarations inside `@media` blocks count too (the existing `STYLE_BLOCK_RE` already captures whole `<style>` bodies — regex-level, nested braces included in the match). Strip a trailing `!important` from values.
- Pass 2: for each `font-family` declaration value (same sources), evaluate: recursively substitute `var(--name[, fallback])` in one expression until no `var()` remains. Declared name → concatenate its declared values (each recursively evaluated). Undeclared name → its fallback expression (recursively evaluated); no fallback or empty fallback → contributes nothing, and record `--name` as dead. CSS-wide keywords (`inherit`, `initial`, `revert`, `revert-layer`, `unset`) contribute no family. A revisited name (cycle) contributes nothing and records dead. Parse `var(` at a real function boundary (the current value regex `[^;}]+` already keeps the whole `var(...)` expression; do not split on commas inside parens — evaluate first, then split).
- After evaluation: split on commas, strip quotes, drop empties and generic families (existing `GENERIC_FAMILIES`). Names surviving → candidates for `FONT_NOTE_STALE` exactly as today (case-insensitive note membership).
- If the evaluated `font-family` declaration yields zero family names at all (nothing usable, not even a generic): emit `FONT_VAR_UNRESOLVED file=<basename> var=<--name>` once per dead name, first-occurrence order. If any usable name remains, emit nothing for that declaration.
- Non-`var()` declarations behave exactly as before.

Signature hint (adjust freely, keep file style): `resolveValue(value: string, props: Map<string, string[]>, seen: Set<string>, dead: Set<string>): string` and `collectProps(bodies: string[]): Map<string, string[]>`.

Concurrency/file style: keep the existing regex-based extraction style, `const` arrow functions, strict types, no new imports beyond what's there.

## 5. Do-not, reasons and exceptions

- Do not edit fixtures, `SELF_TEST_CASES` rows, or any `.md` file — a planned test that is wrong or red is a mismatch returned to A, never a test fix.
- Do not add `font:` shorthand or selector parsing — the check only reads `font-family`, same as before; widening scope without a plan change is a mismatch.
- Do not model cascade/specificity/order beyond the union-of-declarations rule — the locked design says union, and criterion 3 requires the inactive declaration to still halt.
- Do not weaken `gateEntry`, note parsing, or any existing finding format.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read `check-font-delivery.ts` fully; confirm the resolver boundary is inside `checkDir`'s per-file `htmlFamilies(html)` call.
2. Implement the property collection + evaluator + per-declaration emission (criteria 1–3).
3. Run the targeted commands in section 7; all green (criteria 1–4).

Advisory size: 1 file, under ~15 turns.

## 7. Commands

- `bun run test:font-inputs` (the full self-test table; your targeted suite)
- `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir .claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan`
- `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir .claude/workflow/scripts/recordings/variant-count-proofs/cases/one-design/plan`

Keep kept output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

Commit your chunk on the detached HEAD (`fix(check-font-delivery): resolve var() families through declared custom properties`). `check-font-delivery.ts` is matched by the test-file path rule but your commit adds no `SELF_TEST_CASES` rows and changes no existing expectation; still end the commit message with a `Test-Change:` trailer for the file since it is a recorded frozen path changed since plan.synthesis: `Test-Change: .claude/skills/_shared/scripts/check-font-delivery.ts font-variables implement — resolver implementation; no expectation changed`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
