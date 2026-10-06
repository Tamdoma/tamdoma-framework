# Implementation Report: wireframe-contradictions

Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Head: `5e10935e0`. Scope scanned: every markdown file under `.claude/skills/arch-create-wireframe/` plus its two verifier scripts and fixtures as behavioral evidence.

## Changed files and reasons

- `.claude/skills/arch-create-wireframe/SKILL.md` — R1 (step headings renumbered to the kit plane: Steps 2/3 headings unnumbered, log step named Step 10), R2 (`Invoke during Step 6` → `Step 5` for `patterns/section-referencing`), R12 (`batch` → `targeted` in Supported partitions), R3 (parallel notes now include pattern-referencing, matching the accepted batch contract).
- `.claude/skills/arch-create-wireframe/subroutines/patterns/section-referencing.md` — R2 second occurrence.
- `.claude/skills/arch-create-wireframe/kit/process-wireframing.md` — R4 (Format block gained `## Omission Waivers`), R5 (Required Content items 2/4 and Format headers renamed to `Pattern Decisions`/`Custom Patterns` per the wireframe-merge writer contract).
- `.claude/skills/arch-create-wireframe/kit/quickref.md` — R11 (library loading now describes `context_loading` injection).
- `.claude/skills/arch-create-wireframe/subroutines/extraction/ia-deliverable.md` — R6 (stale 5-row mapping table replaced with pointer to `kit/contracts.md`).
- `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` — R9 (gate accepts `domain_only`).

No file outside `.claude/skills/arch-create-wireframe/` changed. No test or fixture file changed (all fixes were prose-only; the K4 two-direction proof was not needed). SKILL.md `description:` unchanged.

## Fix commits (one per row, named)

- `5e10935e0` fix(wireframe-row-R3): align parallel notes with batch pattern referencing
- `b27e4edc9` fix(wireframe-row-R1): renumber SKILL.md steps to kit numbering plane
- `8ff3e00f6` fix(wireframe-row-R2): section-referencing invoked during Step 5
- `134ecadf5` fix(wireframe-row-R12): supported partitions list names targeted not batch
- `fc0e636b2` fix(wireframe-row-R4): format block carries required Omission Waivers section
- `b08d2d104` k4-policy(wireframe-row-R5): align Step 8 notes contract with wireframe-merge writer
- `8f95cbd64` fix(wireframe-row-R6): ia-deliverable mapping points at contracts.md authority
- `025558b54` k4-policy(wireframe-row-R9): batch gate accepts domain_only research status
- `b50979ee3` k4-policy(wireframe-row-R11): quickref matches context_loading injection

`k4-tie:` none — no real ties. R3 was repaired by B. R20 remains an outside-skill seed (see Seeds).

## Commands run (base and head)

`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Base = the leaf's starting HEAD.

| Command | Base result | Initial reviewed-head result (`b50979ee3`) |
|---|---|---|
| `bun run hooks:parity` | exit 0, 17 pass | exit 0, 17 pass |
| `bun run contracts:verify` | exit 0 (`contracts: ok`; pre-existing `outputs_written` warn in test-audit-backlink-portfolio) | exit 0, identical |
| `bun run hooks:selftest` | exit 0, 2196 pass / 0 fail (118.58s) | exit 0, 2196 pass / 0 fail (117.99s) |
| `bun run test:section-traceability` | exit 0, all fixtures PASS | exit 0, all fixtures PASS |

Done-criterion greps at head: `Step 6 of arch-create-wireframe`, `Final Step: Write`, `or \`degraded\` (not absent)`, `Section Selection Decisions` (notes context), `` `prep`, `batch` `` — all return nothing under the skill. The surviving `Cross-Template Consistency Check` at wireframe-merge.md:53 is a merge step name, not the notes-format header; not a losing-side occurrence. `git diff --name-only` lists only the six skill files.

## Scan record (done-criterion 1)

Agents: proposer = U1 (`scan-record.md`), blind judge = U2 (`judge-result.md`), accepting second agent = U3 (`second-agent-result.md`). Judge blind score on evidenced rows R1, R2, R3, R4, R6, R12 and R20: **7/7**. Original artifacts remain preserved separately.

