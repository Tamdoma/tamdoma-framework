# Position

The synthesized planning brief locked the four detector contracts at the right altitude — `PatentFinding` shape, kit-derived caveats, no silent fallbacks, link-first surge time series, separation of concerns against [15]/[11]/[16] — but it did not pick the file layout, the corpus-frequency definition for context fingerprinting, or the persistence boundary between detectors and the analysis-phase orchestrator that calls them. Those three decisions are what the implementation phase has to nail before code goes in.

I take five positions on how to ship the four detectors:

1. **Match the framework's flat-file subroutine convention.** The planning brief writes paths as `subroutines/analysis/patent-surge-detection/SUBROUTINE.md` — a folder with a `SUBROUTINE.md` inside. The existing framework convention, evidenced by `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md` and `analysis/anchor-cluster-keywords.md`, is one flat `<name>.md` file per subroutine, registered via the `## Subroutines` table in `SKILL.md`. The four detectors must match. The planning notation is a writing artifact, not a layout decision.

2. **Caveats should reference kit hook IDs, not inline-copy kit text.** The synthesized brief says "caveats: string[] sourced from the bound kit entries' `## Caveats` section." It explicitly leaves the door open: "The detector output can carry resolved caveat text or a kit-derived caveat key, but the source of truth must be the kit." I recommend `caveat_keys: string[]` referencing `hook_id` values like `us-8577893-rare-word-context-fingerprint`. The renderer in [12] resolves keys to caveat text at render time, the same way it resolves `citation_keys`. Inline copies drift the moment a kit entry's `## Caveats` is rewritten. Keys do not.

3. **Define the corpus precisely for `patent-context-fingerprint`.** The planning contract specifies `rare_token_corpus_frequency_max: 1e-4`, but does not define what "corpus" means. For the canonical fixture's small snippet pool (~2,500 backlinks × ~6 tokens of snippet each ≈ 15k tokens), a 1e-4 frequency cutoff means tokens appearing in zero rows — useless. The corpus must be defined per-pull (the snippets in this `BacklinkPull.links`), and the rare-token rule must be a relative count, not an absolute frequency. Recommend: a token is "rare" if it appears in fewer than `max(2, ceil(0.5% of total snippet tokens))` snippets. The fixture's context-fingerprint cluster uses repeated boilerplate text ("context-fingerprint context before N"), so per-pull rarity catches it. Real-world Ahrefs exports with thousands of unique snippets need a relative rule too.

4. **Detectors return in-memory `PatentFinding[]` — they do not persist.** Match the existing analysis subroutines (`outputs_written: []`). The analysis-phase orchestrator that runs the four detectors over target + each competitor and persists the merged finding list is not in scope for [08]. That belongs to a `phases/whole-skill-analysis.md` wiring step that some later sub-issue lands. Each [08] detector is independently invocable from the dispatcher.

5. **Determinism is a contract requirement.** `finding_id` uses an evidence-fingerprint hash, which makes individual finding identity stable. But the *order* of findings emitted by each detector also has to be deterministic so [10]'s diff produces stable output. Each detector must sort its emitted findings by `(scope, competitor_slug || "", pattern_name, finding_id)` before returning. Documented in each `SUBROUTINE.md`'s procedure.

Beyond those five, the implementation should preserve every contract decision the synthesized planning brief locked in: explicit-array evidence shape, citation_keys literal-union, link-first surge, no DR gate inside source-topicality, no anchor-text-only fallback in context fingerprint, no domain-name fallback in source topicality, branded-share severity flat at `info`, fixture `source_cluster` as test-oracle only, and competitor pulls reading their own `target_site_tokens.brand_tokens`.

# Recommended Direction

## File layout

Four flat subroutine files under the existing skill's analysis folder:

```
.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/
  patent-surge-detection.md
  patent-context-fingerprint.md
  patent-source-topicality.md
  patent-branded-share.md
```

Each follows the YAML-frontmatter + structured-markdown shape of `analysis/anchor-classification.md`. No SUBROUTINE.md inside a folder; no shared helper file in `libraries/`; no TypeScript runtime layer.

## Frontmatter template (per detector)

```yaml
---
name: "analysis/patent-<detector>"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  <one-line purpose>
inputs:
  required:
    - key: "backlink_pull"
      type: "object"
      description: "Canonical in-memory BacklinkPull from data/csv-normalise."
    - key: "clustered_anchors"
      type: "array"
      description: "ClusteredAnchorSummaryRow[] from analysis/anchor-cluster-keywords."
outputs_written: []
outputs:
  - key: "patent_findings"
    type: "array"
    description: "PatentFinding[] for this detector, sorted deterministically."
---
```

