# Scan Record — arch-create-wireframe (unit U1, leaf wireframe-contradictions)

Scanner: worker agent for brief-1.md. Scope: every markdown/kit file under `.claude/skills/arch-create-wireframe/` plus behavioral evidence from its scripts and fixtures. Quotes are verbatim with file:line. Paths below are repo-relative.

## Rows

### Row R1
- kind: contradiction
- Side A: `SKILL.md:258-270` — "#### Step 2: Detect Scope and Load Libraries" ... "#### Step 3: Execute Wireframing Process" ("Load and follow `kit/process-wireframing.md`")
- Side B: `kit/process-wireframing.md:9` — "This file covers Steps 2-9 of the skill execution; Step 0 (Load Handoff), Step 1 (Input Validation), and Step 10 (Write Execution Log) remain in SKILL.md." plus `kit/process-wireframing.md:13` "## Step 2: Read IA Deliverable" and `kit/process-wireframing.md:321` "[ ] Step 10: Write Execution Log"; SKILL.md:283 labels it "#### Final Step: Write Execution Log", never "Step 10"
- class: true
- evidence: both sides are normative skill docs making incompatible claims about the same numbering plane. process-wireframing.md:9 asserts only Steps 0/1/10 live in SKILL.md, but SKILL.md:258-281 contains Steps 2 and 3, and SKILL.md:283 names the log step "Final Step" not "Step 10". One side is provably wrong regardless of which numbering wins. Repo cite: the files themselves.

### Row R2
- kind: wrong-fact
- Side A: `SKILL.md:197` — "`patterns/section-referencing` ... Invoke during Step 6 of arch-create-wireframe." and `subroutines/patterns/section-referencing.md:9` — "Invoke during Step 6 of arch-create-wireframe."
- Side B: `kit/process-wireframing.md:131` — "## Step 6: Write Wireframe Files" while pattern referencing is Step 5: `kit/process-wireframing.md:118` "## Step 5: Reference Section Pattern Libraries"
- class: true
- evidence: in the process file, Step 6 is writing wireframe files; referencing patterns is Step 5. The subroutine "when to use" cites the wrong step number. Repo cite: kit/process-wireframing.md:118 vs :131.

### Row R3 (seed candidate — changes no file)
- kind: contradiction
- Side A: `SKILL.md:127-130` — "parallel_notes: | Research (page-section-intelligence) runs sequentially for all template types - NOT parallelized. Only definition (section-list) is batched per template type. Finalize (wireframe-merge) runs sequentially after all batches complete."
- Side B: `subroutines/prep/compute-template-batches.md:7-8` — "Runs AFTER research completes. Research stays sequential — only definition and pattern steps are parallelized." and :36 — "Only the definition and pattern-referencing steps are parallelized per template type."
- class: true
- evidence: the two in-skill texts already disagree ("Only definition" vs "definition and pattern-referencing"). Deciding evidence outside the skill: `.claude/skills/arch-template-build-batch/SKILL.md:19-20` — "units: template-type: patterns/section-referencing" — the batch worker injects only `patterns/section-referencing` per template-type unit, so "Only definition (section-list) is batched" (Side A) is provably wrong; Side B is right about patterns but also wrong about definition. Repo code cite.

### Row R4
- kind: contradiction
- Side A: `kit/process-wireframing.md:202-208` — "### Required Content ... 5. **Omission Waivers** — Validated consensus omission waivers promoted from `_section-source-map/<wireframe_stem>.yaml`"
- Side B: `kit/process-wireframing.md:210-240` — the "### Format" block for `_wireframe-notes.md` contains sections "Research Evidence", "Section Selection Decisions", "Deviations from Research", "Cross-Template Consistency" and no Omission Waivers section
- class: true
- evidence: internal to one file: item 5 is "Required Content" yet the normative format block that follows omits it. The format block is provably incomplete against the same file's own requirement list. Repo cite: kit/process-wireframing.md:208 vs :212-240.

### Row R5
- kind: contradiction
- Side A: `kit/process-wireframing.md:202-208` — Required Content list: "1. **Research Evidence** ... 2. **Section Selection Decisions** ... 3. **Deviations** ... 4. **Cross-Template Consistency** — How section naming was kept consistent ... 5. **Omission Waivers** ..."
- Side B: `subroutines/finalize/wireframe-merge.md:133-138` — "Write to `output_path/_wireframe-notes.md` with: 1. **Research Evidence** ... 2. **Pattern Decisions** — Which patterns from the library were used and why 3. **Deviations** ... 4. **Custom Patterns** — Sections created without a library match 5. **Omission Waivers** ..."
- class: unsure
- evidence: no in-repo arbiter for which content list is normative. contracts.md:106 says wireframe-merge promotes waivers "after finalize/section-traceability clears", supporting merge as writer, but does not adjudicate items 2-4. No evidence — judge.

