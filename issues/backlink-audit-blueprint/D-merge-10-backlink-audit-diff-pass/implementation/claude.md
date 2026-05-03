# Position

Planning landed a clean contract: deterministic identity rules, hard-fail semantics, six dimensions, baseline sentinel, workspace-exclusion lock, `findings.json.run_id` as the only run-identity source. The implementation problem is now mostly about layout, sequencing, and three real bridges between the planning contract and the actual repo state.

I take five positions:

1. **The subroutine is a single markdown file, not a directory.** The planning brief writes `subroutines/analysis/diff-vs-prior-run/SUBROUTINE.md`. The actual convention in `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/` is a flat `.md` file per subroutine — `patent-surge-detection.md`, `patent-source-topicality.md`, `competitor-benchmark.md`, etc. — each with YAML frontmatter and a `## Procedure` body. [10] should match that: `subroutines/analysis/diff-vs-prior-run.md`. Introducing a sub-directory just for [10] is a layout regression the planning brief did not intend.

2. **The RunDiff schema lives in `libraries/`, not inside the subroutine file.** Mirror the existing pattern: `libraries/patent-finding-contract.md` is the shared schema for the four patent detectors. The subroutines reference the contract; they don't redefine it. [10]'s schema goes in `libraries/run-diff-contract.md` for the same reason — both [10] (the producer) and [12] (the consumer/renderer) need the same shape. Two consumers + one definition = library file.

3. **Doc location is now resolvable: `docs/diff-resolution.md`.** The planning brief left this open with a preference rule. The repo evidence resolves it: `kit/INDEX.md` is currently a "Kit Resolver Index" that lists per-kit resolvers (patent-reference, data-studies, humanizer-contract). It is *not* the audit skill's general operational index. The diff-resolution note is operational guidance about subroutine state resolution; placing it in `kit/INDEX.md` would conflate a resolver index with a procedure note. `docs/` exists with a `.gitkeep` waiting to be populated — that's the right home. The other location carries no pointer because no consumer needs to find this from the kit resolver index.

4. **There are three concrete bridges between planning's contract and the live skill's surfaces, and they need explicit ownership.** These were correctly named as dependencies in planning but the implementation has to wire them up:

   - **Cluster signature must be emitted somewhere upstream.** The contract says `cluster.csv` carries a `cluster_signature` column. Today, `cluster.csv` is produced by `analysis/anchor-cluster-keywords` (per repo evidence). That subroutine does not currently emit a signature column. Either we patch `anchor-cluster-keywords` as part of this issue, or we declare it a follow-up issue and have [10] hard-fail with `cluster.csv missing cluster_signature column` until the patch lands. Choice matters; pick one explicitly.

   - **Surge findings need a stable `anchor_count` (or equivalent) for the tier calculation.** The contract says `anchor_count_tier = floor(log2(anchor_count))`. The existing `patent-surge-detection.md` emits surge findings with `window_link_count`, `lookback_median_daily_count`, `surge_ratio` — but no field named `anchor_count`. The tier rule must pick a concrete field. My recommendation: use `window_link_count` (the count of links inside the surge window), since that maps most directly to "how big is this surge" and is already computed. Document the choice in `libraries/run-diff-contract.md` so the rule is unambiguous.

   - **Run identity (`run_id` in `findings.json`) is not yet emitted by anything.** The contract says both runs read `run_id` from `findings.json`. Today, `findings.json` is produced as part of the larger run pipeline (likely the orchestrator or whichever subroutine writes the canonical findings file). Adding a top-level `run_id` is a small upstream patch. Sequence: that patch lands before [10] is exercised against a second real run, otherwise the second-run hard-fail trips on a clean target.

5. **Toxic-tail fallback is detected by file existence, not by a feature flag.** Planning's no-config-knob principle applies here too. The diff inspects the prior pack: if `toxic-links-summary.json` exists, use it; if it does not exist and source-topicality findings are present in `findings.json`, use those with a documented temporary path. No config flag, no env var. The fallback evaporates automatically when [15]/[16] land and `toxic-links-summary.json` becomes part of every promoted pack.

