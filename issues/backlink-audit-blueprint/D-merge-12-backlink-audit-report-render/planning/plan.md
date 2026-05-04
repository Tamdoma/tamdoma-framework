# Planning Plan — 12 backlink-audit-report-render

## User Intent Snapshot

**Requested change.** Render two markdown deliverables per run: a team-facing internal report (analyst voice, full tables, regex-grade detail) and a client-facing report (the section shape demonstrated for Buffalo Exterminators). Both bind to every kit indexed under the skill at render time. Both include a Diff vs Prior Run section.

**Outcome sought.** Two well-formed markdown files: `report-team.md` and `report-client.md`. Each emits inline citation keys that resolve through the skill's six kit indexes. Each renders the diff section from [10]'s `RunDiff` output, with the explicit baseline notice on first run. The team report includes regex-grade tables, both the Ahrefs vendor-signals section ([15]) and the patent-grounded 4-tier toxicity section ([16]). The client report follows the Buffalo shape (Executive summary, Current anchor distribution, Reference frame, Findings 1-5, Competitor benchmark, Diff vs prior run, Link quality reference frame, Recommended actions, What we are not promising, Sources, Companion files).

**Why this matters now.** The renderer is the single largest deliverable in the blueprint. [13]'s validators run against its output; [14]'s promotion ships it. Without [12], the entire pipeline produces structured findings with no human-readable report.

**Constraints and exclusions.**
- Two render subroutines, one per audience. Not one with a flag.
- All inline citations resolve through the six kit indexes. Free-text citation strings are not allowed.
- Both reports must clear both validators in [13] independently. Skipping validation on the team report is forbidden.
- Diff section must be present in both reports. On baseline run, the explicit baseline notice is rendered.
- The client report's section shape is encoded directly in this plan; the Buffalo deliverable is a non-blocking corroboration if later restored.

**Decision trigger.** Both consultants converged on the section structure for both reports, the citation resolution mechanism, the diff rendering shape, and the no-promise / no-prescription posture. User approves before I-draft.

## Scope

In scope:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md`
- `.claude/skills/test-audit-backlink-portfolio/libraries/citation-resolver-contract.md` (new shared library)
- `.claude/skills/test-audit-backlink-portfolio/libraries/caveat-banner-contract.md` (new shared library)
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` registration via `meta-update-skill-subroutines`.
- Render-time citation resolution through six kit indexes:
  - `kit/patent-reference/INDEX.md`
  - `kit/data-studies/INDEX.md`
  - `kit/ahrefs-signal-reference/INDEX.md`
  - `kit/toxicity-rules/INDEX.md`
  - `kit/spam-signals/INDEX.md`
  - `kit/disavow-rules/INDEX.md`

Out of scope:

- Validators ([13]).
- Promotion ([14]).
- Disavow rendering (`disavow.txt` is a separate artifact from [11]).
- Recomputing analysis. The renderer is a pure composition layer over already-produced structured outputs from [05] through [11], [15], and [16].

## Non-goals

- Do not produce HTML or PDF. Markdown only.
- Do not include unsupported percentage prescriptions, percentage targets, or folklore anchor distribution ranges in either report.
- Do not collapse the two render subroutines into one with a mode flag.
- Do not pre-resolve citations in detector output. Resolution is render-time only.
- Do not invent recommendations. The renderer composes from upstream `recommendation_seed` strings, coverage findings, disavow summary, and citation-bound rule provenance.

## Deliverables

### Renderer purity contract

The renderer is a pure composition layer. It consumes:

- run metadata from `manifest.json` and handoff outputs
- classified anchor summaries from [06]
- clustered anchors from [07]
- patent findings from [08]
- service-page coverage from [09]
- competitor benchmark from [07]/benchmark
- `RunDiff` from [10]
- disavow summary/files from [11]
- link-grade summary/findings from [15]
- toxic-link summary/tiers from [16]

The renderer never classifies, clusters, scores, selects disavow candidates, discovers competitors, or invents recommendations.

### Renderer file shape

