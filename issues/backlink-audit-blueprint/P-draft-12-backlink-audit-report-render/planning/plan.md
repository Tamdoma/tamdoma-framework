# Planning Plan — 12 backlink-audit-report-render

## User Intent Snapshot

**Requested change.** Render two markdown deliverables per run: a team-facing internal report (analyst voice, full tables, regex-grade detail) and a client-facing report (the section shape demonstrated for Buffalo Exterminators). Both bind to the patent kit and the data-study kit at render time. Both include a Diff vs Prior Run section.

**Outcome sought.** Two well-formed markdown files: `report-team.md` and `report-client.md`. Each emits inline citation keys that resolve through `kit/patent-reference/INDEX.md`. Each renders the diff section from [10]'s output, with the explicit "baseline run, no prior data" notice on first run. The team report includes regex-grade tables; the client report follows the Buffalo shape (Executive summary, Current anchor distribution, Reference frame, Findings 1-5, Competitor benchmark, Diff vs prior run, Recommended actions, What we are not promising, Sources, Companion files).

**Why this matters now.** The renderer is the single largest deliverable in the blueprint. [13]'s validators run against its output; [14]'s promotion ships it. Without [12], the entire pipeline produces structured findings with no human-readable report.

**Constraints and exclusions.**
- Two render subroutines, one per audience. Not one with a flag.
- All inline citations resolve through the patent and data-study kits. Free-text citation strings are not allowed.
- Both reports must clear both validators in [13] independently. Skipping validation on the team report is forbidden.
- Diff section must be present in both reports. On baseline run, the explicit "baseline" notice is rendered.
- The client report's section shape matches `.spec/workspaces/seo/deliverables/buffaloexterminators.com-backlink-portfolio-report_2026-04-28.md`.

**Decision trigger.** Both consultants agree the section structure for both reports, the citation resolution mechanism, the diff rendering shape, and the no-promise / no-prescription posture. User approves before I-draft.

## Scope

In scope:

- `subroutines/report/render-team-report` — team-facing markdown.
- `subroutines/report/render-client-report` — client-facing markdown.
- Inline citation resolution through `kit/patent-reference/INDEX.md` and `kit/data-studies/INDEX.md`.

Out of scope:

- Validators ([13]).
- Promotion ([14]).
- Disavow rendering (`disavow.txt` is a separate artifact from [11]).

## Non-goals

- Do not produce HTML or PDF. Markdown only.
- Do not include percentage-target prescriptions in either report.
- Do not collapse the two render subroutines into one with a mode flag.

## Deliverables

**Team report sections** (`render-team-report`):

1. Run header (run_id, target, timestamp, input source, competitor list).
2. Bucket distribution table (target + per-competitor).
3. Cluster shape table.
4. Per-anchor classification table (full anchors, classification, evidence).
5. Surge cluster section (cluster window, anchors, severity, citation).
6. Context-fingerprint cluster section.
7. Topicality flag table (anchor, referring domain, score, severity, citation).
8. Branded share metric (ratio, gap; explicitly no prescription).
9. Service-page coverage findings.
10. Competitor benchmark table.
11. Diff vs prior run (or baseline notice).
12. Disavow candidates table with rationale per row.
13. Sources (resolved citation list; one entry per cited patent/study).
14. Companion files (paths to disavow.txt, classification CSV, etc.).

**Client report sections** (`render-client-report`, mirrors Buffalo shape):

1. Executive summary (no percentage prescriptions; pattern-risk findings only).
2. Current anchor distribution (chart-friendly numbers, no targets).
3. Reference frame (the patents and the Ahrefs study, brief, citation-bound).
4. Finding 1 (highest-severity surge or context-fingerprint pattern).
5. Finding 2 (next pattern).
6. Finding 3.
7. Finding 4.
8. Finding 5.
9. Competitor benchmark.
10. Diff vs prior run (or baseline notice).
11. Recommended actions (qualitative, not percentage targets).
12. What we are not promising (explicit caveats — no rank guarantees, no traffic guarantees).
13. Sources (resolved citation list).
14. Companion files.

**Citation resolution flow:**

```
Renderer receives finding with citation_keys: ["us-8577893"].
Renderer reads kit/patent-reference/INDEX.md.
INDEX maps "us-8577893" → kit/patent-reference/us-8577893.md.
Renderer reads us-8577893.md, extracts citation_string and caveat.
Renderer emits inline citation: "(US 8,577,893 — Ranking based on reference contexts)"
Renderer accumulates the citation in a Sources section at the bottom.
```

If a citation_key fails to resolve, the renderer emits a placeholder and logs the failure; [13]'s source-citation-check validator hard-fails on the placeholder.

**Diff rendering:**

```
If diff.baseline == true:
  Render: "## Diff vs Prior Run\n\nBaseline run. No prior data to compare against."
Else:
  Render diff sections per dimension:
    - Bucket distribution shifts (delta with arrows or signed numbers)
    - Cluster shape changes
    - Surge clusters (new / persisting / resolved)
    - Brand share delta
    - Toxic tail set diff
    - Service-page coverage transitions
```

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `.spec/workspaces/seo/deliverables/buffaloexterminators.com-backlink-portfolio-report_2026-04-28.md` (canonical client report shape).
- `kit/patent-reference/INDEX.md` ([02]).
- `kit/data-studies/INDEX.md` ([02]).