The trap on this implementation is letting the markdown specification grow into a re-spec of planning. The subroutine file should be a thin procedural contract that points at the library for the schema and at the docs for the resolution note. The work is more wiring than authoring.

# Recommended Direction

## File layout

```
.claude/skills/test-audit-backlink-portfolio/
├── subroutines/
│   └── analysis/
│       └── diff-vs-prior-run.md              ← NEW: subroutine spec (frontmatter + procedure)
├── libraries/
│   └── run-diff-contract.md                  ← NEW: RunDiff schema, identity rules, sentinel
├── docs/
│   └── diff-resolution.md                    ← NEW: operational note (verbatim from plan.md)
├── kit/
│   └── fixtures/
│       └── diff-vs-prior-run/                ← NEW: fixture set
│           ├── INDEX.md
│           ├── baseline-no-prior-pack/
│           │   ├── current-run/{findings.json, classification.csv, cluster.csv, ...}
│           │   ├── prior-pack/                  (empty — exercises baseline)
│           │   └── expected-diff.json
│           ├── populated-second-run/
│           │   ├── current-run/...
│           │   ├── prior-pack/...
│           │   └── expected-diff.json
│           ├── partial-prior-pack-missing-cluster-csv/
│           │   ├── current-run/...
│           │   ├── prior-pack/                  (cluster.csv removed)
│           │   └── expected-error.txt
│           ├── schema-version-mismatch/
│           │   ├── current-run/...
│           │   ├── prior-pack/                  (findings.json with old schema_version)
│           │   └── expected-error.txt
│           ├── persisting-surge/
│           ├── new-surge-resolved-surge/
│           └── toxic-tail-changes/
└── scripts/
    └── verify-diff-fixture.py                ← NEW: fixture verifier (mirrors verify-canonical-pull-fixture.py)
```

No alternate canonical filenames. No directory under `subroutines/analysis/` for [10] alone.

## `subroutines/analysis/diff-vs-prior-run.md` (sketch)

```markdown
---
name: "analysis/diff-vs-prior-run"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Produce a structured RunDiff against the most recent prior canonical pack
  at .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/.
  Emits a baseline sentinel on first run.
inputs:
  required:
    - key: "current_run_artifacts"
      type: "RunArtifacts"
      description: "Current run's in-memory findings.json + CSV bundle, before [14] promotion."
    - key: "site_slug"
      type: "string"
      description: "Normalized site slug from prep/target-resolution."
outputs_written:
  - path: "<run_workspace>/diff.json"
    type: "RunDiff"
outputs:
  - key: "run_diff"
    type: "RunDiff"
    description: "In-memory RunDiff value; same content as diff.json."
---

# Subroutine: analysis/diff-vs-prior-run

## Purpose
Compute a structured run-over-run diff for the renderer. The diff has six
dimensions: bucket distribution, cluster shape, surge clusters, brand share,
toxic tail, service-page coverage. State store is the promoted deliverables
tree only — never workspaces.

## RunDiff Contract
This subroutine emits `RunDiff` per the contract defined in
`.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`.

## Required Inputs
| Input | Type | Description |
|---|---|---|
| `current_run_artifacts` | `RunArtifacts` | Current run's findings.json + CSVs |
| `site_slug` | string | Normalized site slug |

## Procedure

1. Resolve prior-pack path:
   `prior_pack_path := ".spec/shared/deliverables/seo/backlink-portfolio-audit/" + site_slug + "/"`
   The diff never opens `.spec/workspaces/...`.
2. If `prior_pack_path` does not exist, return `BaselineSentinel(current_run_id)`. Stop.
3. Verify required prior-pack artifacts exist; for each missing, hard-fail with
   `prior pack incomplete; missing <artifact>`.
4. For each prior artifact carrying a `schema_version`, hard-fail if incompatible
   with the current diff reader: `prior <artifact> schema_version=<v>, expected <e>`.
5. Verify current `findings.json` carries a `run_id`; hard-fail otherwise.
6. Toxic-tail source resolution: if prior pack has `toxic-links-summary.json`, use
   it; else fall back to `patent-source-topicality` findings in `findings.json`
   (documented temporary state until [15]/[16] land).
7. Compute each dimension per `libraries/run-diff-contract.md` rules.
8. Return `RunDiff`. Caller writes `diff.json` to current run workspace.

## Hard-fail behavior
See `libraries/run-diff-contract.md` § Hard-fail conditions.

## Operational note
See `docs/diff-resolution.md`.
```

