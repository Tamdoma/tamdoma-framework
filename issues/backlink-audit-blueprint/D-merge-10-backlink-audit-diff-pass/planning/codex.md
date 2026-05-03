# Position

The plan is directionally right: [10] should be a pure diff producer that reads the current run's structured artifacts, resolves the prior canonical pack from the existing shared deliverables path, and emits either a populated `RunDiff` or a first-run baseline sentinel. The strongest part of the brief is its refusal to create a parallel state store. That constraint should stay non-negotiable because the framework already treats the promoted shared deliverables tree as durable state.

Before implementation planning, the contract needs three tightening passes.

First, the prior-pack path must be stated once and consistently as `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`. The parent seed has older wording that mentions `.spec/workspaces/...`, but the active issue intent, the technical SEO convention, and [14]'s promotion plan all point to shared deliverables. [10] should not inspect the workspace-local run folder for prior state.

Second, `prior_run_id` cannot come from the prior pack's `manifest.json` if [14] keeps `manifest.json` out of the promoted canonical pack. Either [10] reads the prior run id from a promoted structured artifact such as `findings.json`, or [14] must promote a small non-manifest metadata field that gives [10] a stable id. I recommend the first option: make `findings.json` carry the run identity needed by reports and diffs, while `manifest.json` remains run-internal.

Third, [10]'s toxic-tail dimension should be aligned with the newer [15]/[16] cross-edits. The original brief says toxic tail comes from source-topicality. Later planning says link grading and toxicity tiering add `link-grades.json` and `toxic-links-summary.json`, with `toxic-links-summary.json` promoted specifically for [10] diff consumption. The planning contract should treat toxic-tail diffing as a consolidated toxic-link summary diff, not a single-detector source-topicality diff.

# Recommended Direction

Approve the issue after tightening the planning brief around a small, implementation-grade contract:

1. **Resolution rule.** Missing `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` means first-run baseline. Existing directory with missing required artifacts means hard failure. No partial diff, no silent baseline fallback.

2. **Required prior artifacts.** Start with the artifacts [10] actually needs: `findings.json`, `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`, `diff.json`, and, after the later cross-edits land, `link-grades.json` and `toxic-links-summary.json` where their data is part of the diff contract. Do not require `manifest.json` from the prior canonical pack.

3. **Run identity.** Store or expose `current_run_id` through the current structured findings input, and read `prior_run_id` from prior `findings.json` or a promoted metadata field inside a promoted JSON artifact. Keep the baseline sentinel explicit: `baseline: true`, `prior_run_id: null`, `current_run_id`, and empty dimension containers.

4. **Dimension contracts.** Keep the six requested dimensions, but define their source fields and identity keys:
   - bucket distribution: from target classification buckets in `classification.csv`
   - cluster shape: from stable cluster ids or deterministic cluster signatures in `cluster.csv`
   - surge clusters: from surge findings in `findings.json`, matched by a documented stable signature
   - brand share: from branded-share findings in `findings.json`
   - toxic tail: from consolidated toxic-link summary data, not just source-topicality
   - service-page coverage: from service-page coverage findings in `findings.json`

5. **Schema shape.** Move `added_clusters` and `removed_clusters` out of each per-cluster object and into top-level `cluster_shape` arrays. Per-cluster entries should describe one cluster's current/prior counts; global added/removed lists should not repeat inside every cluster entry.

6. **Documentation location.** Put the prior-resolution note in the new audit skill's `kit/INDEX.md` if that index already exists from [02]. Use `docs/diff-resolution.md` only if the implementation needs more detail than a short index note can safely hold. Either way, there should be one canonical note, not duplicated documentation.

# Risks

- **Manifest dependency risk.** The current draft asks [10] to read prior run id from `manifest.json`, but [14] explicitly excludes manifest promotion. Leaving that unresolved will make the second run fail or tempt implementers to broaden promotion scope incorrectly.
- **Path drift risk.** The parent seed and active plan mention both workspace and shared deliverables in different places. The issue should settle on shared deliverables before implementation so the diff does not accidentally compare against an unapproved workspace draft.
- **Partial-pack ambiguity.** Treating an incomplete prior pack as a baseline would hide a promotion regression and make reports look cleaner than the data deserves. Existing-but-incomplete must fail.
- **Cluster identity risk.** Human-readable cluster ids can drift if clustering is regenerated. If stable ids are not guaranteed upstream, [10] needs deterministic signatures from cluster label plus normalized member set, or it will report false added/removed clusters.
- **Cross-issue contract risk.** [15] and [16] expanded toxicity outputs after this brief was drafted. If [10] keeps the older source-topicality-only toxic tail, the report will under-diff the toxic-link system the blueprint is now planning.

