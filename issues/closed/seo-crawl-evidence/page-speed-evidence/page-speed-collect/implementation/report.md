# Implementation report — page-speed-collect

## Base and head

- Prior reviewed base: `2d86010da`; prior reviewed head: `c79f9b951`.
- check.fix refresh: `git fetch` failed (HTTPS remote, no credentials in env); local `origin/main` had moved to `adee5774a`, so the branch was rebased onto it (clean, no conflicts). Handed-off base `adee5774a`, handed-off head `e3a1ff2ea`.
- AKROGON_BASE refreshed from `2d86010da` to `adee5774a` via the rebase.

## Repair (check.fix, slot A)

Input: `review-B.md` `Handed to A` = F1 only (F2 repaired by B, F3 resolved by B's green `test_changed` on `0ecdfa375`).

### F1 — CrUX 200 empty-record stored as measured

- Reproduction commit `53b042131`: one boundary test in `integrations/tests/pagespeed.test.ts` — fake fetch returns `{"record":{"collectionPeriod":{}}}` for every CrUX call; before the fix `collect` returned success and stored `measured` slots with empty `metrics`/`collection_period`. Red run: `bun test ./integrations/tests/pagespeed.test.ts --test-name-pattern "empty record"` → 1 fail (`Expected the call to throw`). Trailer cites review-B F1 / brief C4.
- Fix commit `e3a1ff2ea`: `parseCruxMeasured` requires `collectionPeriod` with valid `firstDate`/`lastDate` buckets and at least one collectable metric (LCP/INP/CLS with `p75` + 3-bin histogram); absent per-metric entries remain optional. `validateFieldSlot` in `shared.ts` requires the same of any stored `measured` field slot (non-empty metrics, `p75`+histogram numbers, dated period). Green run: `bun test ./integrations/tests/pagespeed.test.ts ./integrations/tests/seo-spider-subroutines.test.ts` → 35 pass / 0 fail / 183 asserts on `e3a1ff2ea`.

## Proof on `e3a1ff2ea`

| Check | Command | Result |
|---|---|---|
| test_changed | `akrogon run-check --name test_changed -- … bun run test:changed` | exit 0 — `implementation/check-test_changed-1791957555918-1192014.log` |
| selftest | `akrogon run-check --name selftest -- … bun run hooks:selftest` | exit 0 — `implementation/check-selftest-1791957657135-1963392.log` |
| cheap | `akrogon run-check --name cheap -- … bun run framework:verify:cheap` | exit 0 — `implementation/check-cheap-1791957724027-2116065.log` |

Done-criteria proof reuse: C1–C7 test coverage re-green at `e3a1ff2ea` (35/0 including the new F1 regression). C8 (key in `.env.example`, index green — part of `cheap`). C9 live collect evidence (`seo/mdconsultingny-com/crawls/2026-10-14T01-59-22Z-91825afd/pagespeed.json`, `recorded-run/` fixture, ingest replay `evidence/ingest-replay/findings.json`) unchanged by this repair — F1 only tightens rejection paths, no measured slot changes. C10 recorded fixtures untouched. C11 no Screaming Frog changes. C12 worktree clean.

## Changed files this pass

- `integrations/tests/pagespeed.test.ts` — F1 reproduction case only.
- `integrations/pagespeed/commands/collect.ts` — `isValidDateBucket`, tightened `parseCruxMeasured`.
- `integrations/pagespeed/shared.ts` — tightened `validateFieldSlot` measured branch.

## Known limitations / unverified criteria

- None new. PSI slots remain sequential (within ≤4 bound). Field metrics are subset-tolerant (a metric absent from a record is skipped; a record with zero collectable metrics holds).
