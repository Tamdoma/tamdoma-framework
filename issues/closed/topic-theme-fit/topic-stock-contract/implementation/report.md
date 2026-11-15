# Implementation report: topic-stock-contract (slot A, serial-solo)

Mode: config `implement: subagents`, every wave in `plan.md` holds one unit, so A implemented U1 to U4 itself. No workers, sub-briefs or grants. No paid or live call. No `Missing:` lines.

## Base and head

- Planning base `cafcde718c`. Tests commit `a0c8e7d477`, product commit `dfb67f8105`.
- Refresh: origin/main moved to `8fcfb0dfcf` (unrelated hooks test change). Rebased with no conflict. Prior base `cafcde718c` → new base `8fcfb0dfcfe4d800184785724101a40a78a4e246`. Prior head `dfb67f8105` → new head `bc53af766a434ab67515f04ac6355753db6a5502`.
- Commits on the branch: `442bef62ea` test (criteria 1-5, `Test-Change:` trailer for `build-pools.test.ts`), `bc53af766a` feat.

## Changed files

1. `.claude/workspaces/seo/satellite-network/schemas/topic-ownership.schema.json` (new): one schema for the `--ownership` input and the frozen record (D1).
2. `.claude/workspaces/seo/satellite-network/lib/topic-ownership.ts` (new): parse/load through artifact-contract (`TOPIC_OWNERSHIP_MISSING/UNREADABLE/INVALID`), stale axis check, B5 checks (config site, one row per site, ids in stock, no id twice, QA topics also by emitted slug), and normalization to config site order and pool id order (D3, D4, D5).
3. `.claude/skills/_shared/libraries/artifact-contract.ts`: adds the `TOPIC_OWNERSHIP` prefix.
4. `.claude/skills/arch-plan-satellite-network/scripts/generate-sitemap.ts`: optional `owned_stock` filters records, QA topics and questions by set membership in pool order, after counts are drawn (D6). `assertPoolSize` and the QA guards emit `site_id`, `page_kind`, `need`, `have` (D8).
5. `.claude/skills/_shared/scripts/site-draws.ts`: `PreviewArgs.ownership`, row per site in the config loop (refuses a missing row), `page_kind` copied into `PreviewFailure` (D7, D8).
6. `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: `--ownership` flag, usage error with `--check`, refusal on a recorded network, binding to the staged stock and config hashes before any write, ownership passed to the parity gate, `page_kind` in the draw report, frozen `pools/topic-ownership.json` written after the pools via tmp+rename (D2, D9, D10, D11).
7. Docs: `subroutines/finalize/build-pools-file.md` (flag, halts, line format), `kit/quickref.md` (`TOPIC_OWNERSHIP_*` rows). No other doc made stale.

## Criteria → proof

All proofs ran through `akrogon run-check`. Logs are in this folder. Each ran in seconds.

| Criterion | Test | Result on `bc53af766a` |
|---|---|---|
| C1 owned draw, three sites | `topic-ownership.test.ts` "criterion 1" | pass (file 17/17, `check-rebased-topic-ownership-1794603269243-4044631.log`) |
| C2 reordered ids, same preview | `topic-ownership.test.ts` "criterion 2" | pass (same log) |
| C3 invalid or stale refused before write | `topic-ownership.test.ts` "criterion 3" | pass (same log) |
| C4 short stock names site, kind, need, have | `topic-ownership.test.ts` "criterion 4" | pass (same log) |
| C5 no ownership, outputs unchanged | `topic-ownership-absent.test.ts` (pinned digest `be02707b...a9ad0660`) | pass (`check-rebased-topic-ownership-absent-1794603269583-4044889.log`) |
| C5 failed draws gain the fields | `build-pools.test.ts -t "thin topic groups"` | pass (`check-rebased-c5-line-1794603269941-4045002.log`) |

Same files green before the rebase on `dfb67f8105`: `check-impl-topic-ownership-1794603047801-3810948.log`, `check-impl-topic-ownership-absent-1794603048146-3811654.log`, `check-c5-line-1794603093222-3875077.log`, `check-head-topic-ownership-1794603096326-3876271.log`, `check-head-topic-ownership-absent-1794603096760-3881745.log`.

Red evidence from planning: `check-c1-4-base-red-...3679022.log` (17 fail), `check-c5-red-pool-order-...3675171.log`, `check-c5-line-base-red-...3700271.log`.

C2 condition red during implement: a temporary filter that built the owned pool in ownership list order turned "criterion 2" red (`check c2-red-list-order: 1`, `check-c2-red-list-order-1794603058463-3817761.log`). Reverted, no diff left.

## Suites (C5 boundary 3) on `bc53af766a`

- `bun run test:satellite-anatomy`: 27 pass, 0 fail, 4s (`check-suite-satellite-anatomy-1794603114157-3902882.log`).
- `bun run test:provider-discovery`: 164 pass, 0 fail (146 base + 18 new), 16s (`check-suite-provider-discovery-1794603130553-3908181.log`).
- `bun run test:satellite-network-plan`: 275 pass, 0 fail, 132s (`check-suite-satellite-network-plan-1794603262319-3923382.log`). The base's one outside failure no longer appears after the rebase.

## Verify

`akrogon verify` on `bc53af766a`: `verify leaf bc53af766a434ab67515f04ac6355753db6a5502: green`, 28s wall (`check-setup-1794603319109-4058730.log`, `check-cheap-1794603343547-4058730.log`). The known base red in `test:satellite-fixture-network` did not occur. No known-red judgment needed.

## Limitations

- L1: `--check` and the network plan ignore a frozen ownership record until theme-owned-research-plan wires them.
- L2: the judgment step can copy a binding from pools frozen by a build without ownership. The binding check still refuses any stock or config change after that.

No criterion unverified.