Both-side quotations and locations below describe the original text at base `e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Paths are relative to `.claude/skills/arch-create-wireframe/` unless explicitly repo-relative. Inherited incorrect subroutine line references have been corrected against the base files. Evidence records describe the scan; final disposition lines record the accepted outcome, including the B repair of R3. No classification relies on a source timestamp.

### Row R1
- kind: contradiction
- Side A: `SKILL.md:258-270` — "#### Step 2: Detect Scope and Load Libraries" ... "#### Step 3: Execute Wireframing Process" ("Load and follow `kit/process-wireframing.md`")
- Side B: `kit/process-wireframing.md:9` — "This file covers Steps 2-9 of the skill execution; Step 0 (Load Handoff), Step 1 (Input Validation), and Step 10 (Write Execution Log) remain in SKILL.md." plus `kit/process-wireframing.md:13` "## Step 2: Read IA Deliverable" and `kit/process-wireframing.md:321` "[ ] Step 10: Write Execution Log"; SKILL.md:283 labels it "#### Final Step: Write Execution Log", never "Step 10"
- class: true (final adjudicated class)
- evidence: both sides are normative skill docs making incompatible claims about the same numbering plane. process-wireframing.md:9 asserts only Steps 0/1/10 live in SKILL.md, but SKILL.md:258-281 contains Steps 2 and 3, and SKILL.md:283 names the log step "Final Step" not "Step 10". One side is provably wrong regardless of which numbering wins. Repo cite: the files themselves.
- Fixed: commit `b27e4edc9`.

### Row R2
- kind: wrong-fact
- Side A: `SKILL.md:197` — "`patterns/section-referencing` ... Invoke during Step 6 of arch-create-wireframe." and `subroutines/patterns/section-referencing.md:9` — "Invoke during Step 6 of arch-create-wireframe."
- Side B: `kit/process-wireframing.md:131` — "## Step 6: Write Wireframe Files" while pattern referencing is Step 5: `kit/process-wireframing.md:118` "## Step 5: Reference Section Pattern Libraries"
- class: true (final adjudicated class)
- evidence: in the process file, Step 6 is writing wireframe files; referencing patterns is Step 5. The subroutine "when to use" cites the wrong step number. Repo cite: kit/process-wireframing.md:118 vs :131.
- Fixed: commit `8ff3e00f6`.

### Row R3
- kind: contradiction
- Side A: `SKILL.md:127-130` — "parallel_notes: | Research (page-section-intelligence) runs sequentially for all template types - NOT parallelized. Only definition (section-list) is batched per template type. Finalize (wireframe-merge) runs sequentially after all batches complete."
- Side B: `subroutines/prep/compute-template-batches.md:7-8` — "Runs AFTER research completes. Research stays sequential — only definition and pattern steps are parallelized." and :36 — "Only the definition and pattern-referencing steps are parallelized per template type."
- class: true (final adjudicated class)
- evidence: the two in-skill texts already disagree ("Only definition" vs "definition and pattern-referencing"). Deciding evidence outside the skill: `.claude/skills/arch-template-build-batch/SKILL.md:19-20` — "units: template-type: patterns/section-referencing" — the batch worker injects only `patterns/section-referencing` per template-type unit, so "Only definition (section-list) is batched" (Side A) is provably wrong. The second agent accepted Side B for the parent parallel notes. Repo manifest cite.
- Fixed: commit `5e10935e0`.
- Final disposition: Second agent accepted the definition-and-pattern-referencing wording. Fixed at SKILL.md:129 in check.repair; both disputed sides are inside the owned skill. The external batch manifest is corroborating evidence, not a disputed outside side. The prep subroutine already states the accepted side, so no outside edit is needed.

### Row R4
- kind: contradiction
- Side A: `kit/process-wireframing.md:202-208` — "### Required Content ... 5. **Omission Waivers** — Validated consensus omission waivers promoted from `_section-source-map/<wireframe_stem>.yaml`"
- Side B: `kit/process-wireframing.md:210-240` — the "### Format" block for `_wireframe-notes.md` contains sections "Research Evidence", "Section Selection Decisions", "Deviations from Research", "Cross-Template Consistency" and no Omission Waivers section
- class: true (final adjudicated class)
- evidence: internal to one file: item 5 is "Required Content" yet the normative format block that follows omits it. The format block is provably incomplete against the same file's own requirement list. Repo cite: kit/process-wireframing.md:208 vs :212-240.
- Fixed: commit `fc0e636b2`.

### Row R5
- kind: contradiction
- Side A: `kit/process-wireframing.md:202-208` — Required Content list: "1. **Research Evidence** ... 2. **Section Selection Decisions** ... 3. **Deviations** ... 4. **Cross-Template Consistency** — How section naming was kept consistent ... 5. **Omission Waivers** ..."
- Side B: `subroutines/finalize/wireframe-merge.md:64-70` — "Write to `output_path/_wireframe-notes.md` with: 1. **Research Evidence** ... 2. **Pattern Decisions** — Which patterns from the library were used and why 3. **Deviations** ... 4. **Custom Patterns** — Sections created without a library match 5. **Omission Waivers** ..."
- class: true (final adjudicated class)
- evidence: no in-repo arbiter for which content list is normative. contracts.md:106 says wireframe-merge promotes waivers "after finalize/section-traceability clears", supporting merge as writer, but does not adjudicate items 2-4. No evidence — judge.
- Fixed: commit `b08d2d104`.
- Final disposition: Judge picked B; second agent ACCEPT (same-file notes writer contract). Policy decision, commit `b08d2d104`; Pattern Decisions and Custom Patterns now match wireframe-merge.md:67,69. The format replacement is the named replacement the second agent accepted.

### Row R6
- kind: stale-fact
- Side A: `subroutines/extraction/ia-deliverable.md:106-116` — "### Identify Wireframes Needed | Map template types to wireframe files: | CUSTOM (about) | about.md | ... | CUSTOM (contact) | contact.md | LOCATION | location.md | SERVICE | service.md | SERVICE-LOCATION | service-location.md" (5 rows, local-only, no SERVICE-AREA*, no SECONDARY, no national/e-commerce rows)
- Side B: `kit/contracts.md:131-168` — authoritative mapping tables with 8 local rows (incl. "SERVICE-AREA * | service-area.md", "SERVICE-AREA-COMBO * | service-area-combo.md", "SECONDARY | secondary.md"), 8 national rows, 8 e-commerce rows
- class: true (final adjudicated class)
- evidence: kit/process-wireframing.md:81 designates contracts.md "the authoritative template-to-wireframe mapping for the detected scope"; the subroutine table omits rows the authority carries (SERVICE-AREA, SERVICE-AREA-COMBO, SECONDARY, all national/e-commerce rows). Confirmed same-field consumer (the authority designation itself). Also note ia-deliverable runs "during Step 2" (line 63) while the identical activity lives at process Step 3 (process-wireframing.md:79 "## Step 3: Identify Wireframes Needed") — same overlap family as R1.
- Fixed: commit `8f95cbd64`.

### Row R7
- kind: look-alike
- Side A: `kit/contracts.md:46-51` — tier markers "| Must-have | `[consensus]` | ... | Recommended | `[IA-gap]` | ... | Opportunity | `[domain]` | ... | Anti-pattern | `[avoid]` |"
- Side B: `kit/contracts.md:90` — "source_tier: consensus | ia_gap | opportunity | ia_extraction" and `scripts/verify-section-traceability.ts:68` — "const sourceTiers = new Set<string>(['consensus', 'ia_gap', 'opportunity', 'ia_extraction']);"
- class: look-alike (final adjudicated class)
- evidence: contracts.md:53 states markers "are internal annotations for the research/definition process — they do NOT appear in the final wireframe output"; subroutines/definition/section-skeleton.md:50-54 binds each marker tier to its snake_case source_tier. The verifier validates only the sidecar enum. Two vocabularies for two layers; both coexist correctly. Repo cite: verify-section-traceability.ts:68,143-146.
- Final disposition: no file changed.

### Row R8
- kind: contradiction
- Side A: `SKILL.md:117-121` — "produces: - key: wireframes_path output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/[project]/" format: directory"
- Side B: `SKILL.md:149-152` — "routes: ... prep: - prep/compute-template-batches / targeted: - targeted/apply-change"; prep route outputs manifest + batch assignments under `context/architecture/[project]/unit-specs/` (compute-template-batches.md:22-31) and targeted route outputs `affected_files`, neither covered by the single `wireframes_path` produce
- class: unsure (final adjudicated class)
- evidence: no spec found defining whether `produces` must enumerate per-route outputs (`produces` is not consumed by any hook script grepped). No evidence — judge.
- Final disposition: Judge: coexist; second agent retained unsure because no per-route produces-completeness requirement was found. No change.

### Row R9
- kind: contradiction
- Side A: `subroutines/prep/compute-template-batches.md:43-44` — "Verify: - [ ] `_section-research.yaml` exists in the wireframe output directory - [ ] Research status is `complete` or `degraded` (not absent)"; :46 "If `_section-research.yaml` does not exist: `HALT: PHASE_GATE_FAILED`"
- Side B: `subroutines/research/page-section-intelligence.md:297` — "research_status: complete | degraded | domain_only" (enum of produced statuses) and :287 "Source 1 completely fails ... Set `research_status: domain_only`. Proceed with Source 2 ... The key invariant: `_section-research.yaml` is always produced"
- class: true (final adjudicated class)
- evidence: a successfully produced research artifact with `domain_only` exists but is excluded by the gate's accept list; whether `domain_only` should halt batching is a product decision, not provable from repo text. No evidence — judge.
- Fixed: commit `025558b54`.
- Final disposition: Judge picked B; second agent ACCEPT. Policy decision, commit `025558b54`; the batching gate accepts complete, degraded and domain_only.

### Row R10
- kind: contradiction
- Side A: `SKILL.md:73-115` — `inputs.required`/`inputs.optional` declare 13 keys (ia_path, navigation_path, business_type, output_path, business_scope, has_ecommerce, user_goals_path, user_audience_path, industry, niche, max_competitors_per_template, max_total_research_pages, media_path); `business_data_path` is not declared
- Side B: `SKILL.md:243` — "If `business_data_path` is present in handoff inputs, discover relevant business data"; `subroutines/research/page-section-intelligence.md:75` — "`business_data_path` | path | No | Path to `/.spec/shared/business/` for domain knowledge"; SKILL.md:199 lists it among the subroutine's key inputs
- class: unsure (final adjudicated class)
- evidence: `business_data_path` is consumed but never declared as an input key. Sibling skills also consume it via Step 0.5 without declaring it (e.g., arch-create-ia/SKILL.md:255), so the omission may be a house convention rather than an error. No evidence — judge.
- Final disposition: Second agent REJECTED the judge pick: not the same case. business_data_path is a framework handoff input, validated at validate-handoff-schema.ts:1620-1626. No change.

### Row R11
- kind: contradiction
- Side A: `kit/quickref.md:12` — "Default-loaded context. Load `libraries/*` files only when deeper reference is needed."
- Side B: `kit/quickref.md:4-7` — frontmatter "bindings: - path: libraries/section-patterns.md - path: libraries/national-section-patterns.md - path: libraries/ecommerce-section-patterns.md" (all three bound); plus SKILL.md:34-72 `context_loading` targets that bind all three libraries to the `full` target and to 4 of 8 subroutines
- class: true (final adjudicated class)
- evidence: semantics of the `bindings` frontmatter key are not defined in the contract docs grepped; cannot prove whether bindings load eagerly (contradicting "only when deeper reference is needed") or merely advertise. No evidence — judge.
- Fixed: commit `b50979ee3`.
- Final disposition: Judge picked B; second agent ACCEPT. Confirmed live consumer: context-build.ts:224-234 selects the context_loading library list; SKILL.md:34-72 binds full plus four subroutine targets. Policy decision, commit `b50979ee3`.

### Row R12
- kind: wrong-fact
- Side A: `SKILL.md:178` — "Supported partitions: `extraction`, `research`, `definition`, `patterns`, `prep`, `batch`, `finalize`"
- Side B: on-disk subroutine dirs `subroutines/{definition,extraction,finalize,patterns,prep,research,targeted}/`; `targeted` also appears in `routes.targeted` (SKILL.md:151-152) and `context_loading.targets.subroutines` (SKILL.md:68); no `subroutines/batch/` dir exists
- class: true (final adjudicated class)
- evidence: `targeted` is a functioning partition (dir + route + context target + subroutine table row SKILL.md:200) yet absent from the supported list. Repo cite: filesystem listing + SKILL.md:151-152,68,200.
- Fixed: commit `134ecadf5`.

### Row R13
- kind: wrong-fact
- Side A: `subroutines/patterns/section-referencing.md:26-73` — pattern tables use Title-Case display names: "| Split Hero | ... | Centered Hero | ... | Services Grid | ... | Testimonial Cards | ... | CTA Banner | ... | Accordion FAQ |"
- Side B: `libraries/section-patterns.md:9-42` — canonical IDs are kebab-case: "`hero`", "`hero-centered`", "`hero-minimal`", "`services-grid`", "`testimonials`", "`cta-banner`"; the subroutine's own purpose is producing kebab-case IDs (SKILL.md:197 "Pattern assignments per section")
- class: unsure (final adjudicated class)
- evidence: the tables may intentionally present human-facing pattern names separate from IDs, but no text in the file explains the mapping, and "Pattern assignments per section" is ambiguous between the two vocabularies. No evidence — judge.
- Final disposition: Second agent REJECTED the judge pick: not the same case. The pattern tables use display labels, not section identifiers. No change.

### Row R14
- kind: look-alike
- Side A: `subroutines/definition/section-skeleton.md:34` — example list item "7. cta"
- Side B: `kit/process-wireframing.md:156` — example "7. cta-banner"; `libraries/section-patterns.md:41` — "`cta-banner`"; `kit/contracts.md:29`, `kit/quickref.md:53` — examples use `cta-banner`
- class: look-alike (final adjudicated class)
- evidence: `.claude/skills/_shared/constants/section-markers.json` id_examples includes "cta" as a valid id; skeleton.md:42 says "prefer names from the section pattern libraries" (preference, not mandate). Both examples are individually valid IDs. Repo cite: section-markers.json id_examples.
- Final disposition: Second agent REJECTED the judge pick: not the same case. cta is a valid section-marker example and library naming is a preference. No change.

### Row R15
- kind: contradiction
- Side A: `subroutines/finalize/wireframe-merge.md:49-51` — "1. Read manifest — verify no manifest rows are `pending` or `in_progress` 2. Count completed vs failed 3. If any still pending: `HALT: BATCH_INCOMPLETE`"
- Side B: `scripts/verify-section-traceability.ts:115` — "const completedUnits = units.filter((entry) => entry.status === 'complete');" (gate checks only complete units; `failed` rows are skipped by both gate and merge halt)
- class: unsure (final adjudicated class)
- evidence: a manifest row at `failed` produces notes for a partial deliverable silently; whether that is intended partial delivery or a gap cannot be proven from text. No evidence — judge.
- Final disposition: Second agent REJECTED the judge pick: not the same case. Both gates consistently treat failed as terminal. No change.

### Row R16
- kind: stale-fact
- Side A: `kit/process-wireframing.md:310-321` — "PROGRESS: Step [N] of 10 - [Step Name]" followed by an 11-entry checklist that includes "[→] Step 2.5: Research Section Intelligence (IN PROGRESS)" between Step 2 and Step 3
- Side B: `kit/process-wireframing.md:9` — "This file covers Steps 2-9 of the skill execution; Step 0 (Load Handoff), Step 1 (Input Validation), and Step 10 (Write Execution Log) remain in SKILL.md." (a 10-step numbering plane that also carries Step 0.5 in SKILL.md:241)
- class: unsure (final adjudicated class)
- evidence: the tracker lists 11 lines under "of 10" because Step 2.5 is counted; whether the denominator should be 10 or 11 is cosmetic and unprovable. No evidence — judge.
- Final disposition: Second agent REJECTED the judge pick: not the same case. The 11-entry tracker includes Step 2.5 within the ten-number plane, and the real heading collision is R1. No change.

### Row R17
- kind: look-alike
- Side A: `subroutines/prep/compute-template-batches.md:88,91,105` — manifest rows carry "research_path" ("Each manifest row carries ... `research_path` (repo-rooted `_section-research.yaml`)") and manifest top-level requires "`blueprint` ... `output_dir`"
- Side B: `scripts/verify-section-traceability.ts:11-22` — ManifestUnit interface {unit_id, unit_type, path, template_type, wireframe_stem, status} with no research_path/output_dir; `test/section-traceability/fixture-pass/manifest.yaml:1-10` carries no research_path or output_dir
- class: look-alike (final adjudicated class)
- evidence: research_path is consumed by the batch worker's create-mode read list (`.claude/skills/arch-template-build-batch/SKILL.md:22` "create: [research_path]"), not by the traceability gate; fixtures exercise only the gate. Different consumers, both correct. Repo cite: verify-section-traceability.ts:11-22 + fixture manifests.
- Final disposition: Second agent REJECTED the judge pick: not the same case. The verifier has a narrow consumer interface; the batch lane consumes research_path and output_dir. No change.

### Row R18
- kind: look-alike
- Side A: `SKILL.md:135` — "subroutine_path: "arch-template-build-batch""
- Side B: `.claude/skills/arch-template-build-batch/SKILL.md:2,14` — "name: arch-template-build-batch / batch: parent: arch-create-wireframe" (a separate forked worker skill, not a `subroutines/<partition>/<name>` id); `.claude/skills/_template/SKILL.md:133` — "# subroutine_path: "<prefix>-<verb>-batch" # Forked batch skill workers spawn"
- class: look-alike (final adjudicated class)
- evidence: the template documents subroutine_path as the forked batch skill name, matching usage in write-content (write-batch), design-create-mockup (design-variant-batch), etc. The value correctly names the worker skill. Repo cite: _template/SKILL.md:133 and sibling SKILL.md manifests.
- Final disposition: Second agent REJECTED the judge pick: not the same case. subroutine_path correctly names the separate batch worker. Seed-flagged look-alike, no change.

### Row R19
- kind: contradiction
- Side A: `subroutines/extraction/ia-deliverable.md:4-17` — frontmatter "inputs: required: - key: ia_path ... navigation_path ... business_type ... output_path" (4 required inputs)
- Side B: `subroutines/extraction/ia-deliverable.md:67-70` — body Input table "| `ia_path` | string | Yes | ... | `navigation_path` | string | Yes | ..." (2 inputs listed)
- class: unsure (final adjudicated class)
- evidence: frontmatter declares business_type/output_path required while the body table omits them; no rule found stating which surface is authoritative for subroutine inputs (the contract greps describe frontmatter per-skill, not per-subroutine tables). No evidence — judge.
- Final disposition: Judge could not decide; second agent retained unsure. No in-repo arbiter establishes frontmatter versus body-table completeness. No change.

### Row R20
- kind: contradiction
- Side A: `.claude/skills/arch-template-build-batch/SKILL.md:9` — "allowed-tools: [Read, Write, Bash]"
- Side B: `.claude/skills/arch-template-build-batch/SKILL.md:57` — "Never use Bash."
- class: true (final adjudicated class)
- evidence: both sides live outside the scanned folder; direct contradiction between granted tool list and body prohibition. Repo cite: the file itself.
- Final disposition: Both disputed sides are outside the owned skill. Seed only, no file changed.

## Seed candidates (criterion 3)

- R20: `arch-template-build-batch/SKILL.md` `allowed-tools` vs "Never use Bash" — wholly outside this skill.
- (R18 was seed-flagged but classed look-alike; listed for completeness.)

## K11 candidates (unused-looking text, kept)

- `media_path` input declared at SKILL.md:113-115, ia-deliverable.md:46-48, page-section-intelligence.md:47-49; no consumer.
- Navigation-structure extraction output (ia-deliverable.md:110-115,131 at repaired head): no downstream consumer in the skill.
- "Pass 2" term at page-section-intelligence.md:344: only the inline `gapFillers` array exists.
- `subroutines/definition/section-skeleton.md` batch-path reachability: in the parallel path the definition file is never injected (batch units get `patterns/section-referencing`); retained per K11 rule.

## Known limitations

- R20 is a real contradiction with both sides outside the owned skill; deferred as a seed per criterion 3.
- R8, R19 stay unsure — no in-repo arbiter exists for either authority question.
- The scan produced 9 fixed rows and 1 deferred true seed. The brief's approximate count was not a target.

## Unverified criteria

None. All three done-criteria hold with the evidence above.

## B check.repair verification (2026-10-05)

Repaired head: `5e10935e0`. R3 now matches the second agent's accepted wording at SKILL.md:129. F2's complete candidate record above retains all 20 rows and their final classes, both-side evidence and base source locations. The repaired report is a leaf pass artifact, outside the code worktree diff.

Every configured checks command was run at this repaired head with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`:

| Check | Command | Result |
|---|---|---|
| parity | `bun run hooks:parity` | exit 0, 17 pass / 0 fail |
| contracts | `bun run contracts:verify` | exit 0, contracts ok; existing unrelated outputs_written warnings |
| test | `bun run hooks:parity && bun run contracts:verify` | exit 0 |
| test_changed | `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | exit 0 |
| selftest | `bun run hooks:selftest` | exit 0, 2196 pass / 0 fail, 117.49s |
| Section traceability | `bun run test:section-traceability` | exit 0, all fixtures pass |

Full logs are preserved in `implementation/check-repair-logs/` in this leaf. No merge checks were run.

Criterion 1: all 20 candidate records were inspected for both original sides, source locations, final class and each true row's deciding evidence or accepted judge outcome. Criterion 2: the nine in-skill true rows R1, R2, R3, R4, R5, R6, R9, R11 and R12 each have a separate row-named commit. The R3 losing phrase and the earlier losing claims remain absent. Criterion 3: the base-to-head diff still contains only six owned skill markdown files; no outside file, script or fixture changed. R20 remains a seed, and look-alike/unsure rows remain untouched. SKILL.md's description is byte-stable and `git diff --check` passes.
