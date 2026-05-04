# Position

The renderer is where every prior sub-issue's structured output becomes prose. It's also where the seed's hardest constraints converge: no percentage prescriptions, every analytical claim citation-bound, both audiences must clear both validators independently. The renderer is not the place for cleverness — it's the place for boring, predictable, audit-friendly mapping from structured findings to markdown.

I take three positions:

1. **Two subroutines, not one with a mode flag.** Client voice and team voice are different enough that a single subroutine with `if mode == "client"` branches will quickly become unreadable. Two subroutines share helper utilities (citation resolver, diff renderer, table builders) but their top-level prose generators are independent. This also makes [13]'s "both reports must clear independently" requirement more natural — each report is rendered, validated, and promoted as its own artifact.

2. **Citations resolve at render time, never earlier.** Detectors emit citation_keys; the renderer reads `kit/patent-reference/INDEX.md`, opens the patent file, and pulls the citation_string. If we let detectors pre-resolve, the kit becomes optional and the contract collapses. The Sources section at the bottom of each report is auto-built from the citation_keys cited in the body, deduplicated.

3. **The five findings in the client report are deterministic, not editorial.** Severity-ordered (critical → high → medium), tie-broken alphabetically by detector_id. Documented selection rule. This means a maintainer can predict which findings will surface for a given analysis output, and the diff in [10] can identify "Finding 2 changed between runs" rather than "the report just looks different."

4. **The Ahrefs vendor-signals audit ([15]) and the 4-tier patent-grounded classification ([16]) coexist in the team report as separate, explicitly labelled sections — never merged.** They serve different purposes (vendor signals vs anchor-pattern classification) and their vocabularies are intentionally distinct ([15] uses `clean/low/medium/high/critical/ungraded`; [16] uses `Tier 0/1/2/3`). Showing both side-by-side lets the analyst see how the two corroborate or diverge. Collapsing them into one section would either pretend they measure the same thing or force one vocabulary onto the other; neither is honest.

5. **Citation resolution extends to five kits, not one.** The renderer reads `kit/patent-reference/INDEX.md`, `kit/data-studies/INDEX.md`, `kit/ahrefs-signal-reference/INDEX.md`, `kit/toxicity-rules/INDEX.md`, and `kit/spam-signals/INDEX.md`. The Sources section deduplicates across all five. The resolver's contract is the same shape for each kit; the only thing that changes is which INDEX.md it reads first. Hard-failing on a resolution miss in any kit is the validator's job ([13] now resolves against all five).

The trap on this sub-issue is the temptation to make the renderer "smart" — adapt prose to the audience based on AI-generated paraphrasing of findings. That's exactly what produces the AI-smell prose [13] is trying to prevent. The renderer should be template-driven: structured finding → deterministic prose with deterministic citation resolution. Subjective polish is the analyst's job, post-render, on the team-facing copy only; the client report ships as the renderer produces it (subject to validator approval).

A second trap: collapsing or eliding the [15]/[16] sections "to keep the team report short." Both sections exist precisely because the analyst needs to spot-check vendor signals against patent-grounded patterns. Skipping either one means the analyst loses the ability to see when a Tier 1 anchor pattern has corroborating SS-critical evidence (high confidence the link is toxic) versus when it has only one source (lower confidence, may need analyst review).

A third trap: rendering the disavow caveat banner on only one report. When `manifest.disavow_justification.status != "justified"`, BOTH reports must surface the caveat — because both reports are stand-alone deliverables and both have to communicate the override status to whoever reads them.

# Recommended Direction

**Architecture:**

```
subroutines/report/
  render-team-report/
    SUBROUTINE.md
  render-client-report/
    SUBROUTINE.md
  _shared/
    citation-resolver.md       # shared util doc
    diff-renderer.md           # shared diff section logic
    table-builders.md          # shared bucket/cluster table logic
```

The `_shared/` folder isn't a subroutine; it's documentation of the helper functions both renderers use. The actual code/logic lives inside each subroutine but the contract is shared so behavior matches.

**Team report structure** (template-driven):

