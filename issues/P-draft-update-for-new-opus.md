# Tamdoma Framework Claude Opus 4.7 Hardening Pass

## Purpose

Update the framework for Claude Opus 4.7 behavior without adding a new user-facing mental model.

Claude 4.7 is stricter, more literal, and less willing to fill gaps implicitly. This framework should benefit from that, but only if the Markdown contracts are internally consistent and the hooks enforce the measurable parts.

This is a cleanup and hardening pass, not a redesign.

## Non-Goals

Do not add a new orchestration concept.

Do not add a new user control token.

Do not add a new phase type.

Do not create a second library-loading mechanism.

Do not make the framework more Claude-specific than it already is.

Do not replace the handoff -> forked skill -> log -> verification model.

## Core Decisions

1. Every skill spawn requires user authority through the existing `PROCEED` / `PROCEED B<n>` / `SPAWN OVERRIDE: NO PROCEED` system.
2. Remove all Markdown that says the orchestrator may skip the PROCEED gate.
3. `default_load: true` means “this library must be injected into the fork.”
4. All existing `libraries.required[]` entries should become `default_load: true`.
5. Do not create compact library summaries for this pass.
6. Add a universal No Fill-In Contract.
7. Deterministically enforce the measurable parts of No Fill-In through existing validators.
8. A targeted subroutine run is not “subroutine-only in isolation.” It is:
   - parent `SKILL.md` boot contract,
   - injected principles/libraries,
   - Step 0 / Step 0.x context loading,
   - then the selected subroutine only.
9. Parallel execution should use numeric triggers, not “could benefit” language.
10. Normalize mojibake and decorative symbols to ASCII tokens.
11. Tighten log path language so `handoff.outputs.log_path` is always authoritative.

---

# P0: Fix PROCEED Gate Contradictions

## Problem

The Markdown currently says the orchestrator may skip the PROCEED gate in some cases, but the hook implementation does not allow that.

The hook reality is in:

- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`
- `.claude/hooks/userprompt/userprompt-controls.ts`

The authoritative user actions are:

- `PROCEED`
- `PROCEED B<n>`
- `SPAWN OVERRIDE: NO PROCEED`

The handoff field `user_confirmation.proceed: true` is schema evidence only. It is not the actual source of spawn authorization.

## Files to Update

- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/interaction-checkpoints.md`
- `.claude/workflow/orchestrator/handoff-schema.md`

## 1. Replace Step 4 in `invoke-contract.md`

Remove the entire section titled:

```markdown
#### Skip PROCEED Gate (Explicit User Request)
```

Replace Step 4 with:

```markdown
### Step 4: User Authority Gate

Every framework skill spawn requires one of:

1. The user has typed `PROCEED` for the current pending spawn gate.
2. The user has typed `PROCEED B<n>` for the current pending batch gate.
3. The user has typed `SPAWN OVERRIDE: NO PROCEED`.

The handoff field `user_confirmation.proceed: true` is schema evidence only.
It is not spawn authorization. Spawn authorization comes from the
UserPromptSubmit intent gate.

When all inputs are verified, show a compact required-input checklist and ask
the user to type `PROCEED`.

Do not attempt the Task spawn again until UserPromptSubmit confirms the gate.
```

## 2. Update Enforcement Summary in `invoke-contract.md`

Replace this current item:

```markdown
4. Do not invoke without either explicit `PROCEED` or a valid skip-gate case.
```

With:

```markdown
4. Do not invoke without explicit user authority through `PROCEED`, `PROCEED B<n>`, or `SPAWN OVERRIDE: NO PROCEED`.
```

## 3. Update Default-Load Libraries Section in `invoke-contract.md`

Replace the existing section:

```markdown
#### Default-Load Libraries

The PreToolUse enforcement engine then handles the runtime wiring:

- `library-injection` injects required library content into the Task prompt via `updatedInput`.
- `default_load: true` libraries are injected automatically from the skill contract.
- `libraries.force_load` adds extra non-default libraries for the specific run.
```

With:

