# Worker 1 report: var() declaration resolver in check-font-delivery.ts

Unit: font-variables / unit 1 (var-resolver)
Brief: /home/ivan/Work/infra/tamdoma/framework/issues/open/check-accuracy/font-variables/font-variables/implementation/brief-1.md
Worktree: /home/ivan/.akrogon/worktrees/framework/font-variables-u1
Commit: 5961eda0f (detached HEAD)

## Changed files and reasons

- `.claude/skills/_shared/scripts/check-font-delivery.ts` — replaced `cssFamilies`/`htmlFamilies` with a two-pass per-file resolver:
  - `collectProps(bodies)` → `Map<name, value[]>`, every `--name: value` declaration from `<style>` bodies and inline `style=` values, all declarations kept (union), trailing `!important` stripped. `@media` declarations are captured because `STYLE_BLOCK_RE` matches the whole body.
  - `resolveValue(value, props, seen, dead, touched)` recursively substitutes `var(--name[, fallback])` at real function boundaries, matching parens and splitting the name from its fallback at the first top-level comma. Declared name → concatenation of its recursively evaluated declared values; undeclared name → recursively evaluated fallback; no fallback or empty fallback → nothing plus the name recorded dead; revisited name (cycle) → nothing plus dead.
  - `scanFamilies(bodies)` per `font-family` declaration: evaluates, splits on commas, strips quotes, drops empties, generic families (`GENERIC_FAMILIES`) and CSS-wide keywords (`inherit|initial|revert|revert-layer|unset`). Surviving names feed `FONT_NOTE_STALE` exactly as before. If the evaluation leaves no part at all (not even a generic), each dead name emits `FONT_VAR_UNRESOLVED file=<basename> var=<--name>` once, in source order.
  - Header comment now lists `FONT_VAR_UNRESOLVED` among exit-1 lines. `gateEntry`, `parseNote`, the `_font-delivery.json` path and every existing line format are untouched.

No fixtures, `SELF_TEST_CASES` rows, docs or other files changed.

## Tests run

All through `akrogon run-check --name <label> -- <cmd>`.

| Label | Command | Result |
| --- | --- | --- |
| baseline-selftest (base, before edit) | `bun run test:font-inputs` | 7 rows red as expected (recordings + 5 synthetic var rows), exit 1 |
| font-inputs-selftest (final) | `bun run test:font-inputs` | 18/18 `[PASS]`, exit 0 (`run 5c0b0bff`) |
| mini-blueprint-dir | `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir .claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan` | silent, exit 0 |
| one-design-dir | `... --dir .../variant-count-proofs/cases/one-design/plan` | silent, exit 0 |
| biome-lint-file | `bunx biome check .claude/skills/_shared/scripts/check-font-delivery.ts` | no diagnostics, exit 0 |

Extra manual check on a throwaway dir (`/tmp/fdeliv-edge`, deleted after) covering: `var(--a)` where `--a`/`--b` form a cycle, a declared prop with `!important`, a declared prop holding only `inherit`, a declared prop holding only generics with a fallback present, and `var(--missing, var(--also-missing))`. Output: `--a`, `--missing`, `--also-missing` as `FONT_VAR_UNRESOLVED` in source order; no stale lines; no emission for the generic-only and wide-keyword cases.

## Known limitations

- Detection is regex-level, as before: a `font-family` value containing a literal `;` or `}` inside a string is truncated, and custom properties are matched anywhere in a style body (selector text included) rather than per rule. No selector or `font:` shorthand parsing, per brief section 5.
- Declaration resolution is union-of-declarations only, no cascade/specificity — intentional, required by criterion 3.
- Multi-value union output is a plain comma concatenation, so a family name that appears only in the inactive declaration still counts (the designed behaviour).

## Unverified criteria

None. Criteria 1–4 all verified by the commands above.
