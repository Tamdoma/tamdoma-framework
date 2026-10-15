# Plan: technical-page-inventory

Debate off (`debate: "no"`); synthesis direct from brief and design.

## Context

The technical skill's ingest subroutine is agent-executed prose today; it reads `raw/internal_all.csv` as the master URL inventory and discards it. The leaf adds a deterministic mapper that merges a `page_inventory` section into the shared `findings.json`, proven on Robert's recorded April export (425 rows, 145 eligible pages at depths 0–3).

The promoted pack already carries `findings.json` wholesale (`shared-promotion.ts` moves the whole `deliverable_dir` on `outputs.ownership: shared`), and technical-pack-selection fingerprints the pack as the sha256 of `findings.json` bytes. Putting the inventory inside that one file satisfies "promoted with the pack and covered by its fingerprint" with zero plumbing. Consumer rules this leaf must write for (literal names the coverage reader relies on): `page_inventory` root key; `crawl_date`; `manifest_status`; `rooted_at_site_root`; `pages[]` with `address`, `status_code` (200), `indexability` (`Indexable`), `content_type` (`text/html`), `canonical.state` (`none`/`self`/`other`/`conflicting`) + `canonical.target`, `title`, `h1`, `incomplete` (fact names).

## Read-first

- `docs/reference-index.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (the stage being changed; handler registry, `data_not_available` contract, outputs_written ownership `shared`)
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` (CLI style, CSV parser, manifest/crawl-root resolution, error shape)
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` (writer contract: `findings.json` is a root object `{site, site_slug, crawl_manifest, findings[]}`; `schema_version: "2.0.0"`)
- `.claude/skills/test-audit-technical-seo/SKILL.md` (produces `technical_seo_audit_pack`, ~line 25)
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` (triage reads `findings.json`; pack promotes whole dir, line 76)
- `.claude/hooks/infrastructure/shared-promotion.ts` (promotion = directory move of `deliverable_dir`)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `checkChildTier`)
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`)
- `.claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts` (capture-script shape: consumer, pin read from SKILL.md frontmatter, session.json/transcript/meta records)
- `.claude/workflow/scripts/run-test-changed.ts` + `test-changed-ownership.json` (leaf check reachability)
- `learnings/LESSONS.md` — `bun test <path>` needs `./` prefix (2026-09-13); leaf artifacts live in the authoritative checkout's issues tree, never the worktree issues/ (2026-09-13); test-file commits need `Test-Change` trailers only for files changed after the plan.synthesis record
- Real export evidence: `/home/ivan/Work/mutual/United Comfort Group/Robert B Payne/seo/robertbpayne-com/crawls/2026.04.20.04.38.43/` (425 rows; 145 = 200+Indexable+text/html+self/none canonical, depths 0–3; `Canonical Link Element 2` column does not exist in this export)
- Fixture: `.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/` (scrubbed copy, host `page-inventory.ref.test`)

## Decisions

- D1. `page_inventory` lives inside `findings.json` (root key), never a second file. Criterion text and the pack/fingerprint requirements collapse to one write site; the agent keeps authoring `findings`, the script owns the merge.
- D2. Mapper is a deterministic script `.claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts`, invoked by ingest after it writes `findings.json`. CLI: `bun <script> --manifest-path <p> --findings-path <p>`, exit 0 always for data-gap outcomes, non-zero only on malformed inputs (bad JSON, unreadable files). stdout prints a one-line JSON summary. Shape follows `build-redirect-inventory.ts` (parseArgs/requireArg/readObject, thrown Error with `JSON.stringify` context).
- D3. `page_inventory` schema (this leaf owns it):
  ```
  { crawl_root, site, crawl_date, manifest_status, rooted_at_site_root,
    source_file: "internal_all.csv",
    pages: [{ address, status_code, content_type, indexability,
              canonical: { state, target }, title, h1, incomplete }] }
  ```
  `crawl_root` = absolute path of the manifest directory (the same "crawl root" wording ingest uses). `site` = `manifest.site`. `crawl_date` = `manifest.crawl_end`. `manifest_status` = `manifest.status`. `rooted_at_site_root` = `new URL(manifest.site).pathname` is `/` after normalizing trailing slashes. `pages` keeps export order, one row per data row, no filtering.
- D4. Required columns: `Address`, `Status Code`, `Content Type`, `Indexability`, `Title 1`, `H1-1`, `Canonical Link Element 1`. `Canonical Link Element 2` is optional (conflict detection only). Missing required column or absent `internal_all.csv` ⇒ no `page_inventory` key and one appended `data_not_available` finding (`handler: "page-inventory"`, `source_file: "internal_all.csv"`, `scope: "site"`, `shape: "site"`, `evidence.missing` naming the column or the file). All other keys and `findings[]` entries untouched.
- D5. Canonical states: `none` (empty E1, no E2); `self` (E1 === Address, and E2 absent/empty/equal); `other` (E1 non-empty ≠ Address, and E2 absent/empty/equal); `conflicting` (two or more distinct non-empty canonical values across E1/E2) → `target: null` and `incomplete: ["canonical"]`. Comparison is the verbatim trimmed export value, no URL normalization.
- D6. `incomplete` names missing mapped facts: `address`, `status_code`, `content_type`, `indexability`, `title`, `h1`, `canonical`. `title`/`h1` are only expected on `text/html` rows (images/assets legitimately have none); every other fact is expected on every row. A missing canonical *column* is a gap (D4), a missing canonical *tag* is `none`, never incomplete.
- D7. CSV parsing: new module `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts` extracted from `build-redirect-inventory.ts`'s parser plus BOM strip. `build-page-inventory.ts` imports it; `build-redirect-inventory.ts` stays untouched (minimal diff; it would be a refactor of working code for no behavior change).
- D8. `Internal:All` resolution inside the script mirrors ingest: manifest `files[]` entry else scan `<crawl_root>/raw/` for `internal_all.csv` (normalized filename match); neither ⇒ D4 gap finding.
- D9. Ingest doc change is minimal: new step after "Write `findings.json`" + a "Page inventory" section documenting the call, the contract keys and the gap rule; no edits to the handler registry rows.
- D10. Recording (pre-spine rule): `scripts/capture-page-inventory-ingest.ts` builds a consumer from committed HEAD (`createReplayConsumer`), seeds the scrubbed fixture crawl + handoff, runs one `claude -p` session invoking `test-audit-technical-seo`, saves `session.json`, child transcript, `output/findings.json`, `handoff.json` and `meta.json` (source revision, date, command) under `kit/fixtures/recordings/technical-page-inventory/`. Property proved: a real agent run of the changed ingest stage produces `findings.json` carrying `page_inventory`. The handoff uses `outputs.ownership: workspace` (records the stage, not a real promotion).
- D11. Reachability: `test:technical-page-inventory` = `bun test ./.claude/skills/test-audit-technical-seo/test/`, added to `framework:verify:rest-b`. Auto-detected ownership (single `.claude/skills/test-audit-technical-seo/` segment) covers `test:changed`; no ownership-map entry needed. `skills:typecheck` gains `build-page-inventory.ts`, `generate-internal-all-robert-fixture.ts`, `capture-page-inventory-ingest.ts`, both test files and `lib/parse-csv.ts`.
- D12. Sibling coordination: technical-pack-selection adds `provenance.target_host` to the same `findings.json` root. Distinct keys, disjoint contract sections — no code conflict, but whichever lands second must not reformat the other's keys. `page_inventory.site` stays (identity is the reader's job via `provenance.target_host`).

## Units and waves

**Wave 1**

- U1 — Tests, fixture, generator (this pass commits before product code):
  - `.claude/skills/test-audit-technical-seo/test/page-inventory.test.ts`
  - `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts`
  - `.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/{INDEX.md,manifest.json,raw/internal_all.csv}`
  - `.claude/skills/test-audit-technical-seo/scripts/generate-internal-all-robert-fixture.ts` (one-shot writer; `scripts/` keeps it with the mapper it feeds)
- U2 — Mapper + docs contract (implement):
  - `.claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts`
  - `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts`
  - `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (new step + Page inventory section; version bump)
  - `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` (page_inventory contract; `schema_version` bump; note: covered by the `findings.json` pack fingerprint)
  - `.claude/skills/test-audit-technical-seo/SKILL.md` (`technical_seo_audit_pack` description names the inventory section; version bump)
  - `.claude/workflow/skill-dependencies.yaml` (`technical_seo_audit_pack` description line)
  - `package.json` (`test:technical-page-inventory`, `framework:verify:rest-b`, `skills:typecheck` list)