```markdown
#### Default-Loaded Libraries

The PreToolUse enforcement engine handles runtime library wiring.

Framework rule:

- `default_load: true` means the library is mandatory fork context.
- Every skill-owned `libraries.required[]` entry must declare `default_load: true`.
- The `library-injection` rule injects those libraries into the Task prompt via `updatedInput`.
- `libraries.force_load` is a compatibility escape hatch for exceptional run-specific shared references. Do not use it as the normal mechanism for skill-owned methodology.

If a skill-owned required library is not marked `default_load: true`, the spawn should be blocked until the skill contract is fixed.
```

---

# P0: Fix `interaction-checkpoints.md`

## Problem

This file currently contains a contradiction.

It says:

```markdown
When inputs are already resolved from workflow context:
- Skip the checklist display
- Skip waiting for PROCEED
- Spawn immediately with `Status: ALL VERIFIED`
```

Later it says the checklist and confirmation are non-skippable.

Claude 4.7 will follow one branch literally instead of reconciling the intended policy.

## Required Change

In `.claude/workflow/orchestrator/interaction-checkpoints.md`, replace the current “When inputs are already resolved” block with:

```markdown
**When inputs are already resolved from workflow context:**

- Show a compact checklist instead of a long diagnostic checklist.
- Mark each required input as `FOUND`, `VERIFIED`, or `DEFAULTED`.
- Ask the user to type `PROCEED`.
- Do not spawn until the UserPromptSubmit gate confirms `PROCEED`.

Resolved inputs reduce checklist length. They do not remove the spawn gate.
```

## Update the Checkpoint Type Table

Change Pre-Phase Validation from conditional to always required before skill spawn.

Use this wording:

```markdown
| Checkpoint Type | When | Conditional? | Enforcement |
|-----------------|------|--------------|-------------|
| **Pre-Phase Validation** | Before spawning a skill | Always; compact when all inputs are resolved | Spawn gate (hook-enforced) |
| **Post-Phase Checkpoint** | After agent completes | **NO** - mandatory when `checkpoint: true` | **Hard checkpoint gate (hook-enforced)** |
```

## Replace Mojibake in Checklist Example

Replace corrupted symbols with ASCII tokens.

Use this checklist format:

```markdown
REQUIRED INPUTS CHECK - Before spawning [skill-name]

[FOUND] [Input 1]: Found at [path] or [value]
[VERIFIED] [Input 2]: Verified on disk at [path]
[DEFAULTED] [Input 3]: Using documented default from [source]
[MISSING] [Input 4]: [what is needed]
[UNCLEAR] [Input 5]: [what needs clarification]

Type `PROCEED` to continue, or provide the missing information.
```

---

# P0: Fix `handoff-schema.md` User Confirmation Text

## Problem

The current text says:

```markdown
PreToolUse hooks check this field. Skill invocations without `proceed: true`
are blocked when inputs were missing/unclear.
```

That is misleading. The hooks validate the field, but actual authorization comes from the UserPromptSubmit intent gate.

## Required Change

In `.claude/workflow/orchestrator/handoff-schema.md`, replace the `## User Confirmation` section with:

```markdown
## User Confirmation

The handoff must include:

```json
"user_confirmation": {
  "proceed": true,
  "confirmed_at": "2026-01-22T19:00:00Z"
}
```

This field records the orchestrator's claim that user authority was obtained.

It is not sufficient by itself.

The spawn gate verifies authorization against UserPromptSubmit hook state.
The authoritative user actions are:

- `PROCEED`
- `PROCEED B<n>`
- `SPAWN OVERRIDE: NO PROCEED`

The orchestrator must not treat `user_confirmation.proceed: true` as a way to bypass the user authority gate.
```

---

# P1: Full Library Loading Through `default_load: true`

## Decision

Use full library injection for this pass.

I challenged the smaller-package option. It would be viable only if each skill had an audited minimal contract that covered every rule needed for correct execution. The current framework does not yet have those stable micro-contracts. The existing libraries contain important nuance, methodology, reference tables, and edge-case handling.

