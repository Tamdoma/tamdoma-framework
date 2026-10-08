# HALT Response Protocol

## Scope

**Read this when:** A skill returns a HALT signal with missing inputs.
**Skip this when:** Normal task completion, no HALT signal received.

## Missing-Input HALT

**CRITICAL:** Skills may return HALT signals when required inputs are missing. The orchestrator MUST handle these correctly.

First-class HALT codes in this runbook:

- `MISSING_INPUT` - a skill cannot proceed because required inputs are absent or ambiguous.

The handoff resolver reduces preventable missing-input HALTs by drafting manifest-required fields before invocation, but it does not change this protocol. A returned HALT is still authoritative execution feedback: verify existing resources, gather missing inputs when needed, and re-dispatch only after the handoff is complete.

A recorded HALT also sets the `pending-halt` Skill-lane gate, which blocks further `Skill` invocations until it clears. Gather the inputs and re-dispatch through the Skill lane once the gate clears. A HALT whose origin is only a retired design retires instead of gating: it is recorded as retired and never blocks close.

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
   - Re-dispatch the skill immediately with the found inputs
   - DO NOT ask user for information that already exists
   - Skip to Step 6 (re-dispatch)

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

**STEP 6 - RE-DISPATCH SKILL:**
   - Rewrite the handoff with all originally provided inputs PLUS newly gathered inputs
   - Invoke the skill through the Skill lane (`Skill` tool, handoff path as the argument)
   - Add note: "Re-dispatching with complete inputs after HALT"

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
RE-DISPATCH SKILL → With complete input set (original + new)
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
"Inputs found in business folder. Re-dispatching immediately with existing data."

[Re-dispatches the skill with service_categories from /.spec/shared/business/services/categories.md]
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
"Received. Re-dispatching arch-create-ia with complete inputs..."

[Re-dispatches with original inputs + service_categories]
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

2. After gathering inputs and re-dispatching, clear the flag:
   ```yaml
   halted_task: null
   ```

### Edge Cases

| Scenario | Behavior |
|----------|----------|
| Skill returns multiple HALTs in a row | Each HALT must be resolved before re-dispatching |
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

## Related Runbooks

- [input-resolution.md](./input-resolution.md) - Prerequisite suggestion for missing inputs
- [handoff-drafting.md](./handoff-drafting.md) - Step 2 resolver report contract
- [invoke-contract.md](./invoke-contract.md) - Canonical invoke procedure
- [handoff-schema.md](./handoff-schema.md) - Handoff fields reused during re-dispatch
- [interaction-checkpoints.md](./interaction-checkpoints.md) - User interaction protocols