## Findings (initial)

- The Buffalo report is the authoritative shape reference for the client report. Read it carefully and mirror section structure.
- The team report has no public reference; build it from the seed's enumerated tables and what an analyst would want to spot-check.
- Citation resolution at render time is the only correctness mechanism for the patent kit — if the renderer pre-resolves citation strings, the kit becomes optional decoration.

## Decision framing

Three real decisions:

1. **Two subroutines or one with mode flag?** Two. Client and team voices diverge enough that flag-based dispatch produces tangled code. The seed mandates two outputs; two subroutines is the cleanest expression.

2. **How does the client report select which findings to surface as the five?** Recommend: highest-severity findings ordered by severity (critical, high, medium), tie-broken by detector_id alphabetically. The renderer documents this rule. If fewer than five findings exist, the report has fewer than five.

3. **What's a "Recommended action"?** Pattern-risk-driven, not percentage-driven. Recommend recommendations come from `recommendation_seed` strings produced by [09] (coverage) and pre-computed in [07]'s `surface_observations` and [08]'s findings. The renderer composes them; it does not invent them.

## Detailed checklist

**Workstream A — Team renderer.**
- [ ] `subroutines/report/render-team-report/SUBROUTINE.md` — section list, table shapes, citation resolution.
- [ ] Per-anchor classification table includes audit fields (`bucket_evidence`, `bucket_confidence`).

**Workstream B — Client renderer.**
- [ ] `subroutines/report/render-client-report/SUBROUTINE.md` — section list mirrors Buffalo shape.
- [ ] Five-findings selection rule documented.
- [ ] No percentage prescriptions in any section.

**Workstream C — Citation resolution.**
- [ ] Document the resolution flow in both subroutines.
- [ ] Sources section auto-generated from cited keys.
- [ ] Placeholder + log on resolution miss; do not silently skip.

**Workstream D — Diff rendering.**
- [ ] Both renderers consume [10]'s RunDiff JSON.
- [ ] Baseline sentinel produces explicit notice.
- [ ] Per-dimension rendering shape consistent across reports.

**Workstream E — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register both renderers.

**Workstream F — Verification.**
- [ ] Run both renderers against fixture data + [05] through [11] outputs. Both reports produced.
- [ ] Inline citations resolved correctly.
- [ ] Sources section auto-built.
- [ ] Diff section renders baseline notice on first run; populated diff on simulated second run.
- [ ] Client report has zero percentage-prescription strings (verify with grep for "%").
- [ ] Client report's section shape matches Buffalo report shape line-by-line.

## Acceptance criteria

This sub-issue lands when:

1. Two render subroutines exist and are registered.
2. Both produce well-formed markdown files at expected paths.
3. Inline citations resolve through the patent + data-study kits.
4. Diff section present in both reports; baseline notice on first run.
5. No percentage prescriptions in client report.
6. Sources section auto-built from cited keys.
7. Client report shape matches Buffalo reference.

## Done means

The blueprint produces both reports automatically when its analysis phase completes. [13]'s validators have target files to validate. [14]'s promotion has files to promote.

## Addendum log

- 2026-05-03: Cross-reference back-edit from [10] backlink-audit-diff-pass. Renderers import the `RunDiff` schema contract from `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md` and check `baseline` before rendering per-dimension details.
- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference back-edit from new sub-issue [15] backlink-audit-link-grading. Team renderer adds a "Per-link toxicity audit (Ahrefs vendor signals)" section: distribution table by grade tier, SS-bucket histogram, per-grade evidence tables for high and critical tiers, explicit sponsored/UGC subset table for analyst spot-checking. Client renderer adds a brief "Link quality reference frame" paragraph stating counts per grade tier with inline citation to ahrefs-ss-spec; no percentage prescriptions. Citation resolution flow extends to `kit/ahrefs-signal-reference/INDEX.md` alongside the patent and data-study kits. Sources section deduplicates across all three kits.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. Three additions: (1) Team renderer adds a "Toxic-link audit (4-tier classification)" section: distribution table by Tier 0/1/2/3, evidence sub-tables per tier (Tier 3 first, then Tier 1, then Tier 2 — Tier 0 omitted from evidence per analyst-needs analysis), per-row patent citation_keys resolved at render time. The Ahrefs vendor-signals section ([15]) and this 4-tier section coexist — they serve different purposes (vendor signals vs anchor-pattern classification) and the team report shows both with explicit labels so the analyst sees how they corroborate or diverge. (2) Client renderer's Recommended Actions section references the disavow strategy: explicitly states whether a disavow file was produced, summarises which signals contributed (anchor-pattern toxicity, Ahrefs SS, topicality), and cites the rule provenance through `kit/disavow-rules/`. No percentage prescriptions; the section is qualitative. (3) Citation resolution flow extends to `kit/toxicity-rules/INDEX.md` (tier definitions with patent bindings) and `kit/spam-signals/INDEX.md` (site-agnostic spam signal references). Sources section deduplicates across all five kits (patent-reference, data-studies, ahrefs-signal-reference, toxicity-rules, spam-signals). When [04]'s `manifest.disavow_justification.status != "justified"`, both renderers prepend an explicit caveat banner to the disavow-related sections.
