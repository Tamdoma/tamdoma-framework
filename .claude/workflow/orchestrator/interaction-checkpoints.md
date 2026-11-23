# User Interaction Checkpoints

## Scope

**Read this when:** About to invoke a skill, after a task completes, or at any phase boundary.
**Skip this when:** Quick edits, internal state updates, trivial changes.

## Two Types of Checkpoints

This document covers two distinct checkpoint mechanisms with different enforcement levels:

| Checkpoint Type | When | Conditional? | Enforcement |
|-----------------|------|--------------|-------------|
| **Pre-Phase Validation** | Before invoking a skill | Always; blocks only unresolved input or hard authority boundaries | Input/schema validation plus the Skill-lane gate set |
| **Post-Phase Checkpoint** | After the skill completes | **NO** - mandatory when `checkpoint: true` | **Hard checkpoint gate (hook-enforced)** |

### Pre-Phase Validation (Conditional)

**Pre-phase checkpoints are conditional when:**
- Inputs are **MISSING** (not found in `/.spec/` or prior deliverables)
- Inputs are **UNCLEAR** (ambiguous, need user decision)

**When inputs are already resolved from workflow context:**
- Show the compact checklist
- Mark the checklist status as `ALL VERIFIED`
- Continue immediately; the Skill-lane gates in `pretool-skill` block the invocation if a gate is unresolved

This prevents over-prompting when the orchestrator has sufficient context from `/.spec/` deliverables or prior user input.

### Post-Phase Checkpoint (Mandatory)

**Post-phase checkpoints are MANDATORY when the blueprint phase has `checkpoint: true`.**

This is enforced by a hard **checkpoint gate** at the hook level:
- When a skill completes for a phase with `checkpoint: true`, the PostTool hook sets a `checkpoint_gate`
- While `checkpoint_gate` is unresolved, the PreTool hook **BLOCKS** any Skill invocation that targets a later blueprint phase
- The gate clears **ONLY** when the operator approves in words and the orchestrator runs `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>`, or when the operator issues the explicit waiver `CHECKPOINT OVERRIDE: SKIP`, which advances the phase once through the same checks as approval and records a durable `skipped` outcome
- **Resume/continuation instructions NEVER override checkpoint gates**

Only the explicit operator commands above clear the gate; orchestrator instructions like "continue without asking questions" never resolve it.

## User Interaction Points (CRITICAL)

**BOUNDARY RULE:** The orchestrator pauses at unresolved input decisions, blocking Skill-lane gates, and mandatory post-phase checkpoints. A verified checklist alone does not create a new decision boundary.

### Interaction Types

| Type | Owner | When | Purpose |
|------|-------|------|---------|
| Pre-Phase Validation | Orchestrator | Before invoking a skill | Verify inputs exist or gather from user |
| Mid-Execution Questions | Skill worker | During execution | Resolve ambiguity, make significant decisions |
| Post-Phase Checkpoint | Orchestrator | After the skill completes | User approves deliverable before next phase |

### Checkpoint Severity

| Severity | Examples | Required Action |
|----------|----------|-----------------|
| CRITICAL | Deploy, publish, delete, overwrite | User must type "CONFIRM" to proceed |
| STANDARD | Phase completion, deliverable review | Approve via approve-checkpoint.ts, review, request changes, or stop |
| ADVISORY | Progress update, batch status | Acknowledge (or auto-continue after 30s) |

## Pre-Phase Validation Protocol

Input validation is mandatory before every skill invocation. The Skill-lane gate set (`checkpoint-gate`, `user-phase-gate`, `verification-gate-failure`, `handoff-schema`, `phase-sequence`, `manifest-enforcement`, `context-embed`, `parallel-execution`) enforces the remaining boundaries at invocation time; see [invoke-contract.md](./invoke-contract.md) Step 4.

### V1: Development Phase Pre-Validation (BLOCKING)

**Source:** 2025-12-18-missing-services-page-audit.md

Before starting ANY development phase (dev-build-astro or similar), verify all upstream deliverables exist:

**Step 1: Count Composition Maps**
```
Glob: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/**/*.json
Expected: [N composition files]
```

**Step 2: Count Content Files**
```
Glob: /.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/**/*.md
Expected: [N content files across subdirectories]
```

