# Creating Components

How to add new skills to the framework.

---

## When to Create a Skill

Create a new skill when you need:
- A repeatable process with consistent output
- Validation and quality criteria
- Specific deliverables with defined steps

---

## Creating a New Skill

### Step 1: Copy the template

```bash
cp -r .claude/skills/_template .claude/skills/[prefix]-yourskill
```

Prefixes: `arch`, `design`, `dev`, `write`, `meta`, `test`, `cast`, `admin`

This creates:
```
[prefix]-yourskill/
├── SKILL.md           # Edit this (main definition)
├── kit/               # Default-loaded reference material
│   └── quickref.md    # 80/20 guidance (required)
├── libraries/         # Deep reference (on-demand)
├── subroutines/       # Optional micro-processes
├── scripts/           # Helper scripts
└── assets/            # Supporting files
```

### Step 2: Edit SKILL.md

```yaml
---
name: [prefix]-yourskill
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Semantic description optimized for routing. Use specific domain examples
  (plumber, dentist) not generic terms (business). 2-4 sentences, 40-80 words.
model: sonnet                        # opus|sonnet|haiku
tools: Read, Write, Glob, Grep
output-type: artifact                # artifact or log
workspace: {category}

# Input Manifest (handoff.inputs.* contract)
inputs:
  required:
    - key: source_path
      type: path
      description: "Input file to process"
  optional:
    - key: include_nav
      type: boolean
      default: true

kit:
  quickref: kit/quickref.md          # Required: 80/20 guidance
libraries:
  required: []                       # Optional: deep refs, bound per subroutine via context_loading
---
```

Fill in the sections:
- **Purpose** — What this skill produces (2-3 sentences)
- **Input** — What the skill needs (required/optional)
- **Process** — 5-10 numbered, actionable steps
- **Output** — Location and format template
- **Acceptance Criteria** — Hard requirements for completion
- **Validation Checklist** — 7+ binary checks (including 3+ domain-specific)
- **Handoff Requirements** — What the orchestrator needs

### Step 3: Add Input Manifest

Define your skill's input contract in the frontmatter `inputs:` block. This enables token-efficient orchestration (~4K tokens per skill invocation).

```yaml
inputs:
  required:
    - key: business_info_path
      type: path
      description: "Source file for business data"
  optional:
    - key: include_nav
      type: boolean
      default: true
```

**Supported types:** `string`, `path`, `boolean`, `number`, `array`, `enum`, `object`

Test your manifest:

```bash
bun .claude/hooks/infrastructure/skill-registry.ts manifest [prefix]-yourskill
```

See **[Input Manifests Guide](input-manifests.md)** for the full schema including variants and one_of constraints.

### Step 4: Make your skill discoverable

The framework discovers skills through direct invocation and a catalog-only registry that reads `SKILL.md` frontmatter. The `description:` field is the primary surface the registry uses for skill matching, so optimize it for discoverability.

**Apply ALL discovery optimization tactics:**

1. **Entity Anchoring** — Every line starts with skill name
2. **Document Expansion** — Add 2-3 synonyms per key term
3. **Term Frequency Boost** — Key terms appear 3+ times
4. **Specific Domain Examples** — Use "plumber, dentist" not "business"
5. **Vocabulary Partitioning** — Never mention competitor skill terms

**Template:**
```
[prefix]-yourskill creates [output] for [domain].
[prefix]-yourskill produces [output synonym] [synonym] [synonym].
[prefix]-yourskill [action] for [specific1] [specific2] [specific3].
[prefix]-yourskill [action] [output] [method1] [method2].
```

---

## Naming Conventions

Skills follow **strict verb-first naming**. See [Naming Convention](naming-convention.md) for full specification.

**Pattern:** `[prefix]-<verb>-<object>[-<qualifier>]`

**Quick rules:**
- Verb comes first (for example `create`, `audit`, `review`, `build`, `draft`, `test`)
- 2-4 tokens after prefix
- Lowercase, hyphens only
- No generic suffixes (`-development`, `-architecture`)
- Preserve discriminating tokens for routing accuracy

**Examples:**
- `arch-create-wireframe` (correct)
- `arch-robustness-audit` (wrong: object before verb)

**File naming:**
- Skill files: `SKILL.md` (uppercase)
- Kit files: `kit/quickref.md`
- Subroutines: `[partition]/[verb]-[object].md`

---

## Kit vs Libraries

Skills have two types of reference material:

### Kit (Default-Loaded)

The `kit/` folder contains quick reference that loads automatically:

```
kit/
├── quickref.md       # REQUIRED: 80/20 guidance (~500 lines max)
├── contracts.md      # Optional: schemas and hard rules
└── templates.md      # Optional: output skeletons
```

**quickref.md** should contain the most important guidance that applies to 80% of cases.

### Libraries (On-Demand)

The `libraries/` folder contains deep reference loaded when needed:

```yaml
# In SKILL.md frontmatter
libraries:
  required:
    - path: libraries/deep-guide.md
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries: [libraries/deep-guide.md]
    subroutines:
      units/service-page:
        libraries: [libraries/deep-guide.md]
```

