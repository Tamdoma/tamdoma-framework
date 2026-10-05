# Judge Packet — arch-create-wireframe candidate rows (unit U1)

Each row quotes both sides verbatim. Judge whether one side is wrong, both coexist correctly, or evidence is insufficient.

### Row R1
- `SKILL.md:258-270` — "#### Step 2: Detect Scope and Load Libraries" ... "#### Step 3: Execute Wireframing Process" ("Load and follow `kit/process-wireframing.md`")
- `kit/process-wireframing.md:9` — "This file covers Steps 2-9 of the skill execution; Step 0 (Load Handoff), Step 1 (Input Validation), and Step 10 (Write Execution Log) remain in SKILL.md."; `kit/process-wireframing.md:13` — "## Step 2: Read IA Deliverable"; `kit/process-wireframing.md:321` — "[ ] Step 10: Write Execution Log"; `SKILL.md:283` — "#### Final Step: Write Execution Log"

### Row R2
- `SKILL.md:197` — "`patterns/section-referencing` ... Invoke during Step 6 of arch-create-wireframe."; `subroutines/patterns/section-referencing.md:9` — "Invoke during Step 6 of arch-create-wireframe."
- `kit/process-wireframing.md:131` — "## Step 6: Write Wireframe Files"; `kit/process-wireframing.md:118` — "## Step 5: Reference Section Pattern Libraries"

### Row R3
- `SKILL.md:127-130` — "parallel_notes: | Research (page-section-intelligence) runs sequentially for all template types - NOT parallelized. Only definition (section-list) is batched per template type. Finalize (wireframe-merge) runs sequentially after all batches complete."
- `subroutines/prep/compute-template-batches.md:7-8` — "Runs AFTER research completes. Research stays sequential — only definition and pattern steps are parallelized."; :36 — "Only the definition and pattern-referencing steps are parallelized per template type."; `.claude/skills/arch-template-build-batch/SKILL.md:19-20` — "units: template-type: patterns/section-referencing"

### Row R4
- `kit/process-wireframing.md:202-208` — "### Required Content ... 5. **Omission Waivers** — Validated consensus omission waivers promoted from `_section-source-map/<wireframe_stem>.yaml`"
- `kit/process-wireframing.md:210-240` — "### Format" block for `_wireframe-notes.md` containing "Research Evidence", "Section Selection Decisions", "Deviations from Research", "Cross-Template Consistency" and no Omission Waivers section

### Row R5
- `kit/process-wireframing.md:202-208` — "1. **Research Evidence** ... 2. **Section Selection Decisions** ... 3. **Deviations** ... 4. **Cross-Template Consistency** — How section naming was kept consistent ... 5. **Omission Waivers** ..."
- `subroutines/finalize/wireframe-merge.md:133-138` — "Write to `output_path/_wireframe-notes.md` with: 1. **Research Evidence** ... 2. **Pattern Decisions** — Which patterns from the library were used and why 3. **Deviations** ... 4. **Custom Patterns** — Sections created without a library match 5. **Omission Waivers** ..."

### Row R6
- `subroutines/extraction/ia-deliverable.md:204-212` — "### Identify Wireframes Needed | Map template types to wireframe files: | CUSTOM (about) | `about.md` | ... | CUSTOM (contact) | `contact.md` | LOCATION | `location.md` | SERVICE | `service.md` | SERVICE-LOCATION | `service-location.md`" (5 rows)
- `kit/contracts.md:131-168` — mapping tables: 8 local rows including "| SERVICE-AREA * | `service-area.md` |", "| SERVICE-AREA-COMBO * | `service-area-combo.md` |", "| SECONDARY | `secondary.md` |", plus 8 national and 8 e-commerce rows; `kit/process-wireframing.md:81` — "Reference `kit/contracts.md` for the authoritative template-to-wireframe mapping for the detected scope"; `subroutines/extraction/ia-deliverable.md:159` — "Invoke during Step 2 of arch-create-wireframe."; `kit/process-wireframing.md:79` — "## Step 3: Identify Wireframes Needed"

### Row R7
- `kit/contracts.md:46-51` — "| Must-have | `[consensus]` | ... | Recommended | `[IA-gap]` | ... | Opportunity | `[domain]` | ... | Anti-pattern | `[avoid]` |"; :53 — "Tier markers are internal annotations for the research/definition process — they do NOT appear in the final wireframe output."
- `kit/contracts.md:90` — "source_tier: consensus | ia_gap | opportunity | ia_extraction"; `scripts/verify-section-traceability.ts:68` — "const sourceTiers = new Set<string>(['consensus', 'ia_gap', 'opportunity', 'ia_extraction']);"; `subroutines/definition/section-skeleton.md:50-54` — tier-to-source_tier binding table ending "| **Anti-pattern** | Exclude from the list, or justify inclusion with rationale | Not valid as an emitted section source |"

### Row R8
- `SKILL.md:117-121` — "produces: - key: wireframes_path output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/[project]/" format: directory"
- `SKILL.md:149-152` — "prep: - prep/compute-template-batches / targeted: - targeted/apply-change"; `subroutines/prep/compute-template-batches.md:22-31` — outputs_written manifest + `_batch-assignments.yaml` under `context/architecture/[project]/unit-specs/`; `subroutines/targeted/apply-change.md:248-251` — "outputs: - key: affected_files type: array"

