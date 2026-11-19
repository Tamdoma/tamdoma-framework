# Slot B review of one-main-keyword

2026-11-19 · check.review

- Base `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953`
- Reviewed head `4bf7f2068a25a6dac63dfb5bf48adfec4f10aed6`
- Verdict `fix`

## Fixes

### F1. A targeted IA edit can update keyword and read artifacts before failing on an older phrases file

Source: the accepted-title workflow in `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md:33` runs the targeted keyword merge, updates the competition report and then runs the blocking IA selection. The blocking check also runs for other targeted IA edits with existing deliverables (`arch-create-ia/SKILL.md:314`).

Using the actual pre-leaf Buffalo `phrases.yaml` from the reviewed base, the real CLI planned and built the Sanborn targeted entries from saved Buffalo data and merged the head term successfully. `mergeOffice` spreads the old base (`keyword-research.ts:890`), so the result still lacks `main_keywords`. The next `plan-pages.ts` exits 1 at `ia-plan.ts:308` with `FIELD_INVALID`. The regenerated full-run file exits 0 with the same saved reads and marks. See `implementation/check-review-b-pin-and-targeted-1795056980896-51906.log` and `implementation/check-review-b-existing-ia-1795056912778-4152773.log`.

This hits the existing targeted workflow and the D7/D10 gap. Repeating the targeted keyword route cannot add the missing list, and the failure arrives after the workflow has begun modifying deliverables. Keep D10's refusal for missing site-wide inputs and make the targeted workflow check the existing deliverable before changing keywords, reads or IA files, with an explicit full-local-run recovery. Prove the targeted boundary with an existing pre-leaf artifact and the resulting no-write or successful-upgrade behavior.

### F2. The documented first main-keyword pin can fail before it reaches pin validation

Source: an operator creating their first `overrides.yaml` after the new `MAIN_KEYWORD_MISSING` halt follows `arch-research-keywords/subroutines/output/write-phrases.md:16`, which tells them to pin `main_keyword.<service>`. The format description in `subroutines/prep/local-offerings.md:16` gives the two pin maps without saying `pins` is required when there are no head-term pins. `OVERRIDES_SHAPE` (`keyword-research.ts:448`) requires `pins` under D4. On the Buffalo business, the CLI rejected `main_keyword: {bees: bee removal}` with `pins: must be a mapping`, and adding `pins: {}` made the same command succeed. See `implementation/check-review-b-pin-and-targeted-1795056980896-51906.log`.

This breaks the operator recovery path named by criterion 1 and the pin setup in criterion 2. Document the minimal valid file, including `pins: {}` for a first main-keyword pin, in the setup and halt instructions. Preserve D4's schema.

## Verification

- Read the kept final logs. `final-omk-c1` through `final-omk-c4` pass all seven new cases. The four deliberate breaks fail their intended cases. The completed `cheap` check and `hooks:typecheck` are green. The whole IA spine passed 138 tests on the reviewed head.
- Criterion 3: the reviewed base-to-head Buffalo diff adds 25 lines and removes zero. The narrowed planned read replay also passed on the reviewed head, `implementation/check-review-b-omk-c3-reads-1795056912906-4152775.log`. The planned case was present in the implementation's whole-file run. No planned test, helper used by the final proofs, or runner configuration changed after those proofs.
- Criterion 5: Keyword Cells uses the service-wide main keyword, spells out geo service composition, drops the `city_phrase` exception and leaves the operator choice at the IA checkpoint. `group-terms.md` is unchanged. Followed the IA spine pointer and read the affected skill, mapping, override and halt docs plus the targeted callers. No `AREA.md` changed.
- D12: the default recorded Buffalo run had no overrides. The plan and candidate replay are current and the changed overrides and halt instructions do not change the grouping decision for that run. The regenerated phrases preserve the read inputs. Stage 4 model output remains deferred to the leaf named by the design.
- Grants are empty. The 33 kept check logs match the 33 completed check entries in `issues/timings.jsonl` at review. The recorded proofs and the review commands used saved inputs and scratch files, with no covered or paid launch.

## Test-Change trailers

