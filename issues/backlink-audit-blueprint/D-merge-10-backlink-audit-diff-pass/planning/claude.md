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

Codex's independent position lands six contract-tightening points. Five are correct and I concede; one I push back on; the rest of my position holds.

**Concede 1 — `manifest.json` is the wrong source for `prior_run_id`.** My plan said `prior_run_id` comes from the prior pack's manifest. Codex is right that this conflicts with [14]'s explicit decision to keep `manifest.json` out of the promoted canonical pack. The fix is small and should land before I-draft: `findings.json` carries `run_id` as a top-level field, both runs read it from there, and `manifest.json` stays run-internal. Drop `manifest.json` from the required prior-pack artifact list. This also resolves the "manifest dependency risk" Codex flagged — the diff never opens a manifest.

**Concede 2 — Path normalisation to shared deliverables only.** The parent seed has older `.spec/workspaces/...` wording in places, and my plan didn't say "and only shared deliverables, never workspaces" loudly enough. Codex is right that this needs to be stated once, verbatim, with a non-negotiable lock: `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` is the only path the diff inspects. The diff never reads the workspace-local run folder, even if a recent run has not been promoted. Add this lock to the resolution rule and to the operational note.

**Concede 3 — Schema shape: `added_clusters` and `removed_clusters` belong at the top level of `cluster_shape`, not nested per-cluster.** This is a straight bug in `plan.md`'s schema sketch. Per-cluster entries describe one cluster's current/prior/delta counts. The set of clusters that appeared or disappeared between runs is a single global pair of arrays, not a copy inside every cluster object. The corrected shape:

```typescript
cluster_shape: {
  added_clusters: string[];
  removed_clusters: string[];
  per_cluster: {
    [cluster_id: string]: {
      current_count: number;
      prior_count: number;
      delta: number;
    };
  };
}
```

**Concede 4 — Cluster identity needs a deterministic signature, not a human-readable id.** Codex is right that human-readable cluster ids can drift if clustering is regenerated, which would make the diff report false `added_clusters` and `removed_clusters`. The fix: cluster identity is `hash(normalized_label + sorted_member_anchor_set)`. Two runs that produce the same label over the same anchor set hash to the same id and match cleanly. Two runs where the same label covers different anchors are correctly reported as different clusters. The signature lives in `cluster.csv` or in `findings.json`'s cluster section — [14]'s promotion contract must include it. Document this in `SUBROUTINE.md` alongside the surge identity rule.

**Concede 5 — Toxic-tail diffing should consume `toxic-links-summary.json` once [15]/[16] land.** My plan tied toxic-tail to source-topicality only. Codex is right that the blueprint's later cross-edits ([15] link grading, [16] toxicity tiering) consolidate toxic outputs into `toxic-links-summary.json` and `link-grades.json`, with the summary explicitly promoted for [10] to consume. Diffing source-topicality alone would under-cover the toxic system the blueprint now plans. Concrete adjustment with a sequencing caveat:

- The [10] contract treats `toxic-links-summary.json` as the canonical toxic-tail source.
- The diff schema's `toxic_tail` dimension keys on the summary's flagged-domain set (sets: new, no-longer-flagged, persistent).
- If [15]/[16] are still in P-draft when [10] is implemented, [10]'s `SUBROUTINE.md` references `toxic-links-summary.json` as the eventual contract; the implementation falls back to source-topicality only as a documented temporary state with a TODO that is removed when [15]/[16] land.
- Add `toxic-links-summary.json` and `link-grades.json` to the required-prior-artifact list, gated on the [15]/[16] sequencing.

**Push back — Documentation location.** Codex prefers `kit/INDEX.md` if it already exists from [02], with `docs/diff-resolution.md` only if the note grows. I disagree on placement, agree on the one-canonical-note rule. `kit/INDEX.md` is the patent kit's index — its scope is patent and data-study lookups for analysts running an audit. The diff-resolution note is operational guidance about how a subroutine resolves prior state from the deliverables tree. Mixing audit-skill subroutine internals into the patent kit's index conflates two separate concerns and makes `kit/INDEX.md` accrete every cross-cutting note over time. Keep `docs/diff-resolution.md` as the canonical home; have `kit/INDEX.md` carry at most a one-line pointer (`See docs/diff-resolution.md for [10]'s prior-pack resolution`) if cross-discoverability matters. This honours Codex's "one canonical note" rule while keeping the patent kit's index scoped.

**Hold — Surge identity matching specifics.** Codex asked for "a documented stable signature" without endorsing or rejecting the 50% temporal overlap + ±20% anchor-count rule. I keep that rule as the first cut, kept in a single config block in the subroutine for calibration after real-world use. Codex's general point — that the rule must be documented — is honoured by my plan; the specific thresholds are an empirical question that gets answered after the second or third real run.

**Hold — Hard-fail on partial prior packs.** Codex agreed on this point in its risks ("Partial-pack ambiguity"). No conflict; reinforced.

**Hold — Six diff dimensions.** Codex agreed on the dimension count and added a useful tightening: each dimension must name its source artifact and field. I incorporate Codex's source-field mapping verbatim into the `plan.md` rewrite under deliverables.

**Net effect on `plan.md` for the synthesis pass.** Five concrete edits land before synthesis: drop `manifest.json` from the required list, move run-id ownership into `findings.json`, normalise the prior-pack path with a workspace-exclusion lock, restructure `cluster_shape` to lift global arrays out of per-cluster entries, and add deterministic cluster-id signatures plus the `toxic-links-summary.json` + `link-grades.json` required-artifact additions (with the [15]/[16] sequencing caveat). The documentation-location decision stays a small fork unless the user wants to overrule.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-05-03: Rebuttal addendum written against Codex's independent position. Concedes manifest dependency, path normalisation, schema shape (cluster arrays), deterministic cluster identity, and toxic-tail alignment with [15]/[16]. Pushes back on documentation-location preference. Holds on surge identity thresholds and partial-pack hard-fail.
