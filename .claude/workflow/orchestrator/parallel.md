# Parallel Execution

> **PRIMARY SCALING MECHANISM** - Use this first for any task that could scale.

## Scope

**Read this FIRST** for any task that produces multiple deliverables or when a skill explicitly declares parallel capability.

Use this runbook when either of these triggers is true:
- `work.items.length >= 3`
- the target skill contract explicitly declares `parallelizable: true`

This is the preferred approach for:
- Writing multiple pages (service pages, location pages, etc.)
- Creating multiple mockups or wireframes
- Any batch of similar atomic deliverables

**Only fall back to sequential batching when:**
- A single atomic unit exceeds output limits (rare)
- Dependencies require strict ordering between items

## Scaling Decision Tree

```
Work produces multiple items?
├── YES → Can items be atomized (one file per item)?
│         ├── YES → Use PARALLEL EXECUTION (this runbook)
│         │         └── Dispatch contiguous batches of units_per_agent_per_round,
│         │             up to parallel_max concurrent forks
│         └── NO → Is item too large for single output?
│                   ├── YES → Use BATCHING (emergency fallback)
│                   └── NO → Write single file
└── NO → Write single file
```

## Parallel Execution Checklist

For skills that support parallel execution (see skill frontmatter `parallelizable: true`):

**BLOCKING: When a dispatch to a skill with `unit_execution.batching` carries a real unit inventory or another mandate signal, you MUST use its bounded-batch lane. A capability declaration alone does not force a no-evidence dispatch into that lane.**

**ENFORCEMENT: `parallelizable: true` without `unit_execution.batching` or `parallel_mode: internal` is invalid — hooks will BLOCK.**