`patent-branded-share` takes `ClassifiedAnchorSummaryRow[]` instead of `ClusteredAnchorSummaryRow[]` because cluster IDs do not affect branded-share counts.

## PatentFinding contract (in each SUBROUTINE.md, identical across the four)

```typescript
interface PatentFinding {
  finding_id: string;       // sha1(detector_id|scope|(competitor_slug ?? "")|pattern_name|evidence_fingerprint)
  detector_id:
    | "patent-surge-detection"
    | "patent-context-fingerprint"
    | "patent-source-topicality"
    | "patent-branded-share";
  citation_keys: Array<
    | "us-6285999"
    | "us-7603345"
    | "us-8407231"
    | "us-8577893"
    | "us-10235423"
  >;
  caveat_keys: string[];    // hook_id values from bound kit entries' Detection-pattern hooks
  severity: "info" | "low" | "medium" | "high" | "critical";
  scope: "target" | "competitor";
  competitor_slug?: string;
  pattern_name: string;
  evidence: {
    anchor_rows: ClusteredAnchorSummaryRow[];
    referring_domain_rows: ReferringDomainRow[];
    backlink_rows: BacklinkRow[];
    metrics: Record<string, number | string>;
  };
}
```

Notes:

- `evidence_fingerprint = sha1(sorted_link_ids ++ sorted_anchor_texts ++ sorted_domain_names)`. Each component is the empty string when its row array is empty. Sorting is byte-wise lexicographic.
- `caveat_keys` references `hook_id` strings from each bound kit entry's `## Detection-pattern hooks` section (e.g. `us-8577893-rare-word-context-fingerprint`). The renderer resolves keys to caveat text by reading the kit entry's `## Caveats` section. The `[13]` validator confirms `caveat_keys` resolve.

## Per-detector procedure outlines

**`patent-surge-detection`** (citation_keys: `["us-8407231", "us-8577893"]`, caveat_keys: `["us-8407231-link-appearance-rate-shift", "us-8577893-context-count-distribution-shift"]`, both grounded):

1. Build the primary time series: prefer `BacklinkPull.links[*].first_seen_link`; if `BacklinkPull.links` is empty, use `BacklinkPull.referring_domains[*].first_seen`.
2. Compute per-day count over the last `median_lookback_days = 90`. Compute the median.
3. Slide a `window_days = 14` window across the time series. For each window where `daily_count > 2.0 × median` and the window contains at least `min_links_for_finding = 10` links, emit a finding.
4. Severity: `surge_ratio < 3.0 → low`, `[3.0, 5.0) → medium`, `[5.0, 10.0) → high`, `≥ 10.0 → critical`.
5. Evidence: the surging links go in `backlink_rows` (or `referring_domain_rows` when link-level was empty). Anchor rows for the surging links go in `anchor_rows`. Metrics: `window_start`, `window_end`, `daily_count`, `median`, `surge_ratio`.
6. Sort findings by `(scope, competitor_slug || "", pattern_name, finding_id)` before returning.

**`patent-context-fingerprint`** (citation_keys: `["us-8577893"]`, caveat_keys: `["us-8577893-rare-word-context-fingerprint"]`, grounded):

1. Filter `BacklinkPull.links` to rows where both `snippet_left` and `snippet_right` are populated. Rows missing either contribute nothing — no fallback.
2. For each retained row, tokenize `snippet_left` (last 5 tokens) + `anchor` + `snippet_right` (first 5 tokens). Lowercase, strip punctuation.
3. Compute per-pull token frequency: `freq(token) = count(rows containing token) / count(retained rows)`.
4. A token is "rare" if `freq(token) ≤ max(2 / count(retained_rows), 0.005)` (relative cutoff, not absolute 1e-4).
5. For each retained row, build its rare-token signature: the set of rare tokens in its 10-token surrounding window.
6. Cluster rows whose rare-token signatures share at least `shared_rare_token_threshold = 3` tokens.
7. Emit a finding per cluster of size `≥ min_cluster_size = 5`.
8. Severity: `[5, 10) → low`, `[10, 25) → medium`, `≥ 25 → high`.
9. Evidence: clustered links in `backlink_rows`; clustered links' anchor aggregates in `anchor_rows`; metrics: `cluster_size`, `shared_rare_tokens`, `corpus_size`.

