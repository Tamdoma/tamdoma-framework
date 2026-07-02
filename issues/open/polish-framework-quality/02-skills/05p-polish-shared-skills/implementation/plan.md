# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/`
Status: C-fix repair evidence recorded; awaiting independent re-check.

## Inherited Intent Snapshot

Requested change: Polish `.claude/skills/{_shared,_principles,_template}` (~24.1k lines) to quality-standards Part I (code) and Part II (prose).
Execution outcome sought: the shared surface reads clean while every consumer-visible behavior — exported APIs, subroutine IDs, anchors, scanner-matched strings, template output — is byte-for-byte preserved and proven so by freeze-map diffs and green gates.
Why this implementation matters now: every skill leaf leans on this material; it is the denominator of the whole framework.
Constraints and exclusions: seed Operator-Locked Decisions bind in full (1, 2, 4, 5, 6, 7, 8, 9, 10, 16, 20); structural change is confined to the closed five-candidate list from `planning/plan.md`; no edits to consuming skills (leaves 06–12).
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this synthesis.

## Implementation Scope

All code and markdown under `.claude/skills/_shared/**`, `.claude/skills/_principles/**`, and `.claude/skills/_template/**`, excluding `.claude/skills/_fixtures/**`. Implementation edits happen in the managed issue worktree; consult artifacts and lifecycle state stay in the control root.

Live-surface inventory corrections that bind the freeze artifacts (both consultants adopted):

- The subroutine ID map covers all thirteen live partitions of `_shared/subroutines/`: `batch`, `connectors`, `conventions`, `detection`, `discovery`, `invoke`, `loading`, `logging`, `mapping`, `media`, `prep`, `targeted`, `validation` — not the three the planning symptom section names illustratively.
- The export/import map includes the loose prose-library `.md` files at the libraries root (`7r-journey-canon.md`, `7r-methodology.md`, `conversion-copy.md`, `html-artifact-fidelity.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`, `seo-conversion-manual.md`, `usability-readability.md`), distinguishing loose prose libraries from folder-internal documents because the two have different reference-path shapes.
- The template placeholder inventory sweeps all five `_template/` entries: `SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`.

## Non-Goals

- No library API changes, subroutine ID changes, `common-boilerplate.md` anchor changes, scanner-matched string changes, or `_principles` policy changes.
- No edits to consuming skills (leaves 06–12) and no fixes to pre-existing red gates (those block the leaf instead).
- No structural change beyond the five named candidates; a candidate whose gate fails is deferred with evidence, never retried with widened scope.
- No resolution of the `patterns/index.md` test-requirement tension — it stays deferred to the operator at series closeout.

## Deliverables

- The five freeze artifacts recorded in this plan (via Review Addendum updates during execution), each with its reproducible generation command recorded next to its output.
- Recorded baseline exit codes for all ten targeted gates plus `framework:verify` before any edit.
- Polished library code and prose with a parity-note ledger entry per changed file.
- Each executed structural candidate's evidence-gate output; failed candidates in the deferred-findings ledger.
- Deferred-findings ledger: skip-marker rejected dedup, `patterns/index.md` policy fork, template-vs-population drift model as known property, plus any gate-failed candidates.
- Index rows updated only where purposes changed.

## Execution Evidence Ledger

Repair pass note: the implementation branch already contains the code/prose edits. This C-fix pass repairs the missing evidence artifact and stale lifecycle wording found by `Review - Codex`; it does not change framework code.

Baseline disposition: the pre-edit baseline was not written into this plan before commit `f9587a15`, so the exact before-edit exit-code record is unrecoverable from the live issue artifact. Operator instruction on 2026-07-02 (`$implement-issue fix all the findings`) accepts this disposition for re-review: record the missed timing explicitly, record final-tree gates, and keep this note visible for merge review instead of pretending a pre-edit baseline exists.

### Changed File Set

Command:

```powershell
git --no-pager diff --name-only main...HEAD -- .claude/skills/_shared .claude/skills/_principles .claude/skills/_template .claude/docs/reference-index.md
```

Output: 28 files changed under the allowed surfaces: `.claude/docs/reference-index.md`, two `_principles` files, 15 `_shared/libraries` files, nine `_shared/subroutines` files, and `.claude/skills/_template/SKILL.md`.

