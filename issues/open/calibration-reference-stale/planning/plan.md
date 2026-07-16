# Planning Brief

Seed: `issues/open/calibration-reference-stale.md`

## User Intent Snapshot

- **Requested change**: Revise the diffusion-curve method pack's calibration reference set so its known positions match current market reality, and give the pack a sanctioned, versioned procedure for revising a stale reference set.
- **Outcome sought**: A live calibration refresh on healthy reference categories can pass rank-order verification and be promoted, ending the seed-snapshot era so modeled placements stop auto-demoting to `analyst/directional`.
- **Why this matters now**: The first live refresh (tamdoma curve re-run, markets hr/us) failed rank-order verification in both market slices; the failure is a true positive about the reference set itself, making promotion unreachable by every consumer until the reference set is revised.
- **Constraints and exclusions**: The refresh procedure itself worked as specified and is not the defect; the demote rule behaved correctly. The verification failure evidence is staged in the consumer repo's run, not in this framework checkout; this issue's done-line is the framework-side fix only, with actual re-run and promotion happening afterwards in the consumer project.
- **Decision trigger**: Rank-order check `smart rings < video doorbells < cloud accounting` failed in both market slices (US: video doorbells 0.623 > cloud accounting 0.571; HR: fully scrambled, separations ≤0.012).

## Observed Symptom

The first live calibration refresh completed but promotion was withheld: mandatory rank-order verification failed in BOTH market slices. The snapshot remains `seed`/v1.0.0 (`calibration-snapshot.json`), the ledger has only the authored-seed row, and every scorer bundle in the first consumer run is stamped `demoted` / `analyst/directional`.

## Expected Behavior

A live refresh executed per `reference-set.md` on healthy reference categories passes rank-order verification and is promotable. The reference set exists precisely to be a stable yardstick.

## Violated Intent / Broken Contract

`reference-set.md` v1.0.0 treats its known positions as stable ground truth with no versioned revision procedure. Measured reality has moved: `oura ring` at 1,520,000/mo US navigational volume versus 27,100/mo in the authored seed — smart rings have plausibly crossed the chasm since authoring. The HR slice additionally carries a Samsung default-brand entry compressing separations toward zero. The refresh rule can detect staleness (rank check fails) but defines no path from "reference set stale" to "reference set revised" — the only downstream action is withholding promotion, which makes promotion unreachable by any consumer, forever.

## Scope

- `_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md`: replace smart rings with a still-pre-chasm category (operator-locked: swap, not reposition), keeping three well-separated known positions spanning the curve, and define a failure-triggered, versioned revision procedure for the reference set itself.
- The revised reference set must be able to pass rank-order verification in BOTH markets the first consumer runs (us and hr); the HR Samsung default-brand compression gets a defined handling within this issue (operator-locked: both markets in scope).
- Downstream coherence: `calibration-snapshot.json` seed rows, `ledger.md`, and any scorer/INDEX.md language that assumes reference-set positions are immutable.
- Done-line is framework-side only (operator-locked): the actual re-run and promotion happens afterwards in the consumer project.

## Non-Goals

- No change to the refresh procedure's mechanics (pull → re-classify → rank-check → promote) — it worked.
- No change to the demote rule or the deterministic scorer's verdict semantics.
- No re-litigation of the first consumer run's honest close under the demote fallback.
- No actual re-run, re-classification, or promotion in this issue: the staged pulls and rank-check evidence live in the consumer repo, so promotion is the consumer run's follow-up step, not this issue's acceptance.
- No scheduled re-validation cadence for the reference set: the revision procedure is failure-triggered (operator-locked), not calendar-driven.

## Deliverables

- Revised reference set (categories and/or known positions) with a version bump.
- A defined, versioned reference-set revision procedure including a staleness trigger.
- Coherent snapshot/ledger/INDEX.md updates as required by the revision.
- (Scope-dependent) guidance or artifacts enabling per-market re-promotion by the consumer run.

## Inputs Reviewed

- Seed report: `issues/open/calibration-reference-stale.md`.
- Live method pack: `INDEX.md` (demote rule, seed-vs-promoted rule, deterministic boundary), `calibration-reference/reference-set.md` (v1.0.0 categories, rank check, refresh rule), `calibration-snapshot.json` (`snapshot_status: seed`, US-only slices), `ledger.md` (single authored-seed row).
- `reference-index.md` rows for the method pack, scorer, and producer leaf.

## Findings

- `calibration-snapshot.json` carries only `us` market slices for all three categories; the seed report's HR slice exists only in the consumer run's staging, confirming the snapshot has never held an HR slice.
- `reference-set.md` `## Refresh rule` governs snapshot refresh only; nothing governs revising the reference categories or their known positions. A codebook version bump re-runs the check, but no rule re-runs or re-authors the reference set.
- The scorer (`score-diffusion-curve.ts`, per index row) stamps `calibrated-fail`/`demoted` from the snapshot state; reference-set revision therefore has direct blast radius on scorer fixtures (`diffusion-scorer.test.ts`) that pin the rank-order pass/fail cases.
- The staged refresh evidence path cited by the seed does not exist in this framework checkout (see Doc/Code Tensions); re-promotion mechanics cannot be executed from this repo alone.

