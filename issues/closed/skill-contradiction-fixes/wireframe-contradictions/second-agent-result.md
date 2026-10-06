# Second-Agent Adjudication — arch-create-wireframe (unit U3, leaf wireframe-contradictions)

Adjudicator: worker agent for brief-3.md. Inputs: scan-record.md (U1 classes + evidence), judge-result.md (U2 blind picks). No worktree file touched.

## 1. Evidenced rows (judge pick vs evidence winner)

| Row | Judge | Evidence winner | Verdict | Winning edit for the fix wave |
|-----|-------|-----------------|---------|-------------------------------|
| R1 | B | B | ACCEPT | `SKILL.md` headings conform to the kit numbering plane: drop the colliding numbers from "Step 2: Detect Scope and Load Libraries" (SKILL.md:258) and "Step 3: Execute Wireframing Process" (SKILL.md:268) — rename them unnumbered — and rename "Final Step: Write Execution Log" (SKILL.md:283) to "Step 10: Write Execution Log" so kit/process-wireframing.md:9's "Steps 0, 1 and 10 remain in SKILL.md" is true. |
| R2 | B | B | ACCEPT | "Invoke during Step 6 of arch-create-wireframe" → "Step 5" at SKILL.md:197 (subroutine table row for `patterns/section-referencing`) and subroutines/patterns/section-referencing.md:9. Process Step 5 is "Reference Section Pattern Libraries"; Step 6 is "Write Wireframe Files". |
| R3 | B | B | ACCEPT | SKILL.md:129 "Only definition (section-list) is batched per template type." → "Definition and pattern-referencing are batched per template type (unit `template-type` → `patterns/section-referencing`)." Decider: arch-template-build-batch/SKILL.md `units: template-type: patterns/section-referencing`. |
| R4 | A | A | ACCEPT | Add an "## Omission Waivers" section to the Step 8 "### Format" block in kit/process-wireframing.md (:212-240) so the format carries Required Content item 5 (waiver lines of the form `[template_type] > [section_id]: [reason]`). |
| R6 | B | B | ACCEPT | Replace the stale 5-row mapping table in subroutines/extraction/ia-deliverable.md:204-212 ("Identify Wireframes Needed") with a pointer to kit/contracts.md's scope tables — the in-repo authority designated at process-wireframing.md:81 ("the authoritative template-to-wireframe mapping for the detected scope"). |
| R12 | B | B | ACCEPT | SKILL.md:178 → "Supported partitions: `extraction`, `research`, `definition`, `patterns`, `prep`, `targeted`, `finalize`" — no `subroutines/batch/` dir exists; `targeted/` exists with route (SKILL.md:151) and context target (SKILL.md:68). |
| R20 | B | B | ACCEPT | arch-template-build-batch/SKILL.md:9 `allowed-tools: [Read, Write, Bash]` → `[Read, Write]`. Template rule _template/SKILL.md:139-141 assigns [Read, Write] to writer batch skills; the body's "Never use Bash" (SKILL.md:57) wins over the frontmatter grant. |

## 2. No-evidence rows — adjudication of the judge's pick

| Row | Judge | Verdict | Reason / disposition |
|-----|-------|---------|----------------------|
| R5 | B | ACCEPT (`k4-policy:`) | Two files claim the required content of one file; wireframe-merge.md is the single writer ("Writes _wireframe-notes.md once in single-writer context", description + contracts.md waiver contract). Edit: rewrite kit/process-wireframing.md Step 8 Required Content items 2-4 to wireframe-merge.md:133-138's list — item 2 "Pattern Decisions", item 4 "Custom Patterns" — and rename the Format headers "## Section Selection Decisions" → "## Pattern Decisions" and "## Cross-Template Consistency" → "## Custom Patterns" (Omission Waivers added by R4's fix). |
| R8 | coexist | Stays unsure (changes nothing) | Verified: validate-write-lane-reachability.ts checks only declared `produces[]` patterns (materialization/reachability); no completeness rule requiring per-route or internal artifacts. `unit_execution` already declares manifest/assignments paths separately. No deciding evidence found. |
| R9 | B | ACCEPT (`k4-policy:`) | `research_status` enum is `complete | degraded | domain_only` (page-section-intelligence.md:297) and the artifact is always produced; the gate's own text already says "(not absent)". Edit: compute-template-batches.md:146 "Research status is `complete` or `degraded` (not absent)" → "`complete`, `degraded`, or `domain_only` (not absent)". |
| R10 | B | REJECT — not the same case | Consumption ≠ declaration requirement. `business_data_path` is a framework input: validate-handoff-schema.ts:1620-1626 validates it at handoff level ("framework input — always present", per blueprints/national-brand-website.md:795), and sibling arch-create-ia consumes it identically undeclared (SKILL.md:255). Omission is house convention, not a defect. Stays unsure. |
| R11 | B | ACCEPT (`k4-policy:`) | Verified: context-build.ts injects libraries eagerly for each routed subroutine target (4 of 8 targets + `full` bind all three); quickref's `bindings` frontmatter has no consumer (grep: only blueprint bindings + producer-consumer bindings exist). Edit: kit/quickref.md:12 "Load `libraries/*` files only when deeper reference is needed." → e.g. "Libraries are injected by `context_loading` for the definition, patterns, merge, and targeted targets and for `full`; no manual loading." |
| R13 | B | REJECT — not the same case | The pattern tables are a display-label vocabulary — "Story Section", "Values List", "Grid FAQ", "Review Aggregate" have no library ID at all — not the kebab-case section-ID vocabulary contracts.md/libraries govern. The subroutine returns pattern assignments, not section IDs; the consuming batch worker already has the canonical library injected. No rule requires pattern names to equal section IDs. Stays unsure. |
| R15 | A | REJECT — not the same case | Judge's own reason concludes consistency: merge gates on pending/in_progress residue, the traceability gate filters `status === 'complete'`; both treat `failed` as terminal. Different artifacts, no incompatibility. Stays unsure; nothing to fix. |
| R16 | B | REJECT — not the same case | The 11-entry tracker (Steps 1-10 incl. 2.5) and the coverage statement (Steps 2-9 + 0/1/10 in SKILL.md) are internally consistent under the kit numbering plane. The actual SKILL.md numbering collision is already captured by R1. Stays unsure; nothing to fix. |
| R19 | cannot decide | Stays unsure | Re-read found no deciding arbiter: neither the frontmatter inputs block nor the body Input table self-declares authority, and no contract names a winner for subroutine input surfaces. |

