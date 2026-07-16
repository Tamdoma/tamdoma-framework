# Implementation Plan

Status: In Progress

## Inherited Intent Snapshot

- **Requested change**: Execute the approved planning decision — a framework-side v2 revision of the diffusion-curve calibration reference set: evidence-gated full-roster revalidation, the category-relevance codebook rule with explicit per-slice language handling, a failure-triggered versioned revision procedure, and a coherent authored v2 seed snapshot with ledger, INDEX, and fixture updates.
- **Execution outcome sought**: The framework ships reference-set v2.0.0, tribe-codebook 1.1.0, calibration-snapshot 2.0.0 (`seed`, us + hr slices), honest ledger rows, and passing fixtures — so the consumer run can collect promotion evidence and re-attempt promotion as its own follow-up.
- **Why this implementation matters now**: Promotion is unreachable for every consumer until the stale reference set is revised; the first live refresh failed rank-order verification in both markets as a true positive about the reference set.
- **Constraints and exclusions**: No scorer code changes, no new snapshot schema fields, no per-market rosters, no cadence, no runtime version-equality enforcement, no consumer-side re-run or promotion. Done-line is framework-side only (operator-locked).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The diff is bounded to five existing method-pack artifacts, the existing scorer fixture, and the shared Ahrefs client/runner plus their existing tests; no new tracked artifacts.
- **Execution trigger**: Planning synthesis approved 2026-07-16; operator approved implementation and delegated the replacement-roster decision to current research.

## Implementation Scope

