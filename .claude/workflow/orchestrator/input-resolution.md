# Input Resolution

## Scope

**Read this when:** Gathering inputs before invoking a skill.
**Skip this when:** Inputs already resolved, simple state updates.

## Input Resolution Before Invoke

**CRITICAL:** Before spawning any skill through the canonical Skill lane, the orchestrator MUST resolve all skill inputs and write them to handoff JSON.

### Step 1: Check Operating Mode

Read `/.spec/config.md` to determine current mode:
- `mode: blueprint` -> Project Mode (use workflow deliverables)
- `mode: direct` -> Direct mode (ask user)

### Step 1.5: Load Input Manifest (Standard)

**Purpose:** Get skill's required inputs without reading full SKILL.md (~485 token savings). This is the standard approach for input discovery.

**Protocol:**
```bash
bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>
```

**If exit code 0:** Parse JSON output for `inputs` field:
```json
{
  "name": "design-create-mockup",
  "path": ".claude/skills/design-create-mockup/SKILL.md",
  "workspace": "design",
  "inputs": {
    "required": [
      { "key": "wireframe_path", "type": "path", "description": "Wireframe to convert" }
    ],
    "optional": [...],
    "variants": [...]
  }
}
```

**Fallback (if exit code 1 or `inputs: null`):** Read skill's `## Input` section directly. This is the exception for skills without manifests.

**Note:** Use manifest-first; fall back to the skill's `## Input` section only when the skill has no manifest.

### Step 2: Resolve Inputs Based on Mode

Invoke the deterministic resolver before writing the handoff. The resolver drafts fields only; it does not verify files for Step 3, ask the user for authority, write handoff JSON, spawn skills, or override user-supplied overlay values.

```bash
bun .claude/hooks/infrastructure/handoff-resolver.ts draft <skill-name> --mode <blueprint|direct> [--blueprint <name>] [--phase <name>] [--scope <name>] [--workspace <name>] [--project <name>] [--overlay <json>] [--existing-handoff <json>] [--delta-scope <json>] [--state <json>]
```

The handoff carries no `subroutines` field; the `--subroutines` flag is removed and errors when passed. Subroutine selection comes from the blueprint phase `route:` key, or from `route` in the overlay JSON for a targeted dispatch that overrides the phase route.

Consume the `ResolverReport` as follows:

| Report field | Orchestrator action |
|--------------|---------------------|
| `resolved_fields` | Copy these values into the draft handoff exactly as emitted. |
| `ambiguous_fields` | Follow `orchestrator_next_steps` to fix overlay, ask the user, or choose an explicit candidate. |
| `missing_fields` | Use producer-skill or user-input next steps before continuing. |
| `verification_actions` | Carry these into Step 3; they are not proof that verification already happened. |
| `draft_handoff` | Use as the starting JSON object after all ambiguous and missing fields are resolved. |

`user_overlay` may contain only `objective`, `inputs`, `outputs`, `libraries`, `fidelity_sources`, `work`, `options`, and `delta`. Overlay values win over blueprint defaults; invalid overlay paths must be fixed and must not be replaced by guessed canonical paths.

Operator invariant refs are not overlay inputs. To bind an invariant, write `INV-N.md` under `/.spec/workspaces/<workspace>/orchestrator/invariants/`; when that workspace is active, the resolver adds applicable ids to `operator_invariant_refs[]` without operator overlay authorship.

