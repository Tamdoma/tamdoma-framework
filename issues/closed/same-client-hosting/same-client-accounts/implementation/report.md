# Report: same-client-accounts

Serial-solo run (plan: every wave holds one unit — U2 consumes U1's `assign` signature). No workers, no sub-briefs.

## Changed files

- `.claude/skills/_shared/libraries/hosting-ledger/index.ts` — `assign` gains `excluded: readonly { account_id, network_id }[] = []`; `AssignSite` gains optional `pinnedLabel`; `candidateValue`/`pinnedValue` exclude accounts held by unreleased same-repo (`substr(network_key,1,length(?)) = ?` on the `networkKey` minus-last-segment prefix) and `json_each(?)`-bound excluded ids; batch-failure classification emits `INIT_HOSTING_CLIENT_COLLISION` naming network + per-sibling held accounts (+ pin site/label) when a held account is enabled, else `INIT_HOSTING_POOL_EXHAUSTED`.
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` — new `siblingHeldAccounts`: enumerates sibling dirs under `networkControlRoot('')`, validates each via `readSatelliteConfig`, resolves each non-`archived`/`aborted` config site through `pickHostingAccount` over a synthetic ledger (real sites + config-only stubs), prefers `cf_account_id` when recorded; result wired as `excluded` + `pinnedLabel` into the one `assign` call.
- `.claude/skills/_shared/libraries/hosting-ledger/offline.test.ts` — new `same-client exclusion` describe: prefix block, `json_each` exclusions, collision classification (pin-held, excluded-held, disabled-hold → exhaustion contrast), pin naming site/label, released-row freeing, foreign-repo isolation incl. a pinned foreign-account case.
- `.claude/skills/arch-plan-satellite-network/test/init.test.ts` — `siblingConfig`/`writeSibling`/`seedAccounts`/`insertAssignment` helpers and four cases: config-sibling avoid + archived skip + `o/r_x` independence, foreign-repo non-match, collision naming + zero writes, pin collision naming; `resetRoots`/`afterAll` clean sibling dirs; `SeededLedger.assign` wrapper forwards `excluded`.
- `.claude/workspaces/seo/satellite-network/runbook.md` — init-assignment sentence names the same-repo + sibling-config exclusion and `INIT_HOSTING_CLIENT_COLLISION`.
- `.claude/skills/arch-plan-satellite-network/SKILL.md` — same one-line update in the init-ledger paragraph.

## Commands

- Refresh: `git fetch origin` + `git rebase origin/main` → already up to date; base `ee062efeeb`, head `fb41a2546`.
- `check c1c5-offline: 0` (`check-c1c5-offline-1793666139431-1386152.log`) — `bun test --isolate ./.claude/skills/_shared/libraries/hosting-ledger/` → 15 pass, 5 live-test skips.
- `check c2c4-init: 0` (`check-c2c4-init-1793666173002-1386262.log`) — `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/` → 209 pass.
- `akrogon verify` on committed head → `verify leaf fb41a2546181f3fac690de95b3a9095c68c6c315: green`.
- Planning-era red evidence and violation demos: `plan.md` § "Red at planning" (all logs under `implementation/`).

## Done-criteria → proof

- C1 same-repo ledger holds: `same-client exclusion > a same-repo network blocks its unreleased accounts` — `net-b` rows exclude `net-a`'s accounts; released same-repo row frees; `o/r_x`/`o/r_xy` independent. Green at `fb41a2546`.
- C2 sibling-config exclusion + archived/aborted: `sibling configs exclude their resolved accounts; archived/aborted sites stay assignable` + `the excluded list blocks accounts by json_each`. Green.
- C3 collision halt naming + zero rows: `more sibling-held accounts than free accounts halts INIT_HOSTING_CLIENT_COLLISION` + `no free accounts under a sibling hold` + `an excluded-only hold` + the `POOL_EXHAUSTED` contrast case. Green; `assignmentsFor` empty, config byte-identical, no ledger/seeds written.
- C4 pin-to-held halt naming site/label/sibling: `a pin naming an account a sibling holds halts` + offline `(c4)` case. Green.
- C5 foreign-repo isolation: `a sibling under a different repo id does not supply exclusions` + T1's `x_repo`/`q/other`/`o/r_xy` rows and the foreign-account pin (`o/r/net-c` claims `x(1)`). Green.
- C6 preserved semantics: existing `a released row frees its account for the next assign`, `two sites pinning the same account halt`, `an explicit label is kept as a pin`, plus the new `a released same-repo row frees its account for a same-repo network`. Green.

## Known limitations

- `live.test.ts` not run (standing-design); kept compiling via optional `excluded` param.
- Sibling config that fails `readSatelliteConfig` schema validation halts init `SATELLITE_CONFIG_SCHEMA_MISMATCH` (deliberate, plan D4 — under-counting a sibling is worse than halting).
- `excluded` is optional where the design's interface line reads it required — same semantics, keeps `live.test.ts`/`run-fixture-network.ts` two-arg calls untouched; flagged in plan § Note for review.

## Refresh record

No refresh moved the branch — already on `origin/main`.

## check.fix round 1 (2026-11-03) — B's `Handed to A` items

B repaired F1 (every sibling holding an account named) and F2 (deploy picker resolves every active sibling site) in `check.repair`; its `Handed to A` held F3's two proof gaps. Reviewed head `fb41a254618` (`d3cb1febc` handoff); the pass opened with a refresh that rebased the branch onto `origin/main` `d9519ff4b7` (head rewritten, same trees).

- F3/C1 — fixture corrected so sibling-held accounts are strictly least-used: `a(4)`, `a(5)`, `x(1)` seed `other_sites=5`; `a(3)`'s released hold leaves it at 0. Deliberate same-network-only reversion (bind `networkKey` in every `substr` hold query, parameter counts unchanged) shown red before commit: `check fix-c1-prefix: 1` (`check-fix-c1-prefix-1793666877136-1629540.log`) — c1 reuses a held account; c3/c4 lose the collision classification. Green revert: `check fix-c1-green: 0` (`check-fix-c1-green-1793666882120-1629736.log`).
- F3/C2 — `net-s` gains aborted `site-4` on `d2`; net-b must claim `d1` and `d2` exactly. Aborted-only exemption drop shown red: `check fix-c2-aborted-red: 1` (`check-fix-c2-aborted-red-1793666884532-1629996.log`); green revert: `check fix-c2-aborted-green: 0` (`check-fix-c2-aborted-green-1793666887302-1630238.log`).
- Test commit `560ec57d36` (test-only, `Test-Change:` trailers cite c1/c2). `plan.md` annotated: `plan-violation-prefix` marked non-evidence (binding error) and both corrections recorded under Implementation notes.
- Post-commit refresh: already on `origin/main`. Final proofs on `560ec57d36`: `check fix-final-offline: 0` (`check-fix-final-offline-1793666897274-1630907.log`, 15 pass / 5 live skips); `check fix-final-init: 0` (`check-fix-final-init-1793666928290-1630977.log`, 211 pass); `akrogon verify` → `verify leaf 560ec57d367b769249bcb3191422272538845334: green`.
- Head for review: `560ec57d36`; base `d9519ff4b7046774bfde500876a60b8e3f531afc`.

## check.fix round 2 (2026-11-03) — rejected merge attempt `b1a3b46a-3320-4108-a0c0-3ee7cd44aef9`

Rejected run `d6900b0e-bc92-4181-8cbf-be5f9ecfe4a7`; rejected base/head `d9519ff4b7`/`560ec57d36`; merge receipt command `bun run framework:verify` exit 1 (`check-verify-1793667371729-1660340.log`).

- F4 (leaf-caused, `test:entity-identity`): `editorial-identity-e2e.test.ts` seeds `sites.length + 2` numbered accounts per network; the earlier 5-site sibling's config holds five of them under the new rule, so the 21-site pool-exhaustion case halted `INIT_HOSTING_CLIENT_COLLISION` at test line 382 before reaching `identity_pool_exhausted`. Failing output: `HALT: INIT_HOSTING_CLIENT_COLLISION: test/repo/editorial-identity-e2e-pool-2026-q1 requested 21 sites; editorial-identity-e2e-2026-q1 holds 000…01 … 000…05`. Reproducer red on the rejected head: `check fix-merge-editorial-red: 1` (`check-fix-merge-editorial-red-1793667533875-1905470.log`) — `bun test --isolate ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`, 1 pass / 1 fail. Fixture correction: seed headroom `+7` (five sibling-held + two spare) in `683932ea82`; green rerun on the repaired head, same command and args: `check fix-merge-editorial-green: 0` (`check-fix-merge-editorial-green-1793667539615-1906361.log`), 2 pass.
- `test:satellite-network` unit `chain-capture-font-gate.test.ts` failed in the rejected run with `connectOverCDP: Target page … closed` (WebSocket 1006). No font/browser file in the leaf diff and no causal link. Narrow rerun `check fix-merge-font-red: 0` (`check-fix-merge-font-red-1793667595595-1906977.log`) — `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`, 9 pass. Disposition: `inconsistent` — transient browser disconnect in the rejected run.
- Refresh after commit: already on `origin/main` (`d9519ff4b7`). `akrogon verify` on committed head `683932ea82` → `verify leaf 683932ea82b52073d70b9615e53b470630203fa5: green` (full configured set, includes both reproducers' suites).
- Head for review: `683932ea82`; base `d9519ff4b7046774bfde500876a60b8e3f531afc`.
