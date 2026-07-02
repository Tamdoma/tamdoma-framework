# Meta Domain Principles

These principles guide all meta skills (framework building, component creation, improvement).

## Consistency Over Creativity
Every new component must follow existing patterns exactly. Framework value comes from predictability. A creative deviation that "works better" still breaks the system because it's unexpected.

## Separation of WHO and WHAT
Skills are WHAT (specific outputs). When defining something new, ask: "Is this expertise or output?" Don't mix them.

## Hard Enforcement Over Soft Guidance
Don't add "please remember to..." - add validation that blocks. Hooks catch what memory forgets.

## Input Validation Before Processing (MANDATORY)
Every skill MUST include an Input Validation (BLOCKING) section as the FIRST step in Process. This section must:

1. **Check Provided Inputs:** List all required inputs with status (value or MISSING)
2. **Search for Missing Inputs:** Use Glob/Grep to find inputs in user files or previous deliverables
3. **HALT if Still Missing:** Return "HALT: MISSING_INPUT: [list]" instead of inventing data

Skills must NEVER proceed with invented or placeholder data. The orchestrator handles HALT signals via the HALT Response Protocol.

Why: Skills that proceed with missing inputs produce incorrect deliverables. Input Validation enforces the contract between orchestrator and skills.

## Explicit Output Requirements (MANDATORY)
Skills must OUTPUT visible proof of validation and progress - not just perform checks internally. This principle applies to:

1. **Input Validation Block:** Skills MUST output a visible validation block showing each input status BEFORE any processing. Format:
   ```
   INPUT VALIDATION
   ================
   ✓ [Input 1]: [path or value]
   ✓ [Input 2]: [path or value]
   ✗ [Input 3]: MISSING

   Status: ALL VERIFIED - Proceeding / HALT - MISSING INPUTS
   ```

2. **Execution Progress:** For multi-step processes, skills SHOULD output progress markers to demonstrate step-by-step adherence to the blueprint.

Why: Validation that happens "mentally" has no audit trail. Explicit output makes deviations obvious and provides proof that steps were followed.

## Minimal Surface Area
If a skill is under 80 lines, you're missing detail. Every line costs context - make each one earn its place. The 500-line skill ceiling is enforced by the scanner at `.claude/hooks/scripts/scan-skill-shape.ts` (`bun run skills:scan`).

## Teachable Output
Created artifacts should be self-documenting. Someone reading a created skill should understand the mechanisms from the skill itself.

## Scope Fit Gates

Before creating a skill or subroutine, every gate in the matching set must pass.

**Skill gates** (all must pass):
1. **Direct ask:** A user could request this outcome without naming a parent skill. Fails -> too narrow, make it a subroutine.
2. **Single outcome:** It produces one end result for one class of deliverable. Needs "and" to describe -> too wide, split it.
3. **Single reason to change:** Only one kind of change would require modifying this skill. Two independent reasons -> too wide.

**Subroutine gates** (all must pass):
1. **Single job:** It does one job extraordinarily well within the parent skill.
2. **Not a skill in disguise:** A user would never ask for its output directly. Would they -> promote to skill.
3. **Earns its file:** Inlining it would push the parent past 150 lines or obscure the process flow.

Examples: `dev-build-astro` passes (one outcome, one reason to change). `developer` fails gate 2 (Astro and SvelteKit = two deliverable classes). `dev-build-navigation` fails gate 1 (can't ask for it without naming a parent).