## 3. Look-alike rows — reclassification verdicts

| Row | Judge | Verdict | Reason |
|-----|-------|---------|--------|
| R7 | coexist | Stays look-alike | Judge agrees with proposer: tier markers are internal annotations (contracts.md:53), `source_tier` is the emitted sidecar enum (verify-section-traceability.ts:68). Two layers, both correct. |
| R14 | B | REJECT — not the same case | `cta` is a valid ID per _shared/constants/section-markers.json `id_examples`; skeleton.md's "match library names" is a preference ("prefer"), evidence the proposer already weighed. Judge's contract-over-example pick adds no new decisive evidence. Stays look-alike. |
| R17 | A | REJECT — not the same case | Judge's own reason affirms coexistence: the traceability script's ManifestUnit is a narrow consumer interface, not the manifest authority — `research_path` is consumed by the worker's `batch.reads` list and section-referencing's input contract; `output_dir` by batch-lane.ts:77-79. Different consumers, both correct. Stays look-alike. |
| R18 | A | REJECT — not the same case | Judge's own reason describes coexistence ("same value, two phrasings"): `subroutine_path: arch-template-build-batch` correctly names the worker skill per _template/SKILL.md:133 convention. Nothing incompatible; stays look-alike. |

## 4. Stale-fact rows (criterion 4)

- R6: no dated outside source needed — confirmed the in-repo authority designation at process-wireframing.md:81 decides it (contracts.md is authoritative). Re-read of contracts.md:131-168 vs ia-deliverable.md:204-212 confirmed the quote.
- R16: no dated outside source needed; decided by in-repo re-read of process-wireframing.md:9 and :310-321. Disposition: not fixed (R16 stays unsure — see §2).

## 5. Judge blind score (evidenced rows)

Evidenced rows R1, R2, R3, R4, R6, R12, R20 — judge picks B, B, B, A, B, B, B; all match the evidence winner. **Score: 7/7.**

## 6. Final true-row list (fix wave)

- `fix:` R1 — SKILL.md step headings renumbered to the kit plane (Steps 2/3 unnumbered, log step = Step 10)
- `fix:` R2 — "Step 6" → "Step 5" at SKILL.md:197 and section-referencing.md:9
- `fix:` R3 — parallel_notes "Only definition batched" → definition + pattern-referencing batched
- `fix:` R4 — add "## Omission Waivers" to Step 8 Format block
- `fix:` R6 — replace stale mapping table in ia-deliverable.md with pointer to contracts.md
- `fix:` R12 — "Supported partitions" line: `batch` → `targeted`
- `fix:` R20 — arch-template-build-batch allowed-tools drops Bash
- `k4-policy:` R5 — Step 8 Required Content/Format aligned to wireframe-merge writer contract
- `k4-policy:` R9 — phase gate accepts `domain_only`
- `k4-policy:` R11 — quickref library-loading sentence rewritten to match context_loading
- `k4-tie:` none (no real ties)

Non-true: R5... no — non-true rows: R7, R8, R10, R13, R14, R15, R16, R17, R18, R19 (unsure or look-alike; no fix commit).

## 7. Verification

- `git status --short` — clean (no worktree file created/edited/deleted).
- `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity && bun run contracts:verify` — exit 0 ("contracts: ok"; pre-existing unrelated outputs_written warnings only).

## 8. Done-when, evidence and report

Changed files and reasons: `issues/open/skill-contradiction-fixes/wireframe-contradictions/second-agent-result.md` — adjudication artifact for U3 (leaf folder, registered checkout; nothing in the worktree).
Tests run: `git status --short` clean; `hooks:parity` + `contracts:verify` with AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 → exit 0.
Known limitations: R19 stays unsure (no deciding arbiter found in-repo); R8 stays unsure (no completeness rule found). R5/R4 fixes land in the same Step 8 block of kit/process-wireframing.md and should ship in one edit.
Unverified criteria: none.
