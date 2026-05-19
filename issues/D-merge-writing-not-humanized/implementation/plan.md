# Implementation Plan: Bind humanizer-contract to write-content's draft-time contract

## Inherited Intent Snapshot

- **Requested change:** Bind `_shared/libraries/humanizer-contract/INDEX.md` and a new local reconciliation library as co-equal write-time contracts inside `.claude/skills/write-content/` alongside the existing `libraries/seo-conversion-blueprint.md`, so the writer drafts under both contracts simultaneously instead of treating humanization as post-hoc cleanup.
- **Execution outcome sought:** One atomic commit lands the six file groups in dependency order — reconciliation library, principles, SKILL.md, all 16 unit subroutines, batch-writer, reference-index — with `bun run hooks:verify` green before and after. A subsequent `write-content` execution emits draft content that is both SEO-blueprint compliant AND humanizer-contract compliant on the first pass.
- **Why this implementation matters now:** The structural gap is in framework files that load at `Task` spawn time. Until those files are edited, every future `write-content` execution will continue producing SEO-compliant, AI-tells-dense content that requires an injected mini-blueprint humanize pass to ship.
- **Constraints and exclusions:** Do not weaken any SEO blueprint contract. Do not remove `admin-design-mini-blueprint` as the operator recovery valve. Do not bake project-specific brand voice into framework files. Do not change humanizer-contract or seo-conversion-blueprint rule definitions. Do not introduce a new placement type under `subroutines/units/` (no `_common-*.md`). Do not add `seo_conversion_blueprint_version` to the batch log (out of scope per planning).
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Where each unit subroutine already has an "Apply Kit Context" surface and a "Paragraph Validation Pass" surface, thread the humanizer obligations into the existing surfaces — pattern-matching by heading, never by step number — and preserve every file's local step numbering.
- **Execution trigger:** Planning phase is approved and synthesized (`planning/plan.md`). Both implementation consultants have written substantive independent positions plus substantive rebuttal addendums. Implementation synthesis is complete and awaits user approval to advance to `I-ready` for `tamdoma-implement-issue`.

## Implementation Scope

In scope, dependency-ordered:

1. **Create** `.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md` (new file).
2. **Edit** `.claude/skills/_principles/principles-write.md` — additive section only.
3. **Edit** `.claude/skills/write-content/SKILL.md` — frontmatter `libraries.required` plus body Step 2, body Step 4 (explicit 4a/4b split), Validation Checklist Content Quality, and Quality Criteria Strong/Weak content lists.
4. **Edit** all 16 unit subroutines under `.claude/skills/write-content/subroutines/units/*.md` — one contract-context line at the earliest draft-context surface, one mechanical-check line inside the existing Paragraph Validation Pass.
5. **Edit** `.claude/skills/write-content/subroutines/batch/batch-writer.md` — `humanizer_contract_version` lands in both the Step 4 `batch_summary` YAML block and the Step 5 markdown log block; one Validation block item added.
6. **Edit** `.claude/docs/reference-index.md` — extend `write-content/` row's `Related Docs` and `_principles/principles-write.md` row's `Related Docs`; no new "Shared" row.

Out of scope (inherited from planning):

- The deterministic verifier phase (companion seed `P-draft-missing-quality-phase`).
- Changes to `_shared/libraries/humanizer-contract/` rule definitions (`SKILL.md`, `INDEX.md`).
- Changes to `seo-conversion-blueprint.md` rule definitions.
- Changes to sibling writing skills (`write-draft-landing-copy`, `write-draft-pitch-copy`, `write-pbn-content`).
- `admin-design-mini-blueprint` (stays available as operator safety valve).
- `seo_conversion_blueprint_version` field in the batch log.

## Non-Goals

- Removing or weakening any SEO blueprint principle.
- Replacing the verifier pattern with at-draft enforcement only.
- Adding LLM-judgment-only enforcement with no deterministic backstop.
- Project-specific brand voice baked into framework files.
- Introducing a new placement type under `subroutines/units/` (no `_common-*.md`).
- Renumbering existing unit-file steps (`3a`, `5a`, `6a`, `8a`, `9a`, `10a`, `11a`, `12a`, `14a` all preserved).

## Deliverables

