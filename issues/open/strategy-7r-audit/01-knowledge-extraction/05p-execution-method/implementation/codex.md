# Position

The current implementation brief is still a scaffold, so the implementation synthesis should not treat it as executable yet. The executable contract needs to be derived from the synthesized planning decision: create one engine-free shared library document, `.claude/skills/_shared/libraries/r1-r7-execution-method.md`, because the target shared-library directory exists, the target-owned `humanizer-contract/` already exists, and the planned output file is still absent. `.claude/skills/_shared/libraries/`

The lowest-risk implementation shape is a source-led extraction pass with a fixed document skeleton, not a freeform writing pass. The target document should open with a boundary, then carry a source map, one section per R, one report fan-in section, cross-stage obligations, and an excluded-machinery section. That shape matches the planning decision while keeping the work reviewable against source rows instead of prose impressions. `.claude/docs/llm-context.md`

The implementation must start by building a per-source capture matrix before drafting the library. R1 needs the reach doctrine from `reach-audit-guide.md` plus the technical audit severity and finding discipline from `severity-classification.md`; R2 needs the mandatory "deliberately NOT" positioning line plus IA pageType, keyword, and scope rules; R3/R4 need the web-copy obligation at content depth; R4 also needs the identity/worldview source that planning surfaced late. The source files confirm these are live method contracts, not optional embellishments. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/test-audit-technical-seo/libraries/reach-audit-guide.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/arch-create-ia/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/arch-create-ia/kit/quickref.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/arch-create-ia/libraries/message-architecture-guide.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/design-create-design-system/libraries/identity-system-guide.md`

The copy obligation is the most likely place to under-extract. The implementation should capture the 12 `seo-conversion-blueprint` principles as operating rules, the evidence-table obligation, and the paragraph-structure priority rule; it should also capture the five humanizer/SEO conflict carve-outs and the meta-rule that SEO only wins for keyword-required anchor phrases, while the humanizer wins elsewhere. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/write-content/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/write-content/libraries/seo-conversion-blueprint.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md`

The report-build partition should be handled as a hard implementation constraint, not as a note near the end. 05p should extract only the cross-R synthesis laws: VOC as the epistemic spine, 7R x channel prescription logic, synthesis honesty, and SEO/technical as one slice. It should cross-reference 06p for report craft and must not restate the deliverable-to-section synthesis map, 17-section spine, services catalog, report language, trust placement, `.foryou`, headlines, or branding. The series index now states this shared-source partition, and 06p's synthesized plan mirrors the ledger. `issues/open/strategy-7r-audit/SERIES.md`; `issues/open/strategy-7r-audit/01-knowledge-extraction/06p-craft-principles/planning/plan.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/libraries/report-build-guide.md`

# Recommended Direction

Implementation synthesis should rewrite `implementation/plan.md` into five ordered workstreams:

1. Source inventory and capture matrix.
2. Draft the shared library skeleton with stable anchors.
3. Fill R1-R7 method sections from source rows, keeping source variants and stripped machinery visible.
4. Fill report fan-in logic under the 05p/06p item ledger.
5. Run verification as a closed-source reproducibility gate plus leak scans.

For the actual implementation, create the target library in one pass only after the capture matrix is complete. A half-filled library would make omissions look like settled doctrine. The source map should track, per R, the guide/body/quickref source, the captured artifact shape, the retained discipline rules, and the stripped machinery. `.claude/skills/_shared/libraries/`

The implementation plan should require a final "source closed" review: hide or ignore the `7r-extract` source tree and verify that the new shared library alone lets a reader reconstruct each R-stage method, the artifact schema, scope variants, cross-stage copy obligations, and the four 05p-owned report fan-in laws. This is the acceptance proof; the source-fidelity table is the audit trail that makes failures debuggable. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/libraries/report-build-guide.md`

# Risks

1. The scaffold implementation brief is not executable yet. If synthesis only fills in a short summary, the actual implementer will have to rediscover the planning decision while writing the library, which is exactly how the R1/R2/body-level traps get missed.
2. `seo-conversion-blueprint.md` is large enough that a name-only summary would pass a shallow checklist while still failing the user intent. The plan needs explicit extraction checkpoints for definitions, evidence table, and paragraph priority. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/write-content/libraries/seo-conversion-blueprint.md`
3. The `dev-build-report` source is shared with 06p. Without an item-level no-restatement checklist, 05p can accidentally duplicate 06p's report craft while trying to preserve the 7R x channel reasoning. `issues/open/strategy-7r-audit/SERIES.md`
4. The output is a large single file. That is acceptable as the 05p working assumption, but the implementation needs stable headings and a source map so 07s can split or reconcile it later without losing provenance. `.claude/skills/_shared/libraries/`
5. The R7 backlink source mixes guide schema with a machinery-heavy skill ecosystem. The implementation must keep the backlink audit schema and drop Ahrefs runner, connector, breaker, credential, and pull mechanics. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/test-audit-backlink-portfolio/libraries/backlink-audit-guide.md`

# Simpler Alternative

The simpler alternative is to write a compact `r1-r7-execution-method.md` directly from the planning checklist and then run a source-fidelity scan afterward. I do not recommend it. It is faster, but it puts the omission detector after the writing, and the known failure modes are omissions: R1 technical severity, R2 IA structure, the content-depth SEO blueprint, R4 identity, R5/R6 schemas, R7 dual artifacts, and report fan-in partitioning.

If the implementation synthesis needs a tighter version, keep the capture matrix but collapse drafting into one authoring workstream. Do not drop the matrix or the closed-source round trip.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold into an execution-grade brief before any implementation execution begins.
- [ ] Preserve the inherited planning decision that the output is `.claude/skills/_shared/libraries/r1-r7-execution-method.md`, with 07s free to split later.
- [ ] Add a source capture matrix with columns for R/stage, source file, artifact schema, method steps, discipline rules, scope variants, report/cross-stage obligations, and stripped machinery.
- [ ] Require R1 to keep reach doctrine separate from technical-SEO audit checks and severity verdict law.
- [ ] Require R2 to capture both message architecture and IA structure, including pageType taxonomy, keyword formats, and scope-specific hierarchy rules.
- [ ] Require R3/R4 to capture `seo-conversion-blueprint` at content depth plus `humanizer-seo-reconciliation` carve-outs, while cross-referencing the target-owned humanizer contract.
- [ ] Require R4 identity/worldview extraction from `identity-system-guide.md`.
- [ ] Require R5/R6 to capture nurturing-flow, consistency playbook, CRM model, reliance-system, habit-loop, ecosystem-plan, and default-positioning proof schemas.
- [ ] Require R7 to capture reality-plan and backlink-portfolio-audit schemas while excluding Ahrefs machinery.
- [ ] Require `## Report Fan-In Logic` to contain only the four 05p-owned laws and to cross-reference 06p for report craft.
- [ ] Require an excluded-machinery checklist covering handoff routing, skill frontmatter, checkpoint enforcement, API credentials, Ahrefs runner/connector/breaker mechanics, report QA, shell snippets, HTML assembly, and deliverable-path wiring.
- [ ] Require verification through source-fidelity table, machinery-leak scan, scope-variant coverage, `seo-conversion-blueprint` content-depth check, and closed-source reproducibility round trip.
- [ ] Keep implementation lifecycle in `I-draft` until both implementation consultant files have independent positions and rebuttal addendums.

