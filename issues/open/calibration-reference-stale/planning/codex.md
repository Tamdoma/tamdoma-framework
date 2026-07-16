# Position

The issue is valid, but the current brief is not yet safe to implement as a direct category-name swap. The framework has enough evidence to retire `smart-rings`; it does not yet have evidence for a replacement. The staged consumer run measured only the old three-category roster, so those pulls can re-check `video-doorbells` and `cloud-accounting-software` but cannot establish the query mix, supply anchors, language handling, or rank separation of a new category (`issues/open/calibration-reference-stale.md` — `## Observed Symptom`; `issues/open/calibration-reference-stale/planning/plan.md` — `## Decision Framing`).

The replacement must therefore be selected by a bounded two-market evidence gate, not by intuition in `reference-set.md`. A candidate becomes eligible only after US and HR market slices have recorded corpora, explicit languages, supply anchors, deterministic dots, and a stable margin below the middle reference. The existing scorer already requires every reference category to have the requested market slice and refuses to invent a missing slice, so one shared category roster must work in both markets unless the scorer schema is deliberately redesigned; a per-market roster would be scope expansion and is not recommended (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `marketReferences`, `scoreDiffusionCurve`).

The HR failure should not be solved by a Samsung-specific exception. The general defect is that an umbrella-brand head query can be navigational while still being irrelevant to the target category. The existing codebook already supplies the right primitive — SERP-level resolution or `excluded-ambiguous-head` — but its bare-brand fingerprint does not state a category-relevance precondition (`.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` — `## Fingerprints`, `## Classification procedure`). Amend that general rule so a bare brand is `late-majority` only when the observed SERP is predominantly about the target category; a mixed-product umbrella-brand SERP is excluded as category-ambiguous. Category-specific Samsung queries remain valid late-majority evidence. This fixes the cause without biasing HR artificially early.

Market and language must also be kept separate. The codebook currently ships only the English adaptation, while the producer contract requires an adaptation for every market slice's actual language before classification (`.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` — frontmatter `languages`, `## Per-language adaptation`; `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md` — `## Procedure`, step 2). The evidence gate must record whether the HR corpus is `hr`, `en`, or another explicitly bounded language. If it is Croatian, this issue must add and calibrate the Croatian adaptation and bump the codebook version; `market: hr` alone is not evidence that every query is Croatian.

The reference roster change is a breaking method-contract revision and should become reference-set v2.0.0. Keep the existing scorer and snapshot shape. Treat versions as three distinct responsibilities:

- `reference-set.md` version: the yardstick definition. Changing category identity, known rank, or known-position rationale is a major bump.
- `calibration-snapshot.json` `snapshot_version`: the exact tracked dataset revision. Start a new 2.x line when the v2 roster is authored; bump it for every later corpus, anchor, market-slice, status, or codebook-classification content change, because the reproducibility hash identifies snapshot content only through `snapshot_version` rather than hashing the snapshot itself (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `reproducibilityHash`).
- `tribe-codebook.md` version and snapshot `codebook_version`: the classifier contract. The category-relevance clarification or a Croatian adaptation requires a codebook bump, reclassification of all reference slices, a snapshot content-version bump, and a rank re-check before client scoring (`.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` — `## Versioning and refresh`; `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` — `## Refresh rule`).

Do not add a scheduled cadence, per-market category rosters, a second snapshot format, or new scorer outcomes. The existing `seed`/`promoted` gate, exact rank-order check, missing-market demotion, and `calibrated-fail` behavior already enforce the operator's safety posture (`.claude/skills/_shared/libraries/diffusion-curve-method/INDEX.md` — `## Provenance label — modeled (semantic-mix)`; `.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `calibrationCheck`, `scoreDiffusionCurve`). The revision procedure should add an authoring-quality margin without changing the runtime verdict: require adjacent reference dots to be at least 0.10 apart in both target markets when selecting the v2 roster, then retain the runtime's directional exact-order check. The 0.10 authoring margin is a planning threshold, not a new scorer branch.

# Recommended Direction

Use a four-stage revision path.