- `.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` — category-relevance rule, paired examples, language decision, version 1.0.0 → 1.1.0 (frontmatter and fingerprint heading).
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` — v2.0.0 roster, selection criteria, accepted/rejected candidate record, failure-triggered revision procedure.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json` — authored v2 seed, us + hr slices for all three categories.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md` — v2 revision rows at market-slice grain plus the one-line grain wording alignment.
- `.claude/skills/_shared/libraries/diffusion-curve-method/INDEX.md` — minimal calibration-reference summary wording for the revision-procedure vocabulary.
- `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` — fixture adaptation and new assertions; no scorer behavior change.

- `.claude/skills/_shared/libraries/ahrefs-client/index.ts` and `test/ahrefs-client.test.ts` — current `keywords` response extraction with a live-shape regression fixture.
- `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` and `scripts/test/ahrefs-pull-runner.test.ts` — current limits response parsing and a 3,200-unit matching-terms projection with quota regressions.

## Non-Goals

- No change under `.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts`; no new scorer outcomes, verdict semantics, or demotion-rule changes.
- No new snapshot schema fields; no per-market category rosters (a shared-roster failure escalates to the operator as a schema-change decision, per the planning blocking bar).
- No runtime enforcement of snapshot/codebook version equality — contract and tests only.
- No scheduled re-validation cadence; the revision procedure is failure-triggered.
- No consumer-repo work: no re-run, no re-classification of consumer corpora, no promotion. Promotion-grade evidence collection is the documented consumer follow-up.
- No new tracked working-notes artifact: the accepted/rejected candidate record lands in `reference-set.md`; temporary analysis stays untracked.

## Deliverables

- `tribe-codebook.md` 1.1.0 with the category-relevance rule and `classification_basis: excluded-category-ambiguous-brand`.
- `reference-set.md` v2.0.0 with the revalidated roster, written selection criteria, candidate record, and the versioned revision procedure (three-tier evidence taxonomy, version semantics, per-market slice obligations, ledger grain, seed de-promotion rule).
- `calibration-snapshot.json` 2.0.0 authored seed with complete us and hr slices, `snapshot_status: "seed"`, `codebook_version: "1.1.0"`.
- `ledger.md` rows for the v2 revision (one per changed market slice) with honest source/cost, plus aligned grain wording.
- Minimal `INDEX.md` summary update.
- Updated `diffusion-scorer.test.ts` modeling the v2 pass/fail cases in both markets plus the codebook-version equality assertion.
- Documented consumer-side re-run/promotion follow-up path (in the revision procedure text).

- Correct shared Ahrefs matching-terms extraction and quota projection so the bounded selection screen can run through the supported pull seam.

## Risks

1. **Resolved — selection evidence recovery and roster choice.** Consumer measurements were recovered, the live Ahrefs seam was repaired, and the operator-authorized full-roster screen selected cold-plunge tubs, robot vacuums, and game consoles. The snapshot remains explicitly authored seed data; absence of promotion-grade corpora is expected and is not a blocker.
2. **High — circular candidate validation.** Candidates must be gated against anchors re-derived under codebook 1.1.0, never against the indicted v1 doorbells dot (step 3 ordering enforces this).
3. **High — authored data mislabeled as measured.** Measured values may be copied into the seed only when the selection record actually supports them; every snapshot row, source, cost, and ledger entry must distinguish authored exemplar data from selection-informed values. `snapshot_status` remains `seed`.
4. **Medium — language mismatch.** `market: hr` does not establish corpus language; the evidence's recorded language decides whether a Croatian codebook adaptation ships in the same 1.1.0 bump. Never author hr rows in a language the codebook cannot classify.
5. **Medium — silent fixture drift.** `promotedSnapshot()` mirrors the tracked snapshot, so the roster swap rewrites test expectations wholesale; each preserved fail/demote case must be re-verified as still exercising its original branch — especially the missing-market case, which changes meaning once hr slices exist.
6. **Low — hash-identity discipline.** `reproducibilityHash` hashes `snapshot_version`, not bytes; any post-review snapshot touch-up without another version bump silently violates the contract this change documents. Final audit includes a content-vs-version check.
7. **Low — version drift across files.** Reference-set 2.0.0, snapshot 2.0.0, codebook 1.1.0, ledger rows, and fixture constants must state one coherent version story; the new equality fixture pins the codebook leg.

## Ordered Execution Structure

0. **Repair the blocked evidence seam.** Extract Keywords Explorer results from the documented `keywords` array, compute effective remaining quota from the live workspace/API-key limit and usage fields, and project the selected matching-term fields at 32 units per row (3,200 for the 100-row runner limit). Update the existing client and runner fixtures, run their focused tests, then rerun the bounded shortlist screen through `run-ahrefs-pull.ts`.
1. **Evidence intake and language read.** Recover the consumer run's US/HR measurements and run the bounded replacement screen. Record observed language, source, date, actual cost, category relevance, and current adoption research. The completed screen used Croatian for the HR slice and selected cold-plunge tubs, robot vacuums, and game consoles as one shared ladder.
2. **Freeze codebook 1.1.0.** Add the category-relevance rule under `## Classification procedure`: brand queries count as late-majority evidence only when the market's SERP is category-dominant; mixed umbrella-brand SERPs are excluded with `classification_basis: excluded-category-ambiguous-brand` (no scorer change needed — weighting drops any `tribe: "excluded"` row regardless of basis string). Add paired examples (mixed `samsung` vs a category-specific Samsung query). Add the Croatian adaptation only if the recorded HR evidence language is Croatian; otherwise document the evidence-backed language choice. Bump frontmatter to 1.1.0 and the fingerprint heading (`## Fingerprints (en, v1.1.0)`, plus the Croatian heading if added) coherently.
3. **Revalidate the full roster, then lock or block it.** The retained v1 anchors inverted across markets, so the operator authorized a full-roster replacement screen. Current research and bounded US/HR query evidence selected `cold-plunge-tubs < robot-vacuums < game-consoles`; final authored dots are 0.2675, 0.575, and 0.775 in each market, with adjacent margins 0.3075 and 0.20. If a future revision cannot produce one shared ladder with both margins at least 0.10, stop and escalate per-market rosters as a schema-change decision.
4. **Atomic method/data revision.** In one coherent change: rewrite `reference-set.md` to v2.0.0 (roster table with evidence-backed ranks/positions/rationales, selection criteria, compact accepted/rejected candidate record, and the failure-triggered revision procedure as a sibling of `## Refresh rule` — diagnosis sequence, operator authorization, selection-evidence gate, full-roster revalidation, both-market order + margin checks, three-tier evidence taxonomy, version semantics, per-market slice obligations, seed de-promotion by definition, atomic snapshot+ledger rule, ledger grain, consumer follow-up path). Author `calibration-snapshot.json` 2.0.0: all three categories with complete us and hr slices, explicit per-slice `language`/`recorded_at`, `snapshot_status: "seed"`, `codebook_version: "1.1.0"`; no v1 residue. Append `ledger.md` rows — one per changed market slice under snapshot version 2.0.0, honest per-slice source and cost (0 only for purely authored data) — and align the two "one row per snapshot content change" sentences (`ledger.md` description; `reference-set.md` `## Tracked snapshot and ledger`) to the slice-grain wording defined by the revision procedure. Update the minimal `INDEX.md` calibration-reference summary wording only.
5. **Fixture adaptation and verification.** Update `diffusion-scorer.test.ts`: fixture codebook version and expected v2 category order; promoted-copy rank-pass cases for both `us` and `hr`; preserve the tracked-seed demotion, mis-order `calibrated-fail` (swap v2 early/late corpora in one market), and staleness cases; retarget the missing-market demotion case from `hr` to a market absent from v2 (e.g. `de`); change the exclusion fixture to `excluded-category-ambiguous-brand` while keeping a category-specific brand-navigation row as late-majority; add the assertion that the codebook frontmatter version equals the tracked snapshot's and the default fixture artifacts' `codebook_version` (no runtime enforcement). Then run the verification block below.