```markdown
# Team Report — Backlink Portfolio Audit
**Run**: <run_id> | **Target**: <target_url> | **Generated**: <pulled_at>
**Input source**: <input_source> | **Competitors pulled**: <count>

## Run header
| Field | Value |
| target | ... |
| ... | ... |

## Bucket distribution
[Target table + per-competitor table]

## Cluster shape
[Cluster_id → count table]

## Per-anchor classification (full table)
| Anchor text | Referring URL | Bucket | Confidence | Evidence | DR | First seen |
| ... |

## Surge cluster section
For each surge finding:
- Pattern: <pattern_name> [<severity>]
- Citation: (US 8,577,893; US 8,407,231)
- Window: <start> to <end>
- Anchors in window: <count>
- Median daily count outside window: <median>
- Surge ratio: <ratio>
- Caveat: <kit caveat>
[Anchors table]

## Context-fingerprint cluster section
[Same shape, scoped to fingerprint findings]

## Topicality flag table
| Anchor | Referring domain | Match score | DR | Severity | Citation |

## Per-link toxicity audit (Ahrefs vendor signals)   ← from [15]
[Distribution table by grade tier]
[SS-bucket histogram]
[Critical-tier evidence sub-table: link_id, source, anchor, SS, type, DR, source_traffic, rules]
[High-tier evidence sub-table]
[Sponsored / UGC subset table for analyst spot-checking]

## Toxic-link audit (4-tier classification)   ← from [16]
[Distribution table by Tier 0 / 1 / 2 / 3]
### Tier 3 — direct spam evidence
| Anchor | Referring domain | Reason | Cluster | Patent citations |
### Tier 1 — exact-match evidence
| ... |
### Tier 2 — programmatic concatenation evidence
| ... |
[Tier 0 omitted from evidence per analyst-needs analysis]
Per-row patent citation_keys resolved at render time through kit/toxicity-rules/INDEX.md.

## Branded share
- Branded count: <n> / total legitimate: <m>
- Branded share: <ratio>
- Editorial citation gap: <gap>
- Citation: (US 6,285,999)
- Note: this metric is for audit. The blueprint does not prescribe percentage targets.

## Service-page coverage findings
[Findings table]

## Competitor benchmark
[Per-competitor comparison]

## Diff vs prior run
[Either baseline notice or populated diff]

## Disavow candidates
| Domain or URL | Rule that flagged it | Citation chain | Severity |

## Sources
[Auto-built from cited keys]

## Companion files
- raw/anchors.csv
- raw/referring-domains.csv
- disavow.txt (NOT promoted; in raw folder only)
- findings.json
- ...
```

**Client report structure** (mirrors Buffalo, no percentage prescriptions):

```markdown
# Backlink Portfolio Audit — <Target Brand Name>
**Generated**: <pulled_at>

## Executive summary
[3-5 sentences. Pattern-risk findings, not percentage prescriptions.]
[No "you should be at X%" language. No "industry standard" language without citation.]

## Current anchor distribution
[Bucket counts as a chart-friendly table; no targets, no comparisons-to-ideal.]

## Reference frame
We assess this profile against:
- US 6,285,999 — Method for node ranking in a linked database (PageRank).
- US 7,603,345 — Detecting spam documents in a phrase based information retrieval system.
- US 8,407,231 — Document scoring based on link-based criteria.
- US 8,577,893 — Ranking based on reference contexts (Patterson, Haahr).
- US 10,235,423 — Ranking search results.
- Ahrefs anchor study (n = 384,614, April 3 2020).

[1-2 sentences on what these establish.]

## Finding 1 — <pattern_name> [<severity>]
[2-3 sentences. Cite the bound patent inline. Include caveat if speculative-mapping flagged.]

## Finding 2 ... 5
[Same shape]

## Competitor benchmark
[Brief table comparing target vs competitor median for buckets and key clusters.]

## Diff vs prior run
[Baseline notice OR populated diff in client-readable language.]

## Link quality reference frame   ← from [15]
[Brief paragraph: "We graded N inbound links against Ahrefs Spam Score and related vendor signals. K links scored at the critical tier; M at the high tier."]
[Inline citation to ahrefs-ss-spec; counts only, no percentage prescriptions.]

## Recommended actions
[Qualitative. Tied to coverage findings, topicality findings, and disavow strategy.]
[When a disavow file was produced: explicitly state which signals contributed —
 anchor-pattern toxicity (4-tier from [16]), Ahrefs SS critical (from [15]),
 patent-source-topicality (from [08], corroboration-required). Cite rule provenance
 through kit/disavow-rules/. Qualitative; no percentage targets.]
[When manifest.disavow_justification.status != "justified": prepend explicit
 caveat banner referencing Mueller's stance and the override.]

## What we are not promising
- We do not promise rank improvements.
- We do not promise traffic improvements.
- We do not promise penalty resolution.
- We do not prescribe percentage distributions.

## Sources
[Auto-built]

## Companion files
[Reference to where the team report lives, where the disavow file lives.]
```