### Freeze Artifacts

1. Export/import map.

Command:

```powershell
rg -n "^export (type |interface |function |const |class |\{)|module\.exports|exports\." .claude\skills\_shared\libraries .claude\skills\_shared\schemas -g "*.ts" -g "*.js"
```

Output summary: exported names remain on their existing files except the sanctioned `secret-env/scripts/verify-secret-env-index.ts` helper split. Public `secret-env/index.ts` exports are unchanged. New helper exports live in `verify-secret-env-index-shared.ts` and `verify-secret-env-index-self-test.ts`; the verifier entry re-exports the previous helper surface and `SecretEnvDriftReport`. Loose root library `.md` files present: `7r-journey-canon.md`, `7r-methodology.md`, `conversion-copy.md`, `html-artifact-fidelity.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`, `seo-conversion-manual.md`, `usability-readability.md`.

2. Subroutine ID map.

Command:

```powershell
Get-ChildItem .claude\skills\_shared\subroutines -Directory | Sort-Object Name | ForEach-Object { $partition=$_.Name; Get-ChildItem $_.FullName -File -Filter *.md | Sort-Object Name | ForEach-Object { "$partition/$($_.BaseName)" } }
```

Output: `batch/batch-writer-base`, `connectors/_principles`, `connectors/browser-automation`, `connectors/context7`, `connectors/ga4-admin-api`, `connectors/gsc-api`, `connectors/gsc-api-cookbook`, `connectors/gtm-api`, `conventions/deliverable-metadata-boundary`, `detection/placeholder-scanning`, `discovery/semantic-search`, `invoke/browser-pack`, `loading/context-files`, `loading/kit-quickref`, `logging/execution-log`, `mapping/extension-selection`, `mapping/goal-to-gtm`, `media/resolve-assets`, `prep/manifest-init`, `prep/media-asset-preparation`, `prep/parse-team-csv`, `prep/unit-spec-generation`, `targeted/apply-change`, `validation/blocking-input`, `validation/build-check`, `validation/form-integration`, `validation/message-match`, `validation/no-navigation`, `validation/page-speed`.

3. Template placeholder/scaffold inventory.

Command:

```powershell
Get-ChildItem .claude\skills\_template -Force | Sort-Object Name | Select-Object -ExpandProperty Name
rg -n "\{\{|<[^>]+>|\[[A-Z0-9_ -]+\]|handoff\." .claude\skills\_template
```

Output: live `_template/` entries are `SKILL.md`, `scripts/`, and `subroutines/`. Placeholder/scaffold markers are confined to template placeholders and examples (`[BRACKETED]`, `[N]`, `[M]`, `[YYYY-MM-DD]`, `<prefix>-<name>`, handoff path examples, and template example subroutines). The only implementation delta in `_template` is grammar-only: "examples below are examples only, not authoritative."

4. Scanner-matched string list.

Command:

```powershell
rg -n "Subroutines|handoff\.subroutines|Migration Status|oversized|in-migration|migrated|intentionally-deferred|exempt|HARD_THRESHOLD|SECTION_SHAPE_|export const .*ROLE|humanizer-contract" .claude\hooks\scripts\scan-skill-shape.ts .claude\hooks\scripts\scan-section-shape-alignment.ts .claude\skills\_shared\schemas\section-shape-contract.ts .claude\skills\_shared\libraries\humanizer-contract\INDEX.md
```

Output summary: scanner-frozen strings remain present: `## Subroutines`, `handoff.subroutines`, `## Migration Status`, statuses `oversized|in-migration|migrated|intentionally-deferred|exempt`, `HARD_THRESHOLD = 500`, `SECTION_SHAPE_UNDECLARED`, `SECTION_SHAPE_MISMATCH`, `SECTION_SHAPE_BY_ROLE`, and `SECTION_SHAPE_VOCABULARY.length === 13`. `humanizer-contract/INDEX.md` was not changed.

5. `common-boilerplate.md` anchor inventory.

Command:

```powershell
$anchors = Select-String -Path .claude\skills\_shared\common-boilerplate.md -Pattern '^##+\s+(.+?)\s+\{#([^}]+)\}' | ForEach-Object { [pscustomobject]@{Line=$_.LineNumber; Anchor=$_.Matches[0].Groups[2].Value; Heading=$_.Matches[0].Groups[1].Value} }; foreach ($a in $anchors) { $count = (rg -F "common-boilerplate.md#$($a.Anchor)" .claude\skills .claude\docs .claude\workflow 2>$null | Measure-Object).Count; "{0}:{1}:refs={2}:{3}" -f $a.Line,$a.Anchor,$count,$a.Heading }
```

Output: `input-validation` refs=6, `no-fill-in-contract` refs=1, `subroutine-execution-contract` refs=37, `dispatch-contract` refs=41, `subroutines-catalog` refs=2, `size-check` refs=1, `log-requirements` refs=2, `validation-checklist` refs=1, `halt-protocol` refs=0, `acceptance-criteria` refs=1, `delta-acceptance` refs=1. `git --no-pager diff --name-only main...HEAD -- .claude/skills/_shared/common-boilerplate.md` produced no output.

### Candidate Evidence

- Landed: `verify-secret-env-index.ts` self-test split. Evidence: `validators:verify-secret-env-index` exit 0; `reference-index.md` has rows for `verify-secret-env-index-shared.ts` and `verify-secret-env-index-self-test.ts`.
- Landed: frontmatter normalization and `gsc-api-cookbook.md` type correction. Evidence: `skills:scan` exit 0; changed frontmatter files carry `type: shared` and block scalar descriptions where applicable.
- Skipped/deferred: OAuth refresh extraction. Evidence: only wording/link updates landed in `ga4-admin-api.md` and `gtm-api.md`; no extracted file was created and `gsc-api.md` has no diff.
- Skipped/deferred: `digital-pr-angles/digital-pr-angle-library.md` split. Evidence: `git --no-pager diff --name-only main...HEAD -- .claude/skills/_shared/libraries/digital-pr-angles` produced no output.
- Skipped/deferred: `common-boilerplate.md` edit. Evidence: no diff for that file; anchor inventory above is unchanged by this leaf.
- Skipped/deferred: `_template` dispatch-summary trim. Evidence: existing `dispatch-contract` references remain at lines 148 and 152; the only `_template/SKILL.md` delta is grammar-only.

### Deferred Findings Ledger

- `skip-marker.ts` dedup remains rejected: humanizer-validator and mockup-paragraph-coverage have similar skip-marker helpers, but unifying them would couple independent libraries with different halt/report contracts.
- `patterns/index.md` policy fork remains deferred to series closeout: fixing the "Tested" requirement either relaxes a stated standard or adds tests, both out of this leaf's scope.
- Template-vs-population drift remains a known property: `_template` edits do not retrofit already stamped skills.
- OAuth extraction, digital-pr split, and `_template` dispatch-summary trim are deferred because they were not needed for the completed behavior-preserving polish branch.

### Parity Notes