Live skill convention: subroutines are flat `.md` files. Verified in this worktree: `subroutines/analysis/` contains 11 flat `.md` files (`anchor-classification.md`, `diff-vs-prior-run.md`, etc.) — no folder-with-`SUBROUTINE.md` pattern. Shared contracts live under `libraries/` (verified — `run-diff-contract.md` already lives there alongside three other contracts).

```
.claude/skills/test-audit-backlink-portfolio/
  subroutines/
    report/
      render-team-report.md
      render-client-report.md
  libraries/
    citation-resolver-contract.md   ← new
    caveat-banner-contract.md       ← new
    run-diff-contract.md            ← already exists; renderer consumes it
  SKILL.md                          ← registration table updated via meta-update-skill-subroutines
```

### Team report sections

`render-team-report.md` produces `report-team.md` with this section sequence:

1. Run header (run_id, target, timestamp, input source, competitor list).
2. Bucket distribution table (target + per-competitor).
3. Cluster shape table.
4. Per-anchor classification table (full anchors, classification, evidence, `bucket_evidence`, `bucket_confidence`).
5. Surge cluster section (cluster window, anchors, severity, citation).
6. Context-fingerprint cluster section.
7. Topicality flag table (anchor, referring domain, score, severity, citation).
8. Branded share metric (ratio, gap; explicitly no prescription).
9. Service-page coverage findings.
10. Competitor benchmark table.
11. Per-link toxicity audit (Ahrefs vendor signals) ([15]) — distribution by grade tier (`clean/low/medium/high/critical/ungraded`); SS-bucket histogram; critical-tier evidence sub-table; high-tier evidence sub-table; sponsored / UGC subset table.
12. Toxic-link audit (4-tier classification) ([16]) — distribution by `Tier 0/1/2/3`; evidence sub-tables in order Tier 3 → Tier 1 → Tier 2 (Tier 0 omitted from evidence per analyst-needs analysis); per-row patent citations resolved at render time.
13. Diff vs prior run (or baseline notice).
14. Disavow candidates table with rule provenance per row; resolves through `kit/disavow-rules/INDEX.md`.
15. Sources (resolved citation list, kit-grouped, deduplicated).
16. Companion files (paths to `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt` with explicit "NOT promoted" annotation; classification CSV; findings.json; raw CSVs).

[15] and [16] sections coexist as separately labeled sections — never merged. Their vocabularies are intentionally distinct (Ahrefs grades vs patent-grounded tiers) and the analyst needs both to spot-check corroboration vs divergence. Renderer documentation explicitly forbids the merge; verification spot-checks both vocabularies appear in the rendered fixture.

### Client report sections

`render-client-report.md` produces `report-client.md` with this exact sequence (encoded directly; the Buffalo deliverable is non-blocking corroboration if later restored at `.spec/workspaces/seo/deliverables/buffaloexterminators.com-backlink-portfolio-report_2026-04-28.md` — verified absent in this worktree):

1. Title block (`# Backlink Portfolio Audit — <Target Brand Name>`, `**Generated**: <pulled_at>`).
2. Executive summary (3-5 sentences; pattern-risk findings; no percentage prescriptions; no "industry standard" without citation).
3. Current anchor distribution (chart-friendly counts; observed-run percentages allowed; no targets).
4. Reference frame (the patents and the Ahrefs anchor study, brief; citation-bound; resolves through kits).
5. Finding 1 — `## Finding 1 — <pattern_name> [<severity>]`.
6. Finding 2.
7. Finding 3.
8. Finding 4.
9. Finding 5.
10. Competitor benchmark.
11. Diff vs prior run (baseline notice or populated diff in client-readable language).
12. Link quality reference frame ([15]) — brief paragraph stating counts per grade tier with inline citation to `ahrefs-ss-spec`; counts only.
13. Recommended actions (qualitative; composed from upstream `recommendation_seed` strings, coverage findings, and disavow summary; cites rule provenance through `kit/disavow-rules/`).
14. What we are not promising (fixed boilerplate: no rank, traffic, or penalty-resolution promises; no percentage prescriptions).
15. Sources (resolved citation list, kit-grouped, deduplicated).
16. Companion files (paths to team report, disavow files).