**Five-findings selection rule for client report:**

```
Read all findings (from [08], [09]).
Sort by severity (critical=4, high=3, medium=2, low=1, info=0), descending.
Tie-break by detector_id alphabetically.
Take top 5.

If fewer than 5 findings have severity >= medium, include all >= medium and stop.
Don't pad with low-severity findings to reach 5.
```

**Citation resolver contract** (resolves across five kits):

```
const KITS = [
  "kit/patent-reference/INDEX.md",        // [02] patents
  "kit/data-studies/INDEX.md",            // [02] named studies
  "kit/ahrefs-signal-reference/INDEX.md", // [15] Ahrefs vendor signals
  "kit/toxicity-rules/INDEX.md",          // [16] tier definitions with patent bindings
  "kit/spam-signals/INDEX.md",            // [16] site-agnostic spam signal references
]

function resolve(citation_key: string): { citation_string: string, caveat: string|null, kit: string } | null {
  // Iterate KITS in declaration order.
  // For each INDEX.md: look up citation_key.
  // If found: open referenced file, parse frontmatter and "## Citation string" section.
  // Return citation_string, caveat (from "## Caveats" if present), and the kit it was found in.
  // If not found in any kit: return null.
}

function emit(key: string): string {
  const r = resolve(key)
  if (r === null) return "{{UNRESOLVED CITATION: " + key + "}}"   // validator will hard-fail this
  return "(" + r.citation_string + ")"
}

function build_sources(used_keys: Set<string>): string {
  // Resolve each used_key; group by kit (Patents / Studies / Ahrefs / Toxicity rules / Spam signals).
  // Dedupe by citation_key across all kits.
  // Emit one Sources section line per resolved entry, kit-grouped for readability.
}
```

**Disavow caveat-banner contract** (both reports):

```
if manifest.disavow_justification.status != "justified":
  Render a caveat banner block at the top of:
    - team report: above "Per-link toxicity audit" and "Toxic-link audit" sections
    - client report: above "Recommended actions"
  Banner content:
    "**Caveat — disavow justification.** This run's justification status is
     <status> (<evidence>). Mueller's March 2026 stance is that disavow without
     manual-action / known-PBN-history / coordinated-negative-SEO-surge evidence
     is wasted analyst time. The analyst has chosen to override; review carefully
     before submission."
```

**Diff renderer contract:**

```
function render_diff(diff: RunDiff, audience: "team" | "client"): string {
  if (diff.baseline) return "## Diff vs Prior Run\n\nBaseline run. No prior data to compare against."
  // Build per-dimension subsections.
  // Audience changes verbosity: team includes raw counts; client includes signed deltas in plain language.
  // Both use the same RunDiff input.
}
```

# Risks

- **Citation resolution miss leaving placeholder strings.** If a key fails to resolve and the placeholder ships, the report contains "{{UNRESOLVED CITATION: us-8577893}}" inline. Mitigation: [13]'s source-citation validator hard-fails on placeholder strings. The placeholder is intentional — it makes failures loud.

- **Sources section duplication.** If both detectors cite us-8577893, the Sources section should list it once. Mitigation: `build_sources` deduplicates by key; documented in the contract.

- **Client report drift from Buffalo shape.** The Buffalo report is the authoritative shape; if the renderer drifts, the validator can't catch it because shape isn't a validator concern. Mitigation: the implementation phase compares the rendered fixture client report against the Buffalo shape line-by-line and resolves any deviation.

- **Five-findings selection producing a misleading client report.** If two surge findings dominate severity, the client report's five findings might all be surges and miss a critical topicality finding. Mitigation: the selection rule could add "at least one finding from each detector_id" as a soft constraint; recommended evolution after first real-world use, but documented as TBD. For now, pure severity-ordered selection.

- **No-percentage-prescription drift.** A future maintainer adds a "branded share is below industry typical of 40%" line. Mitigation: [13]'s source-citation-check explicitly rejects percentage strings unsupported by the kit, and the kit doesn't contain percentage prescriptions. Validator catches this regression.

