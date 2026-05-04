# Implementation Plan â€” 12 backlink-audit-report-render

## Inherited Intent Snapshot

**Requested change.** Render two markdown deliverables per run: a team-facing internal report (analyst voice, full tables) and a client-facing report (Buffalo shape, qualitative). Both bind to every kit at render time. Both include a Diff vs Prior Run section.

**Execution outcome sought.** Two flat `.md` renderer subroutines at `subroutines/report/render-team-report.md` and `subroutines/report/render-client-report.md`, registered in `SKILL.md` via `meta-update-skill-subroutines`. Two new shared library contracts at `libraries/citation-resolver-contract.md` and `libraries/caveat-banner-contract.md`. Diff rendering consumes the existing `libraries/run-diff-contract.md`. The `kit/disavow-rules/INDEX.md` gains a NEW additive `## Citation resolver entries` section that carries a `disavow-justification-stance` row, leaving the existing `| file | purpose |` table and "Runtime contract" section untouched. Verification fixtures exercise the five render-time hard-fail cases, the always-five Finding shape, the [15]/[16] coexistence, and the empty-toxicity adaptation. When live `kit/ahrefs-signal-reference/`, `kit/toxicity-rules/`, and `kit/spam-signals/` directories do not exist (still true in this worktree), the resolver verifies against fixture-local mock kits under `kit/fixtures/render-*/<case>/mock-kits/`; live six-kit verification is explicitly deferred to post-[15]/[16] integration smoke.

**Why this implementation matters now.** [13]'s validators run against this output; [14]'s promotion ships it. Without [12], the entire pipeline produces structured findings with no human-readable report.

**Constraints and exclusions.**
- Two renderer subroutines, one per audience. Not one with a flag.
- All inline citations resolve through the six kit indexes (live where available; fixture-local mock indexes otherwise). Free-text citation strings are not allowed.
- Both reports must clear both validators in [13] independently.
- Diff section must be present in both reports. On baseline run, the explicit baseline notice renders.
- Client section sequence is encoded directly in this plan. The Buffalo deliverable is non-blocking corroboration if later restored.
- Renderer is a pure composition layer. It does not classify, cluster, score, select disavow candidates, discover competitors, or invent recommendations.
- Render-time hard-fail on the five citation inconsistency cases. No half-broken artifact lands on disk.
- [12] never creates the live `kit/ahrefs-signal-reference/`, `kit/toxicity-rules/`, or `kit/spam-signals/` directories. Those land with [15]/[16].
- [12] never adds a new `report` value to `SKILL.md`'s `inputs.required[scope].values` enum. Renderers reach the dispatcher as ordinary `report/...` subroutine targets via explicit `handoff.subroutines` under `scope: analysis`.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: reuse the existing `libraries/` precedent (`run-diff-contract.md`) for new shared contracts; reuse the flat `.md` `subroutines/<partition>/<name>.md` convention; reuse the existing `meta-update-skill-subroutines` registration tool; reuse the existing `gsc-disavow-help-2026-05-03` source-id from `kit/disavow-rules/sources-considered.md` for the disavow-justification-stance citation rather than introducing a parallel source trail; do not add a fresh `_shared/` partition or alternate library-shape pattern; do not add a `partition` field to renderer frontmatter (live siblings do not carry it).

**Execution trigger.** User has approved the planning synthesis and the implementation synthesis. Implementation synthesis recorded; advance from `I-draft-` to `I-synth-` and on user approval to `I-ready-`, then run implement-issue.

## Implementation scope

In scope:

- Create `subroutines/report/render-team-report.md` (flat `.md`, frontmatter pinned to the live sibling shape).
- Create `subroutines/report/render-client-report.md` (same shape).
- Create `libraries/citation-resolver-contract.md`.
- Create `libraries/caveat-banner-contract.md`.
- Add a NEW additive `## Citation resolver entries` section to `kit/disavow-rules/INDEX.md` with explicit columns `| citation_key | citation_string | file | required_caveat_field |`. Add `disavow-justification-stance` as the first row. Leave the existing `| file | purpose |` table and "Runtime contract" section untouched.
- Create `kit/disavow-rules/disavow-justification-stance.md` with frontmatter mirroring `rules-adopted.md`, a `## Citation string` section, an `## External source caveats` section sourced from `gsc-disavow-help-2026-05-03` (the existing source-id in `sources-considered.md`), and a `## Trigger semantics` section that documents the framework's `prep/justification-gate` closed enum (`manual-action`, `known-pbn-history`, `coordinated-negative-seo-surge`, `none`) â€” explicitly NOT presented as caveats from Google Search Central.
- Update `SKILL.md` registration table via `meta-update-skill-subroutines` with the two new renderer entries. Hand-editing `SKILL.md` is forbidden unless `meta-update-skill-subroutines` itself proves unusable, in which case the deviation is recorded in the addendum log with explicit reasoning before any hand-edit lands.
- Create fixture inputs and expected outputs under `kit/fixtures/render-team-report/` and `kit/fixtures/render-client-report/`. Each fixture case carries fixture-local mock kits at `<case>/mock-kits/` for the three absent kits (`ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`) so resolver verification can run today.
- Create verification scaffolding that exercises the hard-fail cases.

Out of scope:

- [13] validator implementation.
- [14] promotion implementation.
- Any change to upstream detector subroutines ([05]-[11], [15], [16]).
- Any change to `libraries/run-diff-contract.md` (renderer only consumes it).
- Any change to existing kit indexes other than the additive section in `kit/disavow-rules/INDEX.md`.
- Any change to `kit/disavow-rules/rules-adopted.yaml` (the machine source for `analysis/disavow-tail-build`).
- Creation of the live `kit/ahrefs-signal-reference/`, `kit/toxicity-rules/`, or `kit/spam-signals/` directories.
- Addition of a `report` value to `SKILL.md`'s scope enum.

