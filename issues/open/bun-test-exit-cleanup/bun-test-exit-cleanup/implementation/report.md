# Implementation report: bun-test-exit-cleanup

Base: `d96cde15e4dd56df4be5aad6db93b954631658f8` (origin/main at refresh; rebase no-op)
Head: `6bc88ee8e17ee3db28f328dd7b9acfc84861c374` — `fix: replace dead bun-test exit cleanup with afterAll`

Serial-solo run (one unit, no workers, no grants).

## Changed files

- `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — `process.on('exit')` root drain → `afterAll`; `afterAll` added to import (D1).
- `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts` — same (D1).
- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts` — same (D1).
- `.claude/hooks/tests/context-embed.test.ts` — deleted `process.on('exit', cleanup)` at :114; `afterAll(cleanup)` already covers (D2).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — deleted `process.on('exit', cleanupFixture)` (:1838, covered by `afterAll` at :2080) and `process.on('exit', cleanupRouteFixtureSkill)` (:3356); moved `setupTestDir()`/`writeRouteFixtureSkill()`/`writeBlueprintState()` inside the existing `try` and added `cleanupRouteFixtureSkill()` to the `catch` so route-fixture cleanup is armed before the first write (D3, D4).

## Proofs

### Criterion 1 — green

Command: `env TMPDIR=/tmp/bun-c1-post-1552649 bun test --isolate` on the three leaking files (head `6bc88ee8e`).
- Before listing: empty. After listing: 0 entries. Run: 34 pass 0 fail, 74.66 s.
- Log: `check c1-post: 0 implementation/check-c1-post-1794998035461-1552769.log`.
- Mechanism probe (not committed): `/tmp/bun-c1-post-1552649/probe-src/exit-probe.test.ts`, cleanup only on `process.on('exit')` → leaked `exit-probe-8L6ohX` after a green run. Log: `check c1-probe: 0 implementation/check-c1-probe-1794998040113-1634181.log`. Probe dir deleted with the scratch.
- Pre-fix counterpart (plan pass): 35 leaked roots, `check c1-pre: 0 implementation/check-c1-pre-1794997842639-1500506.log`.

### Criterion 2 — green

- `grep -nE "process\.on\(['\"]exit['\"]|beforeExit"` over the five files: no output, exit 1. Log: `check c2-grep: 1 implementation/check-c2-grep-1794998044760-1640688.log` (exit 1 = no matches; the `check` line records the code).
- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/context-embed.test.ts`: 303 pass 0 fail, 13.75 s. Log: `check c2-tests: 0 implementation/check-c2-tests-1794998058699-1640869.log`. Plus criterion 1's run for the other three files.

### Criterion 3 — green

Disposable worktree plant (reverted, never committed): `throw new Error('PLANTED THROW after first route-fixture write')` inside `writeRouteFixtureSkill()` after the first `fs.mkdirSync`.
- `env TMPDIR=/tmp/bun-c3-post-1669082 bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`: intended 1 fail (`handoff-schema-subroutine-contracts > (unnamed)`), `find <scratch> -type d -name test-route-fixture` → empty; scratch held no fixture. The `catch` arm ran `cleanupRouteFixtureSkill` before the process exited.
- Log: `check c3-post: 1 implementation/check-c3-post-1794998067170-1669087.log`. Pre-fix counterpart: `check c3-pre: 1 implementation/check-c3-pre-1794997855500-1530743.log` (also absent at exit via the incidental `afterAll`; the catch arm now registers cleanup before the write as locked).

### Verify

`akrogon verify` on `6bc88ee8e`: green (`verify leaf 6bc88ee8e17ee3db28f328dd7b9acfc84861c374: green`). Includes the `cheap` check (install, own-modules guard, `framework:verify:cheap`).

## Repo-wide grep observation (design)

`grep -rnE "process\.on\(['\"]exit['\"]|beforeExit" --include="*.test.*" .` on the leaf head: only `effort-evidence-reconcile.test.ts:566` — `process.on('exit')` inside a spawned child script run by plain `bun`, not an instance per the design. No new find for the door. Log: `check repo-grep-post: 0 implementation/check-repo-grep-post-1794998072617-1677458.log`.

## Notes

- Pitfall check: leaked roots were ≤120 K each; `rm -rf` of the full 35-root scratch <1 ms — `afterAll` hook-timeout risk does not apply.
- `akrogon status` not needed: `env_names: []`, no grants.
- Limitation: cleanup correctness rests on bun's `afterAll` semantics (fires on failing runs, does not fire when registered inside `beforeAll` — probed on bun 1.4.4 during planning). Lesson line `2026-10-15` stays; mechanism remains reachable.
- Wall times: c1-post 75 s, c1-probe ~0 s, c2-tests 14 s, c3-post ~2 s, verify ~minutes (timed by akrogon, green receipt).
- No docs affected (test-internal change only).

## check.fix round 1 (red merge ending)

Recorded command: `bun run framework:verify` (merge attempt `970d8f58`, rejected run `7a0e9268`, retry `39b716f2`, known-red exit 1 — base `2f1ce72a0d` already held a whole-green receipt, judgment `fail` per rule).
Rejected run: base `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4`, head `07c71ab3a1649e72997fae009e22291f6fca0930`. Failing output: `CONNECT cdn.shopify.com:443` under `test:remote-image`, plus two `storefront-evidence.test.ts` fails under `test:meta-content-coverage`.

Reproducing commands (rebased head, base `2f1ce72a0d`, head `07c71ab3a1`), each kept:
- `akrogon run-check --name repro-remote-image -- bun run test:remote-image` → exit 0 (`check repro-remote-image: 0 implementation/check-repro-remote-image-1795009139601-2961062.log`). The `[FAIL] no network attempts` line is `proxy-control.js`'s inner sabotage run doing its job — `proxy-control` asserts that inner exit 1 and itself exits 0 (`check repro-proxy: 0 implementation/check-repro-proxy-1795009269041-3115897.log`). B's attribution of a lane failure to remote-image is disproven: the text is present in every green run.
- `akrogon run-check --name repro-runjs -- node .claude/skills/dev-build-astro/test/remote-image/run.js` → all assertions passed (`check repro-runjs: 0 implementation/check-repro-runjs-1795009390554-3167354.log`).
- `akrogon run-check --name repro-storefront -- bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts` → 9 pass 0 fail (`check repro-storefront: 0 implementation/check-repro-storefront-1795009382007-3149029.log`).

Green rerun: every reproducing command is green on the rejected head, so per the check.fix rule no repair was needed; the verify-run failures were environmental flakes outside the leaf diff.

No code change this round; branch still `07c71ab3a1` on base `2f1ce72a0d`.

`akrogon verify` on `07c71ab3a1`: green (`verify leaf 07c71ab3a1649e72997fae009e22291f6fca0930: green`).