- U3 — Recording + replay evidence (implement, after U2 committed — `createReplayConsumer` needs a clean tree):
  - `.claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts`
  - `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-page-inventory/` (session.json, transcript-child.jsonl, handoff.json, output/findings.json, meta.json, log.md)

U1 has no dependency. U2 needs U1's tests to fail before it lands. U3 needs U2's script and doc committed. U2 and U3 own disjoint paths except none shared; U3 must land after U2's commit.

## Done-criteria proof map

| # | Criterion | Proof | Command | Catches | Size | Rerun trigger |
|---|-----------|-------|---------|---------|------|---------------|
| 1 | Recorded real export writes inventory inside findings.json (crawl root, date, manifest status, row per export row); promoted pack carries it | `page-inventory.test.ts` "writes page_inventory inside findings.json…" (script, 425-row scrubbed real export); promotion carry is structural — `findings.json` sits inside the `deliverable_dir` `shared-promotion.ts` moves — asserted by the recording test "stage's findings.json carries page_inventory" (real stage output inside deliverable_dir, `shared` promotion already proven elsewhere) | `bun test ./.claude/skills/test-audit-technical-seo/test/` | mapper drops keys, miscounts, or leaves the inventory out of the shared file | seconds | script, ingest doc, fixture, recording changes |
| 2 | Missing required column ⇒ no inventory + `data_not_available` naming it; other handlers unaffected | "a missing required column writes no inventory…", "a missing Internal:All export appends data_not_available…" (findings array gains exactly one gap finding; seeded findings preserved) | same | gap silently swallowed, key still written, wrong finding shape or handler name | seconds | script or ingest doc changes |
| 3 | No canonical tag = `none`; missing fact = `incomplete` naming it; row kept | "none, self, other and conflicting map…", "a missing mapped fact on an HTML row flags incomplete…", "a canonical-free row maps to none…" | same | state mislabel, dropped rows, missing-fact flag absent or wrong name | seconds | script changes |
| 4 | Robert export: 425 rows, 145 = 200+Indexable+text/html+self/none, depths 0–3 | "writes page_inventory inside findings.json…" asserts `pages.length === 425`, eligible count 145, depth set {0,1,2,3}, `other` row target `/reviews/` | same | real-export mapping regression (count, eligibility inputs, depth coverage) | seconds | script or fixture changes |
| — | Standing design: changed agent stage recorded and replayed | `ingest-recording.test.ts` three tests (recording exists with provenance; one dispatch of the right skill; recorded findings.json carries the 425-page inventory) | same | instruction-change recording absent, stale, or proving a different stage | seconds | recording changes |