- `4b5446371` · `Test-Change: .claude/hooks/tests/ia-spine.test.ts plan.synthesis: one-main-keyword criteria 1-4 cases added. handRun takes hand-answer city phrases from the planned plan.yaml (same values on the Buffalo records, so no existing expectation changes). handInputs writes main_keywords and takes an optional homepage, per brief criterion 4 and plan D10 (plan-pages refuses local phrases without main_keywords). No existing expectation changed.` Accepted. The helper changes use the plan's generated terms and make the existing hand input valid under D10. Existing assertions stay in place.
- `bc0800c42` · `Test-Change: .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml real build: build-phrases.ts rerun on the recorded run plan, candidates, groups and answers (plan D11). The only change is the added main_keywords block, 0 lines removed against 1b553644e.` Accepted. Criterion 3's rebuild and the reviewed-base diff confirm the cited source.
- `97444fb6c` · `Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia-hand/titles/phrases.yaml plan D10: plan-pages now refuses local phrases without main_keywords, so the hand title input gains one main keyword per service (first listed term free of "near me" and office cities; fleas lists none, so its Buffalo main keyword). No other field changed.` Accepted. The hand fixture adds only the required list and the existing title tests pass.
- `4bf7f2068` · `Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md plan docs line: stage 2 run/phrases.yaml is the build-phrases.ts output on the recorded inputs, rebuilt with no paid call when the build rule changes; a rebuild keeping head terms, queries and homepage.term leaves stage 3 current (criterion 3). No test expectation changed.` Accepted. This documents the deterministic rebuild shown by the fixture diff and read replay.

## 2026-11-19 · check.repair

Repaired head `f7bd646dd842da5378916ccf87134fce9471eae8`.

- **F1 repaired** in `49c139683` (reproduction) and `5546f27de` (fix). Targeted local IA now runs its read-only selection before edits or the accepted-title chain. The targeted keyword planner also refuses an existing legacy `phrases.yaml` beside `overrides.yaml` before writing the override or plan. Both checks tell the caller to rebuild through full local keyword research. The one-office plan still uses the full run's existing site-wide list at merge.
  - `implementation/check-repair-f1-red-1795057134962-207920.log` shows the regression test failing on the old code because planning returned 0. `implementation/check-repair-f1-green-1795057239114-277507.log` shows it passing on the repaired head, preserving the old phrases and override bytes and creating no plan files.
  - `implementation/check-repair-f1-ia-preflight-1795057272074-301100.log` exercises the documented selection command with the actual pre-leaf Buffalo artifact, then with the regenerated one. The first gives `FIELD_INVALID` and the full-route recovery. The second prints `main_keywords`.
- **F2 repaired** in `f7bd646dd`. The previous halt instructions gave only `main_keyword.<service>`. The setup now shows a complete override with `pins: {}`, and the halt points to it and says to rerun from planning. The original rejection without `pins` is in `implementation/check-review-b-pin-and-targeted-1795056980896-51906.log`. The exact YAML block from the repaired docs produces the requested `bees` pin in `implementation/check-repair-f2-documented-pin-1795057238952-277515.log`.
- **Planned proofs** on the repaired head. Criteria 1–4 and the saved reads replay all pass in `implementation/check-repair-omk-c*.log`. The base comparison is still 25 additions and zero removals, and `group-terms.md` matches the reviewed base. The full IA spine passed 139 tests in `implementation/check-repair-ia-spine-1795057262229-277513.log`. Typecheck passed in `implementation/check-repair-typecheck-1795057248917-277510.log`. No covered operation ran.

- `akrogon verify` returned green on the repaired head. The configured `cheap` check is in `implementation/check-cheap-1795057306004-305082.log`.

## 2026-11-19 · merge

- Solo attempt `9bd0823a-a31d-4a2f-8cc5-2d6151132c16`. Rebase target `682e96b9eb1065277f01bd0f5a49a66662b37e51`, previous base `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953`, pre-rebase reviewed and repaired head `f7bd646dd842da5378916ccf87134fce9471eae8`, resolved head `d170d9b09680120f5ea474fa2b6ee75f60fc041a`.
- Resolved the Keyword Cells conflict by keeping the office landing cell when the existing Local URL rule assigns an office to `/`, including on a multi-office site. The leaf's homepage term and region rule applies when `/` is a standalone homepage. Checked the Local URL anchor.
- The kept `git range-diff` in `implementation/check-merge-range-diff-1795060077918-1693666.log` shows only that documentation resolution across the seven commits. The retired-lesson check returned `none`.
- `akrogon verify --attempt 9bd0823a-a31d-4a2f-8cc5-2d6151132c16` passed on the resolved head. The full verification log is `implementation/check-verify-1795060780697-1694609.log`, including all main-keyword cases and the three-office Buffalo homepage landing case.
