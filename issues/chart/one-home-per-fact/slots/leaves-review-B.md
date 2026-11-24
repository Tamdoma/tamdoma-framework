# Leaves review B, one-home-per-fact

Slot B, 2026-11-22, main `9c9a9f63d7`. Disagreements only. `H/` = `.claude/hooks/`, `S/` = `.claude/skills/`, `FX/` = `H/tests/fixtures/client-voice-spine/`.

## Corrections check

- **C1, review-guards and the hook-guards paragraph: caller binding does not stop #808.** See "Most important" at the end.
- **C2, review-guards: the business folder was cut on no evidence.** My D1 named two writes, both in sibling `deliverables/`. No Buffalo review run had a change under `.spec/shared/business/` or `context/` (0 of 12). The reviewer reads records as its source (`S/write-review-copy/subroutines/lanes/website.md` Facts), so a record changed mid-review means a stale review whoever wrote it. Keep the business folder in the hash set.
- **C3, review-guards: the spec set is safe.** Spec writers are prep, its three carry scripts and `batch-lane.ts reconcile`. All run before the review (`workflow/orchestrator/parallel.md` "Selected-page rewrite"). The rewrite recording's spec hashes are equal post-sync and post-review.
- **C4, h1-home: "found from the workspace layout" is a second home for a path.** The blueprints already bind `meta_mapping_path`. The build entry should take that binding as an argument. Otherwise no defect.
- record-route and spec-copies corrections: no defect in the mechanism. Gaps are listed per leaf below.

## record-amend-skill (hands off now)

- **A1, criterion 4 cannot pass inside the leaf's ownership.**
  - `H/validation/validate-handoff-schema.ts` checks top-level input keys only. `validateArrayInput` checks items only for `items_type` path or string, and `validateObjectInput` only checks the value is an object. Nothing checks a file exists. `H/infrastructure/handoff-resolver.ts` checks existence for top-level `type: path` inputs only.
  - The create skill has the same gap today: no hook checks `records[].path` against `outputs.business_paths`. The write gate catches it at Write time.
  - A skill script cannot refuse "before the worker runs". The worker runs it.
  - Fix: cut criterion 4 to the one thing nothing else catches, a blank `decision.words` or `decision.date`, as a skill-keyed branch beside `validateBusinessPaths`. Add `validate-handoff-schema.ts` to Owned. An unlisted path and a missing file are already refused at the gate by criterion 2.
