# Plan: cadence-apply

Direct synthesis (`debate: no`). Sources: `brief.md`, `design.md` (locked), live tree at HEAD `d72d70c2f` (blueprint-route merged, all deps present). No credentials named anywhere; no env check applies. `blocked-by: blueprint-route` is satisfied; no pending ordering dependency.

## Read-first

1. `brief.md`, `design.md` (this folder).
2. `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (E).
3. `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`, `scripts/regenerate-fixture.ts`, `scripts/validate-schemas.ts`, `scripts/verify-shape.ts`, `data/drip-suggestions.schema.json`, `data/drip-suggestions.example.json`, `SKILL.md`, `kit/quickref.md`, `subroutines/prep/load-page-inventory.md`, `subroutines/validation/preflight.md`, `subroutines/finalize/atomic-write-per-site.md`.
4. `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`openUpdateCycle`, `closeCycleSite`, `UpdateIdea`), `lib/deployed-snapshot.ts` (`currentSnapshot`, `publishSnapshot`), `scripts/satellite-ledger.ts` (`NetworkLedger`, `updateNetworkLedger`).
5. `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`pageBodySha256`), `.claude/skills/_shared/libraries/tree-hash.ts` (`treeHash`), `.claude/skills/_shared/libraries/build-record.ts` (`buildRecordFileHash`, `buildRecordPath`).
6. `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (`$defs/update_cycle`, `cycle_site`, `cycle_idea`, `update_idea`, `idea_outcome`), `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json`.
7. `.claude/skills/admin-satellite-publish-cadence/SKILL.md`, `.claude/workflow/scripts/enter-blueprint.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`enterBlueprintChecked`), `.claude/workflow/skill-shape-contract.md` (fork rule), `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (bindings).
8. `.claude/hooks/tests/test-satellite-network-paths.ts`, `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts` (`prep/load-page-inventory` row).
9. `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`, `learnings/LESSONS.md` (already consumed; key lessons: doc-gate second claim, grep-absence self-match, leaf artifacts to authoritative checkout, `./` prefix for `bun test`, surgical checksums, named-fixture-per-case).

## Decisions