## Non-goals

- Do not produce HTML or PDF.
- Do not introduce a folder-with-`SUBROUTINE.md` shape or a `_shared/` subroutine partition.
- Do not pre-resolve citations in detector output. Resolution is render-time only.
- Do not invent recommendations or paraphrase finding text. Compose only from upstream `recommendation_seed`, coverage findings, disavow summary, and citation-bound rule provenance.
- Do not emit unsupported percentage prescriptions in either report. Observed-run and diff percentages from analysis output are allowed.
- Do not write a known-broken markdown file. Hard-fail before final write on every citation inconsistency case.
- Do not invent a parallel Google Search Central source trail. Reuse `gsc-disavow-help-2026-05-03`.
- Do not document the `prep/justification-gate` enum values as caveats from any external source. They are framework-owned trigger semantics.

## Deliverables

### File creations

| Path | Purpose |
| --- | --- |
| `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md` | Team-renderer subroutine (16-section contract, full tables) |
| `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md` | Client-renderer subroutine (Buffalo-shape 16-section contract, always-5 Findings) |
| `.claude/skills/test-audit-backlink-portfolio/libraries/citation-resolver-contract.md` | Shared resolver contract (six kits, hard-fail cases, Sources dedup, kit-naming convention) |
| `.claude/skills/test-audit-backlink-portfolio/libraries/caveat-banner-contract.md` | Shared caveat-banner contract (citation-bound through `kit/disavow-rules/`) |
| `.claude/skills/test-audit-backlink-portfolio/kit/disavow-rules/disavow-justification-stance.md` | New stance artifact: citation_string + external-source caveats from `gsc-disavow-help-2026-05-03` + framework gate-enum trigger semantics |

### File modifications

| Path | Change |
| --- | --- |
| `.claude/skills/test-audit-backlink-portfolio/SKILL.md` | Add `report/render-team-report` and `report/render-client-report` rows to the subroutine registration table via `meta-update-skill-subroutines`. No change to the `scope` enum. |
| `.claude/skills/test-audit-backlink-portfolio/kit/disavow-rules/INDEX.md` | Add a NEW additive `## Citation resolver entries` section with columns `\| citation_key \| citation_string \| file \| required_caveat_field \|`. Add `disavow-justification-stance` row pointing at the new provenance file. Leave the existing `\| file \| purpose \|` table and "Runtime contract" section untouched. |

### Files explicitly NOT modified

| Path | Reason |
| --- | --- |
| `.claude/skills/test-audit-backlink-portfolio/kit/disavow-rules/rules-adopted.yaml` | Machine contract for `analysis/disavow-tail-build`. Untouchable. |
| `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md` | Renderer consumes it; contract unchanged. |
| `.claude/skills/test-audit-backlink-portfolio/SKILL.md` `inputs.required[scope].values` | No `report` scope is added. |
| Any `subroutines/analysis/*.md`, `subroutines/prep/*.md`, `subroutines/data/*.md`, `subroutines/phases/*.md` | Upstream detector and dispatch subroutines remain unchanged. |

### Fixture creations

Under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/`:

- `render-team-report/01-baseline-clean/` â€” first-run, no prior, zero toxicity.
- `render-team-report/02-populated-second-run/` â€” populated diff, full toxicity.
- `render-team-report/03-justification-override/` â€” `manifest.disavow_justification.status = "unjustified-with-override"`; banner expected.
- `render-team-report/04-citation-miss/` â€” finding with unknown `citation_key`; renderer must hard-fail before write.
- `render-team-report/05-duplicate-key/` â€” same key in two kits; collision diagnostic expected.
- `render-team-report/06-missing-file/` â€” index row points to a missing file; hard-fail expected.
- `render-team-report/07-string-mismatch/` â€” file's `citation_string` differs from index row; hard-fail expected.
- `render-team-report/08-missing-caveat/` â€” file lacks required caveat field; hard-fail expected.
- Mirrored set under `render-client-report/` for the same eight cases.

Each case folder includes a `mock-kits/` subdirectory with three minimal index files: `mock-kits/ahrefs-signal-reference/INDEX.md`, `mock-kits/toxicity-rules/INDEX.md`, and `mock-kits/spam-signals/INDEX.md`. Each mock index is shaped identically to `kit/patent-reference/INDEX.md` (resolver-table columns) and contains exactly the citation_keys the case's input fixture references. The resolver verification phase reads these mock kits when the live ones are absent. Mock kits never sit at `kit/<namespace>/` â€” only inside the fixture corpus.

### Frontmatter convention (pinned to live siblings)

Renderer frontmatter mirrors `subroutines/analysis/diff-vs-prior-run.md`, `subroutines/analysis/disavow-tail-build.md`, and `subroutines/prep/justification-gate.md` exactly. The fields are:

```yaml
---
name: "report/render-team-report"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "report"
description: |
  Render the team-facing markdown report with full tables, both [15] and
  [16] sections, the Diff vs Prior Run section, and the conditional
  disavow-justification caveat banner. All inline citations resolve at
  render time through the six-kit citation-resolver contract.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Per-run manifest containing site_slug, disavow_summary, disavow_justification."
    - key: "run_artifacts"
      type: "RunArtifacts"
      description: "Current run's findings.json, classification.csv, cluster.csv, etc."
    - key: "run_diff"
      type: "RunDiff"
      description: "Diff value from analysis/diff-vs-prior-run."
    - key: "link_grade_summary"
      type: "LinkGradeSummary"
      description: "[15] vendor-signal grade summary."
    - key: "link_grade_findings"
      type: "LinkGradeFinding[]"
      description: "[15] normalized vendor-signal findings."
    - key: "toxic_links_csv"
      type: "path"
      description: "[16] raw/toxic-links.csv."
    - key: "toxic_links_summary"
      type: "ToxicLinkSummary"
      description: "[16] tier summary."
    - key: "patent_findings"
      type: "PatentFinding[]"
      description: "[08] patent-source-topicality findings."
    - key: "coverage_findings"
      type: "CoverageFinding[]"
      description: "[09] service-page-coverage findings."
    - key: "competitor_benchmark"
      type: "CompetitorBenchmark"
      description: "[07] competitor benchmark."
    - key: "disavow_summary"
      type: "DisavowSummary"
      description: "[11] per-run disavow summary."
