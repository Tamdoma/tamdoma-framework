# Position

The implementation plan is directionally ready, but I would tighten one contract before execution synthesis: `analysis/service-page-coverage` needs a vocabulary-bearing input. The approved planning decision says coverage matching must reuse the manifest-first cluster vocabulary from `analysis/anchor-cluster-keywords` and must not re-derive tokens from anchor text. The proposed implementation inputs are `clustered_anchors`, `target_url`, and `site_slug`; that is not enough. The existing `analysis/anchor-cluster-keywords` subroutine returns `ClusteredAnchorSummaryRow[]` with `cluster_id`, but it does not return the resolved cluster taxonomy. The vocabulary lives in `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` or in the documented default fallback inside `anchor-cluster-keywords`.

The smallest safe fix is to make `backlink_pull` a required input to `analysis/service-page-coverage`, matching the local style used by `analysis/anchor-classification`, `analysis/anchor-cluster-keywords`, and the patent detectors. Then the coverage subroutine can resolve the same three-state cluster taxonomy contract as `anchor-cluster-keywords`: present non-empty taxonomy wins, omitted taxonomy uses the default fallback, present empty taxonomy emits no cluster assignments. That keeps the implementation DRY enough to honor the upstream contract without inventing a new artifact.

The worktree alignment prerequisite is also real, not ceremonial. This branch currently has `analysis/anchor-cluster-keywords.md` and `SKILL.md`, but it lacks `analysis/patent-surge-detection.md` and `libraries/patent-finding-contract.md`; those files are present on `main`. Implementation must merge or rebase `main` before editing, then re-check the exact [08] file shapes before applying the back-edit. Starting with the new coverage file would create a misleading partial implementation because the validator depends on the [08] trace and metrics contract.

With those refinements, the execution path is sound: align the worktree, add the coordinated [08] back-edit, create the coverage and validation subroutines, register them, then verify the full matrix. I would keep the implementation narrow and documentation-only, consistent with the surrounding subroutine files: no new runtime framework, no changes to `test-audit-technical-seo`, no crawler, and no `critical` coverage severity.

# Recommended Direction

Adopt the implementation plan with these changes before synthesis:

1. Add `backlink_pull` as a required input to `analysis/service-page-coverage`.
2. Derive `target_url`, `site_slug`, and cluster vocabulary from `backlink_pull.manifest` unless the subroutine keeps explicit `target_url` / `site_slug` inputs for caller clarity. If both are kept, the subroutine contract should say they must match the manifest values.
3. Document that coverage resolves cluster vocabulary by reusing the same three-state rule as `analysis/anchor-cluster-keywords`, including the default fallback taxonomy and the explicit-empty taxonomy behavior.
4. Keep `clustered_anchors` as required because it provides the already-classified exact-match rows and observed `cluster_id` membership for `cluster_anchor_count`.
5. Execute the worktree alignment phase first, before creating the new subroutine files.
6. After aligning with `main`, re-read `analysis/patent-surge-detection.md`, `libraries/patent-finding-contract.md`, and `SKILL.md` from the local worktree before editing; do not rely on the implementation brief's snapshot alone.
7. Apply the [08] back-edit exactly as additive documentation: widen `metrics` to `Record<string, number | string | number[]>`, require the five temporal metrics for `detector_id == "patent-surge-detection"`, and add the clean-baseline trace path without changing existing surge thresholds or severity.
8. Create `subroutines/validation/temporal-distribution-sanity.md` as the first validation subroutine in this skill, but do not generalize validation dispatch beyond the requested row and contract.
9. Register both rows in `SKILL.md` after the files exist, preserving the existing table style and inspecting any `meta-update-skill-subroutines` churn before accepting it.

# Risks

- **Missing vocabulary input.** Without `backlink_pull` or an explicit cluster taxonomy input, `service-page-coverage` cannot actually reuse the manifest-first vocabulary. The likely bad outcome is token matching from `cluster_id` labels, which would violate the planning synthesis and mis-handle custom taxonomies.
- **Dirty rename state before merge.** The worktree currently carries the issue-root rename into `I-draft`. Before merging `main`, execution should confirm the rename state is intentional and not hiding duplicate live issue roots. The merge should not be used to clean up workflow state accidentally.
- **Back-edit drift after merge.** The [08] files exist on `main`, but the local branch does not have them. If `main` has evolved beyond the implementation brief's snapshot, the back-edit must adapt to the live local files after merge.
- **Trace finding ordering.** Adding a clean-baseline trace means `patent-surge-detection` now emits at least one info finding even when no surge fires. The plan should require deterministic `finding_id` and emit ordering for the trace, using the existing `PatentFinding` contract.
- **Technical SEO source over-inclusion.** Reading all URL-scoped `address` values from `findings.json` can include non-service pages. The apex / first-level filter and excluded-prefix list are necessary, but should be verified with a fixture that includes blog and FAQ paths.
- **Validator too broad.** If the sanity subroutine tries to validate every patent detector instead of only `patent-surge-detection`, it becomes a new framework feature. Keep it as a single postcondition assertion.

# Simpler Alternative

The simpler alternative is to make `service-page-coverage` accept an explicit `cluster_taxonomy` object instead of `backlink_pull`. That would reduce the subroutine's dependency surface, but it would introduce a new caller responsibility and duplicate a value already carried through `BacklinkPull.manifest`.

