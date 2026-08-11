# Handoff JSON Schema (CC2.x)

## Scope

**Read this when:** Writing handoff JSON for skill invocation.
**Skip this when:** Not invoking a framework skill.

## Schema Version

Current schema: `handoff-v1`

## Envelope Ownership

This definition surface and the live `validate-handoff-schema.ts` hook own the handoff envelope. A skill-local handoff schema owns only `inputs`: its root requires only `inputs`, declares only the `inputs` property, and does not close or redeclare envelope fields such as `$schema`, `skill`, `mode`, `subroutines`, `outputs`, or `user_confirmation`. Root conditionals may inspect envelope fields only to select constraints that apply exclusively beneath `inputs`.

## Full Schema Reference

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-22T19-00-00Z__information-architecture",
  "mode": "blueprint",
  "skill": "arch-create-ia",
  "objective": "Produce an IA that maximizes organic search capture for plumbing services in the Denver metro area",
  "subroutines": ["prep/extract-unit-specs"],
  "blueprint": "local-business-website",
  "phase": "information-architecture",
  "scope": null,
  "inputs": {
    "business_info_path": "/.spec/shared/business/business/info.md"
  },
  "verified_inputs": ["business_info_path"],
  "outputs": {
    "deliverable_path": "/.spec/workspaces/[workspace]/deliverables/architecture/local-business-ia/project.md",
    "log_path": "/.spec/workspaces/[workspace]/logs/architecture/arch-create-ia/2026-01-22-project.md"
  },
  "options": {},
  "work": {
    "items": ["item1", "item2"],
    "parallel_max": 5
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-01-22T19:00:00Z"
  }
}
```

## Field Reference

### Core Fields

These fields are required in every handoff. A contributor writing their first invocation needs only this tier.

| Field | Type | Description |
|-------|------|-------------|
| `$schema` | string | Must be `handoff-v1`. |
| `id` | string | Required opaque handoff identity. It must be non-empty, at most 200 characters, contain no ASCII control characters, and remain unique within the workspace authorization ledger. |
| `mode` | string | `blueprint` (blueprint-governed) or `direct` (ad-hoc/manual). |
| `skill` | string | Skill name, for example `arch-create-ia`. |
| `inputs` | object | Resolved input payload for the skill. Use explicit file paths unless the manifest declares a directory contract. |
| `outputs` | object | Output paths the skill will write. See Outputs below for `deliverable_path` vs `deliverable_dir`, plus optional ownership resolution. |

### Contextual Fields

These fields are active runtime surfaces when blueprint mode, disk verification, or library injection makes them relevant. They are not optional flavor text; include them when their trigger condition applies.

| Field | Type | Description |
|-------|------|-------------|
| `blueprint` | string\|null | Blueprint name in Blueprint mode. Set to `null` in Direct mode. |
| `phase` | string\|null | Active blueprint phase in Blueprint mode. Set to `null` in Direct mode. |
| `scope` | string\|null | Scope discriminator for duplicate-skill phases. Include it when the blueprint uses the same skill in multiple phases that need disambiguation. |
| `objective` | string | User outcome framing for the skill. Include it when the skill benefits from explicit intent beyond the raw task instruction. Required when `subroutines` is omitted or empty so the skill can plan locally. |
| `verified_inputs` | string[] | Include when the manifest declares any `type: path` or `source: deliverable` inputs. Hooks reject handoffs that omit required verified keys, including paths produced by an earlier selected subroutine in the same phase. |
| `operator_invariant_refs` | string[] | Resolver-populated references to active workspace operator invariants declared at `/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md`. The resolver auto-populates this field only when a workspace is active. Operators do not author it through `user_overlay`. |
| `libraries` | object | Include when additional methodology must be published to the canonical `Agent` spawn lane's handoff-sibling sidecar via additive `force_load`. |
| `fidelity_sources` | string[]\|null | Paths to HTML artifacts whose CSS classes, `<style>` definitions, and structural nesting must be preserved verbatim by the receiving skill. This is prompt-facing context for the LLM agent, not a hook-enforced field. Include when the skill receives HTML from a prior phase (mockup, component library) that is authoritative source material. For page-assembly scope, structured entries `[{path, authority, surface, page_id}]` are also supported; see Page-Assembly Authority Convention. For component-build scope, the existing `string[]\|null` form continues unchanged. |

### Operator Invariants

Operator invariants are run-scoped forward-binding contracts. The operator declares each invariant as markdown frontmatter under:

```text
/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md
```

The declaration uses a closed initial verifier recipe set:

- `artifact-matrix`
- `artifact-presence`

When a workspace is active, the handoff resolver loads the active declarations, filters them by `applies_to.phases`, `applies_to.skills`, `applies_to.scopes`, and `applies_to.from_phase`, then writes the applicable `INV-N` ids into `operator_invariant_refs[]`. Direct/no-workspace runs and blueprints with no declarations behave as before.

The handoff validator compares `operator_invariant_refs[]` with the active applicable set. It blocks a handoff that silently drops an applicable ref, carries a ref outside the active workspace's invariant directory, points at a missing declaration, uses an unsupported recipe kind, or encodes a malformed supersession. Delta handoffs are checked the same way as full handoffs.

Supersession is explicit: a declaration with `status: superseded` must name `superseded_by: INV-N`. The predecessor is released only when the candidate handoff carries the successor ref and the successor declaration exists at its canonical workspace path.

#### Libraries Enforcement Traceability

- `library-injection.ts` (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, priority 22 in the enforcement engine) atomically publishes library content to the handoff's `.libraries.md` sibling and blocks when required library files are missing or the sidecar cannot be published. Its parallel `updatedInput.prompt` emission is a mirror, not the worker delivery carrier.

### Revision-Scoped Handoffs

During an active revision (see [state-and-modes.md](./state-and-modes.md)), `work.items` or `inputs.page_to_write` is scoped to the revision items from `state.md`. The `scope` field is unaffected; it remains reserved for duplicate-skill phase disambiguation used by checkpoint-gate matching.

### Direct mode

For Direct mode, set:
- `mode`: `direct`
- `blueprint`: `null`
- `phase`: `null`

### Delta Handoffs

Delta handoffs are an optional extension to `handoff-v1` for revision, followup, or retry scenarios. The `delta` object tells the skill to process only a subset of items instead of the full scope.

**When to use delta:** Revision of existing output, followup to prior skill run, retry of failed items.
**When to use full:** First-time setup, >50% items changed, structural schema changes.

The `delta` field is **optional**. When absent, the handoff is a standard full-scope handoff. When present, hooks validate all required delta fields.

| Delta Field | Type | Description |
|-------------|------|-------------|
| `enabled` | boolean | Must be `true` when delta object is present |
| `reason` | string | One of: `revision`, `followup`, `retry` |
| `base_handoff_id` | string | ID of the original handoff being revised |
| `revision_id` | string\|null | Revision identifier from state.md (if applicable) |
| `items_in_scope` | string[] | Items to process (non-empty) |
| `items_excluded` | string[] | Items explicitly excluded from this run |
| `apply_to` | string | Target field mapping (for example, `work.items`, `inputs.page_to_write`) |
| `selection_reason` | string | Why these items were selected for delta |
| `generated_at` | string | ISO timestamp of delta generation |
| `context_sources` | string[] | Optional paths to artifacts that informed the delta decision |

**Important:** Delta is a field extension, not a new mode. `mode` must remain `blueprint` or `direct`. Setting `mode: "delta"` will fail validation.

See also: [kit/delta-handoff-checklist.md](./kit/delta-handoff-checklist.md) for orchestrator guidance.

### Advanced / Compatibility Fields

These fields are real and supported. They serve specialized skills and revision flows, and they are not needed for the normal invoke path. Advanced does not mean deprecated.

| Field | Type | Description |
|-------|------|-------------|
| `subroutines` | string[] | Contract target field. Optional ordered array of `<partition>/<name>` entries. Non-empty means mandatory exact ordered execution in array order; omitted/empty delegates local planning to `SKILL.md`. Field semantic contract: see [skill-shape-contract.md#blueprint-phase-target-encoding](../skill-shape-contract.md#blueprint-phase-target-encoding), [#explicit-target-execution](../skill-shape-contract.md#explicit-target-execution), and [#omitted-target-local-planning](../skill-shape-contract.md#omitted-target-local-planning). |
| `work` | object | Include for batch or parallel execution when the handoff needs `items` and `parallel_max`. |
| `delta` | object | Include for revision, followup, or retry handoffs that intentionally process a narrowed subset instead of the full scope. See Delta Handoffs above. |
| `options` | object | Skill-specific execution options such as feature toggles or behavior flags. |
| `options.parallel_override` | object | Compatibility override for a parallel-execution-declared skill that must run a collapsed non-parallel target. Required fields when present: `reason`, `authorized_by`, `applies_to_round`. Hooks refuse invalid overrides, emit `PARALLEL_EXECUTION_MANDATE_VIOLATION` without a valid override, and record valid uses as structured `parallel-mandate-override` notice metadata. See [parallel.md](./parallel.md) and [skill-shape-contract.md#parallel-execution-mandate-carve-out](../skill-shape-contract.md#parallel-execution-mandate-carve-out). |
| `inputs.asset_map` | object | Include when design or layout work needs per-section asset metadata instead of falling back to a directory-only asset path. |
| `user_confirmation` | object | Optional compatibility metadata. When present, `proceed` is required and must be boolean; optional `confirmed_at` must be a string. `proceed: true` may record a prior user decision and `proceed: false` remains valid for parked resume handoffs, but hooks never treat either value as spawn authority. |

#### Compatibility

The canonical selected-target field is `handoff.subroutines`. Runtime readers consume the plural array through the centralized subroutine registry helper.

## Warnings

The handoff validator may return **warnings** alongside errors. Warnings are non-blocking diagnostics; the handoff is still `valid: true`, but the orchestrator should review them before spawning.

| Warning Condition | Meaning |
|-------------------|---------|
| `objective` field is empty string | Consider providing a meaningful objective or omitting the field |
| Output path parent directory does not exist | Directory may need to be created; the skill can handle this but early awareness helps |
| `verified_inputs` references key not in `inputs` | Verification list names a key that doesn't exist in the handoff inputs |

**Blocking errors:**

| Error Condition | Meaning |
|-----------------|---------|
| Required `type: path` input references a non-existent file without an exact earlier in-phase producer | An absent path blocks unless a strictly earlier selected subroutine declares that exact file-shaped `outputs_written` path; directory declarations and later producers do not qualify |
| `verified_inputs` missing but manifest has path/deliverable inputs | Orchestrator must include `verified_inputs` when the skill has verifiable inputs; it cannot bypass verification by omitting the field |
| Required `type: path` input not listed in `verified_inputs` | Orchestrator must verify all required path inputs during the invoke contract verify step before writing the handoff |
| `source: deliverable` input not listed in `verified_inputs` | Orchestrator must verify all deliverable-sourced inputs (for example, `content`, `navigation`) during the invoke contract verify step; these are object inputs backed by disk deliverables |

Warnings appear in hook logs as `[WARN]` entries. They do not block skill invocation.

## Path Requirements

Canonical marker-rooted handoff paths use a leading slash with `.spec`, `.claude`, or `.temp` as the first segment. Consumers resolve those values relative to the repository root through `_shared/libraries/repo-paths`; `.spec` is redirected to the active test sandbox when `TAMDOMA_TEST_SPEC_ROOT` is set. Leading-slash paths with any other first segment retain native platform resolution.

### Input Verification (MANDATORY)

**CRITICAL: All paths in `inputs` must be verified against their manifest contract before writing the handoff.** The orchestrator must never write paths from memory or approximation.

**Rules:**
- Ordinary `type: path` inputs must be confirmed via Glob before inclusion, unless a strictly earlier selected subroutine declares the exact file-shaped output path
- `path_class: workspace-artifact-root` inputs must pass path security and equal or descend from the active named workspace's `<workspace>/` artifact root. They may name a not-yet-created target, but are invalid when the root activation sentinel has no workspace or names `global`.
- Deliverable-backed inputs (formerly inline objects like `content`, `navigation`) are now `type: path`; pass the verified path and let the skill read the file directly
- If an ordinary path does not exist at the expected location and no strictly earlier selected subroutine declares that exact file-shaped output, HALT and ask the user; do not guess alternatives
- Include every verified path key in `verified_inputs`, including workspace artifact roots and exact earlier in-phase outputs

See [invoke-contract.md](./invoke-contract.md) Step 3 for the full verification protocol.

### Inputs

**CRITICAL: Input paths must be explicit file paths unless the skill manifest or `skill-dependencies.yaml` declares the input as `format: directory`.**

Inputs like `business_info_path`, `ia_path`, and `design_system_path` point to specific files. Inputs like `composition_maps_path` and `brand_assets_path` point to directories because the skill reads multiple files from them. The manifest `type: path` covers both; use the `skill-dependencies.yaml` `format` field to determine which.

```json
// CORRECT - file path input
"inputs": {
  "business_info_path": "/.spec/shared/business/business/info.md"
}

