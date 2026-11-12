# Shared Skill Boilerplate

Skills can reference these sections instead of repeating them.
Usage: `See: /.claude/skills/_shared/common-boilerplate.md#section-name`

---

## Input Validation Protocol {#input-validation}

Before proceeding, verify ALL required inputs.

**Step 1: Check Provided Inputs**
- List each input with [value or MISSING]

**Step 2: Search for Missing Inputs**
If ANY input is MISSING:
1. Glob `/.spec/shared/business/**/*` for relevant files
2. Check `/.spec/[workspace]/deliverables/` for prior skill outputs
3. Grep for relevant terms across workspace

**Step 3: HALT if Still Missing**
If ANY required input is STILL MISSING after searching:
1. DO NOT proceed with invented data
2. Return: `HALT: MISSING_INPUT: [list of missing inputs]`
3. Orchestrator will gather inputs and re-spawn

**Required Output:**
```
INPUT VALIDATION
================
[checkmark] [Input]: [value found]
[x] [Input]: MISSING - [what was searched]

Status: ALL VERIFIED | HALT - MISSING INPUTS
```

---

## No Fill-In Contract {#no-fill-in-contract}

Never proceed with placeholder values or "fill this in later" inputs.

Disallowed examples:
- `TBD`
- `placeholder`
- `lorem ipsum`
- `[TODO: add industry]`

Rules:
- Use real resolved values from the handoff, verified files, or explicit user input.
- If a required value is still missing after the documented search path, HALT.
- Do not convert placeholder text into success-shaped output.
- Substring matches that are legitimate business names or content are allowed. For example, `Unknown Coffee Company` is not a blocker.

Required behavior:
- Treat placeholder whole values as invalid inputs.
- Return `HALT: MISSING_INPUT` or `HALT: INVALID_HANDOFF` when the contract cannot be satisfied with real values.

---

## Subroutine Execution Contract {#subroutine-execution-contract}

When a skill's resolved route carries entries, targeted dispatch does not skip startup.

Core rules:
- Always run `Step 0` and every `Step 0.x` startup/context-loading step before dispatching.
- After startup completes, execute only the resolved route's subroutines.
- Skip unrelated post-dispatch phase sequencing when the resolved route targeted a single subroutine.
- Write logs exactly to `handoff.outputs.log_path`.

Unit-execution exception:
- Skills that require unit or batch dispatch must HALT when the dispatch carries no unit evidence (`work.items`, `inputs.unit_spec_path`, or a resolved `units/*` route entry): `HALT: INVALID_HANDOFF: unit evidence required`.

Internal-parallel variant:
- Skills that declare `parallel_mode: internal` may keep their full internal phase sequence when no selected subroutine targets are present.
- When such a skill does receive selected subroutine targets, the startup-first targeted-dispatch rule still applies.

---

## Dispatch Contract {#dispatch-contract}

Canonical: `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`

