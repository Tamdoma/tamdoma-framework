# Review A: token-gates

- Base: `20816b5b316de5a424eba23bb91363577a4fd98d`
- Reviewed head: `18ea3ad89` (diff: `37a75d2cf` implementation + `18ea3ad89` plan-artifact move; net diff touches no `issues/` files)
- Debate: `no` — no positions/rebuttal artifacts expected or present.

## Verification evidence

- `bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings only, none in touched files).
- `bun run hooks:selftest` — 1455 pass, 0 fail; includes the updated `verification-gates.test.ts` (36 pass standalone).
- `bun run test:token-contrast` — `[PASS] token-contrast fixtures verified`.
- `bun x tsc --noEmit -p tsconfig.skills.json` — 158 errors, identical count at base commit; zero in `verify-token-contrast.ts`, `contrast-core.ts`, or any touched file. Pre-existing repo condition, not a regression.
- Manual probes: legacy list-form `contrast_verified` fails `--verify` with `CONTRAST_VERIFIED_STALE`, `--stamp` replaces the whole list with a digest line, re-`--verify` passes. Directory arg resolves to `tokens.yaml`; all-missing `--verify` exits 0; `--stamp` with no file exits 1; malformed YAML exits 1.

## Criteria check

1. Blocking `token-contrast` gate registered with `phases: ["*"]`; runner extended to honor `*` in phases arrays (mirrors existing `phase` string wildcard). `--verify` enforces the full `surface_foreground` contract via `parseContrastTokens` — no duplicated contrast math. PASS.
2. `apply-change.md` instructs re-stamp on color-token edits; digest covers `theme_mode` + `primitive.colors` + `semantic.colors`; stale/missing stamp fails with `CONTRAST_VERIFIED_STALE`. Verified live. PASS.
3. `--self-test` covers missing-role fail, palette-edit-after-stamp fail, corrected pass, stamp-refuses-broken. Wired as `test:token-contrast` and appended to `framework:verify:core`. PASS.
4. `hooks:selftest`, `hooks:parity`, `contracts:verify` exit 0. `tsc -p tsconfig.skills.json` does not exit 0 at base (158 pre-existing errors); the new file contributes none. Criterion satisfied to the extent the repo allows; see N3.

## Findings

### Nits

- **N1 — malformed YAML reports a raw stack, not a HALT code.** `loadYaml` throws outside `checkContract`, so `--verify`/`--stamp` on unparseable YAML exits 1 with a `YAMLException` dump instead of `HALT: CONTRAST_SURFACE_FOREGROUND:`. The gate still fails closed and the output reaches `pending_verification_gate`; only the halt-code convention is inconsistent. Not worth a repair round.
- **N2 — flow-style `accessibility:` key produces a duplicate key on `--stamp`.** `applyStamp` matches only `^accessibility:\s*(#.*)?$`; a file written as `accessibility: {}` or `accessibility: { contrast_verified: "..." }` gets a second block appended, after which js-yaml refuses to parse the file. Nothing in the repo produces flow-style `accessibility:` (template and subroutines write block form), so the trigger is hand-edited YAML only.
- **N3 — criterion 4's `tsc` clause is unverifiable as written.** `tsconfig.skills.json` fails at base with 158 errors in unrelated files (`write-satellite-content`, `write-satellite-publish-cadence`, `integrations/_internal`). The new script type-checks clean. Recorded so the done-when report is read correctly.

### Fixes

None.

## Verdict

`nits` — implementation matches D1–D7; all blocking checks pass; no defect meets the Fix bar.

## Merge evidence (slot A)

- Rebased onto `origin/main` `6d11aaf87`; conflicts: `package.json` (upstream added `test:stem-sampling`, `test:script-execution-gate`, `test:composition-rules`, `verify-render-coverage-fixtures` — resolved by keeping upstream line + `test:token-contrast` suffix) and `learnings/LESSONS.md` same-line index conflict (both entries retained).
- Post-rebase checks: `hooks:parity` 36 pass / 0 fail; `contracts:verify` ok; `hooks:selftest` 1507 pass / 0 fail; `test:token-contrast` PASS.
- Lesson recorded from N3: `learnings/history/2026-09-13-criterion-names-red-baseline-check.md` + LESSONS.md line.