1. **Prove the replacement before naming it canonically.** Pull a small, operator-approved candidate shortlist in US and HR under the existing calibration budget rails. Record the actual language, classified corpus, supply anchors, dates, source, and cost. Score each candidate with the same `centerOfMass` implementation used by calibration; reject candidates with sparse/unclassifiable corpora, dominant cross-category umbrella brands, different adoption order between markets, or less than 0.10 separation from `video-doorbells` in either market (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `centerOfMass`, `calibrationCheck`; `.claude/skills/_shared/libraries/diffusion-curve-method/supply-signal.md` — `## Calibrated normalization`). The chosen category is the candidate that passes this gate, not the first plausible early-adopter label.

2. **Fix corpus eligibility generally.** Update the tribe codebook's ambiguous-term procedure with the category-relevance rule for umbrella-brand queries. Add only the language adaptation actually required by the recorded HR slice. Bump the codebook version and reclassify all six reference market slices — three categories times two markets — under that one version (`.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` — `## Classification procedure`, `## Per-language adaptation`, `## Versioning and refresh`).

3. **Author the v2 reference contract without prematurely promoting it.** Replace smart rings in `reference-set.md`, explain the two-market evidence and separation, and add a failure-triggered revision procedure with these branches: first rule out bad inputs or a missing language adaptation; then distinguish category drift from a codebook defect; require operator authorization; collect candidate evidence; reclassify the whole roster under one codebook version; pass both-market order and authoring-margin checks; bump versions; update the snapshot and ledger atomically; leave promotion to the consumer follow-up. The tracked snapshot should remain `seed` in this framework issue but must contain a coherent v2 roster and the evidence-backed US/HR slices needed for the later status promotion (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` — `## Tracked snapshot and ledger`, `## Refresh rule`; `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json`; `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md`).

4. **Make the tracked data and tests agree.** Update the ledger for every v2 snapshot content revision, including source dates and actual cost. Update the method-pack index only where its summary needs the new revision-procedure vocabulary. Rewrite scorer fixture expectations for the new category, add a synthetic HR promoted-snapshot pass case, retain US and HR mis-order failures, and keep the tracked-seed demotion assertion. The current fixture derives its promoted case by flipping the tracked snapshot's status, so changing the roster without changing the expected order will fail immediately and correctly (`.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` — `trackedSnapshot`, `promotedSnapshot`, `promoted snapshot passes the rank-order calibration check`).

This direction deliberately makes the implementation depend on the missing candidate evidence. If the evidence cannot be produced, mark the implementation plan blocked rather than authoring an unsupported known position.

# Risks

1. **Unsupported replacement masquerades as calibration.** A prose-only category choice can recreate the exact stale-reference failure under a new name. Smallest safe fix: require recorded two-market candidate evidence and deterministic dots before changing the canonical roster. Verification: preserve the evidence summary and computed order for both markets in the planning/implementation artifacts.

2. **HR gets made to pass by deleting honest late-majority demand.** Excluding all Samsung queries would force the dot left and corrupt the method. Smallest safe fix: exclude only mixed-product umbrella-brand queries whose SERP is not category-specific; retain category-specific brand navigation as late-majority. Verification: add paired classification fixtures/examples for mixed `samsung` versus a category-specific Samsung query (`.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` — `## Classification procedure`).

3. **Market is mistaken for language.** Adding an `hr` market slice without a matching language adaptation can violate the producer contract even if the scorer accepts the JSON shape. Smallest safe fix: record `language` explicitly per slice and add only the adaptation the corpus uses. Verification: inspect every v2 slice against codebook frontmatter and the producer's language gate (`.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md` — `## Procedure`, step 2).

4. **Snapshot content changes without a version bump.** That can leave two different reference datasets with the same reproducibility hash input because the hash carries `snapshot_version`, not snapshot bytes. Smallest safe fix: make every snapshot content change a ledgered version bump. Verification: assert the new snapshot version and a changed reproducibility hash in the fixture lane (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `reproducibilityHash`; `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md`).

5. **Codebook and snapshot versions drift silently.** The snapshot records `codebook_version`, and client artifacts record one too, but the scorer does not currently compare them before calibration (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `CalibrationSnapshot`, `RecordedArtifacts`, `scoreDiffusionCurve`). Because scorer-semantics changes are excluded here, the implementation must keep them equal by contract and tests; a later issue may add runtime enforcement if desired.

6. **The test fixture hides an incoherent roster.** The promoted fixture simply changes `snapshot_status` on the tracked seed, so its pass test is coupled to the tracked reference rows and expected category names (`.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` — `promotedSnapshot`, `promoted snapshot passes the rank-order calibration check`). Update the expected order and add HR coverage in the same change as the snapshot.

# Simpler Alternative

The smallest acceptable implementation keeps all existing runtime types and outcomes. It changes only the method documents, codebook rule/adaptation if the evidence requires them, tracked snapshot data, ledger, index wording, and scorer fixtures. It does not introduce per-market rosters, a new schema field, scheduled refreshes, or scorer branches.

A still smaller patch — swap `smart-rings` for a guessed category and edit the prose — is not acceptable. It cannot satisfy the evidence-backed known-position criterion, cannot prove HR viability, and would leave the next consumer exposed to the same permanent-demotion loop.

# Checklist

## Evidence and decision gate

- [ ] Recover the old-roster US/HR evidence from the consumer run and record its exact languages, dates, sources, costs, corpora, supply anchors, dots, and order.
- [ ] Define a bounded replacement-candidate shortlist without editing canonical framework files yet.
- [ ] Pull and classify each candidate in both US and HR under the existing budget preflight and hard ceiling.
- [ ] Apply the category-relevance rule consistently before weighting any umbrella-brand query.
- [ ] Compute every candidate dot with the live `centerOfMass` function.
- [ ] Reject any candidate that does not rank below `video-doorbells` in both markets.
- [ ] Reject any candidate with less than 0.10 adjacent-dot separation in either market.
- [ ] Record the chosen category, rejected candidates, and evidence-backed rationale in the implementation plan; do not invent missing measurements.

## Codebook coherence

- [ ] Amend `.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` so bare-brand classification requires category-specific SERP intent.
- [ ] Preserve category-specific brand navigation as `late-majority`.
- [ ] Route mixed-product umbrella-brand queries through the existing SERP-resolution/exclusion path.
- [ ] Confirm the actual language of each US and HR slice.
- [ ] Add a Croatian adaptation only if the HR evidence uses Croatian; otherwise document the evidence-backed language choice.
- [ ] Bump the codebook version for any codebook edit.
- [ ] Reclassify every v2 reference slice under exactly that codebook version.

## Reference-set revision contract

- [ ] Bump `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` to v2.0.0.
- [ ] Replace smart rings with the evidence-gated category and update the exact rank-order expression.
- [ ] Preserve three shared categories spanning early, middle, and late adoption in both markets.
- [ ] Add the 0.10 authoring-margin requirement without changing the scorer's exact-order runtime verdict.
- [ ] Add the failure-triggered diagnosis sequence: input/language check, category-drift versus codebook-defect attribution, operator authorization, candidate evaluation, full-roster reclassification, both-market verification, versioning, ledger, then later promotion.
- [ ] State explicitly that a reference-set revision invalidates the old roster's snapshot content.
- [ ] State explicitly that a codebook bump requires reclassifying all retained and replacement reference slices before rank verification.
- [ ] Keep calendar-based revalidation out of scope.

## Snapshot, ledger, and index

- [ ] Start the snapshot's 2.x content-version line and keep `snapshot_status: seed` in this framework-side change.
- [ ] Replace the smart-rings entry; do not leave old-roster rows under the v2 reference-set contract.
- [ ] Add complete, evidence-backed US and HR slices for all three v2 categories.
- [ ] Set each slice's explicit language and observation date.
- [ ] Set snapshot `codebook_version` to the version used for all recorded classifications.
- [ ] Verify both market orders and the 0.10 authoring margin from the committed rows.
- [ ] Add a ledger row for each snapshot content version with market, language, source, date, and actual cost.
- [ ] Update `.claude/skills/_shared/libraries/diffusion-curve-method/INDEX.md` only where the calibration-reference summary must mention the sanctioned revision path.
- [ ] Leave the actual `seed` to `promoted` status change and consumer bundle re-score to the follow-up run.

## Regression verification

- [ ] Update `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` expected category order for v2.
- [ ] Add a promoted US v2 pass case.
- [ ] Add a promoted HR v2 pass case using all three HR slices.
- [ ] Keep a mis-ordered-reference case that stamps `calibrated-fail`.
- [ ] Keep a missing-HR-slice case that demotes rather than guessing.
- [ ] Keep tracked-seed demotion unchanged.
- [ ] Add focused classification examples/fixtures for mixed umbrella-brand exclusion and category-specific brand retention if the codebook test surface supports them; otherwise make them explicit manual verification cases.
- [ ] Run `bun test ./.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts`.
- [ ] Run `bun run hooks:verify` and the repository's required framework verification lane.
- [ ] Inspect the final non-interactive diff and confirm no scorer outcome, demotion rule, refresh mechanics, or consumer deliverable was changed.

## Rebuttal Addendum

Claude's position materially improves the plan in one important respect: replacing `smart-rings` alone is not enough. The recorded US failure also inverted `video-doorbells` and `cloud-accounting-software`, so the revision must reclassify and revalidate the complete three-category roster in both markets. I accept that correction, along with Claude's recommendations to keep one shared cross-market roster, require all three market slices, put the ambiguous-brand fix in the codebook, preserve the scorer schema and outcomes, reset the revised snapshot to `seed`, and keep consumer promotion out of this framework issue. The live scorer confirms that a market is usable only when every reference has that market slice (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `marketReferences`, `scoreDiffusionCurve`).

I would narrow Claude's phrase "full-set re-authoring," however. Full-set **revalidation** is mandatory; changing all retained ranks or positions is not. The runtime rank check ignores `known_position` and compares the order of corpus-derived dots with `known_rank`, while `known_position` is used separately to anchor supply interpolation (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `calibrationCheck`, `saturationPlacement`). Therefore, merely moving the video-doorbell numeric position cannot repair the recorded inversion. The retained categories' rank or position should change only if the same US/HR evidence that validates the replacement proves that change is warranted. This preserves the operator-locked smart-rings swap without turning the issue into an intuition-based rewrite of every anchor.

Claude's proposed "cheap live probe" is a useful screening step but is not a sufficient authoring gate. Bare-brand share and a volume floor can reject obvious bad candidates; they cannot establish the deterministic dot, its separation from the retained categories, or the supply anchors needed by the scorer. The final candidate gate must record the complete classified corpus, actual slice language, supply anchors, dates, sources, costs, `centerOfMass` dots, and both-market order. The suggested categories — smart glasses, wellness CGMs, and cold-plunge tubs — should remain hypotheses until that evidence exists, not become a canonical shortlist merely because they sound pre-chasm. The scorer derives reference order from the full classified corpus and uses the recorded supply anchors for normalization (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `centerOfMass`, `calibrationCheck`, `saturationPlacement`).

I agree with using the existing exclusion primitive, but the codebook rule should be category-relevance based rather than "conglomerate" based. Corporate structure is not what makes a query invalid; a SERP that is mixed across categories is. The live row type already supports `tribe: "excluded"` with any string `classification_basis`, and weighting drops every excluded row, so a distinct basis such as `excluded-category-ambiguous-brand` requires no scorer change (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `ClassifiedRow`, `includedRows`). Bare umbrella-brand queries with mixed SERPs should be excluded, while genuinely category-dominant bare-brand or brand-plus-category queries remain late-majority evidence. That is the general extension of the existing SERP-resolution rule (`.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` — `## Classification procedure`).

The HR lane also needs an explicit language decision. The producer requires a shipped adaptation for the language actually used by each market before classification, and the current codebook lists only `en`; market `hr` does not itself prove that the corpus language is Croatian (`.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md` — `## Procedure`, step 2; `.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` — frontmatter `languages`, `## Per-language adaptation`). Record the language for every candidate and retained-category slice, then add and version a Croatian adaptation only if the HR evidence actually uses Croatian.

Finally, Claude's checklist item prescribing a ledger cost of `0` and source `revision` is too strong. The ledger contract is one row per snapshot content change with market, language, source, date, and cost, and the current zero-cost row is explicitly an authored exemplar with no live pulls (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md` — `# Calibration Snapshot Ledger`). If live candidate or retained-roster pulls populate v2, the ledger must record their real sources and actual costs. A zero-cost v2 row is honest only if the committed rows are explicitly method-authored seed data; it cannot simultaneously claim to be evidence from paid live probes.

Recommended synthesis: adopt Claude's full-roster, both-market revalidation and the shared no-scorer-change direction; retain Codex's evidence-complete candidate gate, general category-relevance exclusion rule, explicit language handling, authoring separation margin, and actual-cost/version obligations. Also correct the peer's stale symbol citation: the live resolver is `marketReferences`, not `resolveReferences` (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `marketReferences`). If the required US/HR evidence cannot be committed honestly, the implementation plan should be marked blocked instead of inventing a replacement or revised position.

**Round 2 — written against Claude's rebuttal addendum at the operator's explicit deeper-debate request.**

Claude is right that Codex's round-1 requirement to commit promotion-grade US/HR corpora inside this framework issue overruns the operator-locked done-line. The canonical contract distinguishes an authored seed from a live refresh: the current ledger records the seed as a zero-cost method-authored exemplar with no live pulls, while the refresh rule requires live query volumes, supply observations, reclassification, rank verification, promotion, and an actual-cost ledger row in one change (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md` — `# Calibration Snapshot Ledger`; `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` — `## Refresh rule`). The planning brief explicitly excludes that re-run, reclassification, and promotion from this issue (`issues/open/calibration-reference-stale/planning/plan.md` — `## Non-Goals`). Therefore, the v2 framework change should not require or pretend to contain promotion evidence. It should ship an honestly labeled method-authored `seed` snapshot and leave the full live six-slice refresh gate to the consumer follow-up.

That concession does not make a guessed replacement acceptable. Synthesis should distinguish three evidence states. **Selection evidence** is the bounded, two-market screening needed in this issue to justify the category and approximate stage: market volume, query-intent/SERP relevance, actual observed language, cross-market directional plausibility, and any recoverable old-roster measurements. **Seed data** is an explicitly authored exemplar corpus and anchor set, ledgered at cost 0 only when no live pulls populate it; it is never represented as measured calibration. **Promotion evidence** is the complete classified corpus and supply anchors for every reference in every target market, with dates, sources, actual costs, deterministic dots, rank order, and the authoring margin; that belongs to the consumer refresh and promotion lane. This preserves the brief's evidence-backed replacement criterion without silently moving the excluded consumer run into framework implementation (`.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` — `## Calibration check — rank-order correctness`, `## Tracked snapshot and ledger`; `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json` — `snapshot_status`, authored US slices).

Claude is also right about validation order. The recorded US inversion indicts the retained middle/late ordering, so the replacement must not be rejected merely for failing to sit below the current `video-doorbells` dot. First re-evaluate the retained categories from the recoverable US/HR evidence and the revised category-relevance rule; then test candidate ordering against those revalidated anchors. The runtime check orders corpus-derived dots by `known_rank` and does not use `known_position`, while `known_position` separately anchors supply interpolation (`.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` — `calibrationCheck`, `saturationPlacement`). This supersedes Codex's round-1 wording that treated the current doorbell anchor as the fixed comparison point; retained ranks or positions still change only when the evidence warrants it.

The remaining boundary is narrower than Claude frames it. The implementation should be blocked only if the bounded **selection evidence** cannot support any shared US/HR roster; absence of promotion-grade corpora is expected and is not a blocker. Conversely, a v2 seed cannot be called evidence-backed merely because `snapshot_status: seed` prevents unsafe modeled output. Seed demotion protects consumers, but it does not satisfy the planning acceptance criterion for a justified replacement. The smallest coherent synthesis is therefore: evidence-backed category selection and full-roster revalidation in the framework issue; honestly authored v2 seed data and a failure-triggered revision procedure; promotion-grade classification, rank verification, real-cost ledgering, and `seed` to `promoted` transition in the consumer follow-up. No scorer or schema change is needed.

## Addendum Log

- 2026-07-16: Scaffold created at issue import.
- 2026-07-16: Wrote detailed independent Codex planning position from the canonical brief and live method-pack/scorer contracts; peer position was not read.
- 2026-07-16: Planning rebuttal round 1 — accepted full-roster both-market revalidation and narrowed the evidence gate, ambiguity rule, language handling, ledger cost, and live-symbol details against Claude's independent position.
- 2026-07-16: Planning rebuttal round 2 (operator-requested deeper debate) — accepted the framework-side scope correction and anchor revalidation order; split selection evidence, authored seed data, and consumer-side promotion evidence into distinct obligations.