### Row R9
- `subroutines/prep/compute-template-batches.md:145-148` — "Verify: - [ ] `_section-research.yaml` exists in the wireframe output directory - [ ] Research status is `complete` or `degraded` (not absent)" / "If `_section-research.yaml` does not exist: `HALT: PHASE_GATE_FAILED`"
- `subroutines/research/page-section-intelligence.md:297` — "research_status: complete | degraded | domain_only"; :287 — "Source 1 completely fails (no competitor data): Set `research_status: domain_only`"; :290 — "The key invariant: `_section-research.yaml` is always produced, even if research is degraded."

### Row R10
- `SKILL.md:73-115` — inputs block declares ia_path, navigation_path, business_type, output_path, business_scope, has_ecommerce, user_goals_path, user_audience_path, industry, niche, max_competitors_per_template, max_total_research_pages, media_path; no `business_data_path` key
- `SKILL.md:243` — "If `business_data_path` is present in handoff inputs, discover relevant business data"; `subroutines/research/page-section-intelligence.md:75` — "| `business_data_path` | path | No | Path to `/.spec/shared/business/` for domain knowledge |"; `SKILL.md:199` — key inputs list includes `business_data_path`

### Row R11
- `kit/quickref.md:12` — "Default-loaded context. Load `libraries/*` files only when deeper reference is needed."
- `kit/quickref.md:4-7` — "bindings: - path: libraries/section-patterns.md - path: libraries/national-section-patterns.md - path: libraries/ecommerce-section-patterns.md"; `SKILL.md:39-72` — `context_loading.targets.full` and four subroutine targets each bind all three libraries

### Row R12
- `SKILL.md:178` — "Supported partitions: `extraction`, `research`, `definition`, `patterns`, `prep`, `batch`, `finalize`"
- On-disk: `subroutines/{definition,extraction,finalize,patterns,prep,research,targeted}/`; `SKILL.md:151-152` — "targeted: - targeted/apply-change"; `SKILL.md:200` — "`targeted/apply-change`" subroutine table row; no `subroutines/batch/` directory

### Row R13
- `subroutines/patterns/section-referencing.md:26-73` — "| Split Hero | Image on one side, text on other | ... | Services Grid | ... | Testimonial Cards | ... | CTA Banner | ... | Accordion FAQ |"
- `libraries/section-patterns.md:9-42` — "`hero`", "`hero-centered`", "`hero-minimal`", "`services-grid`", "`testimonials`", "`cta-banner`"; `SKILL.md:197` — key outputs "Returns: - Pattern assignments per section"

### Row R14
- `subroutines/definition/section-skeleton.md:34` — "7. cta"
- `kit/process-wireframing.md:156` — "7. cta-banner"; `libraries/section-patterns.md:41` — "`cta-banner`"; `kit/contracts.md:29` — "(e.g., `hero`, `service-intro`, `faq`, `testimonials`, `cta-banner`)"; `section-skeleton.md:42` — "**Match library names** — prefer names from the section pattern libraries when applicable"

### Row R15
- `subroutines/finalize/wireframe-merge.md:117-119` — "1. Read manifest — verify no manifest rows are `pending` or `in_progress` 2. Count completed vs failed 3. If any still pending: `HALT: BATCH_INCOMPLETE`"
- `scripts/verify-section-traceability.ts:115` — "const completedUnits = units.filter((entry) => entry.status === 'complete');"; :17 — "status: 'pending' | 'in_progress' | 'complete' | 'failed'"

### Row R16
- `kit/process-wireframing.md:310-321` — "PROGRESS: Step [N] of 10 - [Step Name]" plus checklist lines "[✓] Step 1 ... [✓] Step 2 ... [→] Step 2.5: Research Section Intelligence (IN PROGRESS) [ ] Step 3 ... [ ] Step 10: Write Execution Log" (11 entries)
- `kit/process-wireframing.md:9` — "This file covers Steps 2-9 of the skill execution; Step 0 (Load Handoff), Step 1 (Input Validation), and Step 10 (Write Execution Log) remain in SKILL.md."; `SKILL.md:241` — "#### Step 0.5: Business Data Discovery"

### Row R17
- `subroutines/prep/compute-template-batches.md:190` — "Each manifest row carries `unit_id` (the template type name), `unit_type: template-type`, `path` ..., `template_type` ..., `wireframe_stem` ..., and `research_path` (repo-rooted `_section-research.yaml`)"; :207 — "`blueprint` is the top-level key ... `output_dir` is the repo-rooted output directory ... required"
- `scripts/verify-section-traceability.ts:11-22` — "interface ManifestUnit { unit_id ... unit_type ... path ... template_type ... wireframe_stem ... status ... }" / "interface Manifest { units: ManifestUnit[]; }"; `test/section-traceability/fixture-pass/manifest.yaml:1-10` — manifest rows with no research_path or output_dir

### Row R18
- `SKILL.md:135` — "subroutine_path: "arch-template-build-batch""
- `.claude/skills/arch-template-build-batch/SKILL.md:2` — "name: arch-template-build-batch"; :14 — "batch: parent: arch-create-wireframe"; `.claude/skills/_template/SKILL.md:133` — "# subroutine_path: "<prefix>-<verb>-batch" # Forked batch skill workers spawn"

### Row R19
- `subroutines/extraction/ia-deliverable.md:100-113` — "inputs: required: - key: ia_path ... - key: navigation_path ... - key: business_type ... - key: output_path"
- `subroutines/extraction/ia-deliverable.md:163-166` — "| Input | Type | Required | Description | ... | `ia_path` | string | Yes | Path to architecture.md | | `navigation_path` | string | Yes | Path to navigation.md |"

### Row R20
- `.claude/skills/arch-template-build-batch/SKILL.md:9` — "allowed-tools: [Read, Write, Bash]"
- `.claude/skills/arch-template-build-batch/SKILL.md:57` — "Never use Bash."