**IF PROJECT MODE:**
1. Use manifest from Step 1.5 (or read skill's Input section if no manifest)
2. Point to existing deliverables from workflow at expected paths
3. Pass verified deliverable paths to skill

Example:
```
Orchestrator: "Using design system from workflow at /.spec/workspaces/[workspace]/deliverables/design/design-system/.../tokens.yaml"
-> Pass path to skill in spawn context
```

If the project-local design system path is missing, resolve the promoted shared token pack before asking the user to create a new design system:

```text
resolveDeliverable('design', 'brand-tokens')
-> If found, pass that directory as design_system_path
```

**IF Direct mode:**
1. Use manifest from Step 1.5 (or read skill's Input section if no manifest)
2. Check if inputs exist in `/.spec/shared/business/` or previous deliverables
3. For missing inputs, use dual input method:

| Input Type | Method | Examples |
|------------|--------|----------|
| Text content | Direct CLI | Business name, descriptions, paragraphs of copy |
| Structured data | File-based | Business info with fields, service categories, location lists |
| Existing deliverable | Reference | Previous skill outputs, design systems |
| Fallback available | Smart default | Generic templates, professional defaults |

**When to use files:** Only for structured data that benefits from organization - multiple fields, categorized lists, data that other skills will reference repeatedly.

**Default to CLI:** Most inputs can be provided directly. Don't create files unnecessarily.

4. Pass resolved inputs to skill

Example (direct input via CLI):
```
Skill declares: "I need business description and USPs"
Orchestrator: "Tell me about the business - what do they do and what makes them unique?"
User: "Johnson Plumbing is a family-owned plumbing company in Denver.
       They specialize in residential repairs and have 24/7 emergency service.
       USPs: 30+ years experience, licensed & insured, same-day service guarantee."
-> Orchestrator passes text directly to skill
```

Example (structured data via file):
```
Skill declares: "I need service categories with descriptions"
Orchestrator: "You have multiple services to describe. I'll create a structured file:
  -> /.spec/shared/business/services/categories.md
Please fill in your service categories (name, description, pricing tier for each)."
User populates file -> Orchestrator passes path to skill
```

Example (existing deliverable):
```
Skill declares: "I need design tokens"
Orchestrator: "The skill needs design tokens. Options:
  A) Use existing design system at /.spec/workspaces/[workspace]/deliverables/design/design-system/.../tokens.yaml
  B) Create new design system first (invoke design-create-design-system)
  C) Use smart defaults for quick mockup"
User chooses -> Orchestrator passes resolved input to skill
```

Shared deliverable fallback example:

```text
Skill declares: "I need design tokens"
Orchestrator: "The project-local design system was not found. I resolved shared brand tokens at
/.spec/shared/deliverables/design/brand-tokens/ and will pass that directory as design_system_path."
```

### Step 2.6: Media Auto-Resolution

`media_path` is declared as `resolver_skip: true` in `skill-dependencies.yaml`. The resolver reports that ownership boundary but does not write `media_path`; this Step 2.6 rule remains the single owner for v1.

For skills with optional `media_path` input (`design-create-design-system`, `arch-create-wireframe`, `design-create-mockup`, `design-create-components`, `dev-build-astro`):

1. Glob the managed tree `/.spec/shared/business/media/web/photos/` for image files (managed derivatives are `*.webp`; `logos/` holds byte-identical originals). The source-to-derivative record is `/.spec/shared/business/media/web/photo-map.json`.
2. If the managed directory exists and contains at least one image file:
   - Set `media_path = "/.spec/shared/business/media/web/photos/"` in the handoff inputs
3. If directory doesn't exist or is empty:
   - Leave `media_path` unset (null) -- the skill gracefully degrades to no-photo behavior

`media_path` names the managed pool itself; it feeds no copy step. In `dev-build-astro`, byte delivery to the project's `public/` is owned by the `data-extraction-finalize` route's `phases/site-media-publish` subroutine (`site-media-publisher.ts`), which hash-verifies pool files and resolves identities through `public/site-media-map.json`.

The managed video pool is `/.spec/shared/business/media/web/videos/` (managed derivatives are `*.mp4`, with companion `*.vtt` captions and `*.webp` posters); its source-to-derivative record is `/.spec/shared/business/media/web/video-map.json`.

This auto-resolution runs during Step 1 of spawning (input validation) before spawn-authority classification. The orchestrator does not prompt the user about `media_path` -- it is resolved automatically from the project state.

### Pre-Handoff Path Verification

**CRITICAL:** After resolving input paths (Step 2 above), the orchestrator MUST verify every path against its manifest contract before writing the handoff JSON. See [invoke-contract.md](./invoke-contract.md) Step 3 for the canonical protocol.

**Why this exists:** The orchestrator has context about prior phases from reading logs, state files, and user messages. This context can become stale or inaccurate. Without verification, the orchestrator may write paths from memory that don't exist or reference data structures that don't match what the skill expects.

**Integration with input resolution:**

1. **Resolve** the expected path (using manifest, `skill-dependencies.yaml`, or project conventions)
2. **Verify** ordinary paths exist via Glob. For `path_class: workspace-artifact-root`, verify path security and require equality with or descent from the active named workspace's `<workspace>/`; the target may not exist yet. For `path_class: write-destination`, verify path security only; the destination may not exist yet and carries no workspace placement requirement. Classed destinations stay listed in `verified_inputs`.
3. **Confirm structure** via targeted Read for complex inputs (see [kit/input-verification-prompts.md](./kit/input-verification-prompts.md))
4. **Use verified path** in the handoff JSON -- verbatim, not modified

Use the resolver's `verification_actions` plus `skill-dependencies.yaml` `output_path_pattern` to find expected paths for each input. See [kit/input-verification-prompts.md](./kit/input-verification-prompts.md) for per-input verification patterns and [invoke-contract.md](./invoke-contract.md) for the owned procedure.

### Input Resolution Principles

**Skills receive resolved inputs. They do NOT:**
- Detect what mode they're in
- Check if paths exist
- Ask user for preferences (orchestrator already did)

**Orchestrator is the only component that:**
- Knows the current mode
- Resolves paths and verifies existence
- Gathers user preferences in Direct mode
- Passes normalized inputs to skills
- Reads execution logs after a worker spawned through the canonical Skill lane completes

### Handoff JSON for Skills

When invoking a skill, write resolved inputs to handoff JSON (see [handoff-schema.md](./handoff-schema.md) for the full schema):

```json
{
  "$schema": "handoff-v1",
  "id": "[timestamp]__[phase-name]",
  "mode": "blueprint",
  "skill": "[prefix]-[skill-name]",
  "blueprint": "[blueprint-name]",
  "phase": "[phase-name]",
  "inputs": {
    "design_system_path": "/.spec/design/.../tokens.yaml",
    "composition_maps_path": "/.spec/workspaces/[workspace]/deliverables/design/compositions/project/"
  },
  "outputs": {
    "deliverable_dir": "/.spec/[category]/deliverables/[skill-name]/[name]/",
    "log_path": "/.spec/[category]/logs/[skill-name]/[date]-[name].md"
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "[ISO timestamp]"
  }
}
```

**Key Rules:**
- Input paths must be explicit files unless the skill manifest or `skill-dependencies.yaml` declares the input as `format: directory` (e.g., `composition_maps_path`, `brand_assets_path` are directory inputs)
- All output paths must be explicit files
- `outputs.ownership` is resolved at execution time from subroutine contract, explicit handoff value, skill manifest `output_scope: shared`, or `workspace` fallback. Omit it for the normal project-local path; set it only for intentional shared promotion or an explicit override.
- `user_confirmation` is optional compatibility metadata and never supplies spawn authority
- **Path inputs** with `type: path` are validated by hooks (no `..`, no absolute Windows paths)
- **Deliverable-sourced inputs** with `source: deliverable` must be listed in `verified_inputs` -- hooks enforce verification for object inputs backed by disk deliverables
- **Delta handoffs**: For revision/followup/retry, include `delta` field -- see [kit/delta-handoff-checklist.md](./kit/delta-handoff-checklist.md)

### Manifest Fallback Behavior

| Scenario | Behavior |
|----------|----------|
| Manifest available | Use manifest `inputs.required[]` for input checklist |
| Manifest unavailable | Read skill's `## Input` section (current behavior) |
| Manifest incomplete | Use manifest + supplement from skill body if needed |
| Skill not found | Skill not found - check skill name spelling |

**Note:** Hooks enforce manifest-declared required inputs. If handoff is missing a required input, the hook will block invocation with a clear error message.

### Subroutine Input Resolution

When spawning a phase skill whose resolved route carries subroutine entries:

1. **Resolve base inputs** for the phase skill (standard resolution)
2. **Resolve the route** from the blueprint phase `route:` key (or `route` in the overlay for a targeted dispatch)
3. **Load subroutine definitions** from the skill's subroutines folder for the route's entries
4. **Let the resolver mirror the effective manifest**; the first route entry's frontmatter with `inputs` wins, and entries without `inputs` fall through to the parent skill manifest.

**Input merge priority:**
- The resolved route's entries are the canonical selected targets
- All other inputs follow standard resolution rules

**Dispatcher pattern:**
The resolved route's entries dispatch in order to:
`/.claude/skills/{category}/{skill}/subroutines/{partition}/{name}.md`

**Note:** Subroutine IDs are exactly two segments: `<partition>/<name>` (e.g., `forms/formspark`).

**Example:**
```
Input (RESOLVED):
- route: forms                               # Resolved route name
- form_action: https://submit.example.com    # Base phase input
- fields: [name, email, message]             # Base phase input
```

The skill's dispatcher loads `subroutines/forms/formspark.md` (the route's entry) and executes that subroutine's process with the resolved inputs.

### Working Directory Verification (MANDATORY for Development Skills)

**Source:** 2024-12-18-astro-development-review.md (Spiffy-Singularity Incident)

For skills in the `development` workspace, add to spawn context:

```
Working Directory Verification (BLOCKING):
1. FIRST ACTION: Run `pwd` to confirm current directory
2. Verify output matches expected project root
3. If NOT in correct directory: HALT with "WRONG_DIRECTORY"
4. If in correct directory: Proceed with skill execution

Expected project root: [absolute path to project]
Indicators that confirm correct location:
  - .spec/ directory exists
  - package.json exists (if initialized)
  - No nested project folders present

NEVER run scaffolding commands (npm create, npx create-*, etc.)
ALWAYS use manual file creation with Write tool
```

**Rationale:** Prevents accidental nested project creation when agent runs commands in wrong directory.

### Development Skills: Required Inputs

Development skills require explicit inputs to prevent nested project incidents.

#### dev-build-astro

**ALWAYS include in spawn prompt:**

```
Input (RESOLVED):
- output_path: [active workspace artifact root or descendant]  # REQUIRED
- project_name: [from blueprint]    # REQUIRED
```

**Pre-spawn checklist:**
- [ ] Verify output_path equals or descends from the active named workspace's `<workspace>/` artifact root
- [ ] Verify project_name matches blueprint project identifier
- [ ] Note root package.json `type` field (to preserve during merge)

## Prerequisite Suggestion (Direct mode)

When in Direct mode and a required input is missing, suggest how to create it using the skill dependency registry.

### Registry Location

`/.claude/workflow/skill-dependencies.yaml` - Maps input parameter names to producer skills.

### Step 1: Identify Missing Inputs

After identifying the skill to use:
1. Read skill's Input section for required inputs
2. Check if each required input exists at expected path
3. Build list of missing inputs

### Step 2: Look Up Producers

For each missing input:
1. Read `/.claude/workflow/skill-dependencies.yaml`
2. Find the `input_producers` entry for that input parameter name
3. Note the `producer_agent`, `producer_skill`, and `fallback_option`

### Step 3: Present Options to User

Format suggestion clearly:

```
To use [skill], you need [missing_input]: [description]

Options:
A) Run [producer_agent] with [producer_skill] first
   -> This will create [output_path_pattern]
B) [fallback_option if available]
   -> [fallback_description]
C) Provide path to existing [input_type]
   -> If you already have this elsewhere

[If disambiguation exists]:
Note: [disambiguation text]

[If prerequisite exists for the producer]:
Note: [producer_skill] requires [prerequisite] first.
```

### Step 4: Handle User Choice

| Choice | Action |
|--------|--------|
| A) Run producer | Spawn producer agent/skill first, then continue with original task |
| B) Use fallback | Pass fallback flag to original skill |
| C) Provide path | Validate path exists, then pass to original skill |
| User declines all | Allow proceeding; skill will halt if input truly required |