### Quality Self-Check

Changed-file inventory: ten product files plus this lifecycle plan. TypeScript uses Tier 1; the method Markdown uses Tier 1 plus Agent Markdown; JSON uses the applicable cross-file contract checks. Evidence came from `git diff --numstat`, manual decision/line/parameter counts, `rg`, JSON parsing and dot recomputation, focused Bun suites, hook checks, and the repository-wide hook command.

- AQ-FUNCTION-01 — medium — Function size — `createAhrefsClient` is 116 physical lines versus the 50-line advisory threshold and grew by one ordering line from a pre-existing 115-line factory; extracting endpoint builders is the smallest remedy but would broaden this bug fix.
- AQ-VERIFY-01 — medium — Verification — focused tests, hook typecheck, parity, library scan, mojibake scan, image wiring, and `git diff --check` pass. `bun run hooks:verify` is blocked by five reproducible pre-existing `test-merge-docs-scripts.ts` fixture failures where unchanged tests omit the unchanged classifier's required `deliverableProof`; no in-scope file references that contract.
- AQ-COMPLEXITY-01 — low — Complexity — manual McCabe count for `remainingUnits` is 4 (base 1 plus three `if` branches), and every other changed production function is at most 2, below the 10 advisory threshold (McCabe/NIST).
- AQ-COGNITIVE-01 — low — Readability — cognitive complexity was not measured because no compatible analyzer is installed; `eslint-plugin-sonarjs` is the smallest optional analyzer.
- AQ-NESTING-01 — low — Nesting — manual lexical-block inspection measured maximum control-flow depth 1 in changed production functions versus the threshold 4.
- AQ-SIGNATURE-01 — low — Signature width — `extractNamedRows` has four declared parameters versus the threshold 3 because it implements the existing `RowExtractor` contract; changing that shared interface is the smallest remedy but would broaden scope.
- AQ-DRY-01 — low — Duplication — changed-line duplicate density was not measured because no clone analyzer is installed; manual diff inspection found no clone family of at least 100 tokens and 10 lines, and `jscpd` is the smallest optional analyzer.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume was not computed; an MI-capable TypeScript metrics analyzer is the smallest optional tool.
- AQ-DEAD-01 — low — Dead code — `rg` confirms two production consumers of `extractNamedRows` and three of `numericLimitField`; there is no new export, file, dependency, schema value, or union member to retain or drop.
- AQ-CHURN-01 — low — Churn and clones — the method change replaces the v1 roster atomically instead of retaining parallel v1/v2 paths; both helpers have multiple consumers, the cost comment carries non-obvious field arithmetic, and no temporary evidence file remains.
- AQ-ELEGANCE-01 — low — Elegance — focused tests pass, the scorer remains byte-unchanged, snapshot status remains `seed`, the v2 order/margin invariant is pinned in the existing fixture, and no parallel transport or fallback path was added.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; one live 100-row pull took 7.6 seconds, and qualitative hot-loop inspection found no new repeated I/O, nested loop, or loop-invariant computation.
- AQ-MARKDOWN-01 — low — Agent Markdown — `reference-set.md` is 66 lines, all changed method documents have one H1 with no skipped heading level, and no changed always-loaded context file exceeds 200 lines; this longer lifecycle plan is issue work product.