- **Renderer "smartness" creep.** Tempting to add prose-paraphrasing helpers that adapt finding wording. Mitigation: subroutine documentation explicitly forbids this — template-driven only. The validator in [13]'s second pass would flag AI-smell prose, but that's after the fact. Better to constrain at design time.

- **Markdown structural breakage.** A finding with code-fenced anchor text breaks the table. Mitigation: escape pipe characters in anchor_text inside markdown tables; document escape rule.

- **Sources section dedup across five kits.** A citation_key collision across two kits (the same key registered in both `patent-reference/INDEX.md` and `toxicity-rules/INDEX.md`) would cause silent dedup against the wrong source. Mitigation: kit-naming convention prevents collisions (patent kit uses `us-...`, toxicity kit uses `tier-...`, Ahrefs kit uses `ahrefs-...`, spam-signals uses `spam-...`, data-studies uses `study-...`). Resolver returns `kit` alongside `citation_string`; build_sources can detect duplicates and warn at render time.

- **[15]/[16] section collapse pressure.** Maintainers reading the team report will be tempted to merge the two into one "toxicity" section "to reduce duplication." Mitigation: subroutine documentation explicitly forbids the merge. The validator in [13] doesn't catch this directly — it's a structural-shape issue caught in the team-report-shape spot check.

- **Caveat banner missing on one report.** The justification status applies to disavow strategy, but the renderer's two subroutines render independently — easy for one to omit the banner. Mitigation: shared `_shared/caveat-banner.md` helper consumed by both renderers; both call the same function with the same justification block; tests verify banner presence on both reports when status is unjustified.

- **Recommended-actions disavow paragraph references a non-existent disavow file.** When toxicity is empty (clean baseline), `disavow.txt` is header-only; the recommended-actions paragraph should adapt rather than say "see attached disavow file." Mitigation: paragraph reads `manifest.disavow_summary.per_domain_count`; if zero, emits "No disavow candidates identified this run." instead of referencing the file.

# Simpler Alternative

One renderer with `audience: "client" | "team"` parameter. Rejected because:

- The client report has structural rules (no percentages, specific section order) that aren't relaxations of the team report; they're different.
- [13]'s "both reports must clear independently" requirement is awkward to express against a single subroutine (which finding belongs to which mode?).
- Sharing helper utilities (citation resolver, diff renderer, table builders) achieves the DRY benefit without merging top-level rendering.

A second simpler alternative: render to JSON first, then a separate markdown step. Rejected because the markdown is the deliverable; an intermediate JSON adds a structure that nothing consumes.

# Checklist

**Team renderer**
- [ ] `subroutines/report/render-team-report/SUBROUTINE.md` — full section list, table shapes.
- [ ] Per-anchor classification table includes audit fields (`bucket_evidence`, `bucket_confidence`).
- [ ] Per-link toxicity audit section ([15]): distribution table by grade tier, SS-bucket histogram, per-grade evidence sub-tables for high and critical tiers, sponsored/UGC subset for analyst spot-checking.
- [ ] Toxic-link audit section ([16]): distribution table by Tier 0/1/2/3, evidence sub-tables per tier (Tier 3 first, then Tier 1, then Tier 2 — Tier 0 omitted from evidence per analyst-needs analysis), per-row patent citation_keys resolved at render time.
- [ ] [15] vendor-signals section and [16] 4-tier section coexist with explicit labels — never merged.
- [ ] Disavow candidates table renders rule provenance per row, sourced from kit/disavow-rules/.
- [ ] Companion files section lists all three disavow files (`disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`) with explicit "NOT promoted" annotation.

**Client renderer**
- [ ] `subroutines/report/render-client-report/SUBROUTINE.md` — section list mirrors Buffalo shape.
- [ ] Five-findings selection rule documented (severity-ordered, alphabetical tie-break, no padding).
- [ ] No percentage prescription strings allowed.
- [ ] Link quality reference frame ([15]): brief paragraph stating counts per grade tier with inline citation to ahrefs-ss-spec; no percentage prescriptions.
- [ ] Recommended actions section references the disavow strategy: explicitly states whether a disavow file was produced, summarises which signals contributed (anchor-pattern toxicity, Ahrefs SS, topicality), cites kit/disavow-rules/ for rule provenance.
- [ ] When `manifest.disavow_summary.per_domain_count == 0`, recommended-actions emits "No disavow candidates identified this run." instead of referencing the file.
- [ ] "What we are not promising" section is fixed boilerplate.