### Row R6
- kind: stale-fact
- Side A: `subroutines/extraction/ia-deliverable.md:204-212` — "### Identify Wireframes Needed | Map template types to wireframe files: | CUSTOM (about) | about.md | ... | CUSTOM (contact) | contact.md | LOCATION | location.md | SERVICE | service.md | SERVICE-LOCATION | service-location.md" (5 rows, local-only, no SERVICE-AREA*, no SECONDARY, no national/e-commerce rows)
- Side B: `kit/contracts.md:131-168` — authoritative mapping tables with 8 local rows (incl. "SERVICE-AREA * | service-area.md", "SERVICE-AREA-COMBO * | service-area-combo.md", "SECONDARY | secondary.md"), 8 national rows, 8 e-commerce rows
- class: true
- evidence: kit/process-wireframing.md:81 designates contracts.md "the authoritative template-to-wireframe mapping for the detected scope"; the subroutine table omits rows the authority carries (SERVICE-AREA, SERVICE-AREA-COMBO, SECONDARY, all national/e-commerce rows). Confirmed same-field consumer (the authority designation itself). Also note ia-deliverable runs "during Step 2" (line 159) while the identical activity lives at process Step 3 (process-wireframing.md:79 "## Step 3: Identify Wireframes Needed") — same overlap family as R1.

### Row R7
- kind: look-alike
- Side A: `kit/contracts.md:46-51` — tier markers "| Must-have | `[consensus]` | ... | Recommended | `[IA-gap]` | ... | Opportunity | `[domain]` | ... | Anti-pattern | `[avoid]` |"
- Side B: `kit/contracts.md:90` — "source_tier: consensus | ia_gap | opportunity | ia_extraction" and `scripts/verify-section-traceability.ts:68` — "const sourceTiers = new Set<string>(['consensus', 'ia_gap', 'opportunity', 'ia_extraction']);"
- class: look-alike
- evidence: contracts.md:53 states markers "are internal annotations for the research/definition process — they do NOT appear in the final wireframe output"; subroutines/definition/section-skeleton.md:50-54 binds each marker tier to its snake_case source_tier. The verifier validates only the sidecar enum. Two vocabularies for two layers; both coexist correctly. Repo cite: verify-section-traceability.ts:68,143-146.

### Row R8
- kind: contradiction
- Side A: `SKILL.md:117-121` — "produces: - key: wireframes_path output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/[project]/" format: directory"
- Side B: `SKILL.md:149-152` — "routes: ... prep: - prep/compute-template-batches / targeted: - targeted/apply-change"; prep route outputs manifest + batch assignments under `context/architecture/[project]/unit-specs/` (compute-template-batches.md:22-31) and targeted route outputs `affected_files`, neither covered by the single `wireframes_path` produce
- class: unsure
- evidence: no spec found defining whether `produces` must enumerate per-route outputs (`produces` is not consumed by any hook script grepped). No evidence — judge.

### Row R9
- kind: contradiction
- Side A: `subroutines/prep/compute-template-batches.md:145-146` — "Verify: - [ ] `_section-research.yaml` exists in the wireframe output directory - [ ] Research status is `complete` or `degraded` (not absent)"; :148 "If `_section-research.yaml` does not exist: `HALT: PHASE_GATE_FAILED`"
- Side B: `subroutines/research/page-section-intelligence.md:297` — "research_status: complete | degraded | domain_only" (enum of produced statuses) and :287 "Source 1 completely fails ... Set `research_status: domain_only`. Proceed with Source 2 ... The key invariant: `_section-research.yaml` is always produced"
- class: unsure
- evidence: a successfully produced research artifact with `domain_only` exists but is excluded by the gate's accept list; whether `domain_only` should halt batching is a product decision, not provable from repo text. No evidence — judge.