## Review Addendum

### QA Review - Codex

- Review date: 2026-07-16
- Outcome: the fixture-contract gap is resolved; all in-scope QA checks pass, with only the unrelated repository-wide hook failure still open.

#### Fix Checklist

- [x] In `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts`, assert the recomputed `us` and `hr` dots equal `[0.2675, 0.575, 0.775]` in addition to the existing order and minimum-margin checks, then rerun the focused scorer suite — verified by 39 passing focused tests with 103 assertions.
- [ ] `bun run hooks:verify` remains red only on the five unchanged `test-merge-docs-scripts.ts` fixtures that omit the unchanged classifier's required `deliverableProof`; keep this open as a repository-wide verification gap.

## Regression Checklist

- [x] Shared Ahrefs client extracts the documented top-level `keywords` array; runner computes remaining quota from live limit/usage fields and projects 3,200 units for 100 matching-term rows.
- [x] `bun test ./.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts ./.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts` passes.
- [x] `score-diffusion-curve.ts` byte-identical: no scorer outcome, verdict semantics, demote rule, or schema change.
- [x] Production `calibration-snapshot.json` keeps `snapshot_status: "seed"`; the status flip to `promoted` exists only inside the test helper.
- [x] Every v2 category carries exactly the intended `us` and `hr` slices.
- [x] Both-market rank order and ≥0.10 adjacent margins recomputed from the final rows and pinned by a fixture: 0.2675, 0.575, 0.775; margins 0.3075 and 0.20.
- [x] Preserved fixture cases exercise their original branches: tracked-seed demotion, mis-order fail, staleness warning, budget ceiling, and missing-market demotion on `de`.
- [x] Codebook-version equality assertion passes: codebook frontmatter == snapshot `codebook_version` == fixture artifacts.
- [x] Snapshot content and `snapshot_version` are consistent after the final authored-row edit.
- [x] `bun test ./.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` passes.
- [ ] `bun run hooks:verify` passes — five unchanged merge-docs fixture failures reproduce independently; all reachable in-scope and remaining hook checks pass.
- [x] `git diff --check` clean; product diff confined to the ten intended files plus this lifecycle plan; no consumer refresh or promotion artifact in the patch.

## Rollout Notes

- The change is docs + tracked data + tests; no runtime deploy surface. The consumer follow-up (live refresh, promotion evidence, `seed` → `promoted`) is documented in the revision procedure and explicitly out of this issue.
- If step 1 or step 3 blocks, record `Status: Blocked` / `Blocked by:` / `Unblocks when:` at the top of this file and ask the operator to surface the consumer-run selection data; do not proceed with invented measurements.

## Done Means

The ten-file diff repairs the shared evidence seam and ships codebook 1.1.0, reference-set v2.0.0 with the revision procedure, snapshot 2.0.0 seed with complete us/hr slices, slice-grain ledger rows, minimal INDEX wording, and green fixtures — with the scorer untouched and promotion left to the consumer follow-up.

## Grounding Anchors

- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` - contract under revision; `## Tracked snapshot and ledger` carries the ledger-grain sentence aligned in step 4.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json` - live v1 seed state (us-only slices) replaced by step 4.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md` - row schema (singular `market`/`language` columns) and per-slice refresh sentence that decide the ledger-grain fork.
- `.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` - classification procedure, per-language adaptation minor-bump precedent, versioning-and-refresh mandate, fingerprint heading surface.
- `.claude/skills/_shared/libraries/diffusion-curve-method/INDEX.md` - demote rule, provenance ownership, deterministic boundary preserved by the minimal summary edit.
- `.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` - behavior truth: `marketReferences`, `calibrationCheck`, `saturationPlacement`, `includedRows`, `reproducibilityHash`, seed-status demotion.
- `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` - fixture coupling (`trackedSnapshot`/`promotedSnapshot`) and the preserved case inventory.
- `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md` - producer language gate (`## Procedure` step 2) driving the step-1/step-2 ordering.
- `.claude/skills/_shared/libraries/ahrefs-client/index.ts` - shared API extraction and cost-header boundary used by the selection pull.
- `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` - source gate, quota preflight, matching-terms projection, provenance, and pull ledger.
- `issues/.scripts/lifecycle.ts` - lifecycle phase and transition CLI.

## Doc/Code Tensions

- Ledger cardinality: `ledger.md`'s description and `reference-set.md` line "one row per snapshot content change" state change-grain rows, but the table schema carries singular `market`/`language`/`cost` columns and the refresh sentence records per-slice replacements "here" — the two-market v2 revision cannot honestly fit one row. Resolved in synthesis: rows are slice-grain (one per changed market slice under the bumped `snapshot_version`), and step 4 aligns both sentences to that grain as part of the in-scope rewrite. (diverged, resolved)
- Inherited from planning: the seed's staged refresh evidence path (`.spec/workspaces/strategy/deliverables/.../calibration-refresh/`) does not exist in this checkout; selection evidence must be recovered from the consumer repo. (diverged)
- Inherited from planning: the scorer performs no runtime snapshot/codebook version-equality check; equality is contract-and-tests only, and this plan adds the test leg without runtime enforcement. (confirmed)
- Implementation evidence intake: the live Ahrefs limits response exposes workspace/API-key limit and usage fields but no `remaining` field, and Keywords Explorer returns its rows under `keywords`; field-based cost is 32 units per matching-term row rather than one unit. Operator-authorized prerequisite resolved in this pass: the client now extracts the documented named array and orders by volume, while the runner computes effective remaining quota from live limit/usage fields and projects 3,200 units for 100 rows. (diverged, resolved)
- Shared-roster gate: direct recomputation confirmed opposite retained-anchor order across US and HR and a 0.0045 Croatian gap. Operator-authorized current research therefore replaced the full roster with `cold-plunge-tubs < robot-vacuums < game-consoles`; the authored seed passes the shared-order and 0.10-margin gate in both markets without changing the schema. (diverged, resolved)

## Addendum Log

- 2026-07-16: Current research and the bounded US/HR screen selected the full replacement roster; authored seed dots recompute to 0.2675, 0.575, and 0.775 in each market, so implementation resumed with 0.3075 and 0.20 adjacent margins.
- 2026-07-16: Operator delegated the roster decision to current research; implementation resumed with one shared schema and a full-roster replacement screen rather than per-market roster semantics.
- 2026-07-16: Quality self-check recorded for the partial Ahrefs prerequisite diff; advisory findings remain unpromoted.
- 2026-07-16: Evidence seam repaired and focused tests passed; the 10,720-unit volume-ranked screen then proved the retained anchors invert across markets, so implementation is blocked at the shared-roster gate pending an anchor-replacement or per-market-schema decision. Matching-terms diagnostics and validation consumed 32,160 units total, including the unusable and unordered attempts.
- 2026-07-16: Operator authorized repairing the shared Ahrefs extraction and cost-model seam inside this implementation so the required selection screen can resume.
- 2026-07-16: Scaffold created at issue import.
- 2026-07-16: Implementation synthesis — merged both consultant positions and rebuttal round 1 into this execution brief; adopted Codex's evidence-first execution order and version-equality fixture, Claude's 1.1.0 codebook bump and hr-slices-in-seed dependency, and resolved the crossed ledger-cardinality concessions to slice-grain rows with explicit wording alignment. Awaiting operator approval.
- 2026-07-16: Implementation attempt blocked at the selection-evidence gate — the old-roster consumer run was recovered, but the six bounded shortlist pulls returned no usable rows and consumed 10,720 Ahrefs units because the live response shape and cost no longer match the shared client's parser/projection.
