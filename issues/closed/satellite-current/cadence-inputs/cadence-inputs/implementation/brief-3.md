# Brief 3: docs (unit U3)

## 1. Goal

Update every agent and human doc claiming the old cadence inputs to the canonical shape (plan D10). No code.

## 2. Numbered acceptance criteria

1. `.claude/workspaces/seo/satellite-network/runbook.md` — the cadence row/section names the canonical inputs: `.spec/workspaces/seo/satellite-network/<network_id>/satellite-network-config.json`, `ledger.json`, the deployed snapshot set, and the engine invoked with `--network-id`. No `banned-outbound-domains.json`, `site-domains.json`, or `page-inventory.json` claims for the cadence engine.
2. `.claude/workspaces/seo/satellite-network/README.md` — the leaf-15 paragraph (~`:145`) rewritten: `drip_cadence` declares cadence caps, approved-pool paths and the `banned_outbound_domains` policy; sibling exclusion derives from the ledger; page inventory derives from sitemap + weave manifest checked against the deployed snapshot. Fix the schema table lines for `site-domains.schema.json` and `page-inventory.schema.json` so they no longer claim publish-cadence consumption (they still exist for other consumers).
3. `.claude/skills/admin-satellite-publish-cadence/SKILL.md` `:33` — step 3 becomes `bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts --network-id <network_id> --apply`, naming the network's control-root `satellite-network-config.json` and `ledger.json` (resolved by the engine via `network-paths.ts`); step 1's "resolve the active network ledger" names `.spec/workspaces/seo/satellite-network/<id>/ledger.json`.
4. `.claude/skills/write-satellite-publish-cadence/SKILL.md` — description field: reads network config, ledger, personas, sitemap pages intersected with the weave manifest, drip history, approved pools, and the `banned_outbound_domains` policy from the control config; the invoked command uses `--network-id`.
5. `.claude/skills/write-satellite-publish-cadence/kit/quickref.md` — run lines `:12-13` use `--network-id`; `:28` sibling/ban claim names the control-config policy and ledger-derived siblings; `:32` `MISSING_INPUT` text drops "banned-domain file" for the config key.
6. `.claude/skills/write-satellite-publish-cadence/subroutines/` — every `network_root` input key becomes `network_id` (type `string`, description naming the satellite network id); `phases/dry-run.md`, `phases/per-network.md`, `phases/per-site.md`, `prep/load-approved-pools.md`, `prep/load-drip-history.md`, `prep/load-ledger.md`, `prep/load-network-config.md`, `prep/load-persona-state.md`, `prep/load-site-pages.md`, `validation/preflight.md`, `validation/post-suggest.md`, `mapping/suggest-outbound-authority-linking.md`. Body text updates: `validation/preflight.md` drops banned-domain list and site-domain list from its reject list and adds the `banned_outbound_domains` policy plus `CONFIG_HASH_MISMATCH`/`PUBLISHED_PAGE_MISSING`/`NETWORK_ID_MISMATCH` guards; `prep/load-approved-pools.md` drops the banned/site-domain list loads; `mapping/suggest-outbound-authority-linking.md` keeps its sibling/ban exclusion claim pointing at the new sources.

## 3. Read-first list

- The files listed above at the cited lines.
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` — current behavior claims being corrected (reads `:772-792`, `validatePreflight` `:536`).
- `.claude/skills/write-satellite-publish-cadence/subroutines/` — manifest shape (`required`/`optional`/`variants` under `inputs:`).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Docs only. Match each file's existing voice and line style; smallest edits that make every claim true. Criterion 6's grep must come back clean after your edits: no `network_root` in subroutine manifests, no banned/site-domain/path-list claims for the cadence engine.

## 5. Do-not, reasons and exceptions

- Do not rewrite unrelated sections or reformat tables; claims elsewhere in these files are correct.
- Do not edit schema files, configs, tests, or code — sibling units own them; a needed change there is a mismatch.
- Do not document `--network-root` anywhere, even as removed/deprecated: the flag is gone.
- Do not add new doc files.
- Do-not restated: doc edits are claim corrections, not rewrites; locked decisions keep the doc language on canonical inputs only.

## 6. Ordered steps

1. `runbook.md` + `README.md` (criteria 1-2).
2. Both SKILL.md files (criteria 3-4).
3. `kit/quickref.md` (criterion 5).
4. All subroutine docs (criterion 6).
5. Run the greps below; fix any leftover claim.

Advisory size: ~15 files, under 35 turns.

## 7. Commands

- `akrogon run-check --name u3-doc-grep -- sh -c 'cd /home/ivan/.akrogon/worktrees/framework/cadence-inputs && grep -rn "network-root\|network_root" .claude/skills/write-satellite-publish-cadence/ .claude/skills/admin-satellite-publish-cadence/SKILL.md .claude/workspaces/seo/satellite-network/runbook.md | grep -v test/run-real-inputs.ts && exit 1; grep -rn "banned-outbound-domains.json\|site-domains.json\|page-inventory.json" .claude/skills/write-satellite-publish-cadence/kit .claude/skills/write-satellite-publish-cadence/subroutines .claude/skills/write-satellite-publish-cadence/SKILL.md .claude/skills/admin-satellite-publish-cadence/SKILL.md .claude/workspaces/seo/satellite-network/runbook.md .claude/workspaces/seo/satellite-network/README.md && exit 1; echo "doc greps clean"'` — must print `doc greps clean`; residual stale claims in `test/` files are sibling-owned, your greps skip `test/` via the paths listed.

## 8. Done-when, evidence and report

All six criteria land, greps clean, commit on the leaf branch in your worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