**Step 2b: Validate Composition Coverage**

Confirm every non-SECONDARY page from IA has a composition JSON:
1. **CUSTOM pages:** Each CUSTOM page has a file in `compositions/[project]/custom/[slug].json`
2. **Template types:** Each named template type (SERVICE, LOCATION, etc.) has a file in `compositions/[project]/templates/[type].json`

If missing compositions for any non-SECONDARY pages: BLOCK development start.

**Step 3: Compare Counts**
```
| Deliverable Type | Compositions | Content | Status |
|------------------|--------------|---------|--------|
| CUSTOM pages     | [N]          | [N]     | [FOUND]/[MISSING] |
| Template types   | [N]          | [N]     | [FOUND]/[MISSING] |
| SECONDARY pages  | (prose only) | [N]     | [FOUND]/[MISSING] |
```

**Step 4: If ANY pages lack composition maps:**

Present to user:
```
[UNCLEAR] DEVELOPMENT VALIDATION WARNING

[X] pages have no corresponding composition maps:
- [page1] -> No composition file
- [page2] -> No composition file

Options:
A) Run composition skill now (invoke design-create-compositions first)
B) Acknowledge incomplete compositions (document as incomplete)
C) Reduce scope (revise IA to remove pages)

Select an option to continue:
```

**Step 5: BLOCK development start until resolved**

Do NOT invoke the development skill until user selects an option and:
- Option A: Composition skill completes successfully
- Option B: User explicitly acknowledges incomplete compositions
- Option C: Pages removed from scope

This prevents building pages without composition maps, which causes incomplete deliverables.

**MANDATORY STEPS (NON-SKIPPABLE):**

1. Read the skill's Input section to identify required inputs
2. For each required input, verify it exists OR can be inferred
3. **MUST SHOW to user:** Build and display input status checklist:
   ```
   REQUIRED INPUTS CHECK - Before invoking [skill-name]

   [FOUND] [Input 1]: Found at [path] or [value]
   [FOUND] [Input 2]: Found at [path] or [value]
   [MISSING] [Input 3]: MISSING - [what is needed]
   [UNCLEAR] [Input 4]: UNCLEAR - [what needs clarification]

   Please provide any missing information. If all inputs are verified, I will write the handoff and invoke the skill through the Skill lane.
   ```
4. **RESOLVE THE BOUNDARY:** If inputs are missing or unclear, pause for the user to provide them. If all inputs are verified, write the handoff and invoke the skill; the Skill-lane gates block the invocation if a boundary is unresolved.
5. **BLOCKING:** Do NOT proceed with placeholders, invented data, or unverified assumptions
6. **VALIDATION:** If a Skill-lane gate blocks the invocation, resolve that gate before retrying
   - If user provides missing inputs, acknowledge and update checklist, then ask again
   - If user declines, do not invoke the skill

**CRITICAL ENFORCEMENT:** This checklist is NON-SKIPPABLE. The orchestrator MUST:
1. SHOW the input status checklist to the user (Step 3)
2. Resolve missing or unclear inputs before invoking
3. Resolve any blocking Skill-lane gate before retrying the invocation

Invoking without input validation, or bypassing a blocking gate, violates the framework protocol.

## Mid-Execution Question Protocol

**Skill workers use `AskUserQuestion` tool when:**
- Information is genuinely ambiguous (cannot be inferred)
- Decision significantly affects output quality
- Multiple valid approaches exist with different trade-offs
- Required information is missing from provided inputs

**Skill workers do NOT ask when:**
- Skill provides clear guidance for the situation
- Question was already answered in input context
- Default behavior is documented and appropriate
- Question is trivial or does not affect outcome

This protocol covers inline skills only. A `context: fork` skill never asks: it returns the item in its artifact or HALTs with the [halt.md](./halt.md) signal, and the parent runs the question.

## Post-Phase Checkpoint Protocol

**AFTER every skill completes:**

1. **Update state.md FIRST** (before presenting to user):
   ```yaml
   phase: [current phase name]
   active_agent: null
   last_updated: [ISO8601 timestamp]
   ```
   Also update Progress table with phase status "In review".
   **Revision:** If `revision` block is active, preserve it. After approval, remove the completed phase from `revision.phases_remaining`. If `phases_remaining` is now empty, set `revision: null` and log completion in Progress table. See [state-and-modes.md](./state-and-modes.md) Section Revision Scope Propagation.