**Always render five Finding headings.** The client report always emits `## Finding 1` through `## Finding 5`. Empty slots emit a single fixed line: `No additional citation-bound pattern surfaced for this slot.` This preserves shape stability for [13] validators, [14] promotion, and [10]'s diff-readability ("Finding 2 changed between runs" works only if Finding 2 is always Finding 2). It does not invent findings.

**Five-findings selection rule.** Read all findings from [08] and [09]. Sort by severity (`critical=4, high=3, medium=2, low=1, info=0`), descending. Tie-break alphabetically by `detector_id`. Take top 5. Do not pad with sub-medium findings; under-populated slots get the fixed non-finding line. The selection rule is documented in `render-client-report.md` so a maintainer can predict which findings will surface.

### Citation resolver contract

Shared at `libraries/citation-resolver-contract.md`. Both renderers consume the same contract; one source of truth prevents drift. (Inline duplication across the two renderer files was considered and rejected: the resolver spans six kits with hard-fail rules, dedup logic, and Sources-section grouping — non-trivial enough that byte-aligned duplication would drift on the first edit. The `libraries/run-diff-contract.md` precedent confirms shared analytical contracts belong here.)

**Six kits, declaration order:**

```
const KITS = [
  "kit/patent-reference/INDEX.md",         // [02] patents
  "kit/data-studies/INDEX.md",             // [02] named studies
  "kit/ahrefs-signal-reference/INDEX.md",  // [15] Ahrefs vendor signals
  "kit/toxicity-rules/INDEX.md",           // [16] tier definitions with patent bindings
  "kit/spam-signals/INDEX.md",             // [16] site-agnostic spam signals
  "kit/disavow-rules/INDEX.md",            // [11] disavow rule provenance
]
```

**Kit-naming convention** (design-time prevention of citation_key collisions; defense in depth alongside runtime hard-fail):

| Kit | Key prefix |
| --- | --- |
| patent-reference | `us-...` |
| data-studies | `study-...` |
| ahrefs-signal-reference | `ahrefs-...` |
| toxicity-rules | `tier-...` |
| spam-signals | `spam-...` |
| disavow-rules | `disavow-...` |

**Render-time hard-fail flow.** The renderer hard-fails before any final write when:

1. A `citation_key` is missing from every kit index.
2. A `citation_key` appears in more than one kit index (collision; the naming convention should prevent this, but the resolver still checks).
3. An index row points to a referenced file that does not exist.
4. The referenced file's `citation_string` differs from the value stored in the index row.
5. The referenced file lacks the kit's required caveat / provenance field.

The error message names the failing key, the kits searched, the source row or finding id, and the target report name (`report-team.md` or `report-client.md`). [13]'s validator keeps placeholder-string detection (`{{UNRESOLVED CITATION: ...}}`) as a tamper / legacy guard against fixtures or edited reports — it is no longer the primary failure path. The renderer does not write half-broken artifacts to disk.

**Sources section.** Auto-built from the `citation_key` set actually cited in the report body. Deduplicated by key. Kit-grouped for readability (Patents / Studies / Ahrefs / Toxicity rules / Spam signals / Disavow rules). Citation strings are emitted exactly as stored in the kit indexes.

### Caveat banner contract

Shared at `libraries/caveat-banner-contract.md`. Both renderers consume the helper. When `manifest.disavow_justification.status != "justified"`, both reports prepend a banner block:

- **Team report placement:** above the "Per-link toxicity audit" and "Toxic-link audit" sections.
- **Client report placement:** above "Recommended actions".

**Banner content is citation-bound.** The banner does not hard-code free-text claims (e.g., "Mueller's March 2026 stance"). Instead, it cites a `disavow-justification-stance` row in `kit/disavow-rules/INDEX.md`, resolves through the same six-kit resolver, and emits the resolved citation string. If the row is missing, the resolver hard-fails per the rules above. The banner template renders run-context fields (`status`, `evidence`) and the resolved citation string side-by-side.

Verification asserts banner presence on both reports when `status != "justified"`, and absence on both reports when `status == "justified"`.

### Diff renderer contract

