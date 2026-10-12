# Intake: backlink-audit-run

## Scope
A backlink portfolio audit runs from pull through analysis, report validation and promotion on a normal run folder, producing a promotable nine-artifact pack whose disavow and competitor evidence is sourced and correctly scoped.

Settled without a fork (B): discovery keeps rows with no `cluster_id` in classification evidence and excludes them from cluster SERP queries (`scripts/run-ahrefs.ts:518-555`). Proof runs on a real upstream-produced run folder; `scripts/smoke-promotion.ts:314` fabricates the missing CSVs and `run_root`, so a green smoke run proves nothing (B, LESSONS.md:108).

Grouping approved by operator 2026-10-12 ("1a"): seven charts from the 17 reports pulled 2026-10-12.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#226
- GitHub: Tamdoma/tamdoma-framework#227
- GitHub: Tamdoma/tamdoma-framework#228
- GitHub: Tamdoma/tamdoma-framework#230
- Operator: 2026-10-12 chart-issues door

## Source: Tamdoma/tamdoma-framework#226
# test-audit-backlink-portfolio: analysis always halts on anti-ai-smell pass 2, and promote-deliverable cannot pass its file checks

Source: Tamdoma/tamdoma-framework#226
URL: https://github.com/Tamdoma/tamdoma-framework/issues/226

Unverified intake.

## Observation
Three problems stop the backlink-portfolio-audit blueprint after the analysis phase on a real run.

1. `validation/anti-ai-smell` pass 2 always HALTs with `VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output`. No runtime enforces the structured output, so every analysis phase ends PARTIAL and review cannot start. Pass 1 passed on both reports.
2. `finalize/promote-deliverable` step 2 expects `diff.json`, `link-grades.json` and `toxic-links-summary.json` at `run_root`. Their writers put them at `analysis/diff.json` (diff-vs-prior-run), `analysis/link-grades.json` (ahrefs-spam-signals) and `raw/toxic-links-summary.json` (toxicity-tiering). The result is HALT `missing-source-artifact`.
3. `finalize/promote-deliverable` step 9 will HALT `unknown-top-level-artifact` on `unit-outcomes.json` and `unit-outcomes.json.lock`. `_shared/scripts/unit-outcomes.ts` writes them beside the manifest at `run_root`.

Also seen in the same run:
- `classification.csv` and `cluster.csv` are on the promote allowlist, but no subroutine writes them.
- `analysis/service-page-coverage` looks for the technical-SEO pack under `callbullseye.com`, while test-audit-technical-seo saved it under `callbullseye-com`.
- `disavow_justification.notes` has no structured never-disavow list, so the exclusion of owned domains depends on the analyst.

## Location
Consumer repo bullseye-home-services, blueprint backlink-portfolio-audit, phase backlink-analysis, skill test-audit-backlink-portfolio. Files: `subroutines/validation/anti-ai-smell.md`, `subroutines/finalize/promote-deliverable.md`.

## Reproduction
Run the analysis scope on any Ahrefs API run. It happens every time.

## Expected behavior
Not provided.

## Urgency
The blueprint cannot reach review or promotion. The local workaround was to edit anti-ai-smell so it skips pass 2 with `WARN: PASS_2_SKIPPED`, and to edit promote-deliverable so it reads the 3 artifacts from their writer paths and excludes `unit-outcomes.json`, `unit-outcomes.json.lock` and `analysis/**`.

## Source: Tamdoma/tamdoma-framework#227
# test-audit-backlink-portfolio: analysis and promotion cannot complete — BacklinkPullResult never crosses phases, promotion looks for files at the wrong paths, two promoted files have no writer

Source: Tamdoma/tamdoma-framework#227
URL: https://github.com/Tamdoma/tamdoma-framework/issues/227

Unverified intake.

## Observation
Running the `backlink-portfolio-audit` blueprint end to end on a consumer site (robertbpayne.com, run `2026-10-10T18-30-00Z`) hit three contract gaps between phases:

