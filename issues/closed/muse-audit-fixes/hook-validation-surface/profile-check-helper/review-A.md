# Review A: profile-check-helper

Base: `5b3e0df2229d4afe3bd9c0e20c698734b4ec91b7` · Reviewed head: `ad49e5718` · Debate: no (no positions/rebuttals expected or read).

## Diff vs plan

- `index.ts`: `runProfiledCheck` carries the gate shape in plan order (enabled skip → run → push → warnings → fatal/block-or-warn). All eight profiled sites route through it; the three unprofiled tail checks in `validateWarnings` are untouched. `getContent`, CLI block, exports untouched.
- `validation-profile.ts`: `SAFETY_BASE` = 13 keys at BLOCK in canonical order; strict/balanced/fast rebuilt by spread + quality overrides exactly per D3. Descriptions, `VALIDATOR_CATEGORIES`, cache, exports unchanged.
- `tests/validation-profile.test.ts`: new, 6 tests covering criteria 1–5 (39-severity table, canonical key order on object + spawned CLI dump, fatal-in-fast, warnings-first allowed, warnings-first blocked ordering).
- `checksums.json`: regenerated; row order shifted (generator readdir order, disclosed in report). Verified: only `index.ts`, `infrastructure/validation-profile.ts`, `tests/validation-profile.test.ts` rows changed value, and each matches `sha256sum` of the committed file.

## Behavior-preservation claims verified against live code

- `warnings` field: only `validateLogSize` returns it (`validate-log-size.ts:55`). `validate-log-route.ts` declares `warnings?` but never sets it; yaml-frontmatter's internal `warnings` never reach the top-level result. Printing warnings unconditionally in the helper is safe.
- `fatal`: only `validate-yaml-frontmatter.ts:365` produces it (schema-load). Generalizing `result.fatal ||` to all profiled checks changes nothing.
- Message strings, result ordering, disabled-check skip: identical to pre-change code (template literal → concat produces same output).

## Verification run by A

- `bun test ./.claude/hooks/tests/validation-profile.test.ts` → 6 pass, 0 fail, 142 expects.
- `TAMDOMA_VALIDATION_PROFILE` ∈ {strict, balanced, fast} CLI dump → 13 keys each, canonical order.
- `AKROGON_BASE=5b3e0df2… bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `outputs_written` warnings on test-audit-backlink-portfolio, unrelated).
- Report's selftest/typecheck claims not rerun (no code change since; evidence consistent).

## Findings

- **N1 (nit):** `runProfiledCheck`'s `run` param is typed `(filePath, content) => { allowed: boolean }` with an internal `as` cast to the full result shape, deviating from plan D1's `ProfiledCheckResult` param type. Functionally identical and arguably accepts validators without optional-field declarations, but the cast is avoidable. Non-blocking.

## Verdict

`nits` — no Fix findings; all seven acceptance criteria verified with evidence.

## Merge evidence (A)

- Rebase onto `origin/main` (`f89f77c59`): conflict in `checksums.json` only (upstream regenerated rows); resolved by regenerating after rebase per existing lesson. New head `7114570a1`.
- `AKROGON_BASE` refreshed to `f89f77c59fcc231258483aa4f3ce507ecbf685d7`.
- `bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings unchanged).
- `test_changed` (parity + contracts with AKROGON_BASE) → ok.
- `bun run hooks:selftest` → 1383 pass, 0 fail, 95 files.

## Merge evidence (A, final)

- First push rejected (remote moved); rebased onto `7ffad08ea`, checks green, second push rejected again; rebased onto `a0bc4276a` (checksums.json conflict resolved by regeneration). Final head `c9f6b5673`.
- `AKROGON_BASE=a0bc4276a38f25fe35852212463deff0d0b815c2`: `hooks:parity` 13/0, `contracts:verify` ok, `hooks:selftest` 1397 pass / 0 fail / 96 files.
- `git push origin HEAD:main` → `a0bc4276a..c9f6b5673` fast-forward.