1. New skill-local reconciliation library at `write-content/libraries/humanizer-seo-reconciliation.md` enumerating the six concrete carve-outs, quoting the cumulative-signals caveat verbatim, and pinning both library versions.
2. Updated `write-content/SKILL.md` with three `libraries.required` entries (all `default_load: true`), Step 2 naming all three bound libraries, Step 4 explicitly split into "4a: Apply SEO Blueprint" and "4b: Apply Humanizer Contract" with one preceding paragraph naming the reconciliation file, Validation Checklist Content Quality extended with humanizer pass-1 rule-id checks, and Quality Criteria Strong/Weak lists extended for humanizer compliance.
3. Updated `_principles/principles-write.md` with one new additive section `## Avoid AI-tells at draft time` (the five existing principles stay verbatim).
4. Updated 16 unit subroutines with the verbatim contract-context line at each file's earliest draft-context surface and the verbatim mechanical-check line inside each file's existing Paragraph Validation Pass step, preserving local step numbering.
5. Updated `subroutines/batch/batch-writer.md` Step 4 `batch_summary` YAML and Step 5 markdown log with `humanizer_contract_version` sourced from `humanizer-contract/SKILL.md` frontmatter (not `INDEX.md`); one new Validation block item.
6. Updated `.claude/docs/reference-index.md` with extended `Related Docs` columns for the `write-content/` and `_principles/principles-write.md` rows.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The framework's existing `libraries.required: default_load: true` primitive is the load mechanism; no new loader. The framework's existing inline-citation pattern in unit files (e.g., `Apply structure/paragraph-validation with fix_mode: true`) is the per-unit pattern; no new shared-callout placement. The framework's existing reference-index row format is the docs-index pattern; no new "Shared" row for skill-local content.

## Risks

1. **Skill registry rejecting the relative-escape path.** `library-injection.ts` line 47-59 implements `loadLibraryByPath(skillPath, libPath)` as `path.join(skillDir, libPath)`, which resolves `../_shared/libraries/humanizer-contract/INDEX.md` from `.claude/skills/write-content/` correctly on the filesystem. A second resolution layer at line 165-176 — `getSkillLibraries` — goes through the skill registry; its behavior for relative-escape paths is not directly visible in this hook file. Mitigation: edit the frontmatter first, run `bun run hooks:verify` as the fail-closed gate, and only proceed when the hook returns green. Fallback: a one-line transclusion stub at `write-content/libraries/humanizer-contract.md` that single-links the canonical shared library; the `libraries.required` entry then points at the skill-local stub. Severity: low, fully detected.
2. **Non-uniform unit-file structure.** Twelve unit files have `### Step 3: Apply Kit Context`, but `core-about.md`, `core-contact.md`, `core-homepage.md`, and `legal-page.md` use compact direct-writing steps. Paragraph validation appears under local numbering `3a`, `5a`, `6a`, `8a`, `9a`, `10a`, `11a`, `12a`, `14a`. Mitigation: pattern-match by heading, never by step number. The contract-context line anchors to the existing `Apply Kit Context` heading where present; for compact files it anchors to the earliest writing-step surface, never to the conditional brand-voice step. The mechanical-check line anchors to the existing `Paragraph Validation Pass` heading regardless of local step number. Severity: medium, fully detectable via Grep fixture.
3. **Sixteen-file drift on verbatim text.** The contract-context line and the mechanical-check line must land verbatim in every unit file regardless of which heading hosts them. Mitigation: a Grep fixture confirms one match per file for each verbatim string before commit. Severity: medium, fully detectable.
4. **Reconciliation file's prose paragraphs are not yet drafted.** The six carve-out sections need concrete text. A future verifier (companion seed) will read this file and base false-positive exceptions on its content. Vague prose means the verifier handoff fails later. Mitigation: each carve-out is two paragraphs (conflict definition + resolution rule); implementation review reads each block end-to-end before commit. Severity: medium.
5. **Cumulative-signals caveat preservation.** The caveat at `humanizer-contract/INDEX.md` lines 137-138 must be quoted verbatim inside the reconciliation file (not paraphrased) so future maintainers cannot collapse density-capped rules into a brittle banlist. Severity: low if discipline holds; medium if not.
6. **Step numbering preservation in unit files.** The mechanical-check line is additive text inside whatever local paragraph-validation step each file uses; renumbering existing steps would break inline citations from `structure/paragraph-validation.md` and from related kit/contracts files. Mitigation: explicit preservation rule in Workstream 4; no step renames. Severity: low.

## Judge Synthesis

Both consultants converged on substance and on most structural details. The merged shape is one atomic commit, six dependency-ordered file groups, the `libraries.required` primitive with `default_load: true` on all three entries, INDEX.md as the bound contract surface with SKILL.md frontmatter as the version source, an additive principles section, a single new batch-log field, a skill-local reference-index update, and the inline-citation pattern in unit files (no new placement type). Both positions independently arrived at the same finding that `humanizer-contract/INDEX.md` has no frontmatter — a non-trivial correction to the planning brief that lands as a one-line fix in the batch-writer edit (sourcing the version string from `humanizer-contract/SKILL.md` instead).

Six implementation-shape decisions warranted real debate. All six resolved cleanly:

