# Implementation Plan

## Inherited Intent Snapshot

- **Requested change**: Execute the approved planning decision — a framework-side v2 revision of the diffusion-curve calibration reference set: evidence-gated full-roster revalidation, the category-relevance codebook rule with explicit per-slice language handling, a failure-triggered versioned revision procedure, and a coherent authored v2 seed snapshot with ledger, INDEX, and fixture updates.
- **Execution outcome sought**: The framework ships reference-set v2.0.0, tribe-codebook 1.1.0, calibration-snapshot 2.0.0 (`seed`, us + hr slices), honest ledger rows, and passing fixtures — so the consumer run can collect promotion evidence and re-attempt promotion as its own follow-up.
- **Why this implementation matters now**: Promotion is unreachable for every consumer until the stale reference set is revised; the first live refresh failed rank-order verification in both markets as a true positive about the reference set.
- **Constraints and exclusions**: No scorer code changes, no new snapshot schema fields, no per-market rosters, no cadence, no runtime version-equality enforcement, no consumer-side re-run or promotion. Done-line is framework-side only (operator-locked).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The diff is bounded to five existing method-pack artifacts plus the existing scorer fixture file; no new tracked artifacts.
- **Execution trigger**: Planning synthesis approved 2026-07-16; implementation synthesis awaiting operator approval to make the issue execution-ready.

## Implementation Scope

- `.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` — category-relevance rule, paired examples, language decision, version 1.0.0 → 1.1.0 (frontmatter and fingerprint heading).
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` — v2.0.0 roster, selection criteria, accepted/rejected candidate record, failure-triggered revision procedure.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json` — authored v2 seed, us + hr slices for all three categories.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md` — v2 revision rows at market-slice grain plus the one-line grain wording alignment.
- `.claude/skills/_shared/libraries/diffusion-curve-method/INDEX.md` — minimal calibration-reference summary wording for the revision-procedure vocabulary.
- `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` — fixture adaptation and new assertions; no scorer behavior change.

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

## Risks

1. **Blocking — selection evidence recovery is the long pole.** The seed's staged evidence path does not exist in this checkout; measurements live in the consumer repo. If recovery stalls or no shared US/HR roster survives the gate, mark this plan `Status: Blocked` with `Blocked by:` and `Unblocks when:` — never author guessed measurements. Absence of promotion-grade corpora is expected and is NOT a blocker.
2. **High — circular candidate validation.** Candidates must be gated against anchors re-derived under codebook 1.1.0, never against the indicted v1 doorbells dot (step 3 ordering enforces this).
3. **High — authored data mislabeled as measured.** Measured values may be copied into the seed only when the selection record actually supports them; every snapshot row, source, cost, and ledger entry must distinguish authored exemplar data from selection-informed values. `snapshot_status` remains `seed`.
4. **Medium — language mismatch.** `market: hr` does not establish corpus language; the evidence's recorded language decides whether a Croatian codebook adaptation ships in the same 1.1.0 bump. Never author hr rows in a language the codebook cannot classify.
5. **Medium — silent fixture drift.** `promotedSnapshot()` mirrors the tracked snapshot, so the roster swap rewrites test expectations wholesale; each preserved fail/demote case must be re-verified as still exercising its original branch — especially the missing-market case, which changes meaning once hr slices exist.
6. **Low — hash-identity discipline.** `reproducibilityHash` hashes `snapshot_version`, not bytes; any post-review snapshot touch-up without another version bump silently violates the contract this change documents. Final audit includes a content-vs-version check.
7. **Low — version drift across files.** Reference-set 2.0.0, snapshot 2.0.0, codebook 1.1.0, ledger rows, and fixture constants must state one coherent version story; the new equality fixture pins the codebook leg.

## Ordered Execution Structure

1. **Evidence intake and language read.** Recover the consumer run's US/HR selection measurements (or an equivalent bounded export). Record per market: observed query language, source, observation date, actual cost, category-relevance SERP observations, recoverable dots/margins for the retained anchors and each shortlist candidate (smart glasses, wellness CGMs, cold-plunge tubs remain hypotheses). If even selection evidence is unobtainable, stop and mark this plan Blocked.
2. **Freeze codebook 1.1.0.** Add the category-relevance rule under `## Classification procedure`: brand queries count as late-majority evidence only when the market's SERP is category-dominant; mixed umbrella-brand SERPs are excluded with `classification_basis: excluded-category-ambiguous-brand` (no scorer change needed — weighting drops any `tribe: "excluded"` row regardless of basis string). Add paired examples (mixed `samsung` vs a category-specific Samsung query). Add the Croatian adaptation only if the recorded HR evidence language is Croatian; otherwise document the evidence-backed language choice. Bump frontmatter to 1.1.0 and the fingerprint heading (`## Fingerprints (en, v1.1.0)`, plus the Croatian heading if added) coherently.
3. **Reclassify anchors, then lock or block the roster.** Re-derive the `video-doorbells` and `cloud-accounting-software` anchors from the selection evidence under frozen 1.1.0; run the candidate screen against the re-derived anchors; enforce the ≥0.10 adjacent-dot authoring margin in both markets (authoring threshold, no scorer branch); lock the replacement pre-chasm category from the gate outcome. If no shared roster qualifies, mark Blocked and escalate per-market rosters to the operator as a schema-change decision.
4. **Atomic method/data revision.** In one coherent change: rewrite `reference-set.md` to v2.0.0 (roster table with evidence-backed ranks/positions/rationales, selection criteria, compact accepted/rejected candidate record, and the failure-triggered revision procedure as a sibling of `## Refresh rule` — diagnosis sequence, operator authorization, selection-evidence gate, full-roster revalidation, both-market order + margin checks, three-tier evidence taxonomy, version semantics, per-market slice obligations, seed de-promotion by definition, atomic snapshot+ledger rule, ledger grain, consumer follow-up path). Author `calibration-snapshot.json` 2.0.0: all three categories with complete us and hr slices, explicit per-slice `language`/`recorded_at`, `snapshot_status: "seed"`, `codebook_version: "1.1.0"`; no v1 residue. Append `ledger.md` rows — one per changed market slice under snapshot version 2.0.0, honest per-slice source and cost (0 only for purely authored data) — and align the two "one row per snapshot content change" sentences (`ledger.md` description; `reference-set.md` `## Tracked snapshot and ledger`) to the slice-grain wording defined by the revision procedure. Update the minimal `INDEX.md` calibration-reference summary wording only.
5. **Fixture adaptation and verification.** Update `diffusion-scorer.test.ts`: fixture codebook version and expected v2 category order; promoted-copy rank-pass cases for both `us` and `hr`; preserve the tracked-seed demotion, mis-order `calibrated-fail` (swap v2 early/late corpora in one market), and staleness cases; retarget the missing-market demotion case from `hr` to a market absent from v2 (e.g. `de`); change the exclusion fixture to `excluded-category-ambiguous-brand` while keeping a category-specific brand-navigation row as late-majority; add the assertion that the codebook frontmatter version equals the tracked snapshot's and the default fixture artifacts' `codebook_version` (no runtime enforcement). Then run the verification block below.

