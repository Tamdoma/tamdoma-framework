---
name: write-draft-landing-copy
version: "1.1.0"
_schema_version: "3.0.1"
description: |
  Writes landing page copy for one campaign offer in the client's own voice, using customers' sourced words and facts from business records.
model: claude-sonnet-5-5
effort: high
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
workspace: writing
kit:
  quickref: kit/quickref.md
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
    - key: voc_research_path
      type: path
      description: "Sourced customer quotes file written by write-research-voc, /.spec/shared/business/voc/research.md"
  optional:
    - key: brand_voice
      type: string
      description: "Brand voice guidelines if available"
    - key: neutral_draft_approval
      type: string
      description: "Who approved a plain neutral draft without a client voice source, and when, as the operator recorded it"
    - key: no_customer_words_approval
      type: string
      description: "Who approved drafting without customer words, when and why, as the operator recorded it"
routes:
  default:
    - prep/voc-research-synthesis
    - prep/awareness-stage-classifier
    - prep/section-sequence-planner
    - prep/trust-signal-planner
    - sections/hero
    - sections/benefits
  prep:
    - prep/voc-research-synthesis
    - prep/awareness-stage-classifier
    - prep/section-sequence-planner
    - prep/trust-signal-planner
  execution:
    - sections/hero
    - sections/benefits
  wireframe:
    - prep/wireframe-spec
    - sections/hero
    - sections/benefits
  apply-change:
    - targeted/apply-change