1. **Unit-file uniformity.** Claude's Round 1 position extrapolated from `service-page.md` and committed Workstream 4 to a rigid `Step 3` / `Step 9a` shape. Codex's live audit corrected this: twelve unit files have `Step 3: Apply Kit Context` but `core-about.md`, `core-contact.md`, `core-homepage.md`, and `legal-page.md` use compact direct-writing steps; paragraph validation appears under local numbering across all 16 files. Claude conceded in rebuttal. The merged plan pattern-matches by heading, never by step number, and preserves every file's local numbering.
2. **Exact-text commitment.** Codex's plan said "add the same two obligations everywhere" without specifying wording. Claude's plan committed to verbatim strings for both inserted lines. Codex did not oppose; it just left wording open. The merged plan adopts Claude's verbatim strings as the drift-prevention surface, with a Grep fixture verifying text presence (not step number).
3. **Compact-file placement for the contract-context line.** Codex's independent position offered "before the first writing step OR under the brand-voice step if that is the existing draft-context surface". Claude's rebuttal argued the brand-voice alternative is unsafe because Step 3.5 is conditional on `inputs.voice` being non-null, which would silently couple humanizer composition to brand-voice presence. Codex's rebuttal narrowed to "the earliest draft-context point" without the brand-voice alternative. Both sides now converge: for the four compact files, the contract-context line goes immediately before the first writing step, never under a conditional brand-voice step.
4. **Step 4 split vs. rename.** Codex's plan said "update Step 2, Step 4, Validation Checklist, and Quality Criteria" without specifying split or rename. Claude's position committed to an explicit "4a: Apply SEO Blueprint" / "4b: Apply Humanizer Contract" split with one preceding paragraph naming the reconciliation file. Codex did not oppose. The merged plan commits to the explicit split — twelve SEO principles and eleven humanizer rule_ids each retain their own enumeration surface.
5. **Verification timing and signal.** Claude's plan ran `bun run hooks:verify` after the frontmatter edit and expected a `library-injected` notice naming the humanizer library. Codex's rebuttal flagged that the notice may not be observable from the package script and proposed three checks instead: path existence, registry/library loading via `hooks:verify-libraries` if available, and full `bun run hooks:verify` when feasible. The merged plan combines both: edit SKILL.md frontmatter first as the load-bearing gate; verify the resolved path exists with a `Test-Path` (or equivalent) check; run `bun run hooks:verify` as the fail-closed exit-code gate (not dependent on any specific notice string); run `bun run hooks:verify-libraries` if available in `package.json`; only proceed to the body edits when all checks return green.
6. **Mechanical-check wording — "restructure when a section visibly clusters AI-tells".** Codex's rebuttal flagged this phrase as "slightly too subjective for a contract edit" and proposed phrasing around the contract's rule_ids only. Claude's exact-text commitment names the eleven rule_ids explicitly and uses "restructure when a section visibly clusters AI-tells" as the actionable verb. The merged plan keeps Claude's verbatim three sentences for two reasons: (a) the cumulative-signals caveat is load-bearing on the writer doing a structural action when AI-tells cluster — without an action verb the writer has no concrete instruction at the Paragraph Validation Pass; (b) the verbatim cumulative-signals caveat ships in the reconciliation file (also default-loaded), so the writer reads both the contract's rule_ids and the contract's own action language at draft time.

Three of Codex's Round 1 corrections to the planning brief stand without contest: bind INDEX.md (the contract surface), not SKILL.md (the editor walkthrough); use `../_shared/libraries/humanizer-contract/INDEX.md` (one `..` level relative to the skill directory, not two); update reference-index in the same edit pass per the docs-index contract.

Two of Claude's Round 2 corrections to the planning brief stand without contest: version source for the batch log is `humanizer-contract/SKILL.md` frontmatter `version` field (because `INDEX.md` has no frontmatter); the new field lands in both Step 4 `batch_summary` YAML AND Step 5 markdown log (because the live file has both surfaces).

No unresolved forks remain. The merged plan is ready to approve and execute.

## Decision

Adopt the Round 2 merged shape as the execution plan.

1. **Frontmatter binds three entries** in `write-content/SKILL.md`, all with `default_load: true`, in this order:

   ```yaml
   libraries:
     required:
       - path: libraries/seo-conversion-blueprint.md
         default_load: true
       - path: ../_shared/libraries/humanizer-contract/INDEX.md
         default_load: true
       - path: libraries/humanizer-seo-reconciliation.md
         default_load: true
   ```

