# Report: focus-walk-identity

Mode: serial-solo (plan waves each hold one unit; A implemented, no workers).

## Changed files

- `.claude/skills/_shared/libraries/page-measure.mjs` (commit `70dde4d32`): `measureFocusOrder` now keeps walk state page-side under `Symbol.for('tamdoma.pageMeasure.focusWalk')` — `{ seen: WeakSet, prev }` installed by a setup `evalVoid`, decided by each per-Tab eval (`{ desc, verdict }`: `same` skips, `return` stops before recording, `new` records), removed by a cleanup `evalVoid` in `finally`. `EXPR_FOCUS_DESC` folded into `EXPR_FOCUS_CHECK` with identical descriptor output. The 20-press bound, `null` stop and body entry are unchanged.
- `.claude/skills/_shared/libraries/page-measure.test.ts` (commit `2de5b0d7e`, rebased from `d7e185be5`): five criterion tests, committed before product code with the `Test-Change` trailer.

No doc changed — no doc names the label-dedup rule (plan U3).

## Rebase

`fe67110ec` → `aa152acfc` (origin/main moved during the pass); test commit replayed as `2de5b0d7e`, no conflicts.

## Commands and results

| Command | Result | Log |
|---------|--------|-----|
| `bun install --frozen-lockfile --backend=copyfile` | `check bun-install: 0` | implementation/check-bun-install-1792604713267-4141220.log |
| `bun test --test-name-pattern 'focus walk '` on base `fe67110ec` (tests only) | `check focus-walk-base: 1` — T1/T2 red (label dedup stops at second "Read more"; 0 x-hosts reached), T3–T5 green | implementation/check-focus-walk-base-1792604880024-103065.log |
| Same, deliberate break bound 20→30 (reverted) | `check c3-break-raised-bound: 1` — 26 entries vs 20 | implementation/check-c3-break-raised-bound-1792604894351-113192.log |
| Same, deliberate break: key installed, never deleted (reverted) | `check c4-break-key-leak: 1` — `key: true` vs `false` | implementation/check-c4-break-key-leak-1792604999150-117258.log |
| Same, deliberate break: return stop removed (reverted) | `check c5-break-no-return-stop: 1` — 20 entries vs 2 | implementation/check-c5-break-no-return-stop-1792604903814-121617.log |
| `bun test --test-name-pattern 'focus walk '` on `70dde4d32` | `check focus-walk-criteria: 0` — 5 pass, ~4 s walks | implementation/check-focus-walk-criteria-1792605018054-140255.log |
| `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts` on `70dde4d32` | `check page-measure-suite: 0` — 21 pass | implementation/check-page-measure-suite-1792605100887-141053.log |
| `akrogon verify` on `70dde4d32` | green — `verify leaf 70dde4d3299e37e09f2e0ac9603c994f14278ea4: green` | implementation/check-cheap-1792605135893-151341.log |

## Criterion proofs

Base `aa152acfc`, head `70dde4d32`. All proofs ran the plan's command `akrogon run-check --name focus-walk-criteria -- bun test --timeout=120000 --test-name-pattern 'focus walk ' ./.claude/skills/_shared/libraries/page-measure.test.ts`.

1. Same-label controls listed once each, then body — green (test 1; red on base, `focus-walk-base` exit 1: two entries).
2. iframe and shadow host once each, later links reached — green (test 2; red on base: zero x-hosts).
3. 20-press bound — green (test 3; red under raised-bound break: 26 entries).
4. No window key, `innerHTML` unchanged — green (test 4; red under key-leak break: `key: true`).
5. Return to a visited element stops before recording — green (test 5 plus test 1's wrap; red under removed-stop break: 20 entries).

## Known limitations

- Wall time per test ~1 s of walk on this machine; full five-test run ~4 s plus one browser launch.
- Criterion 2's iframe is localhost cross-origin (two `serveStatic` ports), matching the design's boundary.
- No unverified criteria.
