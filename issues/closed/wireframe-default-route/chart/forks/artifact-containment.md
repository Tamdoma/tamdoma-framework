# How do in-phase unit-specs artifacts pass output parity?

## Question
Q1: Two finalizer inputs (manifest.yaml, ia-sections.yaml) live in `context/architecture/[project]/unit-specs/` (SKILL.md:131-133), outside `outputs.deliverable_dir`. The validator recognizes an in-phase producer only through `outputs_written` (`validate-handoff-schema.ts:318-335,:353-365`), and any `outputs_written` outside deliverable_dir fails `output-parity-mismatch` (`:297-309`). So route-producer alone still fails. Which rule change lets a declared in-phase intermediate pass? A: parity skips `outputs_written` in the `context` spec-path family (already classified at `validate-spec-path.ts:192-197`, shared by dev-build-astro, design-create-mockup, test-audit-*), because context is workspace-shared state, not a phase deliverable. B: parity skips candidates that in-phase provenance already matched as a later subroutine's input (`:353-365`). C: move unit-specs under deliverable_dir.

### Carries
- route-producer taken: `prep/compute-template-batches` joins the default route. This fork decides how its manifest declaration, and the two extraction/research declarations, pass the validator.
- Seed #5 states the same: "declaring them in outputs_written fails output-parity-mismatch".
- Report from consumer d500d823, unreproduced at HEAD.

## Findings
- (A) `context/[category]/[project]/unit-specs/` is a framework path family: `validate-spec-path.ts:192-197` (`family: 'context'`), orchestrator `parallel.md:307-309`, readers in `dev-build-astro/subroutines/prep/compute-batch-assignments.md`, `design-create-mockup/subroutines/prep/variant-planner.md`, `test-audit-deliverable`, `test-audit-technical-seo`, `_shared/subroutines/prep/unit-spec-generation.md`. C therefore breaks readers in other skills and contradicts the family. Foreclosed by A on inspection unless B disagrees.
- (A) `ia-deliverable.md` and `page-section-intelligence` declare no `outputs_written` today (seed #5, confirmed by grep), so the validator cannot see them as producers regardless of parity.
- (A) B (graph-position exemption) needs provenance computed before parity and couples two checks; A (family exemption) reuses an existing classification with one predicate. Pitfall for A: a skill could declare a context-family output to dodge parity. The family is already write-gated per agent by `validate-spec-path.ts` (`extractAgent`), so the dodge is bounded.
- (B, R1) `_section-research.yaml` is written to the wireframe output directory (`research/page-section-intelligence.md:291`), not unit-specs. Only manifest.yaml and ia-sections.yaml are context-family; research stays where it is.
- (B, R2) `validate-spec-path.ts:597-610` checks that the path category is a known agent, not that the invoking skill owns it. O1 has no ownership backstop from that check; it must match valid normalized context-family paths, not a substring.
- (B, R3) Parity acceptance is not write authority: `declared-output-window.ts:22-27` grants only the log and deliverable directory. The leaf must verify the context lane already permits these writes, or extend authority only to the declared paths.
- (B, R4) O2's impact is overstated by A: `compute-batch-assignments.md:118` and `variant-planner.md:153` write their own category artifacts and are not proven readers of the wireframe inventory. O2 is unnecessary contract churn, not proven breakage.
- (both) O1 recommended, O3 rejected (provenance at :353-365 establishes producer order, not placement). Disagreements: none after rebuttal.

## Taken
Operator 2026-09-16: "1a".
- Parity skips `outputs_written` whose normalized path is in the `context` spec-path family. Reason: one predicate on an existing classification; the files belong to a shared family and should not move. The leaf must confirm the context write lane permits those paths (parity is not write authority). Foreclosed: moving the files under the deliverable dir (O2), provenance-based exemption (O3), broadening the output contract.
