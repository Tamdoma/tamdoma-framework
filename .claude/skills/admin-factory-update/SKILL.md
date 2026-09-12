---
name: admin-factory-update
model: claude-opus-4-8
effort: medium
description: |
  Gated framework-update entrypoint that fetch/merges upstream, scans the exact merge delta, and conditionally reconciles workspace runtime state so a contract-bearing merge can never silently leave orchestrator state pointing at an obsolete blueprint. Use it instead of a bare /admin-fetchmerge whenever pulling framework updates that may rename skills, renumber blueprint phases, or change schemas.
lane: script
user-invocable: true
argument-hint: "(no arguments)"
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-factory-update "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-factory-update

Pull upstream framework changes as one gated operation. Composes the existing
admin update units in order and gates reconciliation on a structural delta, so a
merge that renames skills or renumbers blueprint phases can never complete
without reconciling live workspace runtime state — or hard-blocking with an
explicit instruction.

This skill composes the existing units; it does not replace them. Each of
`admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync`, and
`admin-apply-framework-update` remains independently invocable.

## When to Use

- Pulling framework updates from `tamdomasource` (use this instead of a bare `/admin-fetchmerge`)
- After any upstream revision that may rename skills, renumber blueprint phases, or change schemas

## Process

### 1. Capture the pre-merge ref (BLOCKING)

Before any merge, record the current ref so the exact merge range is known
afterward — never a guessed `HEAD~N..HEAD` lookback:

```bash
pre_merge_sha=$(git rev-parse HEAD)
```

### 2. Blocking pre-update policy (fetchmerge-owned)

`admin-fetchmerge` owns and invokes `admin-pre-update-check` inside its exact-SHA
transaction after fetching and its already-up-to-date short-circuit. Do not
invoke the check a second time here. The composed preflight blocks before a
merge on `NOT_DETERMINED` or mutable at-risk overlap and requires one aggregate
operator confirmation for committed-only `AT_RISK`. If fetchmerge halts, stop
the factory update under the existing Step 3 contract.

### 3. Fetch and merge (connector-owned transaction)

Run `admin-fetchmerge` as the independent merge owner — remote repair,
upstream-preferred `.claude/` resolution, `.spec/` consumer preservation, and
the protected-root connector transaction all remain inside that skill. Do not
extract or re-implement its merge logic here. If it halts with an uncommitted
merge, stop before capturing a post-merge ref or running any gate.

Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`. Native `Skill` invocation is rejected by design.

After it returns, record the post-merge ref:

```bash
post_merge_sha=$(git rev-parse HEAD)
```

### 4. Delta scan (front-gate)

Run the deterministic front-gate over the exact two-tree merge range:

```bash
bun .claude/skills/admin-factory-update/scripts/run-delta-scan.ts "$pre_merge_sha" "$post_merge_sha"
```

It computes the change set with `git diff <pre> <post> --name-only` (robust to
`admin-fetchmerge`'s `--allow-unrelated-histories -X theirs` seam) and returns
`{ merge_range, changed_paths, classified, structural, schema_changed }`.

- **`structural === false`** → no skills, blueprints, schemas, orchestrator
  surfaces, or dependency map changed. Emit the "no-op" report (Step 7) and
  stop. No reasoning-model reconciliation runs.
- **`structural === true`** → continue.

### 5. Conditional schema sync

If `structural` and `schema_changed` are both true, run `/admin-schema-sync "$pre_merge_sha" "$post_merge_sha"` before reconciliation so reconciliation reads against current schemas.

### 6. Conditional reconciliation (set-aware, runs once)

If `structural` is true, invoke `admin-apply-framework-update` **once** with the
captured merge range and the verified workspaces-root directory. The owner runs
set-aware: its core walks every workspace runtime `state.md` in one pass — do
not loop the owner per workspace.

Build the rename map first (the owner's deterministic Step 2/4 judgment):
derive `skill_renames` (unambiguous 1:1 old→new pairs), `ambiguous_renames`, and
`removed_skills` from the skill and blueprint diffs over the merge range, routing
anything that is not an unambiguous 1:1 mapping to `ambiguous_renames`.

Glob-verify the workspaces-root directory exists before writing the handoff
(`type: path`, `format: directory`):

```json
{
  "$schema": "handoff-v1",
  "id": "<timestamp>__framework-reconciliation",
  "mode": "direct",
  "skill": "admin-apply-framework-update",
  "blueprint": null,
  "phase": null,
  "inputs": {
    "pre_merge_sha": "<pre_merge_sha>",
    "post_merge_sha": "<post_merge_sha>",
    "workspaces_root": "/.spec/workspaces/",
    "root_workspace": "<root sentinel `workspace:` value or null>",
    "skill_renames": [{ "old": "arch-create-local-business-ia", "new": "arch-create-ia" }],
    "ambiguous_renames": [],
    "removed_skills": []
  },
  "verified_inputs": ["workspaces_root"],
  "outputs": {
    "log_path": "/.spec/administration/logs/admin-apply-framework-update/<execution-date>-reconcile-<pre_merge_sha_12>-<post_merge_sha_12>.md"
  },
  "user_confirmation": { "proceed": true }
}
```

Under `dry_run: true`, append `-rehearsal` before `.md`. The date is the execution date; SHA endpoints are the first twelve lowercase hexadecimal characters.

The core reads `pre_merge_sha`/`post_merge_sha` to cross-check deleted skills
against the diff, enumerates `*/orchestrator/state.md` under `workspaces_root`,
classifies each workspace by typed liveness, and returns
`{ repaired, hard_block, manual_attention }`. Per-workspace blueprint resolution
and phase-table rebuilding remain the owner's Step 5 model-wrapper work, not the
core's executed pass. It hard-blocks live workspaces,
auto-repairs dormant-resumable workspaces under the field allowlist, flags
ambiguous dormant workspaces `MANUAL ATTENTION`, leaves `completed` workspaces
untouched, and HALTs with a specific diagnostic on an unparseable state.

### 7. Consolidated report

Emit one report:

- merge range and changed-file count
- preflight verdict; for `AT_RISK`, whether the committed-only confirmation was accepted
- structural delta: yes/no, and which categories changed
- schema sync: ran / skipped
- reconciliation: repaired / hard-blocked / manual-attention / untouched counts, with the owner's log path
- on no structural delta: "no-op — code merged, no contract-bearing changes; reconciliation skipped"

If reconciliation hard-blocked any live workspace or returned `MANUAL
ATTENTION`, surface that prominently with the owner's explicit instruction; the
update is not "done" until the operator resolves it.

## Acceptance Criteria

- [ ] `pre_merge_sha` captured before the merge; `post_merge_sha` after
- [ ] `admin-fetchmerge` invoked unmodified and still independently invocable
- [ ] Delta scan runs over the exact two-tree range; no-op path runs zero reasoning-model reconciliation
- [ ] Reconciliation invoked once, set-aware, only on a structural delta
- [ ] One consolidated report; hard-block / manual-attention surfaced explicitly
