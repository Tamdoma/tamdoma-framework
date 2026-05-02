# Position

This sub-issue is two unrelated subroutines bundled because the seed grouped them. That's fine for accounting, but they should be designed independently — one is an analysis pass, one is a defensive postcondition — and the only thing they share is that both protect the next phase from a specific failure mode.

I take three positions:

1. **Coverage sourcing prefers the technical-seo-audit deliverable, falls back to sitemap fetch, never crawls.** The seed implicitly creates a coupling to technical-seo-audit; making that coupling soft (use it if present, fallback otherwise) means the blueprint doesn't require technical-seo-audit to have run first. The fallback is a sitemap fetch, not a crawl — keeping this subroutine cheap and predictable.

2. **The sanity check requires a small contract addition to [08].** `patent-surge-detection` must emit a trace finding even when no surge is detected, so the sanity check can distinguish "ran cleanly" from "didn't run." Without the trace, the sanity check has to choose between false positives (failing on legitimate clean baselines) and false negatives (passing when the detector was skipped). The trace-on-empty contract is the cleanest answer.

3. **Coverage thresholds gate severity, not the finding.** A cluster with 3 anchors and zero service-page coverage gets a low-severity finding (or info); a cluster with 30 anchors and zero coverage gets high. This prevents the report from over-emphasising tiny clusters and missing big-cluster gaps in the same breath.

The trap on this sub-issue is treating the sanity check as a "nice to have." It is not — the seed flags a specific past failure mode, and the only way to prevent it structurally is the trace + assertion pattern. Skipping the sanity check here doesn't reduce risk; it moves the failure mode from "caught at phase time" to "caught at user review, after the rendered report already lied to us."

# Recommended Direction

**Coverage subroutine** (`service-page-coverage/SUBROUTINE.md`):

```yaml
sourcing_strategy:
  - source: technical-seo-audit deliverable
    path: .spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/
    read: service-page-inventory.json (or equivalent the technical-seo-audit produces)
  - source: sitemap fallback
    path: <target>/sitemap.xml (with robots.txt resolution)
    extract: URLs whose paths or titles match any cluster keyword token
  - source: unavailable
    behavior: emit single info-severity finding noting coverage analysis was unavailable

severity_rules:
  zero_coverage:
    cluster_anchor_count >= 20 → critical
    cluster_anchor_count in [10, 20) → high
    cluster_anchor_count in [3, 10) → medium
    cluster_anchor_count < 3 → low
  one_coverage:
    cluster_anchor_count >= 20 → high
    cluster_anchor_count in [10, 20) → medium
    cluster_anchor_count in [3, 10) → low
    cluster_anchor_count < 3 → info
  covered (2+):
    severity: info
```

**Coverage finding shape** (matches plan.md):

```typescript
interface CoverageFinding {
  detector_id: "service-page-coverage";
  severity: "info" | "low" | "medium" | "high" | "critical";
  cluster_id: string;
  cluster_anchor_count: number;
  service_page_count: number;
  service_page_urls: string[];
  source_used: "technical-seo-audit" | "sitemap-fallback" | "unavailable";
  recommendation_seed: string;
}
```

**Sanity check** (`temporal-distribution-sanity/SUBROUTINE.md`):

```yaml
phase_position: end of backlink-analysis phase, after [08] runs
contract:
  Read findings produced in this phase.
  Filter to detector_id == "patent-surge-detection".
  Assert at least one finding exists (either a real surge finding or the trace finding).
  For each, assert evidence.metrics contains: window_start, window_end, daily_counts (non-zero array length).
  Hard-fail with structured reason if any assertion misses.

failure_modes:
  - missing-surge-detector-output (block)
  - missing-temporal-metrics (block)
  - empty-daily-counts (block)
```

**Cross-reference to [08]:** `patent-surge-detection` must emit a trace finding when no surge cluster is found:

```typescript
{
  detector_id: "patent-surge-detection",
  severity: "info",
  pattern_name: "no surge detected",
  evidence: {
    anchor_rows: [],
    metrics: { window_start: ..., window_end: ..., daily_counts: [...] }
  }
}
```

This is a small contract back-edit to [08] that lands in this sub-issue. [08]'s plan should record the back-edit in its addendum log.

# Risks

- **technical-seo-audit deliverable shape unknown.** The plan assumes the deliverable contains a service-page inventory. If the deliverable structure differs, the coverage subroutine has to parse something less convenient. Mitigation: read the technical-seo-audit deliverable shape during this sub-issue's planning; document the read path. If the inventory is not there, the coverage subroutine starts on sitemap fallback only, and a follow-on seed wires the technical-seo-audit deliverable shape.

- **Sitemap fallback for SPAs.** Single-page apps may not have a sitemap.xml that lists service pages. Mitigation: this is acceptable — the "unavailable" source emits an info finding rather than blocking. The blueprint runs without coverage data on those targets; future seed handles SPAs.

