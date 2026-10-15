# Design: schema-value-flags

## Binding decisions, verbatim

### Schema values (issues/chart/seo-crawl-evidence/forks/schema-values.md)
Operator 2026-10-13: "2a |". 2a: in the same crawl, the approved profile also stores each page's source. A script reads the JSON-LD, Microdata and RDFa from it and flags self-assigned ratings, opening hours that conflict across pages, and an incomplete main business entity as review-needed findings, never as policy violations.
Operator 2026-10-13: "4a", replacing 2a's mechanism. 4a: the script reads Screaming Frog's `Structured Data:Contains Structured Data` bulk export instead of stored page source. No page-source export, no HTML parser, no file-to-URL rule. Accepted cost: malformed JSON-LD is not reported, because Screaming Frog skips it without a row. (A)
Foreclosed: blocking capture on property values, stating these patterns as policy violations, and parsing stored page source.

### Schema capture 1a (consumed, owned by schema-capture)
The approved profile has extraction for all three formats on. This leaf adds only the contains export and its readers.

### Excluded here
- Run binding 3a, page speed 4a, 5a, 6a, 7a.

## Standing design
`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here:
- Real vendor output first: the controlled recording (`issues/chart/seo-crawl-evidence/recordings/sd-controlled-2026-10-13/contains_structured_data_detailed_report.csv`, copied by schema-capture to `integrations/tests/fixtures/seo-spider/sd-controlled/`) is the main test input. It holds all three formats, the self-rating and hours patterns, and nested subjects. Hand-written CSVs in the same columns are allowed for the clean side of each rule, T2 repeated ratings, ties and unplaced subjects, and are named as hand-written. (A,B,C)
- Acceptance is a recorded ingest and triage run on the controlled recording and the live fixture (criteria 7 and 9), not a wording check. (A,B)
- Writer and reader share one rule: the rule file is the only copy of thresholds and property lists. Ingest and triage name the file and restate no lists.

## Leaf architecture

### Owned surfaces
- `integrations/seo-spider/shared.ts` `EXPORT_TIER_FLAGS` full tier: add `Structured Data:Contains Structured Data` to the bulk exports. (A)
- New script `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` with its test beside the existing skill scripts' tests.
- New rule data `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml`, copied verbatim from `issues/chart/seo-crawl-evidence/rules/schema-value-rules.yaml` (SHA-256 `57bc507504b8fe368326191ab7adc4af584e906955b36fc17e8c22b3b447f161`). (A,C)
- `whole-skill-crawl.md`: a step after C2: when the manifest says `enabled`, run `bun .claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts <run folder>`. (A,B,C)
- `spider-findings-ingest.md`: a Bulk Exports row for `contains_structured_data_detailed_report` marked as the script's input with no findings of its own, one Run Artifacts row for `schema-values.json`, and `schema-review` in the allowed categories (`:150-182`). (A,B,C)
- `spider-findings-triage.md`: severity and fixability rows for `schema-review`. (A,B,C)
- Fixture: values output recorded from the real mdconsultingny run, with provenance.

### Interfaces
- Inputs: `<run folder>/manifest.json` (`run_id`, `site` as the crawl start page for the main-entity rule) and `<run folder>/raw/contains_structured_data_detailed_report.csv` (24.3 header: `URL`, `Subject`, `Predicate`, `Object`, `Errors`, `Warnings`, then validation columns this leaf ignores). CSV parsed with a quoted-field parser, BOM stripped. Subjects (`subject0`, `subject1`, ...) are local to one URL. (A)
- Rebuild (recorded on the controlled pages): `subject0` rows with predicate `JSON-LD`, `Microdata` or `RDFa` point at top-level subjects and give their format. Predicate `http://www.w3.org/1999/02/22-rdf-syntax-ns#type` gives types (`http://schema.org/` prefix removed). `http://schema.org/identifier` holds the JSON-LD `@id` or the subject IRI. One equal to its own page URL counts as no identifier (rule file). Business types are only those the rule file lists, from schema.org 30.1. (A,C) Other `http://schema.org/<name>` predicates are properties. An object equal to a subject id of the same URL is a nested entity. (A)
- Output: `<run folder>/schema-values.json`, written atomically: (A,B)
  ```json
  {"run_id": "...", "rules": {"file": "schema-value-rules.yaml", "checked": "YYYY-MM-DD"},
   "pages": [{"url": "...",
              "entities": [{"format": "json-ld" | "microdata" | "rdfa", "identifier": "..." | null,
                            "types": ["LocalBusiness"], "properties": {"name": "...", "address": {"types": ["PostalAddress"], "properties": {}}}}]}],
   "unplaced": [{"url": "...", "subject": "subjectN"}],
   "flags": [{"rule": "self-rating" | "hours-conflict" | "incomplete-entity" | "ambiguous-main-entity",
              "pages": ["..."], "evidence": {}}]}
  ```
- Rule meanings: identity, main entity, self-rating triggers T1 and T2, hours normalisation, property lists, exclusions, empty values and nesting are all in the rule file, and its comments are the spec. (A,B,C)
- Ingest row: `schema-review` site-scoped findings for flags with the page list, and one `schema-review` site finding listing unplaced rows when any exist.
- Triage rows: `schema-review` flag rules `warning`, unplaced rows `info`. Fixability `review-needed` for all. Wording says "review needed" and never "violation" or "manual action". (A,B,C)

### Live run
- Identity, shared resource and cleanup as schema-capture: take the chart's crawl lock (crawl-run-binding design, Live run) for each crawl, and delete the run folder and the instance folder that crawl's output names. Target `https://mdconsultingny.com/`. The real run proves the export on a public site. The patterns are proved on the controlled recording. (A,B,C)

### Exclusions
- No other schema policy checks beyond the three in 2a. No malformed JSON-LD detection (4a).
- No change to the `structured-data` summary handler or `structured_data_extraction` logic.