2. **Reconciliation library** at `write-content/libraries/humanizer-seo-reconciliation.md` is created first. It enumerates the six concrete carve-outs (humanizer §1, §7, §8, §10, §14, §26, §28 against SEO §2, §3, §5, §10), quotes the cumulative-signals caveat verbatim from `humanizer-contract/INDEX.md` lines 137-138 inside a blockquote, and pins both library versions (`humanizer-contract@2.5.1`, `seo-conversion-blueprint@6.0`). Prose-only for v1.
3. **Principles file** at `_principles/principles-write.md` gains exactly one new additive section titled `## Avoid AI-tells at draft time`. The five existing principles stay verbatim. The new section names the eleven rule_ids from `INDEX.md`, distinguishes pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) from pass-1 density-capped rules (em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells), and states the composition order: contracts first, brand voice underneath, never an override of pass-1 hard-fail rules.
4. **SKILL.md body** changes: Step 2 names all three bound libraries; Step 4 splits explicitly into "4a: Apply SEO Blueprint" and "4b: Apply Humanizer Contract" with one preceding paragraph naming the reconciliation file; Validation Checklist Content Quality adds humanizer pass-1 rule-id check items (zero matches for chatbot-artifacts and knowledge-cutoff; cumulative-signal compliance for the seven density-capped rules); Quality Criteria Strong/Weak content lists extend to name humanizer compliance.
5. **Unit subroutines** (all 16 files) get two verbatim lines added by heading-anchor, not step-number-anchor. Each file's local step numbering is preserved.

   - **Contract-context line**, anchored to the existing `Apply Kit Context` heading where present (12 files) or to the earliest writing-step surface (4 compact files: `core-about.md`, `core-contact.md`, `core-homepage.md`, `legal-page.md`), never under the conditional Step 3.5 `Apply Brand Voice (If Present)` surface. Verbatim text:

     > From the bound `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.

   - **Mechanical-check line**, anchored to the existing `Paragraph Validation Pass` heading regardless of local step number (`3a`, `5a`, `6a`, `8a`, `9a`, `10a`, `11a`, `12a`, `14a`), placed immediately after the existing `Apply structure/paragraph-validation with fix_mode: true` instruction. Verbatim text:

     > Also apply `humanizer-contract` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches; pass-1 density-capped rules are cumulative-signal — restructure when a section visibly clusters AI-tells. See `libraries/humanizer-seo-reconciliation.md` where a humanizer rule could conflict with an SEO blueprint requirement.

6. **Batch-writer** at `subroutines/batch/batch-writer.md`: Step 4 `batch_summary` YAML block (lines 184-196) gains `humanizer_contract_version: "2.5.1"` sourced from `humanizer-contract/SKILL.md` frontmatter `version` field (not `INDEX.md`, which has no frontmatter). Step 5 markdown log block (lines 204-225) gains `- Humanizer contract version: 2.5.1` in the rendered Summary. The Validation block gains one item: `[ ] Batch summary records humanizer-contract version observed`. No `seo_conversion_blueprint_version` field is added.
7. **Reference index** at `.claude/docs/reference-index.md`: the `write-content/` row's `Related Docs` column extends to add `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md; libraries/humanizer-seo-reconciliation.md` after the existing `apply-change.md` entry, separator-consistent with sibling rows. The `_principles/principles-write.md` row's `Related Docs` extends to add `.claude/skills/_shared/libraries/humanizer-contract/`. No new row is added under "Shared" for the reconciliation file.

## Ordered Execution Structure

Each step is gated on the prior step landing green. The full edit lands as one atomic commit; the gates exist so a failed gate stops the implementer before later edits cite surfaces that do not yet load correctly.

1. **Verification gates (run first, pre-edit, against current framework).**
   - `bun run hooks:verify` returns green on the unedited tree (baseline).
   - `humanizer-contract/SKILL.md` frontmatter contains `version: 2.5.1`.
   - `humanizer-contract/INDEX.md` has no frontmatter (confirm version source must be `SKILL.md`).
   - `write-content/SKILL.md` is `context_loading.mode: legacy_full` and the existing `seo-conversion-blueprint.md` entry already declares `default_load: true`.
   - The resolved path `.claude/skills/write-content/../_shared/libraries/humanizer-contract/INDEX.md` resolves to the live `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` (one-line `Test-Path` check or equivalent).
2. **Workstream 1 — Reconciliation library.** Create `write-content/libraries/humanizer-seo-reconciliation.md` per the Decision §2 shape.
3. **Workstream 2 — Principles.** Append `## Avoid AI-tells at draft time` to `_principles/principles-write.md` per Decision §3.
4. **Workstream 3a — SKILL.md frontmatter only.** Add the two new `libraries.required` entries with `default_load: true`. Stop. Run the resolver gate: `bun run hooks:verify` returns green; if `bun run hooks:verify-libraries` exists in `package.json`, run it and confirm green; the `library-injection-missing` and `library-default-load-required` rules do not fire. Only proceed when both checks pass. If the gate fails on the relative-escape path, apply the fallback: create a one-line transclusion stub at `write-content/libraries/humanizer-contract.md` and point the frontmatter entry there instead.
5. **Workstream 3b — SKILL.md body.** With the frontmatter gate green, update Step 2 (name all three bound libraries), Step 4 (explicit 4a/4b split with one preceding paragraph naming the reconciliation file), Validation Checklist Content Quality (humanizer pass-1 rule-id checks), and Quality Criteria Strong/Weak content lists.
6. **Workstream 4 — Unit subroutines (all 16 files).** Apply both verbatim lines by heading-anchor. Preserve local step numbering. Run Grep fixtures: the contract-context line returns one match per file (16 total); the mechanical-check line returns one match per file (16 total).
7. **Workstream 5 — Batch writer.** Update Step 4 `batch_summary` YAML (lines 184-196) and Step 5 markdown log (lines 204-225) with `humanizer_contract_version`. Add the Validation block item.
8. **Workstream 6 — Reference index.** Extend the `write-content/` and `_principles/principles-write.md` rows' `Related Docs` columns.
9. **Post-edit verification.** Run `bun run hooks:verify` and `bun run hooks:typecheck`; confirm both green. Manual smoke reads of `service-page.md`, `core-about.md` (compact), `principles-write.md`, and `humanizer-seo-reconciliation.md` end-to-end.