// CORRECT - directory path input (when format: directory in skill-dependencies.yaml)
"inputs": {
  "composition_maps_path": "/.spec/workspaces/[workspace]/deliverables/design/compositions/project/"
}

// WRONG - arbitrary directory path for an input that expects a file
"inputs": {
  "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/ia/"
}
```

### Outputs

The `outputs` object must always include `log_path` and normally includes either `deliverable_path` OR `deliverable_dir`. A non-empty explicit `subroutines` selection is authoritative and may omit the deliverable only when every selected subroutine declares `handoff_output_mode: log-only`. With no selection, omission is allowed only when the resolved skill declares `output-type: log` and has no canonical subroutine Markdown catalog; catalog-bearing skills must author and select a real log-only target. Mixed, undeclared, malformed, and unresolved catalog-bearing selections retain the deliverable requirement. Every selected subroutine's explicit posture is validated regardless of selection order or whether a deliverable is present. Batch `work.items` handoffs always retain the `deliverable_dir` requirement after either exemption.

| Field | Type | When to Use |
|-------|------|-------------|
| `log_path` | string | **Required.** Explicit file path for execution log |
| `deliverable_path` | string | Single-file output (one deliverable per handoff) |
| `deliverable_dir` | string | Multi-file output (batch/parallel with `work.items`) |
| `ownership` | string | Optional. Omit for the normal project-local path. Set `shared` for intentional shared promotion or `workspace` only as an explicit override. Pre-execution hooks resolve the effective value from: subroutine contract > explicit handoff value > skill manifest `output_scope: shared` > `workspace` fallback. Resolution source labels are `subroutine`, `skill`, `skill-manifest`, and `default`. |

All output keys accept repository-relative paths under `/.spec/` or `/.temp/`. `deliverable_path` and `deliverable_dir` may instead equal or descend from the active named workspace artifact root derived from `/.spec/orchestrator/state.md`; `log_path` may not. Inactive workspaces, other workspace roots, and the `global` workspace remain invalid. Global blueprint artifact-root authority is not available; `FU-GLOBAL-ARTIFACT-ROOT` tracks that separate design problem.

Subroutine frontmatter may declare only the closed posture value `handoff_output_mode: log-only`. A log-only subroutine may still report integration-owned scratch outputs, but its `outputs` list must not declare envelope keys named `deliverable_path` or `deliverable_dir`.

Ownership controls runtime deliverable promotion, not where framework files such as `SKILL.md` live. Most handoffs omit it; the hook writes the resolved value before execution.

For the normal worker Write/Edit lane, `log_path` and `deliverable_path` grant exact-file authority while `deliverable_dir` grants recursive authority beneath that directory for the lifetime of the handoff's declared-output window. No undeclared sibling, parent, or arbitrary path-valued input gains authority.

`verified_inputs` normally records input provenance. It also participates in one deliberately narrow write-authority rule: `inputs.run_path` grants a recursive staging root only when the active effective manifest declares `run_path` as `type: path`, the value is present, `verified_inputs` includes `run_path`, and its normalized value is exactly the parent of the exact `outputs.deliverable_path`. An inactive manifest variant, a `deliverable_dir` handoff, or any broader ancestor grants no run-root authority.

**Use `deliverable_path` for single-file outputs (most common):**

```json
"outputs": {
  "deliverable_path": "/.spec/workspaces/[workspace]/deliverables/architecture/local-business-ia/project.md",
  "log_path": "/.spec/workspaces/[workspace]/logs/architecture/arch-create-ia/2026-01-22-project.md"
}
```

**Use `deliverable_dir` for batch outputs (with `work.items`):**

```json
"outputs": {
  "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/writing/local-business-content/",
  "log_path": "/.spec/workspaces/[workspace]/logs/writing/write-content/2026-01-22-batch.md"
}
```

**CRITICAL:** Do not mix `deliverable_path` (file) with `work.items` (multi-item). Use `deliverable_dir` for batch operations.

## Operator Invariant Worked Examples

### Declaration to Propagation to Verification

An active workspace declaration:

```yaml
id: INV-1
declared_at:
  phase: content-brief
  skill: write-content
