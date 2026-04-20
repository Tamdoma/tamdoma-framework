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

**Location:** `/.spec/[workspace]/logs/[skill-name]/[YYYY-MM-DD]-[task-name].md`

**Log Format:**
```yaml
---
skill: [prefix]-[skill-name]
phase: [blueprint phase name from spawn prompt, if provided]
scope: [scope discriminator, if provided for duplicate-skill phases]
status: success | partial | failed
started: [ISO8601]
completed: [ISO8601]
---
```

**Required YAML Frontmatter Fields:**
- `skill`: The skill name (always required)
- `phase`: Blueprint phase name (if spawned with `Phase: [name]`)
- `scope`: Scope discriminator (if spawned with `Scope: [scope]` for duplicate-skill phases)
- `status`: Execution outcome

**Required Markdown Sections:**
- Summary (1-3 sentences)
- Deliverables (paths)
- Decisions (key choices + rationale)
- Handoff (what's next)

**Decisions quality example:**
- BAD: "Wrote homepage content."
- GOOD: "Chose service-first structure because IA designated services as primary conversion path; used confidence/results emotional hooks per VOC analysis."

**Return in Task output:** `Log: [path]`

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
- [ ] Includes Summary, Deliverables, Decisions, Handoff sections
- [ ] Task output includes `Log: [path]`

**Quality:**
- [ ] Deliverable at correct path
- [ ] No placeholder text remains
- [ ] Handoff Notes included

---

## HALT Protocol {#halt-protocol}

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
- `BLOCKING_ERROR` - Cannot proceed due to error
- `NEEDS_CLARIFICATION` - Ambiguous requirements

Incomplete output that pretends to be complete is worse than an honest HALT. When in doubt, HALT.

---

## Acceptance Criteria Template {#acceptance-criteria}

Deliverable is COMPLETE when ALL true:

1. **Artifacts Exist**
   - Deliverable file at `/.spec/[workspace]/deliverables/[skill]/`
   - Execution log at `/.spec/[workspace]/logs/[skill]/`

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

If ANY criterion fails: `HALT: INCOMPLETE` with failures.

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