Therefore, for Claude 4.7 hardening:

- Do not summarize libraries.
- Do not create compact library packs.
- Do not rely on Claude to notice and read libraries manually.
- Mark every skill-owned required library as `default_load: true`.
- Add hook enforcement so future required libraries cannot silently fail to load.

This may cost more tokens, but it keeps the mental model simple:

```text
If the skill declares a required library, the fork sees it.
```

## Current Library Inventory

Current required libraries missing `default_load: true`:

| Skill | Required libraries | Currently default-loaded | Missing |
|---|---:|---:|---:|
| `arch-create-analytics-config` | 3 | 0 | 3 |
| `arch-create-ia` | 7 | 0 | 7 |
| `arch-create-wireframe` | 3 | 0 | 3 |
| `arch-design-landing-wireframe` | 2 | 0 | 2 |
| `cast-broadcast-framework-update` | 1 | 0 | 1 |
| `design-create-design-system` | 2 | 0 | 2 |
| `design-create-mockup` | 4 | 0 | 4 |
| `dev-build-astro` | 12 | 0 | 12 |
| `meta-create-blueprint` | 2 | 0 | 2 |
| `meta-create-skill` | 2 | 0 | 2 |
| `meta-update-skill-subroutines` | 2 | 0 | 2 |
| `test-audit-deliverable` | 8 | 0 | 8 |
| `test-audit-technical-seo` | 8 | 0 | 8 |
| `write-content` | 1 | 1 | 0 |
| `write-draft-landing-copy` | 1 | 0 | 1 |

Approximate total library word counts by skill:

| Skill | Approx. words |
|---|---:|
| `dev-build-astro` | 14,944 |
| `design-create-mockup` | 12,021 |
| `arch-create-ia` | 7,455 |
| `test-audit-technical-seo` | 6,336 |
| `test-audit-deliverable` | 5,316 |
| `arch-design-landing-wireframe` | 4,939 |
| `write-content` | 4,110 |
| `arch-create-analytics-config` | 2,678 |
| `meta-update-skill-subroutines` | 2,251 |
| `design-create-design-system` | 1,551 |
| `write-draft-landing-copy` | 960 |
| `arch-create-wireframe` | 930 |
| `meta-create-skill` | 888 |
| `meta-create-blueprint` | 853 |
| `cast-broadcast-framework-update` | 454 |

This is acceptable for this pass because reliability is more important than token minimization.

## Required SKILL.md Edits

For every `libraries.required[]` entry in the listed skills, add:

```yaml
default_load: true
```

Place it immediately after `path`.

Example:

```yaml
libraries:
  required:
    - path: libraries/astro-syntax-quickref.md
      default_load: true
      purpose: Astro syntax quick reference
```

Do this in:

- `.claude/skills/arch-create-analytics-config/SKILL.md`
- `.claude/skills/arch-create-ia/SKILL.md`
- `.claude/skills/arch-create-wireframe/SKILL.md`
- `.claude/skills/arch-design-landing-wireframe/SKILL.md`
- `.claude/skills/cast-broadcast-framework-update/SKILL.md`
- `.claude/skills/design-create-design-system/SKILL.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/test-audit-deliverable/SKILL.md`
- `.claude/skills/test-audit-technical-seo/SKILL.md`
- `.claude/skills/write-draft-landing-copy/SKILL.md`

`write-content` already has `default_load: true`.

Skills with `libraries.required: []` need no change.

## Hook Enforcement

File:

```text
.claude/hooks/infrastructure/enforcement/rules/library-injection.ts
```

Add a fail-closed check before collecting `default_load` libraries.

Required behavior:

```text
If a skill has any libraries.required[] entry without default_load: true,
block the Task spawn.
```

Suggested patch shape:

```ts
const allRequiredLibs = getSkillLibraries(skillName, {
  loadContent: false,
  defaultLoadOnly: false
}) || [];

const missingDefaultLoad = allRequiredLibs.filter(lib => !lib.default_load);

if (missingDefaultLoad.length > 0) {
  pushBlock(
    result,
    'required-library-not-default-loaded',
    `Skill ${skillName} has libraries.required entries without default_load: true: ${missingDefaultLoad.map(l => l.path).join(', ')}. ` +
    `In this framework, default_load: true means mandatory fork context. Mark every required library default_load: true or remove it from libraries.required.`,
    {
      skill: skillName || '',
      missing: missingDefaultLoad.map(l => l.path)
    }
  );
  return result;
}
```

Keep `libraries.force_load` support for backward compatibility and exceptional shared references, but do not present it as normal skill-owned methodology loading in the docs.

## Library Injection Wording

In `library-injection.ts`, replace this injected text:

```markdown
The following libraries contain crucial methodology that MUST be applied.
```

With:

```markdown
The files below are already loaded in this fork.

In this framework, `default_load: true` means mandatory skill context.
Apply the loaded libraries when their rules, methodology, reference tables,
or examples match the current handoff, selected subroutine, process step, or
deliverable.

Do not assume unstated inputs.
Do not invent missing values.
Do not separately re-read these same library files unless a later step needs
line-level citation or verification.
```

---

# P1: Universal No Fill-In Contract

## Goal

Claude 4.7 is stricter and less likely to fill gaps. Make that a feature.

Every skill should have an explicit permission to stop when a required value is missing after the documented fallback chain.

## Files to Update

- `.claude/skills/_template/SKILL.md`
- `.claude/skills/_shared/common-boilerplate.md`
- Any skill that already has custom missing-input language should be aligned to this wording.

## Add This Contract

Add this section to the shared template and common boilerplate:

```markdown
## No Fill-In Contract

If a required value is absent after the documented fallback chain:

1. HALT with `HALT: MISSING_INPUT: [key]`.
2. Name the exact missing key.
3. Name the paths or sources checked.
4. Do not invent values from project type, likely defaults, prior examples, naming conventions, or generic industry assumptions.

If using a default, the default must come from a documented source:
- the skill manifest,
- the handoff,
- an existing project file,
- a loaded library,
- or a process step in this SKILL.md.

Write the exact default source in the execution log.
```

## Deterministic Enforcement Without New Mental Model

Do not add a new user-facing command or gate.

Use the existing enforcement surfaces:

1. `validate-handoff-schema.ts` already blocks missing required inputs.
2. `verified_inputs` already blocks unverified path-backed and deliverable-backed inputs.
3. Path inputs already require filesystem existence.
4. `validate-placeholders.ts` already blocks placeholder content in `.spec` deliverables.
5. PostTool already recognizes `HALT: MISSING_INPUT: [...]` and sets pending halt state.

Add one low-complexity deterministic guard to `validate-handoff-schema.ts`:

### Add Placeholder/Unknown Value Blocking for Handoff Inputs

File:

```text
.claude/hooks/validation/validate-handoff-schema.ts
```

Add helper logic that rejects obvious placeholder values in handoff inputs.

Use exact or near-exact placeholder matches only. Avoid broad semantic blocking.

Suggested helper:

```ts
const FORBIDDEN_INPUT_VALUE_PATTERNS: RegExp[] = [
  /^\s*(todo|tbd|placeholder|missing|unknown|not provided|null|n\/a)\s*$/i,
  /\[(TODO|TBD|PLACEHOLDER|INSERT|ADD)[^\]]*\]/i,
  /\blorem ipsum\b/i,
  /\bplaceholder content\b/i
];

function validateNoFillInputValue(value: unknown, key: string): string | null {
  if (typeof value === 'string') {
    for (const pattern of FORBIDDEN_INPUT_VALUE_PATTERNS) {
      if (pattern.test(value)) {
        return `Invalid placeholder value for input ${key}: "${value}"`;
      }
    }
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const err = validateNoFillInputValue(value[i], `${key}[${i}]`);
      if (err) return err;
    }
  }

  return null;
}
```

Call it for required input values inside `validateInputsAgainstManifest`.

Suggested placement:

```ts
const noFillError = validateNoFillInputValue(value, key);
if (noFillError) {
  errors.push(noFillError);
  continue;
}
```