- **False positives on cluster keyword token matching.** Sitemap path "blog/pest-control-tips" matches the `pest-control` cluster but isn't a service page. Mitigation: match against `<title>` tag or breadcrumb path when sitemap entries include them; restrict to URLs at the apex or first-level path depth (no `/blog/...`). Document the rule.

- **Sanity check too noisy.** If the trace contract isn't met by [08], every run fails. Mitigation: this sub-issue's verification step must include landing the [08] back-edit. Track as a hard prerequisite.

- **Sanity check off-by-one on metrics names.** If the sanity check asserts `evidence.metrics.window_start` but the detector emits `evidence.metrics.surge_window_start`, the assertion fails on legitimate runs. Mitigation: the contract names are part of the [08] back-edit and must match.

- **Severity inflation for small clusters.** A cluster with 3 anchors and zero coverage emitting medium severity will clutter reports for sites with many tiny clusters. Mitigation: severity table caps small clusters at low/info regardless of coverage state.

# Simpler Alternative

Drop the sanity check entirely. Rejected because the seed names the specific failure mode it catches. Skipping the check doesn't reduce risk — it just defers detection until after the report has rendered.

A second simpler alternative: do not bind coverage subroutine to technical-seo-audit at all; only sitemap fetch. Rejected because the technical-seo-audit deliverable is more reliable when present, and the soft binding lets us prefer the better source without requiring it.

# Checklist

**Coverage subroutine**
- [ ] `subroutines/analysis/service-page-coverage/SUBROUTINE.md` — sourcing strategy, severity rules, finding shape.
- [ ] Sitemap fetch logic documented; not a crawl.
- [ ] `recommendation_seed` pre-computed phrase per finding.
- [ ] "Unavailable" branch emits info finding, doesn't block.

**Sanity check subroutine**
- [ ] `subroutines/validation/temporal-distribution-sanity/SUBROUTINE.md` — assertion contract.
- [ ] Hard-fail on missing surge findings, missing temporal metrics, or empty daily_counts.

**[08] back-edit**
- [ ] `patent-surge-detection` emits trace finding on empty surge (severity=info, pattern_name="no surge detected", same metrics shape).
- [ ] [08] addendum log records the back-edit.

**Registration**
- [ ] Run `meta-update-skill-subroutines` for both subroutines.

**Verification**
- [ ] Coverage runs against fixture target with technical-seo-audit deliverable present (mocked) — produces findings.
- [ ] Coverage runs against fixture target without technical-seo-audit deliverable — falls back to sitemap fetch (mocked).
- [ ] Coverage runs against target with neither source — emits info finding, doesn't block.
- [ ] Sanity check passes after normal [08] run.
- [ ] Sanity check passes when surge detector emits trace-only on clean baseline.
- [ ] Sanity check hard-fails when surge detector is skipped (simulate by removing its findings from the stream).
- [ ] Sanity check hard-fails when surge detector emits findings without temporal metrics.

**Sign-off prerequisites**
- [ ] Both consultants agree the sourcing strategy, severity rules, sanity check contract, and the [08] back-edit.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Codex's independent position is a tighter version of mine on the same architecture. We agree on the two-subroutine split, the soft binding to `technical-seo-audit`, the sitemap fallback, the [08] trace-on-empty pattern, and that the validator hard-fails on missing surge trace or missing temporal metrics. The disagreements are all in the contract details. I accept three of Codex's points outright, push back on one severity-table point in my favor partway, and hold the line on one architectural point.

**Accepted: technical-SEO source is shape-gated, not inventory-assumed.** I wrote "read service-page-inventory.json (or equivalent the technical-seo-audit produces)" as if a service-page inventory file is something the deliverable definitely emits. Codex correctly points out that the promoted technical-SEO consumer contract today documents `findings.json` and `remediation-plan.md` only — there is no guaranteed `service-page-inventory.json`. My phrasing risked a sub-issue that ships against an imagined contract. The right framing is Codex's: the technical-SEO source is usable only when the promoted pack exposes a concrete URL inventory or equivalent URL-scoped page evidence; if not, fall back to sitemap without treating the missing inventory as an error. Update the planning brief to state this explicitly. The first implementation step must be a direct read of the current promoted pack shape, not a guess.

**Accepted: widen [08]'s surge metrics type, not just emit a trace.** I wrote the [08] back-edit as a trace-finding addition only. Codex correctly catches that [08]'s current `PatentFinding.evidence.metrics` is typed as `Record<string, number>`, which makes date strings (`window_start`, `window_end`) and arrays (`daily_counts`) structurally illegal. The back-edit therefore must also specialize or widen the surge detector's metrics shape so the temporal fields are legal *and required* for `detector_id == "patent-surge-detection"`. This is a real gap in my position. Track it as a second back-edit alongside the trace-on-empty contract; both must land in this sub-issue.