- **A2, Owned misses files the new skill must touch** (this answers the design's open item on registry checks):
  - `H/tests/context-loading-coverage.md` needs a row, or `scan-context-loading.ts --check` fails `coverage-drift`.
  - `workflow/orchestrator/handoff-schema.md` names only the create skill in its business-path exception, and `H/tests/business-record-lane.test.ts` asserts that doc text.
  - `SKILL.md` needs ten inject page lines (`H/tests/page-line-contract.test.ts`), `model: claude-opus-5-5` with `effort: medium` (`workflow/scripts/contracts-verify.ts` effort oracle) and a description of 200 to 600 characters (`schemas/skill.schema.yaml`).
  - No hand-kept skill list exists. `H/infrastructure/skill-registry.ts` scans directories.
- **A3, criterion 1 "and the file changes" cannot be shown at the PreToolUse entry.** The hook returns allow. It runs no Edit. Drop the clause.
- **A4, "no other dispatch live" is prose only.** No hook refuses a dispatch because another window is live. The read-list case fails loudly (`business-read-undeclared`). The other case is silent: while the amend window is live, any worker's Edit to a listed record passes, because the new match is not caller-bound either. Record it as a stated limit beside Bash.
- `blocked-by: []` and #833's single owner: no disagreement.

## review-edit-guards (hands off now)

- **G1, criterion 4 breaks committed replays the design does not list.** Recorded before files hold only `lane` and `pages`. Three tests feed them to the real `check`:
  - `H/tests/website-rewrite.test.ts`, the rerun of `check website --units` against `rewrite-before.json`.
  - `H/tests/client-voice-spine.test.ts`, the ecommerce rerun compared with `check.json`.
  - `H/tests/local-area-facts.test.ts`, `compareLane` against a recorded `before.json`.
- **G2, criterion 5 cannot pass as written.**
  - `FX/website/rewrite/` has no pre-review tree. It holds one final-state `artifacts/` tree and hash files. A real `record` over it records the post-review state and proves nothing.
  - `FX/review/website/before/manifest.yaml` names `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/*.yaml`. Those files are not under `FX/review/`. They exist only under `FX/website/happy/artifacts/`.
  - The framework repo has its own `.spec/`. "Nearest ancestor holding `.spec/`" resolves fixture targets to the framework root, where the specs are absent.
  - The leaf does not say what `record` does with an absent spec. An error breaks test (c) for every website-shaped recording. A null hash passes silently.
  - Fix: resolve with `resolveRepoPathField` (`S/_shared/libraries/repo-paths/index.ts`), as `check-writing-pages.ts` and `unit-outcomes.ts` do. State the absent-spec rule. Prove criterion 5 in a temp project built from the `artifacts/` tree, as `website-rewrite.test.ts` already does.
  - A mapless record exists only in committed recordings, because `record` and `check` run in one skill run. Scope criterion 4 so it does not force a re-record with no grant.
- **G3, criterion 3 reverses a criterion test of an earlier leaf.** `H/tests/check-review-edit-selection.test.ts` asserts "check under the same selection ignores sibling drift" (commit `c3102b97cd`, unit-inventory-reconcile). The design does not name it.
  - No proof exists either way. Buffalo never ran a `--units` review: all 12 before records hold every page.
  - A second rewrite's writer batch beside the review would fail valid work, the same class as D1.
  - If kept, no new field is needed. `WebsitePage.sha256` is already recorded. Record every page, compare invariants for selected pages and `sha256` for the rest.
- **G4, the module must own the section split, not only the predicate.** Decide it now.
  - `check-writing-pages.ts` splits on `[\w-]+` with CRLF normalization.
  - `check-review-edit.ts` reads `S/_shared/constants/section-markers.json` (`[a-z0-9-]+`), per line, and never extracts a body.
  - A third copy, `sectionBody`, sits in `client-voice-spine.test.ts`.
- `sources: []`: see "Most important".

## h1-from-seo-plan (shape)

- **H1, criterion 5 is a count and a self-test.** "133 routes" is a count. The script calls `parseMetaMapping`, so comparing its output with `parseMetaMapping` tests the function against itself. It also commits a client's SEO plan into the framework repo. Drop it. Criterion 1 covers the path with the existing fixture.
- `blocked-by` and sources (epic owner, both leaves carry both): no disagreement.

## specs-hold-no-copies (shape)

- **S1, pages can ship with no H1.** h1-from-seo-plan criterion 4 keeps the writer `#` line when no lookup is given. This leaf deletes that line from every write-content page. A write-content walk with no SEO plan then builds H1-less pages silently. Add: the derivation halts for a write-content manifest with no lookup. Keep `carrySpec`'s `H1_MISSING` halt when it stops writing `h1`, so a plan gap still stops at prep.
- **S2, criterion 2's second half tests a model following prose.** `REWRITE_SOURCES_CHANGED` exists only in `S/write-content/subroutines/prep/init-manifest.md`. No script compares the lists. Move the comparison into `batch-lane.ts`, or drop that half.
- **S3, criterion 5 names no size.** "Buffalo-sized" needs the unit count and the record bytes per unit.
- **S4 [LC], the brief does not say whether the writer still sees its page's H1.** If hero copy needs it, `meta-mapping.md` joins `source_paths` and the fit number in criterion 5 changes.
- `blocked-by: h1-from-seo-plan`: actual.

## Most important: nothing charted stops the #808 edit

- In Buffalo review `2dd69f69` the review worker (`agent-a2de8b63c8ef432e1`) made 82 Bash calls and no Edit or Write call. It wrote pages through a Python helper (`open(p,"w").write`) and changed the plan's H1 cells with `sed -i -E … $M` on `meta-mapping.md` (transcript, 22:28:20 UTC). It also started three nested Agent workers.
- `validateWritePath` sees Write and Edit only. Caller binding would not have blocked that run. A's correction keeps Bash open as a "stated limit", and that limit is the reproduction.
- This withdraws my D1 (b) as the fix for #808. It rested on a check I had not made.
- Two more conditions on the binding itself:
  - `H/pretool/pretool-skill.ts` opens the dispatch with `agent_id: null`. The id is bound later from the Skill receipt (`H/posttool/posttool-skill.ts`, `persistForkedSkillReceipt`). Refused binds keep only `unbound_agent_id`.
  - Nested Agent workers have their own ids.
- Consequence: #808 has a completion owner that cannot deliver its expected behavior, and this chart's leaf carries no source.
- What can be built: a hash at `record` and `check` sees Bash writes. Use it on the files the review reads as sources: the specs, the business folder, and `meta-mapping.md` while review rule 11 still reads plan H1s.
  - That fails 1 of 12 Buffalo runs (`353019af`, SEO planning rewrote the plan under a running review). That review read a plan that changed under it, so failing is the right answer there.
  - The compositions write of D1 stays out of the set.
- With that set, review-edit-guards delivers both halves of #808 and should carry it in `sources`.
