# Brief: js-error-count

## What

The `javascript` emitter in `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts` adds `js_error_present` only when the `JS Error` cell parses to a number above 0, instead of whenever the cell is not empty. The one expected-emitter line in `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` that copies the old cell test is corrected (a false expectation, deleted with its reason). Observable: a page with `JS Error` 0 carries no `js_error_present` fact.

## Why

Screaming Frog writes `0` for a page with no JS error, so every row gets `js_error_present` and triage reads every page as having JS errors (#785). The test oracle mirrors the emitter, so the suite could not catch it.

## Done-criteria

1. A `javascript_all.csv` row with `JS Error` `0` yields no `js_error_present`; `2` yields it; an empty cell yields none. Shown failing on main for `0` before the fix. Proof: the leaf's own test in `bun run test:technical-page-inventory`, with expected values written as literals, not computed by the mirror.
2. On the g2b bundle (`.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full`), 0 of the 57 javascript-rendering findings carry `js_error_present`, and the full-pack comparison against the real CLI passes.
