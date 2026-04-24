---
name: write-draft-landing-copy
version: "1.1.0"
_schema_version: "3.0.0"
description: |
  Writes conversion-focused landing page copy using Joanna Wiebe's Copyhackers methodology.
  Applies Voice of Customer (VOC) research, the Rule of One, PAS formula, and the 7 Sweeps
  editing process to create copy that converts ad traffic into leads.
model: opus
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
workspace: writing
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/joanna-wiebe-methodology.md
      default_load: true
      purpose: Complete Copyhackers conversion copywriting methodology
# Input Manifest
context_loading:
  mode: legacy_full
inputs:
  required:
    - key: wireframe_path
      type: path
      description: "Path to landing page wireframe"
    - key: offer_description
      type: string
      description: "What is being offered (product/service/lead magnet)"
    - key: target_audience
      type: string
      description: "Who is this for (specific person, not demographic)"
    - key: primary_pain
      type: string
      description: "The main problem/frustration the audience faces"
    - key: cta_goal
      type: string
      description: "Primary action (call, form submit, purchase)"
    - key: output_path
      type: path
      description: "Where to write copy deliverables"
  optional:
    - key: voc_data
      type: string
      description: "Voice of Customer data (reviews, testimonials, survey responses)"
    - key: brand_voice
      type: string
      description: "Brand voice guidelines if available"
    - key: subroutine
      type: string
      description: "Subroutine to execute (e.g., extraction/voc-phrases)"
---

# write-draft-landing-copy

## Purpose

Write high-converting landing page copy for advertising campaigns using Joanna Wiebe's conversion copywriting methodology. This skill transforms wireframe sections into persuasive copy that speaks in the customer's voice and moves readers to action.

## Core Philosophy

**"Copywriters don't write copy; they assemble it."** — Joanna Wiebe

The most effective copy is "swiped" directly from customer language. Every line must have one job: move the reader closer to conversion.

---

## Input

### Handoff JSON (CC2.x Pattern)

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

**BLOCKING: Read Handoff First**
```
1. Read handoff JSON from path: $ARGUMENTS
2. Validate: schema must be "handoff-v1"
3. Extract inputs from handoff.inputs.*
4. Extract output paths from handoff.outputs.*
5. HALT if $ARGUMENTS is empty or handoff is invalid
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `wireframe_path` | string | Yes | Path to landing page wireframe |
| `offer_description` | string | Yes | What is being offered (product/service/lead magnet) |
| `target_audience` | string | Yes | Who is this for (specific person, not demographic) |
| `primary_pain` | string | Yes | The main problem/frustration the audience faces |
| `voc_data` | string | No | Voice of Customer data (reviews, testimonials, survey responses) |
| `brand_voice` | string | No | Brand voice guidelines if available |
| `cta_goal` | string | Yes | Primary action (call, form submit, purchase) |

---

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

## Process

### Step 0: Load Handoff (BLOCKING)

**CRITICAL: This step runs FIRST before any other work.**

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 1: Input Validation (BLOCKING)

```
[ ] wireframe_path exists and contains section structure
[ ] offer_description is specific (not vague marketing speak)
[ ] target_audience describes ONE person (Rule of One)
[ ] primary_pain is a real frustration (not a feature gap)
[ ] cta_goal is a single clear action
```

If validation fails → HALT and request missing inputs.

### Step 2: VOC Research Assembly

If `voc_data` provided:
- Extract "sticky copy" phrases (raw, unpolished customer language)
- Identify pain language (how they describe the problem)
- Find desire language (how they describe the solution they want)
- Note objections mentioned

If `voc_data` NOT provided:
- Use offer description and target audience to infer likely pain points
- Flag in output that copy should be validated with real VOC data

### Step 3: Apply Rule of One

Define before writing:

| Element | Definition |
|---------|------------|
| **One Reader** | Write to this single person: [from target_audience] |
| **One Idea** | The controlling idea for the entire page |
| **One Promise** | The singular transformation being promised |
| **One Offer** | The single CTA (no competing actions) |

### Step 4: Write Section Copy

For each wireframe section, write copy following this order:

**Hero Section:**
1. Headline: Use VOC language or PAS hook
2. Subheadline: Clarify the promise
3. CTA: Apply "I Want To" test
4. Click Trigger: Add risk reversal text

**Benefits Section:**
- Lead with transformation, not features
- Use "Even If" technique for each benefit
- Front-load the most important benefit

**Social Proof Section:**
- Use specific, sticky testimonial quotes
- Include concrete results (numbers, timeframes)

**Form Section:**
- Minimal fields (3-5 max)
- Value-focused CTA button text
- Click triggers below button

**Objection Handling:**
- Address top 3 objections explicitly
- Use FAQ format if appropriate

### Step 5: Apply 7 Sweeps Editing

Run each sweep as a separate pass:

| Sweep | Check | Action |
|-------|-------|--------|
| 1. Clarity | Can this be misunderstood? | Simplify until impossible to misread |
| 2. Voice | Does it sound like the brand? | Adjust tone markers |
| 3. "So What?" | Every claim - so what? | Rewrite to show benefit |
| 4. Prove It | Any claim without proof? | Add testimonial, data, or screenshot reference |
| 5. Specificity | Any vague words? | Replace "fast" → "under 2 minutes" |
| 6. Emotion | Using sensory/emotional words? | Add feeling language |
| 7. Zero Risk | Words implying work/risk? | "Sign up" → "Get access" |

### Step 6: Button & Micro-Copy Check

For every button:
- [ ] Completes "I want to..." (e.g., "Get my free guide")
- [ ] Uses first-person "My" (test against "Your")
- [ ] Has click trigger nearby (risk reversal)

Bad: "Submit", "Learn More", "Click Here"
Good: "Show me the results", "Get my free audit", "Start my trial"

### Step 7: Write Legal Page Copy

**Disclaimer page:**
- Clear earnings/results disclaimer
- No false promises language

**Privacy Policy page:**
- Standard privacy language
- Form service data handling mention

### Step 8: Create Field Mapping Table

Document form fields for GHL integration:

| Form Field | GHL Contact Field | Notes |
|------------|-------------------|-------|
| name | firstName, lastName | Split on space |
| email | email | Required |
| phone | phone | Optional |

### Step 9: Write Execution Log

Write exactly to: `handoff.outputs.log_path`

Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/writing/landing-page-copy/[YYYY-MM-DD]-[project].md`

