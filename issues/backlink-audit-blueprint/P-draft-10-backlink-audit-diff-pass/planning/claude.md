# Position

The diff pass looks like a small subroutine and is in fact a small subroutine — but the seed surrounds it with a sharp constraint: "use only existing framework constructs. Do not introduce a new 'previous run' registry or parallel state store." That constraint is the whole game. Get the resolution rule right and the diff is a pure function over two structured packs; get it wrong and we've quietly built a parallel state machine that future maintainers fight forever.

I take three positions:

1. **The deliverables tree IS the state store. Period.** No `prior_run.json` in the workspace. No "last run" marker in the skill's libraries. The diff subroutine reads from `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` and that's the only state it consults. This is the seed's explicit rule and the right architecture — promotion already defines "this run is canonical," so the canonical thing IS the prior run's record.

2. **Prior pack must contain the structured artifacts the diff reads.** [14]'s promotion list must include findings.json, classification CSV, cluster CSV, competitor benchmark CSV, and the run's diff JSON (so the next run's diff can compare against an already-diffed structure if needed for "diff stability over time"). The diff subroutine hard-fails on partial prior packs — better to surface the regression than to silently partial-diff.

3. **Surge cluster identity is by (window_start, window_end, anchor_count_bucket).** Two runs see the same surge if their surge clusters' windows overlap and anchor counts are within ±20%. Without a stable identity, "persistent surge across runs" can't be expressed, and the diff devolves into "old findings deleted, new findings added" which is uninformative.

The trap on this sub-issue is over-engineering. The diff is a structural transform over two JSON-and-CSV bundles; the temptation to add diff smoothing, change-significance scoring, or "what's notable" detection has to be resisted. Those are the renderer's job, not the diff subroutine's.

# Recommended Direction

**Resolution rule (verbatim contract):**

```
Input: current_run_artifacts, current_site_slug
Step 1: prior_pack_path = ".spec/shared/deliverables/seo/backlink-portfolio-audit/" + current_site_slug + "/"
Step 2: If not exists(prior_pack_path):
          return BaselineSentinel(current_run_id)
Step 3: For each required artifact (findings.json, classification.csv, cluster.csv, competitor-benchmark.csv):
          If not present in prior_pack_path:
            hard-fail with reason "prior pack incomplete; missing <artifact>"
Step 4: prior = parse all four artifacts
Step 5: current = parse current run's equivalent artifacts
Step 6: return RunDiff(current, prior)
```

That's it. No state file. No registry. The promotion path IS the state.

**RunDiff schema** (matches plan.md). Key clarifications:

- `bucket_distribution.delta` is signed integer count delta per bucket. Renderer can convert to ratio if it wants, but the diff stores raw counts.
- `cluster_shape` reports per-cluster current/prior counts plus added/removed cluster sets (clusters that appeared or disappeared between runs).
- `surge_clusters` partitions findings into new / resolved / persisting using surge cluster identity matching.
- `brand_share` reports the ratio (computed from prior bucket distribution and current bucket distribution) plus the signed delta. Renderer decides whether to surface.
- `toxic_tail` is a set diff over flagged_referring_domains from prior and current `patent-source-topicality` findings.
- `service_page_coverage` reports per-cluster state transitions.

**Baseline sentinel** is the empty-but-structurally-valid RunDiff with `baseline: true`. Renderer must check `baseline` first.

**Surge cluster identity matching:**

```
Given prior_surges: SurgeFinding[], current_surges: SurgeFinding[]:

For each prior surge S_p:
  Find current_surges S_c where:
    overlap(S_p.window, S_c.window) > 0.5    # 50% temporal overlap
    AND |S_p.anchor_count - S_c.anchor_count| / S_p.anchor_count < 0.2   # ±20%
  If match found: persisting_surges.append(S_c, with prior_match=S_p)
  Else: resolved_surges.append(S_p)

For each current surge S_c not matched above:
  new_surges.append(S_c)
```

This identity rule is the part most likely to need calibration after real-world use; document it as a "first cut, expect calibration" in the subroutine.

**Operational note location:**

Recommend a short `docs/diff-resolution.md` inside the audit skill rather than appending to `kit/INDEX.md` (which is the patent kit's responsibility). The `kit/INDEX.md` should stay focused on patent/data-study lookups.

```markdown
# How the diff vs prior run resolves the prior pack

[10]'s diff-vs-prior-run subroutine reads the prior canonical pack from:
  .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/

This path is set by [14]'s promote-deliverable subroutine. The deliverables tree
is the state store. There is no parallel registry, no prior_run key in manifest,
no separate run-history file.

If a prior pack is incomplete (missing one of: findings.json, classification.csv,
cluster.csv, competitor-benchmark.csv), the diff hard-fails with a structured reason.
Repair the prior pack manually; this is rare.

If no prior pack exists, the diff emits a baseline sentinel.
```

# Risks

- **Schema drift between runs.** A prior run promoted with an older findings.json shape; current run's diff parses it and field names mismatch. Mitigation: findings.json includes a schema version; diff hard-fails on incompatible version with structured reason.

- **Path resolution fragility.** Site slug normalisation must be identical between [04]'s `target-resolution` and [14]'s promotion path. Any inconsistency means the diff finds nothing for a target that has prior runs. Mitigation: site slug normalisation lives in one place ([04]); promotion and diff both read it from manifest.json rather than re-deriving.

- **Surge identity calibration.** The 50%/±20% rule is a guess. After real-world use, persisting surges might be too tightly matched (false negatives) or too loosely (everything looks persistent). Mitigation: the rule is documented as "first cut, expect calibration" with the calibration mechanism (a single config block in the subroutine).

- **Brand share delta noise.** A 0.5 percentage-point shift between runs is noise; the diff still reports it. Mitigation: don't filter at the diff layer — the renderer can choose to suppress small deltas. The diff is faithful; the renderer is editorial.

- **Partial prior packs leaking.** If [14]'s promotion fails partway through (one CSV promoted, another not), the next diff hard-fails. The user must repair manually. Mitigation: [14]'s promotion is transactional — either all artifacts move or none. This is [14]'s responsibility, but [10]'s contract makes the requirement visible.

- **Promotion path not yet stable when [10] is being authored.** [10] depends on [14]'s decision about the canonical pack contents. Resolution: this sub-issue's planning brief lists the required artifacts; [14]'s plan must include them all.

# Simpler Alternative

Store prior-run state in a `.cache/` folder under the workspace. Rejected — explicitly forbidden by the seed.

A second simpler alternative: only diff bucket distribution and cluster shape; skip surge, brand share, toxic tail, service-page coverage. Rejected because the seed names all six dimensions in the diff scope. Skipping any is a downgrade in scope.

A third simpler alternative: do the diff at render time, inside [12]. Rejected because the diff is structured data and other consumers (analyst tooling, future automation) might want it without invoking the renderer. Keeping the diff as a pure subroutine output gives downstream consumers something to read.

# Checklist

**Subroutine**
- [ ] `subroutines/analysis/diff-vs-prior-run/SUBROUTINE.md` — resolution rule, diff schema, baseline sentinel.
- [ ] Surge identity rule documented (50% overlap + ±20% count) with calibration note.
- [ ] Hard-fail on incomplete prior pack with structured reason.
- [ ] Hard-fail on incompatible findings.json schema version with structured reason.

**Documentation**
- [ ] `docs/diff-resolution.md` in the audit skill explaining the prior-pack resolution.

**Coordination with [14]**
- [ ] Cross-reference: [14]'s promotion list must include findings.json, classification CSV, cluster CSV, competitor benchmark CSV, plus the diff JSON itself.
- [ ] Cross-reference: [14]'s promotion is transactional (all or none).

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register the diff subroutine.

**Verification**
- [ ] First run against fixture target with no prior pack: emits baseline sentinel with `baseline: true`.
- [ ] Second run with prior pack present (set up by hand-promoting an earlier run): emits populated RunDiff.
- [ ] Surge identity matching: persistent surge across two runs is correctly flagged in `persisting_surges`.
- [ ] Hard-fail on partial prior pack (delete one artifact and re-run).
- [ ] Site-slug normalisation consistent: same target produces a hit on second run.
- [ ] No new state file created outside `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`.

**Sign-off prerequisites**
- [ ] Both consultants agree the resolution rule, RunDiff schema, surge identity rule, and partial-pack failure semantics.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Pending Codex's independent position.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