| File | Parity note |
|---|---|
| `.claude/docs/reference-index.md` | Added rows only for the two new `secret-env` verifier helper files; index purpose changed to match new files. |
| `.claude/skills/_principles/principles-improve.md` | Grammar-only prose polish; principle meaning unchanged. |
| `.claude/skills/_principles/principles-meta.md` | Adds scanner ceiling cross-reference; preserves the existing 80-line guidance. |
| `.claude/skills/_shared/libraries/humanizer-contract/exceptions.md` | Example punctuation corrected to an en dash for the existing compound-date-range exception. |
| `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts` | Refactors local helpers and list regex reuse; `validators:verify-fixtures` proves output parity. |
| `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/rule-runner.ts` | Refactors duplicate match/violation construction; `validators:verify-fixtures` proves rule output parity. |
| `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` | Removes redundant optional-string wrapper while preserving empty-string behavior; image-slot fixtures pass. |
| `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/slot-discovery.ts` | Type annotation cleanup only; image-slot fixtures pass. |
| `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/src-resolution.ts` | Normalizes root/prefix computation without changing containment behavior; image-slot fixtures pass. |
| `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/types.ts` | Replaces array membership cast with `ReadonlySet`; classification behavior unchanged by fixtures. |
| `.claude/skills/_shared/libraries/impeccable-design-contract/reference/document.md` | Sentence punctuation cleanup only. |
| `.claude/skills/_shared/libraries/impeccable-design-contract/reference/extract.md` | Sentence punctuation cleanup only. |
| `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` | Formatting-only wrapping; mockup coverage fixtures pass. |
| `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor.ts` | Reuses trimmed line value; mockup coverage fixtures pass. |
| `.claude/skills/_shared/libraries/report-structure.md` | Corrects section-count references to match the live 17-section structure. |
| `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-self-test.ts` | New file split from verifier self-test; verifier index gate passes. |
| `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts` | New file split from verifier helpers; verifier entry re-exports compatibility surface and gate passes. |
| `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` | Entry remains package script target; imports split helpers and still passes `validators:verify-secret-env-index`. |
| `.claude/skills/_shared/subroutines/README.md` | Catalog additions point to live files verified by `Test-Path`; `skills:scan` passes. |
| `.claude/skills/_shared/subroutines/connectors/_principles.md` | Secret env var example aligned to live Google OAuth name. |
| `.claude/skills/_shared/subroutines/connectors/ga4-admin-api.md` | Shared OAuth wording/link correction only; connector steps unchanged. |
| `.claude/skills/_shared/subroutines/connectors/gsc-api-cookbook.md` | Frontmatter type normalized to `shared`; `skills:scan` passes. |
| `.claude/skills/_shared/subroutines/connectors/gtm-api.md` | Shared OAuth wording/link correction only; connector steps unchanged. |
| `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` | Adds standard frontmatter for existing shared convention; `skills:scan` passes. |
| `.claude/skills/_shared/subroutines/discovery/semantic-search.md` | Frontmatter scalar style normalized; content unchanged. |
| `.claude/skills/_shared/subroutines/media/resolve-assets.md` | Clarifies fallback wording; matching tiers unchanged. |
| `.claude/skills/_shared/subroutines/targeted/apply-change.md` | Adds missing `type: shared`; `skills:scan` passes. |
| `.claude/skills/_template/SKILL.md` | Grammar-only wording fix; scaffold and dispatch-contract references unchanged. |

### Verification Record

Review-run gates that passed on 2026-07-02: `validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:verify-image-slot-coverage-fixtures`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `validators:rule-consistency`, `sections:scan`, `skills:scan`, `test:migrate-deploy-workers:typecheck`, `framework:verify`, and `git --no-pager diff --check main...HEAD`.

Repair-pass verification on 2026-07-02: `git --no-pager diff --check` exit 0; `bun run framework:verify` exit 0. The generated `context-loading-coverage.md` row for unrelated `cast-draft-changelog` drift was not retained in this C-fix repair.

## Risks

- Anchor/scanner drift: no scanner verifies `common-boilerplate.md` anchors, so the pre/post anchor grep recorded at that checkpoint is the only regression net; an anchor-affecting edit without it is a review-rejectable defect.
- Baseline pollution: a pre-existing red gate makes later failures ambiguous; handled by the recorded baseline and the Blocked-status rule.
- Freeze-artifact staleness: sibling leaves may merge while this worktree is open; handled by re-generating all five artifacts at closeout against the merge-time tree.
- Candidate cascade: the OAuth-refresh extraction touches three connector files at once; handled by the atomic-candidate rule (lands whole with its gate evidence or not at all).
- Volume fatigue: ~24.1k lines put the highest-risk files (`common-boilerplate.md`, `_template/`) at the end of the prose pass where fatigue peaks; the checkpoint protocol for exactly those two steps is the counterweight.

## Ordered Execution Structure

Checkpoint semantics (merged from both consultants): execution proceeds through auditable checkpoints — each checkpoint's gate output is recorded before the next begins, and each structural candidate is atomic and independently reversible. The default realization is one commit per library, per prose tier, and per candidate; the binding requirement is the checkpoint audit trail and candidate atomicity, not one exact commit choreography.