**`patent-source-topicality`** (citation_keys: `["us-7603345", "us-10235423"]`, caveat_keys: `["us-7603345-related-phrase-topicality", "us-10235423-entity-weighted-source-fit"]`, both interpretive):

1. For each `ClusteredAnchorSummaryRow` whose `bucket === "exact-match"` and `cluster_id` is populated, derive the *anchor topic token set* from `cluster_id` plus `service_tokens` membership.
2. For each link or referring-domain row associated with that anchor, derive the *source topic token set* from `ReferringDomainRow.extra` source-text fields (e.g. site title, description) when populated, or from `BacklinkRow` source-side text fields when populated.
3. If neither source-text field is populated for a row, the row contributes nothing — no domain-name token fallback.
4. Compute `match_score = cosine_similarity(anchor_topic_tokens, source_topic_tokens)`.
5. Flag rows where `match_score < 0.2`. **No DR gate.**
6. Group flagged rows by `cluster_id`. Emit a finding per cluster of size `≥ 1`. Severity: `[1, 5) → low`, `[5, 20) → medium`, `≥ 20 → high`.
7. Evidence: flagged backlink rows in `backlink_rows`; their referring domains in `referring_domain_rows`; the flagged anchors in `anchor_rows`. Metrics: `flagged_count`, `match_score_min`, `match_score_max`.

**`patent-branded-share`** (citation_keys: `["us-6285999"]`, caveat_keys: `["us-6285999-weighted-link-score-share"]`, interpretive):

1. From `ClassifiedAnchorSummaryRow[]`, count by bucket: `branded_count`, `naked_url_count`, `exact_match_count`, `generic_count`, `spam_count`.
2. `total_legitimate = branded + naked_url + exact_match + generic` (spam excluded).
3. `branded_share = branded_count / total_legitimate` (or `0.0` when `total_legitimate === 0`).
4. `editorial_citation_gap = branded_count - (naked_url_count + exact_match_count)`.
5. **Severity is fixed at `"info"`.** No magnitude scaling.
6. Always emit exactly one finding per scope (target or competitor). `pattern_name = "branded-share-distribution"`.
7. Evidence: all `ClassifiedAnchorSummaryRow[]` go in `anchor_rows` (this detector reports the whole-portfolio distribution, not a subset). Metrics: all the counts above plus `branded_share` and `editorial_citation_gap`.
8. The detector reads `BacklinkPull.manifest.target_site_tokens.brand_tokens` from the pull it was given. Competitor pulls compute against competitor brand vocabulary.

## SKILL.md table updates

Run `meta-update-skill-subroutines` once per new subroutine, in alphabetical order:

```
analysis/patent-branded-share
analysis/patent-context-fingerprint
analysis/patent-source-topicality
analysis/patent-surge-detection
```

The skill's `## Subroutines` table absorbs four new rows. Lexicographic ordering is enforced by the meta tool; existing rows stay untouched.

## Calibration assertions (per SUBROUTINE.md `## Threshold derivation` section)

Each subroutine documents the assertion explicitly. Recommended wording:

> Calibrated against `kit/fixtures/canonical-pull/`. The seeded `source_cluster == "<cluster>"` rows fire this detector at severity `<tier>` with `evidence.metrics.<metric>` equal to `<expected>`. The seeded `source_cluster == "branded-baseline"` rows do not fire this detector. `source_cluster` is a test-oracle column on the fixture CSVs only; runtime detector code never reads it.

| Detector | Cluster fires | Expected severity | Baseline does not fire |
|---|---|---|---|
| surge | `source_cluster == "surge"` (~20 backlinks, 2026-03-15..22 window) | `medium` or `high` (depends on calibrated median) | `branded-baseline` |
| context-fingerprint | `source_cluster == "context-fingerprint"` (~30 backlinks, repeated stylized snippets) | `high` (cluster_size ≥ 25) | `branded-baseline` |
| source-topicality | `source_cluster == "off-topic"` (anchors in cooking/casino/crypto) | `low` or `medium` | `branded-baseline` (or any exact-match-on-topic) |
| branded-share | every run, severity `info` | n/a (always emits one info finding) | n/a |

## Persistence boundary