## Review Addendum

Pending — populated by check-issue.

## Regression Checklist

- [ ] `score-diffusion-curve.ts` byte-identical: no scorer outcome, verdict semantics, demote rule, or schema change.
- [ ] Production `calibration-snapshot.json` keeps `snapshot_status: "seed"`; the status flip to `promoted` exists only inside the test helper.
- [ ] Every v2 category carries exactly the intended `us` and `hr` slices (parse the JSON and inspect).
- [ ] Both-market rank order and ≥0.10 adjacent margins recomputed from the final committed rows, not from drafts.
- [ ] Preserved fixture cases still exercise their original branch: tracked-seed demotion, mis-order fail, staleness warning, budget ceiling, missing-market demotion (now on a non-roster market).
- [ ] Codebook-version equality assertion passes: codebook frontmatter == snapshot `codebook_version` == fixture artifacts.
- [ ] Snapshot content and `snapshot_version` consistent after any review touch-up (hash-identity audit).
- [ ] `bun test ./.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` passes.
- [ ] `bun run hooks:verify` passes.
- [ ] `git diff --check` clean; `git --no-pager diff` confined to the six intended files; no consumer refresh or promotion artifact in the patch.

## Rollout Notes

- The change is docs + tracked data + tests; no runtime deploy surface. The consumer follow-up (live refresh, promotion evidence, `seed` → `promoted`) is documented in the revision procedure and explicitly out of this issue.
- If step 1 or step 3 blocks, record `Status: Blocked` / `Blocked by:` / `Unblocks when:` at the top of this file and ask the operator to surface the consumer-run selection data; do not proceed with invented measurements.

## Done Means

The six-file diff ships codebook 1.1.0, reference-set v2.0.0 with the revision procedure, snapshot 2.0.0 seed with complete us/hr slices, slice-grain ledger rows, minimal INDEX wording, and green fixtures — with the scorer untouched and promotion left to the consumer follow-up.

## Grounding Anchors

- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` - contract under revision; `## Tracked snapshot and ledger` carries the ledger-grain sentence aligned in step 4.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json` - live v1 seed state (us-only slices) replaced by step 4.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md` - row schema (singular `market`/`language` columns) and per-slice refresh sentence that decide the ledger-grain fork.
- `.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` - classification procedure, per-language adaptation minor-bump precedent, versioning-and-refresh mandate, fingerprint heading surface.
- `.claude/skills/_shared/libraries/diffusion-curve-method/INDEX.md` - demote rule, provenance ownership, deterministic boundary preserved by the minimal summary edit.
- `.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` - behavior truth: `marketReferences`, `calibrationCheck`, `saturationPlacement`, `includedRows`, `reproducibilityHash`, seed-status demotion.
- `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` - fixture coupling (`trackedSnapshot`/`promotedSnapshot`) and the preserved case inventory.
- `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md` - producer language gate (`## Procedure` step 2) driving the step-1/step-2 ordering.
- `issues/.scripts/lifecycle.ts` - lifecycle phase and transition CLI.

## Doc/Code Tensions

- Ledger cardinality: `ledger.md`'s description and `reference-set.md` line "one row per snapshot content change" state change-grain rows, but the table schema carries singular `market`/`language`/`cost` columns and the refresh sentence records per-slice replacements "here" — the two-market v2 revision cannot honestly fit one row. Resolved in synthesis: rows are slice-grain (one per changed market slice under the bumped `snapshot_version`), and step 4 aligns both sentences to that grain as part of the in-scope rewrite. (diverged, resolved)
- Inherited from planning: the seed's staged refresh evidence path (`.spec/workspaces/strategy/deliverables/.../calibration-refresh/`) does not exist in this checkout; selection evidence must be recovered from the consumer repo. (diverged)
- Inherited from planning: the scorer performs no runtime snapshot/codebook version-equality check; equality is contract-and-tests only, and this plan adds the test leg without runtime enforcement. (confirmed)

## Addendum Log

- 2026-07-16: Scaffold created at issue import.
- 2026-07-16: Implementation synthesis — merged both consultant positions and rebuttal round 1 into this execution brief; adopted Codex's evidence-first execution order and version-equality fixture, Claude's 1.1.0 codebook bump and hr-slices-in-seed dependency, and resolved the crossed ledger-cardinality concessions to slice-grain rows with explicit wording alignment. Awaiting operator approval.
