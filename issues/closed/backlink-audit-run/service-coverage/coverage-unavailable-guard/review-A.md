# Review A — coverage-unavailable-guard

Base: `5870a83d16328d25fd878834351dea6dce837eb6`. Reviewed head: `b7aa23ca4`.

## Verification evidence

- `scripts/service-page-coverage.ts` read end to end: `--manifest`/`--shared-pack-root` per D1, cluster rows from `cluster.csv` per D2, all-`unavailable` rows with no `severity`/`recommendation_seed` keys per D3, refusal codes `CODE: <path>` non-zero.
- `python3 scripts/verify-diff-fixture.py` → `diff-vs-prior-run fixture verification passed` (10 cases). Fixture 10 expected diff shows `unavailable` on either side → `changed: false`, absent-side → `unavailable`. Re-keyed fixture 02 confirmed using `coverage_findings`, old `service_page_coverage` findings key gone.
- `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` → 13 pass / 0 fail (run earlier on same test content; test file last changed in `1617a6c32`, later commits are trailer-only).
- Recordings: all five stages carry `session.json` (1 dispatch, skill `test-audit-backlink-portfolio`), `handoff.json` (explicit routes), transcript with entry token. `service-page-coverage/output/analysis/coverage-findings.json` — 7 all-unavailable rows with reasons. `diff-vs-prior-run/output/analysis/diff.json` — three unavailable states, all `changed: false`. `report-team.md` renders a per-cluster unavailable table with reason verbatim, zero seed phrases; `report-client.md` carries the reason sentence in Limitations, zero seed phrases. `whole-skill-analysis/output/findings.json` consolidates `coverage_findings` verbatim (7 unavailable rows); its `diff.json` is `baseline: true` with empty coverage map, matching fixture `01-baseline-no-prior-pack`.
- Docs: `service-page-coverage.md` rewritten to script-calling form (sitemap branch, depth filter, token matching, old reason enum deleted); report docs carry the D7 rules; `SKILL.md` routes + table row + `context_loading` drop; `whole-skill-analysis` step 11 binding; frontmatter type coercion catalogued in `validate-handoff-schema.test.ts` (`bd7f9dea6`) and that suite is 322/322 green.
- `test:changed` first run red only in suites untouched by the diff (`render-satellite`, `cf-pages-deploy`, `analytics-selftest-aggregation`); each failed unit proved `inconsistent` on retry — comparison records + logs under `implementation/`. No `known-red`, no base run needed.

## Nits

- N1: `readClusterCsv` computes `linkCount: Number(cells[i])` with no NaN check. A `cluster.csv` with a non-numeric `link_count` produces `cluster_anchor_count: NaN`, serialized as `null` in JSON. Deferred: the column is written by the deterministic rebuild writer; a malformed value needs a broken or hand-edited CSV — no realistic source today. Promotion evidence: a real pull producing non-numeric `link_count`, or the leaf later refusing on it.
- N2: `ManifestRecord.target_site_tokens` is declared but never read. Plan D1 names `cluster_taxonomy` as an input; the all-unavailable computation needs nothing from it. Harmless dead field on a private interface; drop it or note the deferred read for the inventory leaf.
- N3: Zero-byte `unit-outcomes.json.lock` files committed under `recordings/*/output/`. Fixture noise only.
- N4: The entry emits a third reason `page-inventory-not-implemented` when the pack declares `page_inventory`; plan D3 names only the two absence reasons. Docs match code (D1 rule); the inventory leaf replaces this path. Recorded so the deviation is deliberate, not drift.
- N5: The platform subagent report-file guard refuses child `report-*.md` writes; `capture.ts` harvests the composed report from the blocked Write call in `transcript-child.jsonl`. Pre-existing platform behavior, documented in the recordings README; not introduced by this leaf, but worth a lesson entry if report stages are meant to run under the same guard in production.

## Fixes

None found. No dead pointers, no contract drift, all four done-criteria proved at the real boundary.

## Verdict

`nits`
