# Brief 1: engine rewrite (unit U1)

## 1. Goal

Rework `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` so the drip engine resolves its inputs through `network-paths.ts` by network id (plan D1-D6). No other file is yours.

## 2. Numbered acceptance criteria

1. `--network-id <id>` is required; `--network-root` is gone. Config loads from `networkConfigPath(networkId)`, ledger from `networkLedgerPath(networkId)`, site roots from `siteArtifactRoot(networkId, siteId)` (already used).
2. `config.network_id !== networkId` throws `NETWORK_ID_MISMATCH` naming both, immediately after the config read and before the ledger read. `ledger.network_id !== config.network_id` keeps `NETWORK_ID_MISMATCH`.
3. On a 0.4.0 (`isCycleLedger`) ledger, after the `DRIP_APPLY_FROZEN_LEDGER` and `UPDATE_CYCLE_OPEN` guards and before any pool read: `sha256(stableJsonForHash(config)) !== ledger.config_hash` throws `CONFIG_HASH_MISMATCH` naming the ledger path and both hashes. The 0.3.0 frozen path skips this check (its dry-run read path is unchanged).
4. `drip_cadence.banned_outbound_domains` is the ban list: absent key or non-array throws `MISSING_INPUT` naming `drip_cadence.banned_outbound_domains`; `[]` is valid. `banned_outbound_domains_path`, `site_domain_list_path`, and their file reads are deleted; `Config` type drops both keys and the `DomainList`/`SiteDomains` types go. Pool paths resolve via `resolveRepoPathField` from `.claude/skills/_shared/libraries/repo-paths/index.ts` (canonical `.spec/...` strings resolve under the detected repo root).
5. `bannedDomains` = the config list only (lowercased, deduped). `siblingDomains` = `ledger.sites[].domain?.name` only (lowercased, deduped, non-empty). The pool envelope's `banned_domains`/`site_domains` fields are no longer read; the `banned-domain list is empty` and `site-domain list is empty` asserts die with them. Pool `network_id` asserts and per-entry evidence/sibling/ban asserts stay.
6. Published-set check: for each `full`-classified site where `await currentSnapshot(networkId, siteId)` returns a snapshot, every `pages[].slug` in `<snapshot.tree_root>/04-content/weave-manifest.json` must appear in the live sitemap, the live weave manifest, and `04-content/pages/<slug>.md`; any miss throws `PUBLISHED_PAGE_MISSING` naming site and slug. Runs in the prepared loop for dry and wet paths; snapshot absent means no check (baselineFor's gate is untouched). A null snapshot is not an error here.
7. Audit log writes to `resolve(controlRoot, "drip-cadence.log.jsonl")`; canned dir resolves `resolve(controlRoot, "..", "canned-llm-output")`. `llmIdeate`/`networkRoot` parameters rewire accordingly. No other behavior changes: bundles, cycle commit, baselines, dedup, typed-empty all keep current semantics.

## 3. Read-first list

- `run-drip-cadence.ts` whole file — you own it. Args `:251`, `Config` type `:40`, main reads `:772-792`, `validatePreflight` `:536`, `sitePages` `:347`, `baselineFor` `:378`, prepared loop `:820`.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkConfigPath`/`networkLedgerPath`/`networkControlRoot`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`.
- `.claude/hooks/infrastructure/hash-canonical.ts` — `sha256`, `stableJsonForHash`.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` — `currentSnapshot` returns `{meta, tree_root} | null`.
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts:105` — the `config_hash` refusal pattern to mirror.
- `.claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` — the committed criterion test your code must satisfy.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

One file: `run-drip-cadence.ts`. Replace `Args.networkRoot` with `networkId`; delete `resolveFromCwd` uses for config/ledger/lists; keep `resolveFromCwd` only if still needed (likely not — pool paths use `resolveRepoPathField`, canned/log derive from `networkControlRoot`). Imports to add: `networkConfigPath`, `networkLedgerPath`, `networkControlRoot` (extend the existing network-paths import), `resolveRepoPathField`, `sha256`/`stableJsonForHash` (hash-canonical), `readFileSync`-based manifest read for the published-set check.

## 5. Do-not, reasons and exceptions

- Do not edit any other file: tests, fixtures, schema, docs belong to sibling units. Exception: none — a needed cross-file change is a mismatch.
- Do not add flags (`--network-config-path`, `--ledger-path` are locked rejections).
- Do not read the pool envelope's `banned_domains`/`site_domains` fields into the exclusion sets: locked decision 3. Their schema requirement stays (cadence-ideation retires them).
- Do not weaken `validatePreflight`'s remaining asserts or reorder the cycle guards.
- A planned test that is wrong or red after correct code is a mismatch return, never a test edit.
- Do-not reasons restated: scope isolation keeps worker diffs mergeable; locked decisions can't be revised by workers; tests belong to A.

## 6. Ordered steps

1. Rewrite `parseArgs`/`Args`/`Config` types and the top-of-main reads (criteria 1-3).
2. Replace ban/sibling derivation and `validatePreflight` signature/body (criteria 4-5).
3. Add the published-set check in the prepared loop (criterion 6).
4. Rewire `llmIdeate`'s canned dir and the log path (criterion 7); sweep the file for leftover `networkRoot`/`resolveFromCwd`/`banned_outbound_domains_path`/`site_domain_list_path`/`DomainList`/`SiteDomains` references.
5. `bun run hooks:typecheck`-equivalent: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`.

Advisory size: 1 file, under 25 turns.

## 7. Commands

- `akrogon run-check --name u1-typecheck -- bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts`
- `akrogon run-check --name u1-real-inputs -- bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` — expected to advance past c1 engine stages; the c6a schema assertion may still fail red (sibling unit owns the schema). Report how far it gets.

## 8. Done-when, evidence and report

All seven criteria implemented, typecheck green, criterion test advances past the old-input reads (it may stop at c6a). Commit on the leaf branch in your worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
