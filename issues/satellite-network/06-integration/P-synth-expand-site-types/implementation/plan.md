# Implementation — Expand Site Types

## Inherited Intent Snapshot

- **Requested change**: To be inherited from `planning/plan.md` after planning synthesis is complete. Placeholder: extend the satellite-network site-type catalog beyond the current closed set (`fake_business`, `review_or_comparison`, `info_or_blog`) by adding `local_directory` (and possibly `news_or_magazine`), with zero regression on the existing three site types, in one coordinated cross-leaf change.
- **Execution outcome sought**: Networks can be deployed using the new site type(s); the existing three site types continue to ship byte-identical artifacts on identical inputs; every existing leaf's acceptance criteria remain green; the closed-set rule survives, just with a larger closed set.
- **Why this implementation matters now**: Pending. Inherited from planning.
- **Constraints and exclusions**: Pending. Inherited from planning. Highlights: no regression on existing three site types; no runtime DSL; no flag-gated sequential rollout.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Append-only enum extensions, not reorderings. Reuse existing templates and conventions where semantically equivalent.
- **Execution trigger**: Approve the implementation plan after both implementation consultants have substantive independent positions and substantive rebuttal addendums.

## Implementation Scope

Pending. Inherited from planning synthesis. Expected scope: extensions to Leaves 2, 3, 4, 9, the orchestrator, and content-weaver in one coordinated PR; regression harness for existing three site types; acceptance harness for new site type(s).

## Non-Goals

Pending. Inherited from planning. Expected: no DSL, no flag-gated rollout, no refactoring unrelated to the extension, no determinism-hash regression on existing site types.

## Deliverables

Pending. Inherited from planning. Expected: extended `mapping.json`, new template skeletons, extended persona archetype taxonomy, extended page-kind enum and page-mix bands, extended audit allowlist, extended orchestrator catalog, extended content-weaver conventions, regression and acceptance harnesses.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Append-only enum extensions. Reuse existing template patterns where semantically equivalent. One coordinated PR, not a sequence.

## Risks

Pending. Inherited from planning consultants' Risks sections. Expected: determinism-hash regression on existing site types; cross-leaf enum drift mid-rollout; allowlist creep; persona-archetype taxonomy reordering; voice mismatch in content-weaver; thin `ItemList` summaries tripping Google's quality signals.

## Ordered Execution Structure

Pending. Inherited from implementation synthesis. Expected ordering:

1. Author the new persona archetype family in Leaf 2 (append-only).
2. Extend the `site_type` enum across Leaves 2, 3, 4, 9, and the orchestrator in lock-step.
3. Author the new page-kind enum entries and page-mix bands in Leaf 4.
4. Author the new mapping cells and template skeletons in Leaf 3.
5. Extend the audit allowlist and add new audit checks in Leaf 9.
6. Extend the orchestrator catalog and content-weaver per-site-type conventions.
7. Author the regression harness (snapshot fixtures for existing three site types).
8. Author the acceptance harness for the new site type.
9. Author the cross-leaf enum-identity assertion fixture.
10. Run all three (regression + acceptance + enum-identity) in CI; PR approved when all three are green.

## Review Addendum

(Pending — populated during implementation review.)

## Regression Checklist

- [ ] Existing three site types' acceptance fixtures pass byte-identically (30/30).
- [ ] Determinism contract for Leaf 2 (`persona = f(niche, geo, site_type, seed, archetype_blacklist)`) preserved for the existing three values.
- [ ] Cross-leaf `site_type` enum string set is character-identical across every affected leaf and the orchestrator.
- [ ] No leaf's SKILL.md frontmatter regresses against the framework's skill schema.
- [ ] Leaf 4's closed-set rule documentation reflects the new enum size.
- [ ] No flag-gated rollout window exists in the merged PR.

## Rollout Notes

- One coordinated PR, not a sequence.
- CI runs three harnesses: regression (30 byte-identical fixtures), acceptance (new site-type fixtures), cross-leaf enum-identity assertion.
- PR approved when all three are green.
- After merge: orchestrator's site-type catalog change log records the addition.

## Done Means

- All deliverables exist on disk under the affected leaves' skill folders, the orchestrator, and `content-weaver`.
- Regression harness for existing three site types is green (byte-identical 30/30).
- New site-type acceptance harness is green.
- Cross-leaf enum-identity assertion fixture is green.
- Both implementation consultants have substantive independent positions and substantive rebuttal addendums.
- The issue is referenced in the orchestrator's site-type catalog change log.

## Addendum Log

- 2026-05-05: Initial implementation skeleton seeded at issue creation time. Will be filled in after planning synthesis is approved and implementation consultants run.