No done-criterion needs new proof machinery: `bun test` exists at AKROGON_BASE, `launchSkillSession`/`createReplayConsumer` exist in `.claude/workflow/scripts/lib/`, the capture shape follows `csp-spine/scripts/capture.ts`, and promotion is an existing mechanism the tests reuse, not rebuild.

## Red shown at synthesis

- `bun test ./.claude/skills/test-audit-technical-seo/test/page-inventory.test.ts` — 6 failures, all `Module not found "…/scripts/build-page-inventory.ts"`. Intended red: the mapper does not exist yet.
- `bun test ./.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` — 3 failures, all `MISSING_PREREQ(…recording…)`. Intended red: the stage recording is created at implement (U3) because the capture needs the new script committed.
- `checks` at this pass: `test_changed` — exit 0, selected `test:redirect-continuity`, `test:redirect-continuity:tsc` and the always-list (auto ownership covered the skill folder); `cheap` — exit 0; `selftest` — exit 0, 3732 pass / 0 fail. No non-planned reds.

## Affected docs

- `subroutines/validation/spider-findings-ingest.md` — new mapper call + contract.
- `docs/consumer-design-notes.md` — `page_inventory` section contract.
- `SKILL.md` + `.claude/workflow/skill-dependencies.yaml` — `technical_seo_audit_pack` description names the inventory.
- `kit/fixtures/internal-all-robert/INDEX.md` — fixture provenance.
- `kit/fixtures/recordings/technical-page-inventory/meta.json` + `log.md` — recording provenance.
- `package.json` / `test-changed-ownership.json` — check reachability (no ownership entry needed: single-folder auto-detect).
- No other skill doc touched; triage reads `findings.json` findings only, unchanged.

## Notes for review

- Brief says "one row per crawled address … with … title, H1 and an `incomplete` flag naming facts the row lacks." I read "incomplete" as the coverage fork's "missing facts make the page unresolved": the flag names the missing mapped fact. On non-HTML rows `title`/`h1` are not facts the row lacks, so they are not flagged.
- `conflicting` needs `Canonical Link Element 2`, absent from Robert's export; the state is proven on a minimal derived export and documented as a fixture limit in INDEX.md.
- The spine leaf (`backlink-audit-spine`) is still open, so D10 follows the pre-spine recording rule instead of the spine capture script.