Do this before type-specific validation.

Do not upgrade the existing invented/missing heuristic in `posttool-core.ts` into a hard blocker yet. It can false-positive on sentences like “No missing inputs were invented.” Keep deterministic blocking at the handoff and deliverable-validator layers.

---

# P1: Subroutine Execution Contract

## Verified Current Reality

The framework is not actually “if subroutine is present, execute only the subroutine file in isolation.”

Current skill files frequently say:

```markdown
Before dispatching, execute Step 0 and all Step 0.x steps in ## Process.
```

Examples include:

- `arch-create-wireframe`
- `design-create-components`
- `dev-build-astro`
- `design-create-design-system`
- `write-content`

That is correct. The parent `SKILL.md` contains important boot, input, context, and output rules. A subroutine run must still inherit those.

The problem is wording such as:

```markdown
If `subroutine` parameter provided:
1. Load `subroutines/[partition]/[name].md`
2. Execute subroutine with provided inputs
3. Return subroutine output
```

Claude 4.7 may read that too literally and skip important parent startup context.

## Correct Semantics

A handoff with `handoff.subroutine` means:

```text
Run the parent skill in targeted-subroutine mode.
```

It does not mean:

```text
Ignore the parent SKILL.md and run only the subroutine file.
```

It also does not mean:

```text
Run the full parent process plus the subroutine.
```

## Add This Universal Contract

Add this block to `_template/SKILL.md` and to every skill that has `## Subroutines`.

```markdown
## Subroutine Execution Contract

A handoff with `handoff.subroutine` is a targeted skill run, not an isolated subroutine-file run.

Execution order:

1. Read this `SKILL.md`.
2. Use injected domain principles and default-loaded libraries as available context.
3. Read the handoff from `$ARGUMENTS`.
4. Execute Step 0 and every Step 0.x startup/context-loading step in this `SKILL.md`.
5. Load only `subroutines/[handoff.subroutine].md`.
6. Execute that selected subroutine and any prerequisites named by that subroutine.
7. Do not execute unrelated parent process steps after dispatch.
8. Write the execution log exactly to `handoff.outputs.log_path`.
9. Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```

If `handoff.subroutine` is absent:
- If this skill declares `unit_execution`, return `HALT: INVALID_HANDOFF: subroutine required`.
- If this skill declares `parallel_mode: internal`, execute the full internal phase sequence.
- Otherwise execute the full process.

Never select a different subroutine because it seems more appropriate. HALT and explain the mismatch.
```

## Skills to Update

Replace existing dispatcher wording in these files:

- `.claude/skills/_template/SKILL.md`
- `.claude/skills/arch-create-ia/SKILL.md`
- `.claude/skills/arch-create-wireframe/SKILL.md`
- `.claude/skills/arch-design-landing-wireframe/SKILL.md`
- `.claude/skills/cast-broadcast-framework-update/SKILL.md`
- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-compositions/SKILL.md`
- `.claude/skills/design-create-design-system/SKILL.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/test-audit-deliverable/SKILL.md`
- `.claude/skills/test-audit-technical-seo/SKILL.md`
- `.claude/skills/test-review-code/SKILL.md`
- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-draft-landing-copy/SKILL.md`

## Unit-Execution Skills

These skills currently declare `unit_execution` and therefore must not be spawned as monoliths:

- `arch-create-wireframe`
- `design-create-components`
- `design-create-compositions`
- `design-create-mockup`
- `meta-create-skill`
- `test-audit-deliverable`
- `test-audit-technical-seo`
- `write-content`

For these, the no-subroutine behavior should be:

```text
HALT: INVALID_HANDOFF: subroutine required
```

Exception handling remains governed by existing hooks and explicit override systems.

## Internal Parallel Skill

`dev-build-astro` declares:

```yaml
parallel_mode: internal
```

For this skill:

- If `handoff.subroutine` is present, run parent boot + selected subroutine.
- If `handoff.subroutine` is absent, run the full internal phase sequence.
- Do not reinterpret a targeted subroutine as a full site build.

---

# P1: Subroutine Hook Fixes

## 1. Validate Subroutine File Exists

File:

```text
.claude/hooks/validation/validate-handoff-schema.ts
```

Current behavior validates `handoff.subroutine` format but does not fail closed when the subroutine file is missing. It tries to load subroutine inputs and falls back to the parent manifest if not found.

Add deterministic existence validation.

Suggested helper:

```ts
function subroutineFileExists(skillName: string, subroutineId: string): boolean {
  const subroutinePath = resolveInClaude('skills', skillName, 'subroutines', `${subroutineId}.md`);
  return fs.existsSync(subroutinePath);
}
```

After validating `h.skill` and `h.subroutine`, add:

```ts
if (h.skill && h.subroutine && !subroutineFileExists(h.skill, h.subroutine)) {
  errors.push(`Unknown subroutine for ${h.skill}: ${h.subroutine} (expected .claude/skills/${h.skill}/subroutines/${h.subroutine}.md)`);
}
```

## 2. Canonicalize Subroutine Location

Canonical location:

```text
handoff.subroutine
```

`handoff.inputs.subroutine` is legacy/mirror only.

Add validation:

```ts
const inputSubroutine =
  h.inputs && typeof h.inputs.subroutine === 'string'
    ? h.inputs.subroutine
    : undefined;