produces:
  - key: landing_copy_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/"
    format: directory
  - key: section_sequence_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/section-sequence.md"
    format: markdown
    description: "Ordered landing section list written by prep/section-sequence-planner; the single section authority for copy execution, verify and composition"
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-landing-copy "$ARGUMENTS" --page 10`


# write-draft-landing-copy

## Purpose

Write landing page copy for one campaign offer in the client's own voice, using customers' sourced words and facts from business records.

## Writer brief

1. **Voice.** Read `/.spec/shared/business/brand/approved-copy.md` whole first, then `/.spec/shared/business/brand/voice.md` whole. Approved copy wins on tone. A line marked exact wording is used word for word when used. The approval line at the top of each file names the approver, date and scope. Newer owner direction supersedes older. Intake forms never count as approved.
2. **Customer words.** Use customers' own words only from sourced quotes in the business records (testimonials, research), as recorded.
3. **Voice-of-customer method.** Follow Joanna Wiebe's voice-of-customer method. Learn how customers describe the problem, the outcome they want, what they tried, what made them act and what held them back. Let those words shape the headline, proof and objections.
4. **Page job.** Sell the campaign's one offer to its one audience and ask for the one CTA action from the handoff. The headline, benefits and proof promise only what this offer delivers. An approved line or customer quote about the client's other services keeps its meaning: use it as what the client does, never as what this offer gives.
5. **Facts from records.** Every number, name, price, result and claim comes from the business records or the handoff. No record, no claim.
6. **Clear sentences.** Write sentences a busy reader understands on first pass.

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

The receiving contract is route-scoped: the route's first subroutine declares the inputs the handoff must carry.

| Route | First entry | Required inputs |
|-------|-------------|-----------------|
| `prep`, `default` | `prep/voc-research-synthesis` | `campaign_brief_path`, `audience_path`, `conversion_path`, `voc_research_path` |
| `execution` | `sections/hero` | the prep packet paths above plus `section_sequence_path` |
| `wireframe` | `prep/wireframe-spec` | `wireframe_path`, `offer_description`, `target_audience`, `primary_pain`, `cta_goal`, `output_path`, `voc_research_path` |
| `apply-change` | `targeted/apply-change` | `landing_copy_path` |

Optional inputs: `approved_copy_path`, `voice_path`, `testimonials_path`, `brand_voice`, `neutral_draft_approval`, `no_customer_words_approval`.

A wireframe call stays an explicit mode: dispatch with `route: wireframe` and `wireframe_path`. Blueprint copy-prep and copy-execution never carry it.

---

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

## Process

### Step 0: Load Handoff (BLOCKING)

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

Voice source check. It runs for routes prep, execution and default, not targeted, before any prep or drafting output:

```
[ ] /.spec/shared/business/brand/approved-copy.md or /.spec/shared/business/brand/voice.md exists
```

If neither file exists: `HALT: MISSING_VOICE_SOURCE`. The exception is a handoff carrying `inputs.neutral_draft_approval`. Then write a plain neutral draft and record the approval in the execution log.

Input checks:

```
[ ] route prep, execution or default: campaign_brief_path, audience_path and conversion_path exist
[ ] route execution only: section_sequence_path exists and contains the ordered section list
[ ] route wireframe only: wireframe_path exists and contains section structure; offer_description is specific; target_audience names one audience; primary_pain is a real frustration; cta_goal is a single clear action
```

A missing sequence at execution is `HALT: MISSING_INPUT: [section_sequence_path]`; the file names the producer (`copy-prep` writes it). If validation fails -> HALT and request missing inputs.

### Step 1.5: Proper-Noun Evidence (BLOCKING)

For landing sections that can name people, credentials, testimonials, customers, or affiliations, use the native campaign evidence surfaces: `campaign_brief_path`, `testimonials_path` (from `/.spec/shared/business/customers/testimonials.md`), the `voc_research_path` entries, and `approved_copy_path`/`voice_path`/`brand_voice` when present in the handoff or prep context. Build a `proper_noun_allowlist[]` from those sources before drafting hero, benefits, proof, or FAQ copy.

HALT with `MISSING_LANDING_PROPER_NOUN_EVIDENCE` when the wireframe spec, section sequence or campaign brief calls for named proof but no source provides the approved name, credential, affiliation, or testimonial attribution. If the source is silent, use a role placeholder or omit the named proof.

### Step 2: VOC Research Assembly

It runs for routes prep, execution and default, not targeted, before any prep or drafting output. Customer words come only from `voc_research_path` and testimonials only from `/.spec/shared/business/customers/testimonials.md`.

```
bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-voc-research.ts" <voc_research_path>
```

- stdout `usable`: read the file whole and use its entries. Keep each entry's `source_tag`. Competitor and market quotes never stand for the client's own outcomes.
- stdout `empty`, or exit 1 with `FILE_MISSING`: `HALT: NO_CUSTOMER_WORDS` and write no prep or draft deliverable. The exception is a handoff carrying `inputs.no_customer_words_approval`. Then draft without customer words and record the approval in the execution log.
- Any other exit 1: HALT and name the script error from stderr.

### Step 3: Copy Prep

Routes prep and default run all four prep subroutines, in this order, each writing its file under `prep/`:

1. `prep/voc-research-synthesis` writes `voc-synthesis.md`.
2. `prep/awareness-stage-classifier` writes `awareness-and-offer-mode.md`.
3. `prep/section-sequence-planner` writes `section-sequence.md`.
4. `prep/trust-signal-planner` reads `section-sequence.md` and writes `trust-signal-plan.md`.

### Step 4: Write Section Copy

The section authority is the sequence file: `inputs.section_sequence_path` on routes execution and default (prep writes it in the same deliverable prep dir), or the `prep/wireframe-spec.md` written by `prep/wireframe-spec` on route wireframe. For each section it names, write copy following the Writer brief. Sections:

- Hero: page title, headline, subheadline, CTA button, text under the button
- Benefits
- Social proof
- Form
- Objections or FAQ
- Final CTA

### Step 7: Write Legal Page Copy

**Disclaimer page:**
- Clear earnings/results disclaimer
- No false promises language

**Privacy Policy page:**
- Standard privacy language
- Form service data handling mention
- Disclosure line: a form submission also records the page it was sent from, the first page of the visit and the campaign tags in its address, to know which ads bring inquiries

### Step 8: Create Field Mapping Table

Document form fields for GHL integration:

| Form Field | GHL Contact Field | Notes |
|------------|-------------------|-------|
| name | firstName, lastName | Split on space |
| email | email | Required |
| phone | phone | Optional |
| page_url | page_url | Hidden, auto-filled |
| landing_url | landing_url | Hidden, auto-filled |
| utm_source | utm_source | Hidden, auto-filled |
| utm_medium | utm_medium | Hidden, auto-filled |
| utm_campaign | utm_campaign | Hidden, auto-filled |
| utm_term | utm_term | Hidden, auto-filled |
| utm_content | utm_content | Hidden, auto-filled |

### Step 9: Write Execution Log

Write exactly to: `handoff.outputs.log_path`

Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/writing/write-draft-landing-copy/2026-01-22-spring-campaign.md`

