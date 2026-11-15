# Plan: topic-stock-contract

Base: `cafcde718c`. Test commit: `a0c8e7d477`. Worktree: `/home/ivan/.akrogon/worktrees/framework/topic-stock-contract`.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md` (grounding index).
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (loader neighbour, `slugify`, `networkPoolPaths`).
- `.claude/skills/_shared/libraries/artifact-contract.ts` (`ArtifactPrefix`, `ArtifactLoadStop`, `parseWithSchema`, `loadJsonArtifact`).
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts:365-400` (schema compile + loader + stale-axis pattern to copy).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:357-460, 558-640` (`assertPoolSize`, `jointSelection`, `buildPages` pool reads and QA joint).
- `.claude/skills/_shared/scripts/site-draws.ts:86-150, 265-272, 614, 829-841, 1086-1145` (`PreviewFailure`, `PreviewArgs`, `previewFailure`, `previewSiteDraws` exclusions and the `generateSitemap` call).
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts:781-856, 993-1160` (`drawReport`, `parityGate`, `parseArgs`, `main` build order).
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md`, `kit/quickref.md` (docs to update).
- Lessons: `learnings/LESSONS.md:135` (thin real pipeline, check satisfiable at target scale), `:176` (repeat determinism is not historical byte compatibility, hence the base-pinned digest), `:256` (staged pool bytes drift sibling draws: each test arm restages).
- Gap: none found missing.

## Decisions

- D1 Record shape. One schema `.claude/workspaces/seo/satellite-network/schemas/topic-ownership.schema.json` for both the `--ownership` input and the frozen `pools/topic-ownership.json`: `{_schema_version: '1.0.0', binding: {config_sha256, page_records_sha256, qa_topics_sha256, qa_questions_sha256}, sites: [{site_id, record_ids, qa_topics, qa_question_slugs}]}`, every object `additionalProperties: false`, every list of non-empty strings. Ids: `record_id` (equals the record slug in the built pool), the QA topic string, the question slug.
- D2 Binding values. `config_sha256` = `configHash(config)` (dilutor-contract). Each stock hash = `sha256` of the stock file bytes, which the build writes as `stableJsonForHash(body)`; in build mode the expected hashes come from the staged candidate bodies, so they equal the hashes of the files later written. The judgment that writes the input reads them from the pools a build without ownership froze over the same observations (the test does exactly this). Brief/design note: the brief says "judgments file"; the design's B3 plus criterion 3's "binding to other stock" require the input itself to carry the binding, so it does.
- D3 Library `.claude/workspaces/seo/satellite-network/lib/topic-ownership.ts`, `ArtifactPrefix` gains `'TOPIC_OWNERSHIP'`. Exports: types `OwnedStock {record_ids; qa_topics; qa_question_slugs}`, `TopicOwnershipRow extends OwnedStock {site_id}`, `OwnershipBinding`, `TopicOwnership`, `OwnershipAxis = 'config' | 'page_records' | 'qa_topics' | 'qa_questions'`; `parseTopicOwnership(value, file)` (schema, `TOPIC_OWNERSHIP_INVALID`), `loadTopicOwnership(file)` (`loadJsonArtifact`: `_MISSING`, `_UNREADABLE`, then parse), `ownershipStaleAxis(record, expected): OwnershipAxis | null`, and `bindTopicOwnership(record, file, expected: {binding, siteIds, recordIds, qaTopics, questionSlugs}): TopicOwnership`, which throws `TOPIC_OWNERSHIP_STALE` naming the first stale axis in the field (`/binding/<axis>_sha256`), then runs the B5 checks, then returns the normalized record (D5). Check order: schema, stale, B5. One `ArtifactLoadStop` per refusal.
- D4 B5 checks, each `TOPIC_OWNERSHIP_INVALID` with field `/sites/<i>[/<list>/<j>]` and detail naming the site and the id: a row whose site is not in the config; a config site with no row (names the site); a site with two rows; an id absent from its stock list; an id listed twice anywhere (same row or two rows, detail names both sites); two QA topics whose `slugify` is equal anywhere (names both topics and both sites). Nothing checks meaning, wording or counts; the draw checks counts (D8).
- D5 Normalization on freeze: rows in config site order, each list filtered from its stock list in pool order (`stock.filter(id => owned.has(id))`). The frozen bytes then depend on membership only, so `network-plan` `poolHashes` (which hashes every file under `pools/`) is stable across list order.
- D6 Draw filter. `GenerateInput` gains `owned_stock?: OwnedStock`. In `buildPages`, when present, `recordPool` keeps a record only if `record_ids` holds its `record_id`, `qaTopics` only topics in `qa_topics`, `qaQuestions` only questions whose slug is in `qa_question_slugs`; each filter is a `Set` membership test over the pool in pool order, applied where the existing exclusion filters run, before `jointSelection`. `resolveCounts` already runs first and is untouched, so counts and the PRNG sequence up to the joint draw are unchanged. Absent `owned_stock`, no filter code runs (criterion 5). B12: the live-route record and QA exclusions stay and still apply alongside ownership; with disjoint ownership they remove nothing extra.
- D7 Preview input. `PreviewArgs` gains `ownership?: TopicOwnership`. `previewSiteDraws` passes `owned_stock` = the row whose `site_id` is the current config site to every `generateSitemap` call when `args.ownership` is set, nothing otherwise. The preview trusts a record already bound by `bindTopicOwnership` (build) or loaded by the caller; it does not re-check. `network-plan.ts` is not changed (theme-owned-research-plan loads the frozen record there).
- D8 Failure projection. `assertPoolSize(have, need, code, details)` emits `{...details, need, have}` (replacing `pool_size`/`required`; no reader of those keys exists, `grep` at base). Every caller passes `page_kind`: the five criterion-4 codes (QA guards gain `site_id` and `page_kind` `topic_cluster` / `question_detail`), plus `SLUG_POOL_TOO_SMALL` (has it), `NEIGHBORHOOD_POOL_TOO_SMALL` (`service_city`), `QA_GEO_SCOPE_POOL_TOO_SMALL` (`geo_cluster`), per the brief's "every pool-size refusal". Group-capacity details already carry `page_kind`, `need`, `have`. `PreviewFailure` gains `page_kind?: string`; `previewFailure` copies it when a string. `drawReport` prints `<site_id>: <CODE> [<detail>] [page_kind <k>] [need <n>] [have <n>]`. The site is the config site id already prefixing the line. No new code, no new guard.
- D9 CLI. `build-pools.ts --ownership <path>`, build mode only. `--ownership` with `--check` is a usage error (exit 2). In `main`, after `buildFiles`, `checkPoolFile`, the count check and `assertPoolsSmellClean`, and before the scratch parity gate: `loadTopicOwnership(path)` then `bindTopicOwnership` against the config hash, the staged stock bodies and the config site ids. The bound record goes to `parityGate` (new optional `ownership` arg) and on to `selectFitSites({..., ownership}, 'plan')`. After the gate passes, `topic-ownership.json` is written with `stableJsonForHash` through the same tmp-then-rename loop as the pools. `main`'s catch turns an `ArtifactLoadStop` into `HALT: <message>` and exit 1. No refusal writes anything (all checks precede the first write).
- D10 Open question answered: `--ownership` on a recorded network is refused with `HALT: TOPIC_OWNERSHIP_INVALID: <path>: the plan froze pools/; ownership is accepted only before the plan is recorded`, exit 1, before `runRecordedBuild` writes. Ignoring it would silently drop an input. predeploy-topic-stock-refresh may later open that route.
- D11 `--check` and `runRecordedCheck` are unchanged: they do not read `pools/topic-ownership.json`. A build without `--ownership` writes no ownership file and leaves an earlier one in place.

Open limitations (real, carried forward):

- L1 Until theme-owned-research-plan, `--check` certifies today's draw even when a frozen ownership exists, and `network-plan` ignores the record.
- L2 The judgment step must copy the binding from pools frozen by a build without ownership (D2); theme-owned-research-plan owns producing it.

## Units and waves

Serial-solo: every unit edits the shared draw path or depends on the previous one, and all use the same proof files.

- Wave 1, U1 library and schema. Owns `lib/topic-ownership.ts`, `schemas/topic-ownership.schema.json`, `artifact-contract.ts` (`ArtifactPrefix`). Needs nothing.
- Wave 2, U2 draw filter and failure projection. Owns `generate-sitemap.ts`, `site-draws.ts`. Needs U1 (types).
- Wave 3, U3 pool build. Owns `build-pools.ts`. Needs U1, U2.
- Wave 4, U4 docs. Owns `subroutines/finalize/build-pools-file.md` (`--ownership` flag and its order in the build, `TOPIC_OWNERSHIP_*` halts, `POOL_DRAWS_FAILED` line with `page_kind`), `kit/quickref.md` (halt table rows for the four `TOPIC_OWNERSHIP_*` codes). Not touched: `subroutines/discovery/search-pools-citations.md` (B1 keeps its bytes; its "naming the site and its need/have" stays true), `SKILL.md` (no flag list), `network-plan` docs (no change).

Shared test resource for all units: the temporary networks the test files build; no live fixture, account or site.

## Criteria, observations and tests

Commands run from the worktree. All tests build temporary networks inside the test from the plumbing fixture network; no model or outside call. Rerun trigger for every row: any change to `generate-sitemap.ts`, `site-draws.ts`, `build-pools.ts`, `lib/topic-ownership.ts`, the schema, the fixture network files or `page-mix-tables.json`.

### C1 Owned draw on a three-site network

- Boundary: `build-pools.ts` `main` with `--ownership`, then `previewSiteDraws` with the frozen record read from `pools/topic-ownership.json`. Network: fixture sites 2 (review), 3 (info), 4 (local_qa); topical stock replaced in the test by labelled synthetic stock, three narrow themes per pair; each site owns theme 0 of its kinds, empty lists for kinds it lacks, two themes per kind unowned surplus.
- Before: build ignores `--ownership`, writes no record, the draw is theme-blind. After: build exits 0, freezes the record with the binding the test read; every topical page id of each site is in its row, no id on two sites, per-site per-kind counts equal the bypassed draw's (seeded counts).
- Deliberate break: the same check over the bypassed draw (no ownership, same stock) must report violations (probe at base: 30).
- Catches: a site drawing another theme's pages (#583).
- Test: `topic-ownership.test.ts` "criterion 1 ...". Command: `bun test --isolate ./.claude/skills/arch-discover-providers/test/topic-ownership.test.ts -t "criterion 1"`. Size: seconds.
- Conditions:
  - Each site only its own stock, all three pools. Decision D6. Break: filtering records but not topics or questions. Case: site-4's `topic_cluster` groups and `question_detail` slugs are checked against its row.
  - The row matches the site drawn, across the config-order loop in `previewSiteDraws`. Decision D7. Break: passing an earlier iteration's row. Case: the per-site membership check fails for every later site.
  - Seeded counts. Decision D6 (filter after `resolveCounts`). Break: filtering before counts are drawn or drawing counts from the filtered pool. Case: `kindCounts(owned)` equals `kindCounts(bypassed)`.
  - No id on two sites. Decision D4 (refused at build) plus disjoint ownership; traced: the existing cross-site `excludedRecordIds` and QA exclusions still run, so even an overlap could not double-draw. Case: the holder map in `ownedViolations`.
- Red at base: `check c1-4-base-red: 1 .../implementation/check-c1-4-base-red-1794602750910-3679022.log`: "the build must freeze pools/topic-ownership.json, Expected: true, Received: false".

### C2 Reordered ids give an identical preview

- Boundary: two builds with `--ownership` (same membership, every list and the row order reversed) and two previews, one with the frozen record and one with the reordered record as given.
- After: frozen record bytes identical; preview bytes (site status, sitemap, record draws, dilutor counts) identical. The preview has no clock input; the seed is the config hash, unchanged.
- Catches: a plan that moves when the judgment lists ids in another order.
- Test: `topic-ownership.test.ts` "criterion 2 ...". Command: `bun test --isolate ./.claude/skills/arch-discover-providers/test/topic-ownership.test.ts -t "criterion 2"`. Size: seconds.
- Conditions:
  - Membership, not list order, decides the draw. Decision D6 (filter iterates the pool, tests a `Set`). Break: building the pool from the ownership list order. Case: the reordered record passed straight to the preview must give the same bytes.
  - The frozen bytes depend on membership only. Decision D5. Break: writing lists as given. Case: frozen bytes equal.
  - Red at planning for the violation itself is not producible: base has no ownership path to violate. Recorded reason; implement shows the case red with a temporary list-order filter before committing D6.
- Red at base: same log as C1, "criterion 2" fails reading the absent `pools/topic-ownership.json` (ENOENT at `readFrozen`).

### C3 Invalid or stale ownership refused before any pools write

- Boundary: `build-pools.ts` `main` with `--ownership`, run after a build without ownership froze the stock; `pools/` tree bytes snapshotted before the refused run.
- Cases (each a test): unknown record id, unknown QA topic, unknown question slug (`INVALID`, names site and id); record id on two sites (`INVALID`, names both sites); two QA topics emitting one slug on two sites (`Frozen Pipes alder` owned by site-4, `Frozen Pipes Álder` added to the stock and listed by site-2; slugs equal, case-insensitive strings and smell keys differ; `INVALID` names both sites and the topic); missing config site (`INVALID`, names `site-2`); repeated site row (`INVALID`, names `site-3`); binding to other page records and to another config (`STALE`, names `page_records` / `config`); missing file (`TOPIC_OWNERSHIP_MISSING`) and unreadable file (`TOPIC_OWNERSHIP_UNREADABLE`). Each: exit 1, `pools/` bytes unchanged, no `topic-ownership.json`. Pass side: C1's record (surplus unowned stock, empty lists) builds.
- Catches: a plan drawn from stock the record was not made for; two sibling sites owning one topic.
- Test: `topic-ownership.test.ts` "criterion 3 ...". Command: `bun test --isolate ./.claude/skills/arch-discover-providers/test/topic-ownership.test.ts -t "criterion 3"`. Size: seconds.
- Conditions:
  - Refused before any write. Decision D9 (all ownership checks precede the parity gate and the write loop). Break: binding after the write loop. Case: `treeBytes(pools)` equal before and after, and no frozen record.
  - Stale binding names the axis, not an id. Decision D3 (stale before B5). Traced: with a stale binding the ids may not exist in the staged stock, so B5 first would misreport as unknown ids; the stale cases keep valid ids, so either order passes them, and the stale-first order is fixed in D3.
- Red at base: same log, every "criterion 3" case: "build must refuse ... Expected: 1, Received: 0".

### C4 Short owned stock names site, kind, need, have

- Boundary: `build-pools.ts` `main` with `--ownership` whose row for one site is cut below the seeded need read from the sufficient owned draw of the same network (probe at base: site-3 hubs 2, articles 10; site-4 topics 4, questions 38).
- Cases: `PAGE_RECORD_POOL_TOO_SMALL` (site-3 owns 1 hub; line `page_kind topic_hub need 2 have 1`), `PAGE_RECORD_GROUP_CAPACITY` (2 hubs, 9 in-group articles plus another theme's articles; `page_kind article need 10 have 9`), `QA_TOPIC_POOL_TOO_SMALL` (`page_kind topic_cluster`), `QA_QUESTION_POOL_TOO_SMALL` (`page_kind question_detail`), `QA_TOPIC_GROUP_CAPACITY` (`page_kind question_detail`). Each: exit 1, `HALT: POOL_DRAWS_FAILED:`, the exact line `<site>: <CODE> page_kind <k> need <n> have <m>` with `n` the seeded count and `m` the owned count on hand, no frozen record. Sufficient-stock side: C1.
- Catches: a theme too narrow to fill the draw failing silently or without an actionable count (shortage fork 1a).
- Test: `topic-ownership.test.ts` "criterion 4 ...". Command: `bun test --isolate ./.claude/skills/arch-discover-providers/test/topic-ownership.test.ts -t "criterion 4"`. Size: seconds.
- Conditions:
  - The line carries `page_kind`, `need`, `have` from the generator to the printed line. Decision D8 (`assertPoolSize` details, `previewFailure` copy, `drawReport` print). Break: `previewFailure` not copying `page_kind`. Case: the exact-line assertion. Red at base shown by the no-ownership case below (C5), which runs through the same three functions.
  - The draw uses the owned stock in the build's gate, not the full stock. Decision D9 (ownership passed to `parityGate`). Break: gate called without ownership. Case: each short row must refuse although the full stock fills the draw.
- Red at base: same log, every "criterion 4" case fails reading the absent frozen record.

### C5 Without ownership, outputs as before; failed draws gain the fields

- Boundary 1: `build-pools.ts` `main` without `--ownership` on the unchanged 4-site fixture network, then `previewSiteDraws`. After: exit 0, no `topic-ownership.json`, sha256 of the preview bytes equals `be02707b...a9ad0660`, recorded from this test at base `cafcde718c` (two green runs). Test `topic-ownership-absent.test.ts`. Command: `bun test --isolate ./.claude/skills/arch-discover-providers/test/topic-ownership-absent.test.ts`. Size: seconds.
- Boundary 2: existing `build-pools.test.ts` "sufficient totals with thin topic groups halt --check naming site, need and have" (no ownership) now also expects `site-2: QA_TOPIC_GROUP_CAPACITY page_kind question_detail need 32 have 21`. Command: `bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts -t "thin topic groups"`. Size: seconds.
- Boundary 3: the existing suites, the design's validation guidance: `bun run test:satellite-network-plan` (base 274 pass, 1 fail outside the leaf: "one link-plan schema > the write-network-link-plan copy is gone and no file references its path"), `bun run test:satellite-anatomy` (27 pass), `bun run test:provider-discovery` (146 pass at base plus this leaf's new cases). Expectations change only for the richer failure lines. Size: minutes. Plans through `network-plan.ts` take the same no-ownership path (D7), so these suites cover them.
- Catches: a planned network moving although no ownership was supplied (B11).
- Conditions:
  - Absent ownership leaves pool order and PRNG use unchanged. Decision D6. Break: any reorder of a pool when ownership is absent. Case: the pinned digest. Red: `check c5-red-pool-order: 1 .../implementation/check-c5-red-pool-order-1794602744054-3675171.log` with a temporary `records.slice().reverse()` in `buildPages` (reverted): "Expected be02707b..., Received d3268e4b...". Green at base: `check c5-base-green-1: 0 ...check-c5-base-green-1-1794602736580-3671544.log`, `check c5-base-green-2: 0 ...check-c5-base-green-2-1794602736930-3672041.log`.
  - A build without `--ownership` writes no record. Decision D11. Case: `existsSync` false.
  - Failed draws keep their codes and gain the fields without ownership. Decision D8 (the details come from the generator whatever the ownership). Case: boundary 2. Red: `check c5-line-base-red: 1 .../implementation/check-c5-line-base-red-1794602788244-3700271.log`: received `site-2: QA_TOPIC_GROUP_CAPACITY need 32 have 21` without `page_kind`. Traced for the pool-size codes: the same `assertPoolSize` → `previewFailure` → `drawReport` path, proven with ownership in C4.

### Checks

- `cheap` (`akrogon run-check --name cheap ...` from config) covers typecheck, lint, contracts and `test:satellite-fixture-network`. Known at base: `test:satellite-fixture-network` fails at per-site-deploy-preflight `SITEMAP_FINALIZER_STALE`, outside this leaf (forks/shortage-and-recording.md F-HEAD); judged under the red-check rule if it is red.
- The two new test files typecheck clean under the `skills:typecheck` flags at base (`tsc` on the two files, no diagnostics); `skills:typecheck` itself: `check tests-typecheck-base: 0 .../check-tests-typecheck-base-1794602799754-3703241.log`.

## Docs

- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md`: `--ownership`, `TOPIC_OWNERSHIP_*` halts, the `POOL_DRAWS_FAILED` line format with `page_kind`.
- `.claude/skills/arch-discover-providers/kit/quickref.md`: halt rows for `TOPIC_OWNERSHIP_MISSING`, `_UNREADABLE`, `_INVALID`, `_STALE`.
- No other agent or human doc is affected.

## Grants and credentials

No grant, no paid or live operation, no credential named by the design; `akrogon status` shows no `Missing:` line.