outputs_written:
  - path: "seo/<site-slug>/backlink-pulls/<run_id>/report-team.md"
    type: "MarkdownReport"
outputs:
  - key: "report_team_path"
    type: "path"
    description: "Resolved path to the written team report."
---
```

The client renderer mirrors this shape with `name: "report/render-client-report"`, the same inputs, `outputs_written.path` set to `report-client.md`, and `outputs.key` set to `report_client_path`. No `partition` field. No additional fields beyond what the live siblings carry. The implementation phase reads the three siblings byte-for-byte and copies the field set; deviation is forbidden.

## Risks

1. **Frontmatter drift.** New subroutines that don't match the sibling frontmatter convention (`name`, `parent_skill`, `version`, `subroutine_kind`, `description`, `inputs`, `outputs_written`, `outputs` â€” no `partition`) won't be discovered or registered. Mitigation: Phase 1 reads the three siblings byte-for-byte; Phase 6a parses the new frontmatter against that exact shape; deviation halts the implementation.

2. **`meta-update-skill-subroutines` mis-registration or unavailability.** If the registration table format has implicit ordering, partition grouping, or column assumptions, an unaware edit can break dispatch. The meta-skill itself may also surface unforeseen failure modes. Mitigation: invoke `meta-update-skill-subroutines` first; review the diff before commit; if the meta-skill proves unusable, record the unusability evidence in the addendum log and only then hand-edit `SKILL.md` while preserving the documented partition grouping (`analysis/...` then `data/...` then `phases/...` then `prep/...`, alphabetical within partition; `report/...` slots after `prep/...`).

3. **`kit/disavow-rules/INDEX.md` modification breaks `analysis/disavow-tail-build`.** Verified: `disavow-tail-build.md` consumes `rules-adopted.yaml` directly, NOT the markdown INDEX. So the new additive `## Citation resolver entries` section is safe by construction. Mitigation: Phase 1 re-confirms `disavow-tail-build`'s input contract still names `rules-adopted.yaml`; the new section is purely additive; the existing `| file | purpose |` table and "Runtime contract" section remain byte-identical.

4. **Citation resolver re-implemented per renderer despite the shared contract.** The contract document doesn't enforce shared code. Mitigation: the contract specifies inputs, outputs, error shape, dedup behavior; both renderers' verification fixtures exercise the same cases; cross-check that the rendered Sources sections are byte-identical for shared inputs.

5. **Hard-fail diagnostic insufficient.** A failure that only says `citation key not found` doesn't help the analyst find the source. Mitigation: structured `RenderError` with all six fields (`case`, `citation_key`, `kits_searched`, `source`, `target_report`, `detail`); fixtures 04-08 assert the diagnostic shape verbatim.

6. **Markdown table escaping under-specified.** Pipe characters in anchor text are the well-known case; embedded backticks and newlines also break tables. Mitigation: explicit escape rules documented in each renderer's body and a fixture row that exercises all three.

7. **[15]/[16] section labeling drift.** A future maintainer renames "Per-link toxicity audit (Ahrefs vendor signals)" to "Toxicity (vendor)" and accidentally aligns it to the [16] tier vocabulary. Mitigation: subroutine documentation forbids merge and pins the section titles; verification fixture asserts both vocabularies are present (`clean/low/medium/high/critical/ungraded` for [15]; `Tier 0/1/2/3` for [16]).

8. **Fixture drift from real upstream output.** Hand-built fixtures may diverge from what [05]-[11], [15], [16] actually produce. Mitigation: fixture inputs are minimal but include the exact field names/types from the upstream subroutine output contracts; review with the upstream contracts before commit.

9. **Empty-toxicity edge case missed.** When `manifest.disavow_summary.per_domain_count == 0`, both Recommended Actions and the team Disavow Candidates table must adapt. Easy to forget one. Mitigation: explicit fixture; explicit verification step asserts the fixed line on both reports.

10. **Buffalo file later restored with conflicting shape.** If `.spec/workspaces/seo/deliverables/buffaloexterminators.com-backlink-portfolio-report_2026-04-28.md` reappears with a different sequence, the canonical-sequence-in-plan and the file may diverge. Mitigation: verification step is "if the Buffalo file exists, log a diff and flag for review; do not block on it." The canonical sequence in this plan remains authoritative.

11. **Mock kits drift from live [15]/[16] contracts.** Hand-built mock kit indexes in fixture-local `mock-kits/` folders may diverge from what [15]/[16] actually emit when those issues land. Mitigation: mock kit indexes carry `<!-- TODO: replace with live kit when [15]/[16] land -->` headers; the post-[15]/[16] integration smoke (cross-issue handoff to [15]/[16]) is the source of truth for live-kit verification; any drift is detected then and either refactored or accepted.

12. **`disavow-justification-stance` source-trail fragmentation.** Inventing a parallel Google Search Central retrieval would split the source trail across `sources-considered.md` (existing entry `gsc-disavow-help-2026-05-03`) and the new stance file. Mitigation: the stance file's `## External source caveats` section explicitly cites `gsc-disavow-help-2026-05-03` rather than re-recording a fresh URL + retrieval-date pair. Source-trail integrity is preserved.