# Simpler Alternative

The simpler acceptable version is documentation-only plus schema-only for this sub-issue: define `SUBROUTINE.md`, the `RunDiff` schema, baseline sentinel, required artifact list, and fixture expectations, then let later implementation wire code against those contracts. I do not recommend cutting the hard-fail rule or the source-field mapping; those are small now and expensive to recover after [12] and [14] depend on the shape.

# Checklist

- [ ] Normalize every [10] prior-pack reference to `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`.
- [ ] Remove `manifest.json` as a required prior-pack input.
- [ ] Define where `current_run_id` and `prior_run_id` live in promoted structured artifacts.
- [ ] Define the baseline sentinel with `prior_run_id: null` and empty dimension containers.
- [ ] Define existing-directory-but-missing-artifact as a hard failure with the missing artifact names in the error.
- [ ] Map each of the six diff dimensions to concrete source artifacts and fields.
- [ ] Move global `added_clusters` and `removed_clusters` arrays out of per-cluster entries.
- [ ] Define stable identity rules for surge findings and cluster matching.
- [ ] Align toxic-tail diffing with `toxic-links-summary.json` and `link-grades.json` where those cross-edits are part of the final blueprint contract.
- [ ] Add one operational note in `kit/INDEX.md` or one dedicated diff-resolution doc, not both.
- [ ] Add fixtures for first run, populated second run, missing-artifact failure, cluster add/remove, surge persistent/resolved/new, and toxic-tail changes.
- [ ] Cross-check [12]'s renderer plan and [14]'s promotion plan against the final `RunDiff` and promoted artifact list.

## Rebuttal Addendum

Claude and I agree on the main contract: [10] should read the prior canonical pack only from `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`, treat the shared deliverables tree as the state store, emit an explicit baseline sentinel when no prior pack exists, and hard-fail on incomplete prior packs. That convergence is strong enough that synthesis should not reopen the state-store question.

I would adjust four parts of Claude's position before it becomes the shared plan.

First, I would not make fuzzy surge matching the canonical identity rule. Claude's proposed 50% window overlap plus 20% anchor-count tolerance is useful implementation thinking, but it creates a heuristic identity system inside [10]. The planning brief should require a stable surge identity from upstream structured findings where available, or a deterministic signature documented in the subroutine when no explicit id exists. If a fuzzy matcher is unavoidable, it should be specified as a deterministic tie-broken rule, not a calibratable config block. A "first cut, expect calibration" setting is too much hidden product behavior for this issue.

Second, Claude's recommendation that promotion and diff both read the site slug from `manifest.json` conflicts with the current [14] direction that `manifest.json` is run-internal and not promoted. The current run may still use a manifest before promotion, but the prior canonical pack cannot require one unless [14] changes its promotion contract. For [10], the safe synthesis is: current run identity and slug come from the current run's resolved inputs; prior run identity comes from promoted structured data such as `findings.json` or a promoted JSON metadata field, not from prior `manifest.json`.

Third, Claude keeps toxic-tail diffing tied to `patent-source-topicality` flagged referring domains. That matches the original [10] draft, but the live issue set has since expanded the toxicity contract through [15]/[16]. The synthesized plan should say toxic-tail diffing consumes the final promoted toxicity summary, specifically `toxic-links-summary.json` and `link-grades.json` when those artifacts are part of the blueprint, instead of binding [10] to one older detector.

Fourth, I disagree that `docs/diff-resolution.md` is clearly better than `kit/INDEX.md`. The original plan allows either, and the right answer should follow the actual audit skill layout. If `kit/INDEX.md` already serves as the operational index for the backlink audit kit, one short note there is lower complexity. If the diff resolution needs more than a short operational note, one dedicated docs file is fine. Synthesis should choose one location after checking the local skill structure and should forbid duplicated docs.

I accept Claude's points that [14] should promote every structured artifact [10] reads, promotion should be all-or-none, brand-share noise should stay unfiltered at the diff layer, and schema/version incompatibility should fail clearly. The only caveat is scope: [10] should name the incompatible prior artifact and expected schema/version, while [14] owns transactional promotion mechanics.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
- 2026-05-03: Codex independent planning position written from `planning/plan.md` and live repo context, without reading `planning/claude.md`.
- 2026-05-03: Codex rebuttal addendum written against Claude's independent planning position only.
