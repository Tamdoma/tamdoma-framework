# Implementation Plan — 09 backlink-audit-coverage-checks

## Inherited Intent Snapshot

**Requested change.** Land two backlink-portfolio subroutines plus one coordinated back-edit:

1. `analysis/service-page-coverage.md` — emits one structured `CoverageFinding` per exact-match cluster with `coverage_status: "zero" | "one" | "covered" | "unavailable"`, sourcing from the technical-seo-audit promoted shared pack (when usable) or sitemap fallback, never crawling.
2. `validation/temporal-distribution-sanity.md` — postcondition validator that hard-fails the analysis phase when the patent surge detector was skipped or miswired.
3. Coordinated back-edit to the existing `patent-surge-detection` contract: widen `evidence.metrics` typing in `libraries/patent-finding-contract.md` so arrays are legal, require five temporal metrics fields on every `patent-surge-detection` finding, emit a clean-baseline trace finding when no surge is detected, and pin the trace's emit exclusivity, deterministic `finding_id`, and stream position alongside the existing surge contract.

**Execution outcome sought.** After this sub-issue lands, the analysis phase emits `CoverageFinding[]` for every exact-match cluster and the postcondition validator can prove (or refuse to prove) that `patent-surge-detection` ran on temporal `first_seen` data. The renderer in [12] and the diff pass in [10] gain a stable structured contract to consume; the seed-flagged "report rendered fine but the detector was skipped" failure mode becomes structurally impossible to hide.

**Why this implementation matters now.** The planning synthesis is approved. Without execution, the analysis phase still produces hand-derived service-page-coverage prose and the report rendering remains vulnerable to a skipped or miswired surge detector. Both are concrete defects in the current pipeline.

**Constraints and exclusions.**

- Do not modify the `test-audit-technical-seo` skill, its consumer contract, or the promoted pack shape. Adapt to whatever shape exists today (URL-scoped findings with required `address`).
- Do not crawl. Sources are the promoted shared pack and `sitemap.xml` (with `robots.txt` resolution) only.
- Do not introduce a `critical` severity tier on `CoverageFinding`. Vocabulary stays at `info | low | medium | high`.
- Do not emit findings from the validator. It is a postcondition assertion only — success is silent.
- Preserve the existing `patent-surge-detection` behavior on real surges: existing thresholds (`surge_ratio_threshold = 2.0`, `min_links_for_finding = 10`), severity table (`low | medium | high | critical` keyed off `surge_ratio`), citation keys, hook bindings, evidence row population, and emit ordering for non-trace findings all remain unchanged. The back-edit is purely additive on the metrics shape, the empty-surge path, and the trace's deterministic identity rules.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** Implementation begins once the user approves this synthesized execution brief.

## Implementation scope

Concrete files in scope:

- **Create** `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md`.
- **Create** `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/` directory (does not exist on this skill yet).
- **Create** `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/temporal-distribution-sanity.md`.
- **Edit** `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md` — widen `evidence.metrics` typing to admit `number[]`.
- **Edit** `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-surge-detection.md` — add required temporal metrics fields, clean-baseline trace emission, and the trace's emit-exclusivity / deterministic-id / stream-position rules.
- **Edit** `.claude/skills/test-audit-backlink-portfolio/SKILL.md` — register both new subroutines via `meta-update-skill-subroutines`.

Out of scope:

- The `test-audit-technical-seo` skill, its promoted pack, and its consumer contract.
- The renderer in [12].
- The diff pass in [10].
- Source-citation and anti-AI-smell validators ([13]).

## Non-goals

- Do not refactor unrelated parts of `patent-surge-detection` while editing it. The back-edit is additive on metrics, emit conditions, and the trace identity rules; existing procedure steps for the surge path, threshold derivation, the verification block for non-trace findings, and HALT conditions are preserved as-is.
- Do not generalize the validator into a multi-detector sanity framework. It is scoped to `patent-surge-detection` only.
- Do not introduce a separate detector-finding type for the coverage subroutine. `CoverageFinding` is the only new finding shape; it is independent from `PatentFinding` and does not extend it.
- Do not write a service-page inventory file inside `test-audit-technical-seo`. The coverage subroutine reads URL-scoped findings from the existing `findings.json`.
- Do not have `service-page-coverage` independently restate the cluster-vocabulary precedence rule. Cite `analysis/anchor-cluster-keywords` as the canonical owner instead.

## Deliverables

### `analysis/service-page-coverage.md`

