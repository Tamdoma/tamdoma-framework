# Review A: topic-stock-contract (check.review)

- Base: `8fcfb0dfcfe4d800184785724101a40a78a4e246`
- Reviewed head: `bc53af766a434ab67515f04ac6355753db6a5502`
- Verdict: **fix**

## Evidence

- Diff read in full against plan D1–D11, brief criteria 1–5 and design B2–B6, B11, B12, exclusions and the shortage pick 1a.
- Criterion tests on the reviewed head (report, run by A at implement): `topic-ownership.test.ts` 17 pass, `topic-ownership-absent.test.ts` 1 pass, `build-pools.test.ts -t "thin topic groups"` 1 pass. Suites: anatomy 27/0, provider-discovery 164/0, network-plan 275/0. `akrogon verify` green on `bc53af766a`. No check reran here: no code change and no missing evidence.
- Binding hash agrees with the frozen bytes: the build writes every pool file with `stableJsonForHash` (`build-pools.ts:1188`) and binds with `sha256(stableJsonForHash(body))` of the same staged bodies. The test computes the binding from the written file bytes (`topic-ownership.test.ts:195`).
- `pools/topic-ownership.json` inside `pools/`: `network-plan.ts:191` `poolHashes` hashes it, which the design intends. `runCheck` iterates only expected files (`build-pools.ts:913`), so an extra file does not fail `--check`. No other script walks `pools/`.
- The `assertPoolSize` key rename (`pool_size`/`required` → `need`/`have`) has no code consumer. A grep finds `pool_size` only in unrelated `PROVIDER_POOL_TOO_SMALL` and persona halts.
- Test-Change trailer on `442bef62ea` names `build-pools.test.ts` and adds one expected line. No existing expectation was removed.
- No AREA.md in the diff. No lesson lines touched. No grant, no paid activity.

## Fixes

### F1 Anatomy process doc names detail keys the leaf removed

- Where: `.claude/skills/arch-differentiate-satellite-anatomy/process.md:39`, the `PAGE_RECORD_POOL_TOO_SMALL` row: "detail carries site_id, page_kind, pool_size, required."
- Source: a real anatomy or pool-build run whose site cannot fill a record draw throws `PAGE_RECORD_POOL_TOO_SMALL` from `assertPoolSize` (`generate-sitemap.ts:363`). The agent handling the stop reads this process table.
- Consequence today: since this leaf, the details carry `need` and `have` (`generate-sitemap.ts:363`), not `pool_size` and `required`. The documented contract for the refusal criterion 4 changes is wrong. The plan's doc list ("No other agent or human doc is affected") missed it.
- Hits: criteria 4 and 5 (the refusal's site, page kind, need and have fields) and the implement rule that any doc the diff makes stale is updated.
- Fix: change the row to "detail carries site_id, page_kind, need, have." This matches the two rows below it.

## Nits

### N1 A row listing the same id twice is refused as already owned

- `bindTopicOwnership` keys the owner map per id across all rows (`topic-ownership.ts:99-102`). The same id repeated inside one site's row is refused `TOPIC_OWNERSHIP_INVALID ... already owned (site X id Y)`, naming the site as its own rival. The brief refuses only an id on two sites. Membership decides, so a repeat is harmless.
- Deferred: no writer of the record exists yet (theme-owned-research-plan adds the model judgment), so there is no realistic source.
- Promote when: a real judgment output repeats an id inside one row and the build refuses it.

## Documented behavior

`build-pools-file.md` and `quickref.md` match the new flag, halts and line format. The only stale doc found is F1.

## Operator actions

None.