1. **`backlink_pull_result` cannot reach the analysis phase.** The analysis dispatch was blocked with `Missing required input: backlink_pull_result`. The pull phase returns `BacklinkPullResult` in memory only (its log says "Their outputs are in-memory only, per contract"), so a separately dispatched analysis phase never receives it. Workaround used: pass `inputs.backlink_pull_result` as an object with a `materialization` instruction telling the analysis to rebuild it by running `data/csv-normalise` on the manifest's raw CSVs.
2. **Promotion looks for three files at the run root, but their writers put them in subfolders.** `finalize/promote-deliverable` (and the blueprint "Analysis -> Review" handoff) expects `diff.json`, `link-grades.json` and `toxic-links-summary.json` at `run_root`. The writers put them at `analysis/diff.json`, `analysis/link-grades.json` and `raw/toxic-links-summary.json`. Promotion would HALT `missing-source-artifact`.
3. **`classification.csv` and `cluster.csv` have no writer subroutine.** Both are in the nine-artifact promotion allowlist and are needed by `diff-vs-prior-run`, but no subroutine declares them in `outputs_written`. The analysis agent wrote them itself in the fixture shape.

## Location
`.claude/skills/test-audit-backlink-portfolio/`: `subroutines/finalize/promote-deliverable.md`, `subroutines/analysis/diff-vs-prior-run`, `ahrefs-spam-signals`, `toxicity-tiering`, `data/csv-normalise`; blueprint `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` (Pull -> Analysis and Analysis -> Review handoffs).

## Reproduction
1. Run backlink-preflight and backlink-pull for any site in API mode.
2. Dispatch backlink-analysis with a fresh handoff (scope `analysis`). It is blocked on `backlink_pull_result`.
3. After a workaround, analysis completes. Compare the promotion allowlist paths with where the files actually landed.

Happens every run.

## Expected behavior
- The pull result is saved to disk, or the analysis phase rebuilds it from the manifest by contract.
- Promotion source paths match the writers' output paths.
- Every promoted artifact has an owning writer subroutine.

## Urgency
Blocks the analysis and promotion phases of the blueprint on every run. Workaround: hand-written `backlink_pull_result` materialization in the handoff, plus manual promotion of the nine files from their actual paths.

## Source: Tamdoma/tamdoma-framework#228
# test-audit-backlink-portfolio: anti-ai-smell pass 2 always blocks, spam phrase kit misses obvious SEO-sales anchors, discovery runner creates an 'undefined' cluster

Source: Tamdoma/tamdoma-framework#228
URL: https://github.com/Tamdoma/tamdoma-framework/issues/228

Unverified intake.

## Observation
Analysis-phase problems seen on one run (robertbpayne.com, run `2026-10-10T18-30-00Z`):

1. **`validation/anti-ai-smell` pass 2 always blocks.** Result: `HALT: VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output`. The phase spec forbids review or promotion after a validator HALT, so analysis can never reach a clean, promotable state. Pass 1 and `source-citation-check` passed.
2. **The spam-signal kit misses obvious spam anchors, so disavow output is always empty in practice.** 13 links from 13 `.shop` domains on one day (surge rated `critical`, and Ahrefs `is_spam`) use identical SEO-sales anchor text, but none of it matches a seed phrase. `toxicity-tiering` put them in Tier 0, so no domain had two kinds of evidence. Result: 0 disavow lines and 36 single-detector candidates.
3. **The competitor-discovery runner doesn't skip anchors without a `cluster_id`.** `run-ahrefs.ts competitor-discovery` groups by `cluster_id`, so anchors without one form a bogus `undefined` cluster that gets a SERP query. Workaround: pass only rows that have a `cluster_id`.
4. **`data/csv-normalise`, `analysis/anchor-classification` and `analysis/anchor-cluster-keywords` have no runtime script.** The agent runs them inline from the spec on every run.
5. **Root-domain collapse can produce platform-wide disavow entries**, such as `domain:pages.dev`, `domain:firebaseapp.com`, `domain:yolasite.com` and `domain:za.com`. None reached a disavow file this run.
6. **Competitor brand detection uses only the domain label.** A brand name like "Loving Air" (lovingairinc.com) isn't counted, which skews the branded-share benchmark toward 0.

