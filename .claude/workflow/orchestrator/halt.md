# HALT Response Protocol

## Scope

**Read this when:** A skill returns a HALT signal with missing inputs, or the canonical spawn lane is unavailable before execution.
**Skip this when:** Normal task completion, no HALT signal received.

## HALT Response Protocol

**CRITICAL:** Skills may return HALT signals when required inputs are missing, and the orchestrator may HALT before spawn when the canonical spawn lane is unavailable. The orchestrator MUST handle these correctly.

First-class HALT codes in this runbook:

- `MISSING_INPUT` - a skill cannot proceed because required inputs are absent or ambiguous.
- `SPAWN_LANE_UNAVAILABLE` - the orchestrator cannot reach either accepted surface name for the canonical spawn lane before a skill spawn.

The handoff resolver reduces preventable missing-input HALTs by drafting manifest-required fields before spawn, but it does not change this protocol. A returned HALT is still authoritative execution feedback: verify existing resources, gather missing inputs when needed, and re-spawn only after the handoff is complete.

### HALT Signal Format

Skills return HALT in their output when they cannot proceed:

```
HALT: MISSING_INPUT: [input1, input2, input3]
Reason: [explanation of why these inputs are required]
```

### Orchestrator Response (MANDATORY)

When a skill returns a HALT signal, the orchestrator MUST follow this protocol:

**STEP 1 - CHECK EXISTING RESOURCES (BEFORE accepting HALT):**

Before proceeding with the HALT protocol, verify if the missing inputs already exist:

1. **Check business folder** at `/.spec/shared/business/` for relevant files
   - `/.spec/shared/business/business/` - Business info, descriptions
   - `/.spec/shared/business/services/` - Service categories, offerings
   - `/.spec/shared/business/locations/` - Location data
   - `/.spec/shared/business/brand/` - Brand guidelines
   - Other relevant subdirectories based on missing input type

2. **Check previous deliverables** at `/.spec/[category]/deliverables/`
   - Previous skill outputs that might contain the needed information
   - Read execution logs to understand what was created

3. **If inputs ARE found:**
   - Read the relevant files to extract the needed information
   - Re-spawn skill immediately with the found inputs
   - DO NOT ask user for information that already exists
   - Skip to Step 6 (re-spawn)

4. **If inputs are NOT found:**
   - Proceed with Steps 2-5 below to gather from user

**STEP 2 - EXTRACT MISSING INPUTS (if not found in Step 1):**

- Parse the list of missing inputs from the HALT signal
- Read the reason to understand what information is needed

**STEP 3 - PRESENT TO USER:**
   ```
   The [skill-name] skill requires additional information to proceed:

   MISSING INPUTS:
   - [input1]: [description of what's needed]
   - [input2]: [description of what's needed]
   - [input3]: [description of what's needed]

   Please provide this information.
   ```

**STEP 4 - GATHER INPUTS:**

- Simple text values: Ask directly in CLI
- Structured data: Create file template at appropriate path
- Existing resources: Ask user to provide path or confirm location

**STEP 5 - WAIT FOR USER INPUT:**

- Do NOT proceed until user provides complete information
- Confirm receipt and understanding of each input

**STEP 6 - RE-SPAWN SKILL:**
   - Include all originally provided inputs PLUS newly gathered inputs
   - Use same spawn template as original
   - Add note: "Re-spawning with complete inputs after HALT"

### HALT Handling Flow

```
SKILL RETURNS → HALT: MISSING_INPUT: [list]
       ↓
ORCHESTRATOR READS → Extract missing input list and reason
       ↓
PRESENT TO USER → Clear explanation of what's needed
       ↓
WAIT FOR INPUT → Gather all missing information
       ↓
RE-SPAWN SKILL → With complete input set (original + new)
       ↓
CONTINUE WORKFLOW → Normal task completion handling
```

### Example: IA Skill Missing Service Categories

**Scenario A - Inputs Already Exist:**

```
Skill returns:
"HALT: MISSING_INPUT: [service_categories]
Reason: Cannot create information architecture without knowing what services the business offers."

Orchestrator checks:
- Glob /.spec/shared/business/services/*.md
- Found: /.spec/shared/business/services/categories.md

Orchestrator reads file:
- Contents: List of plumbing services with descriptions

Orchestrator (internal):
"Inputs found in business folder. Re-spawning immediately with existing data."

[Re-spawns skill with service_categories from /.spec/shared/business/services/categories.md]
[NO USER INTERACTION NEEDED]
```

**Scenario B - Inputs Do Not Exist:**

```
Skill returns:
"HALT: MISSING_INPUT: [service_categories]
Reason: Cannot create information architecture without knowing what services the business offers."

Orchestrator checks:
- Glob /.spec/shared/business/services/*.md → No matches
- Glob /.spec/shared/business/business/*.md → Only business name found, no services

Orchestrator to User:
"The IA skill requires service information to proceed:

MISSING INPUT:
- service_categories: List of services offered by the business (name, description for each)

Please provide:
1. What services does Joe's Plumbing offer?
   (e.g., drain cleaning, pipe repair, water heater installation)
2. Brief description of each service

You can provide this:
A) Directly in chat (for 3-5 services)
B) In a file at /.spec/shared/business/services/categories.md (for many services)"

User provides:
"Drain cleaning, pipe repair, water heater service, emergency 24/7"

Orchestrator:
"Received. Re-spawning arch-create-ia with complete inputs..."

[Re-spawns with original inputs + service_categories]
```

