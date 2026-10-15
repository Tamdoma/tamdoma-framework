# Brief U3: subroutine/report doc surfaces for coverage counting

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-page-inventory-u3
Leaf: coverage-page-inventory. Plan decision D8.

## 1. Goal

Update the agent-facing docs so the coverage counting rule, the unclear-marks two-pass contract, the taxonomy source flag, and the coverage baseline are what the skill's agent stages actually read and write. These docs are instructions real `claude -p` sessions follow; wave-3 captures replay them verbatim.

## 2. Acceptance criteria

- `subroutines/analysis/service-page-coverage.md` describes the counting rule exactly as implemented (the implementation is landing in parallel; the contract below is authoritative).
- `subroutines/prep/target-resolution.md` writes `cluster_taxonomy_source` into the manifest.
- `whole-skill-analysis.md` step 10 names the two-pass coverage procedure (marks file written between runs).
- Both render docs cover the new finding fields and `coverage_baseline`.
- `findings-consolidate.md` checklist notes the new pass-through fields.
- `SKILL.md` subroutine table row and `routes:` updated.

## 3. Read-first

- `subroutines/analysis/service-page-coverage.md` (rewrite target)
- `subroutines/prep/target-resolution.md` (steps 7-10, verification)
- `subroutines/phases/whole-skill-analysis.md` (step 10)
- `subroutines/report/render-team-report.md` (rule 9, section 9)
- `subroutines/report/render-client-report.md` (rule 9, sections 12/15)
- `subroutines/analysis/findings-consolidate.md` (verification checklist)
- `SKILL.md` (subroutine table ~line 265, `routes:` map ~line 190)
- `libraries/run-diff-contract.md` (coverage_baseline doc lands via a sibling worker; do not touch it)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and the contract to document

Owns:
- `subroutines/analysis/service-page-coverage.md` — rewrite Procedure, Output Shape, Severity, Unavailable Reasons, Verification, Refusal Conditions for the counting rule.
- `subroutines/prep/target-resolution.md` — the manifest write step.
- `subroutines/phases/whole-skill-analysis.md` — step 10 gains the marks-file second pass.
- `subroutines/report/render-team-report.md`, `render-client-report.md`.
- `subroutines/analysis/findings-consolidate.md` — one checklist line.
- `SKILL.md` — `analysis/service-page-coverage` table row description gains the counting rule; `routes:` gains `target-resolution: [prep/target-resolution]`.

The implemented contract (authority — do not paraphrase loosely):

