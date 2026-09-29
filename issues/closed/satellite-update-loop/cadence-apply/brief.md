# Brief: cadence-apply

## What
`write-satellite-publish-cadence` reads each site's pages from its `03-ia/sitemap.json` and `04-content/weave-manifest.json` instead of a page inventory file. It gives every `new_article` a page kind and drops titles that another site already uses. On a 0.4.0 network, `--apply` validates every emitted idea, binds it to its cycle id and source page body hash, and opens one update cycle in the ledger. `admin-satellite-publish-cadence` runs the engine directly with `--apply` and returns a cycle receipt, and the parent session enters `satellite-network-v2` bound to that network. A cadence run then becomes a rebuild of only the affected sites with no operator step before the gate.

## Why
- The cadence requires a page inventory file (run-drip-cadence.ts:625-628) with a 30-day freshness halt (:400-404) and an override flag (:229). No framework script writes that file.
- `new_article` has no page kind (drip-suggestions.schema.json:128-139), so plan cannot place it.
- Titles are drafted per site with no network check (run-drip-cadence.ts:495-500).
- `run_id` exists only in the audit log (:654), and idea ids are positional (:497, :505, :514, :524, :534). A later quarter reuses them.
- `--apply` only patches `drip_state` fields (:685-694). Nothing in the repo passes it except the fixture test (test/run-fixture.ts:129), and the admin wrapper does not (admin-satellite-publish-cadence SKILL.md:31-35).
- The engine writes each bundle inside the site loop (:635-637) and the log line (:684) before the ledger (:685-695), so a refusal found late leaves writes behind.
- The admin skill is a fork (SKILL.md frontmatter `context: fork`) and its step 3 invokes another skill through the Skill tool (:33). A forked skill cannot invoke Skill (.claude/workflow/skill-shape-contract.md:63-69).

## Done-criteria
1. (G8) Page source. For every site the cadence builds its page list from `03-ia/sitemap.json` entries whose slug is in `weave-manifest.json` `pages`:
   - `page_id` = slug and `title` = `display_title`.
   - `url` = `https://<ledger domain.name><url_path>`.
   - `topic_tags` = `[page_kind]`, plus `topic_slug` when present.
   - `body_sha256` = content-batch's `pageBodySha256` of `04-content/pages/<slug>.md`, the parsed body of the actual page file.
   The inventory type, config fields `page_inventory_freshness_threshold_days` and `page_inventory_path_pattern`, `validateInventoryFreshness`, `--accept-stale-inventory` and the `accept_stale_inventory_override` trigger are deleted (run-drip-cadence.ts:13, :42, :47, :229, :333, :338, :348, :400-404, :625-628) with their defaults, docs and tests. A 0.3.0 network reads the same two files, which the legacy per-site route also writes.
2. (G8) `new_article` requires `page_kind` with enum `blog_post | article` in drip-suggestions.schema.json, and the drafts set it. The schema version is bumped.
3. (G8) Cross-site titles. A drafted title equal, after trim and case fold, to a `display_title` of any site in the network or to another draft of this run is dropped before emission. Drops are counted in the log entry.
4. (D3) The bundle carries `run_id`, the same value as the log entry.
5. (Q41, D3, D1) `--apply` on a 0.4.0 ledger, for each processed site whose ledger state is `live` (handed-off sites are left out, Q40):
   - Refuses the whole run with `UPDATE_CYCLE_OPEN` naming the open `cycle_id`, before drafting and with no write, when the last cycle has an open site.
   - Refuses with `UPDATE_BASELINE_MISSING` when `currentSnapshot` (plan-script) returns null for the site.
   - Refuses with `UPDATE_BASELINE_MISMATCH` when the snapshot's `dist_tree_hash` differs from the site's last completed `09-deploy` `output_hash` or the current dist tree hash.
   - Maps every idea to `UpdateIdea`:
     - `refresh`, `internal_link` and `outbound_authority` take `source_body_sha256` from the source page's `body_sha256` (criterion 1).
     - `target_page_id` maps to `target_slug`.
     - `dilutor_refresh` keeps `replace_url` and the three candidate URLs.
   - Writes one cycle through `openUpdateCycle` inside `updateNetworkLedger`, with every outcome `pending`, `planned_slug` null, `gate_intent` null, `cycle_id` = `run_id`, `suggestions_sha256` per site and `baseline_revision` = the snapshot revision. A site with zero ideas is not in the cycle.
   - A 0.3.0 ledger keeps today's `drip_state` patch only.
6. Write order under `--apply` on 0.4.0: draft every bundle in memory, run every refusal check read-only, commit the cycle through `updateNetworkLedger` whose mutate re-checks `UPDATE_CYCLE_OPEN` inside the lock, then write the bundles, then append the log line. A refusal at any check, including the in-lock recheck, leaves every bundle, log and ledger byte unchanged.
7. (Q40) `admin-satellite-publish-cadence` runs the engine itself through Bash with `--apply`, with no Skill call, and returns a receipt `{ network_id, cycle_id, sites, status: 'opened' | 'open_exists' | 'none' }`. It asks the operator nothing. The parent session reads the receipt. For `opened` or `open_exists` it runs `.claude/workflow/scripts/enter-blueprint.ts satellite-network-v2 --bind network_id=<network_id>` (phase-advance), unless state.md already holds `satellite-network-v2` with that binding and a `phase_entered_at` later than the cycle's `opened_at`. For `none` it enters nothing.
8. Negative and edge tests, one per case, in `test/run-fixture.ts`:
   - A site whose sitemap and manifest are missing halts `MISSING_INPUT` naming the file.
   - A draft title used by a sibling site is dropped.
   - `--apply` with an open cycle writes nothing.
   - A missing snapshot and a mismatched snapshot each refuse, naming the site.
   - A handed-off site gets suggestions but no cycle entry.
   - Two runs give the same positional `idea_id` under two cycle ids once the first cycle is closed.
   - A 0.3.0 ledger gets no `update_cycles`.
   - The stale-inventory test (test/run-fixture.ts:152-156) is deleted with its feature.
   - A page whose body was edited while its manifest was not gets the new body hash as `source_body_sha256`.
   - A crash injected after the cycle commit and before the bundle write, and one after the bundle write and before the log, each rerun to `UPDATE_CYCLE_OPEN` naming the committed cycle with no second draft. A second cycle committed by another process between precheck and commit makes the run refuse with no bundle or log write.
   - A crash after the receipt and before entry, rerun, enters v2 for the open cycle once. Two networks on disk: the receipt and entry name only the network the cadence ran on.
9. `bun run hooks:typecheck`, `bun run hooks:verify` and `framework:verify:core` pass, and the cadence fixture test passes.

## Needs
None. The cadence makes no API call (run-drip-cadence.ts:427, canned or deterministic drafts) and deploys nothing.