## Location
`.claude/skills/test-audit-backlink-portfolio/`: `subroutines/validation/anti-ai-smell`, `kit/spam-signals`, `subroutines/analysis/toxicity-tiering`, `subroutines/analysis/disavow-tail-build`, `scripts/run-ahrefs.ts` (competitor-discovery), `subroutines/analysis/competitor-benchmark`.

## Reproduction
Run backlink-analysis on any site in API mode. Item 1 happens on every run. Item 2 happens whenever spam anchors fall outside the seed phrases. Item 3 happens whenever exact-match anchors have no taxonomy match.

## Expected behavior
- Pass 2 can run, or degrades without blocking promotion.
- Spam anchors that Ahrefs and the surge check already flag can count as a second detector.
- Anchors without a `cluster_id` are skipped.
- Inline-only subroutines have scripts.
- Shared-platform hosts are disavowed at host level.
- Competitor brand tokens come from more than the domain label.

## Urgency
Item 1 blocks promotion on every run. Workaround: manual promotion after operator review. Items 2 and 6 give misleading audit results to clients. Items 3 to 5 are lower impact.

## Source: Tamdoma/tamdoma-framework#230
# test-audit-backlink-portfolio promote-deliverable cannot run: manifest has no run_root, and unit-outcomes.json at run_root trips unknown-top-level-artifact

Source: Tamdoma/tamdoma-framework#230
URL: https://github.com/Tamdoma/tamdoma-framework/issues/230

Unverified intake.

## Observation
Two problems stop `finalize/promote-deliverable` from running as written, separate from the folder mismatch already filed in #227.

1. Step 1 reads `run_root` from `manifest_path`. The per-run `manifest.json` written by the preflight phase has no `run_root` key, so the leaf has no run_root to read.
2. Step 9 enumerates top-level files at `run_root` and HALTs `unknown-top-level-artifact` on anything outside the nine allowlisted artifacts and the explicit exclusions (only `raw/` is ignored as a subtree). The run folder also holds `unit-outcomes.json` and `unit-outcomes.json.lock`. These are written by framework bookkeeping (`skills/_shared/scripts/unit-outcomes`, used by `.claude/hooks/posttool/skill-completion.ts`) and are on neither list.

Both appear in two consumer repos on the same framework release, in runs that were operated normally.

## Location
`.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md` (steps 1 and 9), backlink-portfolio-audit blueprint phase `backlink-promote`. Seen in `seo/robertbpayne.com/backlink-pulls/2026-10-10T18-30-00Z/` and `seo/callbullseye.com/backlink-pulls/2026-10-10T22-15-00Z/`.

## Reproduction
1. Run backlink-portfolio-audit preflight, pull and analysis for any site.
2. Inspect the run folder: `manifest.json` has no `run_root`, and `unit-outcomes.json` plus `unit-outcomes.json.lock` sit at the run root.
3. Run the review/promote phase. The leaf cannot resolve `run_root` from the manifest, and a literal step 9 would HALT `unknown-top-level-artifact` on the unit-outcomes files.

Happens on every run seen so far (2 of 2).

## Expected behavior
Promotion resolves run_root and completes on a normal run folder without manual copying.

## Urgency
Blocks automated promotion of every backlink audit. Workaround: copy the nine allowlisted files by hand and verify them with `cmp`, as was done for both runs above.

## Source: operator 2026-10-12
46 new issues pulled. We need to consolidate and chart them out. Are they all new? When were they submitted? Use slot b consultant (active in this herdr tab already)

Slot b  wrote it now, so get it and consolidate

1a | 2a |

## Agent findings
Opening map by A and B at 23cd3d8c9, 2026-10-12: [map-merged](../audit-dispatch-contracts/slots/map-merged.md), [map-A](../audit-dispatch-contracts/slots/map-A.md), [map-B](../audit-dispatch-contracts/slots/map-B.md).

#222 completion owner is audit-dispatch-contracts. #226-#230 are composite; repeated defects are deduplicated in work, not in sources (B).