**Accepted: `coverage_status` is a first-class field, not implied by `service_page_count`.** My finding shape encoded coverage state implicitly via the integer count (0 / 1 / 2+). Codex's case for an explicit `"zero" | "one" | "covered" | "unavailable"` enum is right for two reasons: (a) `unavailable` is structurally different from "zero coverage" and conflating them in `service_page_count = 0` either hides the distinction or forces it into prose-only `recommendation_seed`; (b) [10]'s diff pass needs to compare coverage states across runs without re-deriving them from counts plus side-channel signals. Adopt Codex's extended shape including `coverage_status`, `source_used`, and an optional `unavailable_reason`. I also accept Codex's point that the subroutine should emit one structured observation per exact-match cluster (including covered and unavailable), and the renderer in [12] is the layer that filters down to zero/one for prose recommendations.

**Accepted with a caveat: stronger sanity check using `first_seen_row_count`.** Codex extends the surge metrics with `input_row_count` and `first_seen_row_count` so the sanity validator can hard-fail when non-empty input was not counted on `first_seen`. This is a stronger version of my "did the detector run" check — it catches "the detector ran but was wired to the wrong column" too. Accept. The caveat: the validator's failure rule must be precise. Codex's wording — "fail when `first_seen_row_count > 0` and `daily_counts` proves no `first_seen` values were counted" — needs an operational definition of "proves no values were counted" so the validator does not produce false positives on small inputs where the histogram is legitimately sparse. Recommend: validator hard-fails when `first_seen_row_count > 0 && sum(daily_counts) == 0`. That is unambiguous and equivalent to "detector saw inputs but counted none of them," which is the exact miswiring case.

**Pushed back partway: severity table.** My table added a `critical` tier at `cluster_anchor_count >= 20` and four-tier thresholds. Codex stuck with the plan.md's three-tier rule (high/medium/low keyed off the >10 threshold). Re-reading the plan and the seed prose, Codex is right that adding `critical` here is severity inflation that does not show up in the parent seed and risks flooding reports for sites with a few large-cluster gaps. Concede the `critical` tier and the 20-anchor split. Keep the rest of my table intact and bound to `coverage_status` per Codex's extension: zero with `cluster_anchor_count > 10` → high; zero with `cluster_anchor_count in [3, 10]` → medium; zero with `cluster_anchor_count < 3` → low; one with `cluster_anchor_count > 10` → medium; one with `cluster_anchor_count in [3, 10]` → low; one with `cluster_anchor_count < 3` → info; covered → info; unavailable → info.

**Accepted: deterministic token matching reuses `analysis/anchor-cluster-keywords`.** I said "match against cluster keyword tokens" without specifying the token source or normalization rule. Codex correctly points to the manifest-first approach already used by `analysis/anchor-cluster-keywords` and treats cluster vocabulary as the authoritative input for path matching. Adopt this. Concretely: the coverage subroutine reads cluster keyword manifests produced upstream rather than re-deriving tokens from anchor text. This avoids drift between cluster keyword extraction and coverage matching, and avoids the SPA / blog-path false-positive risk I flagged in my own Risks section by giving it a deterministic vocabulary to reject against.

**Held: do not change `technical-seo-audit` in this sub-issue.** Codex says this explicitly and I agree. The soft binding means this sub-issue tolerates whatever shape the technical-SEO promoted pack has today. If that pack lacks usable URL inventory evidence, this sub-issue ships on sitemap fallback only and a follow-on seed wires a dedicated service-page inventory into `technical-seo-audit`. We do not back-edit `technical-seo-audit` here.

**Held: [08] back-edit is in-scope for this sub-issue, not deferred.** Both of us agree on this, but it is worth restating because deferring it would defeat the sanity check. The verification step "sanity check passes on clean baseline" requires the trace-on-empty contract to be live. Track the [08] back-edit (now two parts: trace-on-empty plus surge metrics type widening) as a hard prerequisite that lands inside this sub-issue, with [08]'s addendum log recording it.

**Net effect on the planning brief.** Codex's refinements close real gaps in my position and the merged plan should adopt them: shape-gated technical-SEO source, extended `CoverageFinding` with `coverage_status` / `source_used` / `unavailable_reason`, emit-per-cluster instead of emit-on-flag, [08] back-edit covers both trace-on-empty and metrics type widening, sanity validator catches both "detector skipped" and "detector miswired," manifest-driven token matching, three-tier severity table without my `critical` inflation. None of this changes the architecture. None of it changes scope. It tightens contracts that I left vague.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-05-02: Rebuttal addendum written against Codex's independent position. Concedes inventory assumption, surge metrics type widening, structured `coverage_status`, stronger sanity check, manifest-driven token matching, and the `critical` severity tier; holds on architecture and the in-scope [08] back-edit.