if (inputSubroutine && h.subroutine && inputSubroutine !== h.subroutine) {
  errors.push(`Subroutine mismatch: handoff.subroutine is "${h.subroutine}" but inputs.subroutine is "${inputSubroutine}"`);
}

if (inputSubroutine && !h.subroutine) {
  warnings.push('inputs.subroutine is legacy mirror only; use top-level handoff.subroutine for deterministic subroutine dispatch');
}
```

Do not remove support for `inputs.subroutine` yet because some validators still support both.

## 3. Fix `context-embed.ts` to Read Top-Level Subroutine

File:

```text
.claude/hooks/infrastructure/enforcement/rules/context-embed.ts
```

Current code checks `inputs.subroutine` but not top-level `handoff.subroutine`.

Replace this logic:

```ts
const subroutine = (invocation.handoff as Record<string, unknown>)?.inputs as Record<string, unknown> | undefined;
const subroutineValue = (subroutine?.subroutine || '') as string;

const isUnitExecution = taskPrompt.includes('units/') ||
                        subroutineValue.startsWith('units/');
```

With:

```ts
const handoffRecord = invocation.handoff as Record<string, unknown> | undefined;
const handoffInputs = handoffRecord?.inputs as Record<string, unknown> | undefined;

const subroutineValue = String(
  handoffRecord?.subroutine ||
  handoffInputs?.subroutine ||
  ''
);

const isUnitExecution =
  taskPrompt.includes('units/') ||
  subroutineValue.startsWith('units/');
```

This preserves backward compatibility but makes the canonical top-level field work.

---

# P1: Parallel Trigger Rewording

## Problem

`parallel.md` currently uses interpretive language:

```markdown
Read this FIRST for any task that produces multiple deliverables or could benefit from concurrent execution.
```

Claude 4.7 may not infer “could benefit” the same way each time.

## File

```text
.claude/workflow/orchestrator/parallel.md
```

## Required Replacement

Replace the Scope section with:

```markdown
## Scope

Read this FIRST when either condition is true:

1. `work.items.length >= 3`.
2. The selected skill declares `parallelizable: true`.

Decision rule:

- `work.items.length < 3`: use a single handoff unless the skill requires `unit_execution`.
- `work.items.length >= 3` and the skill has `unit_execution.batching`: use bounded-batch prep + batch flow.
- `work.items.length >= 3` and the skill has `parallel_mode: internal`: spawn one skill and let it manage internal parallelism.
- Sequential execution for 3+ independent items requires the user to type `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`.

