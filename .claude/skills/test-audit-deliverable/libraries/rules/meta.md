# Meta Category Rules

Rules are organized by target skill. Apply only rules matching the `target_skill` being validated.

---

## When `target_skill = meta-create-skill`

### Folder Structure
- **Rule:** Skill folder must have SKILL.md and .gitkeep files in subfolders
- **Check:** Verify kit/, libraries/, scripts/, assets/ folders with .gitkeep
- **Severity:** High if structure incomplete

### YAML Frontmatter
- **Rule:** SKILL.md must have valid YAML frontmatter
- **Check:** Verify name, description, version, output-type fields
- **Severity:** Critical if frontmatter missing

### Description Quality
- **Rule:** Description should be 2-4 sentences with specific domain examples
- **Check:** Verify examples are not generic categories
- **Severity:** Medium if generic

### Line Count (Advisory)
- **Rule:** Skills should be 80-150 lines
- **Check:** Count lines in SKILL.md
- **Severity:** Low if outside range (advisory for new skills)

### Input Validation First
- **Rule:** Process section must start with Input Validation (BLOCKING)
- **Check:** Verify first process section is input validation
- **Severity:** High if missing or not first

### HALT Protocol
- **Rule:** Input validation must include 3-step protocol (check, search, HALT)
- **Check:** Verify all three steps documented
- **Severity:** High if protocol incomplete

### Validation Checklist Count
- **Rule:** Validation checklist must cover the skill's verification input and structural checks
- **Check:** Read the checklist
- **Severity:** Medium if missing checks

### Quality Criteria Format
- **Rule:** Quality Criteria must have Good AND Bad examples
- **Check:** Verify both sections present with concrete examples
- **Severity:** Medium if examples missing

### No Legacy Discovery Artifacts
- **Rule:** No separate router-era artifact should be created for the new skill
- **Check:** Verify the skill folder contains only the expected skill assets
- **Severity:** High if extra legacy artifact exists

### Description Discoverability
- **Rule:** YAML description should be specific enough for explicit human skill selection
- **Check:** Verify description names outputs, domains, and distinguishing context
- **Severity:** Medium if generic or ambiguous

### Discoverability Review Logged
- **Rule:** Skill creation log should mention the final description/discoverability review
- **Check:** Check log for the description/discoverability review note
- **Severity:** Medium if not mentioned

---

## When `target_skill = meta-create-blueprint`

### Blueprint Location
- **Rule:** Blueprint must be created at `/.claude/workspaces/[package]/blueprints/[name].md`
- **Check:** Verify file exists at correct path
- **Severity:** Critical if wrong location

### Phase Structure
- **Rule:** Blueprint must define ordered phases (minimum 2)
- **Check:** Count phases in frontmatter and body
- **Severity:** Critical if phases missing

### Phase Fields
- **Rule:** Each phase must have: number, name, agent, skill, output-type, deliverable-path
- **Check:** Verify all 6 fields per phase
- **Severity:** High if fields missing

### Checkpoint Definition
- **Rule:** Blueprint must have at least 1 user checkpoint
- **Check:** Search for checkpoint definitions
- **Severity:** High if no checkpoints

### Skill Sufficiency Analysis
- **Rule:** Blueprint must include skill gap analysis section
- **Check:** Search for "Skill Gap Analysis" or "Sufficiency Assessment"
- **Severity:** High if missing

### Skill References Valid
- **Rule:** Referenced skills in phases must exist
- **Check:** Validate each skill reference resolves to a real skill
- **Severity:** Critical if skill not found

### Line Count
- **Rule:** Blueprint should be 50-200 lines
- **Check:** Count total lines
- **Severity:** Medium if outside range

### Workflow Diagram
- **Rule:** Blueprint should include ASCII workflow diagram
- **Check:** Search for workflow diagram section
- **Severity:** Medium if missing

### Phase Decomposition Compliance (SPLIT/NO-SPLIT)
- **Rule:** Phases must comply with decomposition rules in `/.claude/workflow/phase-decomposition-rules.md`
- **Checks:**
  - **SPLIT-01:** Skills with `unit_execution` (prep/batch/finalize) and zero subroutines in YAML must be split — each lifecycle becomes a sub-phase
  - **SPLIT-02:** Internal DAGs with fork/join barriers must split at barrier — pre-barrier sub-phases use `parallel-with`
  - **SPLIT-03:** Hard gate subroutines (credentials, environment checks) blocking subsequent work must split into preflight + execution sub-phases
  - **NO-SPLIT-01:** Phases with ≤3 subroutines, no prep/batch, no DAG, no hard gates must NOT be split
  - **NO-SPLIT-02:** Setup steps producing no verifiable disk artifacts must NOT be split — fold as phase gates
- **Check:** For each phase, load the mapped skill's subroutine inventory. Count subroutines, check for prep/batch/finalize patterns, check for hard-gate subroutines (api/check-*, phases/environment-*). Verify splits align with rules.
- **Severity:** High if SPLIT-01/02/03 violated (should be split but isn't). Medium if NO-SPLIT-01/02 violated (trivial split). Low if SPLIT-04 not evaluated (advisory).

### Verification Sub-Phase Coverage
- **Rule:** Blueprints should insert `test-verify` phases after lossy transformations, fidelity-sensitive builds, or outputs that are expensive to debug later
- **Check:** Look for explicit verification sub-phases after content writing, extraction, component build, and rendered assembly surfaces when those risks are present
- **Severity:** High if a blueprint omits a clearly-needed verification phase for those surfaces

### Parallel-With Validity
- **Rule:** `parallel-with` references must point to an existing phase in the same blueprint and form valid cohorts
- **Check:** For each phase with `parallel-with`, verify the referenced phase exists. Verify the referenced phase does NOT also have `parallel-with` pointing to a third phase (only pairs supported). Verify both phases are adjacent in YAML order.
- **Severity:** High if reference is dangling or forms invalid cohort

### Schema Version
- **Rule:** Blueprint must include `_schema_version` matching current blueprint schema version
- **Check:** Verify `_schema_version` field exists in frontmatter and matches `/.claude/schemas/blueprint.schema.yaml` version
- **Severity:** Medium if missing (validation runs in compatibility mode)

---

## Universal Meta Rules

### Placeholder Detection
- **Rule:** No placeholder content in final deliverables
- **Check:** Scan for [TBD], [TODO], [name], placeholder patterns
- **Severity:** Critical if found

### Execution Log
- **Rule:** Execution log exists at expected path
- **Check:** Verify `/.spec/meta/logs/[skill]/` has log file
- **Severity:** High if log missing

### Handoff Notes
- **Rule:** Deliverable includes Handoff Notes section
- **Check:** Search for "Handoff Notes" heading
- **Severity:** Medium if missing