### Return Format (CC2.x Uniform)

Return exactly this format:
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

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `extraction/voc-phrases` | Extract Voice of Customer phrases from the research file entries. | Invoke during Step 2 of write-draft-landing-copy. | yes | voc_research_path, campaign_brief_path | Returns extracted VOC phrases. |
| `prep/awareness-stage-classifier` | Classify the audience into one awareness stage, separate offer commitment from awareness, and recommend the... | Invoke first in Phase 2a of `write-draft-landing-copy`. This subroutine has no upstream dependency and prod... | yes | campaign_brief_path, audience_path, conversion_path, context_note | Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/awareness-and-of... |
| `prep/section-sequence-planner` | Define the conversion-first section order the landing page should use so copy drafting and mockup work inhe... | Invoke during Phase 2a after `prep/awareness-stage-classifier` has set the copy mode. This subroutine docum... | yes | campaign_brief_path, awareness_mode, voc_synthesis | Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/section-sequence... |
| `prep/trust-signal-planner` | Map each available trust signal to the hesitation point and page section where it can do the most conversio... | Invoke during Phase 2a after `prep/section-sequence-planner` has produced the page order. This subroutine d... | yes | campaign_brief_path, audience_path, section_sequence, testimonials_path, brand_assets | Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/trust-signal-pla... |
| `prep/voc-research-synthesis` | Turn raw VOC inputs into one research document that rankings, objections, sticky phrases, and strategic not... | Invoke during Phase 2a after `extraction/voc-phrases.md` has produced raw customer language or when equival... | yes | voc_research_path, testimonials_path, campaign_brief_path | Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/voc-synthesis.md... |
| `prep/wireframe-spec` | Turn a wireframe file into the ordered section list and per-section specs the wireframe route drafts fro... | Invoke as the first entry of route `wireframe` in `write-draft-landing-copy`. | yes | wireframe_path, offer_description, target_audience, cta_goal | Write `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/prep/wireframe-spec... |
| `sections/benefits` | Write the offer's benefits from business records in the client's voice, most important first. | Invoke during Step 4 of write-draft-landing-copy (Benefits Section). | yes | campaign_brief_path, audience_path, section spec | Returns complete benefits section copy. |
| `sections/hero` | Write hero section copy and the page title from the Writer brief. | Invoke during Step 4 of write-draft-landing-copy (Hero Section). | yes | campaign_brief_path, audience_path, section_sequence_path | Returns complete hero section copy. |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing landing-page copy edits. | A bounded landing-copy change is requested without rerunning prep or section writing. | yes | landing_copy_path | affected_files |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Output

**Primary deliverable:** `/.spec/workspaces/[workspace]/deliverables/writing/landing-page-copy/[project]/`

```
[project]/
|-- landing-page.md      # Main landing page copy
|-- disclaimer.md        # Disclaimer page copy
|-- privacy-policy.md    # Privacy policy copy
`-- field-mapping.md     # Form field to GHL mapping
```

**Execution log:** `/.spec/workspaces/[workspace]/logs/writing/write-draft-landing-copy/2026-01-22-spring-campaign.md`

---

## Validation Checklist

### Technical
- [ ] Field mapping table complete
- [ ] Legal pages written
- [ ] No placeholder text remains