### Row R10
- kind: contradiction
- Side A: `SKILL.md:73-115` — `inputs.required`/`inputs.optional` declare 13 keys (ia_path, navigation_path, business_type, output_path, business_scope, has_ecommerce, user_goals_path, user_audience_path, industry, niche, max_competitors_per_template, max_total_research_pages, media_path); `business_data_path` is not declared
- Side B: `SKILL.md:243` — "If `business_data_path` is present in handoff inputs, discover relevant business data"; `subroutines/research/page-section-intelligence.md:75` — "`business_data_path` | path | No | Path to `/.spec/shared/business/` for domain knowledge"; SKILL.md:199 lists it among the subroutine's key inputs
- class: unsure
- evidence: `business_data_path` is consumed but never declared as an input key. Sibling skills also consume it via Step 0.5 without declaring it (e.g., arch-create-ia/SKILL.md:255), so the omission may be a house convention rather than an error. No evidence — judge.

### Row R11
- kind: contradiction
- Side A: `kit/quickref.md:12` — "Default-loaded context. Load `libraries/*` files only when deeper reference is needed."
- Side B: `kit/quickref.md:4-7` — frontmatter "bindings: - path: libraries/section-patterns.md - path: libraries/national-section-patterns.md - path: libraries/ecommerce-section-patterns.md" (all three bound); plus SKILL.md:34-72 `context_loading` targets that bind all three libraries to the `full` target and to 4 of 8 subroutines
- class: unsure
- evidence: semantics of the `bindings` frontmatter key are not defined in the contract docs grepped; cannot prove whether bindings load eagerly (contradicting "only when deeper reference is needed") or merely advertise. No evidence — judge.

### Row R12
- kind: wrong-fact
- Side A: `SKILL.md:178` — "Supported partitions: `extraction`, `research`, `definition`, `patterns`, `prep`, `batch`, `finalize`"
- Side B: on-disk subroutine dirs `subroutines/{definition,extraction,finalize,patterns,prep,research,targeted}/`; `targeted` also appears in `routes.targeted` (SKILL.md:151-152) and `context_loading.targets.subroutines` (SKILL.md:68); no `subroutines/batch/` dir exists
- class: true
- evidence: `targeted` is a functioning partition (dir + route + context target + subroutine table row SKILL.md:200) yet absent from the supported list. Repo cite: filesystem listing + SKILL.md:151-152,68,200.

### Row R13
- kind: wrong-fact
- Side A: `subroutines/patterns/section-referencing.md:26-73` — pattern tables use Title-Case display names: "| Split Hero | ... | Centered Hero | ... | Services Grid | ... | Testimonial Cards | ... | CTA Banner | ... | Accordion FAQ |"
- Side B: `libraries/section-patterns.md:9-42` — canonical IDs are kebab-case: "`hero`", "`hero-centered`", "`hero-minimal`", "`services-grid`", "`testimonials`", "`cta-banner`"; the subroutine's own purpose is producing kebab-case IDs (SKILL.md:197 "Pattern assignments per section")
- class: unsure
- evidence: the tables may intentionally present human-facing pattern names separate from IDs, but no text in the file explains the mapping, and "Pattern assignments per section" is ambiguous between the two vocabularies. No evidence — judge.

### Row R14
- kind: look-alike
- Side A: `subroutines/definition/section-skeleton.md:34` — example list item "7. cta"
- Side B: `kit/process-wireframing.md:156` — example "7. cta-banner"; `libraries/section-patterns.md:41` — "`cta-banner`"; `kit/contracts.md:29`, `kit/quickref.md:53` — examples use `cta-banner`
- class: look-alike
- evidence: `.claude/skills/_shared/constants/section-markers.json` id_examples includes "cta" as a valid id; skeleton.md:42 says "prefer names from the section pattern libraries" (preference, not mandate). Both examples are individually valid IDs. Repo cite: section-markers.json id_examples.

### Row R15
- kind: contradiction
- Side A: `subroutines/finalize/wireframe-merge.md:117-119` — "1. Read manifest — verify no manifest rows are `pending` or `in_progress` 2. Count completed vs failed 3. If any still pending: `HALT: BATCH_INCOMPLETE`"
- Side B: `scripts/verify-section-traceability.ts:115` — "const completedUnits = units.filter((entry) => entry.status === 'complete');" (gate checks only complete units; `failed` rows are skipped by both gate and merge halt)
- class: unsure
- evidence: a manifest row at `failed` produces notes for a partial deliverable silently; whether that is intended partial delivery or a gap cannot be proven from text. No evidence — judge.

