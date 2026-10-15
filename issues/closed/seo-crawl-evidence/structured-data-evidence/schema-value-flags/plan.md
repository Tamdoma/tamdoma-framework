# Plan: schema-value-flags

Leaf: the audit crawl's full export tier also pulls `Structured Data:Contains Structured Data`, a new script rebuilds each page's schema entities from the per-row export and flags self-ratings, cross-page hours conflicts and an incomplete main business entity as review-needed findings, and ingest plus triage consume `<run>/schema-values.json`. `debate: "no"` — direct synthesis from brief and locked design. `blocked-by: schema-capture` is satisfied on this branch: its `structured_data_extraction` manifest state, digest-pinned approved profile upload, `sd-controlled` fixture and replay evidence are all present at `63fab20bf`.

## Decisions

- **D1. Full tier gains exactly one bulk export.** `integrations/seo-spider/shared.ts` `EXPORT_TIER_FLAGS.full.bulkExport` appends `Structured Data:Contains Structured Data` (proven 24.3 name; emits `contains_structured_data_detailed_report.csv`). `collectManifestFiles` already inventories every `raw/` file into `manifest.files`, so the manifest line needs no code. No other tier, `exportTabs` or `saveReport` entry changes; the pull command already streams `--bulk-export` when the list is non-empty.
- **D2. Rule data is copied verbatim, hash-pinned.** `issues/chart/seo-crawl-evidence/rules/schema-value-rules.yaml` (SHA-256 `57bc507504b8fe368326191ab7adc4af584e906955b36fc17e8c22b3b447f161`) is copied byte-identical to `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml`. The file's own comments are the spec for identity, main entity, T1/T2 thresholds, hours normalisation, property lists, exclusions, empty values and nesting; the script reads it with `js-yaml` (already a dependency) and ingest/triage docs name the file without restating lists.
- **D3. New script `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts`, invoked positionally: `bun <script> <run folder>`.** It reads `<run>/manifest.json` and `<run>/raw/contains_structured_data_detailed_report.csv`, reuses `./lib/parse-csv` (quoted-field parser, BOM strip on header cell 0), and writes `<run>/schema-values.json` atomically via a sibling temp file + `renameSync`. Output shape per design: `run_id`, `rules` (`file`, `checked` from the rule file), `pages[].entities[]` (`format`, `identifier`, `types`, `properties` with nested entity objects; a repeated property predicate yields an array value), `unplaced`, `flags`.
- **D4. `not_captured` is a skip, never a flag.** When `manifest.structured_data_extraction` is absent, unknown or `not_captured`, the script prints a skip line and exits 0 without writing `schema-values.json` (criterion 6's "not processed"). Ingest's new rows, not the script, own the gap reporting: `schema-values.json` absent with extraction `enabled` emits `data_not_available`; absent with `not_captured` emits nothing. `C2`'s new step runs the script only on `enabled` runs, and the script's own gate keeps hand-run `not_captured` folders clean.
- **D5. Rebuild follows the recorded rows.** Per URL: `subject0` rows whose predicate is `JSON-LD`, `Microdata` or `RDFa` declare top-level entities and format; `http://www.w3.org/1999/02/22-rdf-syntax-ns#type` supplies `types` (schema.org prefix stripped); `http://schema.org/identifier` is the entity's `identifier` (`@id` or subject IRI) — a value equal to its own page URL counts as no identifier per the rule file; other `http://schema.org/<name>` predicates are properties; an object matching another subject of the same URL is a nested entity. A subject reachable from no `subject0` chain lands in `unplaced` with its URL and subject, reported, never dropped, and processing continues (exit 0).
- **D6. Ingest contract: the contains export is the script's input, `schema-values.json` is a Run Artifact.** `spider-findings-ingest.md` gains (a) a Bulk Exports row `schema-values-input` | `contains_structured_data_detailed_report` noting the file is consumed by `extract-schema-values.ts`, emits no findings of its own and is never `unrecognized-export` or a conditional gap; (b) a Run Artifacts row `schema-values` | `schema-values.json` — emit one site-scoped `schema-review` finding per flag carrying `rule`, `pages` and `evidence` verbatim, and one `schema-review` site finding listing `unplaced` rows when any exist; (c) `schema-review` appended to the allowed category set. Findings stay factual (no severity words) and never say "violation".
- **D7. Triage contract: `schema-review` → warning for flag findings, info for unplaced-row findings; fixability `review-needed` for all.** Rows go in the Severity and Fixability tables with wording "review needed", never "violation" or "manual action".
- **D8. Crawl step.** `whole-skill-crawl.md` gains a step between C2 and C3: when `manifest.json` `structured_data_extraction` is `enabled`, run `bun .claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts seo/<site-slug>/crawls/<timestamp>`; a `not_captured` manifest skips it. No script change to C1/C2/C3 text otherwise.
- **D9. Recorded replay extends the existing fixture run.** `integrations/tests/fixtures/seo-spider/sd-controlled/replay/` gains `raw/contains_structured_data_detailed_report.csv` (copy of the recorded CSV), `manifest.json` gains the matching `files[]` entry, and the implementation runs the script on `replay/` to write `schema-values.json`, then replays ingest → triage as model subroutines, regenerating `deliverable/findings.json`, `deliverable/findings-triaged.json`, `deliverable/remediation-plan.md` and updating `assertions.md` with the `schema-review` evidence (criterion 7).
- **D10. Live pull and fixture follow the chart protocol.** Under the crawl lock (grant-bounded, ≤3 crawls total this leaf): `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env bun integrations/_runner.ts seo-spider pull --url https://mdconsultingny.com/ --config technical-audit-v1` (default tier `full` per `config.yaml`). Verify `raw/contains_structured_data_detailed_report.csv` came back and `manifest.files` lists it, then run the extraction script on the local run folder. New fixture folder `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/<new-run-id>/` holds `manifest.json`, `provenance.json`, `schema-values.json` and `raw/` filtered to `internal_all.csv`, `structured_data_all.csv`, `structured_data_error_report.csv`, `contains_structured_data_detailed_report.csv`; `latest.json` advances; the August and `2026-10-13T22-03-40Z-7c409a23` folders stay untouched. Remote run folder and the `ProjectInstanceData\<uuid>` folder the crawl output names are deleted (`rd /s /q` long-path form for the instance folder), `Test-Path` False for both, lock released on success and failure. Ingest + triage replay on the new fixture folder is recorded under the leaf's `implementation/evidence/` (criterion 9's "recorded as a fixture with provenance").
- **D11. env handling unchanged from schema-capture.** No `Missing:` lines in `akrogon status`; live commands consume `.env` only via `--env-file` inside the run process; values are never opened or printed.
- **D12. Register the new files.** `package.json` `skills:typecheck` gains `extract-schema-values.ts` and `test/schema-values.test.ts` in the test-audit-technical-seo block (explicit file list). `bun run test:changed-paths:write` regenerates `test-changed-paths.json` for the new script's read set.
- **D13. Scope held.** No change to the `structured-data` summary handler, `structured_data_extraction` logic, other tiers, or core/extended exports. No malformed-JSON-LD detection, no page-source parsing, no policy-violation wording (foreclosed by design). The two pre-existing red `capture-failure-mode.test.ts` cases (first-seen `7100f918c`, unrelated to this leaf's surfaces) are baseline noise, not this leaf's to fix.

## Needed interfaces

```ts
// integrations/seo-spider/shared.ts — existing, one list entry added
EXPORT_TIER_FLAGS.full.bulkExport // += 'Structured Data:Contains Structured Data'

// .claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts — new
// CLI: bun extract-schema-values.ts <runFolder>; exits non-zero on unreadable manifest/CSV
interface SchemaEntity { format: 'json-ld'|'microdata'|'rdfa'; identifier: string|null; types: string[]; properties: Record<string, unknown> }
interface SchemaValuesOutput {
  run_id: string; rules: { file: string; checked: string };
  pages: { url: string; entities: SchemaEntity[] }[];
  unplaced: { url: string; subject: string }[];
  flags: { rule: 'self-rating'|'hours-conflict'|'incomplete-entity'|'ambiguous-main-entity'; pages: string[]; evidence: Record<string, unknown> }[];
}
```

## Read-first list

- `integrations/seo-spider/shared.ts` — `EXPORT_TIER_FLAGS` (:137), `buildScreamingFrogCommand` `--bulk-export` (:603), `collectManifestFiles`/`classifyFileEntry` (:641)
- `integrations/seo-spider/config.yaml` — `default_export_tier: full` (:22)
- `integrations/tests/seo-spider-shared.test.ts` — tier tests (:300–340)
- `integrations/tests/seo-spider-subroutines.test.ts` — ingest/triage contract tests incl. Run Artifacts `toEqual([])` (:121–137) and the category-coverage cross-check (:190)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — Bulk Exports (:121), Run Artifacts (:163), Conditional Handler Rules (:165), allowed categories (:180–211)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — Severity Table, Fixability Table
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — C1/C2/C3 (:33–48)
- `.claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts`, `scripts/lib/parse-csv.ts`, `test/page-inventory.test.ts` — script/test conventions (spawnSync `bun <script>`, tmpdir run folders)
- `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` — `MISSING_PREREQ` committed-recording assertion pattern
- `issues/chart/seo-crawl-evidence/rules/schema-value-rules.yaml` — rule spec (copy verbatim)
- `integrations/tests/fixtures/seo-spider/sd-controlled/` — `contains_structured_data_detailed_report.csv` (46 lines: JSON-LD LocalBusiness+Product, Microdata Product+AggregateRating, RDFa Organization), `replay/` fixture layout
- `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/` — live run fixture layout; August and `2026-10-13T22-03-40Z-7c409a23` runs read-only
- `issues/open/seo-crawl-evidence/structured-data-evidence/schema-capture/plan.md` D10–D12 — lock protocol, `--env-file` usage, fixture-copy precedent
- `learnings/LESSONS.md` — `bun test <path>` needs `./` prefix (2026-09-13); leaf artifacts live in the registered checkout's `issues/` tree, never the worktree (2026-09-13)

## Planned tests (committed red at `2129f2361`, shown before any product code)

Red evidence recorded 2026-10-14: `bun test ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` → 13 fail, all for the intended missing pieces (`Module not found .../extract-schema-values.ts`, `ENOENT .../data/schema-value-rules.yaml`, `MISSING_PREREQ(replay contains_structured_data_detailed_report.csv)`, `MISSING_PREREQ(live fixture)`); `bun test ./integrations/tests/seo-spider-subroutines.test.ts` → 4 fail (Run Artifacts `toEqual([])` superseded, missing extract step, missing bulk-export row, missing `schema-review` rows); `bun test ./integrations/tests/seo-spider-shared.test.ts` → 1 fail (`--bulk-export`/`Contains Structured Data` absent from full tier). `integrations:verify`, `test:local-business-coverage`, `test:canonical-section-coherence`, `skills:scan`, `sections:scan` all pass; `hooks:selftest` shows only a `bun install` network timeout inside an unrelated `capture-website` fixture, green on isolated retry.

### `.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` (new)

Seed a temp run folder per case (`manifest.json`, `raw/contains_structured_data_detailed_report.csv`), run `bun scripts/extract-schema-values.ts <dir>` via `spawnSync`, read `<dir>/schema-values.json`. Hand-written CSVs are written inline in the same recorded columns and named hand-written.

- T-S1 (criteria 2,7): recorded `sd-controlled` CSV + `enabled` manifest → entities rebuilt: `/` has LocalBusiness `identifier https://test.local/#biz` with nested `address` (PostalAddress: `1 Main St`, `Town`) and `aggregateRating` (5/40) plus a Product entity; `/micro` Product format `microdata` with AggregateRating 4.9/12; `/rdfa` Organization format `rdfa` with `identifier` null (object equals its page URL) and `telephone` 555; `bogusProperty` retained as a property.
- T-S2 (criteria 3,7): same run → `self-rating` flag lists `/` and `/about?x=1&y=two` with rating evidence; `hours-conflict` flag lists both pages and both normalised sets (09:00–17:00 vs 08:00–18:00, same identifier); `incomplete-entity` flag names the missing recommended properties per the LocalBusiness list; no `ambiguous-main-entity`.
- T-S3 (criterion 3, T2): hand-written CSV, same `ratingValue`/`reviewCount` on `Product` entities across exactly 3 pages → one `self-rating` flag listing all 3; a 2-page variant produces none.
- T-S4 (criterion 5, tie): hand-written CSV, two distinct business identities on equal page counts, none on `manifest.site` → `ambiguous-main-entity` flag listing both candidates.
- T-S5 (criterion 6): `not_captured` manifest → no `schema-values.json` written, exit 0.
- T-S6 (criterion 6): hand-written CSV with an orphaned `subject5` (no path from `subject0`) → `unplaced` names its URL and `subject5`, exit 0.
- T-S7 (criterion 7, recording): committed `replay/` holds `raw/contains_structured_data_detailed_report.csv`, `schema-values.json`, regenerated `deliverable/findings.json` with `schema-review` findings on the right pages and `deliverable/findings-triaged.json` with `warning`/`info` + `review-needed` for them — `MISSING_PREREQ` style assertions like `ingest-recording.test.ts`.
- T-S8 (criterion 9, live fixture): a crawl folder under `technical-seo-crawl/mdconsultingny-com/crawls/` newer than `2026-10-13T22-03-40Z-7c409a23` holds `schema-values.json` + the contains CSV in `raw/`, `manifest.files` names it, and `latest.json` points at it — `MISSING_PREREQ` until U4 lands.
- T-S9: `sha256` of the committed `data/schema-value-rules.yaml` equals `57bc507504b8fe368326191ab7adc4af584e906955b36fc17e8c22b3b447f161`.

### `integrations/tests/seo-spider-subroutines.test.ts` (extend)

- T-D1 (criterion 1): ingest's Bulk Exports table names `contains_structured_data_detailed_report` and marks it the script's input with no findings of its own.
- T-D2 (criterion 8): Run Artifacts table holds a `schema-values.json` row producing `schema-review`; allowed categories include `schema-review`; the existing `toEqual([])` assertion becomes the single-row expectation.
- T-D3 (criterion 8): triage tables give `schema-review` `warning` (flags) and `info` (unplaced) severity and `review-needed` fixability; wording never contains `violation` on those rows. The existing "every documented ingest category is classified" test enforces both directions.
- T-D4 (criterion 8): `whole-skill-crawl.md` runs `extract-schema-values.ts` gated on `enabled`.

### `integrations/tests/seo-spider-shared.test.ts` (extend)

- T-E1 (criterion 1): the full-tier command's `--bulk-export` contains `Structured Data:Contains Structured Data`; core and extended commands do not.

## Work units

Every wave holds one unit — prerequisites are serial (script before docs that invoke it, both before replays and the live pull). **Serial-solo: A implements the plan itself, no workers.**

### U1 — tier entry, rule file, script, package registration

- `shared.ts` full `bulkExport` entry; `data/schema-value-rules.yaml` verbatim copy; `extract-schema-values.ts` per D3–D5; `package.json` `skills:typecheck` additions; `test-changed-paths:write` regen; copy the controlled CSV into `replay/raw/` and add the `files[]` entry to `replay/manifest.json`.
- Green when: `bun test ./integrations/tests/seo-spider-shared.test.ts` and `bun test ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` T-S1–T-S6, T-S9 pass; T-S7/T-S8 stay `MISSING_PREREQ` red; T-D1–T-D4 stay red.

### U2 — subroutine docs (needs U1)

- `whole-skill-crawl.md` step; ingest Bulk Exports + Run Artifacts rows, `schema-review` in allowed categories, conditional absence wording per D4/D6; triage severity + fixability rows per D7.
- Green when: `bun test ./integrations/tests/seo-spider-subroutines.test.ts` all pass.

### U3 — controlled replay evidence (needs U1, U2)

- Run the script on `replay/`; replay ingest → triage as model subroutines on `replay/`; regenerate `deliverable/findings.json`, `findings-triaged.json`, `remediation-plan.md`; extend `assertions.md` with the `schema-review` findings (pages, category, severity, fixability).
- Green when: T-S7 passes.

### U4 — live pull, fixture, remote cleanup (needs U1–U3; chart lock)

- One real pull of `https://mdconsultingny.com/`; verify the contains export and `manifest.files`; run the script on the pulled run; copy the filtered fixture set into the new `crawls/<run-id>/` folder and advance `latest.json`; ingest + triage replay evidence under the leaf's `implementation/evidence/`; delete remote run + named instance folder, `Test-Path` False both, release the lock.
- Green when: T-S8 passes and the implementation report lists run id, fixture paths and `Test-Path` outputs.

## Doc inventory

Affected: `spider-findings-ingest.md`, `spider-findings-triage.md`, `whole-skill-crawl.md`, `integrations/tests/fixtures/seo-spider/sd-controlled/replay/assertions.md` (one line each above). Reviewed unaffected: `integrations/seo-spider/README.md` and `docs/vps-setup.md` (no per-tier export enumeration to update), `SKILL.md` (generic pull text), `test-guide.md`, the `structured-data` summary/doc block (unchanged handler), `consumer-design-notes.md` (no category enum there to extend — the allowed set lives in ingest only).

## Done-criteria → proof map

| C | Proof | Catches | Size | Rerun trigger |
|---|-------|---------|------|----------------|
| 1 | T-E1 + T-D1 + U4 live `manifest.files` check | export name drift, missing `--bulk-export`, unrecognized-export finding | seconds (live: minutes) | tier list or ingest registry change |
| 2 | T-S1 | rebuild semantics (formats, types, identifier rule, nesting) | seconds | parse/rebuild change |
| 3 | T-S2, T-S3 | T1/T2 threshold and wording drift | seconds | rule file or flag logic change |
| 4 | T-S2 | hours normalisation, identity matching | seconds | rule file or flag logic change |
| 5 | T-S2, T-S4 | property-list drift, tie mishandling | seconds | rule file or flag logic change |
| 6 | T-S5, T-S6 | not_captured processing, dropped unplaced rows | seconds | gating or rebuild change |
| 7 | T-S7 + committed replay artifacts + `assertions.md` | end-to-end ingest/triage drift on recorded data | minutes | ingest/triage doc or script change |
| 8 | T-D2–T-D4 | missing step, missing rows, category/severity gaps | seconds | subroutine doc edit |
| 9 | T-S8 + U4 evidence + `Test-Path` outputs | pull missing the export, leaked remote folders, missing provenance | minutes (one ~3 min crawl) | pull or fixture protocol change |

`checks` commands at implement end: `test_changed`, `selftest`, `cheap` (per `akrogon config`). No `merge_checks` addition; the brief names no whole-suite run. Restart boundaries: U4's crawl is the only slow step; a failed crawl's folders are deleted the same way and retries stay within the ≤3-crawl grant, one crawl at a time under the chart lock.
