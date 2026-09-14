# Review A: regex-slug-escape

Base: `2c99b787991d09c5b0e2762783c8cdae6502cfe2` — reviewed head: `7b9f75961` (single commit `regex-slug-escape: escape integration slug in import-boundary regex`).

Diff: `integrations/verify.ts` (+6/−1), `integrations/tests/slug-escape.test.ts` (+59 new). No `AREA.md` files in the diff; no area-path check required.

## Findings

None.

## Verification evidence

- **Criterion 1 (escape in place).** `escapeRegExp(value: string): string` added module-private at `verify.ts:17` (`value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`, standard MDN pattern); `assertImportBoundary` builds `new RegExp(`${escapeRegExp(integration)}/([^'\"\\n]+)`, 'g')`. Signature unchanged, `main()` unconditional, no export, no main guard — matches plan D1/D2 and brief §4.
- **Criterion 2 (production-path test).** `slug-escape.test.ts` spawns `bun <abs>/verify.ts` with `cwd` = temp repo carrying a config-only `a.b` integration (`config.yaml` + `README.md` + `secret-env.md`, no `commands`/`cli`). Three assertions present: `a.b/index` → exit 0; `axb/internal` lookalike → exit 0; `a.b/internal` → non-zero with stderr containing `integrations/a.b/internal`. Exercises registry discovery → config load → boundary scan; no mocks of the unit under test.
- **Criterion 3 (tests pass).** `bun test ./integrations/tests/slug-escape.test.ts` → 3 pass, 0 fail. `bun test ./integrations/tests/hyperframes.test.ts` → 2 pass, 0 fail.
- **Criterion 4 (fail-first).** Reproduced independently: checked out `2c99b787` `verify.ts`, ran the new test — `lookalike not matched` failed (`Expected: 0, Received: 1`), the other two passed; restored head, worktree clean. The unescaped `a.b/` pattern matches `axb/` exactly as the plan predicted.
- **Blocking checks.** `AKROGON_BASE=2c99b787… bun run hooks:parity` → 13 pass, 0 fail. `bun run contracts:verify` → `contracts: ok` (warnings on `test-audit-backlink-portfolio` `outputs_written` are pre-existing, unrelated to this diff).
- **Live surface.** Only `assertImportBoundary` interpolates `integration` into a regex; `ensureExists` path joins stay literal (plan's stated open limitation, out of scope).
- **Scope.** No changes to `registry.ts`, `config.ts`, `_runner.ts`, existing tests, or `issues/` in the worktree. No new exports or dependencies. Diff is the plan exactly.

## Notes (non-blocking)

- Plan D4 mentions `integrations: ok` on stdout for the allowed case; the brief's criterion requires only exit 0, which the test asserts. Exit 0 already implies the scan completed. Not a defect.

## Merge evidence (slot A)

- Rebased `7b9f75961` onto `origin/main` `b0160b6b9` cleanly; new head `cb07cf576`. No conflicts.
- `AKROGON_BASE` refreshed to `b0160b6b959912c7ce5ac9c1f0c413d141aa8583`.
- `bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- `test` (parity + contracts) → green.
- `test_changed` with refreshed `AKROGON_BASE` → green.
- `bun run hooks:selftest` → 1377 pass, 0 fail across 94 files.
- No advisory checks configured; no outstanding Nits to convert to lessons.

## Verdict

`ready` — all four acceptance criteria verified with concrete evidence; no Fix or Nit findings.