**Caveat banner**
- [ ] `_shared/caveat-banner.md` documents the justification-banner contract.
- [ ] Both renderers consume the helper; banner renders on both reports when `manifest.disavow_justification.status != "justified"`.
- [ ] Banner placement: above [15]/[16] sections in team report; above Recommended actions in client report.

**Citation resolver**
- [ ] Resolver contract documented in `_shared/citation-resolver.md`.
- [ ] Resolver iterates five kits in declaration order: patent-reference → data-studies → ahrefs-signal-reference → toxicity-rules → spam-signals.
- [ ] Placeholder string emitted on resolution miss in any kit.
- [ ] Sources section deduplicated across all five kits; kit-grouped for readability.
- [ ] Kit-naming convention enforced (no key collisions across kits).

**Diff renderer**
- [ ] `_shared/diff-renderer.md` documents the audience-aware rendering.
- [ ] Baseline notice rendered on `diff.baseline == true`.
- [ ] All six diff dimensions render in both audiences.

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register both renderers.

**Verification**
- [ ] Both renderers run against fixture + [05] through [11] outputs (now including [15]'s LinkGradeFinding[]/LinkGradeSummary and [16]'s toxic-links.csv/toxic-links-summary.json).
- [ ] Both produce well-formed markdown files.
- [ ] All inline citations resolve across all five kits (patents, data studies, ahrefs-signal-reference, toxicity-rules, spam-signals).
- [ ] Sources section auto-built and deduplicated; kit-grouped.
- [ ] Client report grep'd for percentage strings: zero hits.
- [ ] Client report shape diff'd against Buffalo report: structural match (section headers in order).
- [ ] Team report carries both [15]'s vendor-signals section and [16]'s 4-tier section, separately labelled.
- [ ] Client report carries [15]'s reference-frame paragraph and recommended-actions disavow-strategy paragraph.
- [ ] Diff section: baseline notice on first run; populated diff on simulated second run.
- [ ] Markdown table escaping: anchor text containing pipe characters renders correctly.
- [ ] Caveat banner: when `manifest.disavow_justification.status != "justified"`, banner appears on BOTH reports at the documented placements.
- [ ] Empty-toxicity case: when `manifest.disavow_summary.per_domain_count == 0`, recommended-actions emits the explicit no-candidates message.

**Sign-off prerequisites**
- [ ] Both consultants agree the section structure for both reports (including the [15]/[16] coexistence).
- [ ] Both consultants agree the five-findings selection rule.
- [ ] Both consultants agree the five-kit citation resolution contract.
- [ ] Both consultants agree the caveat-banner contract on both reports.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Codex's independent position is sharper than mine on six points and softer on four. I concede the six. I hold on the four. I respond only to Codex's independent position; Codex's owned rebuttal addendum is not in scope here.

### Where Codex is right and I am updating my position

1. **Repo paths.** My architecture diagram framed renderers as `subroutines/report/render-team-report/SUBROUTINE.md` with a sibling `_shared/` folder. The live skill uses flat files: `.claude/skills/test-audit-backlink-portfolio/subroutines/<partition>/<name>.md` (verified — `subroutines/analysis/` contains 11 flat `.md` files, no SUBROUTINE.md folders). Shared contracts live in `.claude/skills/test-audit-backlink-portfolio/libraries/` (verified — `run-diff-contract.md` already lives there, alongside `patent-finding-contract.md`, `free-text-stripping.md`, `url-normalisation.md`). Concede in full. The synthesis must rewrite the implementation contract to:
   - `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-team-report.md`
   - `.claude/skills/test-audit-backlink-portfolio/subroutines/report/render-client-report.md`
   - `.claude/skills/test-audit-backlink-portfolio/libraries/citation-resolver-contract.md` (new)
   - `.claude/skills/test-audit-backlink-portfolio/libraries/diff-renderer-contract.md` (new) — or fold into `run-diff-contract.md` as a sibling section
   - `.claude/skills/test-audit-backlink-portfolio/libraries/caveat-banner-contract.md` (new)
   - SKILL.md registration via `meta-update-skill-subroutines`
   This is not cosmetic. My phrasing would have produced disconnected files the dispatcher never sees.

