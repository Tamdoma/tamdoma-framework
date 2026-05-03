# Implementation Plan — 10 backlink-audit-diff-pass

## Inherited Intent Snapshot

**Requested change.** Add `analysis/diff-vs-prior-run` to `test-audit-backlink-portfolio` so both reports include a structured run-over-run diff against the most recent prior canonical pack at `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`, with an explicit baseline sentinel on first run.

**Execution outcome sought.** Ship a deterministic diff producer that reads only the current run's in-memory artifacts plus the promoted prior pack, writes `RunDiff` to `seo/<site-slug>/backlink-pulls/<run_id>/analysis/diff.json`, returns the same value to the caller, and hard-fails on partial prior packs, schema-version mismatches, or missing current `run_id`. State store is the deliverables tree only — never workspaces.

**Why this implementation matters now.** The renderer in [12] cannot emit a Diff vs Prior Run section without this contract. Planning landed the resolution rule, the six-dimension RunDiff schema, the deterministic identity rules, and the workspace-exclusion lock. The implementation problem is wiring those into the live skill's flat-subroutine + library-contract conventions without re-speccing planning, without inventing a parallel state store, and without bundling upstream emitter patches that belong to sibling issues.

**Constraints and exclusions.**
- `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` is the only path read for prior state. `.spec/workspaces/...` is never opened.
- `manifest.json` is not consumed and is not part of the canonical pack. Both run identities flow through `findings.json.run_id`.
- `site_slug` is consumed verbatim from the resolved current run state (`prep/target-resolution`'s output). [10] never re-normalizes.
- No calibratable behavioral knobs. Surge identity is `(week_bucket, anchor_count_tier)`, cluster identity is `sha1(normalized_label + "|" + sorted_member_anchor_set.join(","))`. No fuzzy matching.
- Schema for `RunDiff` lives in exactly one file (`libraries/run-diff-contract.md`). The subroutine spec references it; nothing else duplicates the TypeScript interface.
- Operational note lives in exactly one file (`docs/diff-resolution.md`). `kit/INDEX.md` is a kit resolver index and carries no pointer.
- Upstream emitter gaps (cluster signature column, `findings.json.run_id`, `findings.json.schema_version`) are routed to sibling issues, not patched inside this branch. [10]'s subroutine spec lists each gap as an explicit "blocker for end-to-end verification" with the target sibling issue named.
- At any given commit, [10] is hard-coded to exactly one toxic-tail source. The [15]/[16] switchover is a follow-up cleanup issue, not a runtime branch driven by file existence.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Mirror existing skill conventions: flat `.md` subroutines, `libraries/` for shared schemas, `docs/` for operational notes, `kit/fixtures/<name>/` plus `scripts/verify-<name>-fixture.py` for verification.

**Execution trigger.** User approves this implementation plan. Both consultants converged on file layout, library schema, docs location, sibling-issue routing for upstream gaps, deterministic identity rules, and deterministic single-source toxic-tail wiring. `anchor_count := window_link_count` resolved by Codex's rebuttal accepting Claude's recommendation.

## Implementation scope

In scope (this branch):

- `subroutines/analysis/diff-vs-prior-run.md` — flat subroutine spec with YAML frontmatter and procedure.
- `libraries/run-diff-contract.md` — single source of truth for the `RunDiff` TypeScript interface, identity rules, baseline sentinel, hard-fail conditions, and the `anchor_count := window_link_count` mapping.
- `docs/diff-resolution.md` — one canonical operational note about prior-pack resolution.
- `kit/fixtures/diff-vs-prior-run/` — eight fixture cases covering baseline, populated second run, partial prior pack, schema mismatch, surge persistence, surge new/resolved, toxic-tail set diff, missing current run id.
- `scripts/verify-diff-fixture.py` — fixture verifier mirroring `scripts/verify-canonical-pull-fixture.py`.
- `SKILL.md` registry update for `analysis/diff-vs-prior-run`.
- Cross-issue coordination notes filed against [04], [12], [14], [15], [16] planning briefs naming the contract surfaces [10] depends on.

Out of scope (route elsewhere):

- Patching `anchor-cluster-keywords.md` or any other current subroutine to emit `cluster_signature`. Locate the real cluster artifact writer during execution; if no writer exists today, file a sibling issue rather than patching the nearest plausible file.
- Patching the `findings.json` writer to emit top-level `run_id` and `schema_version`. Same routing rule.
- Modifying `patent-surge-detection.md`. The library file documents that `anchor_count := window_link_count` is consumed from existing surge findings; only edit the surge subroutine if execution discovers `window_link_count` is genuinely missing from the findings stream.
- The renderer in [12].
- Promotion mechanics in [14].
- Toxic outputs consolidation in [15]/[16].

## Non-goals

- No "prior_run" registry or state store anywhere on disk.
- No directory under `subroutines/analysis/` for [10]. Single flat `.md` file matching the existing convention.
- No content duplication. Schema lives only in `libraries/run-diff-contract.md`. Operational prose lives only in `docs/diff-resolution.md`.
- No file-existence runtime branching for toxic-tail source selection. The source is fixed at commit time.
- No bundled upstream emitter patches inside this branch.
- No diff smoothing, change-significance scoring, or "what's notable" detection. Editorial decisions belong to the renderer.

## Deliverables

### D1. Subroutine spec — `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md`

YAML frontmatter (matches existing analysis subroutine convention):

```yaml
---
name: "analysis/diff-vs-prior-run"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Produce a structured RunDiff against the most recent prior canonical pack
  at .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/.
  Emits a baseline sentinel on first run. State store is the deliverables
  tree only — never workspaces.
inputs:
  required:
    - key: "current_run_artifacts"
      type: "RunArtifacts"
      description: |
        Current run's in-memory findings.json + classification.csv + cluster.csv +
        competitor-benchmark.csv (+ toxic-links-summary.json + link-grades.json
        when available), before [14] promotion.
    - key: "site_slug"
      type: "string"
      description: |
        Normalized site slug consumed verbatim from current run state
        (prep/target-resolution's output). Never re-normalized locally.
outputs_written:
  - path: "seo/<site-slug>/backlink-pulls/<run_id>/analysis/diff.json"
    type: "RunDiff"
outputs:
  - key: "run_diff"
    type: "RunDiff"
    description: "In-memory RunDiff value; same content as diff.json."
---
```

Body sections (in order):

1. `# Subroutine: analysis/diff-vs-prior-run`
2. `## Purpose` — six dimensions, deliverables-tree-only state store, workspace exclusion.
3. `## RunDiff Contract` — one paragraph that points at `libraries/run-diff-contract.md`. No interface duplication.
4. `## Required Inputs` — table mirroring frontmatter.
5. `## Procedure` — eight numbered steps:
   1. Resolve `prior_pack_path := ".spec/shared/deliverables/seo/backlink-portfolio-audit/" + site_slug + "/"`. Workspace path explicitly excluded.
   2. If `prior_pack_path` does not exist, return `BaselineSentinel(current_run_id)`. Stop.
   3. Verify each required prior-pack artifact exists; for each missing, hard-fail with `prior pack incomplete; missing <artifact>`.
   4. For each prior artifact carrying `schema_version`, hard-fail with `prior <artifact> schema_version=<v>, expected <expected_v>` on incompatibility.
   5. Verify current `findings.json` carries `run_id`; hard-fail with `current findings.json missing run_id` otherwise.
   6. Toxic-tail source selection (deterministic at this commit; see "Temporary implementation state" below).
   7. Compute each of the six dimensions per `libraries/run-diff-contract.md` rules.
   8. Return `RunDiff`. Caller writes `diff.json` to `seo/<site-slug>/backlink-pulls/<run_id>/analysis/diff.json`.
6. `## Hard-fail behavior` — one paragraph that points at `libraries/run-diff-contract.md` § Hard-fail conditions.
7. `## Blockers for end-to-end verification` — explicit list naming each upstream gap and target sibling issue:
   - `cluster.csv` must carry `cluster_signature` column. Owner: cluster artifact writer (located during execution). If no writer exists today, file a sibling issue.
   - `findings.json` must carry top-level `run_id` and `schema_version`. Owner: `findings.json` writer (located during execution).
   - `toxic-links-summary.json` and `link-grades.json` must be promoted by [14] once [15]/[16] land.
8. `## Temporary implementation state` — names the toxic-tail source for this commit (source-topicality findings if [15]/[16] are not yet landed; `toxic-links-summary.json` if they are). Names the cleanup issue that flips the source if applicable. No runtime branch.
9. `## Operational note` — one-line pointer to `docs/diff-resolution.md`.

### D2. Library schema — `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`

Mirrors the existing `libraries/patent-finding-contract.md` shape. Sections:

1. Purpose — single source of truth for `RunDiff`; consumed by [10] (producer) and [12] (renderer).
2. `RunDiff` TypeScript interface (full, verbatim from `planning/plan.md` § RunDiff schema).
3. `BucketDistribution` and `BucketDelta` interfaces.
4. Re-export of `SurgeFinding` from existing surge findings shape.
5. Cluster identity — deterministic `cluster_signature = sha1(normalized_label + "|" + sorted_member_anchor_set.join(","))` with normalization rules (lowercase label, whitespace collapse, punctuation strip; lexicographic anchor sort).
6. Surge identity — deterministic `surge_signature = (week_bucket, anchor_count_tier)` with `week_bucket = ISO week of window_start` and `anchor_count_tier = floor(log2(anchor_count))`. Documented field mapping: `anchor_count := window_link_count` from existing surge findings (rationale: `window_link_count` is the count of links inside the surge window, maps directly to "how big is this surge", and is already emitted by `patent-surge-detection.md`). Upstream `surge_id` used directly when present.
7. Baseline sentinel shape (verbatim from planning).
8. Hard-fail conditions (three numbered cases from planning).
9. Schema version semantics — absent `schema_version` on prior artifact treated as `schema_version=0`; current diff reader's `expected_v=1`; mismatch hard-fails. The first run after introducing this field deliberately surfaces.

### D3. Operational note — `.claude/skills/test-audit-backlink-portfolio/docs/diff-resolution.md`

Verbatim content from `planning/plan.md` § Operational note location. No schema, no procedure body — only resolution prose, workspace-exclusion lock, hard-fail surface, baseline-sentinel surface.

### D4. Fixture set — `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/diff-vs-prior-run/`

```
kit/fixtures/diff-vs-prior-run/
├── INDEX.md                                         # case index
├── 01-baseline-no-prior-pack/
│   ├── current-run/{findings.json, classification.csv, cluster.csv, competitor-benchmark.csv, ...}
│   ├── prior-pack/                                  # empty — exercises baseline path
│   └── expected-diff.json                           # baseline sentinel
├── 02-populated-second-run/
│   ├── current-run/...
│   ├── prior-pack/...
│   └── expected-diff.json                           # populated RunDiff with all six dimensions
├── 03-partial-prior-pack-missing-cluster-csv/
│   ├── current-run/...
│   ├── prior-pack/                                  # cluster.csv removed
│   └── expected-error.txt                           # "prior pack incomplete; missing cluster.csv"
├── 04-schema-version-mismatch/
│   ├── current-run/...
│   ├── prior-pack/                                  # findings.json with schema_version=0
│   └── expected-error.txt                           # "prior findings.json schema_version=0, expected 1"
├── 05-persisting-surge/
│   ├── current-run/...                              # surge with (2025-W48, 4)
│   ├── prior-pack/...                               # surge with same (2025-W48, 4)
│   └── expected-diff.json                           # placement in persisting_surges
├── 06-new-and-resolved-surge/
│   ├── current-run/...                              # surge in current only
│   ├── prior-pack/...                               # different surge in prior only
│   └── expected-diff.json                           # placements in new_surges and resolved_surges
├── 07-toxic-tail-changes/
│   ├── current-run/...
│   ├── prior-pack/...                               # different flagged-domain set
│   └── expected-diff.json                           # toxic_tail set diff correct
└── 08-missing-current-run-id/
    ├── current-run/                                 # findings.json without run_id
    ├── prior-pack/...
    └── expected-error.txt                           # "current findings.json missing run_id"
```

All fixtures use realistic-shape data; copy structure from existing `kit/fixtures/canonical-pull/` where applicable. Fixture data is the only per-case content; verifier logic is shared.

### D5. Verification script — `.claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`

Mirrors `scripts/verify-canonical-pull-fixture.py`. CI-runnable. For each case folder:

- If `expected-diff.json` is present: run the diff subroutine against `current-run/` + `prior-pack/`; assert byte-identical match against `expected-diff.json`.
- If `expected-error.txt` is present: run and assert hard-fail with the exact structured error message.

Exits non-zero on any case failure.

### D6. Skill registration

Run the repo's canonical subroutine-registration path. Verify at execution time which surfaces (`SKILL.md` subroutine table, `meta-update-skill-subroutines` tool, or both) need updating. Only one canonical registration; if there is a hand-maintained table and a meta-tool registry, both must agree.

### D7. Cross-issue coordination notes

- **[04] (target-resolution):** add a one-line note that `site_slug` is consumed verbatim by [10] and must remain the single source of truth.
- **[12] (renderer):** add a note that the renderer imports `RunDiff` from `libraries/run-diff-contract.md` and must check `baseline` first.
- **[14] (promotion):** add the required prior-pack artifact list (`findings.json` with `run_id` and `schema_version`, `classification.csv`, `cluster.csv` with signature column, `competitor-benchmark.csv`, `diff.json`, plus `toxic-links-summary.json` and `link-grades.json` when [15]/[16] land), the transactional all-or-none requirement, and the requirement that whichever subroutine writes `cluster.csv` and `findings.json` upstream emit the signature column and run-identity fields.
- **[15] / [16] (toxicity consolidation):** add a note that [10]'s toxic-tail dimension switches source from source-topicality findings to `toxic-links-summary.json` when these issues land; the switch is a follow-up cleanup commit on [10], not a runtime branch.

## Risks

- **Cluster signature emitter unowned.** Codex correctly noted that `analysis/anchor-cluster-keywords` declares `outputs_written: []` and does not own the promoted `cluster.csv`. The implementation must locate the real writer during execution. Mitigation: subroutine spec lists this as an explicit blocker; if no writer exists today, file a sibling issue rather than patching the nearest plausible file.
- **`findings.json.run_id` and `schema_version` writers unidentified.** Same shape — current `findings.json` may not carry these fields today. Mitigation: same routing rule. End-to-end runs hard-fail by design until upstream issues complete; that is exactly the surfacing behavior the planning brief wants.
- **`window_link_count` field assumption.** The library file documents `anchor_count := window_link_count` from existing surge findings. If `patent-surge-detection.md` was changed since this synthesis or the field is renamed, the diff produces wrong tiers. Mitigation: execution verifies the field is present in surge findings before completing; if missing, escalate to a sibling-issue patch on `patent-surge-detection.md` rather than silently swapping fields.
- **Toxic-tail source switchover.** At this commit, [10] is hard-coded to exactly one source. When [15]/[16] land, a follow-up commit on [10] swaps the source and removes the `## Temporary implementation state` section. Mitigation: that follow-up is named explicitly in the subroutine spec; the cleanup is a one-line edit per dimension, not a refactor.
- **Documentation duplication trap.** Schema appears in `libraries/run-diff-contract.md` only. Subroutine spec and docs note point at the library and do not duplicate. Mitigation: a grep audit at the end of execution asserts the TypeScript interface appears in only one file.
- **Fixture maintenance burden.** Eight cases is enough to cover the contract surface. Mitigation: shared fixture helper in `scripts/verify-diff-fixture.py` makes each case data-only.
- **Skill name `test-audit-backlink-portfolio`.** The `test-` prefix may indicate this is the active audit skill being built. Implementation matches the current skill name and does not preemptively rename.
- **Registration surface ambiguity.** `SKILL.md` may carry a hand-maintained table; `meta-update-skill-subroutines` may edit it. Mitigation: execution verifies the canonical path against actual repo state and ensures both surfaces agree if both exist.

## Ordered execution structure

```
Step 1   libraries/run-diff-contract.md            # schema + identity rules + sentinel + window_link_count mapping
Step 2   subroutines/analysis/diff-vs-prior-run.md # spec, references library, lists blockers, names temporary state
Step 3   docs/diff-resolution.md                   # operational note (verbatim from planning § Operational note)
Step 4   kit/fixtures/diff-vs-prior-run/           # eight fixture cases (cases 01–08 above)
Step 5   scripts/verify-diff-fixture.py            # verifier mirroring verify-canonical-pull-fixture.py
Step 6   SKILL.md / meta-update-skill-subroutines  # registration via canonical path
Step 7   Cross-issue coordination notes            # [04], [12], [14], [15], [16] planning briefs
Step 8   Verification                              # all fixture cases pass; grep audits; deterministic re-run
```

Steps 1–7 stay in this branch. Upstream emitter patches (cluster signature column, `findings.json` run-identity fields) are routed to sibling issues filed during Step 8 if they don't yet exist; this issue does not bundle them.

## Review Addendum

- Last review date: 2026-05-03
- Checked by agent: Claude
- Checker LLM: Claude (Opus 4.7 [1M])
- Addendum authored by: Claude
- Issue state: D-merge-10-backlink-audit-diff-pass
- Summary: Independent confirming re-check. Both prior C-fix findings are resolved. `verify-diff-fixture.py:235-237` now reads the oracle as raw bytes and compares byte-for-byte against `canonical_json(actual).encode("utf-8")`, with the deterministic re-run assertion preserved at line 238. `subroutines/analysis/diff-vs-prior-run.md:52-54` now performs the `current findings.json missing run_id` HALT in step 2, before the no-prior-pack baseline return in step 3; exact hard-fail string preserved; baseline sentinel still triggers for valid first runs. Fixture verifier, kit smoke check, and canonical-pull verifier all pass; schema duplication, workspace exclusion, manifest exclusion, and `kit/INDEX.md` audits remain clean. Issue is merge-ready.

### Fix Checklist

- [x] `scripts/verify-diff-fixture.py` compares generated canonical JSON bytes directly to `expected-diff.json` bytes for success cases instead of JSON-loading and re-canonicalizing the oracle.
  - [x] Reads `expected-diff.json` as bytes and compares `canonical_json(actual).encode("utf-8")` byte-for-byte against that oracle.
  - [x] Keeps the deterministic re-run assertion.
  - [x] `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py` passes all eight cases.
- [x] `subroutines/analysis/diff-vs-prior-run.md` makes the `current findings.json missing run_id` HALT explicit before the no-prior-pack baseline return.
  - [x] Promotes the `current findings.json missing run_id` HALT step before the baseline-return step.
  - [x] Preserves the exact hard-fail string `current findings.json missing run_id`.
  - [x] Keeps baseline sentinel behavior for valid first runs with `run_id` present and no prior pack.
- [x] Contract surfaces verified: flat subroutine, shared RunDiff library, operational note, eight-case fixture set, verifier, `SKILL.md` registration row + library row, and the four sibling-issue addendum entries ([12], [14], [15], [16]) are present. The [04] coordination note is placed inline in `prep/target-resolution.md` because the [04] issue folder is no longer in the tree (already merged).
- [x] Upstream emitter patches stayed out of scope; `cluster_signature`, `findings.json.run_id`, and `findings.json.schema_version` remain documented blockers rather than bundled patches.
- [x] No additional blockers found beyond Codex's two items. RunDiff TypeScript interface appears in only one file; subroutine spec has no `manifest.json` or `.spec/workspaces/...` reads; `kit/INDEX.md` carries no diff-vs-prior-run pointer; `findings.json.run_id` is the sole run-identity source; deterministic re-run is byte-identical for the seven success cases.
- [x] Registration tool execution history remains not independently verifiable from the worktree; `SKILL.md` subroutine table and library list are correctly updated and no separate generated registry was found. Residual review note only, not a blocking source fix.

## Regression checklist

- [x] `kit-smoke-check.py` still passes (no regression in the kit resolver index).
- [x] No new state file created outside `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` and the run workspace's `analysis/diff.json`.
- [x] Workspace exclusion: grep audit asserts no read of `.spec/workspaces/...` from `subroutines/analysis/diff-vs-prior-run.md`.
- [x] Identity rules deterministic: re-running any fixture twice produces byte-identical diff output.
- [x] No content duplication: TypeScript `RunDiff` interface appears in only one file (`libraries/run-diff-contract.md`).
- [x] No `kit/INDEX.md` pointer added (the file is a kit resolver index).
- [x] `manifest.json` is never read by the diff subroutine.
- [x] `findings.json.run_id` is the only source of `current_run_id` and `prior_run_id`.
- [x] Existing skill subroutine changes stayed in scope: `prep/target-resolution.md` carries the [04] coordination note, and no cluster artifact writer or `findings.json` writer was patched.

## Rollout notes

- This issue ships the contract; end-to-end runs hard-fail until upstream emitter gaps are closed by sibling issues. That is intended behavior.
- The first second-run after this branch lands will hard-fail until `cluster.csv` carries `cluster_signature` and `findings.json` carries `run_id` and `schema_version`. The hard-fail is the surfacing mechanism.
- The toxic-tail source flip (when [15]/[16] land) is a one-line edit per dimension, not a refactor.

## Done means

1. The eight fixture cases pass under `scripts/verify-diff-fixture.py`.
2. `subroutines/analysis/diff-vs-prior-run.md` exists with the YAML frontmatter and the eight-step procedure, references `libraries/run-diff-contract.md` for schema, references `docs/diff-resolution.md` for operational note, and lists explicit upstream blockers.
3. `libraries/run-diff-contract.md` carries the `RunDiff` interface, identity rules, baseline sentinel, hard-fail conditions, and the `anchor_count := window_link_count` mapping with rationale.
4. `docs/diff-resolution.md` carries the canonical operational note.
5. The subroutine is registered via the repo's canonical registration path.
6. Cross-issue coordination notes are filed against [04], [12], [14], [15], [16].
7. Grep audit confirms no workspace read; deterministic re-run produces byte-identical output; no duplicated schema.
8. User has approved this plan before execution begins.

## Addendum log

- 2026-04-29: Implementation plan placeholder created during issue scaffolding.
- 2026-05-03: Both implementation consultants wrote independent positions and one rebuttal addendum each. Synthesis pass merged the two positions into this brief. Resolved forks: file layout (single flat `.md` subroutine, library schema, docs operational note, kit/fixtures, scripts verifier — both sides converged), upstream patch ownership (route to sibling issues with explicit blocker notes — Claude conceded), `outputs_written.path` (concrete `seo/<site-slug>/backlink-pulls/<run_id>/analysis/diff.json` — Claude conceded), toxic-tail source selection (deterministic at this commit, no runtime file-existence branch — Claude conceded), `anchor_count := window_link_count` (Codex's rebuttal accepted Claude's mapping in `libraries/run-diff-contract.md`), cluster artifact writer ownership (locate during execution; do not preemptively patch `anchor-cluster-keywords.md` — Codex's caution accepted), fixture set (Claude's set + Codex's missing-current-run-id case = eight cases — merged), `kit/INDEX.md` pointer (none — both converged). Concrete contract changes from the prior placeholder: full inherited intent snapshot, full deliverables list with library file separated from subroutine spec, sibling-issue routing for upstream emitter gaps, single deterministic toxic-tail source at this commit, eight-case fixture set with verifier, regression and rollout notes added.
- 2026-05-03: Review pass by Codex, checker LLM Codex (GPT-5), addendum authored by Codex. No blocking implementation defects found. Verified current worktree state, reran fixture and smoke checks, checked schema/docs duplication and workspace exclusion, and left stale or history-only checklist items unchecked.
- 2026-05-03: Review pass by Codex, checker LLM Codex (GPT-5), addendum authored by Codex. Found two C-fix items: enforce byte-identical fixture oracle comparison and move the current `findings.json.run_id` hard-fail before the baseline branch can return.
- 2026-05-03: Independent re-check pass by Claude, checker LLM Claude (Opus 4.7 [1M]), addendum authored by Claude. Confirmed Codex's two C-fix findings stand: verifier still re-canonicalizes the oracle (lines 235-237) and the subroutine spec procedure still returns the baseline sentinel before the run_id HALT (lines 52-56). No additional blockers found. Fixture verifier, kit smoke check, canonical-pull verifier all pass; schema duplication, workspace exclusion, manifest exclusion, and `kit/INDEX.md` audits clean. Issue stays at C-fix until both items are fixed.
- 2026-05-03: Repair re-check pass by Codex, checker LLM Codex (GPT-5), addendum authored by Codex. Confirmed both C-fix items are complete: `verify-diff-fixture.py` compares generated canonical JSON bytes directly to `expected-diff.json` bytes while preserving the deterministic re-run assertion, and `diff-vs-prior-run.md` verifies current `findings.json.run_id` before the no-prior-pack baseline return while preserving `current findings.json missing run_id`. Fixture verifier, kit smoke check, canonical-pull verifier, schema/workspace/manifest/`kit/INDEX.md` grep audits, and `git --no-pager diff --check` are clean. Registration-tool execution history remains a non-blocking caveat.
- 2026-05-03: Independent confirming re-check by Claude, checker LLM Claude (Opus 4.7 [1M]), addendum authored by Claude. Inspected the post-repair worktree directly: verifier oracle comparison is now byte-equality at `verify-diff-fixture.py:235-237`; subroutine procedure HALTs on missing `run_id` at `diff-vs-prior-run.md:53` before the baseline return at `:54`. Re-ran fixture verifier, kit smoke check, and canonical-pull verifier — all pass. Folder rename to `D-merge-10-backlink-audit-diff-pass` is in sync across both checkouts. Issue is merge-ready.
