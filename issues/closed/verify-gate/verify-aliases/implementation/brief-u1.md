# Brief U1: rewrite framework:verify scripts (plan U1, D1–D3)

## 1. Goal

Split `package.json` `framework:verify` into the two-alias shape: `framework:verify:fast` (baseline), `framework:verify:core` (everything else), `framework:verify` (guard over both, `--sequential --no-exit-on-error`).

## 2. Acceptance criteria

- `framework:verify:fast` is exactly `bun run --sequential --no-exit-on-error` followed by: `hooks:parity hooks:selftest contracts:verify hooks:typecheck hooks:typecheck:state-fixtures skills:typecheck fingerprint:typecheck lint validators:verify-secret-env validators:verify-secret-env-index`.
- `framework:verify:core` is exactly `bun run --sequential --no-exit-on-error` followed by the base `framework:verify:core` steps minus (a) every baseline name above and (b) the `hooks:verify:core` alias itself, whose members `hooks:verify-libraries hooks:verify-mojibake test:image-prop-wiring` are inlined in its former position. All `bun run X &&` joins and the `bun run --parallel --no-exit-on-error skills:typecheck fingerprint:typecheck lint` group are dissolved; base order otherwise preserved.
- `framework:verify` is exactly `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun run --sequential --no-exit-on-error framework:verify:fast framework:verify:core`.
- Every name in both lists exists as a script in `package.json`. No other script key is touched.

## 3. Read-first

- `package.json` — current `framework:verify` (~L15 in scripts), `framework:verify:core` (the long `&&` chain), `hooks:verify:core`.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — existing assertions on the script map (a later unit updates it; you only change `package.json`).
- `ponytail.md` in this skill folder.

## 4. Change list and interfaces

Owns: `package.json` only. Interfaces: `bun run framework:verify`, `bun run framework:verify:fast`, `bun run framework:verify:core`.

## 5. Do-not

- Do not edit any test or `.claude/` file — owned by other units; return a mismatch instead.
- Do not add, rename or drop scripts outside `framework:verify*` — scope is the three keys only.
- Do not keep any `&&` or `bun run <single>` chain inside the two new bodies — the whole point is per-step reporting.
- `framework:verify:core` must not contain `framework:verify:fast` or `framework:verify` (no cycles), and must not re-list baseline names covered by `hooks:verify:core`'s non-inlined members.

Reasons: brief done-criteria 1–4 depend on this exact shape; the exception is a revised brief from A.

## 6. Ordered steps (~1 file, <10 turns)

1. `bun install` in the worktree.
2. Edit the three script entries; verify every referenced name exists (`jq`/node check or `bun run <name> --help`-style existence via reading the file).
3. Run the §7 command; the traversal fix (already on HEAD) makes `contracts:verify` accept the new shape.

## 7. Commands

- `export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Note: `run-with-root-state-guard.test.ts` assertions on the script map are stale after your change and are repaired by a later unit — do not run that file and do not edit it.

## 8. Done-when, evidence, report

Commit only `package.json` (and `bun.lock` only if `bun install` actually changed it — it should not); return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