Detectors return `PatentFinding[]` to the caller. They do not write disk artifacts. The analysis-phase orchestrator (out of scope for [08], lands in a future `phases/whole-skill-analysis.md`) is responsible for collecting findings across the target + each competitor pull, persisting the merged list, and handing off to the renderer. Each [08] subroutine is independently invokable from the dispatcher; the orchestrator wiring is a sibling concern.

# Risks

- **High: corpus-frequency definition drift.** If `patent-context-fingerprint` ships with an absolute `1e-4` rule from the planning brief, it will fail to fire on the canonical fixture (corpus too small) and behave unpredictably on real pulls of varying size. The relative-cutoff rule above is the smallest correction. Mitigation: lock the exact rule in the SUBROUTINE.md `## Threshold derivation` section and exercise it in the calibration assertion. If the rule needs tuning later, the calibration assertion catches the regression in [13]'s test corpus.

- **High: caveat-text drift if we go inline-string.** The planning brief left both options open; if the implementation copies `## Caveats` text verbatim into each finding's `caveats: string[]`, every kit edit must be re-propagated through every detector emit-site, every cached run, and every diff. The `caveat_keys` approach keeps detector output stable across kit edits and matches the citation_keys flow. Mitigation: use `caveat_keys`. Cost is one extra resolution step in [12] and one extra validation in [13], both of which mirror the citation_keys flow already.

- **Medium: SUBROUTINE.md folder vs flat-file ambiguity.** If the implementer takes the planning brief's `<detector>/SUBROUTINE.md` path literally, `meta-update-skill-subroutines` may reject it (the framework's dispatcher contract enforces dispatcher-compatible paths with exactly two kebab-case segments like `analysis/patent-surge-detection`). Mitigation: implement the four as flat `<detector>.md` files; verify `meta-update-skill-subroutines` registration succeeds before continuing.

- **Medium: finding emit-order non-determinism.** Default JS map / set iteration order is insertion-dependent. If a detector iterates a Map of clusters, the finding emit order can vary between runs even though `finding_id` is stable per finding. [10]'s diff would show spurious reordering. Mitigation: every detector sorts its findings by `(scope, competitor_slug || "", pattern_name, finding_id)` before returning. Document the rule in each SUBROUTINE.md's procedure step.

- **Medium: branded-share readers may add severity scaling later.** The synthesized brief locked severity at `info`. A future contributor might read "severity is signal strength" elsewhere in the kit and patch the detector to scale by ratio. Mitigation: SUBROUTINE.md states explicitly "Severity is permanently `info` for this detector. Scaling severity by ratio reintroduces percentage prescription. Do not change without re-opening planning."

- **Medium: source-topicality match-score noise.** Cosine similarity over short token sets is noisy. Without the DR gate (which the planning brief explicitly removed), the detector may flag legitimate cross-vertical references. The synthesized brief routed corroboration to [11]/[15]/[16]. Mitigation: in this implementation, accept the noise; document in `## Risks` of the SUBROUTINE.md that the disavow builder in [11] is responsible for filtering before action.

- **Low: meta-update-skill-subroutines conditional context_loading.** The skill uses `context_loading.mode: conditional`. Adding four new subroutines may require updating `context_targets` mappings. Mitigation: pass `context_targets` explicitly to each `meta-update-skill-subroutines` invocation; the meta skill enforces this on conditional skills.

# Simpler Alternative

Ship the four detectors as documentation-only contracts, no calibration assertions, no rare-token corpus rule refinement. The `meta-update-skill-subroutines` registration goes in; each `SUBROUTINE.md` describes the procedure in prose; the calibration assertion table is deferred to [13]'s test corpus.

Rejected. The whole point of the threshold-derivation discipline (locked in the synthesized planning brief) is preventing folklore from creeping in. Without the calibration assertion landing in [08]'s SUBROUTINE.md files, [13]'s validators have no oracle to enforce. The corpus-frequency rule is also a real implementation risk — leaving it unspecified produces a detector that doesn't fire on the canonical fixture, which is a louder failure than a documentation-only ship.

A second simpler cut: ship three detectors first (surge, branded-share, source-topicality) and hold context-fingerprint until the corpus-frequency rule is tested against a richer fixture. Rejected because the four detectors share a single PatentFinding contract; defining three of four leaves the fourth's contract floating, and re-ratifying it later means re-running planning. Better to lock the corpus rule in this implementation and exercise it on the existing fixture, even if the rule needs revision later.

# Checklist