## Detailed Checklist

### Workstream 0 — Verification gates (pre-edit)

- [ ] Confirm `git status` is clean on the worktree before starting.
- [ ] Run `bun run hooks:verify` against the unedited tree and confirm green (baseline).
- [x] Confirm `humanizer-contract/SKILL.md` frontmatter contains `version: 2.5.1`.
- [x] Confirm `humanizer-contract/INDEX.md` has no frontmatter (opens with `# Humanizer Contract Index`).
- [x] Confirm `write-content/SKILL.md` is `context_loading.mode: legacy_full` and the existing `seo-conversion-blueprint.md` entry already declares `default_load: true`.
- [x] Confirm the relative-escape path resolves: from `.claude/skills/write-content/`, the entry `../_shared/libraries/humanizer-contract/INDEX.md` resolves to the live file at `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`.

### Workstream 1 — Reconciliation library (new file)

- [x] Create `.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md`.
- [x] Open with one paragraph naming both bound contracts and pinning versions (`humanizer-contract@2.5.1`, `seo-conversion-blueprint@6.0`).
- [x] Quote the cumulative-signals caveat verbatim from `humanizer-contract/INDEX.md` lines 137-138 inside a blockquote.
- [x] Write the six carve-out sections under one `## Carve-outs` heading, one `###` heading per conflict pair, two paragraphs each (conflict definition + resolution rule):
  - Rule-of-three (humanizer §10) vs SEO §2 semantic clustering.
  - Significance-inflation (humanizer §1, §7) vs SEO §5 entity anchoring.
  - Signposting (humanizer §28) vs SEO §10 conversion-funnel CTAs.
  - Copula avoidance (humanizer §8) vs SEO §3 SPO Integrity.
  - Hyphenated word-pair overuse (humanizer §26) vs SEO keyword-anchor compounds.
  - Em-dash density (humanizer §14) vs SEO blueprint authorial emphasis.
- [x] Default resolution rule: SEO wins where a keyword-required anchor phrase contains a humanizer-flagged token; humanizer wins everywhere else.
- [x] Close with a `## Composition order` section: contracts first, brand voice underneath, two-tier severity distinction. Cross-reference `_principles/principles-write.md` `## Avoid AI-tells at draft time`.
- [x] Read the file end-to-end; confirm every carve-out has an unambiguous resolution rule.

### Workstream 2 — Principles

- [x] Append `## Avoid AI-tells at draft time` to `.claude/skills/_principles/principles-write.md` as a sixth section after the five existing principles.
- [x] Cross-reference the eleven rule_ids in `humanizer-contract/INDEX.md`.
- [x] Name hard-fail rules (chatbot-artifacts, knowledge-cutoff) as absolute — cannot be overridden by any other input.
- [x] Name density-capped rules (em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells) as cumulative-signal at draft time.
- [x] Name pass-2 advisory rules (filler-substitutions, voice-and-rhythm) as informing the writer's sentence-by-sentence choices.
- [x] State composition order explicitly: contracts first, brand voice underneath, never an override of pass-1 hard-fail rules. Brand voice can influence specific local choices inside pass-1 density-capped rules (which adjective, which sentence break, which hyphen to drop) but cannot exempt a section from cumulative-signals thresholds.
- [x] Confirm the five existing principles ("Write for the Reader", "Clear Beats Clever", "Every Word Earns Its Place", "Structure Guides the Eye", "Voice Creates Connection") are unchanged.

### Workstream 3a — SKILL.md frontmatter only (gated)

- [x] Update `write-content/SKILL.md` `libraries.required` to the three-entry shape from Decision §1, each with `default_load: true`.
- [x] Stop. Run `bun run hooks:verify`. Confirm green exit code (not dependent on any specific notice string).
- [x] If `package.json` exposes `bun run hooks:verify-libraries`, run it and confirm green.
- [x] Confirm neither `library-injection-missing` nor `library-default-load-required` rules fire.
- [ ] If the resolver rejects the relative-escape path: create the fallback stub at `write-content/libraries/humanizer-contract.md` (one-line transclusion pointing at the canonical shared library), and update the `libraries.required` entry to `path: libraries/humanizer-contract.md`. Re-run the gate.
- [x] Do not proceed to Workstream 3b until the frontmatter gate is green.

### Workstream 3b — SKILL.md body