- D1 Page loader. E gains `sitePages(siteRoot, domainName)`: sitemap entries (`03-ia/sitemap.json`) whose slug is in `04-content/weave-manifest.json` `pages`, sitemap order. `page_id` = slug, `title` = `display_title`, `url` = `https://<domain.name><url_path>`, `topic_tags` = `[page_kind]` plus `topic_slug` when present, `body_sha256` = `pageBodySha256(04-content/pages/<slug>.md)`. Missing sitemap, manifest, page file, or null ledger domain halts `MISSING_INPUT` naming the path. `pages.length >= 2` stays. Deletes `PageInventory`, both config fields, `validateInventoryFreshness`, `--accept-stale-inventory`, `accept_stale_inventory_override`.
- D2 Typed-empty inputs. Full sites require sitemap plus manifest plus page files. Typed-empty (`paused`/`halted`) sites require the sitemap only (dedup contribution, parity with today's processed-site strictness); manifest and bodies are skipped so a halted site with pruned pages cannot halt the run. Skipped sites contribute sitemaps opportunistically (missing file is ignored, never a halt).
- D3 Dedup. Seed the folded-title set from every readable sitemap in ledger order before the site loop. `new_article` drafts only. A draft whose folded title is taken, or that duplicates an earlier draft of the same run (ledger site order, then draft order; first wins), is dropped before post-suggest cap checks. `suggestions_emitted_per_class` counts after the drop; the log gains `titles_dropped_duplicate`. Note for review: design's "trims to the cap as today" is loose prose, no trim exists; over-cap after drop still halts `CAP_OVERFLOW`.
- D4 Fold is `title.trim().toLowerCase()` (no locale).
- D5 Schema `drip-suggestions.schema.json` bumps `1.0.0` to `1.1.0`. Bundle gains required `run_id`; `new_article` gains required `page_kind` (`blog_post | article`). Producer gate covers `.claude/schemas/` only, so no gate interaction.
- D6 Live `page_kind` rule: `partner_business` sites draft `blog_post`, all other site types draft `article`. Canned output passes through verbatim. Post-suggest asserts every `new_article` carries a valid enum value. Review flag: `review_or_comparison` and `local_qa` sitemaps admit neither kind; placement is content-batch's problem.
- D7 Handed-off sites emit full bundles (criterion 8 "gets suggestions"), but are excluded from the cycle, the drip patch on both ledger versions, and all baseline checks. Consequence: no `drip_last_run_ts` stamp, so handed-off sites re-qualify every run. Review flag.
- D8 Refusal matrix on 0.4.0. Open-cycle precheck runs on every run (dry, wet, apply) before drafting. Baseline checks (`UPDATE_BASELINE_MISSING`, `UPDATE_BASELINE_MISMATCH`) run on `--apply` and `--dry-run`, never on wet non-apply. Commit runs only on `--apply` without `--dry-run`. Wet non-apply keeps today's loop order. 0.3.0 keeps today's behavior exactly on all flags.
- D9 Baseline agreement. For each cycle-member site (live, at least one idea): `currentSnapshot` null halts `UPDATE_BASELINE_MISSING` naming the site; `snapshot.meta.dist_tree_hash` must equal both the last completed `09-deploy` `output_hash` for the site and `treeHash(siteRoot/07-build/dist, [])`, else `UPDATE_BASELINE_MISMATCH` naming the site. No completed `09-deploy` entry or an unreadable dist dir is `MISMATCH`, not a crash. Review flag: checks cover cycle members only, not zero-idea live sites.
- D10 Cycle record. `cycle_id` = `run_id`, `opened_at` = run start stamp, `gate_intent` null. Per member site: `state` open, `suggestions_sha256` over the exact bundle bytes written, `baseline_revision` = snapshot revision, `baseline_dist_tree_hash` = snapshot hash, every idea mapped per D24 with outcome `pending` and `planned_slug` null. Zero-idea sites omitted; all-zero run commits nothing and logs `cycle_id` null.
- D11 Commit path. One `updateNetworkLedger` call whose mutate applies `openUpdateCycle` (the in-lock recheck) plus the existing drip patch for live full sites. Bundle bytes are prebuilt before commit (hash then write identical bytes via a text atomic write reusing `renameAtomic`); bundles then log line. Any refusal leaves bundle, log, and ledger bytes unchanged.
- D12 New module `scripts/cycle-commit.ts` exporting pure `applyCadenceCommit(ledger, cycle, patch)` (open check plus drip patch). E imports it; the race test imports it for a deterministic in-lock recheck proof. No plan-script file is touched.
- D13 Skill docs. Rename `subroutines/prep/load-page-inventory.md` to `subroutines/prep/load-site-pages.md` and rewrite it; rewrite the inventory lines in `subroutines/validation/preflight.md` and `subroutines/finalize/atomic-write-per-site.md`; update `SKILL.md` catalog rows, description (keep 40-80 words for `verify-shape.ts`), contract, and validation sections (keep all seven check phrases and the `phases/per-network` plus `drip-suggestions.json` strings the blueprint test greps); update `verify-shape.ts` required list and the handoff test row.
- D14 `validate-schemas.ts` drops the inventory schema path and inventory validation, and additionally validates `data/drip-suggestions.example.json` plus every emitted `drip-suggestions.json` under the fixture seo tree when present.
- D15 Fixture defaults to a 0.4.0 ledger with `update_cycles: []`. `regenerate-fixture.ts` writes uniform sitemap plus manifest plus page files for all sites, adds handed-off `site-9`, and seeds baselines for live full sites only (`site-1`, `site-2`): dist files, `07-build/build-record.json`, `publishSnapshot` (revision via `buildRecordFileHash`, dist hash via `treeHash`), and a completed `09-deploy` phase-log entry with `output_hash` equal to the dist hash. Regenerate runs under fixture `CLAUDE_PROJECT_DIR`, so workspace path anchors resolve into the fixture. 0.3.0 coverage downgrades the ledger per test.
- D16 Crash and race tests need no production hook. Crash states are arranged (run `--apply`, restore pre-run bundles or log bytes to simulate the crash point, rerun); the in-lock recheck is proved by calling imported `applyCadenceCommit` against a ledger holding an open cycle; a concurrent `--apply` pair asserts the single-cycle invariant with order-independent assertions.
- D17 Admin skill. `admin-satellite-publish-cadence` keeps frontmatter and steps 1-2, runs `bun <E> --network-root <root> --apply` through Bash with no Skill call, builds the receipt from exit code plus last log line plus ledger (exit 0 with log `cycle_id` set is `opened`; `UPDATE_CYCLE_OPEN` on stderr is `open_exists` with the ledger's open cycle; exit 0 with null `cycle_id` is `none`; any other failure surfaces, no receipt), keeps the `drip_history` append and STATUS.html regen, and returns the receipt as final output followed by the parent-entry block: verbatim `enter-blueprint.ts satellite-network-v2 --bind network_id=<id>` (no `--at`, lands at phases[0] per `resolveBlueprintChecked`), skip when state.md already holds v2 with that binding and `phase_entered_at` (epoch ms) greater than `Date.parse(opened_at)`, enter nothing on `none`. Must-not gains "never invoke Skill".
- D18 Entry tests spawn `enter-blueprint.ts` with `TEST_SPEC_ROOT_ENV` pointing at an empty temp dir and no `CLAUDE_PROJECT_DIR` override (real repo manifests, sandboxed state, root-fallback `orchestrator/state.md`). The test mirrors the parent skip logic in TS and asserts entered-at newer than `opened_at` plus no re-entry on repeat. Never touches the real `.spec`.
- D19 Scope boundary. Untouched: workspace operator-config schema, its examples, the fixture-network control config, v1 blueprint rows, and `schemas/page-inventory.schema.json` (v1 handoff chains still resolve; the file is harmless). Follow-up L1 covers the dead operator keys. Consequential edits outside design's Owned list, each justified by a red tree or a stale doc of the deleted feature: `scripts/validate-schemas.ts` (crashes on the missing inventory file), the three subroutine docs (D13), and the workspace README drip paragraph (D-docs line below).
- D20 Skill versions stay as-is; no test pins them.
- D21 `run_id` is one `randomUUID()` generated before drafting (design's step-3 placement cannot feed bundles) and threaded into every bundle including typed-empty, the log entry, and the cycle.
- D22 The log entry gains `cycle_id: string | null` (non-null exactly when this run committed) and `titles_dropped_duplicate: number`. No log schema exists.
- D23 Receipt `sites` are committed site ids on `opened`, open site ids on `open_exists`, and `[]` on `none` with `cycle_id` null.
- D24 Bundle-to-`UpdateIdea` mapping (schema-pinned, matches `ledger.schema.json` exactly): `new_articles` to `new_article` (title, page_kind, rationale); `refresh_without_rewrite` to `refresh` (slug from page_id, angle, rationale, source hash); `internal_links` to `internal_link` (slug from source, target_slug, anchors, source hash; rationale dropped); `outbound_authority_links` to `outbound_authority` (slug from source, target_url, anchors, source hash; rationale and domain dropped); `dilutor_refreshes` to `dilutor_refresh` (replace_url, three candidate urls; titles and verified dropped).

## Needed interfaces (consume only)

- `openUpdateCycle`, `closeCycleSite` (test only), `UpdateIdea`, `UpdateCycle` from `lib/update-cycle.ts`.
- `updateNetworkLedger`, `NetworkLedger` from `scripts/satellite-ledger.ts`.
- `currentSnapshot` (engine), `publishSnapshot` (regenerate) from `lib/deployed-snapshot.ts`.
- `pageBodySha256` from content-weaver-contract; `treeHash` from tree-hash; `buildRecordFileHash` from build-record; `siteArtifactRoot` from network-paths.
- `enter-blueprint.ts satellite-network-v2 --bind network_id=<id>`; v2 manifest `bindings: [network_id]`.
- New: `applyCadenceCommit(ledger, cycle, patch)` in `scripts/cycle-commit.ts`; internal `sitePages(siteRoot, domainName)` in E.

## Acceptance criteria

- AC1 Every processed site builds pages from sitemap intersected with manifest with the exact field mapping; inventory type, both config fields, freshness check, flag, and trigger are gone from engine, defaults, docs, and tests (grep-absence, self-match-safe); a 0.3.0 network reads the same two files.
- AC2 Schema is `1.1.0`; `new_article` requires the enum `page_kind`; live drafts and canned fixtures set it; emitted bundles validate.
- AC3 Folded-title drops cover sibling titles and same-run drafts with first-wins order; the drop count is in the log entry.
- AC4 Every bundle carries the run's `run_id`, equal to the log entry value.
- AC5 `--apply` on 0.4.0 refuses open-cycle before drafting, refuses missing and mismatched baselines naming the site, maps every idea per D24 with source hashes from criterion 1 bodies, commits one cycle through the atomic primitive with the in-lock recheck, leaves handed-off sites out, and keeps the drip patch; 0.3.0 keeps the drip patch only.
- AC6 `--apply` on 0.4.0 drafts in memory, checks read-only, commits, writes bundles, appends the log; every refusal including the in-lock recheck leaves all bytes unchanged (hash assertions).
- AC7 The admin skill runs the engine over Bash with `--apply`, asks nothing, returns the D23 receipt, and documents the verbatim parent entry, skip rule, and none case.
- AC8 `test/run-fixture.ts` holds one case per brief item: T1 missing sitemap plus manifest; T2 sibling title drop; T3 open-cycle no-write rerun; T4a missing snapshot; T4b mismatched snapshot; T5 handed-off bundle without cycle entry; T6 repeated positional id across two cycles; T7 0.3.0 without `update_cycles`; T8 stale-inventory test deleted; T9 edited body hash flows to `source_body_sha256`; T10a commit-then-crash rerun; T10b bundles-then-crash rerun; T10c race (unit plus concurrent pair); T11 receipt-then-crash enters v2 once; T12 two-network isolation.
- AC9 `bun run hooks:typecheck`, `bun run hooks:verify`, and `framework:verify:core` pass, and the cadence fixture passes.

## Ordered checklist

1. E types and args: delete inventory types, config fields, freshness check, flag, trigger branches; widen local ledger type with `update_cycles` and typed `09-deploy` log entries; `handed_off` classifies like `live` per D7. Criteria AC1, AC5.
2. E `sitePages` plus `pageBodySha256` import plus sitemap pre-read per D1-D2. AC1.
3. E `run_id` once (D21), `page_kind` live drafts (D6), global dedup (D3-D4), post-suggest enum assert, `titles_dropped_duplicate`. AC2, AC3, AC4.
4. New `scripts/cycle-commit.ts` (D12) plus idea mapping (D24) plus prebuilt bundle bytes plus D8/D9/D10/D11 main flow and log fields (D22). AC4, AC5, AC6.
5. Schema `1.1.0` plus `data/drip-suggestions.example.json` (`run_id`, `page_kind`). AC2.
6. `data/cadence-defaults.json` drops the freshness entry. AC1.
7. `scripts/validate-schemas.ts` per D14. AC2, AC8.
8. `scripts/regenerate-fixture.ts` per D15 (0.4.0 ledger, site-9, baselines, canned `page_kind`). AC5, AC8.
9. `test/run-fixture.ts`: delete stale cases, refresh count and trigger assertions for site-9 and post-drop counts, add T1-T12 per D16 and D18. AC8.
10. `scripts/verify-shape.ts` required-subroutine rename. AC8.
11. `.claude/hooks/tests/test-satellite-network-paths.ts`: drop config keys and inventory write; write persona-covered halted sitemap; engine must exit 0. AC1.
12. `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`: drop the two `drip_cadence` keys (fixture is never schema-validated). AC1.
13. `.claude/hooks/tests/validate-handoff-schema.test.ts`: rename the `prep/load-site-pages` row, inputs unchanged. AC8.
14. Run `bun run skills:scan` and `bun run contracts:verify`; regenerate skill deps only if the verifier demands it.
15. Targeted verification, then `bun run hooks:typecheck`, `bun run hooks:verify`, then `framework:verify:core`. AC9.
16. Delete any scratch files created during implementation.

## Docs (one line each)

- `write-satellite-publish-cadence/SKILL.md` (agent): inventory language replaced with sitemap plus manifest source, cycle commit contract, and no-stale-flag dispatch.
- `write-satellite-publish-cadence/kit/quickref.md` (agent): wrapper flags, page source, `--apply` cycle behavior, and failure codes rewritten; `STALE_PAGE_INVENTORY` gone, `UPDATE_*` added.
- `write-satellite-publish-cadence/subroutines/prep/load-site-pages.md` (agent, renamed): loads sitemap plus manifest plus page bodies with freshness section deleted.
- `write-satellite-publish-cadence/subroutines/validation/preflight.md` (agent): missing-input list names sitemap, manifest, and persona instead of inventory.
- `write-satellite-publish-cadence/subroutines/finalize/atomic-write-per-site.md` (agent): never-write list drops page-inventory.
- `write-satellite-publish-cadence/data/cadence-defaults.sources.md` (human): freshness section and closing freshness-gate line deleted.
- `admin-satellite-publish-cadence/SKILL.md` (agent): Bash `--apply` step, receipt algorithm, and parent-entry block replace the Skill-call fork violation.
- `workspaces/seo/satellite-network/README.md` Drip Cadence Contract paragraph (human): page-inventory pattern sentence replaced with sitemap plus manifest source.

## Verification

- `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` (from repo root; AC8, T1-T12).
- `bun .claude/skills/write-satellite-publish-cadence/scripts/validate-schemas.ts` and `.../verify-shape.ts`.
- `bun run test:satellite-network-paths`, `bun run test:cast-satellite-status-report`, `bun run test:satellite-network-blueprint`.
- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` (note `./` prefix).
- Self-match-safe grep: `page_inventory`, `PageInventory`, `STALE_PAGE` plus `_INVENTORY`, `accept-stale-inventory` absent from the skill tree and the three owned test refs (except historical strings in `plan.md`); stale-substring exclusions use concatenation, never raw literals.
- `bun run skills:scan`, `bun run contracts:verify`, `bun run hooks:typecheck`, `bun run hooks:verify`, finally `bun run framework:verify:core` (long; run with a 600s timeout or in background with log polling).

## Open limitations

- L1 The workspace operator-config schema still requires the two deleted keys and its examples still carry them; bumping `0.5.0` to `0.6.0` with a migration note is a separate follow-up (suggest `seed-issue` after merge).
- L2 The shared canned fixture drafts identical titles per site, so cross-site draft dedup empties `site-2` new articles in-fixture; production LLM drafts differ per site.
- L3 Handed-off sites re-qualify every run because they receive no ledger stamp (D7); operator call pending.

## Implementation notes (2026-09-28)

- `skills:typecheck` covers an explicit file list that excludes this skill's scripts, so E and `scripts/cycle-commit.ts` get no static gate; write typed code anyway and prove behavior through the fixture (refines checklist 4).
- Fixture `09-deploy` phase-log entries must satisfy `ledger.schema.json` `phase_log_item`; mirror deploy-core's completed entry with explicit `input_hash`, `output_hash`, `deliverables`, and `error: null` (refines D15).
- `detectRepoRoot` caches per process; engine and regenerate always run as fresh subprocesses under explicit env, so workers never switch `CLAUDE_PROJECT_DIR` inside one process (refines D15/D18).
- `test/run-fixture.ts` is not wired in `package.json`; workers run it directly with `bun` from the repo root (refines Verification).
- Brief-5 mismatch resolved 2026-09-28: cast's fixture config is preflight-validated against the operator schema, so its two dead `drip_cadence` keys stay (checklist item 12 reverted to no-change); schema cleanup remains follow-up L1.
- Repair r1 (2026-09-28, review A-F1): skipped/ineligible-site sitemap reads are opportunistic, so an unreadable file contributes nothing instead of crashing; processed-eligible corrupt sitemaps keep the file's existing raw-throw behavior, consistent with every other required read (persona, pools, ledger, manifest).