### Return Format (CC2.x Uniform)

**CRITICAL: Return ONLY this format:**
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

---

## Subroutines

| Identifier | Purpose | When to Use |
|------------|---------|-------------|
| `extraction/voc-phrases` | Extract Voice of Customer phrases | Step 2 |
| `framework/rule-of-one` | Define the four Rule of One elements | Step 3 |
| `sections/hero` | Write hero section copy | Step 4 (Hero) |
| `sections/benefits` | Write benefits section copy | Step 4 (Benefits) |
| `validation/seven-sweeps` | Apply 7 Sweeps editing process | Step 5 |

### Dispatcher

If `subroutine` parameter provided:
1. Load `subroutines/[partition]/[name].md`
2. Execute subroutine with provided inputs
3. Return subroutine output

## Output

**Primary deliverable:** `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/`

```
[project]/
├── landing-page.md      # Main landing page copy
├── disclaimer.md        # Disclaimer page copy
├── privacy-policy.md    # Privacy policy copy
└── field-mapping.md     # Form field → GHL mapping
```

**Execution log:** `/.spec/workspaces/[workspace]/logs/writing/landing-page-copy/[YYYY-MM-DD]-[project].md`

---

## Validation Checklist

### Rule of One
- [ ] Copy speaks to ONE specific person
- [ ] ONE controlling idea runs through entire page
- [ ] ONE clear promise (transformation)
- [ ] ONE CTA repeated (no competing actions)

### VOC Integration
- [ ] Headline uses customer language (or flags for VOC validation)
- [ ] Pain points described in customer words
- [ ] Benefits match customer desires

### Conversion Elements
- [ ] Hero CTA visible above fold
- [ ] All buttons pass "I Want To" test
- [ ] Click triggers present near CTAs
- [ ] Objections addressed before form
- [ ] Social proof includes specifics

### 7 Sweeps Complete
- [ ] Clarity sweep done
- [ ] Voice sweep done
- [ ] "So What?" sweep done
- [ ] Prove It sweep done
- [ ] Specificity sweep done
- [ ] Emotion sweep done
- [ ] Zero Risk sweep done

### Technical
- [ ] Field mapping table complete
- [ ] Legal pages written
- [ ] No placeholder text remains

---

## Quality Criteria

### Good Landing Page Copy
- Uses exact customer language from VOC data
- Every section has one clear job
- Benefits stated as transformations, not features
- Specific numbers and timeframes throughout
- CTAs create desire, not obligation
- Objections handled before the ask

### Bad Landing Page Copy
- Generic marketing speak ("best in class", "innovative solution")
- Multiple competing CTAs
- Features listed without benefits
- Vague claims ("fast", "easy", "affordable")
- No social proof or unspecific testimonials
- Risk/friction words near buttons

---

## Tone & Style: "The Smart, No-Nonsense Best Friend"

**Use:**
- Contractions ("You're" not "You are")
- Sentence fragments for rhythm
- Direct questions to simulate dialogue
- Parentheticals for asides (like this)
- Specific details over vague claims

**Avoid:**
- Corporate jargon
- Passive voice
- Hedging language ("might", "could", "possibly")
- Exclamation points (earned excitement only)
- Buzzwords without substance

---

## Key Formulas

### PAS (Problem - Agitation - Solution)
1. **Problem:** State the issue in their words
2. **Agitation:** Twist the knife (make pain visceral)
3. **Solution:** Present offer as the relief

### The "Even If" Rule
Structure: "Get [Benefit] even if [Big Objection]"
Example: "Get a full workout in 20 minutes, even if you have zero equipment."

### Value Proposition Test
Complete: "This is the one that [specific differentiation]"

---

## References

- `libraries/joanna-wiebe-methodology.md` - Complete methodology guide