- [x] Update Process Step 2 "Load Kit Context" to name all three bound libraries as required write-time context.
- [x] Split Process Step 4 into "4a: Apply SEO Blueprint" and "4b: Apply Humanizer Contract" with one preceding paragraph stating both compose at draft time per `libraries/humanizer-seo-reconciliation.md`. The existing twelve SEO principle enumeration stays under 4a; the eleven humanizer rule_id enumeration lands under 4b.
- [x] Extend Validation Checklist "Content Quality" with humanizer pass-1 rule-id check items (zero matches for chatbot-artifacts and knowledge-cutoff; cumulative-signal compliance for the seven density-capped rules).
- [x] Extend Quality Criteria Strong/Weak content lists to name humanizer compliance.

### Workstream 4 — Unit subroutines (all 16 files)

- [x] Apply the verbatim contract-context line to all 16 unit files by heading-anchor:
  - 12 files with `### Step 3: Apply Kit Context` (`service-page.md`, `location-page.md`, `core-pricing.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`, `case-study-page.md`, `product-page.md`, `category-page.md`, `comparison-page.md`, `commerce-functional.md`, `buying-guide.md`): line lands inside the Apply Kit Context block, after the existing `kit/contracts.md` reference.
  - 4 compact files (`core-about.md`, `core-contact.md`, `core-homepage.md`, `legal-page.md`): line lands immediately before the file's first writing-content step, **never** under Step 3.5 `Apply Brand Voice (If Present)` (which is conditional on `inputs.voice` being non-null).
- [x] Apply the verbatim mechanical-check line to all 16 unit files by heading-anchor: anchor to the existing `Paragraph Validation Pass` heading regardless of local step number (`3a`, `5a`, `6a`, `8a`, `9a`, `10a`, `11a`, `12a`, `14a`), placed immediately after the existing `Apply structure/paragraph-validation with fix_mode: true` instruction.
- [x] Preserve every unit file's local step numbering. Do not renumber existing steps.
- [x] Grep fixture 1: the contract-context line opener (`From the bound \`humanizer-contract/INDEX.md\` and \`libraries/humanizer-seo-reconciliation.md\``) returns one match per file across all 16 files.
- [x] Grep fixture 2: the mechanical-check line opener (`Also apply \`humanizer-contract\` pass-1 mechanical checks to the content above`) returns one match per file across all 16 files.
- [x] Grep fixture 3: no new file matching `subroutines/units/_common-*.md` was introduced.
- [x] Verify the existing `Apply structure/paragraph-validation with fix_mode: true` invocation remains intact in all 16 files.
- [x] Verify the file-internal step that follows Paragraph Validation Pass (typically Output Metadata Delimiter) is not renumbered.

### Workstream 5 — Batch writer

- [x] Update `subroutines/batch/batch-writer.md` Step 4 `batch_summary` YAML block (lines 184-196) to include `humanizer_contract_version: "2.5.1"`, sourced from `humanizer-contract/SKILL.md` frontmatter `version` field.
- [x] Update Step 5 markdown log block (lines 204-225) to include `- Humanizer contract version: 2.5.1` in the rendered Summary block.
- [x] Update the Validation block to add: `[ ] Batch summary records humanizer-contract version observed`.
- [x] Verify no `seo_conversion_blueprint_version` field is added (planning decision: out of scope this issue).

### Workstream 6 — Reference index

- [x] Update `.claude/docs/reference-index.md` line 62 row for `.claude/skills/write-content/`: extend the `Related Docs` cell to include `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md; libraries/humanizer-seo-reconciliation.md` after the existing `.claude/skills/_shared/subroutines/targeted/apply-change.md` entry, semicolon-separated to match sibling rows.
- [x] Update the row for `.claude/skills/_principles/principles-write.md`: extend `Related Docs` to include `.claude/skills/_shared/libraries/humanizer-contract/`.
- [x] Verify no new row is added under "Shared" for the reconciliation file (it stays catalogued via the `write-content/` row per the planning decision).

## Verification and Regression

### Post-edit verification

- [x] Run `bun run hooks:verify` (full hook verification) and confirm green.
- [x] Run `bun run hooks:typecheck` and confirm green.
- [x] Manual smoke: read `subroutines/units/service-page.md` end-to-end and confirm the contract surface reads coherent from Step 2 → Step 3 → Step 3.5 → Step 4 → local-numbered Paragraph Validation Pass → Output Metadata Delimiter → next step with no contradictions.
- [x] Manual smoke: read `subroutines/units/core-about.md` end-to-end (representative compact file) and confirm the contract-context line lands before the first writing step, never under the conditional brand-voice step.
- [x] Manual smoke: read `_principles/principles-write.md` end-to-end and confirm the new section composes cleanly with the five existing principles.
- [x] Manual smoke: read `humanizer-seo-reconciliation.md` end-to-end and confirm every carve-out has an unambiguous resolution rule.

### Regression — preservation constraints