status: active
verify_recipe:
  kind: artifact-presence
  path: .spec/workspaces/[workspace]/deliverables/writing/section-map.md
```

The next active-workspace handoff carries:

```json
{
  "$schema": "handoff-v1",
  "mode": "blueprint",
  "skill": "write-content",
  "phase": "page-copy",
  "operator_invariant_refs": ["INV-1"]
}
```

`verify/invariant-adherence` reads `INV-1.md`, dispatches the `artifact-presence` recipe, and returns `PASS` only when the declared path exists. If a hand-authored handoff drops `INV-1`, `validate-handoff-schema` blocks with `INV_MISSING_ACTIVE_REF`.

### Active-Workspace Mini-Blueprint

Mini-blueprint walks use `handoff-v1` directly. When the root state selects a workspace and `INV-1.md` is active, the same resolver path writes `operator_invariant_refs: ["INV-1"]` for mini-blueprint handoffs. No mini-blueprint-specific schema field or directory is required.

### No-Workspace Direct Mode

When no workspace is active, the resolver does not load `/.spec/workspaces/<workspace>/orchestrator/invariants/`, does not write `operator_invariant_refs[]`, and the validator performs no invariant propagation check.

The skill writes to these paths. Hooks read `log_path` to set pending log enforcement.

## Parallel Execution

For parallelizable skills, include a `work` block:

A real unit inventory belongs in `work.items`; do not hide unit enumeration in prompt prose or repeated no-evidence dispatches.

```json
"work": {
  "items": ["homepage", "about", "services", "contact"],
  "parallel_max": 5
}
```

- `items`: Array of items to process (drives parallel enforcement)
- `parallel_max`: Maximum concurrent executions

Hooks use `work.items.length` to enforce parallel execution policy (instead of parsing prompt text).

## Default-Load Libraries

For `legacy_full` skills, the library-injection hook loads required `default_load: true` libraries automatically from skill frontmatter. For `conditional` skills, it loads `context_loading.always` plus the selected `targets.full` or `targets.subroutines[partition/name]` set. Use `libraries.force_load` only when you need to add extra libraries for a specific run:

## HTML Artifact Fidelity

When a handoff passes authoritative HTML from one phase to another, populate both:

- `fidelity_sources`: the authoritative HTML artifact path(s) the receiving skill must preserve verbatim
- `libraries.force_load`: `../_shared/libraries/html-artifact-fidelity.md`

`fidelity_sources` is prompt-facing context for the spawned agent. It does not change hook behavior by itself. The paired `force_load` library carries the operating instructions for how to preserve classes, `<style>` blocks, attributes, and structural nesting.

| Transition | Populate `fidelity_sources` with | Add `libraries.force_load` |
|------------|----------------------------------|----------------------------|
| `design-create-mockup` -> `design-create-components` | Chosen mockup or variant HTML path(s) that define the canonical section/component markup | `../_shared/libraries/html-artifact-fidelity.md` |
| `design-create-components` -> `dev-build-astro` | Component library HTML path (for example `_component-library.html`) | `../_shared/libraries/html-artifact-fidelity.md` |
| `composition maps + data` -> `dev-build-astro (page-assembly)` | Canonical mockup HTML path(s) as structured entries: `{path, authority: "canonical"\|"intermediate", surface: "page"\|"template", page_id}` | `../_shared/libraries/html-artifact-fidelity.md` |

### Page-Assembly Authority Convention

When `fidelity_sources` is populated for page-assembly scope, use these authority rules:

- `canonical`: the final content-merged mockup variant; authoritative for section inventory, ordering, and content values
- `intermediate`: earlier variant for reference only; do not use it for validation when a canonical source exists
- `page_id`: the batch-local page discriminator used by `_batch-assignments.yaml` and `batch/page-assembly-batch`
- One canonical source per `(surface, page_id)` pair
- Multiple `canonical` entries for the same `(surface, page_id)` pair are a handoff construction error; halt and fix the handoff before page-assembly proceeds
- For render image provenance, canonical page-assembly `fidelity_sources` are the authority from which `test-verify` `inputs.approved_image_sources` are derived in built-output-normalized source form.

Example handoff:

```json
{
  "$schema": "handoff-v1",
  "id": "2026-03-26T10-30-00Z__development-component-build",
  "mode": "blueprint",
  "skill": "dev-build-astro",
  "subroutines": ["phases/component-build"],
  "blueprint": "local-business-website",
  "phase": "development-component-build",
  "scope": "component-build",
  "inputs": {
    "component_library_path": "/.spec/workspaces/[workspace]/deliverables/design/components/project/_component-library.html",
    "component_map_path": "/.spec/workspaces/[workspace]/deliverables/design/components/project/_component-map.json",
    "design_system_path": "/.spec/workspaces/[workspace]/deliverables/design/design-system/tokens.md"
  },
  "verified_inputs": [
    "component_library_path",
    "component_map_path",
    "design_system_path"
  ],
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/development/components/",
    "log_path": "/.spec/workspaces/[workspace]/logs/development/dev-build-astro/2026-03-26-component-build.md"
  },
  "fidelity_sources": [
    "/.spec/workspaces/[workspace]/deliverables/design/components/project/_component-library.html"
  ],
  "libraries": {
    "force_load": ["../_shared/libraries/html-artifact-fidelity.md"]
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-03-26T10:30:00Z"
  }
}
```

Page-assembly example handoff:

```json
{
  "$schema": "handoff-v1",
  "id": "2026-04-02T10-45-00Z__development-page-assembly",
  "mode": "blueprint",
  "skill": "dev-build-astro",
  "subroutines": ["phases/page-assembly"],
  "blueprint": "local-business-website",
  "phase": "development-page-assembly",
  "scope": "page-assembly",
  "inputs": {
    "composition_maps_path": "/.spec/workspaces/[workspace]/deliverables/design/compositions/project/",
    "pages": [
      { "slug": "about", "url": "/about/", "pageType": "CUSTOM" }
    ],
    "component_map": {
      "comp-hero-about": "src/components/heroes-banners/HeroAbout.astro"
    },
    "data_files_path": "/.spec/workspaces/[workspace]/deliverables/development/data/src/data/",
    "design_system_path": "/.spec/workspaces/[workspace]/deliverables/design/design-system/tokens.md"
  },
  "verified_inputs": [
    "composition_maps_path",
    "data_files_path",
    "design_system_path"
  ],
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/development/pages/",
    "log_path": "/.spec/workspaces/[workspace]/logs/development/dev-build-astro/2026-04-02-page-assembly.md"
  },
  "fidelity_sources": [
    {
      "path": "/.spec/workspaces/[workspace]/deliverables/design/mockups/about-final.html",
      "authority": "canonical",
      "surface": "page",
      "page_id": "about"
    },
    {
      "path": "/.spec/workspaces/[workspace]/deliverables/design/mockups/about-normalized.html",
      "authority": "intermediate",
      "surface": "page",
      "page_id": "about"
    }
  ],
  "libraries": {
    "force_load": ["../_shared/libraries/html-artifact-fidelity.md"]
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-04-02T10:45:00Z"
  }
}
```

## User Confirmation

`user_confirmation` is optional compatibility evidence. When present, it is an object with required boolean `proceed`; it may record a prior user decision, but it is not required for a structurally authorized continuation and it never grants spawn authority.

When orchestrator receives PROCEED from user:

```json
"user_confirmation": {
  "proceed": true,
  "confirmed_at": "2026-01-22T19:00:00Z"
}
```

PreToolUse validates the field only as handoff data. Spawn authority comes from hook-observed user controls or hook-owned continuation provenance; assistant-writable handoff JSON cannot authorize itself.

## Example Handoffs

### Blueprint mode (Blueprint Phase)

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-22T19-00-00Z__information-architecture",
  "mode": "blueprint",
  "skill": "arch-create-ia",
  "blueprint": "local-business-website",
  "phase": "information-architecture",
  "scope": null,
  "inputs": {
    "business_info_path": "/.spec/shared/business/business/info.md"
  },
  "outputs": {
    "deliverable_path": "/.spec/workspaces/[workspace]/deliverables/architecture/local-business-ia/plumber-website.md",
    "log_path": "/.spec/workspaces/[workspace]/logs/architecture/arch-create-ia/2026-01-22-plumber-website.md"
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-01-22T19:00:00Z"
  }
}
```

