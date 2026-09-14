# Implementation report: regex-slug-escape

One worker, one brief; B ran the full suite and final verification.

## Acceptance criteria results

1. **Escaped slug in the boundary regex.** `integrations/verify.ts` gained a module-private `escapeRegExp(value: string): string` (`value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`); `assertImportBoundary` now builds `new RegExp(`${escapeRegExp(integration)}/([^'\"\\n]+)`, 'g')`. No export, no main guard (plan D2).
2. **Production-path test.** `integrations/tests/slug-escape.test.ts` (new) spawns `bun verify.ts` with `cwd` = a temp repo carrying a config-only `a.b` integration, and asserts: `integrations/a.b/index` import → exit 0; `integrations/axb/internal` lookalike → exit 0; `integrations/a.b/internal` → non-zero with stderr naming the path.
3. **`hyperframes.test.ts` and `contracts:verify` pass** — evidence below.
4. **`hooks:parity` and `contracts:verify` pass** — evidence below.

## Fail-first evidence

Test written before the fix. Against the unescaped `verify.ts`: `slug escape > lookalike not matched` failed (`Expected: 0, Received: 1`) — the unescaped `a.b/` pattern matched `axb/`. After the fix: 3 pass, 0 fail.

## Command evidence (B, final)

- `bun run test:integrations` → 266 pass, 0 fail across 12 files (includes the 3 new slug-escape cases)
- `AKROGON_BASE=2c99b787… bun run hooks:parity` → 13 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio `outputs_written`)

## Deviations / notes for review

None. Diff is the plan exactly: one helper, one call-site change, one new test file.

## Known limitations

The escape covers the boundary regex only; a metacharacter slug still flows raw into `ensureExists` path joins (literal, harmless). Slug grammar remains out of scope per design.

Changed files and reasons: `integrations/verify.ts` (escapeRegExp helper + call site), `integrations/tests/slug-escape.test.ts` (new production-path test).
Tests run: commands above, all green; red/green evidence recorded.
Known limitations: see above.
Unverified criteria: none.
