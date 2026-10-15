# Review A — technical-page-inventory

Base: `5870a83d16328d25fd878834351dea6dce837eb6` (post-rebase `origin/main`)
Reviewed head: `1864a4ab2` (25 files, +14571/-9)

## Judged against

- Plan D1–D12, four done-criteria, wave plan; design's leaf architecture and standing design; brief criteria 1–4; sibling coordination note (D12, `technical-pack-selection` adds `provenance.target_host` — this diff touches no such key and writes only its own `page_inventory` key).
- `implementation/report.md`: criteria all covered by named tests; commands and results match logs in `implementation/`.

## Evidence reviewed

- `build-page-inventory.ts` read in full vs D2–D8: required columns, canonical state machine (`none`/`self`/`other`/`conflicting`, verbatim trimmed compare), `incomplete` fact names with `title`/`h1` only for `text/html`, `rooted_at_site_root` normalization, `manifest.files[]` then `raw/` scan resolution (D8), `data_not_available` shape (`handler: page-inventory`, `source_file: internal_all.csv`, `scope`/`shape: site`), `page_inventory` delete on gap (idempotent re-run).
- `parse-csv.ts`: quotes, `""` escapes, CRLF, BOM strip; drops all-empty rows before header detection.
- Doc diffs: ingest step 8 + "Page inventory" section (D9), consumer-design-notes contract + `schema_version` 2.0.0→2.1.0, SKILL.md `technical_seo_audit_pack` description + version bump, `skill-dependencies.yaml` regenerated (generator format), `package.json` `test:technical-page-inventory` wired into `framework:verify:rest-b` and `skills:typecheck` (D11).
- Tests: `page-inventory.test.ts` (6 tests) exercises the real script via `spawnSync` on the committed 425-row fixture and derived mini exports — boundary is the CLI, no mocks; `ingest-recording.test.ts` (3 tests) asserts provenance, single skill dispatch, and the recorded `findings.json` inventory.
- Recording verified independently: `01-ingest/output/findings.json` root keys include `page_inventory` (425 pages; states self=148, none=276, other=1; 145 eligible across depths {0,1,2,3}; `other` = `/reviews/page/2/` → `/reviews/`); `meta.json` carries source_revision, recorded_at, command; transcript shows the real opus-5-5/high child run invoking `build-page-inventory.ts`. `ls -l` owner names (`ivan`) in transcript are file-listing output, not path leaks; all paths relativized to `<consumer>`/`<home>`/`<worktree>`.
- Checks evidence (report table + timings.jsonl): `test_changed` exit 0 (`check-test_changed-1791925128506-156270.log`, 909s), `selftest` exit 0 (`check-selftest-1791923034591-1515643.log`, 104s), `cheap` exit 0 (`check-cheap-1791898855515-648767.log`, 10s) — all on the tree equal to reviewed head. Earlier reds under machine load 15–200 (SCALE_50_SITE wall-clock threshold, browser flakes) are documented in `implementation/compare-*.yaml` and went green on retry; no `known-red` units.
- No `AREA.md` in the diff; `learnings/` untouched.

## Doc-behavior check

`spider-findings-ingest.md` names the mapper call, contract keys and gap rule accurately against the script (verified line by line). No documented behavior changed outside the ingest stage and writer contract.

## Findings

No Fixes. No Nits worth recording: `conflicting` is proven only on a derived mini export (fixture lacks `Canonical Link Element 2`) — documented limitation in INDEX.md and plan Notes, matching plan's own call.

## Verdict

`ready`
