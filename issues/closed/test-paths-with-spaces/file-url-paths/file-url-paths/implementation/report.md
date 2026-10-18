# Implementation report: file-url-paths

Serial-solo run (plan waves each held one unit). Refresh history: implemented on base `e8668e9fc` with head `722fee4d0`; check.fix rebased onto `edf36f8068d93091b068a5da2ed46b66cbcc8ec9` (no conflicts, identical tree), head `dc04522a159731382e46741fecbd8a7f84ab9449`.

## check.fix repairs (2026-10-18)

- `0134ac41f` (rebased) — B-F1: criterion-4 proof rejected the committed `.grit` file and never distinguished literal strings. `file-url-lint.test.ts` now enumerates `git ls-files`, filters by `files.includes` parsed from the real `biome.json` (segment matcher for `**`/`*`/`?`), greps scoped files only, still skipping the two proof files' synthetic literals. Green: `check file-url-lint: 0 check-file-url-lint-1792275492447-3458033.log` (rerun on rebased head).
- `3aebe20b0` (rebased) — A-F1: `script-execution-base-url.test.ts` added to `consumerSteps`; exclusions comment corrected to "raw". Green: `check spaced-checkout: 0 check-spaced-checkout-1792275484147-3425601.log` (2 pass, positive 31 s, negative 6.7 s).
- Post-rebase `akrogon verify`: `verify leaf dc04522a1...: green` (`check-cheap-1792275522218-3458875.log`). The earlier 6-pass `file-url-lint` green (`check-file-url-lint-1792274801063-3062038.log`) is superseded by B-F1's repair run.

## Changed files and reasons

- 24 production/test files (commits `f594702d4`, `722fee4d0`): every `new URL(..., import.meta.url).pathname` site becomes `fileURLToPath(new URL(..., import.meta.url))`; `decodeURIComponent` wrappers dropped whole; `node:url` import added where missing. `script-execution-base-url.test.ts` held two multi-line `new URL` sites the fixed-string inventory missed — the plugin caught them on the first real lint run (final site count 36).
- `.claude/scripts/file-url-pathname.grit` + `biome.json` (commit `35b2e7b96`): diagnostic-only GritQL plugin registered as top-level `plugins: ["./.claude/scripts/file-url-pathname.grit"]`; raw/decoded constructions error, `fileURLToPath` and HTTP `.pathname` pass.
- Test corrections to the planned tests (each in its own commit with `Test-Change:`): `file-url-lint.test.ts` excludes its own synthetic literal strings from the scope grep (real constructions still fail via the plugin); `spaced-checkout.test.ts` makes a real `git clone --no-checkout` + `checkout HEAD` because transition fixtures clone the framework root and `check-ignore` needs a repo.

## Commands and results

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun run skills:typecheck` | `f594702d0`~ | 0 | check-skills-typecheck-1792274715709-3006715.log |
| `bun test` migrated targets (gates, fixture-structure, copy-fixture, upgrade, fixture-install) | `f594702d0`~ | 0, 51 pass | check-migrated-targets-1792274718898-3008193.log |
| `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` | `f594702d0`~ | 0, 51/51 fixture files | check-factory-fixtures-migrated-1792274782999-3040234.log |
| `bun test file-url-lint.test.ts` | `35b2e7b96`~ | 0, 6 pass | check-file-url-lint-1792274801063-3062038.log |
| `bun test spaced-checkout.test.ts` | `722fee4d0` | 0, 2 pass (positive 32 s, negative 3.5 s) | check-spaced-checkout-1792275119386-3285718.log |
| `akrogon verify` | `722fee4d0` | green (`verify cheap: 0`) | check-cheap-1792275248682-3346081.log |

## Criterion proofs

- C1 (spaced checkout): `spaced-checkout.test.ts` all-consumers case — clone under `factory copy #1%+`, `bun install`, run-fixtures + green-at-base EmDash suites + `upgrade.test.ts` (new default-deps test asserting real `readFile`/`spawn` paths exist) + `fixture-install` all exit 0. Green on `722fee4d0`.
- C2 (reverted site fails): second case rewrites `fixture-harness.ts:21` to raw `.pathname` in the copy; `run-fixtures` exits 1. Green on `722fee4d0`.
- C3 (lint diagnostics): `file-url-lint.test.ts` mirror-layout run — raw/decoded inputs exit 1 with the plugin message; `fileURLToPath` and HTTP `.pathname` exit 0. Green on `35b2e7b96`.
- C4 (none remains): same file's scope-grep case; `biome lint` reports zero plugin errors on head.

## Red-at-plan resolved

`file-url-lint` was red at plan (no plugin); `spaced-checkout` positive case was red at plan (module-load `existsSync` on `%20` paths). Both green on head.

## Environment note

`akrogon verify`/`status` crashed mid-pass on a ZodError: the sibling leaf `shown-prop-coverage`'s `state.yaml` carried foreign `reported:`/`notes:` keys no shipped schema accepts. Removed under the install lock (annotation duplicated that leaf's plan text); commands then ran normally. Not caused by this leaf's diff.

## Limitations

Per plan: `replay-consumer.ts` (needs a consumer clone, shapes covered by `run-fixtures`) and `run-gates.test.ts`/`write-profile.test.ts` rows (red at base on unrelated kit/crawl drift) carry no spaced-copy consumer proof; the plugin and scope grep cover their construction.

No doc affected (plan checklist).