## `libraries/run-diff-contract.md` (sketch)

Carries the full RunDiff TypeScript interface, identity rule definitions
(`cluster_signature`, `surge_signature`), the explicit choice that
`anchor_count := window_link_count` for the surge tier calculation, the baseline
sentinel shape, and the hard-fail condition list. This is the single source of
truth that [10] and [12] both reference.

## `docs/diff-resolution.md`

Verbatim content from `planning/plan.md` §Operational note location.

## Sequencing

```
Step 1  libraries/run-diff-contract.md       (schema + identity rules + sentinel)
Step 2  subroutines/analysis/diff-vs-prior-run.md  (subroutine spec, refs library)
Step 3  docs/diff-resolution.md              (operational note)
Step 4  kit/fixtures/diff-vs-prior-run/      (seven fixture cases)
Step 5  scripts/verify-diff-fixture.py       (fixture verifier)
Step 6  Coordination patches:
        - upstream patch: anchor-cluster-keywords emits cluster_signature column
        - upstream patch: findings.json carries run_id and schema_version
        - cross-issue note in [14] planning: required prior-pack artifact list
        - cross-issue note in [12] planning: renderer reads RunDiff via library
Step 7  meta-update-skill-subroutines registration
Step 8  Verification: run all fixture cases; assert match
```

Steps 1–5 can land in one issue branch. Step 6 splits into [10]'s direct upstream
patches (`anchor-cluster-keywords`, `findings.json` shape) and cross-issue
coordination notes that go in the corresponding issue's planning brief.

## Coordination handoffs

- **[14] (promotion):** confirm the canonical pack manifest matches §Required
  prior-pack artifacts in planning. Add `run_id` and `schema_version` to
  `findings.json` upstream so promotion carries them. Promotion remains transactional.
- **[12] (renderer):** renderer imports `RunDiff` from `libraries/run-diff-contract.md`.
  Renderer checks `baseline` first.
- **[04] (target-resolution):** `site_slug` is consumed from current run state, never re-derived.
- **[15]/[16] (toxicity):** when these land, they promote `toxic-links-summary.json` and
  `link-grades.json`. [10]'s file-existence check picks them up automatically; the
  source-topicality fallback path in `subroutines/analysis/diff-vs-prior-run.md`
  Step 6 carries a TODO that gets removed in a follow-up cleanup PR.
- **`anchor-cluster-keywords` (upstream):** patch to emit `cluster_signature` per
  the deterministic SHA1 rule. Ship as part of this issue if scope allows;
  otherwise file a sibling issue and have [10] hard-fail with a clear missing-column
  message until the patch lands.

# Risks

- **Cluster signature emission lives upstream of [10].** [10] reads but does not write the signature. If `anchor-cluster-keywords` does not emit it before [10] is exercised end-to-end, the second-run path fails with `cluster.csv missing cluster_signature column`. Mitigation: include the upstream patch in this issue's branch, or file a tracking sub-issue and add an explicit "blocker for end-to-end verification" note in [10]'s subroutine spec.

- **`anchor_count` field choice may not match intent.** I'm picking `window_link_count` for the surge tier calc because it is the existing field that most directly maps to "how big is this surge." If the intended semantics were different (e.g., distinct anchor texts, not link count), the tier produces wrong matches. Mitigation: document the choice in the library file with a one-line rationale; flag in the subroutine procedure as the canonical input to `floor(log2(...))`.

