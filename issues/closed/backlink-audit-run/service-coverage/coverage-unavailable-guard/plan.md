# Plan: coverage-unavailable-guard

Debate is off (`debate: "no"`); synthesis derived directly from brief and design.

## Decisions

- D1. New entry `scripts/service-page-coverage.ts` is the deterministic boundary: `bun <entry> --manifest <run_root>/manifest.json [--shared-pack-root <dir>]` reads `manifest.target_site_tokens.cluster_taxonomy` and `cluster.csv` (siblings of the manifest), probes `<shared_pack_root>/findings.json` (default `.spec/shared/deliverables/seo/technical-seo-audit/<manifest.site_slug>/`, `site_slug` consumed verbatim), and writes `<run_root>/analysis/coverage-findings.json` (JSON array of `CoverageFinding`, plus stdout echo). Refusals exit non-zero `CODE: <path>` on stderr, matching the rebuild-entry contract: `MISSING_MANIFEST`, `MANIFEST_MISSING_SITE_SLUG`, `MISSING_CLUSTER_CSV`, `CLUSTER_CSV_HEADER_MISSING`.
- D2. `coverage-findings.json` rows carry the diff's cluster key directly: `cluster_id = cluster.csv normalized_label`, `cluster_signature` verbatim, `cluster_anchor_count = link_count` (referring-domain count per pull-rebuild D2). One row per `cluster.csv` row, sorted by signature.
- D3. No inventory exists today, so every cluster is `unavailable`: `coverage_status: "unavailable"`, `source_used: "unavailable"`, `service_page_count: 0`, `service_page_urls: []`, `unavailable_reason` populated, and `severity`/`recommendation_seed` **absent** ("no seed and no severity"). The reason names the missing inventory: `shared-pack-no-page-inventory: no declared page_inventory in <shared_pack_root>/findings.json`. The pack-missing variant uses the same shape with reason `shared-pack-missing-findings: no findings.json at <shared_pack_root>`. `severity` and `recommendation_seed` become optional in `CoverageFinding`. `source_used` narrows to `"technical-seo-audit" | "unavailable"` (the `sitemap-fallback` value dies with the sitemap route). The `page_inventory` key check reads the literal name declared by `technical-page-inventory/brief.md`; a pack that parses but lacks `page_inventory` and one that fails to parse or is absent both produce all-`unavailable`, differing only in the reason text.
- D4. `subroutines/analysis/service-page-coverage.md` is rewritten to script-calling form (the `anchor-classification` pattern): inputs `manifest_path` (required) + `shared_pack_root` (optional), `outputs_written` adds `analysis/coverage-findings.json`, and the sitemap branch, two-fetch rule, apex/first-level depth filter, exclusion list, token matching, and the old four-value sitemap reason enum are deleted. Its `context_loading` drops `libraries/url-normalisation.md` (no URL resolution remains) → `SKILL.md` frontmatter and the generated `context-loading-coverage.md` row change together.
- D5. `libraries/run-diff-contract.md` `service_page_coverage` gains `"unavailable"` on both sides. Rule: a side's state is `unavailable` when its coverage entry reports `unavailable` **or the cluster is absent from that side's coverage map** — "a missing cluster never defaults to `zero`". `changed` is `false` whenever either side is `unavailable`; it is computed only when both sides carry `zero|one|covered`. `verify-diff-fixture.py` mirrors this verbatim (`coverage_states` reads `coverage_findings`, the real `findings.json` key the consolidate stage writes; the `.get(key, "zero")` defaults go). `diff-vs-prior-run.md` needs no text change (it delegates to the contract); the stage's contract-text change is still captured (D10).
- D6. `findings-consolidate.md` is unchanged: it already carries `coverage_findings` verbatim into `findings.json`. Its checklist gains the `unavailable` rows through the data, not through new instructions → no capture for this stage.
- D7. `render-team-report.md` gains a rule in its Service-page Coverage section: a `coverage_status: "unavailable"` row renders as a table row showing cluster id and `unavailable_reason` verbatim, with no URL list, no seed, no severity and no action wording; the section falls back to a one-line "Coverage unavailable for this run" notice when every row is `unavailable` (optional, stated as permitted phrasing, not checked). `render-client-report.md` gains the parallel rule: `unavailable` coverage rows are never Finding-slot candidates and never produce add-page wording; the Limitations section may carry a coverage-unavailable sentence naming the reason.
- D8. Fixture: `kit/fixtures/coverage/no-inventory-pack/findings.json` = one-shot copy of Robert's current technical pack (`/home/ivan/Work/mutual/United Comfort Group/Robert B Payne/.spec/shared/deliverables/seo/technical-seo-audit/robertbpayne-com/findings.json`, 280 KB, no `page_inventory`) with `robertbpayne.com`→`fixture-heating.test` host strings replaced byte-wise, plus `PROVENANCE.md` (source, date, method, limits) — client folder stays read-only.
- D9. Diff fixtures: existing `service_page_coverage` findings arrays in `kit/fixtures/diff-vs-prior-run/02-*` move to the real `coverage_findings` key and expected diffs regenerate (absent-on-one-side now yields `unavailable`, not `zero`); new case `10-unavailable-coverage` (current side all `unavailable`, prior `zero`/`one`) proves unavailable-on-either-side → unavailable, `changed: false`. Verifier case-count literal 9→10 and `INDEX.md` row.
- D10. Standing-design capture: changed stage docs → `service-page-coverage`, `diff-vs-prior-run` (contract text it executes), `render-team-report`, `render-client-report`; phase doc `whole-skill-analysis` (step 11's binding text). A new driver `kit/fixtures/recordings/coverage-unavailable-guard/capture.ts` reuses `launchSkillSession`/`createReplayConsumer` (the pull-rebuild driver is its template), adds explicit routes `service-page-coverage`, `diff-vs-prior-run`, `render-team-report`, `render-client-report` in `SKILL.md` `routes:` (one route per stage, matching the pull-rebuild precedent), and records `input/ handoff.json session.json transcript-child.jsonl captures/ output/ meta.json` per stage. `whole-skill-analysis` is covered by the `analysis` route capture only if step 11's binding text actually changes — it does (it names the target pull today), so a re-capture of `whole-skill-analysis` under the same recording tree is required; its prior recording under `pull-rebuild-scripts/` stays the other leaf's evidence.
- D11. Report-stage capture seeding: the run folder is the pull-slice run plus entry outputs (rebuild pre-run) plus `analysis/coverage-findings.json` produced by the real new entry against the copied no-inventory pack, plus `findings.json` and minimal `disavow_summary`/`link_grade`/`toxicity`/`patent`/`competitor_benchmark` JSON bound inline in the handoff — all inputs the report docs declare are provided, with the coverage evidence produced by the real script, never hand-authored. The diff stage seeds a `prior-pack/` inside the consumer's deliverables tree with old-shape coverage rows so the stage computes the real `analysis/diff.json` including `unavailable` states.

## Read-first paths

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md` (doc being replaced; CoverageFinding shape, seed set)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md` (script-calling doc pattern)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` (step 11 binding, dispatch order)
- `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md` (:44-48 coverage union, :113-117 migration baseline pattern)
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py` (:88-92 `coverage_states`, :225-231 diff emission, :270 case count)
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` (:810-857 cluster.csv writer; RebuildRefusal conventions)
- `.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts` (mkdtemp workspace + entry-spawn pattern; recordings replay suite :275-420)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pull-rebuild-scripts/capture.ts` + `README.md` (capture driver template)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md` (:80-113 procedure), `render-client-report.md` (:95-113)
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (frontmatter context_loading + routes; subroutine table)
- `.claude/workflow/scripts/lib/session-trace.ts`, `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (capture APIs)
- `/home/ivan/Work/mutual/United Comfort Group/Robert B Payne/.spec/shared/deliverables/seo/technical-seo-audit/robertbpayne-com/findings.json` (no-inventory pack source)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/technical-page-inventory/brief.md` (`page_inventory` key name)

## Needed interfaces

- `service-page-coverage.ts --manifest <path> [--shared-pack-root <dir>]`: emits `CoverageFinding[]` to `<run_root>/analysis/coverage-findings.json` and stdout; refuses `CODE: <path>` non-zero.
- `CoverageFinding` (new shape): `detector_id`, `cluster_id`, `cluster_signature`, `cluster_anchor_count`, `coverage_status`, `service_page_count`, `service_page_urls`, `source_used`, optional `unavailable_reason`, optional `severity`, optional `recommendation_seed`.
- `coverage_findings` remains the `findings.json` key read by the diff (real-pack schema confirmed on Robert's promoted pack).
- `RunDiff.service_page_coverage[<sig>]`: `{current_state, prior_state, changed}` with the `unavailable` union member.

## Checklist (waves)

Wave 1 (disjoint paths, parallel):

1. U1 coverage script — owns `scripts/service-page-coverage.ts`. Implements D1-D3. Depends on: none.
2. U2 diff contract + verifier + fixtures — owns `libraries/run-diff-contract.md`, `scripts/verify-diff-fixture.py`, `kit/fixtures/diff-vs-prior-run/` (02 re-key + regenerate expected, new `10-unavailable-coverage`, `INDEX.md`). Implements D5, D9. Depends on: none.
3. U3 no-inventory fixture — owns `kit/fixtures/coverage/no-inventory-pack/` (`findings.json`, `PROVENANCE.md`, one-shot writer script). Implements D8. Depends on: none.

Wave 2:

4. U4 doc rewrite — owns `subroutines/analysis/service-page-coverage.md`, `subroutines/phases/whole-skill-analysis.md` (step 11), `subroutines/report/render-team-report.md`, `subroutines/report/render-client-report.md`, `SKILL.md` (context_loading + routes + coverage row), `.claude/hooks/tests/context-loading-coverage.md` (scan rerun). Implements D4, D7. Depends on: U1 (docs cite the real entry signature).
5. U5 recordings driver + capture — owns `kit/fixtures/recordings/coverage-unavailable-guard/` (`capture.ts`, `README.md`, five stage recordings). Implements D10, D11. Depends on: U1 (coverage stage invokes the real script), U2 (diff stage needs the changed contract + seeded prior pack), U3 (pack fixture seeds the coverage stage), U4 (stage docs must be final before capture).

Wave 3:

6. U6 recordings replay assertions — owns the replay half of `test/coverage-unavailable.test.ts` (recordings exist, dispatch+route, transcript tokens, recorded outputs: `coverage-findings.json` all-unavailable rows, `analysis/diff.json` unavailable states, `report-team.md`/`report-client.md` reason lines). Shared resource: the recordings tree from U5. Depends on: U5.

(The fail-first half of `test/coverage-unavailable.test.ts` + `package.json` `test:backlink-coverage` + `framework:verify:rest-b` entry is committed by A in plan.synthesis, before product code.)

## Doc surfaces (one line each)

- `subroutines/analysis/service-page-coverage.md` — rewritten to script-calling form (D4).
- `subroutines/phases/whole-skill-analysis.md` — step 11 names the coverage entry and `analysis/coverage-findings.json` consumption.
- `subroutines/report/render-team-report.md` — unavailable coverage row rule in section 9.
- `subroutines/report/render-client-report.md` — unavailable rows excluded from Finding slots; Limitations line.
- `libraries/run-diff-contract.md` — `unavailable` union + absent-side rule + changed rule.
- `SKILL.md` — coverage `context_loading` drops url-normalisation; four new routes; subroutine table row updated.
- `.claude/hooks/tests/context-loading-coverage.md` — regenerated by `hooks:verify-libraries` scan.
- `kit/fixtures/diff-vs-prior-run/INDEX.md` — case 10 row; case 02 note.
- `kit/fixtures/recordings/coverage-unavailable-guard/README.md` — capture provenance.
- `kit/fixtures/coverage/no-inventory-pack/PROVENANCE.md` — fixture provenance.
- `learnings/LESSONS.md` — no line this pass.
- Human docs: none outside the skill's own subroutine/library files.

## Gaps for review (not planned work)

- `findings-consolidate.md` declares `outputs_written` for `findings.json` but the real consolidated key `coverage_findings` vs the diff reader's old `service_page_coverage` key mismatched; D5 moves the diff reader to `coverage_findings`. Fixture `service_page_coverage` findings arrays migrate; the `RunDiff` output key keeps its name.
- `run-diff-contract.md`'s coverage migration baseline (`:113-117` pattern) is cited in design for "first run under the new rule"; this plan does not add a detection hook for legacy packs that lack `cluster_signature` keys. `verify-diff-fixture.py` has no such rule today; if reviewers judge absent signatures on the prior side need a migration baseline instead of `unavailable`, that is a diff contract question for `prior-pack-diff` — flagged, not resolved here.
- `run-ahrefs.ts` discovery `groupedTopClusters` consumes `clustered-anchors.json`, unaffected; the coverage entry reads `cluster.csv` only (brief) even though `clustered-anchors.json` exists, matching the deterministic-writer principle.

## Proof map

| Criterion | Test | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 all clusters `unavailable` w/ reason, no seed/severity on no-inventory pack | `test/coverage-unavailable.test.ts` "unavailable on no-inventory pack": pull-slice → rebuild entry → copy `no-inventory-pack` to `<tmp>/.spec/shared/.../fixture-heating.test/` → spawn entry → assert every cluster.csv row yields unavailable + reason + absent keys | `bun run test:backlink-coverage` | missing script, seeded/severity'd unavailable rows, missing `cluster_signature` | seconds | entry or CoverageFinding change |
| 2 no network, no sitemap read | same file: second spawn with `bun --preload <harness>` stubbing `fetch`/`net`/`dgram` to throw + planted `sitemap.xml` inside the pack dir → output unchanged, all `unavailable` | `bun run test:backlink-coverage` | any fetch/dns/socket in script or imports; sitemap branch reintroduced | seconds | entry change |
| 3 diff contract lists `unavailable`; either-side → unavailable, never a change | new fixture `10-unavailable-coverage` + regenerated `02` expected diff; verifier extended | `bun run test:backlink-diff-fixture` | contract drift, `zero`-default regression, unavailable reported as change | seconds | contract/verifier change |
| 4 reports show each unavailable cluster + reason, no build advice | recordings replay half of `coverage-unavailable.test.ts`: recorded `report-team.md`/`report-client.md` contain each `unavailable_reason` string and contain none of the six `recommendation_seed` phrase ids | `bun run test:backlink-coverage` | renderer instructions that invent advice, dropped reason text | seconds | doc or recording change |
| wiring | `test:backlink-coverage` listed under `framework:verify:rest-b` | `bun run framework:verify:cheap` + `bun run test:changed` selection | unlisted proof | seconds | package.json change |
| regression | `test:backlink-diff-fixture`, `test:backlink-pull-rebuild`, `hooks:selftest` (context-loading scan), `skills:scan` | per-repo check names | contract or frontmatter breakage | seconds-minutes | any owned-path change |

Red-before (observed this pass): `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` — 13/13 fail (missing `service-page-coverage.ts`, missing `recordings/coverage-unavailable-guard/`). `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py` — `FAIL fixture-set: expected nine diff fixture cases, found 10` (fixture edits vs un-updated verifier).

Test commit: `1617a6c32` — new test file, no-network preload helper, no-inventory pack fixture + writer + provenance, diff fixture re-key/new case/expected-diff updates, package.json wiring.

## Blockers

None. `akrogon status` shows no `Missing:` env lines (`env_names: []`); `claude -p` sessions for D10 reuse the operator login proven by the leaf's `proofs` record (session `6dce2365`, success 2026-10-12). Robert's pack read is read-only filesystem access already exercised this pass.

## Implementation notes (2026-10-13, check.fix)

- N5 (plan correction, review F1): D7's "may render one line" phrasing let the
  recorded client report name zero unavailable clusters, failing criterion 4
  verbatim. Corrected: both reports must show every unavailable cluster with
  its `unavailable_reason` verbatim — `render-client-report.md` renders one
  `unavailable` line per cluster in Limitations; `render-team-report.md`
  requires a row per cluster even when all are unavailable. Criterion-4 proof
  strengthened to assert every recorded cluster_id + reason appears in both
  the render-stage recordings and the integrated whole-skill reports.
- N6 (review F2): `service-page-coverage.md` now cites
  `analysis/anchor-cluster-keywords` as the owner of `cluster.csv`, which is
  accurate (that stage writes the file) and keeps the canonical-pull
  verifier's owner-citation check meaningful rather than deleted.

## Implementation notes (2026-10-13)

- N1: U3 (no-inventory pack fixture) landed in plan.synthesis test commit `1617a6c32`; no wave-1 unit remains for it. The plan's wave list now has one unit per wave (U1, U2) then U4, U5 — still parallel pairs where paths allow.
- N2: U6 is committed test code (`coverage-unavailable.test.ts` recordings block, `1617a6c32`), not new work: the assertions turn green when U5's recordings land. Its verification is folded into A's final proof run; it is not delegated.
- N3 (constraint): `coverage-findings.json` is written as the bare `CoverageFinding[]` array so the consolidate stage can consume it verbatim into `findings.json.coverage_findings` (real-pack key); the test accepts array or `{coverage_findings}` for resilience but the canonical output is the array.
- N4 (constraint): the diff stage's `current_run_artifacts` is bound in the capture handoff as the run-root path plus the four named artifact paths; the stage resolves `findings.json` inside the run root, matching the report stages' `run_artifacts` semantics.
