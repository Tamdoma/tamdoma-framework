# Plan: coverage-page-inventory

Debate is off (`debate: "no"`); synthesis derived directly from brief and design.

## Context

The coverage entry (`scripts/service-page-coverage.ts`, merged under coverage-unavailable-guard) emits one `unavailable` `CoverageFinding` per `cluster.csv` row and never reads `page_inventory`. This leaf implements the taken fixed counting rule. The inventory producer (technical-page-inventory) is merged: `build-page-inventory.ts` maps `Internal:All` into `page_inventory` inside the pack's `findings.json` (`{crawl_root, site, crawl_date, manifest_status, rooted_at_site_root, source_file, pages[]}` with per-page `address, status_code, content_type, indexability, canonical{state,target}, title, h1, incomplete[]`).

Robert's recorded export reproduces the pinned counts exactly under the rule below (validated on the fixture this pass): air-conditioning 7, heating 17, water-heaters 2, oil-delivery 2, indoor-air-quality 5, with the two `/heating/oil-delivery/` pages counted in both clusters and all `/blog/` paths excluded.

## Decisions

- D1. `service-page-coverage.ts` is extended, not replaced. CLI unchanged (`--manifest`, optional `--shared-pack-root` still bound to the recorded `technical_pack`). All guards stay: `verifyPack` before any read, `PACK_MISMATCH`, `PACK_CHANGED` on drift. When the verified pack's `findings.json` lacks `page_inventory` (absent key, or replaced by a `data_not_available` handler gap — same observable), the entry emits today's all-`unavailable` rows byte-compatibly (no `crawl_date`, `not_live_pages`, `unresolved_pages` or `unclear_pages` keys). With `page_inventory` present it evaluates the fixed rule per D2-D8.
- D2. Eligibility and matching, verbatim from the taken fork, validated on Robert's export:
  - Excluded section names (the merged historical list): `blog, blogs, news, tag, tags, category, categories, author, authors, feed, feeds, rss, sitemap, robots`. A page whose URL pathname contains any segment equal (case-insensitive, whole segment, unnormalized) to an excluded name never enters any cluster's sets. Applies at any depth.
  - Segment tokens: split the lowercased path segment on `-` and `_`. Plural tolerance: strip one trailing `s` from tokens and phrase words (length > 1). A phrase matches a segment when its normalized words occur consecutively in the segment's normalized tokens. A page matches a cluster when any phrase matches any segment. One page may match several clusters.
  - Cluster → taxonomy key: `normalizeLabel(clusterKey) === normalized_label` — `normalizeLabel` is the existing pull-rebuild rule (`toLowerCase`, non-`[a-z0-9\s]` → space, collapse) and must be exported from `scripts/lib/pull-rebuild.ts`, along with `DEFAULT_CLUSTER_TAXONOMY` for the default-flag run (D5).
  - Counted: `status_code === 200`, `indexability === "Indexable"`, `content_type` starts `text/html`, `canonical.state` ∈ `{none, self}`, `incomplete` empty, not excluded, not marked-unclear for that cluster. `service_page_urls` = matched addresses sorted; `service_page_count` = its length.
  - `canonical.state === "other"` pages are resolved duplicates of a canonical page; they are excluded from `counted`/`unresolved`/`not_live` entirely. If their canonical target is itself an eligible page, the count is already covered; if not, the page still proves nothing absent — duplicates are not boundary evidence. (Notes for review.)
  - `unresolved` per cluster: matched pages with `incomplete` non-empty (covers `conflicting` canonical and missing facts).
  - `not_live` per cluster: matched HTML pages with `status_code !== 200` or `indexability !== "Indexable"`. Entries: `{url, status_code, indexability, seed: "fix-this-page"}` — fix advice lives on the page entry, the finding-level `recommendation_seed` stays for the add-page seed only.