2. **Render-time hard fail beats placeholder + delayed validator.** My position deferred citation-miss detection to [13]'s validator and treated `{{UNRESOLVED CITATION: <key>}}` as a deliberate failure-loud marker. Codex is right that this writes a known-invalid deliverable. The renderer has the information to know it cannot ship; deferring to [13] is artificial separation of concerns. Concede. The synthesis should specify: renderer hard-fails before the final write on (a) missing key, (b) duplicate key across kit indexes, (c) index row pointing to a missing file, (d) entry citation string differing from the index citation string, (e) entry lacking the kit's required caveat/provenance field. [13] keeps placeholder-string detection as defense in depth against tampered fixtures or legacy report text — it does not become the primary gate.

3. **Six-kit resolver, not five.** My position cited `kit/disavow-rules/` only as rule provenance for the recommended-actions section but did not include it in the resolver. That was an oversight — the recommended-actions section will cite disavow-rule keys inline, and those keys must resolve through the same contract as the other kits. Concede. Resolver iterates: patent-reference → data-studies → ahrefs-signal-reference → toxicity-rules → spam-signals → disavow-rules. Sources section dedup spans all six.

4. **Always render five Finding headings.** My position said "if fewer than five findings have severity ≥ medium, include all ≥ medium and stop." Codex is right that this lets the client report's structural shape drift with data volume, which complicates downstream validators, promotion contracts, and diff readability ([10]'s "Finding 2 changed" notion only works if Finding 2 is always Finding 2). Concede with a concrete realization: always render `## Finding 1` through `## Finding 5`. Empty slots emit a fixed line — `No additional citation-bound pattern surfaced for this slot.` — and nothing else. This honors shape stability without inventing findings.

5. **Percentage rule is semantic, not a `%` ban.** My verification step said "client report grep'd for percentage strings: zero hits." Codex is right that observed-run percentages (e.g., "branded share: 12.4%") and diff percentages (e.g., "exact-match share rose by 7 percentage points") are legitimate when sourced from run data. The rule is no unsupported percentage prescriptions. Concede. Verification should reject prescription patterns (`should be at`, `industry standard of`, `target range`, `recommended distribution`, etc.) and unsupported numeric thresholds — not raw `%`. The kit-source-citation check in [13] is the durable gate.

6. **Buffalo reference fixture is absent in this worktree.** Verified — `.spec/workspaces/seo/deliverables/` returns no files. My position treated the Buffalo report as the authoritative shape reference for the implementation phase to compare against line-by-line. Codex is right that the implementation contract cannot depend on a missing fixture. Concede. The synthesis should encode the canonical client section sequence directly in the implementation plan (which I already had in my client-report-structure block — it just needs to be promoted from "shape mirrored from Buffalo" to "this exact sequence is the contract"). If the Buffalo file is later restored, the implementation phase can spot-check against it as a non-blocking corroboration.

### Where my position holds

1. **Caveat banner contract on both reports.** Codex's position omits the disavow-justification caveat banner entirely. When `manifest.disavow_justification.status != "justified"`, both reports must surface the override caveat — because both ship as stand-alone deliverables and both must communicate the override status. The synthesis must keep this contract: a `libraries/caveat-banner-contract.md` consumed by both renderers; banner placement above the [15]/[16] sections in the team report and above Recommended Actions in the client report; verification that banner presence is conditional on justification status and appears on BOTH reports when triggered.

2. **Kit-naming convention prevents collisions.** Codex's hard-fail item (b) ("duplicate key across kit indexes") catches collisions at runtime, which is correct. But runtime catching is not a substitute for design-time prevention. The naming convention — patent kit `us-...`, toxicity kit `tier-...`, Ahrefs kit `ahrefs-...`, spam-signals kit `spam-...`, data-studies kit `study-...`, disavow-rules kit `disavow-...` — makes collisions structurally impossible. Both belong in the contract: convention prevents the failure mode; hard-fail catches the failure if convention drifts.

3. **Empty-toxicity adaptation in recommended-actions.** Codex says recommended-actions should "compose from upstream recommendation seeds, coverage findings, disavow summary, and citation-bound rule provenance." Agreed. But the empty case still needs explicit handling: when `manifest.disavow_summary.per_domain_count == 0`, the disavow paragraph should emit "No disavow candidates identified this run." instead of referencing an attached disavow file that, while present, has only a header. This is composition, not invention — it reads run state and adapts. The synthesis should keep this rule.