Both renderers consume `libraries/run-diff-contract.md` (already exists). Each renderer documents its audience-aware behavior inline — no new shared library is needed.

```
function render_diff(diff: RunDiff, audience: "team" | "client"): string {
  if (diff.baseline) return "## Diff vs Prior Run\n\nBaseline run. No prior data to compare against."
  // Build per-dimension subsections from diff fields.
  // Team verbosity: full counts, raw deltas, per-row tables.
  // Client verbosity: signed deltas in plain language, compact summary tables.
  // Both consume the same RunDiff input.
}
```

Per-dimension subsections cover bucket distribution shifts, cluster shape changes, surge clusters (new / persisting / resolved), brand share delta, toxic tail set diff, and service-page coverage transitions.

### Markdown safety

Both renderers escape pipe characters in anchor text and any other table cell value. Backtick-heavy source strings are wrapped to prevent fence breaks. Newlines in cell values are replaced with `<br>`. Documented inline in each renderer as a "table-safety" subsection.

### Empty-state handling

When `manifest.disavow_summary.per_domain_count == 0`:

- The Recommended Actions section emits the fixed line `No disavow candidates identified this run.` instead of referencing an attached disavow file.
- The Disavow Candidates table in the team report emits the fixed line `No disavow candidates identified this run.` and the table is omitted.
- Companion files still list `disavow.txt` (header-only) for traceability.

### Percentage-prescription rule

The semantic rule is "no unsupported percentage prescriptions." Allowed in both reports: observed-run percentages (e.g., "branded share: 12.4%"), diff percentages from `RunDiff` (e.g., "exact-match share rose by 7 percentage points"). Forbidden in both reports: prescription / target / folklore patterns such as `should be at`, `industry standard of`, `target range`, `recommended distribution`, `ideal mix`, and unsupported numeric thresholds.

The implementation phase MAY adopt a stricter zero-percent renderer for the client report if simplicity wins — this is an implementation choice, not a planning constraint. The durable gate is [13]'s kit-source-citation validator, which encodes the semantic rule against unsupported prescriptions.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `kit/patent-reference/INDEX.md`, `kit/data-studies/INDEX.md`, `kit/ahrefs-signal-reference/INDEX.md`, `kit/toxicity-rules/INDEX.md`, `kit/spam-signals/INDEX.md`, `kit/disavow-rules/INDEX.md` (verified — `kit/disavow-rules/INDEX.md` exists alongside `rules-adopted.md`, `rules-adopted.yaml`, `rules-rejected.md`, `sources-considered.md`).
- `libraries/run-diff-contract.md` (existing; renderer consumes).
- `subroutines/analysis/diff-vs-prior-run.md`, `subroutines/analysis/disavow-tail-build.md`, and the other 9 flat `.md` files under `subroutines/analysis/` (verified live skill convention).
- `.spec/workspaces/seo/deliverables/buffaloexterminators.com-backlink-portfolio-report_2026-04-28.md` — verified absent in this worktree. Section sequence is encoded directly in this plan; the Buffalo deliverable is non-blocking corroboration if later restored.

## Findings (judged)

- The live skill convention is flat `.md` subroutines under `subroutines/<partition>/`; shared contracts live under `libraries/`. Anything else (folder-with-SUBROUTINE.md, `_shared/` partition) would create disconnected files the dispatcher never sees.
- Citation-miss handling must be a render-time hard-fail. Writing a `{{UNRESOLVED CITATION: ...}}` placeholder produces a knowingly broken deliverable that defers the failure to [13]; the renderer has the information to halt at the source of the violation.
- The Buffalo file is a useful shape reference but cannot be the contract because it is absent in this worktree. The implementation contract must encode the canonical client section sequence directly so it does not silently depend on a missing fixture.
- Six kits, not five. The recommended-actions section cites disavow-rule provenance inline; if those keys are not in the resolver's kit set, the client report can satisfy link-quality and toxicity citations while leaving disavow advice less auditable than the rest of the report.
- Always five Finding headings in the client report. Variable section count breaks shape stability for [13] validators, [14] promotion, and [10]'s diff readability. Empty slots get a fixed non-finding line — that is honest and predictable.
- The percentage rule is semantic, not a `%` ban. Observed-run percentages and diff percentages are legitimate when sourced from run data. The forbidden surface is unsupported prescriptions / targets / folklore.
- Citation resolution at render time is the only correctness mechanism for the kits. If detectors pre-resolve, the kits become optional decoration.
- The disavow caveat banner must surface on both reports when justification is non-justified, and its content must be citation-bound through `kit/disavow-rules/` rather than free-text. Both reports are stand-alone deliverables; both must communicate override status; banner content must be auditable like every other claim in the report.
- The [15] vendor-signals section and the [16] 4-tier section coexist with explicit labels — never merged. Their vocabularies are intentionally distinct; merging would either pretend they measure the same thing or force one vocabulary onto the other.
- When toxicity is empty, the renderer adapts. Recommended Actions emits "No disavow candidates identified this run." rather than referencing a header-only disavow file.

