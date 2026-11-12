# Review A: supplied-url-inventory

Base reviewed: `a64b41c5bb5ef6b91eb67df066e62b2d89e8d43e` (post-rebase `AKROGON_BASE`).
Head reviewed: `26983ebfd2e54848fdcb747b89c21209c58b0a92`, four commits: `c880ae2be3` tests, `265bb66e3d` script+schema, `f59ee2865c` consumers, `26983ebfd2` handoff/docs.

## Verification evidence

- `akrogon verify` on the committed head: `verify leaf 26983ebfd2: green` (report.md cites it; kept runs under `implementation/`).
- `check-final-suite` (on rebased head): `bun run test:redirect-continuity` — tsc clean, fixtures 47/47 — covers C1–C7.
- `check-final-handoff` (on rebased head): `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 294/294 — covers C8 plus the full write-destination suite.
- Planning reds kept: `check-plan-fixtures-red2` (25 fail), `check-plan-handoff-red`, and three reverted break proofs (`plan-red-querycollision2`, `plan-red-offorigin2`, `plan-red-canonical2`) — new-behavior fail-before/pass-after and deliberate-break evidence present.
- Commit `c880ae2be3` carries correct `Test-Change:` trailers citing both changed test files with sources and reasons; the three feat commits touch no test files and need no trailers.
- Doc-pointer check: `grep -rln existing-url-inventory` under `docs/` and `.claude/` returns only the two touched files (SKILL.md, prep/redirect-inventory.md); no dead pointers, no AREA.md in the diff.

## Judged against plan

- D1–D7 (script): sequential parser with repeatable `--url-list` and `[a-z0-9-]+` unique labels; `crawl`/`prior-map` reserved; `--target-url` sole crawl trigger; `--run-id`/`--crawl-root`/`--profile` refused without it; `--origin` required/normalized/refused-with-path when no crawl, must-equal-target-origin when both; at-least-one-source refused; offenders collected and named per `label: line`; `#!` rows refused as client routes and listed in `summary.lists[].hashbang_rows`; `?`/`#` strip, `/{2,}` collapse, scheme + www/apex fold; prior-map validated against `dev-build-redirects/schemas/approved-redirect-map.schema.json` (exists; dispositions `redirect`/`merged`/`external` kept, `live-route`/`excluded` refused; foreign origin names both origins); entries merged `{source, found_in[]}` sorted, labels ordered crawl → lists → prior-map; all verified in code and by the committed tests.
- D8 (schema): `version` const `1.1.0`, `sources[]` records (sha256 required for list/prior-map, forbidden for crawl; `run_id`/`crawl_end` crawl-only fields), entry `{source ^/[^?#]*$, found_in: string[]}`; `additionalProperties: false` kept.
- D9/D10 (handoff): `target_url` optional; `old_origin`/`url_lists_root`/`approved_redirect_map_path` added with plain `type: path` and no `path_class` on read paths; `scope: redirect-inventory` variant added while `scope: crawl` keeps `target_url` required; `extension.yaml` inputs per plan with route/name unchanged.
- D11/D13 (consumers): `redirect-contract.ts` and `verify-redirect-continuity.ts` inventory interfaces match the 1.1.0 shape; the three strings updated ("Inventory URL is unclassified", "absent from the inventory", surface → "eligible prior HTML and PDF server paths …"); `classified_200_count`/`excluded_200` names kept per the held limitation.
- Report vs plan: the run-check names the report cites exist in `implementation/`; no change since planning skips, filters or disables a planned test; the only test edits are the committed criterion tests themselves with trailers; `akrogon verify` ran on the committed head after rebase. No covered operations, no paid activity, no `.env`, worktree clean.

## Fixes

None.

## Nits

- N1 — Absolute list URL of the form `https://example.com?x=1` (query but no `/` after host) is refused as an offender rather than folding to `/`. Rare shape for wayback exports; conservative refusal is loud, not silent. Promoting evidence: a real supplied list containing slash-less query URLs.
- N2 — `ApprovedMapEntry.disposition` union includes `"unresolved"`, which the approved-map schema enum cannot produce; the extra member is inert. Cosmetic type drift, no runtime path.
- N3 — Two out-of-scope strings still say "crawled" (`extension.yaml` `description`, SKILL.md `produces` `existing-url-inventory` line), already listed in report.md known limitations.
- N4 — `parseArgs` treats a following `--flag` as a value for a missing-value flag (e.g., `--output --origin …`); pre-existing parser behavior unchanged by the leaf, and every produced error names the argument block.

## Verdict

`ready`. All eight plan criteria proven by green `checks` runs on the committed head; diff matches decisions D1–D13; no wrong behavior, broken contract, or maintainability defect with a concrete consequence today found.