**Workstream A — Surge detector.**
- [ ] Create `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-surge-detection.md` with frontmatter, `## Purpose`, `## Required Inputs`, `## Procedure`, `## PatentFinding output`, `## Threshold derivation`, `## Verification`, `## HALT Conditions`.
- [ ] Frontmatter: `name: analysis/patent-surge-detection`, inputs `backlink_pull` + `clustered_anchors`, `outputs_written: []`, output `patent_findings: PatentFinding[]`.
- [ ] Procedure: link-first time series with domain-level fallback only when `BacklinkPull.links` is empty; sliding window 14 days; ratio threshold 2.0; min 10 links.
- [ ] Severity map per the table above.
- [ ] Citation keys: `["us-8407231", "us-8577893"]`. Caveat keys: `["us-8407231-link-appearance-rate-shift", "us-8577893-context-count-distribution-shift"]`.
- [ ] `## Threshold derivation` references `source_cluster == "surge"` cluster; documents that `source_cluster` is fixture/test-oracle only.
- [ ] Findings sorted by `(scope, competitor_slug || "", pattern_name, finding_id)` before return.
- [ ] HALT conditions: `MISSING_INPUT: backlink_pull`, `MISSING_INPUT: clustered_anchors`.

**Workstream B — Context fingerprint detector.**
- [ ] Create `subroutines/analysis/patent-context-fingerprint.md` with same skeleton.
- [ ] Procedure: filter to links with both `snippet_left` and `snippet_right` populated (no fallback); per-pull rare-token rule with relative cutoff `max(2 / count(retained), 0.005)`; cluster on `≥ 3` shared rare tokens; min cluster size 5.
- [ ] Document the corpus definition explicitly: per-pull, retained-rows-only.
- [ ] State that anchor-text-only fallback is forbidden; rows missing either snippet contribute nothing.
- [ ] Citation keys: `["us-8577893"]`. Caveat keys: `["us-8577893-rare-word-context-fingerprint"]`.
- [ ] Severity map: `[5, 10) → low`, `[10, 25) → medium`, `≥ 25 → high`.
- [ ] `## Threshold derivation` references `source_cluster == "context-fingerprint"` cluster; calibration assertion: cluster fires at `high` severity, `branded-baseline` does not fire.

**Workstream C — Source topicality detector.**
- [ ] Create `subroutines/analysis/patent-source-topicality.md` with same skeleton.
- [ ] Procedure: anchor topic from `cluster_id` + service_tokens; source topic from `ReferringDomainRow.extra` and `BacklinkRow` source-side fields when populated; cosine similarity threshold 0.2.
- [ ] Explicitly document **no DR gate** and **no domain-name token fallback**.
- [ ] Citation keys: `["us-7603345", "us-10235423"]`. Caveat keys: `["us-7603345-related-phrase-topicality", "us-10235423-entity-weighted-source-fit"]`.
- [ ] Severity map: `[1, 5) → low`, `[5, 20) → medium`, `≥ 20 → high`.
- [ ] `## Threshold derivation` references `source_cluster == "off-topic"` cluster.
- [ ] Output documented as consumable by [11]'s disavow tail builder as augmenter.