## Judge synthesis

Both consultants converged. Claude's initial position (folder-with-SUBROUTINE.md paths, placeholder-on-miss, five-kit resolver, stop-when-fewer-findings, raw `%` grep, Buffalo as authoritative reference) was framed against the seed brief without grounding in the live skill. Codex's initial position corrected each of these against the actual repo: flat `.md` paths in `subroutines/<partition>/`, render-time hard-fail, six-kit resolver, always-five Finding headings, semantic prescription rule, Buffalo encoded directly in the contract. Claude's rebuttal conceded all six. Codex's rebuttal accepted Claude's four held points (caveat banner on both reports, kit-naming convention as design-time prevention, empty-toxicity adaptation in Recommended Actions, [15]/[16] section-collapse anti-pattern), refined the banner to be citation-bound through `kit/disavow-rules/` rather than free-text, and added markdown escaping as a renderer concern.

The merged path is what both files now describe. There is no real unresolved fork; the synthesis records the converged decisions and rewrites the brief around them.

## Decision

Approved for I-draft pending user sign-off. The implementation contract is:

1. Two flat `.md` renderer subroutines at `subroutines/report/render-team-report.md` and `subroutines/report/render-client-report.md`, registered in `SKILL.md` via `meta-update-skill-subroutines`.
2. Two new shared contracts in `libraries/`: `citation-resolver-contract.md`, `caveat-banner-contract.md`. Diff rendering consumes the existing `libraries/run-diff-contract.md`.
3. Six-kit citation resolver with render-time hard-fail on the five inconsistency cases. Kit-naming convention prevents collisions structurally; runtime hard-fail catches them if convention drifts.
4. Team report carries 16 sections including separately-labeled [15] and [16] sections with distinct vocabularies. Client report always renders five Finding headings; empty slots get a fixed non-finding line.
5. Caveat banner consumed by both renderers; content is citation-bound through `kit/disavow-rules/INDEX.md`. Banner placement: above [15]/[16] in team; above Recommended Actions in client.
6. Empty-toxicity, markdown-table-safety, and prescription-pattern rules documented as renderer concerns.

## Dependencies

- [02] kit-reference inventory: all six kit `INDEX.md` files exist with `citation_string` and `caveat` fields.
- [05]-[11] analysis subroutines emit findings with `citation_keys` (no pre-resolved strings).
- [10] `RunDiff` is the diff renderer's input contract.
- [11] disavow summary fields are stable: `disavow_summary.per_domain_count`, `disavow_justification.status`, `disavow_justification.evidence`.
- [15] emits `LinkGradeFinding[]` and `LinkGradeSummary`.
- [16] emits `toxic-links.csv` and `toxic-links-summary.json`.
- [13] validators run against rendered output; their absence does not block this issue but their schema must be reviewed before I-draft sign-off.

## Detailed checklist