4. **[15]/[16] section-collapse pressure as a documented anti-pattern.** Codex's plan keeps both sections but does not document the maintainer-pressure risk that someone will try to merge them "to reduce duplication." My position flags this as a structural-shape risk that no validator catches directly. The synthesis should keep the explicit anti-merge rule in the team-renderer subroutine documentation and add a verification spot-check that both sections exist with their distinct vocabularies (`clean/low/medium/high/critical/ungraded` for [15]; `Tier 0/1/2/3` for [16]).

### One clarification on the "shared library vs. inline duplication" alternative

Codex's "Simpler Alternative" floats inline duplication of citation resolution in both renderer subroutine files. Codex does not prefer it; I do not prefer it. The synthesis should explicitly reject it because:

- The resolver contract spans six kits and includes hard-fail rules, dedup logic, and Sources-section grouping — non-trivial enough that byte-aligned duplication will drift on the first edit.
- `libraries/run-diff-contract.md` already establishes the precedent: shared analytical contracts live in `libraries/`, not duplicated across subroutines.
- One source of truth is the only way the [13] validator can assert "both reports resolved through the same contract" without reading both renderer files in full.

`libraries/citation-resolver-contract.md` is the right shape.

### Net effect on the synthesis

The synthesis (`P-synth`) should rewrite `plan.md` to:

- Rename all renderer file paths to the live skill convention (flat `.md` under `subroutines/report/`, shared contracts under `libraries/`).
- Replace the placeholder-on-miss flow with a render-time hard-fail flow covering the five inconsistency cases Codex enumerated.
- Add `kit/disavow-rules/INDEX.md` to the resolver kit list as the sixth kit; update Sources-section dedup language accordingly.
- Change the five-findings rule to "always render five headings; empty slots get a fixed non-finding line."
- Replace the verification step's `grep "%"` with a prescription-pattern check; keep the kit-source-citation check in [13] as the durable gate.
- Encode the canonical client section sequence directly in the implementation contract; treat the Buffalo file as non-blocking corroboration if later restored.
- Preserve the caveat-banner contract, kit-naming convention, empty-toxicity recommended-actions adaptation, and [15]/[16] section-collapse anti-pattern from my position.
- Explicitly reject the inline-duplication simpler alternative.

## Addendum Log

- 2026-05-03: Rebuttal addendum written against Codex's independent position. Conceded six points (renderer paths, render-time hard fail, six-kit resolver, always-five-Finding-headings, semantic percentage rule, Buffalo-fixture-absent). Held four points (caveat banner on both reports, kit-naming convention, empty-toxicity recommended-actions adaptation, [15]/[16] section-collapse anti-pattern). Verified Codex's path correction against the live skill (`subroutines/analysis/` contains 11 flat `.md` files; `libraries/` houses `run-diff-contract.md` and three other contracts). Verified Buffalo fixture absence — `.spec/workspaces/seo/deliverables/` returns no files. Did not read Codex's owned rebuttal addendum.
- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-04-29: Body propagated per QA audit. Position now carries five numbered points (added [15]/[16]-section-coexistence and five-kit citation resolution); the trap section names two additional traps (section-collapse pressure and one-report banner). Recommended Direction's team report structure now shows the "Per-link toxicity audit (Ahrefs vendor signals)" section from [15] and the "Toxic-link audit (4-tier classification)" section from [16] (Tier 3 → Tier 1 → Tier 2 evidence sub-tables; Tier 0 omitted from evidence). Client report structure gained the "Link quality reference frame" paragraph from [15] and a Recommended actions paragraph that references the disavow strategy with rule provenance. Citation resolver contract enumerates all five kits (patent-reference, data-studies, ahrefs-signal-reference, toxicity-rules, spam-signals) with kit-grouped Sources dedup. New disavow-caveat-banner contract documented as a `_shared/caveat-banner.md` helper consumed by both renderers. Risks added Sources-cross-kit-dedup, [15]/[16] section-collapse pressure, banner-missing-on-one-report, and recommended-actions-references-non-existent-disavow-file. Checklist Team renderer / Client renderer / Caveat banner / Citation resolver / Verification / Sign-off all rewritten for five-kit resolution, two new team-report sections, recommended-actions disavow paragraph, and banner contract.
