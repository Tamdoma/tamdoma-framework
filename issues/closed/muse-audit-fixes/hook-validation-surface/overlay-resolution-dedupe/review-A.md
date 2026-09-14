# Review A: overlay-resolution-dedupe

Base: bd2ad80f48db2f5bb2c4ffe031391966875ef1e8
Reviewed head: a6578fadb (`overlay-resolution-dedupe: extract checkOverlayEntryPath, drop dead prior-log accumulation and unused import`)

## Verification evidence

- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` → 51 pass, 0 fail (rerun by A).
- `bun run hooks:parity` → 13 pass, 0 fail, exit 0 (rerun by A with AKROGON_BASE set).
- `bun run contracts:verify` → `contracts: ok`, exit 0; warnings are pre-existing `test-audit-backlink-portfolio` malformed `outputs_written`, unrelated to this leaf.
- Checksums recomputed by A: `infrastructure/handoff-resolver.ts` and `tests/handoff-resolver.test.ts` hashes in `checksums.json` match committed bytes.
- No `AREA.md` files in diff; area-file check not applicable.

## Findings against plan

- D1: `checkOverlayEntryPath` extracted with the three shared steps in order (security → missing-on-disk → verification). `resolveOverlayEntry` calls it first and keeps only the draft write + `RESOLVED`/`user_overlay` field push. `applyRemainingOverlayInputs` calls it directly; `validateRemainingOverlayEntry` deleted. One path-check implementation remains.
- D2: `resolveInRepo` removed from the `./paths` import; grep confirms no remaining reference.
- D3: `prior-log` accumulation branch deleted; `values` narrowed to `Record<string, string>`. `prior-log` was the only `string[]` producer and is never read downstream, so the narrowing is safe. Repeated `--prior-log` still accepted (last wins); missing value still throws via the generic check.
- D4: exactly one new CLI test added asserting repeated `--prior-log` exits 0; no other test edits (test file diff is +20 only).
- D5: checksums regenerated; verified above.

## Notes

- `addVerification` in `resolveOverlayEntry` now runs before the draft write/field push instead of after. Both append to independent context collections and `makeField` does not read `verificationActions`; per-entry call order is preserved, so observable report output is unchanged.
- Do-not list respected: no `ResolverReport` shape change, no message text changes, only the two owned files plus generated `checksums.json` touched.
- Report is complete with pasted evidence; no material gaps.

## Verdict

ready — no Fix findings, no Nits.

## Merge evidence (slot A)

- Rebase onto `origin/main` (3d2c2b987): conflict in generated `.claude/hooks/checksums.json` only; resolved by regenerating via `bun .claude/hooks/scripts/generate-checksums.ts` and amending. Source files applied cleanly.
- Post-rebase head: amended commit on top of 3d2c2b987.
- `AKROGON_BASE` refreshed to 3d2c2b9870c77b5b578c4bad92d54f17c8487d53.
- Checks after rebase: `hooks:parity` 13 pass/0 fail; `contracts:verify` ok (pre-existing warnings only); `test` ok; `test_changed` ok; `hooks:selftest` 1374 pass/0 fail.