**Workstream A — Team renderer.**
- [ ] Create `subroutines/report/render-team-report.md` with 16-section contract.
- [ ] Per-anchor classification table includes `bucket_evidence` and `bucket_confidence` audit fields.
- [ ] Per-link toxicity audit ([15]): grade-tier distribution table, SS-bucket histogram, critical-tier evidence sub-table, high-tier evidence sub-table, sponsored/UGC subset table.
- [ ] Toxic-link audit ([16]): Tier 0/1/2/3 distribution table, Tier 3 → Tier 1 → Tier 2 evidence sub-tables (Tier 0 omitted), per-row patent citations resolved at render time.
- [ ] [15] and [16] sections labeled distinctly with their native vocabularies; subroutine doc forbids merge; verification spot-checks both vocabularies appear.
- [ ] Disavow candidates table renders rule provenance per row through `kit/disavow-rules/`; empty-state line emitted when `per_domain_count == 0`.
- [ ] Companion files lists `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt` with "NOT promoted" annotation.
- [ ] Markdown table safety documented (pipe escaping, newline replacement, backtick wrapping).

**Workstream B — Client renderer.**
- [ ] Create `subroutines/report/render-client-report.md` with the canonical 16-section sequence encoded directly.
- [ ] Always render `## Finding 1` through `## Finding 5`; empty slots emit `No additional citation-bound pattern surfaced for this slot.`
- [ ] Five-findings selection rule documented (severity-ordered, alphabetical tie-break, no padding).
- [ ] Forbidden-prescription patterns enumerated (`should be at`, `industry standard of`, `target range`, etc.); observed-run and diff percentages allowed.
- [ ] Link quality reference frame ([15]): counts per grade tier with inline citation to `ahrefs-ss-spec`.
- [ ] Recommended Actions composes only from upstream `recommendation_seed`, coverage findings, disavow summary; cites `kit/disavow-rules/` for rule provenance; emits `No disavow candidates identified this run.` when `per_domain_count == 0`.
- [ ] "What we are not promising" is fixed boilerplate.
- [ ] Markdown table safety documented.

**Workstream C — Citation resolver.**
- [ ] Create `libraries/citation-resolver-contract.md`.
- [ ] Document six-kit declaration order and kit-naming convention.
- [ ] Document the five render-time hard-fail cases with required error context (key, kits searched, source row, target report).
- [ ] Document Sources-section dedup, kit-grouping, and citation-string preservation.
- [ ] Document `build_sources(used_keys)` contract.

**Workstream D — Caveat banner.**
- [ ] Create `libraries/caveat-banner-contract.md`.
- [ ] Document trigger condition (`manifest.disavow_justification.status != "justified"`).
- [ ] Document placements (team: above [15]/[16] sections; client: above Recommended Actions).
- [ ] Document citation-bound content (resolves `disavow-justification-stance` through `kit/disavow-rules/INDEX.md`; renders `status`, `evidence`, citation string).
- [ ] Specify the new `kit/disavow-rules/INDEX.md` row required (`disavow-justification-stance`); flag as a dependency the implementation phase verifies before I-ready.

**Workstream E — Diff renderer.**
- [ ] Both renderer files document audience-aware diff rendering (team verbose, client compact narrative).
- [ ] Both consume `libraries/run-diff-contract.md` directly; no new diff-specific library file.
- [ ] Baseline notice rendered when `RunDiff.baseline == true`.
- [ ] All six diff dimensions render in both audiences.

**Workstream F — Registration.**
- [ ] Run `meta-update-skill-subroutines` to add both renderers to `SKILL.md`'s registration table with the correct partition (`report/render-team-report`, `report/render-client-report`).