Dispatch is controlled by the resolved route, not by `handoff.mode`. Route resolution order: `handoff.route` (a key in the skill's `routes:` map), then the blueprint phase's `route:` key, then `default`.

Required behavior:
- Resolved route with entries: read each `subroutines/<partition>/<name>.md` target in route order and execute inline. Do not substitute, reorder, skip, or fall back. Record the executed plan in the log.
- A resolved route entry may end itself through its own written guard; when it does, the run must log the guard's result.
- Resolved route with no entries: read `handoff.objective` plus resolved `handoff.inputs.*`, choose one subroutine or an ordered set from the advertised `## Subroutines` catalog, run the whole-skill/default path when that fits better, or HALT with `NEEDS_CLARIFICATION` when no safe plan exists. Record the chosen plan and rationale in the execution log, including an empty plan when the whole-skill path is chosen.
- `handoff.mode` governs workspace, log path, deliverable path, checkpoint policy, and other non-dispatch concerns. It does not gate mandatory versus delegated dispatch.
- A failing check on agent-produced output follows the repair rule at `#halt-protocol`.

The handoff carries no `subroutines` field; handoffs carrying one are blocked. A phase without `route:` resolves the `default` route.

---

## Subroutines Catalog {#subroutines-catalog}

Canonical: `/.claude/workflow/skill-shape-contract.md#blueprint-phase-target-encoding`
Canonical: `/.claude/workflow/skill-shape-contract.md#plural-subroutines-field`

.claude/shared/<library>/ holds cross-skill rendering primitives and code reused by multiple skills; .claude/skills/_shared/ holds skill-internal patterns, schemas, and subroutines reused across SKILL.md files.

Partitioned skills advertise their local-planning surface in `SKILL.md` with a `## Subroutines` catalog.

Required columns:
- `id`: exact `<partition>/<name>` target.
- `purpose`: one-line description of what the subroutine does.
- `use when`: concrete trigger for choosing the subroutine.
- `multi-fit`: `yes`, `no`, or `ordered-only`.

Optional columns:
- `key inputs`
- `key outputs`

Catalog rows are sorted lexicographically by `id`. Whole-skill skills with no `subroutines/` folder MUST NOT carry the catalog.

The catalog lists advertised options for local planning. Blueprint phase frontmatter `route:` names the route whose entries are the exact selected-and-mandatory targets, never the available-target list.

---

## Deliverable Atomization Check {#size-check}

**PRIMARY STRATEGY:** Atomic deliverables + parallel execution

Skills should produce **atomic deliverables** (one file per logical unit) that can be parallelized:

| Skill Type | Atomization |
|------------|-------------|
| Writing | 1 file per page (service, location, core, etc.) |
| Mockups | 1 file per template/page mockup |
| Wireframes | 1 file per template (already atomic) |
| Design tokens | 1 tokens file + 1 summary file (already atomic) |

**Scaling Strategy:**
- Orchestrator spawns atomic units in **waves of up to 5** concurrent tasks
- First-item checkpoint validates pattern before spawning remaining items
- See: `/.claude/workflow/orchestrator/parallel.md`

**Size Guidance:**

| Content Type | ~Tokens |
|--------------|---------|
| H2 section | 200 |
| H3 subsection | 150 |
| Paragraph | 80 |
| Bullet | 30 |
| Code block | 100 |
| Table row | 50 |

**DEPRECATED:** Sequential batching (batch-001.md, BATCH_CONTINUE) is emergency fallback only.
Use parallel execution for large deliverables. See: `/.claude/workflow/orchestrator/batching.md` for emergency cases.

---

## Execution Log Requirements {#log-requirements}

ALL skills produce execution logs.

**Location:** the resolved `handoff.outputs.log_path` (`/.spec/workspaces/[workspace]/logs/[category]/[skill-name]/` with an active workspace, `/.spec/[category]/logs/[skill-name]/` without); filename `[YYYY-MM-DD]-[handoff-id].md`

**Log Format:**
```yaml
---
skill: "[prefix]-[skill-name]"
phase: "[blueprint phase name from spawn prompt, if provided]"
scope: "[scope discriminator, if provided for duplicate-skill phases]"
status: success | partial | failed
result: DONE | PARTIAL | FAILED
written: <n>
failed: <n>
warnings: <n>
started: "[ISO8601]"
completed: "[ISO8601]"
---
```

**Required YAML Frontmatter Fields:**
- `skill`: The skill name (always required)
- `phase`: Blueprint phase name (if spawned with `Phase: [name]`)
- `scope`: Scope discriminator (if spawned with `Scope: [scope]` for duplicate-skill phases)
- `status`: Execution outcome
- `result`: Terminal result per `/.claude/skills/_shared/log-facts-contract.md`; a DONE/PARTIAL log at a handoff's `log_path` blocks re-dispatch
- `written`: Count of deliverables written
- `failed`: Count of items that failed
- `warnings`: Count of warnings raised

**Facts:** the log also carries the machine-readable frontmatter facts (`coverage`, `units`, `inventory`, `local_plans`) per `/.claude/skills/_shared/log-facts-contract.md`. The body is free prose.

**Required Markdown Sections:**
- Summary (1-3 sentences)
- Deliverables (paths)
- Decisions (key choices + rationale)
- Handoff (what's next)

**Decisions quality example:**
- BAD: "Wrote homepage content."
- GOOD: "Chose service-first structure because IA designated services as primary conversion path; used confidence/results emotional hooks per VOC analysis."

**Return in Agent output:** `Log: [path]`

**Why Phase/Scope in Logs:**
- Enables deterministic checkpoint gate matching for parallel execution
- Disambiguates duplicate-skill phases (e.g., seo-planning vs seo-validation)

---

## Validation Checklist {#validation-checklist}

Before completing:

**Input:**
- [ ] Input Validation block OUTPUT (not just checked)
- [ ] All required inputs verified
- [ ] No invented data

**Log:**
- [ ] Log exists at correct path
- [ ] YAML frontmatter includes `skill`, `phase` (if provided), `scope` (if duplicate-skill), `status`
- [ ] Frontmatter carries the facts per `/.claude/skills/_shared/log-facts-contract.md`
- [ ] Includes Summary, Deliverables, Decisions, Handoff sections
- [ ] Agent output includes `Log: [path]`

**Quality:**
- [ ] Deliverable at correct path
- [ ] No placeholder text remains
- [ ] Handoff Notes included

---

## HALT Protocol {#halt-protocol}

Repair before HALT when ALL four hold:
1. The defect is in an artifact produced by an agent of this blueprint, in this or an earlier phase.
2. The inputs that fix its meaning are on disk and authoritative.
3. The repair needs no new fact or decision.
4. The repair is safe: it runs before any outside change or is an established resumable step.

HALT naming the producer when the repair would void an accepted, closed phase, or when it is unknown whether the operator edited the artifact.

At most 2 repair rounds per check per artifact; one budget is shared by the skill's own rounds and the orchestrator's re-dispatches. A returning identical finding ends the rounds early.

The recheck reruns the same check on the repaired artifact, plus every freshness or binding check the repair invalidates. A producer's assurance or an old receipt is not a recheck.

Each round is recorded in the execution log.

Exhaustion is `HALT: INCOMPLETE` carrying each round's findings plus the operator-supplied input still missing, or "none". Exhaustion never counts as acceptance.

When to HALT:
- Missing required inputs after search
- Blocking error preventing completion
- Ambiguous requirements needing clarification

Format:
```
HALT: [REASON_CODE]: [details]
```

Reason codes:
- `MISSING_INPUT` - Required input not found
- `BLOCKING_ERROR` - A cause the agent cannot supply
- `NEEDS_CLARIFICATION` - Ambiguous requirements

Incomplete output that pretends to be complete is worse than an honest HALT.

---

## Acceptance Criteria Template {#acceptance-criteria}

Deliverable is COMPLETE when ALL true:

1. **Artifacts Exist**
   - Deliverable file at `/.spec/[workspace]/deliverables/[skill]/`
   - Execution log at the resolved `handoff.outputs.log_path`

2. **Content Complete**
   - All sections from input represented
   - No placeholders remain
   - No "to be added" language

3. **Quality Passed**
   - Validation checklist complete
   - Skill-specific gates passed

4. **Handoff Ready**
   - Log includes all required sections
   - Dependencies documented
   - No blocking questions

If a criterion fails on agent-produced output, follow the repair rule at `#halt-protocol` before any HALT; any other failure is `HALT: INCOMPLETE` with failures.

---

## Delta Acceptance Contract {#delta-acceptance}

When a handoff includes `delta`, the skill processes only the delta scope.

**When `handoff.delta.enabled === true`:**
1. Read `delta.items_in_scope` — these are the ONLY items to process
2. Map items via `delta.apply_to` (e.g., `work.items`, `inputs.page_to_write`)
3. Process only the mapped items; skip all others
4. Include applied delta scope in execution log:
   ```
   Delta: enabled (revision)
   Items in scope: [pricing, faq]
   Items excluded: [homepage, about, services, contact]
   ```

**When `handoff.delta` is present but malformed:**
- `HALT: INVALID_DELTA` — do not proceed with partial scope

**When `handoff.delta` is absent:**
- Process full scope as normal (backward compatible)