### State Tracking

When a HALT occurs:

1. Update state.md with HALT status (preserve existing `revision` block if active):
   ```yaml
   halted_task:
     skill: [prefix]-[skill-name]
     missing_inputs: [list]
     reason: [from HALT message]
     halted_at: [ISO8601 timestamp]
   ```

2. After gathering inputs and re-spawning, clear the flag:
   ```yaml
   halted_task: null
   ```

### Edge Cases

| Scenario | Behavior |
|----------|----------|
| Skill returns multiple HALTs in a row | Each HALT must be resolved before re-spawning |
| User cannot provide missing input | Offer fallback options or skip the task |
| HALT for optional input | Confirm with user if they want to proceed without it |
| HALT during batch continuation | Treat as regular HALT - gather inputs and resume batch |

### Validation

A skill should return HALT when:
- Required input explicitly listed in skill definition is missing
- Input is ambiguous and cannot be reasonably inferred
- Proceeding without input would produce unusable output

A skill should NOT return HALT when:
- Input has a documented default or fallback
- Input can be reasonably inferred from context
- Input is optional and skill can proceed without it

<a id="spawn-lane-unavailable"></a>
## SPAWN_LANE_UNAVAILABLE

Use this HALT when the orchestrator is ready to spawn through the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`) but neither `Agent` nor `Task` is exposed in the active session's tool surface.

Do not emit this HALT when `Agent` is exposed and `Task` is not. Seeing `Agent` instead of `Task` is normal on Claude Code v2.1.63+ because PreToolUse normalizes both names onto the framework `Task` enforcement lane.

### HALT Signal Format

```
HALT: SPAWN_LANE_UNAVAILABLE: [perceived_gap]
Reason: [explanation]
```

### Orchestrator Response

When the canonical spawn lane is unavailable, the orchestrator MUST:

1. Surface the perceived gap to the operator.
2. State that framework skill execution requires the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`).
3. Stop before execution. Inline execution, native `Skill` substitution, or manual replay of `SKILL.md` is never a permissible fallback.
4. Offer exactly these recovery options:
   - Restore or identify the canonical spawn lane in the active session.
   - Restart the walk in a session where either `Agent` or `Task` is exposed.
   - Update `.claude/hooks/infrastructure/enforcement/normalize.ts` plus the coordinated prose canonical and regression test if Anthropic has renamed the spawn surface again.

No override token participates in this recovery protocol. Do not create or use any substitute-lane spawn override token.

This HALT is distinct from `PARALLEL_EXECUTION_MANDATE_VIOLATION`: `SPAWN_LANE_UNAVAILABLE` means no accepted spawn surface is exposed, while `PARALLEL_EXECUTION_MANDATE_VIOLATION` means the requested handoff shape violates the parallel execution contract.

Call sites that must link back to this section:

- [invoke-contract.md Step 6](./invoke-contract.md#step-6-spawn)
- [mini-blueprint-plan.md Plan Walking Step 4](./mini-blueprint-plan.md#plan-walking)
- [mini-blueprint-plan.md Session-Crash Resume Step 4](./mini-blueprint-plan.md#session-crash-resume)

### State Tracking

When this HALT occurs, record it under the existing `halted_task` block shape:

```yaml
halted_task:
  skill: [prefix]-[skill-name] # or orchestrator if no target skill is selected
  missing_inputs: [canonical_spawn_lane]
  reason: [from HALT message]
  halted_at: [ISO8601 timestamp]
```

Clear `halted_task` only after one of the listed recovery options restores the canonical spawn lane and the next spawn can proceed through that lane.

### Example

```
HALT: SPAWN_LANE_UNAVAILABLE: neither Agent nor Task is exposed in the active session tool surface
Reason: Framework skills must run through the canonical spawn lane so PreToolUse can validate the handoff, enforce spawn authority, and inject required libraries before the forked worker runs.
```

### Validation

Emit this HALT when:

- The next action is a framework skill spawn.
- The active session exposes neither `Agent` nor `Task`.
- Inline execution would be the only remaining path.

Do not emit this HALT when:

- `Agent` is visible but `Task` is not.
- `Task` is visible but `Agent` is not.
- A parallelizable skill has an invalid handoff shape; use `PARALLEL_EXECUTION_MANDATE_VIOLATION` instead.

## Related Runbooks

- [input-resolution.md](./input-resolution.md) - Prerequisite suggestion for missing inputs
- [handoff-drafting.md](./handoff-drafting.md) - Step 2 resolver report contract
- [invoke-contract.md](./invoke-contract.md) - Canonical invoke procedure
- [handoff-schema.md](./handoff-schema.md) - Handoff fields reused during re-spawn
- [interaction-checkpoints.md](./interaction-checkpoints.md) - User interaction protocols