- **Schema-version bootstrap.** First run with `schema_version=1` has nothing to compare. Second run reads prior `schema_version` from a pack that may pre-date the field. Mitigation: treat absent `schema_version` on prior artifacts as `schema_version=0`; current diff reader's `expected_v` is `1`; mismatch triggers the hard-fail path. The first hard-fail after introducing this field is expected and is exactly the surfacing behavior we want.

- **`run_id` bootstrap.** Same shape — current `findings.json` may not carry a `run_id` field today. The first run that ships with the [10] subroutine must include the upstream patch that adds `run_id` to `findings.json` writers, otherwise the very first run hard-fails on `current findings.json missing run_id`. Mitigation: bundle the upstream patch in this issue, or stage [10] behind it.

- **Toxic-tail file-existence detection coupling.** The fallback evaporates the moment `toxic-links-summary.json` shows up in a promoted pack. If [15]/[16] ship the file but its shape is not what [10] expects, [10] silently switches to a path that fails on schema_version. Mitigation: when [15]/[16] are merged, the very first prior pack that includes `toxic-links-summary.json` will trigger the schema_version check; the failure surfaces immediately. The TODO removed in cleanup is the only manual step.

- **Fixture maintenance burden.** Seven fixture cases is a lot. Each requires a current-run bundle, a (possibly malformed) prior pack, and an expected output. Mitigation: factor a shared fixture helper in `scripts/verify-diff-fixture.py` so each case is data-only, not boilerplate.

- **Documentation duplication trap.** The schema appears in three places: `libraries/run-diff-contract.md` (canonical), `subroutines/analysis/diff-vs-prior-run.md` (referenced via "see library"), `docs/diff-resolution.md` (operational, no schema). Mitigation: enforce the rule that only the library file holds the typescript interface; the others reference it.

- **Skill name disambiguation.** The skill is `test-audit-backlink-portfolio`. The `test-` prefix may indicate this is the active audit skill being built (vs. a future production rename). Implementation should match the current skill name and not preemptively rename.

# Simpler Alternative

**Inline the schema in the subroutine .md (no separate library file).** Trade-off: one fewer file, but the renderer in [12] now has to either re-declare the schema or import from a subroutine spec — both worse than importing from `libraries/`. Reject. The library file is one extra file for a real win.

**Skip cluster signature emission upstream; let [10] compute signatures on-the-fly from cluster.csv contents.** Trade-off: [10] re-derives `sha1(normalized_label + sorted_member_anchor_set)` each run from the raw cluster contents. Works if `cluster.csv` already carries label + member anchors as columns. Risk: re-derivation in two places (during cluster generation and during diff) drifts; one place must own normalization. Reject — the planning contract says `cluster.csv` carries the signature column; honour it.

**Combine all six dimension diffs into one large procedure block in the .md.** Trade-off: shorter file. Risk: hard to reason about per-dimension verification, harder for fixtures to target a single dimension. Reject — keep each dimension as its own clearly-headed procedure section.

**Drop the `diff.json` from the canonical pack** (planning lists it). Trade-off: smaller pack, no diff history accumulation. Risk: any future need for "diff of diffs" or audit trail of diff outputs requires a separate issue. Hold per planning — the cost is one small file, the benefit is forward-compatible.

# Checklist

**Workstream A — Schema and contract.**
- [ ] `libraries/run-diff-contract.md` — RunDiff TypeScript interface (full), `BucketDistribution`, `BucketDelta`, `SurgeFinding` re-export, baseline sentinel shape, identity rules (`cluster_signature` SHA1 derivation, `surge_signature` `(week_bucket, anchor_count_tier)` with explicit `anchor_count := window_link_count`), hard-fail condition list, schema_version semantics (absent → 0; current expected → 1).
- [ ] One-line rationale for the `anchor_count := window_link_count` choice.
- [ ] No documentation duplication: schema lives only here.