### Fallback Behavior

| Scenario | Behavior |
|----------|----------|
| Registry missing | No suggestions shown, skill proceeds normally |
| Registry malformed | Log warning, continue without suggestions |
| Entry for input not found | No suggestion for that specific input |
| Referenced skill deleted | Skip that suggestion, show others |

The registry ENHANCES orchestrator behavior. Skills work without it.

### Edge Case Handling

| Edge Case | Behavior |
|-----------|----------|
| Circular dependencies | Detect and halt with error: "Circular dependency detected" |
| `inputs.one_of` groups | Enforce per manifest: `any_of` needs >=1 present; `exactly_one` needs exactly 1 present. Ask user only for the missing/invalid group members. |
| Multi-step prerequisites | Show immediate prerequisite only; after it completes, check again |

### Example: Mockup Without Design System

```
User: "Create a mockup for Acme Plumbing"

Orchestrator detects: design-create-mockup needed
Orchestrator checks: design_system_path -> NOT FOUND at expected path

Orchestrator to User:
"To create a mockup, you need design tokens (colors, typography, spacing).

Options:
A) Run design-agent with design-create-design-system first
   -> Creates custom design system at /.spec/designer/deliverables/systems/acme-plumbing/
B) Use smart defaults (Direct mode only -- not available in blueprint flows)
   -> Quick mockup with professional blue/gray color scheme
C) Provide path to existing design system
   -> If you have tokens elsewhere

Note: In blueprint flows, option A is required -- use_smart_defaults is
scoped to direct/ad-hoc mode only to ensure design chain integrity.

Which would you prefer?"
```

## Related Runbooks

- [invoke-contract.md](./invoke-contract.md) - Canonical invoke procedure
- [handoff-schema.md](./handoff-schema.md) - Full handoff schema documentation
- [input-manifest.md](./input-manifest.md) - Input manifest schema documentation
- [halt.md](./halt.md) - Handling HALT signals for missing inputs
- [interaction-checkpoints.md](./interaction-checkpoints.md) - Pre-phase validation
