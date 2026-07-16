# Position

The implementation should be an evidence-gated, atomic revision of the existing method-pack artifacts, followed by fixture-only regression work. It should not begin by choosing a replacement category or authoring v2 snapshot rows from judgment alone. The tracked framework data is still a US-only v1 authored seed, and the ledger records no live refresh; therefore the consumer evidence or an equivalent bounded US/HR selection export must be available before the patch can lock the roster, positions, corpus rows, languages, anchors, sources, dates, or costs. (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json`; `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md`)

No scorer implementation change is justified. The live scorer already requires every reference to carry the requested market, orders calibration by `known_rank`, uses `known_position` only for supply interpolation, drops `tribe: "excluded"` rows from weighting, and hashes the snapshot version into reproducibility. The v2 work can satisfy the approved decision by changing the tracked data, method contracts, and fixtures around those existing primitives. (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts`, `marketReferences`, `calibrationCheck`, `saturationPlacement`, `includedRows`, `reproducibilityHash`)

# Recommended Direction

Implement in four ordered workstreams.

1. **Resolve the selection evidence before editing canonical values.** Recover the consumer run's US/HR measurements or receive an equivalent bounded export. Record the observed query language, source/date/cost, category-relevance SERP decision, classified rows or sufficient dot inputs, supply anchors, computed dots, and adjacent margins for the retained anchors and each candidate. Apply the revised category-relevance rule first to video doorbells and cloud accounting, then gate the replacement candidate against those re-derived anchors. If no shared roster preserves the same order with at least `0.10` adjacent separation in both markets, stop rather than authoring a plausible-looking seed.