### Row R16
- kind: stale-fact
- Side A: `kit/process-wireframing.md:310-321` — "PROGRESS: Step [N] of 10 - [Step Name]" followed by an 11-entry checklist that includes "[→] Step 2.5: Research Section Intelligence (IN PROGRESS)" between Step 2 and Step 3
- Side B: `kit/process-wireframing.md:9` — "This file covers Steps 2-9 of the skill execution; Step 0 (Load Handoff), Step 1 (Input Validation), and Step 10 (Write Execution Log) remain in SKILL.md." (a 10-step numbering plane that also carries Step 0.5 in SKILL.md:241)
- class: unsure
- evidence: the tracker lists 11 lines under "of 10" because Step 2.5 is counted; whether the denominator should be 10 or 11 is cosmetic and unprovable. No evidence — judge.

### Row R17
- kind: look-alike
- Side A: `subroutines/prep/compute-template-batches.md:190,203,207` — manifest rows carry "research_path" ("Each manifest row carries ... `research_path` (repo-rooted `_section-research.yaml`)") and manifest top-level requires "`blueprint` ... `output_dir`"
- Side B: `scripts/verify-section-traceability.ts:11-22` — ManifestUnit interface {unit_id, unit_type, path, template_type, wireframe_stem, status} with no research_path/output_dir; `test/section-traceability/fixture-pass/manifest.yaml:1-10` carries no research_path or output_dir
- class: look-alike
- evidence: research_path is consumed by the batch worker's create-mode read list (`.claude/skills/arch-template-build-batch/SKILL.md:22` "create: [research_path]"), not by the traceability gate; fixtures exercise only the gate. Different consumers, both correct. Repo cite: verify-section-traceability.ts:11-22 + fixture manifests.

### Row R18 (seed candidate — changes no file)
- kind: look-alike
- Side A: `SKILL.md:135` — "subroutine_path: "arch-template-build-batch""
- Side B: `.claude/skills/arch-template-build-batch/SKILL.md:2,14` — "name: arch-template-build-batch / batch: parent: arch-create-wireframe" (a separate forked worker skill, not a `subroutines/<partition>/<name>` id); `.claude/skills/_template/SKILL.md:133` — "# subroutine_path: "<prefix>-<verb>-batch" # Forked batch skill workers spawn"
- class: look-alike
- evidence: the template documents subroutine_path as the forked batch skill name, matching usage in write-content (write-batch), design-create-mockup (design-variant-batch), etc. The value correctly names the worker skill. Repo cite: _template/SKILL.md:133 and sibling SKILL.md manifests.

### Row R19
- kind: contradiction
- Side A: `subroutines/extraction/ia-deliverable.md:100-113` — frontmatter "inputs: required: - key: ia_path ... navigation_path ... business_type ... output_path" (4 required inputs)
- Side B: `subroutines/extraction/ia-deliverable.md:163-166` — body Input table "| `ia_path` | string | Yes | ... | `navigation_path` | string | Yes | ..." (2 inputs listed)
- class: unsure
- evidence: frontmatter declares business_type/output_path required while the body table omits them; no rule found stating which surface is authoritative for subroutine inputs (the contract greps describe frontmatter per-skill, not per-subroutine tables). No evidence — judge.

### Row R20 (seed candidate — changes no file)
- kind: contradiction
- Side A: `.claude/skills/arch-template-build-batch/SKILL.md:9` — "allowed-tools: [Read, Write, Bash]"
- Side B: `.claude/skills/arch-template-build-batch/SKILL.md:57` — "Never use Bash."
- class: true
- evidence: both sides live outside the scanned folder; direct contradiction between granted tool list and body prohibition. Repo cite: the file itself.

## K11 candidates (unused-looking text)

- `media_path` input declarations: SKILL.md:113-115 ("Path to user-provided photos directory (informational only - wireframes no longer annotate photo slots)"), subroutines/extraction/ia-deliverable.md:46-48, subroutines/research/page-section-intelligence.md:47-49. `grep -rn 'media_path' .claude/skills/arch-create-wireframe/` returns only the three declarations; no text consumes the value.
- Navigation extraction output: subroutines/extraction/ia-deliverable.md:214-219 ("### Extract Navigation Structure ... Primary nav items / Dropdown structure / CTA placement") and output line 235 ("- Navigation structure"). No downstream file in the skill consumes a navigation-structure return value.
- "Pass 2 structural gap-fill" checklist item: subroutines/research/page-section-intelligence.md:344. No "Pass 2" is defined anywhere in the skill; the pass concept exists only as the `gapFillers` array in the inline script.
- `subroutines/definition/section-skeleton.md`: reachable only via the `default` route ordering (SKILL.md:144); the batch worker injects `patterns/section-referencing` per unit, so in the parallel path the definition subroutine file is never injected — candidate for review, not confirmed dead.
