# HALT Response Protocol

## Scope

**Read this when:** A skill returns a HALT signal, or an in-phase step fails.
**Skip this when:** Normal task completion, no HALT signal received.

## Producer-Defect HALT

Applies to every HALT and every failed in-phase step, including a `MISSING_INPUT` that names an agent-produced artifact.

**STEP 1** - Read the repair-round records already in the failed dispatch's log. A `HALT: INCOMPLETE` raised from the rule is already exhausted: go to Step 4.

**STEP 2** - When rounds remain and the rule's repair test holds, re-dispatch the producer with the finding on a fresh handoff and a fresh `log_path`. When the producer is the halted skill, that re-dispatch is the repair. Re-dispatch the halted skill only when it is a different, unfinished operation.

**STEP 3** - A producer-defect re-dispatch needs no superseding record: supersession is same-skill only, and when the producer is the halted skill the re-dispatch is the superseding dispatch.

**STEP 4** - On exhaustion, enter the missing-input steps below only for a named missing input; otherwise report the exhausted failure with its rounds through residue triage.

The repair test, bound and exhaustion are defined by the repair rule in `/.claude/skills/_shared/common-boilerplate.md#halt-protocol`; this section restates none of them.

## Missing-Input HALT

**CRITICAL:** Skills may return HALT signals when required inputs are missing. The orchestrator MUST handle these correctly.

First-class HALT codes in this runbook:

- `MISSING_INPUT` - a skill cannot proceed because required inputs are absent or ambiguous.
- `MISSING_BUSINESS_DATA` - a skill cannot proceed because a required category of business records is missing (per category, for example `MISSING_BUSINESS_DATA: team`).
- `PRODUCT_RECORD_MISSING` - a skill cannot proceed because a named business record path is missing (per named record path).

The handoff resolver reduces preventable missing-input HALTs by drafting manifest-required fields before invocation, but it does not change this protocol. A returned HALT is still authoritative execution feedback: verify existing resources, gather missing inputs when needed, and re-dispatch only after the handoff is complete.

A HALT is failure evidence on the dispatch record. The failed record blocks phase close until a later same-skill dispatch supersedes it or the operator accepts it. Gather the inputs and re-dispatch through the Skill lane.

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
   - Check the execution logs to see what was created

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

### Missing Business Records

`MISSING_BUSINESS_DATA` halts a whole record category (for example `MISSING_BUSINESS_DATA: team`); `PRODUCT_RECORD_MISSING` halts one named record path. Both mean records under `/.spec/shared/business/` must be created before the halted prep can rerun. Recover through the `admin-add-business-records` lane:

**STEP 1** - Run Steps 1-3 of the mandatory response unchanged: check the business folder first, then present the missing categories or record paths to the operator.

**STEP 2** - Gather each fact and its source from the operator.

**STEP 3** - Draft a direct-mode `admin-add-business-records` handoff:
   - `mode: direct`; no `phase`, `scope`, or `route`
   - `outputs.business_paths`: the exact missing record files, one entry per file
   - `inputs.records[]`: one item per file as `{path, facts: [{fact, source}], content?}`; `content` carries verbatim record text when the operator supplies it
   - Omit `outputs.log_path`; the handoff resolver fills it on the resolved draft.

**STEP 4** - Dispatch through the Skill lane (`Skill` tool, handoff path as the argument).

**STEP 5** - Rerun the halted prep with a fresh handoff, omitting `outputs.log_path` so the resolver fills the new path.

The lane is create-only: it refuses to write a file that already exists. A batch larger than one dispatch's window (guideline ~60 records, roughly one product batch) goes to a second dispatch carrying the remainder; never re-dispatch to overwrite.

Facts records under `facts/` add these cases to the lane:

- `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml` or `MISSING_BUSINESS_DATA: facts/office-coordinates.yaml` (a local project past `info-gathering`):
  - If the profiles record is missing, run record steps 1–5 of the local blueprint's Phase 1. Use the successful `build-gbp-profiles.ts` stdout for the profiles record.
  - If the coordinates record is missing, run `build-office-coordinates.ts` with the same arguments as the successful profiles build. For a coordinates-only halt, reuse the saved offices input, its `business-info` responses, both location lists and the confirmation file if the build used one. If a required input is missing or the build stops, follow the relevant Phase 1 record steps. Use the successful stdout for the coordinates record.
  - Dispatch the lane with one item per missing record and put its builder stdout in `records[].content`. Pass `facts_scope: local`, `facts_serp_list` and `facts_ads_list`.
- `MISSING_BUSINESS_DATA: facts/market.yaml` (raised by later phases when records name several countries or the business or e-commerce model is unresolved): gather the values and their sources as `records[].facts`. The lane renders them as YAML, with the inputs `facts_scope`, `facts_serp_list` and `facts_ads_list`.
- `facts/services.yaml` is optional and never halts.
- `facts/trust.yaml` is optional and never halts. To add it past `info-gathering`, the main session runs the trust sub-steps of its blueprint's Phase 1 (candidates, operator confirmation, build). It then dispatches the lane with the `build-trust-facts.ts` stdout as `records[].content` and the inputs `facts_scope`, `facts_serp_list` and `facts_ads_list`.

A `HALT: BUSINESS_FACTS_INVALID: <check line>` from the lane names the file, office or key, and field to fix. The refused file remains saved: ask the operator to correct it, or remove it so the lane can create a corrected record, then rerun the same check and require `ok` before resuming the halted prep.

### HALT Handling Flow

```
SKILL RETURNS → HALT
       ↓
PRODUCER-DEFECT CHECK → defect in an agent-produced artifact with
    rounds remaining and the repair test holding?
    yes → RE-DISPATCH PRODUCER → fresh handoff, fresh log_path,
          the finding carried → rerun the check
    no  → continue below
       ↓
MISSING INPUT NAMED? → no → report exhausted failure with its
    rounds through residue triage
       ↓ yes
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