### Direct mode (Ad-Hoc)

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-22T20-00-00Z__task-seo-audit",
  "mode": "direct",
  "skill": "test-audit-technical-seo",
  "blueprint": null,
  "phase": null,
  "inputs": {
    "target_url": "https://example.com"
  },
  "outputs": {
    "deliverable_path": "/.spec/workspaces/[workspace]/deliverables/testing/test-audit-technical-seo/example-com.md",
    "log_path": "/.spec/workspaces/[workspace]/logs/testing/test-audit-technical-seo/2026-01-22-example-com.md"
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-01-22T20:00:00Z"
  }
}
```

### Parallel Execution - Option 1: One Handoff Per Unit (Recommended)

For true parallel execution, spawn one skill per item with its own handoff:

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-22T21-00-00Z__content-homepage",
  "mode": "blueprint",
  "skill": "write-content",
  "blueprint": "local-business-website",
  "phase": "content",
  "inputs": {
    "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/local-business-ia/project.md",
    "brand_voice_path": "/.spec/shared/business/brand/voice.md",
    "page_to_write": "homepage"
  },
  "outputs": {
    "deliverable_path": "/.spec/workspaces/[workspace]/deliverables/writing/local-business-content/homepage.md",
    "log_path": "/.spec/workspaces/[workspace]/logs/writing/write-content/2026-01-22-homepage.md"
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-01-22T21:00:00Z"
  }
}
```