13. **Conflating `prep/justification-gate` enum values with Google caveats.** Verified: `prep/justification-gate` defines a closed enum `manual-action / known-pbn-history / coordinated-negative-seo-surge / none` as framework gate semantics. Documenting these as caveats sourced from Google Search Central would be a factual misattribution. Mitigation: the stance file separates `## External source caveats` (Google Search Central, sourced through `gsc-disavow-help-2026-05-03`) from `## Trigger semantics` (framework-owned closed-enum values from `prep/justification-gate`). Reviewer Phase 7 spot-checks this separation.

## Ordered execution structure

### Phase 0 â€” Prerequisite gate (live vs mock-kit verification path)

1. Detect whether the three currently-absent kits exist:
   - `kit/ahrefs-signal-reference/INDEX.md`
   - `kit/toxicity-rules/INDEX.md`
   - `kit/spam-signals/INDEX.md`
2. If all three exist, set `RESOLVER_MODE = "live"` for Phase 6c.
3. If any are absent, set `RESOLVER_MODE = "mock"` for Phase 6c. Build fixture-local mock kits inside the fixture corpus only; do not create live kit directories.
4. Record the chosen mode in the addendum log so reviewers know which verification branch ran.
5. Confirm sibling issues [15] and [16] state. If either is past `I-ready-`, raise the question with the user before proceeding (the live state may be near-imminent).

### Phase 1 â€” Read the live skill

6. Read `subroutines/analysis/diff-vs-prior-run.md` (closest role analogue; pin the `outputs_written` + `outputs` frontmatter shape).
7. Read `subroutines/analysis/disavow-tail-build.md` (consumes `kit/disavow-rules/rules-adopted.yaml`; confirm the YAML-not-markdown machine source so the additive INDEX section is safe).
8. Read `subroutines/prep/justification-gate.md` (where `disavow_justification.status` is set; confirm the closed enum `manual-action / known-pbn-history / coordinated-negative-seo-surge / none`).
9. Read `libraries/run-diff-contract.md` (the renderer will consume it).
10. Read `libraries/patent-finding-contract.md` (sibling of citation-resolver-contract).
11. Read `kit/disavow-rules/INDEX.md`, `rules-adopted.md`, `rules-rejected.md`, `sources-considered.md`. Confirm `gsc-disavow-help-2026-05-03` is present and is the source-id to reuse.
12. Read `kit/INDEX.md` and at least one per-kit `INDEX.md` (e.g., `kit/patent-reference/INDEX.md`) to confirm the resolver-table column convention (`citation_key`, `citation_string`, `file`).
13. Read `SKILL.md` registration table and the `inputs.required[scope].values` enum (confirm no `report` value).
14. Identify the partition grouping order in `SKILL.md`'s subroutine table so the meta-skill registration preserves it.

### Phase 2 â€” Write shared library contracts

15. Create `libraries/citation-resolver-contract.md`. Sections: `## Purpose`, `## Inputs (KITS list, citation_key shape, source row reference)`, `## Resolve function (semantics, return shape)`, `## Hard-fail cases (5 cases enumerated with the structured RenderError shape)`, `## Sources section (dedup, kit grouping)`, `## Kit-naming convention table (six prefixes)`, `## Verification cases`. Six kits in declaration order: `kit/patent-reference/INDEX.md`, `kit/data-studies/INDEX.md`, `kit/ahrefs-signal-reference/INDEX.md`, `kit/toxicity-rules/INDEX.md`, `kit/spam-signals/INDEX.md`, `kit/disavow-rules/INDEX.md`. The disavow kit's resolver section is the new `## Citation resolver entries` table; the resolver iterates that section, not the existing `| file | purpose |` table.
16. Create `libraries/caveat-banner-contract.md`. Sections: `## Purpose`, `## Trigger condition`, `## Banner template`, `## Citation binding (resolves disavow-justification-stance through kit/disavow-rules/)`, `## Placement (team report: above [15]/[16] sections; client report: above Recommended Actions)`, `## Verification cases`.
17. Modify `kit/disavow-rules/INDEX.md` additively. Add a NEW `## Citation resolver entries` section with columns `| citation_key | citation_string | file | required_caveat_field |`. Add the first row pointing at `disavow-justification-stance.md`. The existing `| file | purpose |` table and "Runtime contract" section remain byte-identical.
18. Create `kit/disavow-rules/disavow-justification-stance.md`. Frontmatter mirrors `rules-adopted.md`. Body sections:
    - `## Citation string` â€” the byte-stable citation string referenced from the resolver row.
    - `## External source caveats` â€” sourced from `gsc-disavow-help-2026-05-03` (the existing source-id in `sources-considered.md`); contains Google's actual stated caveats from the disavow tool documentation.
    - `## Trigger semantics` â€” documents the framework's `prep/justification-gate` closed enum values (`manual-action`, `known-pbn-history`, `coordinated-negative-seo-surge`, `none`) as framework-owned gate semantics, NOT as caveats from Google Search Central.
    - `## Required caveat field` â€” names the field the resolver checks for hard-fail case `MISSING_CAVEAT_FIELD`.

### Phase 3 â€” Build fixtures (from contracts, before renderers)

19. Create the 8-case fixture matrix under `kit/fixtures/render-team-report/` and mirror under `kit/fixtures/render-client-report/`.
20. Each fixture case folder contains: input JSON, expected output `.md` (cases 01-03), expected `RenderError` JSON (cases 04-08), and a `mock-kits/` subdirectory with `ahrefs-signal-reference/INDEX.md`, `toxicity-rules/INDEX.md`, and `spam-signals/INDEX.md`. Each mock index is shaped identically to `kit/patent-reference/INDEX.md` and contains exactly the citation_keys the case's input fixture references.
21. Mock kits carry `<!-- TODO: replace with live kit when [15]/[16] land -->` headers so a future reviewer can quickly find the migration points.
22. Each fixture input cross-checked against the upstream subroutine output contracts ([05]-[11], [15], [16]) â€” field names and types match exactly.

### Phase 4 â€” Write renderer subroutines

