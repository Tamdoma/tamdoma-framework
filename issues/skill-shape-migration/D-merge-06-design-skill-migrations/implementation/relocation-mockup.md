# Mockup Relocation Table

| Current obligation | Keep in SKILL.md | Move to subroutine/library/kit | Verification |
|---|---|---|---|
| Design Thinking | no | `libraries/aesthetic-doctrine.md` | Anchor: `Before coding, understand the context and commit to a BOLD aesthetic direction:`; `grep -F` pass. |
| Frontend Aesthetics Guidelines | no | `libraries/aesthetic-doctrine.md` | Anchor: `Focus on:`; `grep -F` pass. |
| HTML Format | no | `libraries/variant-html-template.md` | Anchor: `Each variant HTML file follows this structure:`; `grep -F` pass. |
| Three-Phase Parallel Flow | no | `kit/orchestration.md` | Anchor: `Phase 1: PREP (1 agent)`; `grep -F` pass. Orchestrator-spawn prose was moved out of the leaf-static page phase subroutine; `phases/whole-skill-page-mockups.md` now executes inline. |
| Page Mockups Mode inline procedure | no | `subroutines/phases/whole-skill-page-mockups.md` | Anchors: `### Step 1: Validate Locked-Aesthetic Inputs (BLOCKING)`, `### Step 6: Write _page-assignments.yaml`, `### Step 7: Compose Each Page HTML`, `### Step 9: Write _page-mockup-notes.md`; `grep -F` pass for each destination anchor. |
| Step 0 Load Handoff gate | no | `subroutines/phases/whole-skill-homepage-variants.md`, `subroutines/phases/whole-skill-page-mockups.md`, existing prep/build/finalize subroutines | Anchor: `HALT: MISSING_INPUT: [handoff_path]`; `grep -F` pass. |
| Step 1 Input Validation gate | no | `subroutines/phases/whole-skill-homepage-variants.md`, existing prep/build subroutines | Anchor: `Return immediately: "HALT: MISSING_INPUT: [list of missing]"`; `grep -F` pass. |
| All-token injection rule | no | `subroutines/phases/whole-skill-homepage-variants.md`, `subroutines/build/variant-builder.md`, `subroutines/build/page-builder.md` | Anchor: `**CRITICAL: Inject ALL received tokens into the Tailwind config. Do NOT hardcode a subset.**`; `grep -F` pass. |
| Industry research checks | no | `subroutines/phases/whole-skill-homepage-variants.md`, `subroutines/prep/variant-planner.md`, `subroutines/research/industry-trends.md` | Anchor: `Mandatory WebSearch`; `grep -F` pass. |
| Per-Variant Validation | no | `subroutines/build/variant-builder.md`, `subroutines/finalize/variant-assembler.md`, `kit/contracts.md` | Anchor: `Run the **Per-Variant Validation Checklist**`; `grep -F` pass. |
| Paragraph Census | no | `subroutines/build/variant-builder.md`, `subroutines/build/page-builder.md`, `subroutines/finalize/variant-assembler.md` | Anchor: `CONTENT_CENSUS_FAILED`; `grep -F` pass. |
| Photo Treatment Deliverable | no | `subroutines/finalize/variant-assembler.md` | Anchor: `_photo-treatments.yaml`; `grep -F` pass. |
| Photo Path Resolution containment | no | `subroutines/build/variant-builder.md`, `subroutines/build/page-builder.md`, `subroutines/finalize/variant-assembler.md` | Anchor: `Photo Path Resolution (MANDATORY)`; `grep -F` pass. |
| Output structure: variant HTML files | no | `subroutines/phases/whole-skill-homepage-variants.md`, `subroutines/finalize/variant-assembler.md`, `kit/quickref.md` | Anchor: `variant-NN-[style-name].html`; `grep -F` pass. Homepage phase also preserves validation anchors `### Per-Variant Validation`, `### Photo Treatment Deliverable (when \`media_path\` present)`, and `### Photo Path Resolution (when \`media_path\` present)`. |
| Output structure: `_variant-notes.md` | no | `subroutines/phases/whole-skill-homepage-variants.md`, `subroutines/finalize/variant-assembler.md` | Anchor: `_variant-notes.md`; `grep -F` pass. |
| Output structure: `_mockup-notes.md` | no | `subroutines/phases/whole-skill-homepage-variants.md`, `subroutines/finalize/variant-assembler.md` | Anchor: `_mockup-notes.md`; `grep -F` pass. |
| Output structure: `_photo-treatments.yaml` | no | `subroutines/finalize/variant-assembler.md` | Anchor: `_photo-treatments.yaml`; `grep -F` pass. |
| `INVALID_HANDOFF: subroutine required` | no | removed; Direct Mode now routes through whole-skill phase subroutines | `rg` pass: zero hits in both target skill trees. |
| `subroutine_inputs:` manifest block | no | relocated into subroutine body input frontmatter/tables | `rg` pass: zero hits in both target skill trees. |