- D3. Cluster statuses: `zero` (0 counted), `one` (1), `covered` (≥2). Veto → `unavailable` when `counted + unresolved + marked-for-cluster` can cross the band boundary, i.e. `counted + u + m > bandTop(counted)` where bandTop = `c` if `c ≤ 1` else `c` for `c ≥ 2` — concretely: `counted ≤ 1` and `u + m ≥ 1`. `counted ≥ 2` never vetoes. Unavailable reasons: `unresolved-candidate:<n> page(s) could move the count` and `unclear-mark:<page>`; multiple compose (`;`-joined, deterministic order). Vetoed rows still carry `source_used: "technical-seo-audit"` and `crawl_date`.
- D4. Unclear-marks file contract (this leaf owns it): `<run_root>/analysis/coverage-unclear-marks.json`, a bare array of `{page: string, cluster_id: string}` written by the agent stage after reading the entry's first-pass output. `page` is a URL or path — matched by pathname. `cluster_id` is the finding's `cluster_id` (normalized label). Absent file = no marks. Malformed JSON or non-array entries refuse `MALFORMED_UNCLEAR_MARKS` naming the file. The subroutine doc sequences: run entry → inspect `service_page_urls`/`not_live_pages`/`unresolved_pages` → write marks (or none) → rerun entry. The entry is idempotent; the second run's output is final.
- D5. Taxonomy source flag: `manifest.cluster_taxonomy_source` ∈ `{"analyst","default"}`, written by `prep/target-resolution` at step 9-10 — `"analyst"` when the resolved vocabulary file's `cluster_taxonomy` is a mapping (including `{}`), `"default"` when absent/non-object/array. Coverage treats absent flag as `"default"`. Phrases come from `manifest.target_site_tokens.cluster_taxonomy` when it is a non-array mapping else `DEFAULT_CLUSTER_TAXONOMY` (same resolution `resolveClusterTaxonomy` applies, so coverage never invents the vocabulary the clusterer used). A `cluster.csv` row whose `normalized_label` maps to no taxonomy entry is `unavailable` with `cluster-not-in-taxonomy:<label>` — counted evidence cannot be trusted for an unknown cluster.
- D6. Seeds and severity (design 2a + criteria 3-4):
  - `zero` gets `recommendation_seed` ∈ `add-service-page-small-cluster` (<3 anchors) | `-medium-` (3-10) | `-large-` (>10) **only when all four gates hold**: `page_inventory.manifest_status === "complete"`, `page_inventory.rooted_at_site_root === true`, `cluster_taxonomy_source === "analyst"`, `not_live` and veto empty. Seed text wording (rendered by the report docs, not the script): no page found in the dated crawl; add one or confirm the service is not offered — the script stores the crawl date in `crawl_date` and the seed name; sentence wording is the renderers' job.
  - `zero` with not-live matches: no `recommendation_seed`, no `severity`; the dead/redirected/noindex pages are listed in `not_live_pages` each with `seed: "fix-this-page"`.
  - `one`, `covered`: no `recommendation_seed`, no `severity`. `not_live_pages` are still listed on `one`/`covered` rows (fix-this-page is per-page evidence, not a cluster recommendation).
  - `severity` (`high`/`medium`/`low` per the existing anchor-count table's zero row) is emitted only with the add-page seed.
  - Finding shape gains `crawl_date` (verbatim `page_inventory.crawl_date`) on every inventory-backed row; `not_live_pages`, `unresolved_pages`, `unclear_pages` arrays emitted only on inventory-backed rows.
- D7. `run-diff.ts` coverage baseline: `readPriorPack` returns a new `PriorPack` arm — when prior `findings.json.coverage_findings` is an array whose entries all lack a `crawl_date` string (empty array included), the diff is normal but `RunDiff` gains `coverage_baseline: { reason: "prior coverage_findings predate inventory crawl_date" }` and every `service_page_coverage` row reports `prior_state: "unavailable"`, `changed: false`. Prior rows with dates diff normally. Existing rules stay: missing cluster → `unavailable` never `zero`; `changed` false when either side unavailable. `libraries/run-diff-contract.md` gains the field, the baseline semantics section entry, and hard-fail ordering note.
- D8. Doc surfaces and recordings (standing design):
  - `subroutines/analysis/service-page-coverage.md` — rewritten for the counting rule: output shape fields, matching rule summary, marks-file contract and the two-pass procedure, gate/seed/severity rules, unavailable-reason enum (adds `unresolved-candidate`, `unclear-mark`, `cluster-not-in-taxonomy`).
  - `subroutines/prep/target-resolution.md` — new step writes `cluster_taxonomy_source`; verification checklist + outputs_written note.
  - `subroutines/phases/whole-skill-analysis.md` — coverage step names the marks rerun.
  - `subroutines/report/render-team-report.md`, `render-client-report.md` — section 9/12 coverage rules: crawl date shown with each coverage line; add-seed lines show the dated-crawl wording; `not_live_pages` rows get fix-this-page lines; `covered`/`one` render counts, never "adequate"; `coverage_baseline` renders a baseline notice instead of prior-state deltas; `unavailable` behavior unchanged.
  - `subroutines/analysis/findings-consolidate.md` — checklist line: `coverage_findings` passes through verbatim including `crawl_date`, `not_live_pages`, `unresolved_pages`, `unclear_pages`. No procedure change.
  - `libraries/run-diff-contract.md` — `coverage_baseline` field + semantics.
  - `SKILL.md` — subroutine table row updated; `routes:` gains `target-resolution` (needed for its stage capture); coverage row already exists.
- D9. Spine wiring (criterion 8 + standing design):
  - New one-shot pack writer `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts`: writes `findings.json` `{findings: [], provenance: {target_host: SITE}}` beside the committed `test-audit-technical-seo/kit/fixtures/internal-all-robert/` export, runs the real `build-page-inventory.ts` (manifest.site already `https://page-inventory.ref.test/` — the export is already host-rewritten; the writer injects a `manifest.site` override only if needed), and copies the result to `<workspace>/.spec/shared/deliverables/seo/technical-seo-audit/page-inventory-ref-test/findings.json`. Deterministic bytes across machines (no consumer-path embed) → `findings_sha256` is recorded-ready.
  - `capture-audit.ts` seeds the pack into the consumer workspace and records `technical_pack` in the seeded manifest (same JSON-mutation pattern as `disavow_justification` today); also seeds `cluster_taxonomy_source: "analyst"`. Recordings gain `tech-pack/findings.json` + `pack-manifest.json` (the mapper's manifest used), tokenized like run files.
  - `replay.ts` gains `seedTechPack(workspaceRoot)` (restore recorded pack bytes + recompute binding into the seeded manifest) and the spine test replays the recorded marks file (`output/analysis/coverage-unclear-marks.json`) into the run root **before** `runCoverage`. The subroutine doc now instructs the agent to always write the marks file (empty `[]` when nothing is unclear), so the recording always carries it and the replay step is unconditional.
  - Re-capture, in order (each `claude -p` under the operator login already proven in `proofs`): `capture-audit.ts --case analysis-happy` → `capture-audit.ts --case analysis-second` (materializes the new happy recording, promotes it) → `capture-review.ts` (seeds from the new happy tree) → the new `kit/fixtures/recordings/coverage-page-inventory/capture.ts` driver recording route `target-resolution` (seeded manifest + seeded `target-vocabulary.yaml` carrying `cluster_taxonomy`; property proved: the stage writes `cluster_taxonomy_source: "analyst"` into `manifest.json`). Driver template: `kit/fixtures/recordings/coverage-unavailable-guard/capture.ts`.
- D10. Reachability: `test:backlink-coverage` already lists under `framework:verify:rest-b` and now runs both coverage test files. `test:backlink-audit-spine` unchanged (selftest-listed). `skills:typecheck` gains the two new scripts (`build-slice-technical-pack.ts`, the new capture driver). No `test-changed-ownership.json` entries: single-skill-path ownership is auto-detected.

## Read-first

- `.claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts` (entry being extended; guards, CSV reader, writeJsonAtomic)
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/run-diff.ts` (`readPriorPack` arms, `coverageStates`, `diffCoverage`, `RunDiff`)
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` (`resolveClusterTaxonomy`, `DEFAULT_CLUSTER_TAXONOMY`, `normalizeLabel`, `aggregateClusters` → `normalized_label` is the normalized cluster id)
- `.claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts` (writer of the schema consumed)
- `.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/` (recorded export; 425 rows, 145 eligible, host `page-inventory.ref.test`)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/coverage/robert-taxonomy.yaml` + `no-inventory-pack/` (this leaf's recorded taxonomy; the guard's no-inventory pack)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md`, `subroutines/analysis/anchor-cluster-keywords.md` (taxonomy precedence :40-60), `subroutines/prep/target-resolution.md` (manifest write step)
- `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md` (coverage union + migration-baseline pattern)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md` (:103 section-9 rule), `render-client-report.md` (:95-113)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` (:55 coverage step)
- `.claude/hooks/tests/backlink-audit-spine.test.ts` + `fixtures/backlink-audit-spine/{replay.ts,scripts/capture-audit.ts,scripts/capture-review.ts}` (spine machinery)
- `.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` (spawn/mkdtemp harness pattern), `test/_helpers/no-network.ts` (preload)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/capture.ts` (per-stage capture driver template)
- `learnings/LESSONS.md` — leaf artifacts live in the authoritative checkout's issues tree (2026-09-13); `bun test <path>` needs `./` prefix (2026-09-13)

## Needed interfaces

- `service-page-coverage.ts --manifest <path> [--shared-pack-root <dir>]`: unchanged CLI; on verified `page_inventory` emits the extended `CoverageFinding[]`.
- `CoverageFinding` additions (inventory-backed rows only): `crawl_date: string`, `not_live_pages: {url,status_code,indexability,seed}[]`, `unresolved_pages: {url,missing}[]`, `unclear_pages: {url,cluster_id}[]`; `source_used` gains `"technical-seo-audit"` as the counted-state value.
- `coverage-unclear-marks.json`: `[{page, cluster_id}]` at `<run_root>/analysis/`; agent-written, entry-read, `MALFORMED_UNCLEAR_MARKS` refusal.
- `manifest.cluster_taxonomy_source: "analyst" | "default"` written by prep/target-resolution.
- `RunDiff.coverage_baseline?: { reason: string }`.
- `pull-rebuild.ts` exports: `normalizeLabel`, `DEFAULT_CLUSTER_TAXONOMY`.
- `replay.ts`: `seedTechPack(workspaceRoot)`; marks-file pre-coverage overlay in `seedRun` consumers.
- `build-slice-technical-pack.ts <workspaceRoot>`: materializes the slice-host pack from the committed export via the real mapper.

## Checklist (waves)

Wave 0 (A, this pass — committed before product code):

- U0 test commit: `test/coverage-inventory.test.ts`, `kit/fixtures/coverage/robert-taxonomy.yaml`, spine-test additions in `.claude/hooks/tests/backlink-audit-spine.test.ts`, `package.json` (`test:backlink-coverage`).

Wave 1 (disjoint paths, parallel):

- U1 coverage entry — owns `scripts/service-page-coverage.ts` + the two `pull-rebuild.ts` exports. D1-D6. Shared test resource: none. Depends on: U0.
- U2 diff baseline — owns `scripts/lib/run-diff.ts`, `libraries/run-diff-contract.md`. D7. Depends on: U0 (spine test asserts the field).
- U3 doc surfaces — owns `subroutines/analysis/service-page-coverage.md`, `subroutines/prep/target-resolution.md`, `subroutines/phases/whole-skill-analysis.md`, `subroutines/report/render-{team,client}-report.md`, `subroutines/analysis/findings-consolidate.md`, `SKILL.md` (routes + table row), `.claude/hooks/tests/context-loading-coverage.md` if the scan moves it. D8. Depends on: U0.

Wave 2 (needs U1+U3 committed; createReplayConsumer refuses dirty trees):

- U4 spine machinery — owns `fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts`, `capture-audit.ts`, `capture-review.ts`, `replay.ts` seed/overlay changes. D9 first half. Depends on: U1 (entry semantics the capture must exercise), U3 (stage docs final before capture).
- U5 guard-recording driver + target-resolution capture driver — owns `kit/fixtures/recordings/coverage-page-inventory/capture.ts` + `README.md`. Depends on: U3.

Wave 3 (serial; each capture writes recordings its successor consumes):

- U6 captures: `analysis-happy` → `analysis-second` → `review-promote` → `target-resolution`. Restart boundary: one capture invocation per case; each rerunnable from a clean commit of U1-U5. Depends on: U4, U5.
- U7 final proof pass + `learnings/LESSONS.md` line if a reusable mechanism surfaced. Depends on: U6.

## Done-criteria proof map

| # | Criterion | Proof | Command | Catches | Size | Rerun trigger |
|---|-----------|-------|---------|---------|------|---------------|
| 1 | Robert counts 7/17/2/2/5, within-segment phrase match, plural-tolerant, any depth, exclusions any segment | `coverage-inventory.test.ts` "Robert inventory and taxonomy report the pinned cluster counts": real mapper on `internal-all-robert` → real rebuild entry on pull-slice inputs + recorded taxonomy → real entry; exact counts, `service_page_urls` length, `crawl_date`, no seed/severity, `/blog/` absent | `bun run test:backlink-coverage` | matcher, eligibility, exclusion or dedup regression | seconds | entry, matcher, fixture change |
| 2 | Unclear mark or incomplete/conflicting match crossing 0/1/2 → `unavailable` + reason | "unclear marks and incomplete matches veto boundary clusters": incomplete row vetoes 0, marked page vetoes 2→1, marked non-match vetoes its cluster, unaffected `one` stays | same | veto math, marks parse, cluster scoping | seconds | entry or marks contract change |
| 3 | Zero seeds only when crawl complete+rooted, analyst flag, no not-live, no veto | "zero seeds only under…": four gate cases each asserting seed/severity presence-absence | same | seed emitted on unproven zero or missing on proven one | seconds | entry gate change |
| 4 | Not-live listed separately with fix seed; `one` no seed/severity; `covered` never adequate | Robert case (301 rows land in `not_live_pages`), "one carries no seed…", zero-with-404 case in criterion-3 test | same | not-live leaking into counts, expand seed returning, severity on `one` | seconds | entry or finding shape change |
| 5 | Crawl date on every coverage result | "every inventory-backed finding carries crawl_date" + spine replay asserts every finding `crawl_date` | `bun run test:backlink-coverage` + `bun run test:backlink-audit-spine` | field dropped or only on some states | seconds | entry or spine change |
| 6 | Prior pack without `crawl_date` → coverage baseline; missing cluster never `zero` | spine test "a prior pack without crawl_date marks the run the coverage baseline": strips dates from the recorded prior pack, asserts `coverage_baseline`, prior_state `unavailable`, `changed` false, `baseline` false | `bun run test:backlink-audit-spine` | legacy prior silently diffed, zero default | seconds | run-diff change |
| 7 | No-findings site still counts pages | "pages count when the pack emits no technical findings": pack built with `findings: []` + inventory | `bun run test:backlink-coverage` | coverage keyed off findings array | seconds | entry change |
| 8 | Spine: selection, inventory, coverage real on upstream output, unclear marks replayed, feeds next stage | spine test "coverage stage runs for real on the recorded pack and replayed unclear marks" + existing byte-equality + consolidation-bind assertions on re-captured recordings | `bun run test:backlink-audit-spine` | seeded-pack wiring, marks order, stale recording | minutes | capture/replay/entry change |

Observed red this pass: `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-inventory.test.ts` — 6/6 fail, all `unavailable`/`undefined` where the new rule must count (entry stub). `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 36 pass, 2 fail: new coverage-stage case (no `technical_pack` in the recorded manifest) and the coverage-baseline case (no `coverage_baseline` in `RunDiff`).

## Blockers

None. `akrogon status` shows no `Missing:` lines (`env_names: []`); `claude -p` sessions reuse the operator login proven in `proofs` (session `6dce2365`, 2026-10-12). Robert's folders are read-only inputs.

## Implementation notes

- 2026-10-15, D3 correction: the planned veto text contradicts itself (`counted + unresolved + marked > bandTop` vetoes covered clusters on any mark while the same line says `counted >= 2 never vetoes`). The committed criterion-2 test pins the intended semantics: an unclear mark on a counted page vetoes when removal could cross the lower band edge (covered -> one when counted - mRemove <= 1; one -> zero when mRemove >= 1), and unresolved plus marked-not-counted pages veto when addition could cross upward (counted <= 1 and u + mAdd >= 1). Unresolved additions alone never veto a covered cluster (verified on Robert's export: heating has 10 unresolved matches beside its 17 counted). `unclear_pages` lists every mark for the cluster; the veto counts marks on counted pages for the downward edge and marks on all other pages for the upward edge.
- 2026-10-15, D9 correction: the recorded pack cannot ship as `pack-manifest.json` plus a rebuild step because `page_inventory.crawl_root` embeds the mapper-run absolute path — the pack's bytes, hence `findings_sha256`, differ per workspace. The pack's findings.json is recorded in the recording's `tech-pack/` dir with the same `<consumer>` tokenization as run-tree files; the manifest records the sha of the consumer-materialized pack and replay restores it and recomputes the sha to verify. No `pack-manifest.json` is needed. The Robert export is host-rewritten to the slice host (`fixture-heating.test`, one-shot `build-slice-technical-pack.ts`) so the pack honestly binds the audit target host; the pack lands at `.spec/shared/deliverables/seo/technical-seo-audit/fixture-heating.test/`.
- 2026-10-15, U3 scope: `context-loading-coverage.md` already lists `prep/target-resolution` and `analysis/service-page-coverage` rows, so no scan edit is needed.

- 2026-10-15, D9 second correction (review-B F3): the replay must not restore recorded pack bytes — restoring hides failures in the mapper, selection and sha binding that live sessions depend on. `seedTechPack` in `replay.ts` now derives the pack during replay: `build-slice-technical-pack.ts` runs the real `build-page-inventory.ts` mapper over the replayed slice, `select-technical-pack.ts select` finds and `verify` sha-checks it, and the seeded manifest's `technical_pack` is rewritten with the derived root and sha. The recorded `tech-pack/findings.json` remains as provenance only. Executable check: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — the seed-gate test plus the replay cases exercise the derived pack end to end.
- 2026-10-15, matcher correction (review-B F1): phrases match consecutive words inside ONE path segment only; the whole-segment-run acceptance was a defect and is removed (`ac repair` never counts `/ac/repair/`).
- 2026-10-15, bucketing correction (review-B F2): a candidate missing an eligibility fact (status_code/content_type/indexability) is `unresolved`, not `not_live`, so missing facts veto the boundary instead of emitting fix-page advice.
- 2026-10-15, doc correction (review-B F4): render docs gate on `coverage_baseline` field presence, not truthiness.
- 2026-10-15, driver correction (review-A F1): `test:audit-design-impeccable` never runs the recording capture; the script line is restored and `capture.ts` sits under `skills:typecheck`.

- 2026-10-15, F5 re-check correction (review-B round 2): a recorded-evidence consumer must preserve the recorded field it claims to verify — the positive arm never overwrites `cluster_taxonomy_source`; it asserts the recorded value is `"analyst"` and then asserts the seed. The non-analyst arm remains a separate input variant. Executable check: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts -t "analyst taxonomy"`.
- 2026-10-15, rebase onto `61038b18e` (competitor-brand-names): machinery files union-merged (site-tree seed/overlay + pack derivation; capture seeds the vocabulary and imports `competitor_brands`); all three recordings re-captured under the merged machinery; the stale `.spec`-absence assertion in the promotion-refusal test removed (the derived pack legitimately creates `.spec`; `packDir` absence is the unchanged-destination proof).

## Notes for review (design/brief conflicts surfaced, not resolved)

- `render-client-report.md`'s existing rule sends every `unavailable` cluster to Limitations verbatim; the new veto unavailabilities (`unresolved-candidate`, `unclear-mark`) ride the same rule, and the dated-crawl wording for add seeds lands in the render docs, not the script (seeds stay names). The script never emits prose the client report would print unchecked.
- `canonical.state === "other"` pages are dropped from all three sets (counted/unresolved/not-live) — simplest defensible reading of "distinct canonical pages"; if a reviewer wants an out-of-inventory canonical target to veto instead, that is a deliberate-behavior fork on evidence semantics.
- A cluster row with no taxonomy entry becomes `unavailable: cluster-not-in-taxonomy` — a new reason not enumerated in the design; chosen over silently zero.