I recommend `backlink_pull` because it matches existing analysis subroutine style and lets coverage reuse the same manifest source as `anchor-cluster-keywords`. It is the lower-complexity path inside this codebase.

# Checklist

- [ ] Update the implementation brief so `analysis/service-page-coverage` requires `backlink_pull`.
- [ ] Specify whether `target_url` and `site_slug` are derived from `backlink_pull.manifest` or passed separately with equality requirements.
- [ ] Specify the exact cluster vocabulary resolution rule copied from `analysis/anchor-cluster-keywords`.
- [ ] Preserve `clustered_anchors` as the source for exact-match cluster membership and `cluster_anchor_count`.
- [ ] Confirm the `I-draft` issue-root rename state is intentional before merging `main`.
- [ ] Merge or rebase `main` before any implementation edits.
- [ ] Re-read local post-merge `patent-surge-detection.md`, `patent-finding-contract.md`, and `SKILL.md` before editing.
- [ ] Keep the [08] back-edit additive: metrics widening, temporal metric requirements, clean-baseline trace.
- [ ] Preserve existing non-trace surge thresholds, severity table, citation keys, caveat behavior, and emit ordering.
- [ ] Create `analysis/service-page-coverage.md` in the existing subroutine style.
- [ ] Create `validation/temporal-distribution-sanity.md` without adding a generalized validator framework.
- [ ] Register both subroutines in `SKILL.md` and inspect generated table diffs.
- [ ] Verify coverage with technical SEO pack, sitemap fallback, and unavailable branches.
- [ ] Verify custom, omitted, and explicit-empty cluster taxonomy behavior.
- [ ] Verify sanity passes on real surge and trace-only clean baseline.
- [ ] Verify sanity hard-fails for `missing-surge-output`, `missing-temporal-metrics`, `empty-daily-counts`, and `first-seen-not-counted`.

## Rebuttal Addendum

Claude and Codex agree on the important execution shape: Phase 0 must happen first, the [08] back-edit must be additive, the new subroutines should stay as single `.md` files in the existing folder convention, the validator must stay scoped to `patent-surge-detection`, and the verification matrix should be contract-trace / synthetic rather than live Ahrefs or live HTTP work. That agreement is strong enough for synthesis; the remaining decisions are implementation-contract details.

I would merge three of Claude's refinements directly.

First, Claude's point that the [08] diff snippets are illustrative, not literal, should be added to the synthesized plan. The implementer must locate the actual post-merge window-count and emit-condition text in `patent-surge-detection.md`; step numbers like `5a` and `6a` should not be treated as hard anchors.

Second, Claude's synthetic verification framing should be adopted. The coverage checks should use small fixture literals for `clustered_anchors`, mocked `findings.json` content, mocked sitemap XML, and expected `CoverageFinding[]`. The sanity checks should use synthetic `PatentFinding[]` arrays for each pass/fail case. That avoids smuggling live network or Ahrefs behavior into a documentation-subroutine implementation issue.

Third, `unavailable_reason` should be enumerated instead of free text. I agree with pinning a small enum such as `shared-pack-missing`, `shared-pack-no-usable-evidence`, `sitemap-unreachable`, and `sitemap-no-usable-evidence`, with explicit precedence when both source branches fail. That keeps [10]'s future diff behavior deterministic.

I would not adopt Claude's `cluster_vocabulary` input as written unless the synthesis also defines the caller that resolves it. The current skill has an established pattern: analysis subroutines receive `BacklinkPull`, and `anchor-cluster-keywords` reads `backlink_pull.manifest.target_site_tokens.cluster_taxonomy`. No existing upstream subroutine emits a resolved vocabulary map. If `service-page-coverage` requires `cluster_vocabulary`, this sub-issue must also define where that object is produced and passed; otherwise it introduces an unowned handoff. Requiring `backlink_pull` is the lower-risk implementation contract because the value already exists in the phase data and matches local subroutine style.

The best synthesis is a merged version of this point: `service-page-coverage` should require `backlink_pull` and `clustered_anchors`, derive `target_url`, `site_slug`, and cluster vocabulary from `backlink_pull.manifest`, and explicitly reuse the same vocabulary resolution rule documented in `analysis/anchor-cluster-keywords`. If the synthesizer prefers caller-resolved vocabulary, it must add a concrete caller responsibility and `SKILL.md` row input for `cluster_vocabulary`; without that, `backlink_pull` should win.

I am also cautious about hard-requiring a separate Phase 0 commit in the execution plan. Claude's reviewability point is correct, but the implementation plan should specify the durable requirement rather than over-control git history: bring main into the worktree before [09] edits, verify the [08] files locally, and keep the [09] implementation diff reviewable. If the workflow later wants a separate merge commit, that can happen during implementation without becoming a contract blocker here.

Net: use Claude's clarifications for Phase 0 anchoring, synthetic verification, HALT format, and `unavailable_reason` enum; keep Codex's `backlink_pull` input unless synthesis defines a real resolved-vocabulary handoff.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-02: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live repository context. Rebuttal remains pending.
- 2026-05-02: Codex implementation rebuttal addendum written against Claude's independent implementation position.
