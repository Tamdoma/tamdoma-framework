# Position

The planning brief is pointed at the right leaf boundary: `.claude/skills/_shared`, `.claude/skills/_principles`, and `.claude/skills/_template` are the framework's shared denominator, so this leaf should prioritize contract-preserving polish over broad redesign. The live repository confirms that this surface mixes runtime libraries, schema exports, reusable subroutine prose, category principles, and the skill scaffold template, so the implementation plan must treat "shared skills" as several contract classes rather than one uniform cleanup pass. `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/skills/_shared/subroutines/README.md`, `.claude/skills/_template/SKILL.md`, `.claude/skills/_shared/schemas/section-shape-contract.ts`

The highest-risk contracts are exported library APIs, CommonJS module boundaries, fixture expectations, subroutine IDs, category-to-principles bindings, and placeholder-bearing template syntax. The plan already freezes most of these, but the implementation brief should make the freeze artifacts explicit: an export/import map, a subroutine ID map, a machine-parsed string list, and a per-file parity note ledger. `.claude/docs/quality-standards.md`, `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator.md`, `package.json`

I would approve this planning direction with one tightening: do not make file splitting or cross-library consolidation a default workstream. The live surface contains small CommonJS libraries such as `markdown-leak-walker` and `meta-slice`, TypeScript helpers such as `atomic-write`, schema exports such as `SECTION_SHAPE_VOCABULARY`, and prose-only libraries; those are not interchangeable. Splits, moves, ESM conversion, or shared abstraction extraction should require local evidence that every importer is inside this leaf or that all external consumer paths remain byte-compatible. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`, `.claude/skills/_shared/libraries/meta-slice/index.js`, `.claude/skills/_shared/libraries/atomic-write/index.ts`, `.claude/skills/_shared/schemas/section-shape-contract.ts`

# Recommended Direction

Keep the current brief's behavior-preserving direction, but make the implementation plan operate in four lanes:

1. Contract freeze lane: build and preserve the export/import map, subroutine ID map, template placeholder inventory, and machine-matched strings before editing.
2. Runtime library lane: polish each executable library in isolation, preferring internal simplification over moves, conversions, or new abstractions unless the import map proves the change is local to this leaf.
3. Agent-prose lane: apply Part II clarity rules to shared subroutines, principles, and template prose while freezing IDs, frontmatter keys, placeholders, HALT codes, path examples that scanners match, and template structure.
4. Verification lane: run the targeted shared validators first, then the broader gates named by the package scripts, with a parity note for every changed file.

The plan should explicitly list the targeted gates from `package.json`: `validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:verify-image-slot-coverage-fixtures`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `validators:rule-consistency`, `sections:scan`, `skills:scan`, `test:migrate-deploy-workers:typecheck`, and finally `framework:verify` when the leaf is complete. `package.json`

For code polish, prefer changing function shape, types, error context, duplication, and local readability inside the existing module boundary. For prose polish, prefer deleting ambiguity and duplicated explanation while preserving all dispatcher-visible IDs and recipe steps. This follows the quality standard's behavior-preserving protocol and avoids turning a polish leaf into a migration leaf. `.claude/docs/quality-standards.md`, `.claude/skills/_shared/subroutines/README.md`

# Risks

- Export drift: shared libraries are consumed by dev, test, design, cast, admin, and deploy surfaces, so a renamed export or module-format change can break consumers outside this leaf even if local files look cleaner. `.claude/docs/reference-index.md`, `package.json`
- ID drift: shared subroutine IDs are exactly two segments, and the skill-shape contract treats that shape as normative. Renaming folders or files for prose neatness would change dispatch semantics. `.claude/workflow/skill-shape-contract.md`, `.claude/skills/_shared/subroutines/README.md`
- Template drift: `_template/SKILL.md` intentionally contains placeholders and instructional comments that would be defects in normal prose but are required in a scaffold source. `_template` needs a different polish rubric than ordinary skill files. `.claude/skills/_template/SKILL.md`
- Over-consolidation: the shared folders contain several domains with different runtime expectations. A dedup pass that collapses similar-looking logic across libraries can accidentally couple independent gates or move ownership across leaf boundaries. `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`, `.claude/skills/_shared/libraries/meta-slice/index.js`
- Verification cost: full `framework:verify` is broad and expensive, but the package scripts expose narrower fixture gates that should catch shared-library regressions before the final full run. `package.json`

# Simpler Alternative

If the full leaf proves too wide for one implementation pass, split the implementation order without changing the issue scope: first freeze maps and executable shared libraries with their targeted validators, then prose-only shared subroutines and principles, then `_template`. This keeps one planning decision and one acceptance contract while reducing the chance that a prose cleanup and a runtime-library change obscure each other's regressions.

I would not split this into new issues unless implementation discovers a true contract conflict that requires changing consumer behavior. The current series already treats this leaf as parallelizable and acceptance-independent within Phase 02, and the live package scripts give enough targeted gates to keep it bounded. `issues/open/polish-framework-quality/SERIES.md`, `package.json`

# Checklist

- [ ] Before editing, generate the export/import map for `.claude/skills/_shared/libraries/**`, `.claude/skills/_shared/schemas/**`, and any direct consumers found under `.claude/skills`, `.claude/hooks`, and `.claude/workflow`.
- [ ] Before editing, generate the shared subroutine ID map from `.claude/skills/_shared/subroutines/<partition>/<name>.md` and confirm every retained ID remains two-segment kebab-case.
- [ ] Before editing `_template`, inventory placeholders, frontmatter keys, example paths, scaffold comments, and scanner-sensitive fields so normal prose cleanup does not remove template obligations.
- [ ] For each executable library changed, record a parity note naming the exported API, consumer runner, and why observable behavior is unchanged.
- [ ] For each prose file changed, record the Part II rule applied and the frozen tokens preserved.
- [ ] Avoid ESM/CommonJS conversion, file moves, export renames, or shared abstraction extraction unless the freeze map proves the change is leaf-local or consumer-compatible.
- [ ] Run the targeted shared validator scripts listed in `package.json` before broader verification.
- [ ] Run `bun run skills:scan`, `bun run sections:scan`, and `bun run test:migrate-deploy-workers:typecheck` when their surfaces were touched.
- [ ] Run `bun run framework:verify` before the leaf is marked implementation-complete.
- [ ] Diff-audit exported names, subroutine IDs, template placeholders, HALT codes, gate names, fixture expected values, and package script names before final review.

## Rebuttal Addendum

Claude's position usefully sharpens the highest-risk freeze surface. I agree that `common-boilerplate.md` anchor IDs, scanner-matched strings, `handoff.subroutines` shape, `## Subroutines` catalogs, migration status table syntax, `SECTION_SHAPE_*` exports, and package runner names should be first-class items in the implementation freeze map, not merely implied by "contracts preserved." `.claude/skills/_shared/common-boilerplate.md`, `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/workflow/skill-shape-contract.md`, `.claude/skills/_shared/schemas/section-shape-contract.ts`, `package.json`

The main place I would tighten Claude's recommendation is to keep structural edits as evidence-gated candidates rather than planning-approved outcomes. OAuth refresh extraction, `digital-pr-angle-library.md` splitting, and `secret-env` script splitting may all prove worthwhile, but each changes document topology or runtime/library boundaries. The planning decision should say "allowed when the freeze map and consumer checks prove parity," not "sanctioned" in advance. That keeps this leaf aligned with the behavior-preserving protocol and avoids turning a polish issue into a migration issue. `.claude/docs/quality-standards.md`, `.claude/skills/_shared/subroutines/README.md`, `.claude/skills/_shared/libraries/atomic-write/index.ts`

I also would not escalate every observed doc/code tension into an operator decision before synthesis. The `patterns/index.md` test claim and `principles-meta.md` line-count discoverability gap are legitimate tensions to record, but the safest planning resolution is narrower: correct or cross-reference claims only when the implementation pass can do so without changing policy or acceptance semantics; otherwise defer them. Operator choice is only needed if the plan wants to change policy, add new tests as a requirement, or relax an existing standard. `.claude/skills/_shared/patterns/index.md`, `.claude/skills/_principles/principles-meta.md`, `.claude/docs/quality-standards.md`

On `_template`, I agree with Claude's caution but would express it as a preservation rule rather than a fork. The template intentionally contains placeholders and common-boilerplate pointers; any dispatch-summary trimming must preserve scaffold shape and the generated skill's structural contract, with `meta-create-skill` compatibility checked before the change lands. This is a contract-freeze requirement, not a reason to hold planning approval unless implementation proposes a behavior-visible template change. `.claude/skills/_template/SKILL.md`, `.claude/skills/_shared/common-boilerplate.md`, `.claude/docs/framework-overview.md`

So my synthesis recommendation is: adopt Claude's concrete inventories into Workstream A, especially the anchor and scanner-string freeze maps; keep Codex's lane model for execution; and phrase candidate dedups/splits as allowed only after per-surface parity evidence. That gives implementation the extra precision Claude found without pre-approving topology changes across the shared denominator.

Second-round response to Claude's rebuttal addendum: I agree the synthesis should use a closed named-candidate list, not a generic "structural edits allowed with parity evidence" clause. The list should name OAuth refresh extraction, `digital-pr-angle-library.md` splitting, connector frontmatter normalization, `verify-secret-env-index.ts` self-test splitting, and `_template` dispatch-summary trimming, each with its own freeze-map and compatibility evidence. Any other topology change should be out of scope for this leaf unless the implementation plan explicitly records it as a deferred follow-up instead of absorbing it under polish. `.claude/docs/quality-standards.md`, `.claude/skills/_shared/subroutines/connectors/gsc-api.md`, `.claude/skills/_shared/subroutines/connectors/ga4-admin-api.md`, `.claude/skills/_shared/subroutines/connectors/gtm-api.md`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`, `.claude/skills/_template/SKILL.md`

I accept Claude's risk correction on `secret-env`: splitting the inline self-test from `verify-secret-env-index.ts` is not the same risk class as changing a public library boundary or moving a referenced markdown file. The live file exposes library functions, contains the inline `runSelfTest`, and runs through the package-level `validators:verify-secret-env-index` script, so its evidence bar should be local export parity plus that runner staying green, not a broad consumer-path audit. It still needs a parity note because it changes script topology inside a shared library. `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`, `package.json`

On `patterns/index.md`, Claude's escalation argument is stronger after applying my own test. The live index makes "Tested" a normative requirement, while the issue does not currently authorize either relaxing that standard or adding tests as new acceptance work. Deferral is only acceptable if the synthesized plan explicitly calls it a recorded unresolved tension; otherwise the user should choose between correcting the requirement text or adding the missing tests. I would therefore reduce the operator-facing fork to exactly this one item and keep `_template` dispatch-summary trimming as an evidence-gated candidate, not a policy fork. `.claude/skills/_shared/patterns/index.md`, `.claude/docs/quality-standards.md`, `.claude/skills/_template/SKILL.md`

Net after the second round: Claude's rebuttal does not overturn the lane model; it improves the guardrails. The synthesis should combine Codex's execution lanes with Claude's closed candidate list, anchor inventory, and one remaining policy fork. That is synthesis-ready if the next pass is willing to either ask the operator about `patterns/index.md` or write a plan that explicitly defers that tension without pretending it was resolved.

## Addendum Log

- Codex independent planning position written from `planning/plan.md` and live codebase grounding only; peer consultant file intentionally not read (2026-07-02).
- Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum intentionally not read (2026-07-02).
- Codex second-round planning rebuttal written against Claude's rebuttal addendum after explicit operator request for deeper debate (2026-07-02).