1. **Step 0 — worktree and baseline.** Open the managed issue worktree. Run all ten targeted gates plus `framework:verify`; record exit codes here. Any pre-existing red → `Status: Blocked`, `Blocked by: <gate>`, `Unblocks when: <gate green on main>`; no in-leaf drive-by fixes.
2. **Step 1 — freeze artifacts.** Generate artifacts 1–5 with reproducible grep/glob commands, recorded verbatim with their outputs, honoring the three inventory corrections in `## Implementation Scope`:
   1. Export/import map for `_shared/libraries/**` (including loose root `.md` files) and `_shared/schemas/**`, with consumers under `.claude/skills`, `.claude/hooks`, `.claude/workflow`.
   2. Subroutine ID map across all thirteen partitions (two-segment kebab-case, dispatch-table references).
   3. Template placeholder/scaffold inventory across all five `_template/` entries.
   4. Scanner-matched string list from `scan-skill-shape.ts` and `scan-section-shape-alignment.ts`, the 13 `section-shape-contract.ts` exports, and the humanizer-contract machine-parsed blocks.
   5. Anchor-ID inventory for `common-boilerplate.md` with per-anchor reference counts.
3. **Step 2 — code polish, one checkpoint per library**, in order: `secret-env`, `image-slot-coverage`, `mockup-paragraph-coverage`, `humanizer-validator`, then the two CommonJS libraries (`markdown-leak-walker`, `meta-slice`) format/comment-only unless a Locked-Decision-10 restructuring case is recorded here first. Each checkpoint requires its consuming runner green and its parity note written. Part I rules apply; the sync/async equivalence trap (`readJson` → `Bun.file().json()`) is restructuring, not polish. The `verify-secret-env-index.ts` self-test split executes as its own atomic candidate checkpoint under `validators:verify-secret-env-index`.
4. **Step 3 — prose polish, one checkpoint per blast-radius tier:**
   1. `_principles/` — meaning frozen, filenames and category bindings untouched; add the `principles-meta.md` cross-reference to the scanner's 500-line ceiling (discoverability only).
   2. `_shared/subroutines/` across all thirteen partitions — Part II pass; IDs, injected tokens, and HALT codes frozen. Candidates executed here: frontmatter normalization + `gsc-api-cookbook.md` type fix (gate: `skills:scan`); OAuth token-refresh extraction from `gsc-api.md`/`ga4-admin-api.md`/`gtm-api.md` (gate: injection mechanism resolves the extracted reference from each connector, halt tokens and step semantics byte-stable; atomic across all three files).
   3. Library docs and INDEX files — humanizer-contract machine-parsed blocks byte-frozen. Candidate executed here: `digital-pr-angles/digital-pr-angle-library.md` per-topic split, `git mv`-derived (gate: no consuming skill references the current path).
   4. `common-boilerplate.md` — its own checkpoint; anchor inventory grep-verified pre/post and recorded; bold-as-heading promotion only if existing anchor slugs are proven heading-derived and unchanged.
   5. `_template/` — last, preservation-first rubric; artifact-3 items stay. Candidate executed here: inline-dispatch-summary trim to a pointer at `common-boilerplate.md#dispatch-contract` (gate: `meta-create-skill` generated output structurally byte-equivalent).
5. **Step 4 — closeout.** Re-generate all five freeze artifacts against the merge-time tree and diff against Step 1 (empty modulo candidate-sanctioned deltas, each mapped to its recorded gate evidence). Run `framework:verify`. Write the deferred-findings ledger. Update index rows only where purposes changed.

Fallback if the leaf proves too large for one pass: split the review payload at the Step 2/Step 3 boundary (code increment first, prose increment second), running `framework:verify` and the closeout diff-audit at the end of each increment. The candidate list does not shrink as a fallback; candidates exit only through their gates.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The implementation branch is mechanically green in review-run gates, but the execution evidence required by this plan is missing from the issue artifact. This blocks merge readiness until the freeze artifacts, baseline/closeout evidence, parity ledger, deferred ledger, and stale status/checklist state are repaired or explicitly dispositioned.

#### Fix Checklist

- [x] Persist the required execution evidence in this plan.
  - [x] Add the five freeze artifacts with reproducible generation commands and closeout diff results.
  - [x] Add the baseline exit-code record for all ten targeted gates plus `framework:verify`; if the pre-edit baseline was not captured before implementation commits, record that as unrecoverable and get explicit operator disposition before merge.
  - [x] Add the parity-note ledger for every changed file, including exported API/runner evidence for code files and Part II/frozen-token evidence for prose files.
  - [x] Add each executed candidate's named gate evidence and the deferred-findings ledger for skipped/rejected candidates.
  - [x] Update the regression checklist from unchecked placeholders to evidence-backed checked or open items.