23. Create `subroutines/report/render-team-report.md`. Frontmatter as pinned in the Frontmatter convention section above. Body documents the 16-section contract, table shapes, citation resolution call, caveat banner call, diff renderer call, markdown escape rules, empty-toxicity adaptation. References fixtures 01-08 in `## Verification`.
24. Create `subroutines/report/render-client-report.md`. Body documents the 16-section Buffalo-shape sequence, always-5 Finding headings with fixed non-finding line, five-findings selection rule, forbidden-prescription pattern list, citation resolution call, caveat banner call, diff renderer call, empty-toxicity adaptation. References mirrored fixtures.

### Phase 5 â€” Register in SKILL.md

25. Run `meta-update-skill-subroutines` to add `report/render-team-report` and `report/render-client-report` rows to the registration table. Preserve all existing rows. Preserve partition grouping (alphabetical within partition; `report/...` slots after `prep/...`). No `report` value is added to the `scope` enum.
26. If `meta-update-skill-subroutines` fails for any reason, halt and record the failure mode in the addendum log. A hand-edit is permitted only after the unusability is documented and only with explicit reasoning preserved.
27. Confirm the dispatcher's existing explicit-target branch (`SKILL.md` lines 158-159: "If `handoff.subroutines` is non-empty, read each `subroutines/<partition>/<name>.md` target in the supplied order, execute only those targets inline") accommodates `handoff.subroutines: ["report/render-team-report"]` under `scope: analysis`.

### Phase 6 â€” Verification (split into five named layers)

#### 6a â€” Static contract verification

28. Both renderer files exist at the live skill paths.
29. Frontmatter parses against the sibling shape (eight fields, no `partition`).
30. `SKILL.md` registration table contains both `report/render-team-report` and `report/render-client-report` rows.
31. All existing rows preserved; partition grouping intact.
32. `kit/disavow-rules/INDEX.md` has the new `## Citation resolver entries` section; existing `| file | purpose |` table and "Runtime contract" section unchanged.
33. `kit/disavow-rules/disavow-justification-stance.md` exists with frontmatter, `## Citation string`, `## External source caveats`, `## Trigger semantics`, and `## Required caveat field` sections.
34. `kit/disavow-rules/rules-adopted.yaml` and `kit/disavow-rules/sources-considered.md` are byte-identical to their pre-implementation state.

#### 6b â€” Fixture-shape verification

35. Cases 01-03 contain expected `report-*.md` output.
36. Cases 04-08 contain expected `RenderError` JSON with all six fields populated.
37. Each fixture's `mock-kits/` subdirectory contains the three mock indexes with the expected resolver-table columns.
38. Fixture input field names and types match upstream subroutine output contracts.

#### 6c â€” Resolver verification

39. If `RESOLVER_MODE == "live"`, run the resolver against the live `kit/<namespace>/INDEX.md` files for all six namespaces.
40. If `RESOLVER_MODE == "mock"`, run the resolver against fixture-local `mock-kits/` indexes for the three absent namespaces and against live indexes for `patent-reference`, `data-studies`, and `disavow-rules`.
41. Cases 01-03 produce expected markdown.
42. Cases 04-08 produce structured `RenderError` matching expected JSON.
43. Forbidden-prescription scan on every produced client report: zero hits (`should be at`, `industry standard of`, `target range`, `recommended distribution`, `ideal mix`, unsupported numeric thresholds).
44. [15]/[16] vocabulary spot-check on every team report: `clean|low|medium|high|critical|ungraded` AND `Tier 0|Tier 1|Tier 2|Tier 3` both present.
45. Client section sequence diff against canonical sequence in `planning/plan.md`: line-by-line match.
46. Markdown table safety case: anchor text containing `|`, backtick, embedded `\n` renders correctly.
47. Empty-toxicity case: `per_domain_count == 0` causes both reports to emit `No disavow candidates identified this run.`.
48. Caveat banner: present on both reports when `manifest.disavow_justification.status != "justified"`; absent on both when `== "justified"`; banner content cites `disavow-justification-stance` through `kit/disavow-rules/`.
49. If `RESOLVER_MODE == "mock"`, mark live-kit resolver verification as deferred-pending-[15]/[16] in the addendum log.

#### 6d â€” Dispatcher smoke

50. Construct an `analysis`-scope handoff with `handoff.subroutines: ["report/render-team-report"]` (or the client equivalent).
51. Confirm the dispatcher's explicit-target branch resolves `subroutines/report/render-team-report.md` and reads it.
52. If the dispatcher cannot reach the renderer through any existing scope, escalate as a blocker â€” synthesis must address this before implement-issue runs.

#### 6e â€” Hook gates

53. Run `bun run hooks:typecheck`. Must pass. If it passes with no assertions touching the new contracts, record that as observed regression coverage rather than as skipped verification.
54. Run `bun run hooks:verify`. Must pass with the same recording rule.

### Phase 7 â€” Reviewer pass

55. Single QA reviewer-agent pass per the implement-issue contract. Reviewer reads `implementation/plan.md` plus the diff and asserts:
    - Renderer paths match the live skill convention.
    - Renderer frontmatter matches the live sibling shape exactly (no `partition` field).
    - Six-kit resolver enumerated with declaration order; kit-naming convention table present.
    - Five hard-fail cases enumerated with structured `RenderError` shape (six fields).
    - Caveat banner citation-bound through `disavow-justification-stance`; reuses `gsc-disavow-help-2026-05-03` source-id.
    - `disavow-justification-stance.md` separates `## External source caveats` (Google Search Central) from `## Trigger semantics` (framework gate enum).
    - `kit/disavow-rules/INDEX.md` modification is purely additive.
    - `kit/disavow-rules/rules-adopted.yaml` is unchanged.
    - Empty-toxicity adaptation present.
    - Fixtures exercise every case with mock-kits subdirectories.
    - Registration done via `meta-update-skill-subroutines` (or unusability documented).
    - No `report` scope added to `SKILL.md` enum.
    - No live `kit/ahrefs-signal-reference/`, `kit/toxicity-rules/`, or `kit/spam-signals/` directories created.

