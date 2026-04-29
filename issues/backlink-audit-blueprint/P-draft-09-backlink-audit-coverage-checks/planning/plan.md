# Planning Plan — 09 backlink-audit-coverage-checks

## User Intent Snapshot

**Requested change.** Round out the analysis pass with two subroutines: `service-page-coverage` (cluster-vs-service-page cross-reference) and `validation/temporal-distribution-sanity` (catches the failure mode where the surge detector was skipped).

**Outcome sought.** The blueprint reports zero-coverage and one-coverage clusters — meaning Exact Match anchors clustered around a service the target has either no page for or only one page for. Independently, a sanity check confirms `patent-surge-detection` actually ran against first_seen dates rather than against ref-domain counts only, catching mis-ordered phase pipelines that produce reports that look fine but skipped the surge step.

**Why this matters now.** Coverage findings drive a key client-report recommendation: "Cluster X has 12 inbound anchors but no dedicated service page." Without this subroutine, the recommendation is hand-derived. The sanity check is a defensive measure against a specific past failure mode the seed flags.

**Constraints and exclusions.**
- Service-page coverage reads service pages from one of two sources: (a) sibling `technical-seo-audit` deliverable for the same target if available; (b) lightweight sitemap-style fetch fallback otherwise.
- The temporal sanity check is a postcondition validator, not an analysis subroutine. It belongs under `subroutines/validation/`, not `subroutines/analysis/`.
- Sanity check fails the phase if `patent-surge-detection` did not produce evidence of operating on `first_seen` dates.

**Decision trigger.** Both consultants agree the service-page sourcing strategy, the coverage finding shape, and the sanity check contract. User approves before I-draft.

## Scope

In scope:

- `subroutines/analysis/service-page-coverage` — coverage finding generator.
- `subroutines/validation/temporal-distribution-sanity` — postcondition validator.

Out of scope:

- Patent detectors ([08]).
- Diff vs prior run ([10]).
- Renderer logic ([12]).
- Source-citation and anti-AI-smell validators ([13]).

## Non-goals

- Do not crawl the target for service pages here. Use existing `technical-seo-audit` deliverable when present; lightweight sitemap fetch as fallback.
- Do not turn the sanity check into a post-hoc analyst review. It's a structural assertion: did the surge detector run with the right inputs? Yes/no.

## Deliverables

**Coverage finding shape:**

```typescript
interface CoverageFinding {
  detector_id: "service-page-coverage";
  severity: "info" | "low" | "medium" | "high";
  cluster_id: string;
  cluster_anchor_count: number;
  service_page_count: number;            // 0 = zero coverage; 1 = one coverage; 2+ = covered
  service_page_urls: string[];           // empty if zero; one if one; multiple if covered
  recommendation_seed: string;           // pre-computed phrase the renderer can use
}
```

**Service-page sourcing rule:**

```
If a sibling technical-seo-audit deliverable exists at:
  .spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/
then read its service-page inventory.
Else fetch <target>/sitemap.xml (or robots.txt → sitemap link) and extract URLs whose paths
or titles match cluster keyword tokens.
If neither source is available, emit one finding with severity=info and note that coverage
analysis was unavailable; do not block the phase.
```

**Sanity check contract** (`temporal-distribution-sanity/SUBROUTINE.md`):

```
Read the findings stream from [08].
Look for at least one PatentFinding from detector_id == "patent-surge-detection".
For each such finding, confirm evidence.metrics contains:
  - window_start (date)
  - window_end (date)
  - daily_counts (array)
If absent or all zero, hard-fail the phase with structured reason:
  "patent-surge-detection ran without operating on first_seen dates. Check phase order."
If patent-surge-detection produced no findings at all (which is legitimate on a clean baseline),
then it should still emit a "no surge detected" trace finding with the same metrics shape so
the sanity check can confirm it ran. The detector in [08] must emit this trace.
```

This means [08]'s `patent-surge-detection` needs a small contract addition: emit a trace finding (severity=info, pattern_name="no surge detected", metrics including window_start/window_end/daily_counts) when no surge is detected. This sub-issue's dependencies declaration must include that contract handoff back to [08].

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `.claude/skills/test-audit-technical-seo/` deliverable shape for the service-page inventory.
- The Buffalo run's coverage analysis prose for reference.

## Findings (initial)

- The seed states: "the failure mode where a mis-ordered subroutine produces a report that looks fine but skipped the surge check." The sanity check is the answer. It needs the trace-on-empty addition to [08].
- The technical-seo-audit deliverable is the natural source of service pages. Sitemap fallback is for runs where technical-seo-audit hasn't run yet.
- "Zero coverage" and "one coverage" are the two flag levels; 2+ pages is covered enough to skip the recommendation.

## Decision framing

Three real decisions:

1. **Service-page source ordering.** Recommend: technical-seo-audit deliverable first (more accurate), sitemap fallback second, "unavailable" if neither (info-severity finding, not blocking).

2. **Coverage threshold.** Recommend: severity=high on zero coverage if cluster_anchor_count > 10; medium on one coverage if cluster_anchor_count > 10; low otherwise. Below 10 anchors is too small to drive a recommendation.

3. **Sanity check trace requirement.** Recommend: [08]'s surge detector must emit a trace finding when no surge is detected, so the sanity check can distinguish "ran cleanly, no surge" from "didn't run." This is a small contract back-edit to [08]; track as a dependency.

## Detailed checklist

**Workstream A — Coverage subroutine.**
- [ ] `subroutines/analysis/service-page-coverage/SUBROUTINE.md` — sourcing rule, finding shape, severity rules.
- [ ] Document fallback behavior when neither source is available.
- [ ] `recommendation_seed` is pre-computed phrase the renderer picks from.

**Workstream B — Sanity check subroutine.**
- [ ] `subroutines/validation/temporal-distribution-sanity/SUBROUTINE.md` — assertion contract, hard-fail on missing trace.
- [ ] Coordinate with [08] to add trace-on-empty to `patent-surge-detection`.

**Workstream C — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register both.

**Workstream D — Verification.**
- [ ] Run coverage subroutine against fixture target — produce findings for clusters with 0 / 1 / 2+ matching service pages.
- [ ] Run sanity check after [08] in normal phase order: passes.
- [ ] Run sanity check after [08] in mis-ordered phase (e.g. surge detector skipped): hard-fails.
- [ ] Run on a clean baseline where surge detector emits trace-only: sanity check passes.

## Acceptance criteria

This sub-issue lands when:

1. Two subroutines exist (one in `analysis/`, one in `validation/`) and are registered.
2. Coverage finding shape matches the contract.
3. Sourcing fallback is documented; no crawling needed.
4. Sanity check hard-fails on missing surge metrics; passes on trace-only baseline.
5. [08]'s `patent-surge-detection` emits a trace finding on empty surge (small contract back-edit landed in this sub-issue).

## Done means

The renderer in [12] can read coverage findings and produce service-page-coverage prose. The sanity check catches the documented failure mode at phase time, not at review time.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- Cross-reference: small contract back-edit to [08]'s `patent-surge-detection` (emit trace on empty).