2. **Verify deliverable exists** (see [verification.md](./verification.md))

2.5. **Run verification** (see [verification.md](./verification.md)). Deterministic deliverable verification must pass before presenting the checkpoint, and any adjacent explicit `test-verify` phase must have completed if the blueprint placed one before review.

3. **Summarize to user** (include verification outcome):
   ```
   ## Phase Complete: [Phase Name]

   **Skill:** [prefix]-[skill]

   **Verification: PASS**
   - Deliverable Verification: PASS
   - Checklist Compliance: PASS (N/M verified)

   **Deliverables Created:**
   - [path/to/file1.md] - [brief description]
   - [path/to/file2.md] - [brief description]

   **Key Decisions Made:**
   - [Decision 1]
   - [Decision 2]

   **Handoff Notes:** [from the skill worker]
   ```

   If verification failed, show findings instead:
   ```
   **Verification: ISSUES FOUND**
   - Deliverable Verification: FAIL
     - [finding 1]
     - [finding 2]
   - Checklist Compliance: FAIL (N/M verified)
     - UNVERIFIED: [item text]
   ```

3.5. **Preview Server Offer (design-create-components only)**

   **Trigger:** The completed skill is `design-create-components` AND `media_path` was present in the handoff inputs.

   When triggered, ask **before** presenting the checkpoint options:
   ```
   The component library uses real photos with repo-relative paths.
   Would you like me to start a preview server so you can review with images loading? (Y/N)
   ```

   This Y/N question is **NOT a checkpoint gate action** -- it controls only whether a preview server starts. The approval step below remains the sole checkpoint resolution path.

   **If Y:**
   1. Start a Bun preview server from the project root:
      ```bash
      bun .claude/scripts/preview-server.ts
      ```
      Server binds to `127.0.0.1` on an ephemeral port (port 0). Bun returns the port programmatically.
   2. Print the URL to the user:
      ```
      Preview server running at: http://127.0.0.1:[port]
      Component library: http://127.0.0.1:[port]/[relative-path-to]/_component-library.html
      ```
   3. Proceed to step 4 (present the checkpoint options). Server stays alive.
   4. **Cleanup:** Kill the server process when the checkpoint resolves.

   **If N:** Proceed directly to step 4.

   **On session resume:** If the checkpoint is re-presented after a crash/resume (see startup.md Section Session Resume Protocol), the preview server from the previous session is dead. Re-offer the Y/N choice when re-presenting the checkpoint so the user can start a fresh server if needed.

   **Not triggered:** Skip this step entirely for all other skills and for `design-create-components` without `media_path`.

4. **Present options:**

   When verification PASSED:
   ```
   Would you like to:
   - Approve and continue to next phase
   - Review the deliverables first (I'll show contents)
   - Request changes before continuing
   - Stop here for now
   ```

   When verification FAILED:
   ```
   Verification found issues. Would you like to:
   - Approve after repair or scoped acceptance
   - Review the deliverables (I'll show contents)
   - Re-run the phase to fix issues
   - Stop here for now
   ```

   Approval remains refused while deliverable failures are unresolved. Repair the outputs or record a scoped answer for each acceptable problem through [residue-triage.md](./residue-triage.md) before approval. Unknown checks must run before approval and cannot be accepted.