## Review Addendum

- Last review date: 2026-05-04
- Checked by agent: Claude (check-issue re-check)
- Checker LLM: claude-opus-4-7[1m]
- Addendum authored by: Claude
- Issue state: D-merge-12-backlink-audit-report-render
- Summary: Independent re-check after Codex's C-fix repair pass. The expected report fixtures for cases 01-03 now render the full 16-section sequence on both renderers; client reports carry exactly five `### Finding N` headings with the fixed non-finding line on slot 5; markdown table escape probes for `|`, backtick, and embedded `\n` appear inline in team `Anchor Bucket Distribution` and client `Portfolio Health Snapshot` tables; per-row [15] grade vocabulary (`clean/low/medium/high/critical/ungraded`) and [16] tier vocabulary (`Tier 0/1/2/3`) render explicitly in the team toxicity tables; case 03 places the caveat banner immediately above the [15] section on team reports and immediately above `## Recommended Actions` on client reports; client `Recommended Actions` text is realistic enough to exercise the forbidden-prescription scan and carries none of the forbidden patterns. `libraries/citation-resolver-contract.md` `RenderError.source` is now `{ kind: string; id: string; source_subroutine: string }` and `target_report` is `"report-team.md" | "report-client.md"`; every expected `RenderError` fixture (sampled 04, 05, 06, 07, 08 across both renderers) carries the structured shape with `source_subroutine` correctly identifying the originating renderer. `git diff` for `SKILL.md` and `kit/disavow-rules/INDEX.md` is unchanged from the prior pass (still purely additive). `kit/disavow-rules/rules-adopted.yaml`, `libraries/run-diff-contract.md`, and existing analysis/data/phases/prep subroutines remain byte-identical. No live `kit/ahrefs-signal-reference/`, `kit/toxicity-rules/`, or `kit/spam-signals/` directories exist. `bun run hooks:typecheck` passes. `bun run hooks:verify` failure remains explicitly split to `issues/P-draft-skill-shape-enforcement-config.md`. All Fix Checklist items are checked; no new findings; issue advances to `D-merge-`.

### Fix Checklist
- [x] No issue-owned fixes required after this review.
- [x] Keep the hook verification gap explicitly dispositioned: `bun run hooks:verify` fails because `.claude/hooks/scripts/scan-skill-shape.ts` cannot find `issues/skill-shape-migration/README.md` in this worktree/main checkout. Disposition: seeded as `issues/P-draft-skill-shape-enforcement-config.md` and not treated as [12] implementation scope.
## Regression checklist

- [x] [11] `disavow-tail-build` still consumes `kit/disavow-rules/rules-adopted.yaml` correctly; the YAML and the existing `| file | purpose |` table in `INDEX.md` are unchanged; only an additive `## Citation resolver entries` section was added.
- [x] [10] `diff-vs-prior-run` still emits the `RunDiff` shape consumed by the new renderers (no schema change).
- [x] No existing subroutine in `subroutines/analysis/`, `subroutines/data/`, `subroutines/phases/`, or `subroutines/prep/` was modified.
- [x] `SKILL.md` registration table preserves all existing rows; only adds the two new renderer rows in the correct partition slot.
- [x] `SKILL.md` `inputs.required[scope].values` enum is unchanged (`[setup, pull, analysis, review]`).
- [x] `libraries/run-diff-contract.md` is unchanged.
- [x] Existing kits (`patent-reference`, `data-studies`, `humanizer-contract`, `disavow-rules`) â€” only `disavow-rules/INDEX.md` modified additively; the other live kit files are byte-identical.
- [x] No new live kit directories created at `kit/ahrefs-signal-reference/`, `kit/toxicity-rules/`, or `kit/spam-signals/`.
- [x] `kit/disavow-rules/sources-considered.md` is byte-identical to its pre-implementation state; the new stance file reuses `gsc-disavow-help-2026-05-03` rather than appending a new source row.
- [x] No new dependencies introduced beyond what the existing subroutines already use.
- [x] Bun typecheck (`bun run hooks:typecheck`) passes.
- [ ] Hook verification (`bun run hooks:verify`) passes. Current failure is explicitly dispositioned to `issues/P-draft-skill-shape-enforcement-config.md`; [12] verification uses focused contract verifier, kit smoke, dispatcher smoke, QA pass, and `bun run hooks:typecheck`.

## Rollout notes

- The renderer is contract-only at this stage; no executable code lands. Subroutine `.md` files document the procedure; the dispatcher reads them at run time.
- Fixtures can be added incrementally; the 8-case matrix per renderer is the minimum.
- Mock kits inside the fixture corpus are temporary; once [15] and [16] land their live kit directories, a follow-up pass replaces mock-kit references with live-kit reads. The `<!-- TODO -->` headers in mock kit files mark the migration points.
- After [12] lands, [13]'s implementation can verify against the same fixtures.
- After [13] lands, [14]'s promotion can ship validated reports.
- If [14] later decides a `scope: report` value is warranted, that is a [14] decision; [12] does not pre-empt it.

## Done means

- Both renderer `.md` files exist, follow the live skill convention (frontmatter pinned to the eight-field sibling shape, no `partition`), and are registered in `SKILL.md` via `meta-update-skill-subroutines` (or via documented hand-edit only if the meta-skill proved unusable).
- Both shared library contracts exist and are consumed by both renderers.
- `kit/disavow-rules/INDEX.md` has the new additive `## Citation resolver entries` section with the `disavow-justification-stance` row; the existing `| file | purpose |` table and "Runtime contract" section are unchanged.
- `kit/disavow-rules/disavow-justification-stance.md` exists with `## Citation string`, `## External source caveats` (sourced from `gsc-disavow-help-2026-05-03`), `## Trigger semantics` (framework gate enum), and `## Required caveat field` sections.
- Eight-case fixture matrix exists for both renderers, each with a `mock-kits/` subdirectory.
- All five verification layers (6a static / 6b fixture-shape / 6c resolver / 6d dispatcher smoke / 6e hook gates) pass; resolver verification ran in either live or mock mode and recorded which.
- One QA reviewer pass logged.
- Issue advances from `I-ready-` to `C-ready-` after implementation; check-issue takes over.