**Workstream G — Verification.**
- [ ] Both renderers run against fixture + [05]-[11], [15], [16] outputs. Both produce well-formed markdown.
- [ ] All inline citations resolve across all six kits.
- [ ] Sources section auto-built, deduplicated, kit-grouped.
- [ ] Forced missing-citation fixture: renderer hard-fails before writing the final report (no half-broken artifact on disk); error names the failing key and report.
- [ ] Forced duplicate-key fixture: renderer hard-fails with collision diagnostic.
- [ ] Forced index-row-pointing-to-missing-file fixture: renderer hard-fails.
- [ ] Forced citation-string-mismatch fixture: renderer hard-fails.
- [ ] Forced missing-caveat-field fixture: renderer hard-fails.
- [ ] Client report scanned for forbidden-prescription patterns: zero hits.
- [ ] Client report has exactly five `## Finding N` headings; empty slots carry the fixed non-finding line.
- [ ] Client section sequence matches the canonical sequence in this plan line-by-line.
- [ ] Team report carries [15]'s vendor-signals section and [16]'s 4-tier section, separately labeled, with their distinct vocabularies.
- [ ] Diff section: baseline notice on first run; populated diff on simulated second run.
- [ ] Markdown table escaping: anchor text containing pipe characters, backticks, and embedded newlines renders correctly.
- [ ] Caveat banner: present on BOTH reports when `manifest.disavow_justification.status != "justified"`; absent on both when `== "justified"`; banner content cites `disavow-justification-stance` through `kit/disavow-rules/`.
- [ ] Empty-toxicity case: when `manifest.disavow_summary.per_domain_count == 0`, both reports emit the fixed no-candidates line.
- [ ] Buffalo file restored at expected path (if and when it appears) corroborates the canonical sequence; absence of the Buffalo file does not block verification.

## Acceptance criteria

This sub-issue lands when:

1. Two flat `.md` renderer subroutines exist at the live skill paths and are registered in `SKILL.md`.
2. Both produce well-formed markdown files at `report-team.md` and `report-client.md`.
3. Citation resolution is render-time, six-kit, and hard-fails on every inconsistency case before any final write.
4. Sources section is auto-built, deduplicated, kit-grouped.
5. Diff section is present in both reports; baseline notice renders on first run.
6. Client report has exactly five Finding headings; empty slots carry the fixed non-finding line.
7. Client report has zero unsupported percentage prescriptions; observed-run and diff percentages are allowed.
8. Team report carries separately-labeled [15] and [16] sections with their distinct vocabularies.
9. Caveat banner appears on both reports when justification is non-justified, with citation-bound content.
10. Empty-toxicity adaptation emits the fixed no-candidates line.
11. Client section sequence matches the canonical sequence in this plan.

## Done means

The blueprint produces both reports automatically when its analysis phase completes. [13]'s validators have target files to validate. [14]'s promotion has files to promote. Citation correctness is enforced at the source of the violation rather than deferred. Both audiences receive structurally stable, audit-friendly markdown.

## Addendum log

- 2026-05-03: Planning synthesis. Both consultants converged on the merged path. Claude's rebuttal conceded six points (renderer paths to flat `.md` under `subroutines/<partition>/`, render-time hard-fail in place of placeholder, six-kit resolver adding `kit/disavow-rules/`, always-five Finding headings with fixed non-finding line, semantic prescription rule in place of raw `%` ban, canonical client section sequence encoded directly with Buffalo as non-blocking corroboration). Codex's rebuttal accepted Claude's four held points (caveat banner on both reports, kit-naming convention, empty-toxicity adaptation, [15]/[16] section-collapse anti-pattern), refined the banner to be citation-bound through `kit/disavow-rules/` rather than free-text Mueller text, and added markdown escaping as a renderer concern. Plan rewritten around the merged path. New dependency surfaced: `kit/disavow-rules/INDEX.md` must carry a `disavow-justification-stance` row for the caveat banner contract to resolve.
- 2026-05-03: Cross-reference back-edit from [10] backlink-audit-diff-pass. Renderers import the `RunDiff` schema contract from `libraries/run-diff-contract.md` and check `baseline` before rendering per-dimension details.
- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference back-edit from new sub-issue [15] backlink-audit-link-grading. Team renderer adds Per-link toxicity audit (Ahrefs vendor signals) section; client renderer adds Link quality reference frame paragraph; citation resolver extends to `kit/ahrefs-signal-reference/INDEX.md`; Sources dedup spans Ahrefs kit.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. Team renderer adds Toxic-link audit (4-tier classification) section; client renderer's Recommended Actions references the disavow strategy with rule provenance; citation resolver extends to `kit/toxicity-rules/INDEX.md` and `kit/spam-signals/INDEX.md`; Sources dedup spans those kits. When `manifest.disavow_justification.status != "justified"`, both renderers prepend a caveat banner.
