# Implementation report: favicon-audit

## Base and head

- Base: `6b835b104` (origin/main after refresh; branch rebased from `adee5774a`, no conflicts)
- Head: `14b0e857a`

## Commits

| commit | what |
|--------|------|
| b624810a5 | test: planned red coverage — faviconize fixtures, ledger archival, network_root handoffs, all criterion cases (Test-Change trailers per touched file) |
| de4048039 | feat: verifyFavicon per-site check, held-set network scan, FAVICON_* halts before minSites skip, payload schema 3.2.0 + favicon field, network_root required in comparison mode, auditContract refuses 0.3.0 ledgers there, render-sites/verify-rendered-review pass full held set |
| cd59d9caa | fix: hooks:typecheck could not see exports-map-only `fontkitten` or the `.mjs` wildcard declarations after audit-core imported the render chain — `paths` mapping + ambient.d.ts include in tsconfig.hooks.json; `PayloadFavicon` moved below `Payload` (verify-satellite-vocabulary-enums matches `interface Payload` lazily); owner-table pin for the new allOf/1 conditional enum |
| 14b0e857a | docs: five FAVICON_* rows in kit/quickref.md halt table (plan-named doc) |

## Commands and results (this head)

| command | commit | result |
|---------|--------|--------|
| `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | pre-rebase + inside verify on cd59d9caa | 147 pass / 0 fail |
| `bun test ./.claude/skills/dev-render-satellite/test/` | pre-rebase (164 pass) + inside verify (0 fail, 131.67s) | pass |
| `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` | pre-rebase + test:satellite-fixture-network inside verify | RENDERED_PAIRS PASS, CONTRACT/BOUNDARY/NEGATIVE/POOLS PASS |
| `bun run test:satellite-vocabulary-enums` | post-fix | ENUM_CHECK PASS files=20 enums=77 |
| `bun run hooks:typecheck` | post-fix | clean |
| `akrogon run-check --name verify -- <flock install + guard + framework:verify>` | cd59d9caa | green, 0 `(fail)`, ~10.5 min wall |

## Criterion → proof on this head

1. c1 render runner + spine: `test:render-satellite` and `test:satellite-fixture-network` lanes green in verify (payloads carry `favicon` triples; rendered-pairs asserts schema 3.2.0).
2. c2–c8: all new `run-fixtures.ts` cases pass (MARK_SHARED, HASH_SHARED, RECORD_MISSING incl. 3.0.0 payload, PAYLOAD_MISSING, RECORD_MISMATCH branches, STALE_PAYLOAD_DETECTED on record-only edit, archived exclusion, network_root required/resolved, two-site and below-minSites).
3. c9: `AUDIT_CONTRACT_REFUSED` case green.

## Comparison record history

- `implementation/compare-verify-emdash-kit.yaml` (head `948781f0e`, base `adee5774a`): `test:emdash-kit` cold-install beforeEach timeout — known-red, confirmed by `base-5f338329….log`. That phase move (plan.synthesis → implement) consumed it. On the refreshed head the same unit passed inside verify; record is stale-head and not reused.

## Known limitations

- A record consistently forged across letter/mark_id/recipe/PNG is outside the check (design-preserved).
- PAYLOAD vs RECORD missing precedence across sites is config order.

## Unverified criteria

None.