- [x] Verify `_shared/libraries/humanizer-contract/SKILL.md` is unchanged.
- [x] Verify `_shared/libraries/humanizer-contract/INDEX.md` is unchanged.
- [x] Verify `write-content/libraries/seo-conversion-blueprint.md` is unchanged.
- [x] Verify `subroutines/structure/paragraph-validation.md` is unchanged.
- [x] Verify `admin-design-mini-blueprint/` is unchanged.
- [x] Verify no sibling writing skill (`write-draft-landing-copy`, `write-draft-pitch-copy`, `write-pbn-content`) was touched.
- [x] Verify the five existing principles in `_principles/principles-write.md` are byte-identical to pre-edit.

## Review Addendum

- Last review date: 2026-05-19
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-writing-not-humanized
- Summary: Independent second-opinion contract review is clean. All six workstreams executed faithfully; the two prior Codex QA fixes (compact-unit contract-context placement outside conditional brand-voice; global default-resolution rule in the reconciliation library) are verified in place; deterministic verification, typecheck, and targeted library-injection tests are all green; preservation constraints all hold. The issue remains merge-ready.

### Fix Checklist
- [x] No required fixes from Claude independent contract review.
  - [x] Frontmatter shape verified: three `libraries.required` entries with `default_load: true`; relative-escape path `../_shared/libraries/humanizer-contract/INDEX.md` resolves correctly through both `loadLibraryByPath` and `getSkillLibraries`.
  - [x] Verbatim contract-context line lands once per unit file (16/16) under `Apply Kit Context` (12 files) or the first writing step (4 compact files), never under conditional `Apply Brand Voice (If Present)`.
  - [x] Verbatim mechanical-check line lands once per unit file (16/16) inside `Paragraph Validation Pass`, immediately after `Apply structure/paragraph-validation with fix_mode: true`, regardless of local step number (`3a`, `5a`, `8a`, `9a`).
  - [x] Reconciliation library carries verbatim cumulative-signals caveat (blockquote), version pins (`humanizer-contract@2.5.1`, `seo-conversion-blueprint@6.0`), global `## Default resolution rule`, six carve-out sections with unambiguous resolution rules, and composition-order section cross-referencing `principles-write.md`.
  - [x] `principles-write.md` sixth section is additive; the five existing principles are byte-identical to pre-edit.
  - [x] Batch-writer dual-surface update verified: Step 4 YAML `humanizer_contract_version: "2.5.1"` and Step 5 markdown log entry both present; new Validation block item added; no `seo_conversion_blueprint_version` field added.
  - [x] Reference-index rows for `write-content/` and `_principles/principles-write.md` extended; no new "Shared" row.
  - [x] Snapshot fixture `legacy-full-snapshots/write-content.txt` updated to reflect 3 default_load libraries and the new sixth principles section; regression test assertion updated from 1 → 3; coverage doc updated from 1 → 3.
  - [x] Preservation: `humanizer-contract/`, `seo-conversion-blueprint.md`, `paragraph-validation.md`, `admin-design-mini-blueprint/`, and all three sibling writing skills are unmodified.
  - [x] Reran `bun run hooks:typecheck` (green), `bun run hooks:verify` (32/32 fixtures pass), `bun .claude/hooks/tests/test-library-injection.ts` (17/17 pass, including the "write-content legacy injection remains byte-equivalent" snapshot check), `bun .claude/hooks/tests/test-library-injection-regressions.ts` (4/4 pass).

## Rollout Notes

This is a framework-internal change. No consumer migration required beyond a fresh `write-content` execution to confirm draft-time output behavior. The two-tier severity model means existing batch outputs from prior versions remain analyzable; the reconciliation file's version pin (`humanizer-contract@2.5.1`, `seo-conversion-blueprint@6.0`) lets future audits map exceptions to a known version pair.

If the resolver rejects the relative-escape path and the fallback stub is taken, the stub remains a one-line transclusion — no rule prose is copied. A subsequent issue can migrate to the direct relative-escape path once the resolver supports it.

## Done Means