## Addendum log

- 2026-05-04: Independent check-issue re-check by Claude (claude-opus-4-7[1m]). Verified Codex's C-fix repair pass: re-read every expanded `expected-report-*.md` (six files: cases 01, 02, 03 per renderer) and confirmed each carries the full 16-section sequence per the renderer body, exactly five client Finding headings with the fixed non-finding line on slot 5, per-row [15] grade vocabulary and [16] tier vocabulary in team toxicity tables, and the markdown table escape probe (`pipe \| backtick ` newline<br>probe`) inline. Re-read `libraries/citation-resolver-contract.md` and confirmed `RenderError.source` is structured `{ kind, id, source_subroutine }` and `target_report` is `"report-team.md" | "report-client.md"`. Sampled five `expected-render-error.json` files (cases 04, 05, 06, 07, 08 across both renderers) and confirmed the structured shape with `source_subroutine` set to the originating renderer. Re-ran `git --no-pager diff` on `SKILL.md` and `kit/disavow-rules/INDEX.md` and confirmed both diffs remain purely additive and unchanged from the prior pass. Re-ran `bun run hooks:typecheck` (passed). The `bun run hooks:verify` failure remains the unrelated `test-scan-skill-shape.ts` tracker defect already split to `issues/P-draft-skill-shape-enforcement-config.md`. The Codex pre-written D-merge Review Addendum was replaced with this independent Claude-authored addendum so the file accurately records who did the independent contract check. No new findings; issue confirmed at `D-merge-12-backlink-audit-report-render` in both the active worktree and the main checkout.
- 2026-05-04: Clean contract review by Codex using GPT-5 Codex. Re-read the active implementation plan and repaired addendum, inspected the renderer subroutines, citation resolver contract, disavow stance file, SKILL.md diff, disavow INDEX diff, fixture matrix, and protected surfaces. Focused issue contract verifier passed for 16-section team/client success fixtures, exactly five client Finding headings, structured `RenderError` fields and kit search order, mock-kit matrix completeness, escaped markdown table probes, forbidden-prescription scan, no live absent kit directories, unchanged scope enum, and report row registration. `bun run hooks:typecheck` passed. `git --no-pager diff --exit-code` confirmed protected files/subroutines unchanged. `git --no-pager diff --check` passed. No issue-owned findings remain; issue is merge-ready. The known `bun run hooks:verify` failure remains explicitly split to `issues/P-draft-skill-shape-enforcement-config.md`.
- 2026-05-04: C-fix repair by Codex using GPT-5 Codex. Read Claude's independent check-issue audit plus Codex's prior finding, then fixed all actionable items: expanded successful expected reports for cases 01-03 across both renderers to the full promised section sequences; added rendered markdown table escaping probes for `|`, backtick, and embedded newline; gave client Recommended Actions realistic scan material without forbidden prescription phrases; placed the case 03 caveat banner in full surrounding context; updated `libraries/citation-resolver-contract.md` so `RenderError.source` is structured as `{ kind, id, source_subroutine }` and `target_report` is `"report-team.md" | "report-client.md"`; rewrote every expected `RenderError` fixture to match; updated fixture `input.json` `target_report` values to report filenames. Focused verifier passed for team/client section order, exactly five client Finding headings, structured RenderError shape, escaped table probes, and forbidden-prescription scan. L3 mock-kit shape was dispositioned as deliberate per plan wording. Issue is ready for independent check again.
- 2026-05-04: Independent check-issue pass by Claude (claude-opus-4-7[1m]). Read the canonical implementation plan, then inspected every changed file: both renderer subroutines, both library contracts, the additive `## Citation resolver entries` section in `kit/disavow-rules/INDEX.md` (verified via `git --no-pager diff`), the new `disavow-justification-stance.md`, the 16-case fixture corpus across both renderers, every per-case `mock-kits/<namespace>/INDEX.md`, sample `expected-render-error.json` payloads (cases 04 and 08), `kit/disavow-rules/rules-adopted.yaml` (byte-identical to pre-implementation), and `SKILL.md` (only the two new `report/...` rows added, scope enum unchanged). Ran `bun run hooks:typecheck` (passed) and isolated the `bun run hooks:verify` failure to `test-scan-skill-shape.ts` T-LIVE / T-LIVE-CLI cases (exit 2 with `0 violations and 0 shape findings` â€” confirmed an unrelated framework-tracker defect already split out to `issues/P-draft-skill-shape-enforcement-config.md`). Independently confirmed Codex's prior C-fix finding: the successful expected report fixtures (cases 01-03 across both renderers) render only ~4-5 of the 16 sections each renderer's body promises, so Phase 6c Â§45 (client section sequence line-by-line match against canonical sequence), Â§46 (markdown table escape case for `|`, backtick, embedded `\n`), and Â§43 (forbidden-prescription scan) cannot meaningfully run against the current expected reports. Recorded three additional low-severity drift items (L1: `RenderError.source` flat-string vs structured `{kind,id,source_subroutine}`; L2: `target_report` enum string drift; L3: mock-kit shape vs disavow-rules resolver-section shape â€” deliberate, not a defect). Issue stays at `C-fix-12-backlink-audit-report-render` until the expected reports are expanded; at that point a re-check confirms or upgrades to `D-merge-`.
- 2026-05-04: Contract review by Codex using GPT-5 Codex. Verified renderer files, frontmatter shape, `SKILL.md` report rows without a `report` scope enum, additive `kit/disavow-rules/INDEX.md` change, protected-file no-diff surfaces, absent live [15]/[16] kit directories, complete 8-case fixture folders, populated structured `RenderError` JSON, and passing `bun run hooks:typecheck`. Found one issue-owned blocker: successful expected report fixtures for cases 01-03 are skeletal and do not verify the full 16-section team/client contracts or the markdown table escaping assertion. Issue moved to `C-fix-12-backlink-audit-report-render`; `bun run hooks:verify` remains split to `issues/P-draft-skill-shape-enforcement-config.md`.
- 2026-05-04: Post-QA repair. Added kit-entry provenance frontmatter to `kit/disavow-rules/disavow-justification-stance.md`, including `source_type`, `citation_key`, byte-stable `citation_string`, `source_id: gsc-disavow-help-2026-05-03`, `required_caveat_field: external_source_caveats`, and report renderer bindings. Documented registration deviation: the repo-local `meta-update-skill-subroutines` instructions were read and its `updater/skill-table` rules were followed for the two SKILL.md rows, but there is no executable/non-native skill adapter available in this Codex session; native framework Skill invocation is also blocked by the repo's own skill-invocation guard. The resulting hand edit preserves the updater contract: existing rows remain, IDs are lexicographically ordered, both rows include `use when`, `multi-fit`, key inputs, and key outputs, and the scope enum is unchanged.
- 2026-05-04: Hook blocker disposition by Codex using GPT-5 Codex. User clarified that skill-shape enforcement should remain, but not through a required tracker under `issues/`. Created seed report `issues/P-draft-skill-shape-enforcement-config.md` for the framework-owned scanner/config ownership defect. The failed `bun run hooks:verify` gate is therefore recorded as outside [12] implementation scope; [12] remains ready for contract review with that external blocker explicitly split out.
- 2026-05-04: QA reviewer pass by Codex using GPT-5 Codex. Verified renderer frontmatter has exactly `name`, `parent_skill`, `version`, `subroutine_kind`, `description`, `inputs`, `outputs_written`, and `outputs` with no `partition`; verified both report rows are registered in `SKILL.md` and the scope enum remains `[setup, pull, analysis, review]`; verified `kit/disavow-rules/INDEX.md` changed only by adding `## Citation resolver entries`; verified `rules-adopted.yaml`, `sources-considered.md`, `libraries/run-diff-contract.md`, and existing analysis/data/phases/prep subroutines have no diff; verified no live `kit/ahrefs-signal-reference`, `kit/toxicity-rules`, or `kit/spam-signals` directories exist; verified each renderer has eight fixture cases with success markdown for 01-03, expected `RenderError` JSON for 04-08, and fixture-local mock kit indexes for the three absent namespaces. `bun run hooks:typecheck` passed. `bun run hooks:verify` failed because the live skill-shape scanner cannot find `issues/skill-shape-migration/README.md`; this hook gate remains unchecked. Findings found in this pass: `disavow-justification-stance.md` lacked required kit-entry provenance frontmatter, and the plan log did not evidence the mandated `meta-update-skill-subroutines` registration path or a documented unusability exception. Both findings were repaired in the subsequent addendum entry.
- 2026-05-04: User approved the implementation synthesis. Issue root advanced from `I-synth-12-backlink-audit-report-render` to `I-ready-12-backlink-audit-report-render` in both the active worktree and the main checkout (via `git mv` to preserve history). Implementation plan is execution-ready; next step is `implement-issue` against this brief.
- 2026-05-04: Implementation synthesis. Both consultants converged broadly; three real Codex refinements applied on top of Claude's rebuttal-conceded merged path: (1) renderer frontmatter must NOT include a `partition` field â€” live siblings use `name`, `parent_skill`, `version`, `subroutine_kind`, `description`, `inputs`, `outputs_written`, `outputs`, period; (2) the `disavow-justification-stance` citation reuses the existing `gsc-disavow-help-2026-05-03` source-id from `kit/disavow-rules/sources-considered.md` rather than introducing a parallel Google Search Central source trail; (3) `prep/justification-gate`'s closed enum values (`manual-action / known-pbn-history / coordinated-negative-seo-surge / none`) are framework-owned trigger semantics documented in a separate `## Trigger semantics` section, NOT presented as caveats from Google Search Central. One merged carve-out: `meta-update-skill-subroutines` is mandatory; if it proves unusable the deviation is recorded in the addendum log with explicit reasoning before any hand-edit lands. Convergent decisions preserved: Phase 0 prerequisite gate with mock-kits-in-fixture-corpus path, additive `## Citation resolver entries` section on `kit/disavow-rules/INDEX.md`, structured `RenderError` with six fields, no new `report` scope in `SKILL.md`, hooks always run, mock kits never sit at live `kit/<namespace>/` paths, contractsâ†’fixturesâ†’renderers ordering, read-three-siblings before write, [11]'s `rules-adopted.yaml` machine source untouchable. Phase 6 split into 6a static / 6b fixture-shape / 6c resolver / 6d dispatcher smoke / 6e hook gates.
- 2026-05-04: Implementation plan seeded from the synthesized `planning/plan.md`. Inherits the merged path (flat `.md` paths under `subroutines/report/`, six-kit resolver with render-time hard-fail on five inconsistency cases, always-5 Finding headings with fixed non-finding line, semantic prescription rule, citation-bound caveat banner through `kit/disavow-rules/`, empty-toxicity adaptation, [15]/[16] anti-merge documentation). New scope: add `disavow-justification-stance` row to `kit/disavow-rules/INDEX.md` and a referenced provenance file. New scope: 8-case fixture matrix per renderer covering baseline, populated diff, override, and the five hard-fail cases.
- 2026-04-29: Implementation plan placeholder created during issue scaffolding. To be filled after planning synthesis.
