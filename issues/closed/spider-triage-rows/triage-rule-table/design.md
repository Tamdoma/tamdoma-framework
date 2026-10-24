# Design: triage-rule-table

## Binding decisions, verbatim

Source resolution: relative links inside the quotations below resolve from the chart, not this leaf. `live-proof.md` is `issues/chart/spider-triage-rows/forks/live-proof.md`, `../slots/grant-draft.md` is `issues/chart/spider-triage-rows/slots/grant-draft.md`, and the other fork links are siblings under `issues/chart/spider-triage-rows/forks/`. (A,B)

### Triage table shape (issues/chart/spider-triage-rows/forks/table-shape.md)

A's pick (autopilot, 2026-10-21): 1a, merge into one rule table.

Reason: it removes the defect class (a rated pattern with no fixability) instead of patching its two reported instances, and a mechanical check can then assert every row has one valid severity and one valid fixability. Binding parts: every existing severity value and every existing fixability value is kept for the patterns it already covered; only patterns that had no fixability gain one, each listed in the leaf report; the category-coverage test in `integrations/tests/seo-spider-subroutines.test.ts` is rewritten to read the merged table, as are the other tests that slice `## Severity Table` or `## Fixability Table`; the Runtime Safety Rule stays.

Rejected: 1b, keeps two tables whose next edit can reopen the gap; 1c, leaves a dozen known instances of the same defect.

Standing dissent: B, merged table exceeds the two reports and does not prove semantic classification (semantic proof is the [live-proof](live-proof.md) fork).

### Orphan found only in the sitemap (issues/chart/spider-triage-rows/forks/orphan-row.md)

A's pick (autopilot, 2026-10-21): 2b.

Reason: one site fact gets one fixability rule. The orphan-only-in-sitemap row keeps `warning` and takes the same fixability split as the existing `inlinks` orphan rows; the guidance says add an internal link from a relevant page and keep the URL in the sitemap, removing it only when the page is unwanted; a URL carrying both the sitemap orphan fact and an `inlinks` zero-inlinks fact is one plan item under `sitemap-membership`. The ingest `sitemaps` handler row states the orphan fact: a sitemap URL whose `Internal:All` `Inlinks` is 0.

Rejected: 2a, gives the same URL two fixabilities depending on category and changes nothing about the existing `inlinks` split; 2c, new ingest routing and stale packs for no gain over 2b.