## Rebuttal Addendum

Claude's implementation position is strong on execution discipline: skeleton first, per-R authoring, strip-as-you-go, and a final whole-doc gate are all compatible with the planning synthesis and with the target's shared-library shape. The target library surface supports that assumption because `_shared/libraries/` already contains flat markdown references such as `html-artifact-fidelity.md` and multi-part canon folders such as `humanizer-contract/`, while `r1-r7-execution-method.md` is absent. `.claude/skills/_shared/libraries/`; `.claude/skills/_shared/libraries/html-artifact-fidelity.md`; `.claude/skills/_shared/libraries/humanizer-contract/`

The main adjustment I want synthesis to make is sequencing, not direction. Claude's "verify-as-you-go" loop should be adopted, but it should not replace the capture matrix. The matrix is the implementation control surface that prevents a polished single-file draft from hiding omissions; the per-R loop is the authoring control surface that prevents drift while filling it. Put differently: build the skeleton and matrix first, then run Claude's isolated per-stage extraction loop with each Source Map row filled before that stage is considered complete. This fits the framework's own preference for phase contracts and verifiable handoffs over prose-only intent. `.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md`

I would not accept a plan that treats the capture matrix as optional reconstruction after writing. The known failure modes are not stylistic; they are source-coverage misses. The source confirms R1 has both reach doctrine and technical-audit finding/severity law, R2 has exact IA contracts such as pageType and keyword rules, R5/R6 have schema-level CRM and habit-loop obligations, and R7 has two artifact schemas that must survive while Ahrefs machinery drops. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/test-audit-technical-seo/libraries/reach-audit-guide.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/test-audit-technical-seo/libraries/severity-classification.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/arch-create-ia/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/arch-create-ia/kit/quickref.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/write-nurturing-flows/libraries/nurturing-flows-guide.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/arch-crm-model/libraries/crm-model-guide.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/write-pr-backlink-plan/libraries/pr-category-guide.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/test-audit-backlink-portfolio/libraries/backlink-audit-guide.md`

I also want one refinement to Claude's section order. Claude puts `## Cross-Stage Obligations` after `## Report Fan-In Logic`; synthesis should instead require the R3/R4 copy obligation to be captured during the R3/R4 pass and mirrored in `## Cross-Stage Obligations`. The `seo-conversion-blueprint` is not a light appendix: it carries principle definitions, paragraph-level rules, evidence-table obligations, and paragraph-structure precedence. If it is postponed until after report fan-in, it becomes easier for the implementer to summarize it as a cross-stage note instead of extracting it at content depth. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/write-content/libraries/seo-conversion-blueprint.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md`

On the report seam, I agree with Claude's stricter reading: implementation must not re-decide Option A. The useful implementation move is to make the `dev-build-report` pass deliberately late, bounded, and checklist-driven: extract only the VOC-spine rule, 7R x channel prescription, honesty law, and SEO/technical-is-one-slice priority; restate none of 06p's report-craft artifacts. The source guide really does place report-craft items and the 05p synthesis laws close together, so Claude is right that this is the load-bearing seam. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/dev-build-report/libraries/report-build-guide.md`; `issues/open/strategy-7r-audit/SERIES.md`

So my rebuttal is a merge: adopt Claude's verify-as-you-go execution loop and house-format emphasis, but keep my capture-matrix-first gate as non-negotiable. The synthesis should write an implementation plan that says: skeleton plus matrix first; each R fills matrix + document section + per-R round-trip before moving on; copy obligation captured at R3/R4 content depth and mirrored cross-stage; report fan-in last under the 05p/06p partition guard; final closed-source and leak scans confirm the assembled doc.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position written from the implementation scaffold, the synthesized planning decision, and targeted source/target grounding; recommends a capture-matrix-first implementation plan before authoring the shared library.
- Codex rebuttal addendum written against Claude's independent implementation position; accepts verify-as-you-go authoring while keeping the capture matrix and copy-obligation content-depth gate as required sequencing controls.