5. **WAIT for explicit user response**

   **HARD ENFORCEMENT:** For phases with `checkpoint: true`, a hook-level `checkpoint_gate` is set automatically when the skill completes. This gate:
   - Blocks any Skill invocation that targets a later phase
   - Clears ONLY when the operator approves in words and the orchestrator runs `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>`, or on an explicit `CHECKPOINT OVERRIDE: SKIP` waiver
   - Persists across sessions (crash/resume safe)
   - Cannot be bypassed by orchestrator decisions or "continue without questions" instructions

   No fixed word or letter resolves the gate; recognizing an operator approval is the orchestrator's judgment. While the gate awaits, the UserPromptSubmit hook stamps the latest operator prompt onto the gate and the script carries the stamped text into the outcome record.
   - Operator approves -> The orchestrator runs `bun .claude/workflow/scripts/approve-checkpoint.ts --phase <phase>`. The script resolves the gate and advances the phase unless it refuses with one line naming the reason: open deliverable verification failures (the phase stays put until the failure clears on rechecked evidence or scoped acceptance), no open gate for that phase, no stamped operator prompt on the gate, or a gate declaring `approval_skill` (the refusal names the owning skill, which approves it instead, and prints its runnable approve command)
   - Review, changes, or stop -> Gate stays active (status: awaiting_user); the orchestrator shows the deliverables, notes feedback, or marks the work stopped
   - `CHECKPOINT OVERRIDE: SKIP` -> Gate advances once through the same checked transition as approval, recording a durable `skipped` outcome bound to the phase entry; refused with a reason when approval would refuse (deliverable failures open, stale gate, stopped gate, no computable next phase, gate armed under a different phase entry) always refused at phases marked `approval_required`, whose reply names approve or stop as the alternatives; and refused at phases declaring `approval_skill`, whose reply names the owning skill's approve command; with no live gate it also applies when the current phase is a `checkpoint: true` phase whose skill never ran, and is refused otherwise

6. **Update state.md** (after user responds):

   | Operator Reply | State Update |
   |----------------|--------------|
   | Approve | Script resolves the gate; mark phase "Complete" in Progress, clear `pending_checkpoint`, set next phase |
   | Review | No change (wait for follow-up); gate stays `awaiting_user` |
   | Request changes | Keep phase "In review", note feedback in state; gate stays `awaiting_user` |
   | Stop | Set `blocked: true`, preserve current state |

7. **Log decision** to `/.spec/orchestrator/checkpoints.md`

## Mode-Specific Checkpoint Behavior

| Mode | Pre-Phase | Mid-Execution | Post-Phase |
|------|-----------|----------|------------|
| Blueprint mode | Required at phase boundaries | Worker discretion | Required at phase boundaries |
| Direct mode | Required if inputs unclear | Worker discretion | Optional for single deliverable |
| Quick Work | Optional (trivial changes) | Worker discretion | Optional |

**Quick Work:** Single-file edits, typo fixes, simple changes that take <2 minutes.

## Batch Work Checkpoints

For tasks producing **>5 similar deliverables** (e.g., content for 20 pages):

| Checkpoint | When | Purpose |
|------------|------|---------|
| First Item | After 1st deliverable | Validate pattern, catch issues early |
| Mid-Point | At ~50% completion | Course correction opportunity |
| Completion | After all items done | Final approval before next phase |

**Do NOT checkpoint every individual item.** Use BATCH_CONTINUE protocol for delivery.

### First-Item Checkpoint (MANDATORY)

**CRITICAL:** First-item validation is NON-SKIPPABLE for batch tasks producing >5 similar items.

This checkpoint prevents cascading errors where a pattern mistake propagates across all remaining items.

#### Step 1: First Item Only Invocation

When invoking skills that will produce multiple similar items:

```
Create ONLY the first item: [item name]

After creating the first item, STOP and return for pattern validation.
Do NOT continue with remaining items until I confirm the pattern is correct.

Return the deliverable path so I can review before continuing.
```

#### Step 2: Validate Pattern

After a worker invoked through the Skill lane returns with the first item, orchestrator MUST:

1. **Read the first item deliverable** (not just the log)
2. **Check for issues:**
   - [ ] All expected sections present
   - [ ] No placeholder content (`[TODO]`, `Lorem ipsum`, etc.)
   - [ ] Format matches expected structure
   - [ ] Content quality meets requirements
3. **Identify any pattern that would propagate** to remaining items

#### Step 3: User Checkpoint

Present result with explicit options:

```
FIRST ITEM CHECKPOINT (MANDATORY)
==================================
Created: [first item name]
Path: [deliverable path]

Pattern validation:
- [FOUND]/[MISSING] All sections present
- [FOUND]/[MISSING] No placeholder content
- [FOUND]/[MISSING] Format matches expected structure

Review before I create [N-1] remaining items.

Options:
A) Approve - Pattern looks good, continue with remaining items
B) Review - Show me the full content first
C) Revise - Fix issues before continuing
D) Stop - Do not create remaining items
```

#### Step 4: Conditional Continuation