**Workstream B — Subroutine spec.**
- [ ] `subroutines/analysis/diff-vs-prior-run.md` — YAML frontmatter (name, parent_skill, version, subroutine_kind, description, inputs, outputs_written, outputs).
- [ ] Body sections: Purpose, RunDiff Contract reference, Required Inputs, Procedure (six numbered steps including workspace-exclusion lock and toxic-tail file-existence detection), Hard-fail behavior reference, Operational note reference.
- [ ] No re-spec of the schema in this file; only references.

**Workstream C — Operational note.**
- [ ] `docs/diff-resolution.md` — verbatim content from `planning/plan.md` §Operational note location.
- [ ] No pointer in `kit/INDEX.md` (it is a kit resolver index, not a general operational index).

**Workstream D — Fixtures.**
- [ ] `kit/fixtures/diff-vs-prior-run/INDEX.md` — index of fixture cases.
- [ ] Case 1: `baseline-no-prior-pack/` — empty `prior-pack/`, expected baseline sentinel.
- [ ] Case 2: `populated-second-run/` — full prior pack + current run, expected populated RunDiff.
- [ ] Case 3: `partial-prior-pack-missing-cluster-csv/` — expected hard-fail message.
- [ ] Case 4: `schema-version-mismatch/` — `findings.json` with `schema_version=0`, expected hard-fail.
- [ ] Case 5: `persisting-surge/` — same `(week_bucket, anchor_count_tier)` in both runs, expected `persisting_surges` placement.
- [ ] Case 6: `new-and-resolved-surge/` — surge in only one run, expected `new_surges` and `resolved_surges` placement.
- [ ] Case 7: `toxic-tail-changes/` — `toxic-links-summary.json` flagged-domain set differs between runs, expected diff sets correct.
- [ ] All fixtures use realistic-shape data; copy structure from existing `kit/fixtures/canonical-pull/` where applicable.

**Workstream E — Verification script.**
- [ ] `scripts/verify-diff-fixture.py` — mirrors `scripts/verify-canonical-pull-fixture.py`; iterates fixture cases; loads expected output; asserts match (or expected error).
- [ ] CI-runnable, exits non-zero on any case failure.

**Workstream F — Upstream patches.**
- [ ] `subroutines/analysis/anchor-cluster-keywords.md` (or wherever `cluster.csv` is emitted) updated to emit `cluster_signature` column per the SHA1 rule. If out of scope, file a sibling issue and add an explicit blocker note in [10]'s subroutine spec.
- [ ] `findings.json` writer (current location TBD during implementation) emits top-level `run_id` and `schema_version`.

**Workstream G — Coordination.**
- [ ] Cross-reference notice on [14]'s planning brief: required prior-pack artifacts list + transactional promotion + signature column + run_id + schema_version.
- [ ] Cross-reference notice on [12]'s planning brief: renderer imports `RunDiff` from `libraries/run-diff-contract.md`; checks `baseline` first.
- [ ] Cross-reference notice on [04]'s planning brief: site_slug is the single source of truth.
- [ ] Cross-reference TODO in `subroutines/analysis/diff-vs-prior-run.md` Step 6 for the [15]/[16] toxic-tail fallback removal.

**Workstream H — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register `analysis/diff-vs-prior-run`.
- [ ] Verify the registration index lists the new subroutine.

**Workstream I — Verification.**
- [ ] All fixture cases pass under `scripts/verify-diff-fixture.py`.
- [ ] `kit-smoke-check.py` still passes (no regression in kit resolver index).
- [ ] Workspace-exclusion: assert the diff procedure has no read of `.spec/workspaces/...` (grep audit).
- [ ] No new state file outside the canonical pack path (audit at fixture level).
- [ ] Identity rules are deterministic: re-running a fixture twice produces byte-identical diff output.

**Sign-off prerequisites.**
- [ ] Both consultants agree the file layout (single .md subroutine, library schema, docs operational note, kit/fixtures, scripts verifier).
- [ ] Both consultants agree the upstream patch ownership (signature column, run_id, schema_version) — included here vs. sibling issue.
- [ ] Both consultants agree the `anchor_count := window_link_count` choice for surge tier.
- [ ] User approves the implementation plan before execution begins.