The framework's `write-content` skill emits draft pages where AI-tells are absent in the same sense and to the same standard as SEO conversion patterns are present. The two contracts are composed at draft time, not reconciled after the fact. Brand voice composes underneath the two contracts: it can influence specific choices inside density-capped rules but cannot override pass-1 hard-fail rules or exempt a section from cumulative-signals thresholds. `bun run hooks:verify` is green. The reference-index reflects the new contract surface so a verifier seeded from the companion issue can read the live linkage and act on it.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/subroutines/units/service-page.md` (representative standard unit)
- `.claude/skills/write-content/subroutines/units/core-about.md` (representative compact unit)
- `.claude/skills/write-content/subroutines/batch/batch-writer.md`
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md`
- `.claude/skills/write-content/libraries/seo-conversion-blueprint.md`
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` (bound contract surface)
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md` (version source for batch log)

### Documentation

- `.claude/docs/reference-index.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-write.md`

### Root Artifacts

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (resolver behavior; lines 47-59 `loadLibraryByPath`, lines 155-163 `legacy_full` default_load enforcement, lines 165-176 `getSkillLibraries`, lines 229-245 principles auto-injection, lines 253-260 `library-injection-missing` fail-closed)
- `.claude/schemas/skill.schema.yaml` (`libraries.required` schema; lines 104-130)

## Doc/Code Tensions

- `humanizer-contract/INDEX.md` has no YAML frontmatter (opens with `# Humanizer Contract Index`) but is the bound contract surface; the version string `2.5.1` is only available from `humanizer-contract/SKILL.md` frontmatter. The batch-log edit sources the version from `SKILL.md` while preserving `INDEX.md` as the bound contract surface for at-draft composition. Resolved at implementation time.
- The planning brief's "Step 9a Paragraph Validation Pass" framing extrapolates from `service-page.md` and does not match the live numbering across all 16 unit files (paragraph validation appears as `3a`, `5a`, `6a`, `8a`, `9a`, `10a`, `11a`, `12a`, `14a`). The implementation pattern-matches by heading not by step number. Resolved at implementation time.
- The planning brief's "Step 5 gains one field" framing for the batch-writer is incomplete; the live file has both a Step 4 YAML `batch_summary` data structure AND a Step 5 markdown log block, and the new field must land in both. Resolved at implementation time.

## Addendum Log

- 2026-05-19 Codex QA review (Checker LLM: GPT-5 Codex; Addendum authored by: Codex): verified relative-escape loading, three default-loaded write-content libraries, SKILL.md body changes, mechanical-check coverage, batch-writer version logging, reference-index linkage, preservation constraints, and green `bun run hooks:verify`. Recorded two remaining fixes: compact unit contract-context placement is still under the conditional brand-voice heading, and the reconciliation library's default resolution rule is not yet global/default.
- 2026-05-19 Codex implementation follow-up: fixed both QA findings. Compact unit contract-context lines now sit under each Step 2 writing heading, outside conditional brand-voice sections. `humanizer-seo-reconciliation.md` now has a global `## Default resolution rule`. Refreshed the write-content injection snapshot and reran targeted checks plus `bun run hooks:verify` green.
- 2026-05-19 Codex follow-up QA review (Checker LLM: GPT-5 Codex; Addendum authored by: Codex): verified the two fixes, refreshed stale implementation checklist items supported by live evidence, reran targeted library injection tests, typecheck, full hook verification, and diff whitespace checks. No remaining findings; ready for C-ready transition.
- 2026-05-19 Codex state transition: issue root advanced `I-ready-writing-not-humanized` -> `C-ready-writing-not-humanized` in both the active worktree and main checkout after duplicate-state checks confirmed one live same-slug issue folder in each checkout.

- Implementation synthesis pass merged both consultant independent positions plus both rebuttal addendums into one coherent execution brief. Six implementation-shape decisions resolved (unit-file uniformity → pattern-match by heading; exact-text commitment → adopted; compact-file placement → before first writing step, never under conditional brand-voice; Step 4 split vs. rename → explicit 4a/4b split; verification timing and signal → frontmatter-first gate via exit code, not notice string; mechanical-check wording → Claude's verbatim three sentences retained, anchored to contract rule_ids plus the verbatim cumulative-signals caveat shipped in the reconciliation file). No unresolved forks remain.
- 2026-05-19 Codex contract review (Checker LLM: GPT-5 Codex; Addendum authored by: Codex): verified the implementation against the synthesized plan, framework anchors, changed files, unit coverage, batch logging, reference-index rows, preservation constraints, targeted library tests, full hook verification, and diff whitespace checks. No findings; ready for D-merge transition.
- 2026-05-19 Claude independent contract review (Checker LLM: Claude Opus 4.7 (1M context); Addendum authored by: Claude): second-opinion review against the live implementation surface. Verified frontmatter shape and resolver path resolution; verbatim contract-context and mechanical-check lines across all 16 unit files with correct heading-anchor placement; reconciliation-library cumulative-signals caveat and global default resolution rule; additive principles section with byte-identical existing principles; batch-writer Step 4 YAML and Step 5 markdown dual surfaces; reference-index extensions; snapshot fixture, regression test, and coverage doc updates; and all preservation constraints. Reran `bun run hooks:typecheck`, `bun run hooks:verify` (32/32), and both targeted library-injection test suites — all green. No findings; D-merge state confirmed.
- Planning corrections inherited: bind `INDEX.md` not `SKILL.md`; path is `../_shared/libraries/humanizer-contract/INDEX.md` (one `..`); update reference-index in same edit pass; batch-log version source is `humanizer-contract/SKILL.md` frontmatter (because `INDEX.md` has no frontmatter); new batch-log field lands in both Step 4 YAML and Step 5 markdown log; non-uniform unit-file structure means pattern-match by heading not step number.
- Issue root prefix advanced `I-draft` → `I-synth` in both the main checkout and the active worktree via `git mv` before this synthesis was written. After user approval the prefix advances to `I-ready` for `tamdoma-implement-issue`.
