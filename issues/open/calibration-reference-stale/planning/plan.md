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

- `_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md`: full-roster v2.0.0 revalidation — replace smart rings with a still-pre-chasm category (operator-locked: swap, not reposition), re-evaluate the retained doorbells/accounting rows from evidence, keep three shared categories spanning the curve, and define a failure-triggered, versioned revision procedure for the reference set itself.
- `_shared/libraries/diffusion-curve-method/tribe-codebook.md`: a general category-relevance rule for umbrella-brand queries (the HR Samsung compression handling), plus an explicit language decision for the HR lane (operator-locked: both markets in scope).
- Downstream coherence: `calibration-snapshot.json` seed rows, `ledger.md`, `INDEX.md` summary wording, and scorer fixtures (`diffusion-scorer.test.ts`).
- Done-line is framework-side only (operator-locked): the actual re-run and promotion happens afterwards in the consumer project.

## Non-Goals

- No change to the refresh procedure's mechanics (pull → re-classify → rank-check → promote) — it worked.
- No change to the demote rule or the deterministic scorer's verdict semantics; no scorer code changes, no new snapshot schema fields, no per-market category rosters, no new scorer outcomes.
- No re-litigation of the first consumer run's honest close under the demote fallback.
- No actual re-run, re-classification, or promotion in this issue: promotion-grade evidence collection is the consumer run's follow-up step, not this issue's acceptance.
- No scheduled re-validation cadence for the reference set: the revision procedure is failure-triggered (operator-locked), not calendar-driven.

## Deliverables

- Revalidated v2.0.0 reference set with written selection criteria and an evidence-gated replacement pre-chasm category.
- A defined, versioned, failure-triggered reference-set revision procedure in `reference-set.md`.
- Codebook category-relevance rule for umbrella-brand queries with version bump and mandated rank-check re-run; Croatian adaptation only if the HR evidence uses Croatian.
- Coherent snapshot (authored v2 seed), ledger, and INDEX.md updates.
- Updated scorer fixtures modeling the v2 pass/fail cases in both markets.
- Documented consumer-side re-run/promotion path as the explicit follow-up outside this issue.

## Inputs Reviewed

- Seed report: `issues/open/calibration-reference-stale.md`.
- Live method pack: `INDEX.md`, `calibration-reference/reference-set.md`, `calibration-snapshot.json`, `ledger.md`, `tribe-codebook.md`.
- Live scorer and fixtures: `score-diffusion-curve.ts`, `diffusion-scorer.test.ts`; producer contract `build-diffusion-curve.md`.
- `reference-index.md` rows for the method pack, scorer, and producer leaf.
- Both consultant positions plus both rebuttal addendums (two rounds; round 2 operator-requested).

## Findings

- The recorded US inversion pair is `video doorbells (0.623) > cloud accounting (0.571)` — neither is smart rings, so a one-row swap cannot make the rank check passable; the check orders all three categories (`reference-set.md` `## Calibration check — rank-order correctness`).
- The runtime rank check compares corpus-derived dot order against `known_rank` only; `known_position` is consumed solely by `saturationPlacement` for supply interpolation (`score-diffusion-curve.ts`, `calibrationCheck`/`saturationPlacement`). Renumbering a position cannot repair a rank inversion.
- `marketReferences` returns null when any reference category lacks the requested market's slice, and the run demotes; HR promotion therefore requires hr slices for ALL categories, and the tracked snapshot has never carried an hr slice (`score-diffusion-curve.ts`, `marketReferences`; `calibration-snapshot.json` us-only markets).
- Known positions/ranks are per-category, not per-market, so one shared roster must hold the same rank order in both us and hr.
- `reproducibilityHash` hashes `snapshot_version`, not snapshot bytes: every snapshot content change must be a ledgered version bump or two different datasets become hash-identical (`score-diffusion-curve.ts`, `reproducibilityHash`).
- The producer contract requires a codebook language adaptation for each market's actual language before classification; the codebook currently ships only `en`, and `market: hr` alone does not establish corpus language (`build-diffusion-curve.md` `## Procedure` step 2; `tribe-codebook.md` frontmatter/`## Per-language adaptation`).
- The row type accepts any string `classification_basis` on `tribe: "excluded"` and weighting drops excluded rows, so a new exclusion basis needs no scorer change (`score-diffusion-curve.ts`, `includedRows`).
- The fixture derives its promoted case by flipping the tracked snapshot's status, so roster changes propagate into the test lane immediately (`diffusion-scorer.test.ts`, `trackedSnapshot`/`promotedSnapshot`).
- The seed's staged refresh evidence path does not exist in this framework checkout; the corpora live in the consumer repo (see Doc/Code Tensions).

