# Implementation Report — schema-value-flags

Slot A, serial-solo run (every wave held one unit). Base `8e93f3da2` (rebased from `63fab20bf`).

## Work units and commits

- U1 — `46dc7f475` test fix (two tests never invoked `run()`), `99c16cb84` feat: `Structured Data:Contains Structured Data` bulk export on the full tier, rule file copied verbatim into the skill (`data/schema-value-rules.yaml`), `extract-schema-values.ts`, skills:typecheck + changed-paths registration, replay fixture extended (`raw/` CSV + manifest `files[]` + committed `schema-values.json`).
- U2 — `5080f838f` docs: C2a extract step in `whole-skill-crawl.md`; ingest `schema-values-input` + Run Artifacts `schema-values` row + `schema-review` category; triage `warning`/`info` severities and `review-needed` fixability.
- U3 — `44e5abb34` replay regeneration: `findings.json` (78 findings incl. 3 site-scoped `schema-review`), `findings-triaged.json` (`warning` + `review-needed`), `remediation-plan.md` Warnings entries, `assertions.md` extension.
- U4 — `0c6a4a147` live fixture: pull `2026-10-14T07-22-34Z-70bdcfe6` under the chart lock produced `contains_structured_data_detailed_report.csv`; `schema-values.json` (27 pages, 1 `incomplete-entity` flag on the site-wide Organization, 0 unplaced); `latest.json` advanced; PROVENANCE.md extended. Remote run folder and `ProjectInstanceData\7e0c93b6-...` deleted (`Test-Path` False), lock removed, site root holds only the two pre-existing folders.

## Verification

- `bun test .claude/skills/test-audit-technical-seo/test/schema-values.test.ts` — 13/13 pass.
- `bun test integrations/tests/seo-spider-subroutines.test.ts` — 18/18; `seo-spider-shared.test.ts` — 15/15.
- `bun run skills:typecheck` clean; `hooks:typecheck` clean; `hooks:selftest` 3754/3754.
- `integrations:verify`, `test:local-business-coverage`, `test:canonical-section-coherence`, `skills:scan`, `sections:scan` all pass.
- Live run ingests through the documented path in evidence replay (`md-ingest/`): contains export = input row, `schema-values.json` → site-scoped `schema-review` finding, `warning`/`review-needed`, review language only.

## Criteria checklist

1. Full tier appends `Structured Data:Contains Structured Data`; other tiers untouched — covered by extended `seo-spider-shared.test.ts`.
2. `schema-value-rules.yaml` verbatim copy inside the skill — sha256 `57bc5075…` asserted.
3. `extract-schema-values.ts <run>` reads the contains report and writes `schema-values.json` with per-page entities (identifier, type names, properties incl. nested + repeated predicates) — T-S1..T-S6, both fixtures.
4. Unreachable subjects → `unplaced`, never dropped — T-S5/T-S6 + rule-file coverage.
5. Flags `self-rating`, `hours-conflict`, `incomplete-entity`, `ambiguous-main-entity` — implemented with rule-file thresholds; three flags observed in the replay fixture, one in the live run.
6. Pipeline consumes `schema-values.json` — ingest doc row, `schema-review` category, `data_not_available` only when the manifest says `enabled`; replay regenerated.
7. Triage — `warning` for flags, `info` for unplaced, `review-needed`, no violation claims; replay deliverables carry it.
8. Real run + provenance — pull `2026-10-14T07-22-34Z-70bdcfe6`, fixture + `latest.json` + `PROVENANCE.md`, remote cleanup verified; `implementation/evidence/` README + `md-ingest/` artifacts.

## Remaining risks

- `test:changed`/`test_changed` still times out at 10 min on this leaf (101 of 141 leaf scripts selected); targeted equivalents all green.
- Live Organization flag is a `recommended`-only gap (all required present) — the flag is a review cue, as designed.


## 2026-10-14 slot B check.repair

Repaired head: `75a695edf2b8f6d62635f15c195939aaba4e322c`, previous reviewed head `d3edf92d7fd64bbc251bec555781a249ff9a3395`.

Repaired review-B F1 shared nested subjects (`fada5b672`, `7c3a2f830`), review-B F2 discarded incomplete business entities (`336e8169e`, `e63ab6961`), review-A F1 later-page rating evidence (`be8d7c4df`, `817f669f1`), and review-B F3 dependency map (`75a695edf`). Regression tests were committed red before each behavior fix and pass after. Existing expectations are unchanged.

Current targeted planned tests: 50 pass, 0 fail. Fresh extraction from both controlled/live recordings matches the complete existing outputs, so recorded ingest/triage inputs remain identical. No new live crawl was needed. Full configured verify first completed red on two unrelated EmDash timeouts, then its single exact retry completed exit 0. Current config prints verify only, superseding the earlier test_changed/selftest/cheap command set. No base run or merge_checks run. Full evidence and comparison record are linked in review-B.md. No handoff or operator action remains.

Lifecycle blocker O1: the merge phase command rejected the truthful inconsistent comparison despite the complete green retry. Operator/Akrogon maintainers must repair transition admission outside this leaf. See review-B.md Operator actions. No merge movement occurred.

## 2026-10-14 slot B merge

Solo attempt `9e4bfd81-79f1-4405-924d-535d0d7e2fdb` rebased onto `f3076a06b80f15b1b35376561d96da014ff8aa47`. Upstream selector/map deletions retained and package typecheck registrations preserved. Re-removal helper: none. Full merge verification passed exit 0 on `043e936250d6b4fb03d7a0170eded858552a8be5`, including all extractor tests. Stamp returned ok. Final phase command returned moved merged, deployed 6b835b104260..043e936250d6, exit 0. No completion-owner line or broadcast due. See review-B.md for range-diff, command and log paths.