The durable dispatch carve-out lives at [skill-shape-contract.md#parallel-execution-mandate-carve-out](../skill-shape-contract.md#parallel-execution-mandate-carve-out). When a `unit_execution.batching` dispatch carries unit evidence, zero resolved route entries or a non-batch/non-unit route outside `unit_execution.allowed_prep` is blocked with `PARALLEL_EXECUTION_MANDATE_VIOLATION`. A no-evidence dispatch is not forced into the bounded lane. The same code separately blocks `phases/whole-skill-default` against a `parallel_mode: internal` skill. For the exceptional fired-gate case that cannot use an admitted lane, use the explicit `options.parallel_override` object documented in [handoff-schema.md](./handoff-schema.md).

## Parallelizable Skills: Required Infrastructure

All skills declaring `parallelizable: true` MUST have one of:

1. **`unit_execution.batching`** — Orchestrator-driven bounded parallelization. The orchestrator dispatches up to `parallel_max` forked batch skills, each processing one contiguous batch of work items. Requires:
   - `unit_execution.batching.units_per_agent_per_round` (integer)
   - `unit_execution.batch_assignments_pattern` (path)
   - `unit_execution.allowed_prep` (array of prep subroutine paths)
   - a forked batch skill `<prefix>-<verb>-batch` for the execution phase

2. **`parallel_mode: internal`** — Skill manages its own parallelism internally. The orchestrator makes a single Skill invocation. Use this when items have cross-dependencies that prevent orchestrator-driven partitioning.

Hooks enforce this policy in `validate-parallel-execution.ts`.

Skills with `parallel_mode: internal` skip batch enforcement and item-count checks, but `phases/whole-skill-default` remains blocked because the skill must run its internal parallel lane.

### Pre-Dispatch Checklist

- [ ] Verify skill has `parallelizable: true` in frontmatter
- [ ] Check `parallel_max` limit (concurrency only — equals the worker's slot-group capacity in `batch-slot-pool.json`; never a batch size)
- [ ] Verify `parallel_condition` is met (e.g., "Layout must exist first")
- [ ] Identify `shared_inputs` (same for all instances)
- [ ] Identify `unique_inputs` (different per instance)
- [ ] Confirm all shared dependencies exist (design system, layout components)

## The Batch Model

Every parallelizable blueprint phase is three phases:

| Phase | Skill | Route | Runs |
|-------|-------|-------|------|
| `<phase>-prep` | parent skill | route naming the prep subroutine | once |
| `<phase>` | forked batch skill `<prefix>-<verb>-batch` | batch route | once per batch per round |
| `<phase>-finalize` | parent skill | route naming the finalize subroutine | once, after all batches |

- **Prep** produces the unit inventory: unit specs, `manifest.yaml`, and `_batch-assignments.yaml` partitioning units into contiguous batches of `units_per_agent_per_round`.
- **Execution** runs forked batch skills. Each batch skill is `context: fork`, `background: true`, with minimal `allowed-tools` — the `!` startup line runs under the `Bash(bun:*)` entry in `.claude/settings.json`, so the list holds only the tools the skill's own steps use (workers doing lookups declare WebSearch/WebFetch) — and works one fixed shape: read all inputs in one message, run zero or more lookup rounds as the question needs, then write all outputs plus the log in one message. Workers never write the manifest.
- **Finalize** derives per-unit status from the unit-outcome evaluator (`bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest>`), aggregates outputs, and writes shared artifacts in single-writer context. Three signals, three sources: the evaluator disposition is coverage, the worker log is outcome, the gate verdict is acceptance — `complete` in the manifest means a complete, current outcome, not that the file merely exists.

  A unit whose work is a model's choice closes the same way: it reports `done` and writes its declared output — "nothing applies" is still a written output (an empty artifact fails the declared-output check, never a `done` close) — and the choice, its reason and the evidence weighed sit in an artifact the unit already writes: the declared output when its format holds them, else the log body outside `findings`. The choice is never the close signal: a quality call never makes a unit `failed`, creates a gate finding or records residue, and a `done` unit's own findings never excuse a live gate finding, which still refuses the close. Review units keep reporting their findings as today. A `done` unit's findings open a leftover problem record, but a dispatch with no failed unit leaves it unblocking at close — it needs no operator answer; a dispatch carrying a failed unit keeps the same record as an obligation the close refuses on (step 8).

### Batch Size vs Concurrency

- `units_per_agent_per_round` is the batch size: 8 by default, 3 for audits.
- `parallel_max` is concurrency only — how many batch forks run at once. It equals the worker's slot-group capacity in `batch-slot-pool.json`. Never use it as a batch size.

### Batch Scripts (Fixed Contract)

The `batch-lane.ts` module is the fixed contract for batch dispatch, under `.claude/skills/_shared/scripts/`:

- `bun .claude/skills/_shared/scripts/batch-lane.ts create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill>` — writes one handoff JSON per contiguous batch. Units carry `unit_id`, `unit_type`, `path`, and any per-unit keys the manifest holds. Mode, blueprint and phase come from the parent phase handoff `<parent-handoff>`, never from the manifest: a direct parent emits `mode: direct` with no blueprint or phase keys, a blueprint parent carries both.
- `bun .claude/skills/_shared/scripts/batch-lane.ts repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill> <gate-handoff>` — same, from a gate phase's `repairs.json`; repair units carry `repair: {kind, items}` plus passthrough keys such as `spec_path`, and every repairs entry carries `kind` (kind-less entries are rejected). `<repairs>` is the gate run's bound receipt: test-verify resolves `dirname(log_path)/<gate-handoff-id>/repairs.json`, other gates their declared dir. A batch handoff may mix full and repair units. `<gate-handoff>` is that gate run's own handoff path: repair refuses stale (`GATE_HANDOFF_ID_MISMATCH`), logless (`GATE_LOG_MISSING`), and halted (`GATE_LOG_HALTED`) runs.
- `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest> [--units <id>[,<id>...]]` — rewrites each unit's `status:` from the unit-outcome evaluator (`complete` only with a complete, current outcome), pending otherwise; never `in_progress`. `--units` re-evaluates only the listed units, leaves every other row's `status:` line untouched, and refuses empty, dangling or duplicate ids like `rewrite`. Printed counts cover the whole manifest. Evaluator disposition is coverage, never file presence alone: the worker log carries outcome and the gate verdict carries acceptance.
- `bun .claude/skills/_shared/scripts/batch-lane.ts fit <manifest> <batch-assignments> <skill> --parent <handoff-path> [--objective <file>] [--log-dir <rel>] [--id-prefix <s>] [--round <n>] [--batch-type <t>]` — check only, writes nothing; `--parent` is required and the measured candidate is the exact handoff create emits for that parent. With `--batch-type`, `fit`/`create` scope to the assignment rows carrying that `batch_type` (a mixed-type file dispatches one subset per worker); partition validation still covers the whole file. Prints `batch=<id> pages=<n> size=<n>` per batch; refuses oversize batches with one stderr line (`reason=<word> skill=<worker> batch=<batch_id>|shared [unit=<unit_id>] size=<n> pages_needed=<n> max_pages=10`) and exit 1. Reason words: `context-over-limit` (multi-unit batch render needs >10 pages), `line-over-page` (one source line >27,871 chars), `unit-over-limit` (a single unit can never fit — goes to the operator), `handoff-over-limit` (shared handoff/context overhead alone over 280,000 — `batch=shared`). `create` and `repair` refuse oversize batches before publishing any handoff of that run; `repair` chunks each group by largest fitting prefix bounded by both size and `units_per_batch`.

### Selected-page rewrite

Rewrites chosen pages of a finished site and carries the change through to page JSON. On the website lane, the build entry derives page JSON from the rewritten writer pages and compositions.

1. Run write-content prep with `rewrite_unit_ids`. Only the selected specs are re-specced, and the manifest gets the top-level `rewrite` mark.
2. `bun .claude/skills/_shared/scripts/batch-lane.ts rewrite <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill> --units <id>[,<id>...]` (create's arguments plus `--units`) on the writer manifest, dispatch the write-batch handoffs through the slots, then `batch-lane.ts sync <manifest> --units <same ids>`.
   Then review the rewritten pages with write-review-copy route `website`. Skip writer rewrite, writer sync and this review together when the writer dispatch set is empty.
   - Draft the review per `handoff-drafting.md`. Write an overlay JSON file holding `inputs.unit_ids` (the writer dispatch set), `inputs.previous_phase_handoff_path` (the lowest-batch write-batch handoff of this round), `inputs.business_data_path` (`/.spec/shared/business/`) and `outputs.deliverable_dir` (the writer pages dir from that write-batch handoff). Then run `bun .claude/hooks/infrastructure/handoff-resolver.ts draft write-review-copy --mode blueprint --phase content-writing-review --overlay <that file>`. The blueprint phase supplies `writer_brief_path`, the resolver fills `outputs.log_path`, and `phase_handoff_path` is supplied per invoke-contract Step 5 as for any phase dispatch.
   - Dispatch the review. Its `check-review-edit.ts check website … --units` exit is the structure check. A non-zero exit stops the rewrite run.
3. The website lane extracts nothing: after the writer review, go to step 5. For an agent-extracted offer, run `batch-lane.ts rewrite` on the extraction manifest at `/.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml` (never `<output_path>/manifest.yaml`, the page-assembly manifest), with `--units` set to the extraction rows whose `spec_path` is a changed writer page, dispatch dev-extract-batch, then `batch-lane.ts sync <manifest> --units <same ids>`. Before step 4, every selected unit must be `complete` in both manifests.
4. For the agent-extracted offer, rerun `data-extraction-finalize`.
5. Build through the one build entry command, which republishes media, rederives page data from the rewritten writer pages, compiles the CSP policy and runs the build:

   ```bash
   bun .claude/skills/dev-build-astro/scripts/build-entry.ts \
     --project <project-path> \
     --writer-content <writer-content-path> \
     --compositions <composition-maps-path> \
     --component-map <component-library-path>/_component-map.json \
     [--bundle-root <bundle-path>] [--map-path <site-media-map-path>] [--design-system <design-system-path>] \
     [--meta-mapping <meta-mapping-path>] \
     [--analytics <analytics-config-path>] [--forms <forms-yaml-path>]
   ```

Use the same bound bundle, map destination, and design system as the site's media map and publish phases. Leave a media flag out only when its producer input was unbound. For an agent-extracted offer, pass `--offer-slug <offer-slug>` and omit the derivation inputs.

For agent-extracted data, plain `create` is not used after finalize, because finalize rewrites page JSON and voids those extraction records, so `create` would re-extract untouched pages. `create` still skips units with complete, current outcome records. For the same reason both syncs take `--units`: a whole-manifest `sync` would mark finalized or refined untouched pages `pending`, and `finalize/completion-check` would halt with `BATCH_INCOMPLETE`. Untouched rows keep the status from their last full sync. After a passing website review, the writer outcome record stays current for each page the review edited. The review completion supersedes it with the reviewed hash and the review log as source. A page edited before the review records or after it completes, a page whose recorded hash did not match its pre-review hash, or a unit whose spec input changed still reads `pending`. A review that does not pass supersedes nothing. An edit by something else between the review's `record` and its completion is credited to the review.

### Round Dispatch Protocol

1. Prep phase completes; `_batch-assignments.yaml` holds the contiguous batches.
2. Update `state.md` with the `parallel_execution` block (below), recording `round_started_at` in ISO format when the round's first batch is dispatched.
3. Generate this round's handoffs with `bun .claude/skills/_shared/scripts/batch-lane.ts create`. Handoffs keep `skill: <worker>`.
4. Send **one dispatch message per round** carrying all `Skill` calls for that round — up to `parallel_max` invocations; the orchestrator invokes `Skill(skill="meta-batch-slot-<n>", args=<handoff path>)` picking the lowest-numbered free slot in the worker's pool group, i.e. not recorded `running` in `parallel_execution.batches[].slot`. Record each forked receipt's host task identity in that batch's `task` field. A hook block naming an occupied slot means pick the next slot in that group; a hook block naming the session claim cap means wait for a running batch to finish; when every slot of the group is running, wait — never borrow the other group or a lower-effort pin. `parallel_max` above the worker's group capacity is a prep error — no overflow, no same-name fallback.
5. While a queue drains (more pending batches than `parallel_max`), post **one status line per completed batch** using its result notice from the UserPromptSubmit hook: `passed` with the log path, or `blocked` with the failure code, file, field and log path (or `none`). A `<task-notification>` with no matching dispatch record keeps the generic `Batch <label> complete — log: <path>` line. Dispatch the next pending batch.
6. Enforce the round deadline: `round_started_at + 45m`, below the 60-minute `DECLARED_OUTPUT_WINDOW_TTL_MS` window. Past the deadline admit no new batch, issue TaskStop for each `running` batch's recorded `task` identity, and leave unfinished units `pending` for the next round. A PostToolUse hook on TaskStop completes the stopped dispatch through the shared path.
7. Track the three signals separately: the evaluator disposition is coverage, the worker log is outcome, the gate verdict is acceptance. When a batch fails, pending units re-dispatch while failed units go through the gate's `repairs.json` (the repair lane below); never re-run completed units.
8. Close the execution phase with `bun .claude/workflow/scripts/advance-phase.ts --from <phase> --manifest <manifest-path>`; it refuses until every unit has a complete, current outcome (or accepted-current residue covering it), every failed or unfinished record is excused by acceptance or proof, and open triage problems are accepted or resolved (see `residue-triage.md`) — leftover problems a clean dispatch's unit findings opened are the exception: they stay recorded but skip the refusal and need no operator answer. Then run the finalize phase. Never edit `current_phase_index` in `state.md`; the progression tuple moves only through `advance-phase.ts`, `enter-blueprint.ts`, and `rewind-phase.ts` for a move back to an earlier phase.

### State Block

```yaml
parallel_execution:
  active: true
  group_id: "pg-YYYY-MM-DD-NNN"
  mode: bounded-batch
  skill: "<prefix>-<verb>-batch"
  max_concurrent: 5            # parallel_max — concurrency only
  current_round: 1
  round_started_at: "2026-01-27T10-00-00Z"  # ISO; round deadline is +45m
  batches:
    - batch_id: "batch-001"
      units: 8
      status: "pending"        # pending | running | complete | failed
      slot: "meta-batch-slot-1"  # optional; set when the batch is dispatched
      task: "task-abc123"      # host task identity from the forked receipt
    - batch_id: "batch-002"
      units: 8
      status: "pending"
      slot: null               # optional; set when the batch is dispatched
      task: null               # set when the batch is dispatched
```

The validator requires `active: true`, a `group_id` matching `pg-YYYY-MM-DD-NNN`, and the skill name inside this block.

The 60-minute declared-output window TTL (`DECLARED_OUTPUT_WINDOW_TTL_MS`) is never renewed; it stays the crash backstop. The 45-minute round deadline exists to stop workers before the window expires.

### Batch Handoff Shape

`bun .claude/skills/_shared/scripts/batch-lane.ts create` writes handoffs in this shape:

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-27T10-00-00Z__content-writing-execution-r1-b3",
  "mode": "blueprint",
  "skill": "<prefix>-<verb>-batch",
  "objective": "Write the assigned batch of pages",
  "blueprint": "local-business-website",
  "phase": "content-writing",
  "inputs": {
    "batch_id": 3,
    "manifest_path": "/.spec/workspaces/[workspace]/context/writing/project/unit-specs/manifest.yaml",
    "batch_assignments_path": "/.spec/workspaces/[workspace]/context/writing/project/unit-specs/_batch-assignments.yaml",
    "output_path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/writing/pages/",
    "log_path": "/.spec/workspaces/[workspace]/logs/writing/write-batch/2026-01-27-2026-01-27t10-00-00z-content-writing-execution-r1-b3.md"
  },
  "work": {
    "batchId": "b3",
    "parallel_max": 5,
    "items": [
      {
        "unit_id": "services-drain-cleaning",
        "unit_type": "service-page",
        "path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/services-drain-cleaning.md",
        "output_path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/services-drain-cleaning.md"
      }
    ]
  }
}
```

A unit may instead carry `repair: {kind, items}` plus passthrough keys such as `spec_path` — see the repair lane below. When the parent phase handoff is direct, the emitted handoff instead carries `mode: direct` and no `blueprint` or `phase` key.

### Repair Lane

Gate phases (verify, audit, review) write `repairs.json` in the output directory their handoff contract declares at their terminal verdict (test-verify writes under `<log_dir>/<gate_handoff_id>/`, variant review in `_variant-review/`, composition audit in its run directory). Only an accepted gate writes `repairs: []`. A HALT verdict leaves any prior envelope untouched. Round-bound exhaustion occurs after emit writes the current failing envelope. The repair lane re-runs only the flagged parts. The evaluator disposition is coverage, the worker log is outcome, the gate verdict is acceptance — a written file is never read as accepted. After a selection narrows the active set, a failed gate that covered retired designs reruns against the narrowed scope; dropping the excluded repairs without that rerun never passes:

1. The gate phase declares `repairs_with: <batch-skill>` naming the batch skill that repairs its findings.
2. `bun .claude/skills/_shared/scripts/batch-lane.ts repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <parent-handoff> <skill> <gate-handoff>` writes handoffs whose units carry `repair: {kind, items}` plus passthrough keys such as `spec_path`. Pass the gate run's own handoff path as `<gate-handoff>`: repair refuses stale (`GATE_HANDOFF_ID_MISMATCH`), logless (`GATE_LOG_MISSING`), and halted (`GATE_LOG_HALTED`) runs, and a malformed envelope fails `REPAIRS_ENVELOPE_INVALID:<field>` naming the field.
3. The batch skill's `!` lines inject the parent skill's `targeted/<kind>.md` subroutine only when a unit carries that repair kind. Each `targeted/<kind>.md` reads the existing artifact plus its contract and changes only the flagged parts.
4. When `repairs.json` carries a `producer` field on its entries, dispatch is per producer rather than per gate route: derive one filtered envelope per distinct batch-skill `producer` value by copying the envelope verbatim, keeping only that producer's `repairs[]` entries, and writing `<repairs-dir>/repairs.<producer>.json`. When the entries carry `producer_output_dir`, set the filtered envelope's `output_dir` to it (every entry of one producer shares the same value; mixed values mean the producer's finding is defective — record the mismatch in the repair-dispatch report and keep the envelope's original `output_dir`). `producer_output_dir` stays on each entry; everything else copies verbatim. Run `batch-lane.ts repair <filtered> ... <producer>` once per group, passing the same gate handoff. Before dispatching batch groups, copy the envelope with `repairs: []` to `<repairs-dir>/repairs.operator.json` and run `batch-lane.ts repair` on it with the gate's `repairs_with` skill argument and a separate handoff directory. It prints `OPERATOR_DISPOSITION:<unit_id>:<judgment>` for each `operator_dispositions` entry and emits no handoffs. Remove `operator_dispositions` from the batch-filtered envelopes to avoid printing the same disposition again. Mixed-envelope repair also excludes legacy operator entries from staging. Other non-batch producers remain the operator's disposition list and are never dispatched. Envelopes whose entries carry no `producer` dispatch exactly as above. A gate can emit several findings for one unit (a rendered review emits one entry per cause bound to a unit): `repair` coalesces same-`{producer, unit_id, kind}` entries into one repair unit whose `items` carry every finding, because the partition rule requires unique `unit_id` membership. For a unit carrying both `failing_checks` and `rendered_review`, producerless rows join the declared `dev-assemble-batch` group first; the parent derives the filtered envelope without that unit's `rendered_review` entries the same way step 4 derives per producer, dispatches it, rebuilds and reruns, and dispatches `rendered_review` only if the rerun still reports it.

Exits by cause. A repairs list is never accepted at close: when a repairs gate will not close, the cause names the exit. Read the gate log before dispatching repairs, including direct dispatch. On the round-bound halt below, follow `/.claude/workflow/orchestrator/halt.md` Step 4 and stop dispatch from that receipt. A page file exits to the repair batch; steps 1–4 run as written. A shared project file sends the unit back `failed`, reporting the file, the line the evidence shows else the import and the missing behavior; the parent dispatches `dev-build-astro` route `apply-change` in the objective-only form covering the shared source and the named workaround reversions, locating any line the worker could not read, then rebuilds and reruns the gate, and the clean rerun supersedes the failed record. An upstream producer goes to the operator disposition and its lane in `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` Step 4. A data cause sends the unit back `failed` naming the data file. For a derived file, correct the authoritative writer page or composition. A writer correction starts at Selected-page rewrite step 1 and a composition correction goes straight to the build entry in step 5. If the source is already correct, rerun the build entry. For an agent-extracted file, resolve the extraction manifest row from the named data file, then rewrite and sync that extraction id before finalize. The failed assembly template id does not identify the extraction row. Rerun the build entry and gate after the correction. A proven checker mismatch is offered to the operator as a report, filed with `/seed-issue` only on their yes, and exits through the framework fix and a rerun, with a sanction only as an explicit operator decision scoped to the cited artifact and removed after the fix. A third consecutive failing run of the same gate staging one `unit_id` for one `kind` exits the round bound: `gate-repairs.ts emit` still writes its envelope, then exits non-zero printing `HALT: INCOMPLETE:<unit_id>:<kind>:<items>`, the at-most-2-repair-rounds bound of the HALT Protocol (`/.claude/skills/_shared/common-boilerplate.md#halt-protocol`); that unit's repair lane stops until a run does not stage it.

A gate whose `repairs_with` names a direct-dispatch owner instead of a batch skill repairs without batch-lane: the parent resolves the gate run's directory (`bun .claude/skills/_shared/scripts/gate-repairs.ts run-dir <gate-handoff>`), reads only that run's `repairs.json`, and builds one direct handoff per repair with parent-injected inputs. The foundation component check (`development-foundation-component-verify`, owner dev-build-astro route `apply-change`) is the first such lane: each component finding becomes a direct apply-change handoff carrying `output_path`, `project_name` and the `repair` object copied from the finding. Acceptance is a fresh run of the same check with `repairs: []`, closed via `advance-phase.ts --from <phase> --gate-handoff <path>` like any repairs gate.

### Completion Checkpoint

```
BOUNDED BATCH EXECUTION COMPLETE
================================
Group: pg-2026-01-27-001
Phase: content-writing
Round: 1

Batch Results:
| Batch | Units | Written | Failed | Status |
|-------|-------|---------|--------|--------|
| batch-001 | 8 | 8 | 0 | complete |
| batch-002 | 8 | 7 | 1 | partial |

Summary: 15/16 units complete
Failed units: services-hvac (missing inputs.seo.title)

Options:
A) Approve completed - Accept partial results
B) Repair failed - Run batch-lane.ts repair on the gate's repairs.json
C) Review all - Show batch execution logs
D) Discard - Remove all results
```

### Post-Execution Checklist

- [ ] All batches completed or failed
- [ ] Execution logs read for every batch
- [ ] Failed units identified; `batch-lane.ts repair` run against the gate's `repairs.json` where applicable
- [ ] Finalize phase ran; manifest status synced from the evaluator (`sync`; complete = complete, current outcome)
- [ ] Execution phase closed via `bun .claude/workflow/scripts/advance-phase.ts --from <phase> --manifest <manifest-path>`
- [ ] `parallel_execution` cleared from state.md
- [ ] `last_parallel_group` populated for audit trail

### When NOT to Use Parallel Execution

- Skill has `parallelizable: false`
- Tasks have dependencies on each other's outputs
- First-item validation required (use sequential for first, then parallel)
- Fewer than 3 items total (overhead not worth it)
- Shared resource contention expected (e.g., same output file)

### BLOCKING: Batching Required

**When real units enter a `unit_execution.batching` lane, `_batch-assignments.yaml` MUST exist.**

Missing batch assignments → BLOCK dispatch. The one-worker-per-unit pattern is deprecated and removed for unit inventories handled by `unit_execution` skills.

When a dispatch carries unit evidence but cannot use an admitted bounded lane, a collapsed compatibility run is allowed only through `options.parallel_override` with `reason`, `authorized_by`, and `applies_to_round`. The hook records every accepted override as `parallel-mandate-override` notice metadata on `RuleResult.notices[]`.

## Parallel Execution Modes

| Mode | Use Case | Example |
|------|----------|---------|
| `bounded-batch` | Unit inventory through a batch skill | Writing 50 pages in batches of 8 |
| `parallel-multi-skill` | Different skills, no dependencies | Content + QA simultaneously |
| `parallel-phases` | Blueprint phases with `parallel-with` | SEO planning + wireframes |

## Blueprint Parallel Phases

When a blueprint phase has `parallel-with: <other-phase>`:

```yaml
phases:
  - name: seo-planning
    skill: test-audit-technical-seo
    scope: planning
    parallel-with: wireframes  # <-- runs at same time
  - name: wireframes
    skill: arch-create-wireframe
```

Orchestrator behavior:
1. Invoke both phases' skills simultaneously — one message carrying both `Skill` calls, each with its own handoff JSON
2. Wait for both to complete before proceeding
3. Pass both outputs to the next phase
4. If either fails, handle according to each phase's `failure-action`

## Multi-Skill Tasks

Some tasks require sequential skill invocations. Common patterns:

| Work Pattern | Skill Sequence |
|--------------|----------------|
| "Create and test X" | create-skill → code-review |
| "Build and verify X" | astro-development → code-review |
| "Design IA and write copy" | create-ia → write-content |
| "Fix bug and add improvement" | Responsible skill → distill |

When invoking multiple skills:
1. Invoke the first skill through the Skill lane, wait for completion
2. **Read the execution log** (all skills produce logs)
3. Pass context from log to next skill
4. Invoke next skill with context from first

## Adding Batch Support to an Existing Skill

> Use this checklist when onboarding an existing skill to bounded parallelization.

### Prerequisites

- The skill has subroutines that perform independent per-item work (per page, per template type, per component)
- Items are truly independent — no shared writes between units during batch execution

### Onboarding Checklist (Atomic Migration Order)

**CRITICAL:** Follow this order exactly. Subroutines and tests FIRST, frontmatter switch LAST. Between the frontmatter switch and subroutine creation, the validator blocks unit-evidence dispatches that lack matching admitted targets; no-evidence direct dispatches remain outside that gate.

**IMPORTANT:** One control plane only. Do NOT combine `unit_execution` with `parallel_mode: internal` on the same skill. The validator blocks mixed declarations before either lane runs. Choose one.

1. **Identify the batch unit** — What is the atomic work item? (one page, one template type, one check category). Confirm units are truly independent: no shared file writes, no cross-unit coordination during batch execution. Shared reads (design tokens, brand voice, kit files) are fine.

2. **Create the prep subroutine** — `subroutines/prep/<name>.md`
   - Reads inventory, partitions into contiguous batches bounded by both `units_per_agent_per_round` and slot fit (`batch-lane.ts fit` on the candidate batches: regroup `context-over-limit` batches' same-type units into more batches and re-check; report `unit-over-limit`/`handoff-over-limit` to the operator and write nothing), writes immutable `_batch-assignments.yaml`
   - Output paths must be under `.spec/` (containment enforcement in `manifest-enforcement.ts`, which checks only handoffs carrying `inputs.unit_id`)
   - Include phase gates if batch execution depends on prior phases completing

3. **Create the batch skill** — `.claude/skills/<prefix>-<verb>-batch/SKILL.md`
   - `context: fork`, `background: true`, pinned model and effort, minimal `allowed-tools`: only the tools the skill's own steps use (extraction and assembly steps use Bash; workers doing lookups declare WebSearch/WebFetch) — the `!` startup line runs under `Bash(bun:*)` in `.claude/settings.json` and needs no entry
   - `!` lines inject principles, libraries, quickref, and one unit subroutine per unit type present in the batch, plus one conditional line per repair kind
   - One fixed shape: read all inputs in one message, run zero or more lookup rounds as the question needs, then write all outputs plus the log in one message
   - No manifest writes; the log carries `Route:` and `Turns:` lines

4. **Create the finalize subroutine** — `subroutines/finalize/<name>.md`
   - Derives per-unit status from disk (`bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest>`)
   - Aggregates per-unit outputs into final deliverables
   - Writes shared artifacts in single-writer context (merged reports, index files)

5. **Create targeted repair subroutines** — `subroutines/targeted/<kind>.md` for each repair kind the skill's gates emit

6. **Split the blueprint phase** — the parallelizable phase becomes the `<phase>-prep` / `<phase>` / `<phase>-finalize` triple; gate phases that emit repairs carry `repairs_with: <batch-skill>`

7. **Update SKILL.md frontmatter** (LAST):
   ```yaml
   parallelizable: true
   parallel_dimension: [pages|components|tasks]
   parallel_max: 5
   unit_execution:
     spec_path_pattern: "/.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/"
     manifest_path_pattern: "/.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/manifest.yaml"
     batch_assignments_pattern: "/.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/_batch-assignments.yaml"
     batching:
       units_per_agent_per_round: 8
     allowed_prep:
       - "prep/<prep-subroutine>"
   ```

8. **Smoke test** — Run the skill with a small item count (2-3 items) to verify the full prep → batch → finalize flow works end-to-end.

## Step-Level Parallelism

> Convention for concurrent independent steps within a single skill run.

### What It Is

Step-level parallelism is when two or more subroutines within a single skill run are independent of each other and could execute concurrently. This is distinct from item-level parallelism (same work x N items), which is handled by the batch model above.

**Examples:**
- VOC research + Rule-of-One research (both are independent research steps)
- Three independent test check categories running simultaneously

### Convention: Skill-Managed, Not Validator-Enforced

Step-level parallelism is **advisory documentation** — the validator does not enforce or block it. A forked skill cannot invoke `Skill` (forked skills' `allowed-tools` omit it), so concurrency across skills is only available at the phase level: model independent steps as separate blueprint phases joined by `parallel-with`, each naming its own `route:`. Within one run, ensure no shared writes between concurrent steps — same rule as item-level batching.

### Why Not Validator-Enforced

Enforcing step-level dependencies in the validator would require modeling the full subroutine DAG per skill — significant complexity for limited benefit. The validator focuses on item-level parallelism where the enforcement value (preventing per-unit dispatch overhead, ensuring batch infrastructure) is much higher.

## Phase-Level Decomposition

> How blueprint phases become sub-phases and how the orchestrator sequences them.

See [phase-decomposition-rules.md](../phase-decomposition-rules.md) for the full rule set.

### How Phases Become Sub-Phases

Complex blueprint phases decompose into sub-phases in two ways:

1. **Lifecycle sub-phases** — A real unit inventory produces the prep/execution/finalize triple described above. The orchestrator manages each stage separately: prep once, execution once per batch per round, finalize once.
2. **Dispatch sub-phases** — A phase that needs a non-default route names it with `route: <name>`, resolved against the skill's `routes:` frontmatter map.

Setup steps that produce no verifiable disk artifacts (environment detection, config reads) fold into the nearest lifecycle's prep subroutine as phase gates rather than becoming sub-phases.

SPLIT-01 applies to every parallelizable phase in all six blueprints (local-business-website, national-brand-website, ecommerce-website, satellite-network, advertising-landing-page) plus `global/_template`: each becomes the prep/execution/finalize triple.

### Fork/Join with `parallel-with`

Sub-phases that can execute concurrently use `parallel-with: [sibling-name]` to form a cohort:

```yaml
- name: development-data-extraction
  skill: dev-build-astro
  scope: data-extraction
  parallelizable: true
  route: data-extraction-finalize
- name: development-component-build
  skill: dev-build-astro
  scope: component-build
  route: component-build
  parallel-with: development-data-extraction
- name: development-data-extraction-finalize
  skill: dev-build-astro
  scope: data-extraction-finalize
  route: data-extraction-finalize
```

On website blueprints, prep has already derived page data and written the extraction manifest with `units: []`. Dispatch `development-component-build` and wait for its completion. Then close the extraction member with that manifest so its `output_dir` is included in the cohort's commit sweep:

```bash
bun .claude/workflow/scripts/advance-phase.ts --from development-data-extraction --manifest <extraction-manifest-path>
```

The extraction member closes through this command alone. Dispatch `development-data-extraction-finalize` after the cohort advances. For offer manifests with units, dispatch extraction batches alongside component build and wait for both cohort members before finalization.

### Verification Between Sub-Phases

Parallel work phases still receive deterministic deliverable verification from hooks. When the blueprint needs deeper cross-reference checks before the next build step, insert an explicit `test-verify` phase after the cohort.

Typical uses:
1. **Foundation verification** — cross-check extracted content and component references before assembly
2. **Render verification** — validate built output after the assembly phase

### Orchestrator Flow

After each sub-phase completes:

1. **Verify outputs** — hooks run deterministic deliverable verification after each skill phase.
2. **Construct next sub-phase handoff** — use the current sub-phase's output paths as inputs for the next sub-phase. The handoff JSON's `inputs` object references the artifacts produced by the prior sub-phase.
3. **Cohort barrier** — if the next sub-phase has no `parallel-with` but the current sub-phase does, wait for all cohort members to complete before proceeding.
4. **Advance phase** — ordinary sub-phases auto-advance on the hook's completion path; `parallelizable` and `repairs_with` sub-phases close through `bun .claude/workflow/scripts/advance-phase.ts --from <phase>` with its artifact (`--manifest`, or `--gate-handoff` for `repairs_with`). Never edit `current_phase_index`. Then invoke the next sub-phase.

## Related Runbooks

- [invoke-contract.md](./invoke-contract.md) - Canonical invoke procedure
- [handoff-schema.md](./handoff-schema.md) - Handoff fields used by parallel and batch flows
- [interaction-checkpoints.md](./interaction-checkpoints.md) - Checkpoint protocols
- [batching.md](./batching.md) - **Emergency fallback only** - for when a single atomic unit exceeds output limits
