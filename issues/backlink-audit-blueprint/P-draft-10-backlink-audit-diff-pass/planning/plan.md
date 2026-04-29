# Planning Plan — 10 backlink-audit-diff-pass

## User Intent Snapshot

**Requested change.** Add `analysis/diff-vs-prior-run` so both reports include a structured diff against the most recent prior canonical pack at the same path, with an explicit "baseline run, no prior data" notice on the first run.

**Outcome sought.** The subroutine locates the prior pack via existing framework deliverables-promotion conventions (no new mental model), produces a structured diff JSON for buckets, clusters, surge clusters, brand share, toxic tail, and service-page coverage, and emits a "baseline" sentinel on first run. The renderer in [12] consumes the diff JSON and writes the Diff vs Prior Run section.

**Why this matters now.** Run-over-run comparison is in both reports. Without [10], the renderer has nothing to compare against. The seed is also explicit: do NOT introduce a parallel state store; use only the existing canonical-pack path.

**Constraints and exclusions.**
- Use only `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` as the prior-pack source. No parallel registry, no "previous run" key in manifest, no run history file.
- The diff is a pure function over (current pack, prior pack) → diff JSON.
- First-run baseline emits a sentinel the renderer interprets explicitly.
- The diff covers six dimensions: bucket distribution, cluster shape, surge clusters, brand share, toxic tail (from source-topicality), service-page coverage.

**Decision trigger.** Both consultants agree the prior-pack resolution rule, the diff JSON schema, the baseline sentinel shape, and the `kit/INDEX.md` note that documents the prior-resolution strategy. User approves before I-draft.

## Scope

In scope:

- `subroutines/analysis/diff-vs-prior-run` — diff producer.
- `kit/INDEX.md` note explaining how the prior-pack is resolved.

Out of scope:

- The renderer's diff section ([12]).
- The promotion logic itself ([14]).

## Non-goals

- Do not introduce a "prior_run" registry or state store.
- Do not modify deliverable promotion semantics.
- Do not diff competitor sets — that's [07]'s territory; [10] only handles the target's own run-over-run.

## Deliverables

**Resolution rule:**

```
Locate prior pack at:
  .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/

If a deliverable exists at that path, treat it as the prior canonical pack.
The deliverable is the result of a prior [14]-completed run.
Read prior pack's findings.json, classification CSV, cluster CSV, competitor benchmark CSV.

If no deliverable exists at that path, this is the first run for this target.
Emit baseline sentinel.
```

**Diff JSON schema:**

```typescript
interface RunDiff {
  baseline: boolean;             // true on first run; everything below is empty if true
  prior_run_id?: string;         // from prior pack's manifest
  current_run_id: string;
  bucket_distribution: {
    target: { current: BucketDistribution; prior: BucketDistribution; delta: BucketDelta };
  };
  cluster_shape: {
    [cluster_id: string]: {
      current_count: number;
      prior_count: number;
      delta: number;
      added_clusters: string[];        // present-in-current, absent-in-prior
      removed_clusters: string[];      // absent-in-current, present-in-prior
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
    [cluster_id: string]: {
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

**Baseline sentinel:**

```typescript
{
  baseline: true,
  prior_run_id: null,
  current_run_id: "<id>",
  // all other fields empty objects/arrays
}
```

The renderer in [12] interprets `baseline: true` as the trigger to render the explicit "baseline run, no prior data" notice in both reports.

**INDEX.md note:** `kit/INDEX.md` (the patent kit's index from [02]) gets a small operational note appended:

```markdown
## How [10]'s diff resolves the prior run

The diff subroutine reads the prior canonical pack from:
  .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/

This path is set by [14]'s promotion subroutine and follows the same convention as
.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/.

No parallel registry. No prior_run key in manifest. The deliverables tree IS the
state store.
```

(Or, if it's cleaner, the note lives in the new audit skill's `docs/diff-resolution.md`.)

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `.claude/skills/test-audit-technical-seo/` for promotion conventions.
- [14]'s planning notes on promotion path.

## Findings (initial)

- Diff requires the prior pack's findings.json to be in a stable shape — the renderer's contract for "what's in a canonical pack" is set by [14]'s promote-deliverable.
- The seed explicitly forbids a parallel state store, so the diff resolution rule is the only acceptable shape.
- Prior run's competitor set may differ from current run's. The diff handles target-only data; competitor diffing is out of scope here.

## Decision framing

Three real decisions:

1. **What lives in the prior pack?** The diff needs structured data, not just the rendered reports. Recommend: findings.json, classification CSV, cluster CSV, competitor benchmark CSV, diff JSON itself (so the diff history is itself diffable). [14]'s promotion list must include all of these.

2. **What if the prior pack is partial?** A prior run that promoted findings.json but not classification CSV would force the diff to either fail or partial-diff. Recommend: hard-fail with a structured reason; the maintainer fixes the prior pack manually. The fix is one-time and surfaces the regression.

3. **Do we diff individual surge cluster identities?** Recommend: yes, a surge cluster is identified by its (window_start, window_end, anchor_count) signature; if prior had a surge at 2025-12-01..2025-12-15 and current does not, that's a "resolved surge." Persistent surges across runs (same window) are flagged; that's a finding the renderer surfaces.

## Detailed checklist

**Workstream A — Diff subroutine.**
- [ ] `subroutines/analysis/diff-vs-prior-run/SUBROUTINE.md` — resolution rule, diff schema, baseline sentinel shape.
- [ ] Read prior pack's findings.json + CSVs.
- [ ] Compute bucket delta, cluster shape diff, surge identity matching, brand share delta, toxic tail set diff, service-page coverage state changes.

**Workstream B — Documentation.**
- [ ] Add the operational note ("how the diff resolves the prior run") to the audit skill's `docs/` folder, OR append to `kit/INDEX.md`. Pick one location and document.

**Workstream C — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register.

**Workstream D — Verification.**
- [ ] First run against fixture: emits baseline sentinel.
- [ ] Second run with prior pack present (set up by faking a promoted pack): emits populated diff.
- [ ] Hard-fail on partial prior pack (missing one of the four artifacts).
- [ ] Surge identity matching: persistent surge across runs flagged correctly.

## Acceptance criteria

This sub-issue lands when:

1. `subroutines/analysis/diff-vs-prior-run` exists and is registered.
2. Resolution rule reads only from the canonical-pack path. No parallel registry.
3. Diff JSON schema includes all six dimensions.
4. Baseline sentinel is well-defined and renderer-interpretable.
5. Operational note documents the resolution strategy in skill docs or kit INDEX.
6. Hard-fail on partial prior pack with clear reason.

## Done means

[12]'s renderer reads the diff JSON, renders the Diff vs Prior Run section in both reports, and on first run renders the explicit "baseline run, no prior data" notice. [14]'s promotion subroutine knows it must include findings.json + classification CSV + cluster CSV + competitor benchmark CSV in the canonical pack so future diffs can resolve.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