2. **Land one coherent method/data revision.** Rewrite `reference-set.md` as v2.0.0 with the selected shared roster, evidence-backed ranks/positions/rationales, a compact accepted/rejected candidate record, the selection criteria, and the failure-triggered revision procedure. Rewrite the codebook classification rule so a brand query is late-majority evidence only when its market SERP is category-dominant; mixed umbrella-brand SERPs become `excluded-category-ambiguous-brand`. Because this changes classification semantics, use a new codebook version and apply that one version to every v2 slice; add a Croatian adaptation only if the recorded HR queries are Croatian. (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md`, `## Reference categories (v1.0.0)`, `## Refresh rule`; `.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md`, `## Classification procedure`, `## Per-language adaptation`, `## Versioning and refresh`; `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md`, `## Procedure` step 2)

3. **Replace the tracked snapshot and provenance together.** Write `calibration-snapshot.json` as a v2 `seed` with all three selected categories and complete `us` and `hr` slices. Each slice must use the recorded language and the new codebook version. Copy measured values only when the selection record actually supports them; otherwise use explicitly method-authored exemplar rows and anchors, never values presented as live pulls. Update `ledger.md` in the same change with one traceable entry per changed market slice under the v2 snapshot version, recording zero cost only for purely authored data and actual cost where live pulls supplied rows. Update only the calibration-reference summary in `INDEX.md` needed to describe the new revision path; preserve the demote rule and deterministic boundary. A `seed` snapshot remains ineligible for modeled provenance, so shipping complete US/HR seed slices cannot accidentally promote client output. (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json`; `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md`; `.claude/skills/_shared/libraries/diffusion-curve-method/INDEX.md`, `## Provenance label — modeled (semantic-mix) (owning definition)`; `.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts`, `scoreDiffusionCurve`)

4. **Adapt the existing scorer fixtures without changing scorer behavior.** Update the fixture codebook version and expected v2 order; exercise the promoted-copy rank pass for both `us` and `hr`; keep seed demotion, mis-order failure, staleness, and missing-market coverage (move the missing-market case to a market absent from v2). Change the exclusion fixture to `excluded-category-ambiguous-brand` and keep a category-specific brand row included as late-majority evidence. Add a fixture assertion that the tracked snapshot's `codebook_version` matches the codebook version used by the test artifacts. The test helper may continue flipping a freshly parsed tracked snapshot to `promoted` solely to exercise the promoted branch; production data remains `seed`. (`.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts`, `trackedSnapshot`, `promotedSnapshot`, promoted-pass, seed-demotion, mis-order, missing-market, and excluded-row tests)

# Risks

1. **Blocking — unavailable selection evidence.** The consumer refresh path cited by the issue is not present in this checkout, while the only tracked data is the old authored seed. Implementation cannot honestly select the replacement or populate both markets until that evidence is supplied or recollected.
2. **High — circular candidate validation.** Gating a candidate against the old v1 doorbell dot would preserve the defect. Reclassification and re-derivation of the retained anchors must precede candidate acceptance.
3. **High — authored data mislabeled as measured.** A complete-looking two-market snapshot can obscure provenance. Every row, source, cost, and ledger entry must distinguish authored exemplar data from live selection pulls; `snapshot_status` remains `seed`.
4. **Medium — language mismatch.** `market: hr` does not establish corpus language. Using English fingerprints on Croatian queries would invalidate the dots; the evidence decides whether the existing English adaptation is sufficient or a Croatian adaptation is required. (`.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md`, `## Per-language adaptation`; `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md`, `## Procedure` step 2)
5. **Medium — fixture false confidence.** Flipping the tracked seed to `promoted` is valid only as a deterministic test construction. The final diff must not change production `snapshot_status` or imply that fixture success is promotion evidence. (`.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts`, `promotedSnapshot`; `.claude/skills/_shared/libraries/diffusion-curve-method/INDEX.md`, `## Provenance label — modeled (semantic-mix) (owning definition)`)
6. **Low — version drift across files.** Snapshot content affects the reproducibility hash through `snapshot_version`, while codebook-version equality is not runtime-enforced. The patch and tests must keep reference-set, snapshot, codebook, and ledger version statements coherent. (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts`, `reproducibilityHash`; `.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md`, `## Versioning and refresh`)

# Simpler Alternative

The smallest safe implementation is still the five existing artifact edits (`reference-set.md`, `tribe-codebook.md`, `calibration-snapshot.json`, `ledger.md`, `INDEX.md`) plus the existing scorer fixture. Do not add a generator, schema field, runtime validator, per-market roster, or scorer branch. A docs-only revision or a one-row smart-rings swap is not sufficient: the runtime calibrates the full ordered roster and requires every category to have the target market slice. (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts`, `marketReferences`, `calibrationCheck`)

# Checklist

## Evidence gate

- [ ] Obtain the consumer US/HR refresh export or an equivalent bounded selection dataset before choosing canonical values.
- [ ] Record source, observation date, language, and actual pull cost separately for US and HR.
- [ ] Apply the proposed category-relevance rule to the retained doorbell/accounting evidence before recomputing their dots.
- [ ] Record accepted and rejected candidates with per-market dots, adjacent margins, SERP relevance, and rejection rationale.
- [ ] Confirm one shared three-category order with both adjacent margins `>= 0.10` in both markets; halt if none qualifies.

## Method contracts

- [ ] Update `reference-set.md` to v2.0.0 with the evidence-backed roster, ranks, positions, rationales, selection criteria, and concise selection record.
- [ ] Add the failure-triggered diagnosis/authorization/revalidation/revision procedure and the selection/seed/promotion evidence taxonomy.
- [ ] State the complete-market-slice obligation, major reference-set bump rule, seed reset, atomic snapshot/ledger rule, and per-content snapshot-version bump rule.
- [ ] Update `tribe-codebook.md` with the category-relevance rule and paired ambiguous-brand/category-specific examples.
- [ ] Choose the codebook version once, update frontmatter and fingerprint headings coherently, and apply it to every v2 snapshot slice.
- [ ] Add a Croatian adaptation only if the HR evidence language requires it; otherwise record the evidence-backed language choice.
- [ ] Update the minimal `INDEX.md` calibration-reference summary without altering provenance, demotion, or deterministic-boundary contracts.

## Snapshot and ledger

- [ ] Replace all v1 categories and rows in `calibration-snapshot.json`; do not leave mixed-roster residue.
- [ ] Set a new 2.x `snapshot_version`, retain `snapshot_status: "seed"`, and set the new `codebook_version`.
- [ ] Populate complete `us` and `hr` slices for all three categories with explicit language, date, corpus rows, and supply anchors.
- [ ] Check each snapshot row and anchor against the recorded selection or authored-exemplar provenance; do not invent live measurements.
- [ ] Add ledger entries for each changed market slice under the v2 snapshot version with honest source and cost.
- [ ] Recompute and record the two-market order and adjacent margins from the final committed rows.

## Fixture adaptation

- [ ] Update fixture artifact/codebook versions and the expected v2 category order.
- [ ] Add promoted-copy rank-pass assertions for both `us` and `hr`.
- [ ] Preserve the seed-demotion test against the tracked production snapshot.
- [ ] Preserve the mis-order failure test by swapping v2 early/late corpora in one market.
- [ ] Move the missing-market test from `hr` to an absent market.
- [ ] Exercise `excluded-category-ambiguous-brand` as an excluded row and retain a category-specific brand-navigation row as late-majority.
- [ ] Assert snapshot/test-artifact codebook-version equality without adding runtime enforcement.

## Verification and diff review

- [ ] Parse `calibration-snapshot.json` and inspect that every category carries exactly the intended `us` and `hr` slices.
- [ ] Run `bun test ./.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `git diff --check` and `git --no-pager diff --` over the six intended files.
- [ ] Confirm `score-diffusion-curve.ts` is unchanged.
- [ ] Confirm production `snapshot_status` is still `seed`, no scorer/schema/verdict semantics changed, and no consumer refresh or promotion artifact entered the patch.

## Rebuttal Addendum

**Round 1 — response to Claude's independent implementation position.**

Claude's execution shape is substantially correct: one atomic framework change, complete authored `us` and `hr` seed slices, no scorer changes, retained fail/demote coverage, and an immediate block if no shared roster passes the two-market selection gate. The HR fixture dependency is especially important: because the existing promoted fixture is a status-flipped copy of the tracked snapshot and `marketReferences` requires every category to carry the requested market, an HR promoted-pass fixture requires complete HR slices in the tracked v2 seed. (`.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts`, `trackedSnapshot`, `promotedSnapshot`; `.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts`, `marketReferences`)

I accept Claude's **1.1.0 codebook bump**. My independent position intentionally required a new version without fixing the increment. The live codebook mandates a bump for every edit and names a minor bump as its only explicit precedent for extending classification coverage; it defines no major-bump rule. Treating the category-relevance refinement and any evidence-required Croatian adaptation as one 1.1.0 change is the lowest-complexity version choice, while the reference-set identity change independently takes the planning-locked major bump to 2.0.0. (`.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md`, `## Per-language adaptation`, `## Versioning and refresh`)

I also accept Claude's **single ledger row** and withdraw my earlier per-slice-row wording. The live ledger contract is one row per calibration-snapshot content change, so the atomic v2 seed rewrite should produce one v2 ledger row whose market, language, source, date, and cost cells honestly cover the US/HR change; the snapshot remains the per-slice source of truth. Changing the ledger cardinality to one row per market slice would be an unapproved contract change. (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md`, frontmatter description and table; `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md`, `## Tracked snapshot and ledger`)

Two corrections should survive synthesis:

1. **Evidence intake precedes the final codebook file edit, even though the revised rule precedes classification.** Claude's step 1 says to record the language read from recovered evidence, but its step 2 performs the recovery. The executable order is: obtain enough consumer evidence to identify each slice language; finalize the 1.1.0 rule and add Croatian only if required; then reclassify retained anchors and screen candidates under that frozen codebook. This preserves Claude's dependency insight without asking the implementation to decide the HR adaptation before seeing the HR corpus. The producer forbids classification with a foreign-language fingerprint, and the codebook itself makes adaptation conditional on the market corpus language. (`.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md`, `## Procedure` step 2; `.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md`, `## Per-language adaptation`)
2. **Add the explicit version-equality regression.** Claude hardcodes `codebook_version: "1.1.0"` in the proposed snapshot and fixture but does not include the planning-required test that keeps snapshot `codebook_version` equal to the classifying codebook. The current fixture hardcodes `1.0.0` and never compares it with either the snapshot or codebook frontmatter, while the scorer deliberately performs no runtime equality check. Add a fixture assertion that reads the codebook frontmatter version and compares it with the tracked snapshot and the default recorded-artifact fixture; keep runtime enforcement out of scope. (`.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts`, `trackedSnapshot`, `artifacts`; `.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts`, `scoreDiffusionCurve`)

Claude's suggestion to stage working notes "in the issue" should not become a new tracked artifact. The accepted/rejected candidate record belongs in `reference-set.md`, as already required by the planning decision; temporary analysis can remain untracked input. This keeps the implementation diff to the five existing method-pack artifacts plus the existing scorer fixture.

The resolved execution order is therefore: **(1) evidence intake and language read, (2) freeze codebook 1.1.0, (3) reclassify anchors and lock or block the roster, (4) atomically write reference-set 2.0.0 + snapshot 2.0.0 seed + one ledger row + minimal INDEX wording, (5) adapt fixtures including direct version equality and run verification.** No user decision remains between the two independent implementation positions.

## Addendum Log

- 2026-07-16: Scaffold created at issue import.
- 2026-07-16: Initial independent Codex implementation position written from the approved planning synthesis and live method-pack/scorer surfaces; Claude's implementation position was not consulted.
- 2026-07-16: Implementation rebuttal round 1 — accepted Claude's 1.1.0 codebook bump and single-ledger-row contract; corrected evidence/language ordering and retained direct codebook/snapshot/test-fixture version equality.