This is the preferred approach for:
- Writing multiple pages.
- Creating multiple mockups or wireframes.
- Auditing multiple independent deliverables.
- Any batch of similar atomic deliverables.
```

## Update Orchestrator Trigger Map

File:

```text
.claude/workflow/orchestrator.md
```

Change:

```markdown
| Parallel work (>3 items) | [parallel.md](./orchestrator/parallel.md) | Parallel execution checklist |
```

To:

```markdown
| Parallel work (>=3 independent items or `parallelizable: true`) | [parallel.md](./orchestrator/parallel.md) | Parallel execution checklist |
```

---

# P1: Normalize Mojibake and Decorative Symbols

## Problem

Some Markdown files contain mojibake/corrupted Unicode. Claude 4.7 may treat the corrupted tokens literally.

Known affected files:

- `.claude/workflow/orchestrator/input-manifest.md`
- `.claude/workflow/orchestrator/input-resolution.md`
- `.claude/workflow/orchestrator/interaction-checkpoints.md`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-components/kit/quickref.md`
- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/meta-create-skill/kit/quickref.md`
- `.claude/skills/meta-create-skill/kit/skill-template.md`
- `.claude/skills/meta-create-skill/subroutines/semantic/description-generation.md`
- `.claude/skills/_template/SKILL.md`

## Replacement Policy

Prefer ASCII tokens over decorative Unicode.

Use this map:

```text
✅ / corrupted checkmark      -> [PASS] or [FOUND]
❌ / corrupted cross          -> [FAIL] or [MISSING]
⚠️ / corrupted warning        -> [WARN]
→ / corrupted arrow           -> ->
— / corrupted em dash         -> --
§ / corrupted section symbol  -> Section
```

## Validation

After cleanup, this command should return no results:

```bash
grep -RIn "Ã\|â\|Â" .claude/workflow .claude/skills
```

---

# P1: Log Path Contract

## Problem

Some skills mention conventional log paths near the final return instruction. Claude 4.7 may choose the example path instead of the handoff path.

## Required Universal Wording

In every skill, standardize final logging instructions to:

```markdown
Write the execution log exactly to `handoff.outputs.log_path`.

Do not substitute the conventional log path.
Do not derive a new path.
Do not return a different path.

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```
```

If a conventional path is retained, label it explicitly:

```markdown
Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/...`
```

## Files to Prioritize

- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/arch-design-landing-wireframe/SKILL.md`
- `.claude/skills/design-create-design-system/SKILL.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/test-audit-deliverable/SKILL.md`
- `.claude/skills/test-audit-technical-seo/SKILL.md`
- any other `SKILL.md` containing both a conventional log path and `handoff.outputs.log_path`

Search command:

```bash
grep -RIn "Execution Log Location\|Log: \\[path\\]\|YYYY-MM-DD" .claude/skills/*/SKILL.md
```

---

# P2: Spawn-Gate Recovery Wording

## File

```text
.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts
```

## Required Change

Current block message:

```ts
`Spawn blocked: Show input checklist, then wait for user to ${instruction}.`
```

Replace with:

```ts
`Spawn blocked: Present a compact REQUIRED INPUTS CHECK for ${skill}, then ask the user to ${instruction}. Do not retry this Task until UserPromptSubmit confirms PROCEED.`
```

This gives Claude 4.7 an exact recovery behavior after the hook blocks a spawn.

---

# P2: Orchestrator Delegation Language

The uploaded framework already has a good Direct-mode domain-routing boundary in:

```text
.claude/workflow/orchestrator.md
.claude/workflow/orchestrator/delegation.md
.claude/workflow/orchestrator/domain-routing.md
```

Do not add vague wording such as:

```text
Use appropriate skills when available.
```

Preferred wording:

```markdown
Before specialist work:

1. If the task is orchestrator-only work, proceed directly.
2. If Blueprint mode is active, use the active blueprint phase skill.
3. If Direct mode is active and the work matches a domain in `domain-routing.md`, invoke that owning skill.
4. If no domain owner is listed, proceed manually.

Do not use skill descriptions as a suggestion engine. Use `domain-routing.md`
as the Direct mode ownership table.
```

Only apply this if an older vague instruction exists in the project root or startup docs.