Spawn up to `parallel_max` concurrent workers through the canonical `Agent` spawn lane, each with its own handoff.

### Parallel Execution - Option 2: Batch Handoff with `deliverable_dir`

For batch operations where a single skill produces multiple files:

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-22T21-00-00Z__content-batch",
  "mode": "blueprint",
  "skill": "write-content",
  "blueprint": "local-business-website",
  "phase": "content",
  "inputs": {
    "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/local-business-ia/project.md",
    "brand_voice_path": "/.spec/shared/business/brand/voice.md"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/writing/local-business-content/",
    "log_path": "/.spec/workspaces/[workspace]/logs/writing/write-content/2026-01-22-batch.md"
  },
  "work": {
    "items": ["homepage", "about", "services", "contact"],
    "parallel_max": 5
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-01-22T21:00:00Z"
  }
}
```

**Note:** When using `work.items`, use `deliverable_dir` (not `deliverable_path`). The skill derives individual filenames from the items array.

### Parallel Mandate Override

Use this only for a cross-dependency-bound compatibility run where a parallel-execution-declared skill cannot enter its normal `batch/*`, `units/*`, allowed prep, or internal parallel lane. Invalid or incomplete overrides do not bypass `PARALLEL_EXECUTION_MANDATE_VIOLATION`.

```json
{
  "$schema": "handoff-v1",
  "id": "2026-05-24T10-30-00Z__design-components-compatibility",
  "mode": "blueprint",
  "skill": "design-create-components",
  "subroutines": ["phases/whole-skill-default"],
  "blueprint": "local-business-website",
  "phase": "design-components",
  "work": {
    "items": ["homepage", "about", "services"]
  },
  "inputs": {
    "chosen_variant_path": "/.spec/workspaces/[workspace]/deliverables/design/mockups/project/final.html",
    "design_system_path": "/.spec/workspaces/[workspace]/deliverables/design/design-system/tokens.md",
    "content_path": "/.spec/workspaces/[workspace]/deliverables/writing/pages/project/",
    "output_path": "/.spec/workspaces/[workspace]/deliverables/design/components/project/"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/design/components/project/",
    "log_path": "/.spec/workspaces/[workspace]/logs/design/design-create-components/2026-05-24-compatibility.md"
  },
  "options": {
    "parallel_override": {
      "reason": "Cross-page component dependencies require one collapsed compatibility pass.",
      "authorized_by": "operator-checkpoint",
      "applies_to_round": "design-components-compatibility"
    }
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-05-24T10:30:00Z"
  }
}
```

### Delta Handoff (Revision)

```json
{
  "$schema": "handoff-v1",
  "id": "2026-01-23T10-00-00Z__content-revision",
  "mode": "blueprint",
  "skill": "write-content",
  "blueprint": "local-business-website",
  "phase": "content",
  "inputs": {
    "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/local-business-ia/project.md",
    "brand_voice_path": "/.spec/shared/business/brand/voice.md"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/writing/local-business-content/",
    "log_path": "/.spec/workspaces/[workspace]/logs/writing/write-content/2026-01-23-revision.md"
  },
  "work": {
    "items": ["pricing", "faq"],
    "parallel_max": 5
  },
  "delta": {
    "enabled": true,
    "reason": "revision",
    "base_handoff_id": "2026-01-22T21-00-00Z__content-batch",
    "revision_id": "rev-001",
    "items_in_scope": ["pricing", "faq"],
    "items_excluded": ["homepage", "about", "services", "contact"],
    "apply_to": "work.items",
    "selection_reason": "User requested pricing and FAQ page updates only",
    "generated_at": "2026-01-23T10:00:00Z"
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-01-23T10:00:00Z"
  }
}
```

## Handoff File Location

Store handoffs at the active runtime handoff path:

- no active workspace: `/.spec/orchestrator/handoffs/[id].json`
- active workspace: `/.spec/workspaces/<name>/orchestrator/handoffs/[id].json`

Examples:

- `/.spec/orchestrator/handoffs/2026-01-22T19-00-00Z__information-architecture.json`
- `/.spec/workspaces/website/orchestrator/handoffs/2026-01-22T19-00-00Z__information-architecture.json`

## Sub-Phase Handoff Examples

### Intermediate Sub-Phase

A sub-phase in the middle of a phase group relies on hook-owned deliverable verification and may be followed by an explicit `test-verify` phase if the blueprint calls for one.

```json
{
  "$schema": "handoff-v1",
  "id": "2026-02-15T10-00-00Z__development-data-extraction",
  "mode": "blueprint",
  "skill": "dev-build-astro",
  "subroutines": ["phases/data-extraction"],
  "blueprint": "local-business-website",
  "phase": "development-data-extraction",
  "scope": "data-extraction",
  "inputs": {
    "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/ia/project.md",
    "design_system_path": "/.spec/workspaces/[workspace]/deliverables/design/design-system/tokens.md"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/development/data/",
    "log_path": "/.spec/workspaces/[workspace]/logs/development/dev-build-astro/2026-02-15-data-extraction.md"
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-02-15T10:00:00Z"
  }
}
```

After this sub-phase completes, hooks run deterministic deliverable verification and the orchestrator constructs the next sub-phase handoff unless an explicit verification phase comes next.

### Subroutine Dispatch

A sub-phase that targets one or more subroutines uses the `subroutines` field to route the skill to exact ordered capabilities.

```json
{
  "$schema": "handoff-v1",
  "id": "2026-02-15T10-30-00Z__development-component-build",
  "mode": "blueprint",
  "skill": "dev-build-astro",
  "subroutines": ["phases/component-build"],
  "blueprint": "local-business-website",
  "phase": "development-component-build",
  "scope": "component-build",
  "inputs": {
    "wireframe_path": "/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/project.md",
    "design_system_path": "/.spec/workspaces/[workspace]/deliverables/design/design-system/tokens.md"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/development/components/",
    "log_path": "/.spec/workspaces/[workspace]/logs/development/dev-build-astro/2026-02-15-component-build.md"
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-02-15T10:30:00Z"
  }
}
```

### Artifacts Flowing Between Sub-Phases

The final sub-phase in a group references outputs from prior sub-phases as its inputs. Here, `development-page-assembly` consumes outputs from both `development-data-extraction` and `development-component-build`:

```json
{
  "$schema": "handoff-v1",
  "id": "2026-02-15T11-00-00Z__development-page-assembly",
  "mode": "blueprint",
  "skill": "dev-build-astro",
  "subroutines": ["phases/page-assembly"],
  "blueprint": "local-business-website",
  "phase": "development-page-assembly",
  "scope": "page-assembly",
  "inputs": {
    "data_dir": "/.spec/workspaces/[workspace]/deliverables/development/data/",
    "components_dir": "/.spec/workspaces/[workspace]/deliverables/development/components/",
    "ia_path": "/.spec/workspaces/[workspace]/deliverables/architecture/ia/project.md",
    "wireframe_path": "/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/project.md"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/[workspace]/deliverables/development/pages/",
    "log_path": "/.spec/workspaces/[workspace]/logs/development/dev-build-astro/2026-02-15-page-assembly.md"
  },
  "user_confirmation": {
    "proceed": true,
    "confirmed_at": "2026-02-15T11:00:00Z"
  }
}
```

The `data_dir` and `components_dir` inputs are the `deliverable_dir` outputs from the two prior sub-phases. This is the standard pattern for artifact flow across sub-phase boundaries.

### Shared-Owned Output

When a canonical deliverable should auto-promote to shared after QA, set `outputs.ownership` to `shared`:

```json
{
  "$schema": "handoff-v1",
  "id": "2026-03-14T10-00-00Z__brand-tokens",
  "mode": "blueprint",
  "skill": "design-create-design-system",
  "blueprint": "local-business-website",
  "phase": "brand-system",
  "inputs": {
    "output_path": "/.spec/workspaces/website/deliverables/design/brand-tokens/"
  },
  "outputs": {
    "deliverable_dir": "/.spec/workspaces/website/deliverables/design/brand-tokens/",
    "log_path": "/.spec/workspaces/website/logs/design-create-design-system/2026-03-14-brand-tokens.md",
    "ownership": "shared"
  },
  "user_confirmation": {
    "proceed": true
  }
}
```

The orchestrator promotes the canonical workspace deliverable to `/.spec/shared/deliverables/design/brand-tokens/` only after QA passes.

## Related Runbooks

- [invoke-contract.md](./invoke-contract.md) - Canonical invoke procedure
- [input-resolution.md](./input-resolution.md) - Resolving inputs for handoff
- [verification.md](./verification.md) - Verifying skill output
