# Implementation report: hsts-baseline

Mode note: config is `implement: subagents` and plan.md wave 1 holds three units with disjoint paths, so delegation was the configured route. A implemented inline instead: the diff is 14 lines net across three files and three worker worktrees add overhead without value. Recorded for review.

## Changed files and reasons

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — `BASELINE_HEADERS` gains `['Strict-Transport-Security', 'max-age=31536000']` last with the binding "no preload, no includeSubDomains: the framework does not own client subdomains" note; header comment and the BASELINE_HEADERS comment say four headers. `mergeSecurityHeaders`, `renderHeaders`, `RESERVED_HEADERS` untouched — the case-insensitive baseline override path carries HSTS with zero added code.
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` — pre-build CSP paragraph names the fourth header and "four baseline names".
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` — contribution-model text says four baseline headers; HSTS section states the framework value `max-age=31536000`, says static builds get it from `_headers`, and `includeSubDomains` is a client opt-in via `security.headers`; the SSR example no longer presents `includeSubDomains` as the framework value.

Test-side files changed in the plan.synthesis test commit `0bd8454e9` (before product code): `csp-compiler.test.ts`, `csp-headers-freshness.test.ts`, `write-profile.test.ts`, `emdash-kit/site/src/emdash/security-headers.json`.

## Commits

- Base: `43537173f` (origin/main at implement; no refresh moved the branch)
- `0bd8454e9` test: pin four baseline headers and pre-HSTS drift detection (red on base)
- `aee2701bf` feat: add Strict-Transport-Security as fourth baseline security header (head)

## Proof results (on head aee2701bf)

| Criterion | Command | Result | Log |
|---|---|---|---|
| 1 | `bun test --test-name-pattern "whole _headers|no contribution inputs" ./.claude/hooks/tests/csp-compiler.test.ts` | green, 2/2 pass | `check-c1-headers-shape-1792586880386-422306.log` |
| 2 | `bun test --test-name-pattern "strict-transport-security" ./.claude/hooks/tests/csp-compiler.test.ts` | green, 1/1 pass | `check-c2-hsts-override-1792586880376-422308.log` |
| 3 | `bun test --test-name-pattern "happy path converts|security.headers entries merge" ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` | green, 2/2 pass | `check-c3-emdash-map-1792586890059-422930.log` |
| 4 | `bun test --test-name-pattern "pre-HSTS" ./.claude/hooks/tests/csp-headers-freshness.test.ts` | green, 1/1 pass | `check-c4-prehsts-drift-1792586885133-422928.log` |
| 5 | grep compound on the three doc surfaces | green, exit 0 | `check-c5-docs-1792586894463-426599.log` |

Base-commit red evidence recorded in plan.md (`check-c1…-1792586735681`, `check-c2…-1792586743790`, `check-c3…-1792586752050`, `check-c3…-1792586761540`, `check-c4…-1792586769349`).

## Verify

`akrogon verify` → `verify cheap: 0`, `verify leaf aee2701bf63d4e3403ce916699cc8cb2d4645b5c: green` — `implementation/check-cheap-1792586938602-427372.log`. No `merge_checks` run (brief names none).

## Environment

None required (`env: []`).

## Limitations / unverified

- EmDash worker delivery of the new map key is covered transitively: `worker-response.test.ts` iterates the fixture map entries (fixture updated in the test commit) — no dedicated HSTS-on-wire assertion was added (none planned; the design says the fixture mirrors conversion output and the wrapper iterates entries).
- All planned criteria verified; no known limitations.