Frontmatter shape (matches `analysis/anchor-cluster-keywords.md`'s required-input style — `clustered_anchors` plus `backlink_pull` only, with `shared_pack_root` as the lone optional override):

```yaml
---
name: "analysis/service-page-coverage"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Cross-reference exact-match service clusters against the target's service pages.
  Emit one structured CoverageFinding per cluster.
inputs:
  required:
    - key: "clustered_anchors"
      type: "ClusteredAnchorSummaryRow[]"
      description: "Classified anchors with service-intent cluster IDs from analysis/anchor-cluster-keywords."
    - key: "backlink_pull"
      type: "BacklinkPull"
      description: |
        Canonical in-memory BacklinkPull. The subroutine derives target_url and
        site_slug from backlink_pull.manifest, and reads
        backlink_pull.manifest.target_site_tokens.cluster_taxonomy using the same
        three-state precedence rule documented in analysis/anchor-cluster-keywords.
  optional:
    - key: "shared_pack_root"
      type: "path"
      description: "Override of the default shared pack root for testing. Default: .spec/shared/deliverables/seo/technical-seo-audit/<site_slug>/."
outputs_written: []
outputs:
  - key: "coverage_findings"
    type: "CoverageFinding[]"
    description: "In-memory per-cluster coverage observations."
---
```

`CoverageFinding` contract (defined inline in the SUBROUTINE doc, not in `patent-finding-contract.md` — `CoverageFinding` is not a `PatentFinding`):

```typescript
interface CoverageFinding {
  detector_id: "service-page-coverage";
  severity: "info" | "low" | "medium" | "high";
  cluster_id: string;
  cluster_anchor_count: number;
  coverage_status: "zero" | "one" | "covered" | "unavailable";
  service_page_count: number;
  service_page_urls: string[];
  source_used: "technical-seo-audit" | "sitemap-fallback" | "unavailable";
  unavailable_reason?: string;       // populated only when source_used === "unavailable"
  recommendation_seed?: string;      // populated for zero and one only
}
```

Severity table bound to `coverage_status`:

| `coverage_status` | `cluster_anchor_count` | severity |
|---|---|---|
| `zero` | `> 10` | `high` |
| `zero` | `[3, 10]` | `medium` |
| `zero` | `< 3` | `low` |
| `one` | `> 10` | `medium` |
| `one` | `[3, 10]` | `low` |
| `one` | `< 3` | `info` |
| `covered` | any | `info` |
| `unavailable` | any | `info` |

Sourcing rule (in order):

1. **technical-seo-audit shared pack.** Resolve `${shared_pack_root | default}/findings.json`. The pack is "usable" when it parses, contains URL-scoped findings (the URL-scoped variant has a required `address` field that resolves to the target domain), and produces at least one apex or first-level `address` after filtering. Build the candidate list from distinct `address` values across URL-scoped findings, restricted to apex or first-level path depth, with a deterministic exclusion list for non-service prefixes (`/blog/`, `/blogs/`, `/news/`, `/tag/`, `/tags/`, `/category/`, `/categories/`, `/author/`, `/authors/`, `/feed/`, `/feeds/`, `/rss/`, `/sitemap`, `/robots`).
2. **Sitemap fallback.** Fetch `<target_url>/sitemap.xml`. If 404 or unreachable, fetch `<target_url>/robots.txt` and parse any `Sitemap:` directive only to decide whether sitemap evidence exists for this target; do not fetch any robots-declared third URL. Apply the same apex/first-level filter and exclusion list to fetched sitemap entries.
3. **Unavailable.** If neither source yields a non-empty candidate list, emit one `CoverageFinding` per exact-match cluster with `coverage_status = "unavailable"`, `source_used = "unavailable"`, populated `unavailable_reason` from the four-value enum below, and no `recommendation_seed`. Do not block the phase.

`unavailable_reason` enumeration (the value reflects the *last attempted* source's failure mode — sitemap-* wins when sitemap was attempted; shared-pack-* wins only when the sitemap branch was not entered):

- `"shared-pack-missing"` — the shared pack file did not exist or did not parse and the sitemap branch was not attempted.
- `"shared-pack-no-usable-evidence"` — the shared pack parsed but produced no usable URL-scoped evidence after filtering, and the sitemap branch was not attempted.
- `"sitemap-unreachable"` — sitemap.xml was unreachable and robots.txt did not provide directly usable sitemap evidence within the two-fetch limit.
- `"sitemap-no-usable-evidence"` — sitemap was fetched but produced no candidates after the apex/first-level filter and exclusion list.

Token matching:

- Resolve cluster vocabulary by reading `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` using the same three-state precedence rule documented in `analysis/anchor-cluster-keywords` (manifest non-empty wins, omitted falls back to the default taxonomy, present-empty (`{}`) means no clusters declared). Do **not** restate the rule inline; cite the upstream subroutine as the canonical owner.
- Lowercase and tokenize both the candidate URL path segments and the cluster vocabulary terms; match a candidate to a cluster when any path segment exactly equals any cluster vocabulary token (after normalization).
- One candidate URL can match multiple clusters; that is correct (a `pest-control-spider` page covers both `pest-control` and `spider-pest`).

Procedure steps (recorded inside the SUBROUTINE.md):

1. Validate required inputs; `HALT: MISSING_INPUT: <key>` on missing.
2. Group `clustered_anchors` by `cluster_id` to compute `cluster_anchor_count` per cluster.
3. Try the technical-seo-audit shared pack source. If usable, set `source_used = "technical-seo-audit"` and proceed with the resulting candidate list. Otherwise fall through.
4. Try the sitemap fallback source. If usable, set `source_used = "sitemap-fallback"` and proceed. Otherwise fall through.
5. If neither source is usable, set `source_used = "unavailable"`, populate `unavailable_reason` from the enumeration above (sitemap-* wins when sitemap was attempted, shared-pack-* wins otherwise), and proceed with an empty candidate list.
6. For each cluster, compute `service_page_urls` by intersecting candidates with the cluster vocabulary (resolved per the cited precedence in `analysis/anchor-cluster-keywords`); derive `service_page_count = service_page_urls.length`; derive `coverage_status`:
   - `service_page_count == 0 && source_used != "unavailable"` → `"zero"`
   - `service_page_count == 1 && source_used != "unavailable"` → `"one"`
   - `service_page_count >= 2 && source_used != "unavailable"` → `"covered"`
   - `source_used == "unavailable"` → `"unavailable"` (regardless of count, which is always 0 in this branch)
7. Look up severity from the table.
8. Populate `recommendation_seed` for `zero` and `one` only — a deterministic phrase the renderer in [12] picks from. The phrase set is inlined in this step (not split into a separate kit file). Keys on `coverage_status` × cluster size band; values are short renderer-friendly strings such as `"add-service-page-large-cluster"`, `"expand-thin-coverage-large-cluster"`, etc. The exact set is small (4–8 strings) and lives inside this SUBROUTINE doc.
9. Sort findings by `cluster_id` for deterministic emit order.
10. Return `coverage_findings` to the caller. Do not write to disk.

Verification block (inline):

- [x] Cluster vocabulary is read from `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` using the precedence rule cited from `analysis/anchor-cluster-keywords` — not re-derived from anchor text and not independently restated.
- [x] Apex/first-level path filter is applied; excluded prefixes are listed.
- [ ] No HTTP fetch beyond `sitemap.xml` and `robots.txt`.
- [x] `coverage_status == "unavailable"` does not block the phase.
- [x] `unavailable_reason` is one of the four enumerated values.
- [x] Severity table matches the contract.
- [x] `recommendation_seed` is populated only on `zero` and `one`.

### `validation/temporal-distribution-sanity.md`

Frontmatter shape:

```yaml
---
name: "validation/temporal-distribution-sanity"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "validation"
description: |
  Postcondition validator that proves the patent surge detector ran with required
  temporal metrics on first_seen input.
inputs:
  required:
    - key: "patent_findings"
      type: "PatentFinding[]"
      description: "All PatentFinding values produced earlier in the analysis phase."
outputs_written: []
outputs: []
---
```

Validator contract (inline):

```
1. Filter patent_findings to detector_id == "patent-surge-detection".
2. If the filtered list is empty:
     HALT: SANITY_FAIL: temporal-distribution-sanity: missing-surge-output: <detail>
3. For each filtered finding, assert evidence.metrics contains:
     - window_start (string, ISO date)
     - window_end (string, ISO date)
     - daily_counts (number[], length > 0)
     - input_row_count (number, >= 0)
     - first_seen_row_count (number, >= 0)
   On any missing field:
     HALT: SANITY_FAIL: temporal-distribution-sanity: missing-temporal-metrics: <finding_index>:<field_name>
4. For each filtered finding, assert daily_counts.length > 0:
     On empty daily_counts:
       HALT: SANITY_FAIL: temporal-distribution-sanity: empty-daily-counts: <finding_index>
5. For each filtered finding:
     If first_seen_row_count > 0 && sum(daily_counts) === 0:
       HALT: SANITY_FAIL: temporal-distribution-sanity: first-seen-not-counted: <finding_index>
6. On full success, emit one log line `SANITY_OK: temporal-distribution-sanity` and return silently. The validator emits no findings.
```

The HALT format `HALT: SANITY_FAIL: temporal-distribution-sanity: <reason-label>: <detail>` matches the existing `HALT: MISSING_INPUT: <key>` convention used elsewhere on this skill. `<reason-label>` is one of `missing-surge-output`, `missing-temporal-metrics`, `empty-daily-counts`, `first-seen-not-counted`. `<detail>` carries the finding's index in the filtered array and (for `missing-temporal-metrics`) the offending field name.

Procedure steps (recorded inside the SUBROUTINE.md):

1. Validate required input; `HALT: MISSING_INPUT: patent_findings` on missing.
2. Apply filter and assertions in order.
3. Halt the phase on first hard-fail with the structured HALT message above.
4. On full success, emit `SANITY_OK: temporal-distribution-sanity` and return.

Verification block (inline):

- [x] All four hard-fail reasons are listed and distinguishable.
- [x] HALT format matches `HALT: SANITY_FAIL: temporal-distribution-sanity: <reason-label>: <detail>`.
- [x] Validator emits no findings on success.
- [ ] Validator does not modify `patent_findings`.
- [x] HALT messages include the failing finding's index and (where applicable) the offending field name.

### `libraries/patent-finding-contract.md` widening

Edit the `evidence.metrics` field type in the `interface PatentFinding` block:

```diff
- metrics: Record<string, number | string>;
+ metrics: Record<string, number | string | number[]>;
```

Add a one-line note immediately under the interface documenting the array-valued case:

> The `number[]` value variant is used by `patent-surge-detection` to carry `daily_counts`. Other detectors continue to use `number | string` values only.

### `subroutines/analysis/patent-surge-detection.md` back-edit

The diff snippets below are intent-bearing, not literal anchors. After Phase 0 alignment brings the file into the worktree, the implementer must locate the actual procedure steps that build the time series and that emit the surge finding, and apply the additions there regardless of the post-merge step numbers. The named insertions below (`temporal-metrics-population` and `clean-baseline-trace-emit`) are the durable labels.

**Edit 1 — Detector-Specific Values table** to require the temporal metrics object on every emitted finding:

```diff
- | Metrics | `window_days`, `median_lookback_days`, `surge_ratio`, `window_link_count`, `lookback_median_daily_count` |
+ | Metrics | Required for every finding under this detector_id: `window_start` (ISO date string), `window_end` (ISO date string), `daily_counts` (`number[]`, length > 0), `input_row_count` (number), `first_seen_row_count` (number), plus the existing fields `window_days`, `median_lookback_days`, `surge_ratio`, `window_link_count`, `lookback_median_daily_count`. |
```

**Edit 2 — Procedure** adds two named insertions:

- `temporal-metrics-population` — inserted at the procedure step that builds the time series for the window. Build `daily_counts: number[]` as the per-day count of `first_seen_link` (or `first_seen` for the domain-level fallback) values within `[window_start, window_end]`. Set `input_row_count = backlink_pull.links.length` (or `referring_domains.length` for the fallback). Set `first_seen_row_count` to the count of rows whose `first_seen` value falls within `[window_start, window_end]`.
- `clean-baseline-trace-emit` — inserted at the procedure step that emits the surge finding. When the existing emit condition (`surge_ratio >= 2.0 && window_link_count >= 10`) is **not** met, emit one trace finding with severity `info`, `pattern_name == "no surge detected"`, empty `evidence.anchor_rows`, empty `evidence.referring_domain_rows`, empty `evidence.backlink_rows`, and the full required temporal metrics object built in `temporal-metrics-population` (including the observed `surge_ratio` value).

Trace finding identity and ordering rules (additive to the existing surge contract):

- Real-surge emit and trace emit are mutually exclusive — exactly one finding per window: either a real surge finding (when the emit condition is met) or a trace finding (when it is not). Never both, never neither.
- The trace's `finding_id` uses the trace finding exception in `libraries/patent-finding-contract.md`, derived from `window_start` and `window_end`. This keeps the trace stable across re-runs of identical input while preserving distinct identities for separate windows.
- The trace occupies the same slot in the emitted findings stream that a real surge finding would have occupied — `validation/temporal-distribution-sanity`'s filter to `detector_id == "patent-surge-detection"` always finds exactly one element.

**Edit 3 — Severity table** is unchanged for non-trace findings. The trace finding is fixed at `info` and is not subject to the `surge_ratio` table.

**Edit 4 — Verification block** adds:

```diff
+ - [ ] Temporal metrics object (`window_start`, `window_end`, `daily_counts`, `input_row_count`, `first_seen_row_count`) is required on every emitted finding under this detector_id.
+ - [ ] Clean-baseline trace finding is emitted when the surge emit condition is not met.
+ - [ ] Trace finding has empty evidence row arrays and severity `info`.
+ - [ ] Real-surge and trace emits are mutually exclusive (exactly one finding per window).
+ - [ ] Trace `finding_id` uses the trace finding exception in `libraries/patent-finding-contract.md`.
+ - [ ] Trace occupies the same stream position a real surge finding would have.
```

### `SKILL.md` registration

Add two rows to the subroutine table (creating the validation category row group if not already present on this skill's table):

```
| `analysis/service-page-coverage` | Cross-reference exact-match service clusters against the target's service pages. | Downstream analysis needs structured coverage observations for [10] and [12]. | ordered-only | ClusteredAnchorSummaryRow[], BacklinkPull | CoverageFinding[] |
| `validation/temporal-distribution-sanity` | Prove `patent-surge-detection` ran with required temporal metrics on first_seen input. | Analysis phase exit needs a structural assertion that the surge detector was not skipped or miswired. | ordered-only | PatentFinding[] | none (postcondition; HALT on failure) |
```

Run `meta-update-skill-subroutines` to keep the table consistent. Inspect the post-run diff and revert any unrelated regenerated content before committing.

## Risks

- **Worktree behind main on [08].** This worktree's HEAD predates [08]'s merge commit (`8fa3215`), so `analysis/patent-surge-detection.md` and the relevant typing in `patent-finding-contract.md` are not present yet. If implementation begins without merging main, the back-edit attempts to edit files that do not exist. **Mitigation:** Phase 0 brings main in before any [09] edits; the implementer re-reads the post-merge files literally and locates `temporal-metrics-population` and `clean-baseline-trace-emit` insertion points by intent, not by step number from this brief.
- **Resolved-vocabulary handoff drift.** Both `anchor-cluster-keywords` and `service-page-coverage` walk against `backlink_pull.manifest.target_site_tokens.cluster_taxonomy`. **Mitigation:** the coverage subroutine cites the upstream subroutine as the precedence owner rather than restating the rule. A future contract change in `anchor-cluster-keywords` ripples to coverage by reference, not by independent document drift.
- **Trace finding visibility in the diff stream.** [10] now sees a trace finding (severity `info`, empty evidence, fixed `pattern_name`) on every clean-baseline run. **Mitigation:** the deterministic `finding_id` and the same-slot rule keep it stable across re-runs, so [10]'s diff treats it as a no-change row by default and surfaces only when window bounds shift.
- **technical-seo-audit `findings.json` may not exist for the run target.** The promoted pack only exists when the technical-SEO audit has been run for the same site. **Mitigation:** the soft-binding sourcing rule already covers this — fall back to sitemap when the pack is not present or not usable. No special-case error.
- **Sitemap may over-match generic service tokens.** A path like `/services/pest-control-faq` could match the `pest-control` cluster even though it is not a service page. **Mitigation:** the apex/first-level path filter plus deterministic exclusion list is part of the contract; the verification matrix covers the `/services/<thing>-faq` case in synthetic fixtures.
- **`first_seen_row_count > 0 && sum(daily_counts) === 0` could false-positive on legitimately sparse fixtures.** **Mitigation:** the operational definition is precise — "sum of all daily counts is exactly zero." On a real run with any first-seen activity in the window, sum is non-zero. The verification matrix covers both the sparse-positive case (passes) and the miswired case (hard-fails).
- **`recommendation_seed` phrasing is renderer-coupled.** If the renderer in [12] is rewritten, the seed may need to change. **Mitigation:** the seed phrase set is inlined inside `service-page-coverage.md`'s procedure step 8 (no separate kit file), so a renderer change updates a single place.
- **`meta-update-skill-subroutines` may regenerate parts of `SKILL.md` beyond the subroutine table.** **Mitigation:** run on a clean working tree, inspect the diff, revert any unrelated changes before staging.

## Ordered execution structure

The execution order matters because of the worktree-rebase prerequisite and the dependency between the [08] back-edit and the validator contract.

**Phase 0 — Worktree alignment (must run before any edits).**

1. **Pre-merge duplicate-state guard.** Verify exactly one issue root for slug `09-backlink-audit-coverage-checks` exists in this worktree, prefixed `I-ready-`. Verify exactly one matching root exists in the main checkout, same prefix. Verify the live filesystem agrees with `git ls-files --stage -- issues` — no staged intermediate rename states, no untracked duplicate folders. If any condition fails, halt and reconcile before proceeding.
2. From the worktree, run `git fetch origin main`. Prefer `git merge --ff-only origin/main` when a fast-forward is possible; otherwise use `git merge origin/main` (explicit merge commit, no rebase). The merge lands as **its own commit by default**, separate from the [09] implementation commit, so the implementation diff stays scoped against the post-merge tree. If unusual operational reasons make a separate merge commit infeasible, the implementer must preserve diff legibility some other way (e.g., commit message documenting which files came from main) and surface the deviation in the implementation commit message.
3. Verify post-merge that `subroutines/analysis/patent-surge-detection.md`, `libraries/patent-finding-contract.md`, and `SKILL.md`'s registration of `analysis/patent-surge-detection` are all present in the worktree. If any are absent, halt — the merge did not bring [08] in.
4. If the merge introduces conflicts in `issues/backlink-audit-blueprint/I-synth-09-backlink-audit-coverage-checks/`, keep the worktree's version (synthesis is authoritative).
5. Re-read the post-merge `subroutines/analysis/patent-surge-detection.md`, `libraries/patent-finding-contract.md`, and `SKILL.md` literally before editing. Do not rely on this brief's pre-merge snapshot for step numbers or surrounding text.

**Phase 1 — Coordinated [08] back-edit (single commit on top of Phase 0).**

6. Edit `libraries/patent-finding-contract.md` per the Deliverables widening diff.
7. Edit `subroutines/analysis/patent-surge-detection.md` per the four edits in Deliverables. Locate the actual time-series-build step and the actual surge-emit step in the post-merge file; apply `temporal-metrics-population` at the former and `clean-baseline-trace-emit` at the latter regardless of post-merge numbering.
8. Read the four other patent detectors' `Detector-Specific Values` sections — `patent-branded-share`, `patent-context-fingerprint`, `patent-source-topicality`, plus any other present — and confirm none currently uses an array-valued metric. Record this confirmation in the implementation commit message or addendum log. If one already uses an array, the widening is still correct; just record without surprise.
9. Run a contract-trace verification against the canonical fixture's surge cluster: trace through the documented procedure with synthetic input matching the fixture's surge data, confirm the existing surge finding still fires at its existing severity and now carries the required temporal metrics object with non-empty `daily_counts`.
10. Run a contract-trace verification against the canonical fixture's clean editorial baseline: trace through the documented procedure with synthetic clean-baseline input, confirm the trace finding fires with severity `info`, `pattern_name == "no surge detected"`, empty evidence row arrays, and the deterministic `finding_id`.

**Phase 2 — Coverage subroutine.**

11. Create `subroutines/analysis/service-page-coverage.md` with the frontmatter, contract, sourcing rule, `unavailable_reason` enumeration, severity table, procedure (including step 8's inline `recommendation_seed` phrase set), and verification block per Deliverables.

**Phase 3 — Sanity validator subroutine.**

12. Create the `subroutines/validation/` directory.
13. Create `subroutines/validation/temporal-distribution-sanity.md` with frontmatter, validator contract (including the HALT format), procedure, and verification block per Deliverables.

**Phase 4 — Registration.**

14. Add both subroutine rows to `SKILL.md`'s subroutine table, creating the validation category row group if not present.
15. Run `meta-update-skill-subroutines` on a clean working tree. Inspect the resulting diff and revert any unrelated regenerated content before staging.

**Phase 5 — Verification matrix (full, all synthetic fixtures).**

The matrix is contract-trace assertions against synthetic input fixtures, not live runs. No Ahrefs pulls, no live HTTP, no actual [08] execution. Coverage cases use inline literals for `clustered_anchors`, mocked `findings.json` content, mocked sitemap XML, and a stubbed cluster vocabulary; sanity cases use synthetic `PatentFinding[]` arrays exercising each pass/fail case.

Coverage subroutine — synthetic-input cases:

16. Coverage with mocked usable shared pack (URL-scoped findings literal) → emits per-cluster findings, `source_used == "technical-seo-audit"`.
17. Coverage with empty shared pack but reachable mocked sitemap (XML literal) → falls back, `source_used == "sitemap-fallback"`.
18. Coverage with neither source → emits per-cluster `unavailable` findings with `unavailable_reason` from the four-value enum, does not block.
19. Coverage produces correct severity per the table for `zero | one | covered | unavailable` across small / medium / large cluster sizes.
20. Coverage's `recommendation_seed` is populated only on `zero` and `one`; absent on `covered` and `unavailable`.
21. Coverage rejects a `/services/pest-control-faq`-style fixture URL via the apex/first-level filter and exclusion list.

Sanity validator — synthetic `PatentFinding[]` cases:

22. Validator passes on a synthetic `PatentFinding[]` with a real surge finding (severity per the existing table; full temporal metrics present).
23. Validator passes on a synthetic `PatentFinding[]` with a clean-baseline trace finding only (severity `info`, full temporal metrics object present, deterministic `finding_id`).
24. Validator hard-fails on an empty filtered list → reason `missing-surge-output`.
25. Validator hard-fails on a finding without temporal metrics → reason `missing-temporal-metrics`, detail includes the offending field name.
26. Validator hard-fails on a finding with empty `daily_counts` → reason `empty-daily-counts`.
27. Validator hard-fails on a finding with `first_seen_row_count > 0 && sum(daily_counts) === 0` → reason `first-seen-not-counted`.
28. Validator passes on the legitimate empty-input baseline (`first_seen_row_count == 0 && sum(daily_counts) == 0`) — confirms no false positive on the empty-input case.

**Phase 6 — Final cleanup.**

29. Confirm no orphan `Pending` placeholders remain in `implementation/plan.md` after synthesis.
30. Confirm `meta-update-skill-subroutines` produced no diff inconsistencies.
31. Stage all changes for the implementation commit. Final diff against the post-Phase-0 tree should contain: 1 metrics-typing widening, 1 surge-detection back-edit, 1 new coverage subroutine, 1 new validation directory + 1 new validator subroutine, 1 SKILL.md table update.

## Review Addendum

- Last review date: 2026-05-02
- Checked by agent: Codex
- Checker LLM: GPT-5 session label from system context
- Addendum authored by: Codex
- Issue state: D-merge-09-backlink-audit-coverage-checks
- Summary: Codex re-ran `check-issue` against the D-merge state after Claude's confirmation. The implementation contract, staged code, issue filesystem state, and worktree index are aligned; no active blockers remain.

### Fix Checklist

- [x] **Validator HALT-prefix wording (carried over)**: `validation/temporal-distribution-sanity.md` validator contract steps 2, 4, 5, 6 still embed `HALT:` inside the backtick payload, which conflicts with the skill's `MISSING_INPUT` convention (verified at `temporal-distribution-sanity.md` line 55, `service-page-coverage.md` lines 125-126, and `patent-surge-detection.md` lines 62-63 — convention is: backtick payload does NOT include `HALT:` prefix; the emit mechanism prepends it). Apply the smallest safe fix — drop the leading `HALT:` from inside the backticks at all four lines. Keep the `HALT Conditions` section (lines 76-80) unchanged; it correctly shows the final emitted messages.
  - [x] Line 33 no longer includes `HALT:` inside the backtick payload.
  - [x] Line 40: same fix on the `missing-temporal-metrics` line.
  - [x] Line 41: same fix on the `empty-daily-counts` line.
  - [x] Line 42: same fix on the `first-seen-not-counted` line.
  - [x] Confirm `HALT Conditions` (lines 76-80) remains unchanged and still lists the four full emitted messages with the `HALT:` prefix.

- [x] **Trace `finding_id` contract conflict (new)**: `subroutines/analysis/patent-surge-detection.md` line 70 says the trace's `finding_id` is "a deterministic hash derived from `window_start + window_end + pattern_name == \"no surge detected\"`." This conflicts with `libraries/patent-finding-contract.md` lines 49-67, which defines `finding_id = sha1(detector_id + "|" + scope + "|" + (competitor_slug ?? "") + "|" + pattern_name + "|" + evidence_fingerprint)` as universal. For the trace finding (empty evidence rows, fixed `pattern_name`, fixed `scope`/`detector_id`/`competitor_slug`), the universal formula produces a *constant* hash across all clean-baseline windows — defeating the synthesis intent that [10]'s diff distinguish per-window traces. Resolve by reconciling the two documents.
  - [x] Preferred fix: add an explicit "Trace Finding Exception" note to `libraries/patent-finding-contract.md`'s Finding ID section that states, for `detector_id == "patent-surge-detection" && pattern_name == "no surge detected"`, `finding_id = sha1("patent-surge-detection|trace|" + window_start + "|" + window_end)` (or equivalent deterministic derivation that varies by window).
  - [x] Update `subroutines/analysis/patent-surge-detection.md` line 70 to cite the contract-document exception by name rather than restating the formula independently.
  - [x] Verify the regression checklist item "All other patent detectors continue to satisfy the `PatentFinding` contract" still holds — the exception applies only to the trace case under `patent-surge-detection`.

- [x] **Filesystem / git-index reconciliation**: the worktree's staged index still references `C-ready-09-backlink-audit-coverage-checks/...` paths while the filesystem is at `C-fix-09-...`. Run `git add -A -- issues/backlink-audit-blueprint/` from the worktree (and the same from the main checkout if not already aligned) to collapse the staged renames into the canonical `C-fix-` paths before any further state transition or commit.

- [x] **Trace evidence rows stay empty.** Verified live: `subroutines/analysis/patent-surge-detection.md` steps 11 and 12 are scoped to real surge findings only, so they cannot repopulate evidence row arrays on the trace branch where step 7 explicitly emits `empty evidence.anchor_rows`, `empty evidence.referring_domain_rows`, `empty evidence.backlink_rows`.
  - [x] Change line 72 from `11. Populate \`evidence.backlink_rows\` when link-level evidence is used; populate \`evidence.referring_domain_rows\` only for the declared domain-level input case.` to `11. For real surge findings, populate \`evidence.backlink_rows\` when link-level evidence is used; populate \`evidence.referring_domain_rows\` only for the declared domain-level input case.`
  - [x] Change line 73 from `12. Populate \`evidence.anchor_rows\` with the clustered anchor rows that describe the surge pattern.` to `12. For real surge findings, populate \`evidence.anchor_rows\` with the clustered anchor rows that describe the surge pattern.`
  - [x] Re-check that step 7 (line 68) still pins the trace branch's three empty evidence row arrays.
- [x] **Trace finding_id verification wording.** Verified live: `subroutines/analysis/patent-surge-detection.md` now says trace `finding_id` uses the trace finding exception in `patent-finding-contract.md`.
  - [x] Replace line 108 with: `[ ] Trace \`finding_id\` uses the trace finding exception in \`libraries/patent-finding-contract.md\`.`

## Regression checklist

Existing behavior that must not regress:

- [x] `patent-surge-detection`'s real-surge emit condition (`surge_ratio >= 2.0 && window_link_count >= 10`) and severity table (`low | medium | high | critical` keyed off `surge_ratio`) are unchanged.
- [x] `patent-surge-detection` keeps citation keys `["us-8407231", "us-8577893"]` and the bound hooks `us-8407231-link-appearance-rate-shift` and `us-8577893-context-count-distribution-shift`.
- [x] `patent-surge-detection` continues to use `BacklinkRow.first_seen_link` as primary input and `ReferringDomainRow.first_seen` only when `links` is empty.
- [x] No new HTTP fetches beyond `sitemap.xml` and `robots.txt` are introduced anywhere in this skill.
- [x] No vendor-quality or DR threshold is introduced anywhere.
- [x] `source_cluster` in the canonical fixture remains a fixture-only field; runtime detectors do not read it.
- [x] No detector or subroutine writes a new disk artifact except via existing `outputs_written` declarations.
- [x] `analysis/anchor-cluster-keywords` is read-only from the coverage subroutine; its existing inputs and outputs are unchanged.
- [x] `test-audit-technical-seo` skill files, kit, and consumer contract are untouched.
- [x] All other patent detectors continue to satisfy the `PatentFinding` contract after the metrics-type widening — verify none currently relies on the narrower type signature.
- [x] `SKILL.md` subroutine table remains alphabetically grouped within each category prefix after the additions.

## Rollout notes

- **Worktree alignment is the first irreversible step.** Once main is merged into the worktree, the worktree's branch carries [08]'s code. The merge lands as its own commit so the implementation diff stays small. If unusual operational reasons make that infeasible, document the deviation in the implementation commit message.
- **The two new subroutines and the [08] back-edit are co-required.** None of the three changes can ship in isolation: the validator depends on the back-edit, the back-edit becomes dead weight without the validator, and the coverage subroutine is the parent feature both protect. Land all three in one implementation commit on top of the Phase 0 merge.
- **`meta-update-skill-subroutines` may regenerate parts of `SKILL.md` beyond the subroutine table.** Inspect the diff after running it; revert any unrelated changes before committing.
- **No follow-on seed needed for sitemap SPA fallback.** The current `unavailable` branch handles SPAs that lack `sitemap.xml` cleanly. If the renderer or diff pass needs richer SPA support later, that is a separate sub-issue.
- **No follow-on seed needed for technical-seo-audit inventory.** The shape-gated source already extracts URL evidence from existing URL-scoped findings without requiring a new artifact in `test-audit-technical-seo`.
- **Trace finding stability.** The deterministic `finding_id` derived from window bounds + `pattern_name` keeps the trace stable across re-runs. If [10]'s diff pass later wants to suppress trace rows entirely, that suppression lives in [10], not here.

## Done means

- Both new subroutines exist under their canonical paths and are registered in `SKILL.md`.
- The [08] back-edit is landed: metrics typing is widened, surge findings carry required temporal metrics, the clean-baseline trace finding emits with deterministic `finding_id` and same-slot ordering, and `patent-finding-contract.md` reflects the change.
- The full verification matrix in Phase 5 passes against synthetic fixtures.
- The renderer in [12] (when implemented later) can consume `CoverageFinding[]` and produce service-page-coverage prose using `recommendation_seed`.
- The diff pass in [10] (when implemented later) can compare `coverage_status` across runs without re-deriving state from counts and treats the trace finding as a stable no-change row by default.
- The seed-flagged "report rendered fine but the detector was skipped" failure mode produces a structured hard-fail at phase time, not at user-review time.

## Addendum log

- 2026-04-29: Implementation plan placeholder created during issue scaffolding. To be filled after planning synthesis.
- 2026-05-02: Planning synthesis approved by user.
- 2026-05-02: Implementation plan seeded from the approved planning synthesis. Concrete file paths, ordered execution structure, regression checklist, and rollout notes filled in. Review addendum left empty until `check-issue` runs.
- 2026-05-02: Claude independent implementation position written.
- 2026-05-02: Codex independent implementation position written.
- 2026-05-02: Codex implementation rebuttal addendum written against Claude's independent position.
- 2026-05-02: Claude implementation rebuttal addendum written against Codex's independent position.
- 2026-05-02: Implementation synthesis pass — merged both consultant positions and rebuttals into this current execution brief. Adopted Codex's input-shape refinement (`service-page-coverage` takes `clustered_anchors` + `backlink_pull` only, drops the redundant `target_url` and `site_slug` separate inputs). Adopted Codex's trace-finding deterministic ordering / `finding_id` / stream-position rules on the [08] back-edit. Adopted Codex's pre-merge duplicate-state guard as Phase 0 step 1. Adopted Claude's documentation-DRY citation form for the cluster-vocabulary precedence rule (cite `analysis/anchor-cluster-keywords`, do not restate). Adopted Claude's `unavailable_reason` four-value enumeration. Adopted Claude's HALT format for the validator. Adopted Claude's contract-trace verification framing (synthetic fixtures, no live runs). Adopted Claude's inlined `recommendation_seed` phrase set (no separate kit file). Adopted Claude's descriptive procedure step labels (`temporal-metrics-population`, `clean-baseline-trace-emit`) instead of position-anchored numbers. Merged the Phase 0 commit-boundary disagreement: separate-merge-commit as the default with an explicit escape hatch when operational reasons make it infeasible. Issue root advanced from `I-draft-` to `I-synth-` to reflect that the rebuttal round is complete and synthesis is the next durable step.
- 2026-05-02: User approved the synthesized implementation execution brief. Issue root advanced from `I-synth-` to `I-ready-` in both the worktree and the main checkout. Phase 0 step 1's expected pre-merge prefix tightened to `I-ready-` (the canonical post-approval state). Execution can begin.
- 2026-05-02: Codex QA review addendum authored. Checked by agent: Codex. Checker LLM: GPT-5 session label from system context. Two blockers recorded: coverage sourcing still permits a robots-declared resolved-sitemap fetch beyond the stated HTTP ceiling, and patent-surge-detection still contains a stale clean-baseline "does not fire" assertion despite the new trace-finding contract.
- 2026-05-02: Codex addressed the QA blockers by constraining `service-page-coverage` to the two-fetch sitemap/robots ceiling and replacing the stale clean-baseline surge expectation with the trace-finding expectation.
- 2026-05-02: Codex repaired the implementation plan deliverable wording so the plan and subroutine both forbid a robots-declared third URL fetch.
- 2026-05-02: Codex follow-up QA rechecked the repaired blockers. Checked by agent: Codex. Checker LLM: GPT-5 session label from system context. Implementation docs are repaired, but `implementation/plan.md` still has stale deliverable wording for the robots-declared third-URL fetch and `sitemap-unreachable` definition.
- 2026-05-02: Codex resolved the follow-up QA consistency finding by updating the plan's sitemap fallback and `sitemap-unreachable` deliverable wording to the repaired two-fetch contract.
- 2026-05-02: Implementation plus mandatory QA completed. Issue root advanced from `I-ready-` to `C-ready-` for independent `check-issue` review.
- 2026-05-02: Codex check-issue review found one fix-needed validator wording defect: `validation/temporal-distribution-sanity` contract steps say `HALT \`HALT: ...\``, which can imply a doubled HALT prefix rather than the exact plan format. Issue moved to `C-fix-` for repair.
- 2026-05-02: Claude check-issue re-review against the C-fix state. Carry-over blocker: the validator HALT-wording fix from the prior cycle has not been applied (validator contract steps 2, 4, 5, 6 still include the `HALT:` prefix inside the backtick payload at lines 33, 40, 41, 42, which conflicts with the skill's `MISSING_INPUT` convention used elsewhere). New finding: trace `finding_id` derivation in `patent-surge-detection.md` line 70 conflicts with the universal `PatentFinding.finding_id` formula in `libraries/patent-finding-contract.md`; under the universal formula the trace would produce a constant hash across all clean-baseline windows, defeating the per-window discrimination [10]'s diff requires. Issue stays at `C-fix-09-backlink-audit-coverage-checks`. Filesystem/index drift noted: staged index points at `C-ready-09-...`, filesystem at `C-fix-09-...`; reconciliation needed before commit.
- 2026-05-02: Codex fixed Claude's C-fix review findings and Codex's prior finding: validator contract payloads no longer include a doubled `HALT:` prefix, `PatentFinding` now documents a trace finding exception scoped to `patent-surge-detection` clean-baseline traces, and `patent-surge-detection` cites that exception instead of restating a conflicting formula.
- 2026-05-02: Codex rechecked the C-fix repairs: no active doubled-HALT wording remains, the trace finding ID rule is reconciled through the shared contract exception, and issue state advanced to `D-merge-` for merge handoff.
- 2026-05-02: Codex check-issue re-review found one remaining surge-detector contract ambiguity: trace findings require empty evidence arrays, but generic evidence-population steps still apply after the trace branch unless scoped to real surge findings. Also found one stale trace finding_id verification bullet. Issue moved back to `C-fix-` for repair.
- 2026-05-02: Claude check-issue re-review against the C-fix state, requested by user "codex is done with the fixes. Check the implementation now." Verified live files: three Fix Checklist items confirmed fixed (validator HALT-prefix payload no longer contains `HALT:` at `temporal-distribution-sanity.md` lines 32, 40, 41, 42; `libraries/patent-finding-contract.md` lines 57-63 now define the trace finding exception `sha1("patent-surge-detection|trace|" + window_start + "|" + window_end)`; `patent-surge-detection.md` line 70 cites the contract exception by reference; filesystem and git index agree on `C-fix-09-...` in both checkouts). Two Fix Checklist items still unfixed in the live `subroutines/analysis/patent-surge-detection.md`: steps 11 and 12 at lines 72-73 remain unconditional (would repopulate evidence row arrays after the trace branch zeroed them); verification bullet at line 108 still states "deterministic from `window_start + window_end + pattern_name`" instead of citing the contract exception. Issue stays at `C-fix-09-backlink-audit-coverage-checks`. Filesystem and index are aligned in both checkouts; no reconciliation action needed this pass.
- 2026-05-02: Codex fixed Claude's latest review and Codex's prior review: `patent-surge-detection` evidence-row population steps are now scoped to real surge findings only, and the trace `finding_id` verification bullet now cites the shared trace finding exception.
- 2026-05-02: Claude independent re-check after Codex's self-recheck. Verified all five Fix Checklist items are resolved in the live files (validator HALT payloads, trace `finding_id` contract exception in the library and citation in the surge detector, lines 72-73 scoped to real surge findings, line 108 verification bullet citing the contract exception). Filesystem and git index agree on single canonical `D-merge-09-...` root in both checkouts. Issue confirmed merge-ready.
- 2026-05-02: Codex rechecked the surge-detector repairs: trace evidence row arrays remain empty because evidence population is scoped to real surge findings, and trace finding_id verification cites the shared contract exception. Issue state advanced to `D-merge-` for merge handoff.
- 2026-05-02: Codex check-issue re-review against the D-merge state found no active blockers. The implementation contract, staged code, issue filesystem state, and worktree index are aligned; issue remains `D-merge-09-backlink-audit-coverage-checks` for merge handoff.