## Judge Synthesis

Both consultants independently converged on the structural core: full-roster v2.0.0 revalidation, one shared cross-market roster, a general codebook rule instead of a Samsung exception, no scorer/schema changes, no cadence, fixtures updated in the same change. The rebuttal rounds resolved every remaining fork:

1. **Revalidation, not re-authoring** (Codex's narrowing, accepted by Claude): all three rows are re-validated from evidence, but retained ranks/positions change only when the evidence warrants it. Renumbering positions cannot fix a rank inversion.
2. **Anchor order** (Claude's correction, accepted by Codex): the retained doorbells/accounting anchors are re-evaluated first from recoverable evidence plus the revised classification rule; replacement candidates are then gated against the re-derived anchors, never against the indicted v1 doorbells dot.
3. **Rule naming** (Codex's framing, accepted by Claude): the codebook rule is category-relevance based — a bare-brand query is late-majority evidence only when the market's SERP for it is category-dominant; mixed umbrella-brand SERPs are excluded with `classification_basis: excluded-category-ambiguous-brand`. Category-specific brand navigation stays late-majority.
4. **Evidence placement** (converged in round 2 as a three-tier taxonomy): **selection evidence** — bounded two-market screening (market volume, SERP relevance, observed language, cross-market directional order, recoverable old-roster measurements) — is required in this issue to justify the replacement and the retained anchors. **Seed data** — an explicitly authored exemplar corpus and anchor set, ledgered at cost 0 only when no live pulls populate it — is what the v2 snapshot ships; it is never represented as measured calibration. **Promotion evidence** — complete classified corpora and supply anchors for every reference in every target market with real costs, dots, order, and margin — belongs to the consumer follow-up refresh. Seed status structurally prevents an authored roster from leaking into modeled output; it does not substitute for selection evidence.
5. **Blocking bar**: the plan is blocked only if selection evidence cannot support any shared US/HR roster. Absence of promotion-grade corpora is expected and is not a blocker. If no shared roster is supportable, per-market rosters are a schema change escalated to the operator, never silently absorbed.
6. **Version semantics** (Codex's stricter rule adopted): reference-set — any change to category identity, known rank, or known-position rationale is a major bump (v2.0.0 here). Snapshot — new 2.x line at revision; every subsequent content change is a ledgered `snapshot_version` bump. Codebook — any edit bumps its version, mandates reclassification of all reference slices under that one version and a rank-check re-run; snapshot `codebook_version` kept equal by contract and tests (no runtime enforcement in this issue).
7. **Candidate shortlist** (smart glasses, wellness CGMs, cold-plunge tubs) remains hypotheses for the selection gate, not a canonical list; the ≥0.10 adjacent-dot separation in both markets is an authoring threshold, not a scorer branch.

## Decision

Adopt the merged direction: framework-side v2 revision consisting of (a) evidence-gated full-roster revalidation with written selection criteria and the ≥0.10 authoring margin, (b) the category-relevance codebook rule plus explicit per-slice language handling, (c) a failure-triggered, operator-authorized revision procedure with the three-tier evidence taxonomy and the version semantics above, and (d) an honestly authored v2 seed snapshot, ledger row, INDEX wording, and fixture updates — with promotion-grade evidence and the `seed`→`promoted` transition left to the consumer follow-up. All planning forks are resolved; the phase awaits operator approval.

## Detailed Checklist

### W1 — Selection evidence and roster revalidation

- [ ] Recover the old-roster US/HR measurements from the consumer run where available; record languages, dates, sources, dots, and order as selection evidence.
- [ ] Write the selection criteria into `reference-set.md`: stage-matching demand profile, no category-ambiguous default brand in any target market, per-market volume floor, cross-market rank stability.
- [ ] Run the bounded two-market selection screen on the candidate shortlist (smart glasses, wellness CGMs, cold-plunge tubs remain hypotheses); record accepted and rejected candidates with rationale.
- [ ] Re-evaluate the retained `video-doorbells` and `cloud-accounting-software` anchors from the selection evidence and the revised classification rule BEFORE gating candidates; gate candidates against the re-derived anchors.
- [ ] Enforce the ≥0.10 adjacent-dot authoring margin in both markets as a selection/authoring threshold (no scorer branch).
- [ ] Lock the replacement pre-chasm category only from the selection gate outcome; do not invent missing measurements.
- [ ] Mark the plan `Status: Blocked` only if selection evidence cannot support any shared US/HR roster; escalate per-market rosters to the operator as an explicit schema-change decision.

### W2 — Codebook coherence

- [ ] Amend `tribe-codebook.md` `## Classification procedure`: bare-brand or brand+category queries count as late-majority evidence only when the market's SERP is category-dominant; mixed umbrella-brand SERPs are excluded with `classification_basis: excluded-category-ambiguous-brand`.
- [ ] Preserve category-specific brand navigation as `late-majority`; add paired examples (mixed `samsung` vs category-specific Samsung query).
- [ ] Record the explicit language of every US and HR slice; add and calibrate a Croatian adaptation only if the HR evidence uses Croatian, else document the evidence-backed language choice.
- [ ] Bump the codebook version for any codebook edit; reclassify every v2 reference slice under exactly that version; honor the mandated rank-check re-run.

### W3 — Revision procedure and version contract

- [ ] Author the failure-triggered revision procedure in `reference-set.md` as a sibling of `## Refresh rule`: diagnosis sequence (rule out bad inputs / missing language adaptation; attribute category drift vs codebook defect), operator authorization, selection-evidence gate, full-roster revalidation, both-market order + authoring-margin checks, version bumps, atomic snapshot+ledger update, promotion left to the consumer refresh.
- [ ] Write the three-tier evidence taxonomy (selection evidence / authored seed data / promotion evidence) into the procedure so future revisions cannot conflate authoring with promotion.
- [ ] Bump `reference-set.md` to v2.0.0; state that any change to category identity, known rank, or known-position rationale is a major bump.
- [ ] State that a reference-set revision invalidates the old roster's snapshot content and de-promotes by definition (`snapshot_status: seed`).
- [ ] Document per-market slice obligations: a market is promotable only when every reference category carries that market's slice.
- [ ] State that every snapshot content change is a ledgered `snapshot_version` bump (reproducibility-hash rationale); keep snapshot `codebook_version` equal to the classifying codebook version by contract and tests.

### W4 — Snapshot, ledger, and index

- [ ] Rewrite `calibration-snapshot.json` as the v2 authored seed: new 2.x `snapshot_version`, `snapshot_status: seed`, all three v2 categories, explicit per-slice language and observation date, `codebook_version` set to the classifying version.
- [ ] Label authored rows honestly; ledger the revision with cost 0 only if no live pulls populated it, otherwise record real sources and actual costs.
- [ ] Verify both-market order and the authoring margin from the committed rows.
- [ ] Update `INDEX.md` calibration-reference summary only where the revision-procedure vocabulary requires it.

### W5 — Regression verification

- [ ] Update `diffusion-scorer.test.ts` expected category order for v2; add promoted US and HR v2 pass cases; keep the mis-ordered `calibrated-fail` case, the missing-market demotion case, and the tracked-seed demotion case.
- [ ] Add classification fixtures/examples for mixed umbrella-brand exclusion vs category-specific brand retention where the test surface supports them.
- [ ] Run `bun test ./.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` and `bun run hooks:verify`.
- [ ] Inspect the final non-interactive diff: no scorer outcome, demotion rule, refresh mechanics, or consumer deliverable changed.
- [ ] Document the consumer-side re-run/promotion path as the explicit follow-up outside this issue.

## Acceptance Criteria

- Smart rings is replaced by a still-pre-chasm category justified by recorded selection evidence in both markets; the full roster is revalidated with three shared, well-separated positions (≥0.10 authoring margin) spanning the curve.
- The retained anchors were re-derived from evidence before candidate gating; no candidate was gated against the indicted v1 doorbells dot.
- `tribe-codebook.md` carries the category-relevance rule with `excluded-category-ambiguous-brand`, explicit per-slice language handling, and a version bump with mandated reclassification and rank-check re-run.
- `reference-set.md` v2.0.0 contains the failure-triggered, operator-authorized revision procedure with the three-tier evidence taxonomy, version-bump semantics, per-market slice obligations, and ledger obligations: a consumer hitting "reference set stale" has a defined next step other than withholding promotion forever.
- `calibration-snapshot.json` is an honestly labeled authored v2 seed; the ledger row reflects what actually happened; all method-pack surfaces (snapshot, ledger, INDEX) are mutually coherent.
- Framework verification passes; scorer fixtures model the v2 pass/fail cases in both markets; no scorer code, schema, or verdict semantics changed.
- No promotion is performed in this issue; the consumer-side re-run path is documented as the follow-up step.

## Done Means

The framework ships a revalidated, versioned v2 reference set (evidence-gated new pre-chasm category, re-derived retained anchors, both-market viability, coherent snapshot/ledger/INDEX/fixtures) plus a written failure-triggered revision procedure with clear evidence tiers — so the consumer run can collect promotion evidence and re-attempt promotion as its own follow-up step.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the method pack, scorer, fixture, and producer-leaf rows (read, partial: Skills section and diffusion-curve rows only; remaining sections not relevant to this issue).
- `.claude/skills/_shared/libraries/diffusion-curve-method/INDEX.md` - owning definition of the demote rule, seed-vs-promoted snapshot rule, and deterministic boundary.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/reference-set.md` - the contract under revision: v1.0.0 categories, rank-order check, refresh rule.
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json` - live snapshot state (`snapshot_status: seed`, US-only slices).
- `.claude/skills/_shared/libraries/diffusion-curve-method/calibration-reference/ledger.md` - single authored-seed row; one-row-per-content-change contract.
- `.claude/skills/_shared/libraries/diffusion-curve-method/tribe-codebook.md` - classification procedure, ambiguous head-term exclusion, per-language adaptation, versioning-and-refresh rule.
- `.claude/skills/test-audit-journey-strategy/scripts/score-diffusion-curve.ts` - behavior truth: `marketReferences`, `calibrationCheck`, `saturationPlacement`, `reproducibilityHash`, `includedRows`, seed-status demotion.
- `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` - fixture coupling: `trackedSnapshot`/`promotedSnapshot`, rank-order pass/fail, missing-market and seed demotion cases.
- `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md` - producer language gate (adaptation required per market language before classification).
- `issues/.scripts/lifecycle.ts` - lifecycle phase and transition CLI.

## Doc/Code Tensions

- Seed cites staged refresh evidence at `.spec/workspaces/strategy/deliverables/audit/journey-strategy/tamdoma/data/diffusion/calibration-refresh/` (incl. `rank-check.json`); that path does not exist in this framework checkout (`.spec/workspaces/` holds only `seo/` and `website/`). The evidence lives in the consumer repo's run. Consequence: selection evidence may reuse recoverable consumer measurements, but promotion-grade collection cannot be executed from this repo. (diverged)
- Seed describes the HR slice as part of the refresh; the tracked `calibration-snapshot.json` has never carried an `hr` market slice — HR exists only as an attempted refresh target. (confirmed nuance)
- Consultant round symbol drift: early consultant text cited `resolveReferences`; the live scorer symbol is `marketReferences` with identical behavior. Corrected during the rebuttal round. (confirmed)
- The scorer does not compare snapshot `codebook_version` against client artifacts' `codebook_version` at runtime; equality is a documentation/test contract only. Runtime enforcement deliberately out of scope. (confirmed)
- All other seed-asserted contracts (demote rule, seed-snapshot ineligibility, refresh rule's promotion mandate, absence of a revision procedure) re-resolved cleanly against `INDEX.md` and `reference-set.md`. (confirmed)

## Addendum Log

- 2026-07-16: Issue imported from portable seed `issues/open/calibration-reference-stale.md`; planning grill pass requested by operator in the same invocation.
- 2026-07-16: Planning grill round 1 — operator locked: swap smart rings for a new pre-chasm category, both markets in scope, framework-side done-line, failure-triggered revision procedure.
- 2026-07-16: Planning synthesis — merged both consultant positions and two rebuttal rounds into this brief; all forks resolved (revalidation-not-re-authoring, anchor re-derivation order, category-relevance rule, three-tier evidence taxonomy, selection-evidence-only blocking bar, strict version semantics). Awaiting operator approval.