- Entry CLI unchanged: `--manifest <path> [--shared-pack-root <dir>]`; flag only when `manifest.technical_pack` is recorded.
- `CoverageFinding` gains optional `crawl_date` (string, verbatim `page_inventory.crawl_date`), `not_live_pages: [{url, status_code, indexability, seed: "fix-this-page"}]`, `unresolved_pages: [{url, missing: string[]}]`, `unclear_pages: [{url, cluster_id}]`. These four keys appear only on inventory-backed rows (`source_used: "technical-seo-audit"`); no-pack rows stay exactly the old shape.
- `coverage_status`: `zero` (0 counted), `one` (1), `covered` (>=2), `unavailable`.
- Matching: taxonomy phrases (analyst `target_site_tokens.cluster_taxonomy` when a non-array mapping, else the Default Fallback Taxonomy) match URL path segments: segment tokens split on `-`/`_`, one trailing `s` stripped, phrase words consecutive within one segment, any depth; excluded section names (`blog blogs news tag tags category categories author authors feed feeds rss sitemap robots`) match whole segments at any depth and are never counted.
- Counted: 200 + Indexable + text/html + canonical state none|self + `incomplete` empty + not excluded. `incomplete` non-empty (includes conflicting canonical) -> `unresolved_pages`. Canonical `other` -> dropped everywhere. Dead/redirected/noindex/non-HTML -> `not_live_pages`.
- Marks: the agent may write `<run_root>/analysis/coverage-unclear-marks.json` — a bare array `[{page, cluster_id}]`, `page` a URL or path, `cluster_id` the finding's `cluster_id`. Procedure: run the entry once, inspect `service_page_urls`/`not_live_pages`/`unresolved_pages`, write marks only for genuinely ambiguous pages (empty array `[]` when none), rerun the entry. A marked page on a boundary vetoes its cluster to `unavailable` with `unclear-mark:<page>` in `unavailable_reason`; unresolved candidates veto with `unresolved-candidate:<n> page(s) could move the count`.
- Seeds: `recommendation_seed` only on `zero` and only when `manifest_status === "complete"`, `rooted_at_site_root`, `manifest.cluster_taxonomy_source === "analyst"`, no not-live match, no veto. `add-service-page-small-cluster` (<3 anchors), `-medium-` (3-10), `-large-` (>10); severity `low`/`medium`/`high` on the same bands. `one` and `covered`: no seed, no severity.
- New refusal `MALFORMED_UNCLEAR_MARKS` naming the marks file; new unavailable reason `cluster-not-in-taxonomy:<label>`; `page-inventory-not-implemented` is gone.
- `target-resolution`: step 10 gains `cluster_taxonomy_source`: `"analyst"` when the resolved vocabulary file's `cluster_taxonomy` is a mapping (empty mapping counts as analyst-authored), `"default"` when absent, non-object or array; written into `manifest.json` in the same atomic update. Verification checklist line added.
- `whole-skill-analysis` step 10: run coverage entry; inspect outputs; write `analysis/coverage-unclear-marks.json` (array, `[]` when nothing unclear); rerun the entry; consume `analysis/coverage-findings.json`.
- Team report section 9: every coverage finding renders `cluster_id`, `coverage_status`, `service_page_count`, `crawl_date`; `unavailable` keeps the verbatim reason row rule (no seed/severity/count action wording beyond the row's own fields); zero-with-add-seed rows render the add-page line worded "no page found in the <crawl_date> crawl — add one or confirm the service is not offered"; `not_live_pages` render fix-this-page lines; `covered`/`one` render counts, never "adequate"; `run_diff.coverage_baseline` renders a baseline notice line instead of per-cluster prior deltas in section 4.
- Client report: section 12 coverage rows show counts and `crawl_date`; add-seed findings take the same dated-crawl wording; fix-this-page findings name the page; `unavailable` keeps the Limitations-verbatim rule (rule 9 unchanged except it now also covers veto reasons verbatim); `coverage_baseline` renders a baseline notice, not deltas.
- `findings-consolidate.md` checklist: `coverage_findings` pass through verbatim including `crawl_date`, `not_live_pages`, `unresolved_pages`, `unclear_pages`.

## 5. Do-not

- Do not touch scripts, tests, fixtures, `libraries/run-diff-contract.md`, or `kit/`.
- Do not soften or drop existing rules; new rules add to the docs.
- Do not invent fields not listed above. If the implementation contract above looks wrong, return a mismatch.

## 6. Ordered steps (~7 files, ~20 turns)

1. Rewrite `service-page-coverage.md` (frontmatter description, Procedure, Output Shape, Severity table — only the zero row remains, unavailable keeps no severity; Unavailable Reasons gains the three new kinds and drops `page-inventory-not-implemented`; Refusal Conditions gains `MALFORMED_UNCLEAR_MARKS`; Procedure gains the marks two-pass).
2. Edit `target-resolution.md` step 9-10 + verification + outputs_written.
3. Edit `whole-skill-analysis.md` step 10.
4. Edit `render-team-report.md` rule 9 and section 9 wording; `render-client-report.md` rule 9 + section 12/15 wording.
5. Edit `findings-consolidate.md` checklist.
6. Edit `SKILL.md` table row + `routes:` (`target-resolution`).
7. No tests for docs; commit `docs(backlink): ...`.

## 7. Commands

None beyond git (docs only). Sanity: `grep -n "coverage" <edited files>` to confirm consistency.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
