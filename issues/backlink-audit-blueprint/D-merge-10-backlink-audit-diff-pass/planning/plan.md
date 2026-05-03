# Planning Plan — 10 backlink-audit-diff-pass

## User Intent Snapshot

**Requested change.** Add `analysis/diff-vs-prior-run` so both reports include a structured diff against the most recent prior canonical pack at the same path, with an explicit "baseline run, no prior data" notice on the first run.

**Outcome sought.** The subroutine locates the prior pack via existing framework deliverables-promotion conventions (no new mental model), produces a structured diff JSON for buckets, clusters, surge clusters, brand share, toxic tail, and service-page coverage, and emits a "baseline" sentinel on first run. The renderer in [12] consumes the diff JSON and writes the Diff vs Prior Run section.

**Why this matters now.** Run-over-run comparison is in both reports. Without [10], the renderer has nothing to compare against. The seed is also explicit: do NOT introduce a parallel state store; use only the existing canonical-pack path.

**Constraints and exclusions.**
- Use only `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` as the prior-pack source. No parallel registry, no "previous run" key in manifest, no run-history file. The diff never opens `.spec/workspaces/...`.
- The diff is a pure function over (current pack, prior pack) → diff JSON.
- First-run baseline emits a sentinel the renderer interprets explicitly.
- The diff covers six dimensions: bucket distribution, cluster shape, surge clusters, brand share, toxic tail, service-page coverage.

**Decision trigger.** Both consultants converged on the resolution rule, the diff JSON schema, the baseline sentinel shape, and the source of run identity. Two minor forks (surge identity rule, documentation location) resolved during synthesis. User approves before I-draft.

## Scope

In scope:

- `subroutines/analysis/diff-vs-prior-run` — diff producer.
- One canonical operational note documenting how the prior pack is resolved (location chosen at implementation time per the rule below).

Out of scope:

- The renderer's diff section ([12]).
- The promotion logic itself ([14]).
- Competitor-set diffing ([07]'s territory).

## Non-goals

- Do not introduce a "prior_run" registry or state store.
- Do not modify deliverable promotion semantics.
- Do not diff competitor sets — that's [07]'s territory; [10] only handles the target's own run-over-run.
- Do not introduce calibratable behavioral knobs (config flags that change diff outputs between environments). Identity rules are deterministic.

## Deliverables

### Resolution rule (verbatim contract)

```
Input: current_run_artifacts, current_site_slug
Step 1: prior_pack_path = ".spec/shared/deliverables/seo/backlink-portfolio-audit/" + current_site_slug + "/"
Step 2: If not exists(prior_pack_path):
          return BaselineSentinel(current_run_id)
Step 3: For each required artifact in the canonical pack:
          If not present in prior_pack_path:
            hard-fail with reason "prior pack incomplete; missing <artifact>"
          If artifact.schema_version is incompatible with current diff reader:
            hard-fail with reason "prior <artifact> schema_version=<v>, expected <expected_v>"
Step 4: prior = parse all required prior-pack artifacts
Step 5: current = parse current run's equivalent artifacts (still inside the run, before [14] promotes)
Step 6: return RunDiff(current, prior)
```

**Workspace-exclusion lock.** The diff never opens `.spec/workspaces/...`. Even if a recent run has not been promoted, that run is invisible to the diff. The promoted deliverables tree is the only state.

### Required prior-pack artifacts

- `findings.json` — must carry `run_id` (top-level field) and `schema_version`. This is how `prior_run_id` is read.
- `classification.csv`
- `cluster.csv` — must include the deterministic cluster signature column (see Cluster identity).
- `competitor-benchmark.csv`
- `toxic-links-summary.json` — once [15]/[16] are merged.
- `link-grades.json` — once [15]/[16] are merged.
- `diff.json` — the prior run's own diff, promoted so diff history is itself diffable downstream.

`manifest.json` is **not** required and is **not** part of the canonical pack. It stays run-internal. Both run identities (`current_run_id`, `prior_run_id`) come from `findings.json.run_id`.

### RunDiff schema

```typescript
interface RunDiff {
  baseline: boolean;             // true on first run; everything below is empty if true
  prior_run_id: string | null;   // from prior findings.json.run_id; null on baseline
  current_run_id: string;        // from current findings.json.run_id
  bucket_distribution: {
    target: { current: BucketDistribution; prior: BucketDistribution; delta: BucketDelta };
  };
  cluster_shape: {
    added_clusters: string[];    // top-level: signatures present in current, absent in prior
    removed_clusters: string[];  // top-level: signatures present in prior, absent in current
    per_cluster: {
      [cluster_signature: string]: {
        current_count: number;
        prior_count: number;
        delta: number;
      };
    };
  };
  surge_clusters: {
    new_surges: SurgeFinding[];
    resolved_surges: SurgeFinding[];   // present in prior, absent in current
    persisting_surges: SurgeFinding[]; // present in both
  };
  brand_share: {
    current: number;
    prior: number;
    delta: number;
  };
  toxic_tail: {
    new_flagged_domains: string[];
    no_longer_flagged: string[];
    persistent: string[];
  };
  service_page_coverage: {
    [cluster_signature: string]: {
      current_state: "zero" | "one" | "covered";
      prior_state: "zero" | "one" | "covered";
      changed: boolean;
    };
  };
}

interface BucketDistribution {
  branded: number; naked_url: number; exact_match: number; generic: number; other_spam: number; total: number;
}

interface BucketDelta {
  branded: number; naked_url: number; exact_match: number; generic: number; other_spam: number;
  // each is signed integer count delta
}
```

### Source-field mapping (per dimension)

| Dimension | Source artifact | Identity / source field |
|---|---|---|
| `bucket_distribution` | `classification.csv` | target classification buckets |
| `cluster_shape` | `cluster.csv` | deterministic cluster signature column |
| `surge_clusters` | `findings.json` | surge identity signature (or upstream `surge_id` when present) |
| `brand_share` | `findings.json` | branded-share findings |
| `toxic_tail` | `toxic-links-summary.json` (after [15]/[16]); patent-source-topicality findings as documented temporary fallback before [15]/[16] | `flagged_referring_domains` set |
| `service_page_coverage` | `findings.json` | per-cluster coverage state |

### Baseline sentinel

```typescript
{
  baseline: true,
  prior_run_id: null,
  current_run_id: "<id>",
  bucket_distribution: { target: { current: {...}, prior: {}, delta: {} } },
  cluster_shape: { added_clusters: [], removed_clusters: [], per_cluster: {} },
  surge_clusters: { new_surges: [], resolved_surges: [], persisting_surges: [] },
  brand_share: { current: <n>, prior: 0, delta: 0 },
  toxic_tail: { new_flagged_domains: [], no_longer_flagged: [], persistent: [] },
  service_page_coverage: {},
}
```

The renderer in [12] checks `baseline` first and emits the explicit "baseline run, no prior data" notice in both reports.

### Cluster identity (deterministic)

Cluster identity is a deterministic signature, not a human-readable id:

```
cluster_signature = sha1(normalized_label + "|" + sorted_member_anchor_set.join(","))
```

- `normalized_label`: cluster label, lower-cased, whitespace-collapsed, punctuation-stripped.
- `sorted_member_anchor_set`: cluster's member anchors, sorted lexicographically.
- Two runs produce the same signature when label + member set are stable.
- The signature lives as a column in `cluster.csv` and is the key used in `cluster_shape.per_cluster`.
- [14]'s promotion contract MUST include the signature column.

### Surge identity (deterministic)

Surge identity is also deterministic — no calibratable config knob:

```
surge_signature = (week_bucket, anchor_count_tier)
  week_bucket          = ISO week of window_start, e.g. "2025-W48"
  anchor_count_tier    = floor(log2(anchor_count))
```

- A surge from one run matches a surge from another run iff their `surge_signature` tuples are equal.
- No fuzzy overlap, no ±N% tolerances, no per-environment tuning.
- If two surges in one run map to the same signature (rare), the diff coalesces them; the underlying findings stay in `findings.json`.
- If upstream `findings.json` already carries a stable `surge_id`, that id is used directly and signature derivation is skipped.
- Changes to the rule are made via an explicit issue + plan revision, not a config flip.

### Hard-fail conditions

The diff hard-fails (with structured reason naming the offending artifact) when:

1. Prior pack directory exists but a required artifact is missing. Error: `prior pack incomplete; missing <artifact_name>`.
2. A prior artifact's `schema_version` is incompatible with the current diff reader. Error: `prior <artifact_name> schema_version=<v>, expected <expected_v>`.
3. Current run's `findings.json` lacks `run_id`. Error: `current findings.json missing run_id`.

[14] owns transactional promotion mechanics so partial packs do not occur in normal operation; [10]'s job is to surface them, not to recover.

### Operational note location (one canonical note, no duplication)

Exactly one canonical note documenting the prior-pack resolution. The implementer chooses between two locations based on the actual audit skill layout at the time of [10]'s implementation:

- `docs/diff-resolution.md` — preferred when `kit/INDEX.md` (from [02]) is scoped to patent and data-study lookups for analysts.
- `kit/INDEX.md` — preferred when `kit/INDEX.md` already serves as the audit skill's general operational index.

Whichever is chosen, the other location may carry **at most a one-line pointer** to the canonical note. No content duplication.

The note's content (verbatim):

```markdown
# How [10]'s diff vs prior run resolves the prior pack

[10]'s diff-vs-prior-run subroutine reads the prior canonical pack from:
  .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/

This path is set by [14]'s promote-deliverable subroutine. The deliverables tree
is the state store. There is no parallel registry, no prior_run key in manifest,
no separate run-history file. The diff never opens .spec/workspaces/...

If a prior pack exists but is incomplete (missing one of the required artifacts),
the diff hard-fails with a structured reason naming the missing artifact. Repair
the prior pack manually; this is rare.

If a prior artifact's schema_version is incompatible with the current diff reader,
the diff hard-fails with the artifact name and version mismatch.

If no prior pack exists, the diff emits a baseline sentinel with baseline=true.
```

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `.claude/skills/test-audit-technical-seo/` for promotion conventions.
- [14]'s planning notes on promotion path (canonical pack contents, transactional promotion).
- [15]/[16]'s planning notes on consolidated toxicity outputs (`toxic-links-summary.json`, `link-grades.json`).
- [04]'s planning notes on site-slug normalization.

## Findings (synthesized)

- The deliverables tree is the only acceptable state store. Both consultants agree this is non-negotiable per the seed.
- `manifest.json` is run-internal and is not part of the canonical pack. Run identity flows through `findings.json.run_id` instead. Reading the prior id from a non-promoted manifest would either force [14] to broaden promotion incorrectly or silently break the second run.
- Site-slug normalization must be defined exactly once (in [04]'s `target-resolution`) and read identically by [14]'s promotion path and [10]'s prior-pack lookup. Any drift produces a silent baseline on a target that should have a prior pack.
- Cluster ids must be deterministic signatures, not human-readable labels; otherwise the diff produces false `added_clusters`/`removed_clusters` after a clustering re-run.
- Surge identity must be deterministic. A calibratable fuzzy match introduces hidden product behavior into the diff; a stable `(week_bucket, anchor_count_tier)` signature gives predictable, reproducible matching that is auditable across environments.
- Toxic-tail diffing follows the consolidated `toxic-links-summary.json` once [15]/[16] are merged, falling back to source-topicality only as a documented temporary state with a removal TODO.
- Schema versioning on each promoted artifact is the canonical guard against shape drift; the diff hard-fails on incompatibility and names the offending artifact.
- One canonical operational note about prior-pack resolution; the location depends on the actual audit skill layout and is chosen at implementation time with a clear preference rule.

## Decision

Approve [10] for implementation with the following contract:

1. **State store.** Shared deliverables tree, period. Workspace path excluded. No parallel registry, no manifest in canonical pack.
2. **Run identity.** `findings.json.run_id` is the canonical identity field. Both runs read from there.
3. **Cluster identity.** Deterministic `sha1(normalized_label + "|" + sorted_member_anchor_set)` signature, included in `cluster.csv` by [14]'s promotion contract.
4. **Surge identity.** Deterministic `(week_bucket, anchor_count_tier)` signature. No calibratable config block. Upstream stable ids used when available.
5. **Toxic-tail source.** `toxic-links-summary.json` once [15]/[16] are merged; documented temporary source-topicality fallback in the meantime, with a TODO removed when [15]/[16] land.
6. **Schema shape.** `cluster_shape.added_clusters` and `cluster_shape.removed_clusters` live at the top of the `cluster_shape` object; per-cluster entries hold counts only.
7. **Hard-fail behavior.** Partial prior packs and schema_version mismatches produce structured errors naming the offending artifact. No silent partial-diff, no silent baseline fallback for an existing-but-incomplete pack.
8. **Documentation.** One canonical note. Location chosen at implementation time based on the audit skill layout. The other location carries at most a pointer.

## Dependencies

- **[14]** promotes `findings.json` (with `run_id` and `schema_version`), `classification.csv`, `cluster.csv` (with cluster signature column), `competitor-benchmark.csv`, `diff.json`, plus `toxic-links-summary.json` + `link-grades.json` once those land. Promotion is transactional (all-or-none).
- **[04]** owns site-slug normalization. [10] and [14] both consume the normalized slug from current run state, never re-derive.
- **[15]/[16]** sequencing: [10]'s toxic-tail contract references `toxic-links-summary.json` as the eventual canonical input. If [15]/[16] are still in P-draft when [10] is implemented, the [10] subroutine documents source-topicality as a temporary fallback with a TODO removed when [15]/[16] land.
- **[12]** renderer reads the diff JSON and renders the Diff vs Prior Run section. Renderer checks `baseline` first.
- **[02]** establishes `kit/INDEX.md`; its scope at implementation time decides where the operational note lives.

## Detailed checklist

**Workstream A — Diff subroutine.**
- [ ] `subroutines/analysis/diff-vs-prior-run/SUBROUTINE.md` — resolution rule, RunDiff schema, baseline sentinel shape, hard-fail conditions, source-field mapping per dimension, cluster + surge signature definitions.
- [ ] Resolution rule includes the workspace-exclusion lock.
- [ ] Read prior pack: `findings.json` (extract `run_id` and `schema_version`), `classification.csv`, `cluster.csv` (with signature column), `competitor-benchmark.csv`, `toxic-links-summary.json` (or fallback), `link-grades.json` (or fallback), `diff.json`.
- [ ] Compute bucket delta, cluster shape diff (top-level added/removed plus per-cluster counts), surge identity matching by deterministic signature, brand-share delta, toxic-tail set diff, service-page coverage state changes.
- [ ] Cluster identity: implement `sha1(normalized_label + "|" + sorted_member_anchor_set)`.
- [ ] Surge identity: implement `(week_bucket, anchor_count_tier)`; use upstream `surge_id` when present.
- [ ] Hard-fail on incomplete prior pack: error names the missing artifact.
- [ ] Hard-fail on incompatible artifact `schema_version`: error names artifact and version mismatch.
- [ ] Hard-fail on missing current `run_id`.
- [ ] No calibratable config block for identity rules.

**Workstream B — Documentation.**
- [ ] Inspect actual audit skill layout to choose between `docs/diff-resolution.md` and `kit/INDEX.md` per the preference rule.
- [ ] Write one canonical operational note in the chosen location.
- [ ] If a pointer in the other location aids discoverability, add at most one line; no duplication.

**Workstream C — Coordination with sibling issues.**
- [ ] [14] promotion list includes `findings.json` (with `run_id` + `schema_version`), `classification.csv`, `cluster.csv` (with signature column), `competitor-benchmark.csv`, `diff.json`, plus `toxic-links-summary.json` + `link-grades.json` (gated on [15]/[16]). Promotion is transactional.
- [ ] [12] renderer plan reads the merged RunDiff schema and checks `baseline` first.
- [ ] [04] site-slug normalization is the single source of truth; [10] and [14] both consume the normalized slug from current run state.
- [ ] [15]/[16] toxic outputs landing order verified before [10] is implemented; fallback path documented if not yet landed.

**Workstream D — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register `analysis/diff-vs-prior-run`.

**Workstream E — Verification.**
- [ ] First run against fixture target with no prior pack: emits baseline sentinel with `baseline: true`, `prior_run_id: null`, populated `current_run_id`, empty dimension containers.
- [ ] Second run with prior pack present (set up by hand-promoting a prior run): emits populated RunDiff with all six dimensions populated.
- [ ] Cluster signature stability: re-running clustering with same anchor sets produces identical signatures and zero spurious added/removed clusters.
- [ ] Surge persistence: a surge present in two runs with matching `(week_bucket, anchor_count_tier)` is correctly placed in `persisting_surges`.
- [ ] Surge resolution: a surge present in prior and absent in current is correctly placed in `resolved_surges`.
- [ ] Surge introduction: a surge absent in prior and present in current is correctly placed in `new_surges`.
- [ ] Hard-fail on partial prior pack: delete one required artifact and re-run; assert structured error names the missing artifact.
- [ ] Hard-fail on `schema_version` mismatch: introduce an artifact with an older `schema_version`; assert structured error names the artifact and version mismatch.
- [ ] Hard-fail on missing current `run_id`: assert structured error.
- [ ] Site-slug normalization consistent: same target produces a hit on second run; differently-cased or differently-trimmed slug produces no false miss.
- [ ] Workspace exclusion: assert the diff never reads `.spec/workspaces/...`.
- [ ] Toxic-tail (after [15]/[16] merged): set diff over `toxic-links-summary.json` flagged domains is correct.
- [ ] Toxic-tail (before [15]/[16] merged): documented fallback to source-topicality is exercised; TODO is in code.
- [ ] Documentation: exactly one canonical operational note exists; pointer (if present) is one line; no content duplication.

## Acceptance criteria

This sub-issue lands when:

1. `subroutines/analysis/diff-vs-prior-run` exists and is registered.
2. Resolution rule reads only from the canonical-pack path; workspace path is explicitly excluded.
3. Diff JSON schema includes all six dimensions; `cluster_shape` has top-level `added_clusters`/`removed_clusters` arrays plus per-cluster count entries.
4. Baseline sentinel is well-defined and renderer-interpretable, with `prior_run_id: null`.
5. Run identity flows through `findings.json.run_id`; `manifest.json` is not consumed by [10] and is not part of the canonical pack.
6. Cluster identity uses a deterministic signature included in `cluster.csv`.
7. Surge identity uses a deterministic signature; no calibratable config block exists in the subroutine.
8. Toxic-tail dimension is wired to `toxic-links-summary.json` (with documented temporary fallback and TODO if [15]/[16] are not yet merged).
9. Hard-fail on partial prior pack, on `schema_version` mismatch, and on missing current `run_id`, with structured error messages naming the offending artifact.
10. Exactly one canonical operational note exists, in either `docs/diff-resolution.md` or `kit/INDEX.md`; the other location carries at most a one-line pointer.
11. [14]'s promotion list reflects all required artifacts; [12]'s renderer reads the merged schema; [04]'s site-slug normalization is the single source of truth.

## Done means

[12]'s renderer reads the diff JSON, renders the Diff vs Prior Run section in both reports, and on first run renders the explicit "baseline run, no prior data" notice. [14]'s promotion subroutine produces a complete canonical pack (transactional, all-or-none) containing every artifact [10] needs to compute the next diff. [04]'s site-slug normalization is the only normalization source. The diff never opens a workspace path or a manifest. Surge and cluster identity are deterministic and reproducible across environments.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-05-03: Both consultants wrote independent positions and one rebuttal addendum each. Synthesis pass merged the two positions into this brief. Resolved forks: surge identity rule (merged → deterministic `(week_bucket, anchor_count_tier)` signature; calibratable config block rejected) and documentation location (merged → deferred to implementer with one-canonical-note rule and clear preference). Concrete contract changes from the prior draft: workspace-exclusion lock added to the resolution rule; `manifest.json` dropped from the canonical pack and run identity moved into `findings.json.run_id`; `cluster_shape` schema restructured so `added_clusters`/`removed_clusters` live at the top level rather than nested per-cluster; cluster identity changed to a deterministic `sha1(normalized_label + "|" + sorted_member_anchor_set)` signature; toxic-tail aligned with `toxic-links-summary.json` from [15]/[16] with a documented source-topicality fallback; per-dimension source-field mapping added; structured error messages now name the offending artifact and expected schema version.