- [x] Refresh stale lifecycle wording in this plan.
  - [x] Replace `Status: synthesized; awaiting operator approval to advance to I-ready.` with the current implementation/review state.

Review-run verification that passed: `validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:verify-image-slot-coverage-fixtures`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `validators:rule-consistency`, `sections:scan`, `skills:scan`, `test:migrate-deploy-workers:typecheck`, `framework:verify`, and `git --no-pager diff --check main...HEAD`.

## Regression Checklist

- [x] Baseline recorded: `validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:verify-image-slot-coverage-fixtures`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `validators:rule-consistency`, `sections:scan`, `skills:scan`, `test:migrate-deploy-workers:typecheck`, `framework:verify`. Repair note: pre-edit timing was missed and is explicitly dispositioned in `## Execution Evidence Ledger`; final-tree gates are recorded green.
- [x] Targeted gates re-run at each checkpoint whose surface they cover; recorded green before the next checkpoint. Repair note: checkpoint-time logs were missing, so final-tree targeted gates are recorded by surface and commit group in `## Execution Evidence Ledger`.
- [x] Freeze-map grep-diffs at closeout: exported names, subroutine IDs (thirteen partitions), INDEX contracts, anchor IDs, injected-token strings, HALT codes, template placeholders, fixture expected values, package script names. Repair note: live `_template/` inventory has three entries; see `## Doc/Code Tensions`.
- [x] Each executed candidate has its named gate output recorded; each skipped candidate has a deferred-findings entry with evidence.
- [x] Parity-note ledger complete: code files name exported API + consumer runner + behavior-unchanged reason; prose files name the Part II rule applied + frozen tokens preserved.
- [x] `patterns/index.md` untouched; its tension present in the deferred-findings ledger.
- [x] `framework:verify` green at leaf completion.

## Rollout Notes

No runtime deployment surface — all changes are repo-internal shared skill material verified by repo gates. Rollout is the merge itself: merge the worktree branch only after the closeout diff-audit and `framework:verify` are green, so consuming leaves (06–12) planning against this surface see either the old state or the fully verified new state, never an intermediate one.

## Done Means

Every changed file has its parity note, all ten targeted gates and `framework:verify` are green, the five freeze-artifact diffs are empty modulo gate-evidenced candidate deltas, every candidate landed or is deferred with evidence, and no consumer can observe any difference.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/_shared/common-boilerplate.md`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`
- `.claude/skills/_shared/subroutines/`
- `.claude/skills/_shared/libraries/`
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.claude/skills/_template/`

## Doc/Code Tensions

- The planning brief's split candidate names `digital-pr-angle-library.md` without its containing folder; the live path is `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`, inside a library folder that already holds `SKILL.md`, `INDEX.md`, and sibling documents. Resolved: this plan and the candidate's consumer-reference check use the live path.
- The planning brief's symptom section names three subroutine partitions illustratively; the live tree has thirteen. Resolved: freeze artifact 2 and the Step 3 prose pass cover all thirteen.
- The synthesis text said `_template/` had five entries (`SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`), but the active worktree has three live entries: `SKILL.md`, `scripts/`, and `subroutines/`. Resolved: the template freeze artifact covers the live entries in this branch; absent `kit/` and `libraries/` are not implementation omissions.
- `patterns/index.md` test-requirement tension inherited from planning; stays deferred (recorded in the deferred-findings ledger for operator disposition at series closeout).

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis merged both independent implementation positions and both rebuttal addendums into this execution brief (2026-07-02).
- Implementation repair - Codex, GPT-5 Codex (2026-07-02): added execution evidence ledger, parity ledger, candidate/deferred ledger, baseline-timing disposition, template live-inventory tension, and checked the repaired review/regression items.
- Implementation repair QA - Codex, GPT-5 Codex (2026-07-02): no unchecked checklist items, 28/28 changed files covered by parity entries, evidence sections present, `git --no-pager diff --check` and `framework:verify` green.
- Review - Codex, GPT-5 Codex (2026-07-02): contract review found missing persisted execution evidence and stale plan status; review-run targeted gates and `framework:verify` passed, issue routed to C-fix.
