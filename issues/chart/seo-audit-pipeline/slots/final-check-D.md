# Final-shape check D: seo-audit-pipeline

Read the four `## Taken` sections at HEAD `e2592cf56`, 2026-11-18. `S` = `.claude/skills/test-audit-technical-seo`.

## orphan-rule
- X1 contradiction with inspected code. 2a says a missing `Follow` goes "through the existing `data_not_available` path" and that "membership, bad-member and missing facts stay". The existing path cannot do both: `gap()` calls `resetMembership`, writes no `sitemap_membership` section and returns (`S/scripts/map-sitemap-membership.ts:165-170`, used for missing columns at `:177`). Smallest fix: say it is a new partial outcome. The section is written without `orphans`, plus one `data_not_available` finding naming `Follow`. `Follow` then cannot sit in `LINK_REQUIRED_COLUMNS` (`:12`), which is what triggers the full gap.
- X2 implementer guess. The walk starts at `manifest.site`. The three committed fixtures all store it with a trailing slash that equals an `internal_all.csv` `Address` (`"site": "https://triage-edges.ref.test/"` and row 2 of each `raw/internal_all.csv`). The shape says nothing for a start URL that matches no row, for example a site stored without the slash. The walk then reaches nothing and every member becomes an orphan. Smallest fix: compare after `new URL(...).href`, and when the start still matches no `Address` and no `HTTP Redirect` source, write the same partial outcome as X1 instead of orphans. One failing-case test.

## ingest-runner
- X3 implementer guess on the envelope. The shape says the envelope follows `docs/consumer-design-notes.md` and the Finding Model, "which the ingest Output section names as the one definition". Today that Output section is one sentence ("Returns `findings_path`..."), and the two documents define only `provenance`, the three finding shapes and the two mapper sections. They define no root key list and no finding `id`. The recorded packs disagree: `modernmedicalfl-g2b-full` and `triage-rule-edges` have root `provenance,site,site_slug,manifest_path,crawl,artifacts,handlers,findings,...` and per-finding `id`, while `technical-page-inventory` has root `site,site_slug,crawl_end,...,handlers_run,findings` with `shape` and no `id` (`bun -e` on each `01-ingest/output/findings.json`). Smallest fix: the fork states the root keys and whether a finding carries `id`. Code needs only a root object with a `findings` array (`map-sitemap-membership.ts:89-95`), `provenance.target_host` and `page_inventory`. My pick: those plus `handler`, `category`, `source_file`, `evidence` and the shape fields, and no `id`, because nothing in triage or the consumers reads one (grep for `id` and `SF-` in `spider-findings-triage.md` and `consumer-design-notes.md` returned nothing).
- X4 conflict inside the shape. The leaf changes the ingest instructions and keeps the recordings untouched, but `S/test/ingest-recording.test.ts:5-10` states the standing design that such a leaf re-records. Smallest fix: the leaf rewrites that comment to say the recordings are triage and stop-behavior evidence taken under the old instructions.

## wrangler-config
No disagreement. Checked: `smol-toml@1.8.0` and `jsonc-parser@3.3.1` are in `bun.lock:1644` and `:1252`. The tests that pass `wrangler_config_path` use explicit paths (`.claude/hooks/tests/pretool-skill.test.ts:1601`), which still win.

## promotion-consumers
No disagreement beyond the recorded dissent.
