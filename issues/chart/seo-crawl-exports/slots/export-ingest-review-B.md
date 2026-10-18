Source references below use origin/main `f53f0619439bbc6218ce23c2dff63cd5909b97bf`. Draft references are relative to `slots/export-ingest-draft/export-ingest/`.

## F1 — Supply a complete capture input and close the driver contract

Criteria 2 and 5 name a recording that cannot pass the proposed full-tier preflight. `recordings/modernmedicalfl-2026-10-18-candidates/manifest.json:15-38` declares missing link and structured-data exports, and `:94-98` declares the absent `internal_all.csv`. The directory contains only ten CSVs beside the manifest, with no `raw/`. Ingest resolves exports under `[manifest parent]/raw/` (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:58-61`). This is useful header evidence, but not a complete ingest bundle.

The driver decision must also close now. `brief.md:18` requires an invocation taking a manifest path, but `design.md:61` still allows a second fixed case. Changing only the manifest constant is insufficient: `scripts/capture-page-inventory-ingest.ts:37-44` fixes the recording destination, `:253` deletes it, and `:271-272` fixes both manifest and site slug. The existing replay test expects the old 425-page fixture (`test/ingest-recording.test.ts:41-53`). All three script/test paths here are under `.claude/skills/test-audit-technical-seo/`.

Exact fix: name a committed capture fixture containing all promised CSVs from the G2b run under `raw/`, with its matching manifest. Obtain the missing evidence from that same run, not the earlier G2 crawl, and do not weaken completeness to admit the subset. Fix the invocation now as a manifest-path argument plus a separate recording destination, derive `site_slug` from that manifest, and materialize that bundle inside the replay consumer. Preserve the existing recording and add the G2b capture beside it. Criterion 5 must show successful ingest of the new handlers, not merely a session that reports incomplete input.

## F2 — Correct extraction behavior as well as column names

`brief.md:5,15` asks for real column names and checks required-column presence, but today's four affected handlers require only `Address`. The obsolete names are optional (`spider-findings-ingest.md:112,117-120`). Restoring those old rows can therefore satisfy criterion 2, contrary to the deliberate break at `design.md:48`. Their extraction notes also promise unsupported facts, including long alt text from Images:All.

Evidence: `recordings/modernmedicalfl-2026-10-18-candidates/images_all.csv:1` contains `Size (Bytes)` and `Dimensions`, but no alt text. `content_all.csv:1` has `No. Near Duplicates`, whose recorded cells are empty. `pagination_all.csv:1` uses `rel="next" 1` and `rel="prev" 1`. `javascript_all.csv:1` supplies named HTML/rendered metadata pairs, not `Rendered Status Code`.

Exact fix: declare the required versus optional evidence columns for these four handlers and update their extraction notes together. Make `Dimensions` required as criterion 4 already demands. Remove alt-text conclusions from Images:All and keep missing-alt handling in its dedicated filter. Treat empty post-analysis values as unavailable measurements, not zero defects. Extend the replay check to reject the obsolete column declarations and verify the corresponding supported extraction behavior. Header presence alone is insufficient.

## F3 — Define what incomplete input prevents

`brief.md:8,17` and `design.md:55` name a new incomplete-input outcome without defining its effect on the analysis route. That route immediately runs triage after ingest (`.claude/skills/test-audit-technical-seo/SKILL.md:289-291`), and triage currently turns gaps into a remediation plan (`subroutines/validation/spider-findings-triage.md:62-75`, under that skill). A renamed gap could still produce a normal completed audit.

Exact fix: state that missing promised full-tier exports or required columns stop ingest before publishing a successful findings pack or proceeding to triage, with diagnostics naming the files and columns. Add that behavior to criterion 4. Bound “promised” to the crawl selectors in the full tier. Exclude separately produced Run Artifacts from the selector drift check and preserve their existing conditional rules: `pagespeed-ranked.json` and `schema-values.json` have no Screaming Frog selector (`spider-findings-ingest.md:165-172`). Lower tiers retain partial ingest behavior.