## Decision Framing

Settled by the operator during the planning grill pass (not to be re-opened):

1. Smart-rings drift → replace the category with a still-pre-chasm one; keep three well-separated known positions.
2. HR market → in scope; the revised set must be promotable in both us and hr.
3. Re-promotion → out of scope; framework-side fix only.
4. Revision procedure → failure-triggered: when a refresh fails rank-order and investigation shows the reference set is at fault, the operator authorizes re-authoring with a version bump and ledger row. No calendar cadence.

Open forks for the consultant round:

1. Which category replaces smart rings, with what evidence-backed known position and rationale?
2. What is the mechanism for the HR default-brand compression: a codebook/classification rule for market-default brand terms, per-market reference handling, or something else?
3. Exact version semantics of a reference-set revision: what a bump obligates for the existing snapshot slices, the ledger, and codebook-version interplay.

## Detailed Checklist

To be finalized by the consultant round; the following are known-required items:

- [ ] Select and justify the replacement pre-chasm category; re-author `reference-set.md` categories/known positions with rationale grounded in current measured reality.
- [ ] Define the HR default-brand compression handling so the set is promotable in both us and hr.
- [ ] Bump the reference-set version and define what a bump obligates (existing snapshot slices, ledger row, codebook-version interplay).
- [ ] Author the failure-triggered revision procedure section in `reference-set.md` (trigger, operator authorization, version bump, ledger row).
- [ ] Reconcile `calibration-snapshot.json` seed rows and `ledger.md` with the revised set.
- [ ] Reconcile `INDEX.md` calibration-reference contents line if procedure vocabulary changes.
- [ ] Verify scorer fixtures (`diffusion-scorer.test.ts`) still model the intended pass/fail cases against the revised set.
- [ ] Document the consumer-side re-run/promotion path as the follow-up step outside this issue.

## Acceptance Criteria

- Smart rings is replaced by a still-pre-chasm category with an evidence-backed known position and rationale; the set keeps three well-separated positions spanning the curve.
- The revised reference set is designed to pass rank-order verification in both us and hr, with the HR default-brand compression given a defined handling.
- `reference-set.md` contains a failure-triggered, operator-authorized revision procedure with version-bump and ledger obligations: a consumer hitting "reference set stale" has a defined next step other than withholding promotion forever.
- All method-pack surfaces (snapshot, ledger, INDEX) are mutually coherent after revision.
- Framework verification (`bun run hooks:verify` / relevant test lanes) passes; scorer fixtures still model the intended pass/fail cases.
- No promotion is performed in this issue; the consumer-side re-run path is documented as the follow-up step.

## Done Means

The framework ships a revised, versioned reference set (new pre-chasm category, both-market viability, coherent snapshot/ledger/INDEX) plus a written failure-triggered revision procedure — so the consumer run can re-attempt promotion as its own follow-up step.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the method pack, scorer, fixture, and producer-leaf rows (read, partial: Skills section and diffusion-curve rows only; remaining sections not relevant to this issue).
- `.claude/skills/_shared/libraries/diffusion-curve-method/INDEX.md` - owning definition of the demote rule, seed-vs-promoted snapshot rule, and deterministic boundary.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` - the contract under revision: v1.0.0 categories, rank-order check, refresh rule.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json` - live snapshot state (`snapshot_status: seed`, US-only slices).
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md` - single authored-seed row; refresh-rule cross-reference.
- `issues/.scripts/lifecycle.ts` - `createIssueState` used for issue materialization.

## Doc/Code Tensions

- Seed cites staged refresh evidence at `.spec/workspaces/strategy/deliverables/audit/journey-strategy/tamdoma/data/diffusion/calibration-refresh/` (incl. `rank-check.json`); that path does not exist in this framework checkout (`.spec/workspaces/` holds only `seo/` and `website/`). The evidence lives in the consumer repo's run. Consequence: "staged refresh pulls are reusable" cannot be verified or executed from this repo; re-promotion scope must account for the repo boundary. (diverged)
- Seed describes the HR slice as part of the refresh; the tracked `calibration-snapshot.json` has never carried an `hr` market slice — HR exists only as an attempted refresh target. (confirmed nuance)
- All other seed-asserted contracts (demote rule, seed-snapshot ineligibility, refresh rule's promotion mandate, absence of a revision procedure) re-resolved cleanly against `INDEX.md` and `reference-set.md`. (confirmed)

## Addendum Log

- 2026-07-16: Issue imported from portable seed `issues/open/calibration-reference-stale.md`; planning grill pass requested by operator in the same invocation.
- 2026-07-16: Planning grill round 1 — operator locked: swap smart rings for a new pre-chasm category, both markets in scope, framework-side done-line, failure-triggered revision procedure.
