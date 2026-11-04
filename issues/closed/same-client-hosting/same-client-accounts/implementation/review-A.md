# Review A: same-client-accounts

Verdict: **pass**. Every criterion is met in code and proven green; nothing blocks. Notes below are nits and disclosed deviations for B's awareness, not defects.

## Changes verified (diff `ee062efeeb...fb41a25461`)

- `hosting-ledger/index.ts`: `assign(networkKey, sites, excluded = [])`; `AssignSite.pinnedLabel?`; `ExcludedAccount` type. Repo prefix = `networkKey` minus last `/` segment, applied via `substr(network_key, 1, length(?)) = ?` (trailing `/` required — verified: dropping it makes `o/r_xy` read as same-repo). Excluded ids bound once via `json_each(?)`, so param counts stay constant. Both `pinnedValue` and `candidateValue` carry the same two exclusions; batch-failure classification emits `INIT_HOSTING_CLIENT_COLLISION` when (unreleased prefix-row ids ∪ excluded ids) ∩ enabled ≠ ∅, else `INIT_HOSTING_POOL_EXHAUSTED`.
- `init.ts`: `siblingHeldAccounts` enumerates sibling dirs under `networkControlRoot('')`, skips the current `network_id` and config-less dirs, parses each via `readSatelliteConfig`, prefers ledger `cf_account_id`, else resolves via `pickHostingAccount` over a synthetic ledger (real ledger sites + config-only stubs), skips `archived`/`aborted` ledger sites; wired as `excluded` + `pinnedLabel` into the single `assign` call before any write.
- Tests committed first (`09d078eee0`) before product (`fb41a25461`) — red-first order confirmed by `git log`.

## Checks run

- `check review-a-offline: 0` → `bun test --isolate --timeout=60000 ./.claude/skills/_shared/libraries/hosting-ledger/` → 15 pass, 5 live skips (`check-review-a-offline-1793666298909-1509750.log`).
- `check review-a-init: 0` → `bun test --isolate --timeout=60000 ./.claude/skills/arch-plan-satellite-network/test/` → 209 pass (`check-review-a-init-1793666347272-1510916.log`).
- `akrogon verify` → reused receipt `a0b1ea1f`, tree `9251e1fac2…` matches committed head: green.

## Criterion-by-criterion

- C1 same-repo ledger holds: prefix subquery covers ledger-held accounts; `released_at IS NULL` frees; tests demonstrate `o/r_x`/`o/r_xy`/`x_repo`/`q/other` never block `o/r` (and vice versa), including a same-repo pin claiming a foreign-held account.
- C2 sibling-config exclusion: `siblingHeldAccounts` resolves pool/pin resolution exactly as deploy does; `archived`/`aborted` skip proven; pre-ledger siblings count every config site.
- C3 collision halt + zero rows: classification matches the design rule; message names the new `networkKey`, every holding sibling `network_id`, and each held `account_id`; init-level test asserts config byte-identical, no ledger, no seeds, no assignment rows.
- C4 pin-to-held: `pinnedValue` rejects held accounts; `pinned:` suffix names `site_id (pinnedLabel)`; proven offline and end-to-end.
- C5 cross-repo untouched: repo-scoped holds only; `o/r_x` may claim an `o/r`-held account.
- C6 preserved semantics: existing release/pin/halt suite stays green (209 pass).

## Nits (non-blocking, no action requested)

- N1: the `pinned:` suffix lists every enabled pin, not only pins whose account is held — a failing batch over unpinned sites could name an unrelated pinned site in the message. Cosmetic only; the `network_id holds account_id` parts are accurate.
- N2: `held` dedups an account to the first sibling that resolves it; if two siblings share one account the halt names only one holder. The account is still correctly excluded; message completeness only.
- N3: three `offline.test.ts` cases use `try/catch` without a rejects assertion — if `assign` resolved they would silently pass. Harmless here because init-level tests assert the throw via `haltMessage`, but the shape would mask a regression to success in those exact offline cases.
- N4: a sibling label pin with an empty `cf_hosting_pool` is skipped rather than halting `EMPTY_HOSTING_POOL` (plan D5 read slightly differently). Consistent with the brief: empty pool means no resolvable account. Plan-text nit only.

## Deviations acknowledged

- `excluded` optional (`= []`) vs design's required param — justified: keeps `live.test.ts` and any other two-arg callers compiling; semantics identical.
- `AssignSite.pinnedLabel` optional field added beyond the design's exact shape — required for c4's "names the label" wording.
- Unparseable sibling config throws `SATELLITE_CONFIG_SCHEMA_MISMATCH` naming the sibling path — deliberate per plan D4; halts init before any write.

No questions for B beyond noting N1–N4.
