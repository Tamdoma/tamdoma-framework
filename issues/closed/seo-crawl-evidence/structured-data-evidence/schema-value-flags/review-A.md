# Review A — schema-value-flags (check.review)

Base: `8e93f3da23dfc4a4ff75e731d17156049668ee03` · Reviewed head: `d3edf92d7fd64bbc251bec555781a249ff9a3395` · 7 leaf commits.

## Verified

- Diff `8e93f3da2..HEAD` read in full; decisions D1–D13 all landed as planned.
- Criteria 1–9 mapped: `T-E1` + T-D1 (bulk export + ingest row), T-S1–T-S6 + T-S9 (script semantics), T-S7 (replay deliverables), T-S8 (live fixture + `latest.json` + PROVENANCE), T-D2–T-D4 (crawl/ingest/triage rows).
- Reproductions run this pass: `bun test ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` 13/13 pass; `seo-spider-subroutines.test.ts` 18/18; `seo-spider-shared.test.ts` 15/15 (report.md figures confirmed green again).
- Script run on a hand-written run folder this pass (F1 scenario): real output quoted below.
- Doc claims checked: `whole-skill-crawl.md` C2a names a script path that exists; ingest rows exist and match plan D6; triage rows match D7; `schema-review` added to allowed categories; allowed-set coverage test enforces it.
- Ownership: `test:technical-page-inventory` auto-owns `.claude/skills/test-audit-technical-seo/` via `skillFolderSegments`, so `extract-schema-values.ts`/`schema-values.test.ts` changes select the leaf that runs them; `test-changed-paths.json` regenerated (94→`extract-schema-values.ts` entry present).
- No `AREA.md` in the reviewed diff (verified via `find` on touched fixture dirs).
- `.env` never opened; live pull evidence stands on its `--env-file`-only usage; remote `Test-Path` False recorded for run and instance folders, lock removed.
- `Test-Change:` trailers on all changed test-path files: `schema-values.test.ts` (new), subroutines/shared test adds citing criteria, fixture files citing criteria, `test-changed-paths.json` regen cited.

## Findings

### F1 — self-rating evidence can omit the values criterion 3 requires

- Source (realistic): a business entity is rated only on pages other than the crawl start. Screaming Frog emits identical `subject0`/`subject1` triples per page; the export puts the start page's rows first. `applyFlags` samples `main.occurrences[0]` for the rating evidence.
- Consequence today: `schema-values.json` `flags[]` entry carries `"rating": null` while `pages` correctly names only the rated pages — the `schema-review` finding reaches the reviewer without the rating values it exists to flag. Criterion 3: "one review-needed finding listing the pages and values." Verified by running the script this pass on a two-page run (LocalBusiness `id:x` unrated on the start page, rated 4.2/17 on `/b`): output `"pages": ["http://example.test/b"], "rating": null`.
- Location: `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` — `applyFlags` T1 block samples `occurrences[0]` instead of a rated occurrence.
- Fix: sample `main.occurrences.find(({entity}) => ratingPair(entity) !== null)` before the fallback entity.

### N1 — mergedProperties first-wins can misreport a present property as missing

`mergedProperties` keeps the first page's value; `isEmptyValue` then counts `""` as missing. If page A emits `priceRange: ""` and page B emits `priceRange: "$$"`, `incomplete-entity` names `priceRange` missing though it exists on B. Consequence: a finding wording that understates coverage on a real multi-page site. Deferred: flag wording says "need review" and the pages list is still right; promoted to Fix if a real run shows an empty-first false listing. Evidence: synthetic CSV input (no real recording shows empty-string cells).

### N2 — regenerated `findings-triaged.json` carries legacy fixability labels

The replay file keeps pre-existing `page-level`/`schema-repair`/`schema-improvement`/`not-fixable` labels that the current `spider-findings-triage.md` Fixability Table no longer names (`auto-fixable`/`review-needed`/`external`). Deferred: the table predates this leaf; T-S7 only asserts the new `schema-review` rows (`warning`/`info` + `review-needed`), which are correct. A future leaf regenerating the whole recorded pack would refresh the old rows.

### N3 — day tokens not in comma-separated form can be silently dropped

`expandDays` splits only on commas and slices the first two letters, so `"Mo Fr 09:00-17:00"` normalizes to `mo` only (`fr` lost). Deferred: schema.org `openingHours` records use comma or range forms; space-separated runs are not in either recording. Promoted by any real run containing that form.

## Operator actions

None.

## Verdict: fix

F1 is a concrete defect against done-criterion 3 with a verified realistic source. N1–N3 stay Nits.