Use libraries for:
- Edge cases and exceptions
- Detailed specifications
- Reference material that's rarely needed

---

## Adding Subroutines

Subroutines are micro-processes that can be invoked within a skill.

### When to Create a Subroutine

- Pattern appears in 3+ steps of your skill
- Logic is self-contained and reusable
- You want to test/modify it independently

### Skill-Specific Subroutines

Create in your skill folder:

```
[prefix]-yourskill/
└── subroutines/
    └── [partition]/
        └── [name].md
```

### Invoking Subroutines

Subroutine IDs are exactly **two segments**: `[partition]/[name]` (e.g., `detection/business-model`).

In your SKILL.md Process section:

```markdown
### 3. Detect Business Model

Invoke: `detection/business-model`

[Subroutine handles detection logic, returns result]
```

### Subroutine Dispatcher Pattern

The orchestrator routes a skill invocation to an exact subroutine list through the `route` field in the handoff JSON, naming a key in the skill's `routes:` map. The skill executes each `subroutines/[partition]/[name].md` entry in route order. A non-batch skill with a `routes:` map refuses a blueprint-less handoff that names no `route`; a resolved route with empty entries leaves target choice to `SKILL.md` local planning. See `/.claude/workflow/skill-shape-contract.md`.

This enables one skill to handle multiple specialized workflows without creating separate skills. The input manifest supports `variants` that declare conditional required inputs based on the selected `subroutines` value:

```yaml
inputs:
  optional:
    - key: subroutines
      type: string[]
      description: "Ordered dispatcher targets (partition/name)"
  variants:
    - when:
        subroutines: ["forms/formspark"]
      required:
        - key: form_action
          type: string
```

### Promoting to Shared

When a subroutine is used by 3+ skills, move it to:
`/.claude/skills/_shared/subroutines/[partition]/[name].md`

---

## Writing Good Descriptions

Skill descriptions are the primary discovery surface. Follow these principles for optimal matching:

### 1. Vector Density
Use specific terms users would search for, not generic categories.

**Bad:** `Creates content for businesses.`
**Good:** `Writes website copy for plumbers, electricians, dentists, restaurants.`

### 2. SPO Integrity
Clear Subject → Verb → Object in each sentence.

**Bad:** `For business website content creation.`
**Good:** `Creates homepage headlines and service descriptions.`

### 3. Proposition Density
Remove filler words, maximize content words.

**Bad:** `This skill is used for the purpose of creating content.`
**Good:** `Creates homepage headlines and service descriptions.`

### 4. Token Proximity
Keep related terms within 5-7 words of each other.

**Bad:** `Creates content that is high quality for businesses that are local.`
**Good:** `Creates high-quality content for local businesses.`

For the complete guide, see:
```
/.claude/skills/meta-create-skill/libraries/semantic-description-guide.md
```

---

## Example Skill Definition

See `/.claude/skills/meta-create-skill/kit/skill-template.md` for the canonical example of:
- YAML frontmatter structure
- Process steps that are actionable
- Validation checklist with binary checks
- Quality criteria with Good/Bad examples

---

## Category Principles

Each category has a principles file with domain expertise:

```
/.claude/skills/_principles/principles-[prefix].md
```

The `write` category has no principles file. Each writing lane's writer brief holds that role (`write-content/libraries/writer-brief.md`, the Writer brief in `write-draft-landing-copy/SKILL.md`).

When creating a skill:
1. Read the category's principles file
2. Ensure your skill follows those principles
3. Skills provide HOW, principles provide WHY

---

## Validation Requirements

Every skill must have:

| Requirement | Minimum |
|-------------|---------|
| Process steps | 5-10 |
| Validation checklist items | 7+ |
| Domain-specific checks | 3+ |
| Quality criteria | Good AND Bad examples |
| Total lines | 80-150 |

---

## Conventions for Deliverables

If your skill produces markdown deliverables that other skills will consume (like page content that a build skill will parse), you **must** follow the metadata boundary convention:

1. Include `<!-- METADATA -->` on its own line between content and internal notes
2. Place all internal-only sections (SEO evidence, handoff notes) **after** the delimiter

This lets downstream skills reliably strip internal metadata without knowing your skill's name.

**Full details:** `/.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md`

---

## Testing Your Skill

After creating a skill:

1. **Verify it triggers:**
   Ask Claude Code something that should route to your new skill.

2. **Check for conflicts:**
   If wrong skill matches, use vocabulary partitioning to differentiate.

---

## Optimizing Discoverability

If the orchestrator is not matching your skill correctly, apply the discovery optimization tactics from Step 4 to your `SKILL.md` `description:` field. The key techniques are:

1. **Vocabulary Partitioning** — Never mention competitor skill terms
2. **Document Expansion** — Add 2-3 synonyms per key term
3. **Term Frequency Boost** — Key terms appear 3+ times
4. **Entity Anchoring** — Every line starts with skill name
5. **Specific Domain Examples** — Use "plumber, dentist" not "business"

---

## Next Steps

- [Semantic Routing](semantic-routing.md) - How skill discovery works
- [Validation](validation.md) - Quality enforcement
- [Architecture](architecture.md) - Full folder structure