**Workstream D — Branded share detector.**
- [ ] Create `subroutines/analysis/patent-branded-share.md` with same skeleton.
- [ ] Input: `ClassifiedAnchorSummaryRow[]` (not `ClusteredAnchorSummaryRow[]`).
- [ ] Procedure: counts by bucket, ratio, editorial_citation_gap; spam excluded from `total_legitimate`.
- [ ] **Severity hard-coded to `"info"`** with explicit warning in subroutine docs against scaling.
- [ ] Always emits one finding per scope.
- [ ] Citation keys: `["us-6285999"]`. Caveat keys: `["us-6285999-weighted-link-score-share"]`.
- [ ] Reads `BacklinkPull.manifest.target_site_tokens.brand_tokens` from the pull it was given (not from any other pull).
- [ ] No statement about renderer placement (that is [12]'s decision).

**Workstream E — Shared PatentFinding contract.**
- [ ] PatentFinding TypeScript-style schema appears identically in all four SUBROUTINE.md files under a `## PatentFinding output` section.
- [ ] `finding_id` formula: `sha1(detector_id + "|" + scope + "|" + (competitor_slug ?? "") + "|" + pattern_name + "|" + evidence_fingerprint)`.
- [ ] `evidence_fingerprint` formula: `sha1(sorted_link_ids ++ "\n" ++ sorted_anchor_texts ++ "\n" ++ sorted_domain_names)`. Each component is empty string when row array is empty.
- [ ] `evidence` shape: explicit `anchor_rows`, `referring_domain_rows`, `backlink_rows` arrays plus `metrics` map. Detectors populate the arrays they used; leave others as `[]`.
- [ ] `citation_keys` typed as the literal-union of the five current kit keys.
- [ ] `caveat_keys` typed as `string[]`, populated from bound kit entries' `## Detection-pattern hooks` `hook_id` values.

**Workstream F — Competitor dispatch contract.**
- [ ] Each SUBROUTINE.md states: "This detector is a pure function over a single `BacklinkPull` plus its anchor classification. The orchestrator (out of scope for this subroutine) iterates target + each competitor and tags `scope` and `competitor_slug` on each emitted finding."
- [ ] Each SUBROUTINE.md states: "Detector reads `BacklinkPull.manifest.target_site_tokens` from the pull it was given. Audit-target tokens never leak into competitor runs."
- [ ] No orchestrator code shipped in this issue.

**Workstream G — Registration.**
- [ ] Run `meta-update-skill-subroutines` for `analysis/patent-branded-share`. Pass `context_targets` if the skill requires it.
- [ ] Run `meta-update-skill-subroutines` for `analysis/patent-context-fingerprint`.
- [ ] Run `meta-update-skill-subroutines` for `analysis/patent-source-topicality`.
- [ ] Run `meta-update-skill-subroutines` for `analysis/patent-surge-detection`.
- [ ] Verify `SKILL.md` `## Subroutines` table now contains all four rows in lexicographic order.

**Workstream H — Verification.**
- [ ] Each detector's `## Threshold derivation` section names the calibration cluster from `kit/fixtures/canonical-pull/` and the expected severity tier.
- [ ] Each detector's `## Verification` checklist includes: fires on seeded cluster, does not fire on `branded-baseline`, citation_keys all resolve through `kit/patent-reference/INDEX.md`, caveat_keys all resolve through bound kit entries, runtime code does not read `source_cluster`.
- [ ] No silent algorithm fallbacks inside any detector.
- [ ] No DR gate or vendor-quality threshold inside `patent-source-topicality`.
- [ ] Branded-share severity literally is the string `"info"` in the SUBROUTINE.md output examples. No scaling.
- [ ] Run `bun run hooks:typecheck` to confirm no schema drift was introduced (the subroutine .md files are documentation, but if any TS files reference these contracts, they must still type-check).

**Workstream I — Calibration alignment with [13].**
- [ ] Each SUBROUTINE.md `## Threshold derivation` section states the assertion in a form [13]'s test corpus can consume verbatim ("`source_cluster == "<cluster>"` rows fire this detector at severity `<tier>`").
- [ ] No new fixture files added in [08]; the existing canonical fixture's `source_cluster` labels are sufficient.

**Sign-off prerequisites.**
- [ ] Both consultants agree the file layout (flat .md), the caveat_keys vs inline-text choice, the corpus-frequency rule for context fingerprint, the persistence boundary (detectors return in-memory only), and the deterministic emit-order rule.
- [ ] User approves before execution.

## Rebuttal Addendum

Codex and I converged on most of the implementation-phase decisions: flat-file subroutine layout (the same path correction I called out), no runtime TypeScript helpers, no fixture rewrites, no orchestrator code in [08], strict no-fallback and no-DR-gate enforcement, branded-share severity fixed at `info`, kit-as-authority for citation/caveat resolution, and `source_cluster` as fixture-only. Both of us also agreed the scaffold `implementation/plan.md` must be rewritten before execution — synthesis can't ship the placeholder.

Four substantive deltas remain, plus one scope refinement Codex added that I should adopt.

**1. Concede: ship a shared `PatentFinding` library file.** Codex's recommendation 3 — put the contract in `libraries/patent-finding-contract.md` and reference it from each detector — is the right move, and I should have proposed it. The framework already has this exact pattern: `SKILL.md` declares `libraries/free-text-stripping.md` and `libraries/url-normalisation.md` as shared rule libraries, and `analysis/anchor-classification.md` references the former in its `## Library Invocation Contract` section. The existing libraries are procedural (rules for how to compute), not type-definition, but the gap is small: a contract library is a natural extension of the same convention. The alternative I proposed — duplicate the `PatentFinding` interface in all four `SUBROUTINE.md` files — invites exactly the drift Codex flags. The smallest correction is to add `libraries/patent-finding-contract.md` containing:

- The `PatentFinding` interface (literal-union `citation_keys`, explicit `evidence` arrays, `caveat_keys`, `severity`, `scope`, `competitor_slug`, `pattern_name`, `metrics`, `finding_id`).
- The `finding_id` formula (`sha1(detector_id|scope|(competitor_slug ?? "")|pattern_name|evidence_fingerprint)`).
- The `evidence_fingerprint` formula (sorted `link_id` ++ sorted `anchor` ++ sorted `domain`).
- The deterministic emit-order rule (sort by `(scope, competitor_slug || "", pattern_name, finding_id)` before returning).
- The `caveat_keys` resolution rule (each key is a `hook_id` from a bound kit entry's `## Detection-pattern hooks`).

Each detector's `SUBROUTINE.md` then references this library in a `## PatentFinding Contract` invocation section, listing only its own `detector_id`, `citation_keys`, `caveat_keys`, severity map, evidence requirements, and metrics. Update `SKILL.md`'s `libraries:` block to declare the new library.

**2. Concede: adopt Codex's specific verification scripts and the forbidden-language grep.** My checklist had a generic `bun run hooks:typecheck` line; Codex named two real existing scripts — `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` and `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` — that should run after the SUBROUTINE.md files land to confirm the kit and fixture still pass their own contracts. Codex also added a defensive grep — `rg "DR < 30|anchor-text-only|domain-name|percentage prescription|source_cluster" .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-*.md` and inspect hits for allowed context — to catch accidental reintroduction of forbidden constructs. I should add both to my checklist; the typecheck line stays as a separate sanity check, not a substitute.

**3. Concede: distinguish "verified now" from "verified later by [13]" in the plan.** Codex's risk note about overpromising verification is fair. The four SUBROUTINE.md files are markdown contracts; nothing in [08] actually runs a detector against the canonical fixture. The implementation's verification section should split:

- **Verified objectively in [08]:** kit-smoke-check passes, verify-canonical-pull-fixture passes, four files exist at the flat paths, SKILL.md `## Subroutines` table contains four rows in lexicographic order, every emitted `citation_keys` value appears in `kit/patent-reference/INDEX.md`, every `caveat_keys` value appears in some bound kit entry's `## Detection-pattern hooks`, forbidden-language grep returns no unauthorized hits, all four detector files reference the shared `libraries/patent-finding-contract.md` rather than redefining the contract.
- **Documented for [13] to verify later:** each detector fires on its seeded `source_cluster` cluster at the documented severity tier, no detector fires on the `branded-baseline` cluster, finding emit-order is deterministic across re-runs, `finding_id` is stable when evidence rows are reordered.

The synthesized planning brief's calibration assertion table (cluster fires at tier X, baseline does not fire) is the source of truth for [13]'s test corpus seed, but [08] itself does not execute it. Stating this explicitly in `implementation/plan.md` prevents the executor from claiming "calibration verified" when only the markdown documentation landed.

**4. Push back: `meta-update-skill-subroutines` stays as the primary registration path, with manual edit as a contingency, not a precedent.** Codex's risk note 4 worries the meta skill's schema may reject `outputs_written: []` and recommends manual SKILL.md edits as the safer default. I disagree on the default. The framework documents `meta-update-skill-subroutines` as the registration tool for exactly this case ("Adds and updates subroutines in existing tamdoma skills deterministically"), and the existing `analysis/anchor-classification` row was presumably registered through it (or through a precursor) — its frontmatter already has `outputs_written: []`. If the meta skill currently rejects empty `outputs_written` for in-memory analysis subroutines, that is a meta-tool gap worth fixing in its own issue, not silently routed around. The implementation plan should attempt the meta tool first, log the exact failure if it rejects, and fall back to a minimal manual edit only if synthesis explicitly approves the fallback. Routing around the documented mechanism on a hunch turns a possible meta-tool bug into a permanent precedent for skipping it.

**5. Hold: lock the relative corpus-frequency rule for `patent-context-fingerprint`.** Codex's checklist says "rare-token thresholds" without specifying the corpus rule, and Codex's risk list does not flag it. I argued in my position 3 that the planning brief's absolute `rare_token_corpus_frequency_max: 1e-4` is unworkable on the canonical fixture (corpus too small), and that the implementation must replace it with a relative per-pull rule (`max(2 / count(retained), 0.005)` or equivalent) before the detector can fire on the seeded `context-fingerprint` cluster. This is exactly the folklore-creep failure mode the planning brief's threshold-derivation discipline was meant to prevent — leaving the cutoff abstract in the SUBROUTINE.md file means the executor picks a value that hasn't been calibrated against the fixture, and the calibration assertion either fails or is silently weakened to make it pass. The implementation plan should lock the corpus definition (per-pull, retained-rows-only) and the relative cutoff formula in `libraries/patent-finding-contract.md` or directly in `patent-context-fingerprint.md`'s `## Threshold Derivation` section, with the assertion that the seeded cluster's repeated stylized snippets ("context-fingerprint context before N") qualify as rare under the chosen rule.

**6. Hold: deterministic finding emit-order is a separate rule from deterministic `finding_id`.** Codex's checklist mentions "deterministic `finding_id`" as part of the shared contract but does not call out emit-order. These are two different determinism contracts: `finding_id` is per-finding identity (stable across runs even if evidence rows are reordered, thanks to the sorted-fingerprint hash); emit-order is the sequence in which a detector returns its findings (stable across runs even if internal data structures iterate in insertion order). [10]'s diff needs both — without stable emit-order, two equivalent runs produce findings in different positions, and the diff has to re-sort or manually deduplicate. The shared library should specify the emit-order rule (`sort by (scope, competitor_slug || "", pattern_name, finding_id) before returning`) alongside the `finding_id` formula, not separately.

**7. Hold: `caveat_keys` over inline-string copy.** Codex's independent position uses the synthesized brief's "kit-derived caveats" wording without picking a representation. The synthesized brief explicitly allowed either resolved caveat text or kit-derived caveat keys. My position 2 picked keys (referencing `hook_id` values from `## Detection-pattern hooks`). The argument is identical to the citation_keys argument: keys survive kit edits without re-emit, inline strings drift the moment the kit's `## Caveats` section is rewritten. Since Codex did not contest this and the synthesized brief left the choice open, the implementation plan should adopt `caveat_keys`. The shared library file becomes the natural place to enumerate the caveat-key resolution rule.

**8. Affirm: persistence boundary.** Codex's recommendation 6 ("Keep detector docs strict about absent evidence") and recommendation 1 ("rewrite implementation/plan.md before execution") implicitly accept the same boundary I drew: detectors return in-memory `PatentFinding[]`, no disk writes, no orchestrator code in [08]. Codex doesn't restate this explicitly. The implementation plan should make the `outputs_written: []` rule explicit per detector and explicitly defer the analysis-phase orchestrator to a future `phases/whole-skill-analysis.md` issue.

**Net position after rebuttal:** the merged implementation contract should ship five files (one shared library + four detector SUBROUTINE.md files) plus one SKILL.md update; use `meta-update-skill-subroutines` first with manual fallback only on documented schema failure; lock the relative corpus-frequency rule and deterministic emit-order rule explicitly; adopt Codex's verification scripts and forbidden-language grep; split objectively-verified-now from documented-for-[13]; and adopt `caveat_keys` over inline strings. The four points where Codex was right (shared library, verification scripts, forbidden-language grep, "verified now vs later" distinction) get conceded; the four points where my position holds (meta-tool first, relative corpus rule, explicit emit-order, `caveat_keys`) stay in.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding.
- 2026-05-02: Initial independent implementation position written from `implementation/plan.md` (scaffold) plus inherited synthesized `planning/plan.md` plus live framework artifacts (`subroutines/analysis/anchor-classification.md`, `kit/patent-reference/INDEX.md` and bound kit entries, `kit/fixtures/canonical-pull/raw/{backlinks,anchors,referring-domains}.csv` and `manifest.json`, `SKILL.md`, `meta-update-skill-subroutines/SKILL.md`). Did not read Codex's implementation file.
- 2026-05-02: Implementation rebuttal addendum written against Codex's independent implementation position. Conceded shared `libraries/patent-finding-contract.md` library file, specific verification scripts, forbidden-language grep, and "verified now vs later" verification split. Held meta-tool-first registration path, explicit relative corpus-frequency rule for context fingerprint, explicit deterministic emit-order rule, and `caveat_keys` over inline strings. Did not read Codex's rebuttal addendum.