| User Choice | Action |
|-------------|--------|
| A) Approve | Proceed with remaining items in batches |
| B) Review | Show full content, wait for new choice |
| C) Revise | Make corrections, present first item again |
| D) Stop | Mark task as stopped, do not continue |

**BLOCKING:** Do NOT invoke remaining items without explicit "A" approval.

**Never Auto-Continue:** Batch continuation requires explicit user confirmation.

## Specification Compliance Metrics (MANDATORY)

**Source:** 2025-12-18-missing-services-page-audit.md

All completion checkpoints MUST include expected vs actual comparison:

```
COMPLETION CHECKPOINT
=====================
Phase: [phase name]
Specification Source: [IA/wireframe/mockup path]

SPECIFICATION COMPLIANCE:
| Metric | Expected | Actual | Status |
|--------|----------|--------|--------|
| Pages | 25 | 22 | [UNCLEAR] INCOMPLETE |
| Sections (H2) | 45 | 42 | [UNCLEAR] INCOMPLETE |
| Components | 8 | 8 | [FOUND] COMPLETE |

Missing Items:
- services.astro (expected from IA line 45)
- contact.astro (expected from IA line 78)
- about.astro (expected from IA line 23)

[If incomplete]:
[UNCLEAR] Specification compliance is incomplete. Review missing items before approving.

Options:
A) Approve anyway - Accept partial completion
B) Complete missing - Create remaining items
C) Review specification - Show me the source document
D) Stop - Do not proceed
```

**How to calculate metrics:**
1. Read specification source (IA, wireframe, or mockup)
2. Count expected items (pages, sections, components)
3. Count actual deliverables created
4. Calculate completeness percentage

**NEVER present a checkpoint with just "22 pages built" without the expected count.**

## Checkpoint Persistence

Before requesting user input, write to `/.spec/orchestrator/state.md`:

```yaml
pending_checkpoint:
  type: pre_phase | post_phase
  severity: critical | standard | advisory
  phase: [phase name]
  context: [brief summary of what's being asked]
  deliverables: [list of paths if post_phase]
  asked_at: [ISO8601 timestamp]
  # Specification compliance metrics
  compliance:
    specification_source: [path to IA/wireframe/mockup]
    expected_count: [number]
    actual_count: [number]
    completeness_percent: [0-100]
    missing_items: [list of missing items]
```

On session resume:
1. Check for `pending_checkpoint` in state.md
2. If found, re-present the checkpoint to user
3. Do NOT auto-proceed past an unanswered checkpoint

## Checkpoint Example Flow

```
USER: "Create content for the medspa homepage"

ORCHESTRATOR (Pre-Phase Validation):
"Before writing homepage content, I need to confirm:

[FOUND] Business name: Glow Aesthetics MedSpa (from /.spec/shared/business/business/info.md)
[FOUND] Services: Injectables, Skin Treatments, Body Contouring
[UNCLEAR] Target audience: Not specified
[UNCLEAR] Unique selling points: Not specified

Please provide:
1. Who is your primary target audience?
2. What makes Glow Aesthetics different from competitors?

Or should I proceed with general assumptions?"

USER: "Women 30-50, USP is board-certified providers and personalized plans"

ORCHESTRATOR: "Got it. Invoking write-content through the Skill lane..."

[Skill worker executes]

ORCHESTRATOR (Post-Phase Checkpoint):
"## Phase Complete: Homepage Content

**Skill:** write-content

**Deliverables Created:**
- /.spec/writer/deliverables/pages/homepage.md - 650 words

**Key Decisions Made:**
- Used 'confidence' and 'natural results' as emotional hooks
- Emphasized board certification in trust signals

Would you like to:
- Approve and continue
- Review the content first
- Request changes
- Stop here"

USER: "Show me the content first"

ORCHESTRATOR: [Shows homepage.md content]

USER: "Looks good, go ahead"

ORCHESTRATOR: [Runs bun .claude/workflow/scripts/approve-checkpoint.ts --phase homepage-content]

ORCHESTRATOR: "Approved. Proceeding to next phase..."
```

## Related Runbooks

- [invoke-contract.md](./invoke-contract.md) - Canonical invoke procedure before checkpointed work
- [verification.md](./verification.md) - Deliverable verification protocol
- [state-and-modes.md](./state-and-modes.md) - Mode-specific behavior
- [batching.md](./batching.md) - Batch handling protocol