## Rebuttal Addendum

Codex's position converges with mine on the architectural questions and lands three real tightening points. I concede three; one position holds; one is genuinely open and needs synthesis to resolve.

**Strong convergence (no fork).** Both positions agree on:

- Single `.md` file at `subroutines/analysis/diff-vs-prior-run.md`, not a directory.
- `docs/diff-resolution.md` as the one canonical operational note; no pointer in `kit/INDEX.md` because that file is provably a kit resolver index, not a general operational index.
- Both run identities from `findings.json.run_id`; `manifest.json` never read.
- Workspace-exclusion lock; `.spec/workspaces/...` never opened.
- HALT on missing prior-pack artifacts, on incompatible `schema_version`, on missing current `run_id`, with errors that name the offending artifact.
- `site_slug` consumed from current run state (`prep/target-resolution`'s output), never locally re-normalized.
- Six dimensions; top-level `added_clusters`/`removed_clusters` in `cluster_shape`.
- Surge identity uses upstream `surge_id` when present, else deterministic `(week_bucket, anchor_count_tier)`. No fuzzy matching, no config knob.
- `implementation/plan.md` must be repaired (rewritten from the synthesized planning brief plus consultant input) before `implement-issue` runs. The placeholder is not executable.

That covers most of the contract. The remaining four points are where we differ in detail.

**Concede 1 — Upstream patches belong to sibling issues, not to [10]'s branch.** My position offered two options: bundle the upstream patches (`anchor-cluster-keywords` emitting `cluster_signature`, `findings.json` writer emitting `run_id` + `schema_version`) inside this issue, OR file sibling issues and have [10] hard-fail with clear messages. Codex argues firmly for the second: "If implementation discovers existing cluster rows only expose `cluster_id`, the implementation plan should route that dependency back to the cluster-producing issue rather than inventing a local signature." Codex is right. [10] is a contract producer. Bundling upstream patches inside [10]'s branch turns this issue into a multi-subroutine refactor and conflates the contract with its dependencies. The cleaner split: [10] ships the contract; sibling issues (or new sub-issues filed before [10] ships) wire upstream emitters. [10]'s subroutine spec lists each upstream contract gap as an explicit "blocker for end-to-end verification" with the target sibling issue named, so the gaps don't get lost. End-to-end runs hard-fail by design until the upstream issues complete — that surface behavior is exactly the planning principle, and it pushes the integration cost into the right place.

**Concede 2 — `outputs_written` path should be concrete.** My sketch wrote `<run_workspace>/diff.json` as a generic placeholder. Codex pins it down: `seo/<site-slug>/backlink-pulls/<run_id>/analysis/diff.json`. Codex's concrete form matches the existing run-workspace structure (this is what `<run_workspace>` would resolve to in practice) and gives the implementer no ambiguity. Concede; the YAML frontmatter `outputs_written.path` becomes the concrete form.

**Concede 3 — Toxic-tail bridge as deterministic implementation state, not runtime fallback.** My position framed the [15]/[16] gap as a runtime detection: if `toxic-links-summary.json` exists in the prior pack, use it; otherwise fall back to source-topicality. Codex correctly flags this as a hidden behavioral knob — two runs with the same input data but different prior-pack contents would produce different toxic-tail diff outputs based on filesystem state. That violates the planning brief's "Identity rules are deterministic" and "no calibratable behavioral knobs" rules. The corrected framing: at any given commit, [10] is hard-coded to exactly one toxic-tail source.

- If [15]/[16] are landed at [10] implementation time, [10] is written against `toxic-links-summary.json`. End of story.
- If [15]/[16] are NOT landed at [10] implementation time, [10] is written against source-topicality findings, with a prominent `## Temporary implementation state` section in the subroutine spec naming a follow-up cleanup issue that switches the source when [15]/[16] land. No runtime branch.

This makes [10]'s behavior fully determined by the commit, not by filesystem accidents. Concede Codex's framing.

**Hold — `anchor_count := window_link_count`.** Codex's checklist says "derive `(week_bucket, anchor_count_tier)` from the surge finding metrics" but does not pin down which field is the `anchor_count` input. The planning brief uses `anchor_count` abstractly. The existing `patent-surge-detection.md` emits `window_link_count`, `lookback_median_daily_count`, and `surge_ratio` — none named `anchor_count`. Some concrete field has to feed the `floor(log2(...))` tier rule. My recommendation is `window_link_count` because it most directly maps to "how big is the surge inside the window." If Codex prefers a different field (or to add a new `anchor_count` field upstream), the synthesis needs to pick. As-is, this is genuinely open and the implementation cannot proceed without a choice. I keep `window_link_count` as the proposal pending synthesis.

**Add — Missing-current-run-id verification case.** Codex's verification list calls out a case Claude's seven-fixture set did not explicitly enumerate: "missing-current-run-id failure." This is a real case (current `findings.json` lacks `run_id`, expected hard-fail). Add it as Case 8 to the fixture set. Claude's `Workstream D — Fixtures` checklist should grow to eight cases.

**Add — Confirm registration path during execution.** Codex's checklist says both "Add `analysis/diff-vs-prior-run` to the `SKILL.md` subroutine table" and "Run the repo's subroutine-registration/update step if available." Mine said "Run `meta-update-skill-subroutines`." These may be the same operation (the meta tool may edit `SKILL.md`), or there may be two surfaces (a hand-maintained table plus a registry the meta tool updates). The implementation should verify the canonical registration path against the actual repo state at execution time. Not a contract dispute; a verification step.

**Codex's "Simpler Alternative" position.** Codex proposes: ship only the subroutine markdown contract, the `SKILL.md` registry row, and `docs/diff-resolution.md`. No fixtures. No verification script. No upstream patches. Let [14] pick up the registered subroutine during final phase wiring. I disagree on dropping fixtures and the verification script. The existing skill ships `kit/fixtures/canonical-pull/` and `scripts/verify-canonical-pull-fixture.py` for the data-pull subroutine; mirroring that pattern for [10] is convention-following, not feature creep. Without fixtures, the "deterministic and reproducible across environments" acceptance criterion has no proof. Hold Claude's seven-fixture set (now eight, after adding Codex's missing-run-id case) plus `scripts/verify-diff-fixture.py`.

**Net effect on the implementation brief at synthesis.** Five concrete adjustments to my position:

1. Drop upstream patches from [10]'s branch; route them to sibling issues; keep an explicit "blockers for end-to-end verification" section in the subroutine spec naming each gap.
2. Use Codex's concrete `outputs_written.path`: `seo/<site-slug>/backlink-pulls/<run_id>/analysis/diff.json`.
3. Reframe the toxic-tail bridge: at any given commit, exactly one source. The [15]/[16] switch is a follow-up issue, not a runtime branch.
4. Grow the fixture set from 7 to 8 cases (add missing-current-run-id).
5. Note the registration-path verification step.

The `anchor_count := window_link_count` choice stays open and must be resolved at synthesis (or escalated to the user if neither side can produce evidence beyond intuition).

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-03: Initial independent implementation position written from the synthesized `planning/plan.md`, the placeholder `implementation/plan.md`, and live repo evidence in `.claude/skills/test-audit-backlink-portfolio/` (subroutine convention is single .md files; library contract pattern from `libraries/patent-finding-contract.md`; `kit/INDEX.md` confirmed scoped as kit resolver index; surge findings carry `window_link_count` not `anchor_count`).
- 2026-05-03: Rebuttal addendum written against Codex's independent implementation position. Concedes upstream-patch scope (route to sibling issues), concrete `outputs_written.path`, and toxic-tail bridge framing (deterministic implementation state, not runtime fallback). Adds missing-current-run-id fixture case. Holds the `anchor_count := window_link_count` recommendation pending synthesis. Holds Claude's fixture set + verification script against Codex's "simpler alternative" of dropping fixtures.