Standing dissent: none recorded after rebuttal (A and B had leaned 2a; C's rebuttal showed the split mismatch).

### Meta description length rule (issues/chart/spider-triage-rows/forks/description-length.md)

A's pick (autopilot, 2026-10-21): 3a, numbers judged in triage from raw ingest facts, length findings `review-needed`.

Binding parts: the merged triage row rates a description over 160 characters (too long) or under 70 characters (too short) by `Meta Description 1 Length` as `warning` + `review-needed`, naming `libraries/on-page-elements-guide.md` Meta Descriptions as the cap's source and stating that the crawler's own character and pixel filter labels are not the rule; pixel width is reported as context only. The ingest `meta-description` handler row emits the raw length and pixel width with no too-long or too-short verdict label. The guide's "Maximum display: ~155-160" line is reworded so the guide states one cap. A 156-160 character description produces no length finding.

Rejected: 3b, 3c, 3d as above; `auto-fixable` trims, since deleting copy can drop meaning or the call to action and the crawl proves only the count.

Off route: page titles use the same imported pixel rule (561 px) in the recorded plan, but their 60-character cap already agrees and no report covers them.

### Proof of the changed triage behavior (issues/chart/spider-triage-rows/forks/live-proof.md)

A's pick (autopilot, 2026-10-21): 4a.

Binding parts: the leaf adds a hand-written edge-case crawl bundle derived from `kit/fixtures/modernmedicalfl-g2b-full` holding one indexable URL listed in `sitemaps_all.csv` with 0 `Inlinks` in `internal_all.csv`, and descriptions of 155, 156, 160, 161, 170, 69 and 70 characters; runs `capture-page-inventory-ingest.ts --manifest <that bundle> --dest <new recording case>` once on the final instructions under the leaf's grant, re-recording rather than hand-patching; and a replay test over the committed `findings.json` and remediation plan asserts the orphan URL is one `sitemap-membership` `warning` item, not `unclassified-finding`, descriptions of 156-160 and 70 characters have no length finding, 161 and 170 are too-long `warning` + `review-needed`, and 69 is too-short `warning` + `review-needed`. Static tests assert every merged row has one valid severity and fixability and the Runtime Safety Rule remains.

Proof at charting: one capture run with the leaf's identity is required before handoff (Take operation-proof rule). It is a paid model launch, so it waits for the operator's approval of [slots/grant-draft.md](../slots/grant-draft.md).

Standing dissent: none (B and C asked for this; their unknown-pattern case is narrowed to a static check, reason above).

### Chart Off route (issues/chart/spider-triage-rows/CHART.md), carried as exclusions

- Page-title pixel rule (561 px) imported from Screaming Frog in recorded plans: title 60-character cap already agrees and no report covers it.
- Generated `_headers` HSTS (#329) belongs to chart hsts-header.
## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the change is model-read prose (triage rule table, two ingest handler rows, one guide line) plus the tests that read it. Criteria 1 to 3 are proven by the leaf's own static tests over the rule text in `integrations/tests/seo-spider-subroutines.test.ts`: every merged row has one valid severity and one valid fixability, every ingest category has a row, (the deliberate break is a row with a blank or second fixability, which turns the test red), the orphan and description rows state their values and numbers, and the Runtime Safety Rule text remains. Those tests read the triage and ingest files and never keep a hand-copied list of their rows. Value preservation in criterion 1 is not a static-test property, because the old tables do not align one to one (bundled `meta-description` patterns, differently split `http-status` patterns): the leaf report carries an old-to-new table per pattern, giving each old severity and fixability row and the merged row that keeps its value, and review checks it against the base revision's two tables. (A,C) Criterion 4 needs a model stage: the triage and ingest instructions are model-facing inputs that change, so one fresh `claude -p` session through the existing driver `scripts/capture-page-inventory-ingest.ts` records the stage on the final instructions, and a replay test in `test/ingest-recording.test.ts` asserts the remediation plan semantically. The driver, its replay consumer and `launchSkillSession` are existing machinery, so no machinery is built. The session runs only under this leaf's grant in `readiness.yaml`; without it the seat takes the operator-blocker stop. The driver archives committed HEAD and refuses a dirty tree, so the sequence is: commit the instruction changes and the edge-case bundle, capture, then commit the recording and its replay test. A repair that changes the instructions after the recording is committed first and then re-captured, never hand-patched. (A,C) The recorded session runs alone because the driver's replay consumer at `.temp/<case>/evidence/consumer` and the recording case directory are fixed per case name.

## Leaf architecture

Owned surfaces (paths under `.claude/skills/test-audit-technical-seo/` unless rooted):

- `subroutines/validation/spider-findings-triage.md`:
  - `## Severity Table` and `## Fixability Table` become one rule table (heading named by the plan), each row `category | pattern | severity | fixability | guidance`. A row splits where one pattern's fixability depends on intent, such as the `inlinks` orphan split. Every severity and fixability value is kept for the patterns it covered. Patterns that had no fixability gain one, among them `page-title` and `meta-description` too short/too long, `image-alt` very long, `structured-data-summary` warnings, `security-header` mixed content, `redirect-chain` loop or broken target, `redirect` inventory, `http-status` indexable 3xx, and the inventory-only `h2`, `hreflang`, `external-link` and `inlinks` notes. The plan confirms the full list against the file, and the report lists each with its value and reason.
  - The `sitemap-membership` orphan-only-in-sitemap row and the `meta-description` length rows carry the values in the binding decisions above. A URL carrying both the sitemap orphan fact and an `inlinks` zero-inlinks fact is one plan item under `sitemap-membership`.
  - A `## Process` collapse step beside the AMP step, and a matching `## Validation` line, state that a URL carrying both the sitemap orphan fact and an `inlinks` zero-inlinks fact is one plan item under `sitemap-membership`. (A,C)
  - `## Process` steps 2 and 3 and the `## Validation` line "Every ingest category has both severity and fixability coverage" read the merged table. `## Runtime Safety Rule` is unchanged.
- `subroutines/validation/spider-findings-ingest.md`: the `sitemaps` handler row states the orphan fact (a sitemap URL whose `Internal:All` `Inlinks` is 0). The `meta-description` handler row emits raw `Meta Description 1 Length` and `Meta Description 1 Pixel Width` with no too-long or too-short verdict label.
- `libraries/on-page-elements-guide.md` Meta Descriptions: the "Maximum display: ~155-160 characters" line is reworded so the section states one cap, over 160.
- `integrations/tests/seo-spider-subroutines.test.ts` (repo root): the category-coverage test, the pagespeed-rows test and the structured-data-detail test read the merged table instead of slicing `## Severity Table` or `## Fixability Table`. New static cases cover criteria 1 to 3.
- New edge-case crawl bundle `kit/fixtures/triage-rule-edges/` (`manifest.json` plus `raw/`), derived from `kit/fixtures/modernmedicalfl-g2b-full`: one indexable URL listed in `sitemaps_all.csv` with 0 `Inlinks` in `internal_all.csv`, and descriptions of 155, 156, 160, 161, 170, 69 and 70 characters in `meta_description_all.csv` and `internal_all.csv`. Hand-written edge inputs are allowed. Open for the plan: the smallest set of files the bundle needs for a successful pack, keeping the manifest's tier honest.
- New recording case `kit/fixtures/recordings/triage-rule-edges/`, written only by `capture-page-inventory-ingest.ts --manifest <bundle manifest> --dest <case dir>`.
- `test/ingest-recording.test.ts`: a new replay block over the committed `triage-rule-edges` recording asserting criterion 4 from `01-ingest/output/remediation-plan.md` (and `findings.json` for the raw length facts), plus provenance from `meta.json`.

Consumers of the changed state:

- The executing model in the seo-analysis phase reads the triage and ingest prose. No script reads the tables.
- Existing recordings (`technical-page-inventory`, `modernmedicalfl-g2b-full`, `modernmedicalfl-g2b-full-missing-*`, `modernmedicalfl-core-partial`, `technical-pack-selection`) were captured under the old instructions. Their replay tests assert properties of other handlers (security headers, images, pagination, near duplicates, page inventory, data gaps). Open for the plan: confirm, by reading only, that each existing replay assertion depends on no changed row. Recordings that pass this check stay as recorded. The grant covers only the edge-case case, so a recording whose asserted property does depend on a changed row is an operator-blocker stop for a new grant, never a re-capture under this one. (A,C)
- `test/stop-recordings.test.ts` and `test/page-inventory.test.ts` read recordings; the plan checks they do not enumerate recording cases in a way the new case breaks.

Exclusions: no change to `capture-page-inventory-ingest.ts`, `session-trace.ts`, `satellite-replay-consumer.ts` or the Screaming Frog pull; no planning subroutine change (they already say 160); no page-title pixel rule change; nothing under `issues/` or `.spec/`.