---

# Tests to Add or Update

## 1. PROCEED Gate Docs

Add a test or grep check that these phrases no longer exist in workflow docs:

```text
Skip PROCEED Gate
Skip waiting for PROCEED
valid skip-gate case
Spawn immediately with `Status: ALL VERIFIED`
```

Allowed only if they appear in a migration note saying they were removed.

## 2. Library Injection

Add tests for:

1. A skill with a required library missing `default_load: true` is blocked.
2. A skill with all required libraries marked `default_load: true` is allowed.
3. `dev-build-astro` injects all 12 required libraries.
4. `write-content` still injects its existing library.
5. Missing library file blocks spawn fail-closed.

Suggested test file:

```text
.claude/hooks/tests/test-library-default-load-enforcement.ts
```

## 3. Handoff Schema Subroutine Validation

Update or add tests in:

```text
.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts
```

Required cases:

1. `handoff.subroutine` with valid existing file passes.
2. `handoff.subroutine` with missing file blocks.
3. `handoff.subroutine` malformed value blocks.
4. `handoff.subroutine` and `inputs.subroutine` mismatch blocks.
5. `inputs.subroutine` without top-level `handoff.subroutine` warns.

## 4. Context Embed Top-Level Subroutine

Add a test proving that `context-embed.ts` detects unit execution when:

```json
{
  "subroutine": "units/service-page",
  "inputs": {
    "unit_spec_path": "..."
  }
}
```

Do not rely only on:

```json
{
  "inputs": {
    "subroutine": "units/service-page"
  }
}
```

## 5. No Fill-In Input Guard

Add tests for `validate-handoff-schema.ts`:

Should block:

```json
"business_name": "TBD"
```

```json
"industry": "[TODO: add industry]"
```

```json
"service": "placeholder"
```

Should allow:

```json
"business_name": "Unknown Coffee Company"
```

Only exact whole-value placeholder terms should block. Avoid overly broad matches.

## 6. Mojibake

Add a simple check that fails if mojibake appears in workflow or skill Markdown:

```bash
grep -RIn "Ã\|â\|Â" .claude/workflow .claude/skills
```

Expected: no results.

---

# Validation Commands

Run after implementation:

```bash
bun .claude/hooks/infrastructure/skill-registry.ts selftest
```

```bash
bun .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts
```

```bash
bun .claude/hooks/tests/test-parallel-with-phase-flow.ts
```

```bash
bun .claude/hooks/tests/test-manifest-enforcement-batch.ts
```

```bash
bun .claude/hooks/tests/test-hook-syntax.ts
```

Also run any new tests added for:

- library default-load enforcement
- no-fill input placeholder blocking
- context-embed top-level subroutine detection
- mojibake scan

---

# Acceptance Criteria

The update is complete when all of the following are true:

1. No workflow doc says the orchestrator can skip PROCEED for normal skill spawns.
2. `interaction-checkpoints.md` says resolved inputs produce a compact checklist, not skipped confirmation.
3. `handoff-schema.md` clearly states `user_confirmation.proceed` is evidence, not authorization.
4. Every skill-owned `libraries.required[]` entry has `default_load: true`.
5. Task spawn is blocked if a required library lacks `default_load: true`.
6. Library injection wording says loaded libraries are already available in the fork.
7. The No Fill-In Contract exists in the template/shared boilerplate.
8. Handoff validation blocks obvious placeholder input values.
9. Subroutine docs say targeted subroutine runs include parent skill boot + Step 0/0.x.
10. Handoff validation blocks nonexistent `handoff.subroutine` files.
11. `context-embed.ts` recognizes top-level `handoff.subroutine`.
12. Parallel trigger language uses `work.items.length >= 3` and `parallelizable: true`.
13. Mojibake scan returns no results.
14. Skills write logs exactly to `handoff.outputs.log_path`.
15. Existing user-facing model remains unchanged:

```text
Handoff.
PROCEED.
Forked skill.
Default-loaded libraries.
Selected subroutine.
Exact log path.
Verify.
Advance state.
```