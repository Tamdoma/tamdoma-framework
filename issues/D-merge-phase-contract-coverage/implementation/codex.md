# Position

Implement this as a static framework authoring contract, not a new runtime layer. The framework already separates framework software in `.claude/`, mutable runtime state in `.spec/`, and shipped workspace artifacts in root folders, so phase-boundary coverage declarations should live with blueprint authoring surfaces and point at existing framework enforcement owners rather than at issue folders or runtime data (`.claude/docs/architecture.md`). The execution hierarchy is already workspace -> blueprint -> phase -> skill -> subroutine, and blueprint frontmatter is the local source for phase identity, checkpoint behavior, selected subroutines, and parallel phase relationships (`.claude/docs/llm-context.md`, `.claude/workflow/skill-shape-contract.md`).

The implementation should therefore extend `.claude/workflow/scripts/contracts-verify.ts` and keep the existing `contracts:verify` / `framework:verify` path. The repo already treats `framework:verify` as the main framework verification entry point, and `contracts:verify` is already wired into that chain (`.claude/docs/architecture.md`). The current script is small and CLI-shaped; the first implementation move should split it into an import-safe report API plus a thin CLI wrapper, following the pattern already used by `scan-skill-shape.ts`.

I would not start by backfilling all blueprints by hand. Build the parser, report shape, and fixtures first, then backfill once the verifier can explain exactly what is missing. The final PR should still land in block mode with the full backfill, because explicit verification phases and deterministic deliverable verification already block progression when their contracts fail; a warn-only contract declaration lane would recreate the same orphan-promise problem in a softer form (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/docs/phase-lifecycle.md`).

One terminology wrinkle needs care during implementation: `meta-create-blueprint/SKILL.md` already uses "Frontmatter Phase Contract" for the phase YAML shape. The new docs and verifier messages should consistently say **phase-boundary contract coverage** so authors do not confuse phase frontmatter validity with cross-phase promise ownership (`.claude/docs/concepts.md`, `.claude/docs/naming-convention.md`).

# Recommended Direction

1. Refactor `.claude/workflow/scripts/contracts-verify.ts` into pure functions before adding the new rule. Keep the existing skill-dependency freshness check, singular-subroutine check, and subroutine conformance warnings intact. Export a typed report function that accepts a repo root for fixture tests, plus renderers for human output and exit-code selection, mirroring the local pattern in `scan-skill-shape.ts`.

2. Add a phase-contract scanner inside the same script. Discover `.claude/workspaces/*/blueprints/*.md`, parse frontmatter with the existing `extractFrontmatter` helper, and read phase names from the `phases:` array. Do not add a dependency or a central registry.

3. Parse a strict `## Phase Contracts` section with three deterministic tables:
   - `### Blocking`
   - `### Advisory`
   - `### No Blocking Cross-Phase Contract`

   The no-blocking table should be small but tabular, likely `phase | reason_no_blocking_contract`, because the verifier needs a stable parse target. This is an implementation clarification of the synthesized "three sub-tables" decision, not a new workflow concept.

4. Enforce the locked row contracts exactly. Blocking rows should require `id`, `produced_by`, `consumed_by`, `source_artifact`, `consumer_artifact`, `enforced_by`, `blocks_at_kind`, `blocks_at_target`, `failure_code`, and `evidence`. Use `-` as the table sentinel for not-applicable artifact cells. Validate exact phase names against the same blueprint frontmatter, validate fixed enums, validate `enforced_by` -> `blocks_at_kind`, and require `evidence` to resolve to a repo path. Handoff shape belongs to `handoff-v1`; deeper cross-reference checks belong to explicit `test-verify` phases; skill/subroutine shape belongs to the skill-shape scanner (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/skill-shape-contract.md`).

5. Make the evidence checks real but not overconfident. For centrally owned enum values, hard-code the canonical evidence map chosen in planning. For `test-verify`, verify the subroutine path exists under `.claude/skills/test-verify/subroutines/verify/`. For `skill-gate-script`, require an existing script under the declared skill or workspace package. For `framework-verify`, confirm the evidence path is in the `framework:verify` script chain. Do not accept `issues/` or `.spec/` as `evidence`; evidence should prove a framework-owned owner surface exists (`.claude/docs/architecture.md`, `.claude/docs/validation.md`).

6. Add fixture tests before the backfill. A new `.claude/hooks/tests/test-contracts-verify.ts` should use temporary fixture trees like `test-scan-skill-shape.ts` and cover valid declarations, missing coverage, malformed tables, dangling phase references, invalid enum pairings, missing evidence, non-canonical central evidence, advisory rows without reasons, and a satellite-style workspace evidence path. Add that test to the existing verification chain without adding a new package script.

7. Update docs and the global template after tests define the contract. Add the concept entry to `.claude/docs/concepts.md`, the short rule to `.claude/docs/llm-context.md`, the overview mention to `.claude/docs/framework-overview.md`, and the skeleton to `.claude/workspaces/global/blueprints/_template.md`. If a new framework helper file is introduced, update `.claude/docs/reference-index.md` in the same pass.

8. Backfill current blueprints in small batches, running `bun run contracts:verify` after each batch:
   - global template
   - website and landing-pages blueprints
   - seo blueprints
   - pitch blueprint
   - satellite-network and pitch special surfaces

   For satellite-network and pitch, keep the declaration attached to the blueprint, but point `source_artifact`, `consumer_artifact`, or `evidence` at the framework-owned runbook, config, schema, or script path when those files define data consumed by later phases (`.claude/docs/architecture.md`).

9. Treat unresolved runtime-owner work as advisory, not solved. A row whose owner does not exist should stay under `### Advisory` with `reason_blocking_not_owned: owner created by issue <slug>` and a promotion criterion. That preserves the planning decision not to collapse sibling issues while still classifying every current phase boundary.

# Risks

- **False confidence.** A resolvable `evidence` path proves an owner surface exists; it does not prove the owner actually checks the promised behavior. Mitigation: every new verifier branch gets a fixture, and every advisory-to-blocking promotion must cite the runtime owner test that makes the promise real.
- **Markdown parser drift.** Blueprint markdown is prose-heavy, and permissive parsing would make author mistakes hard to see. Mitigation: exact headings, exact headers, explicit findings with file and line, and no silent coercion beyond the `-` sentinel for not-applicable artifact cells.
- **Backfill overreach.** It is tempting to turn every useful handoff note into a blocking row. Mitigation: blocking means an existing enforcement owner can halt. Everything else is advisory or no-blocking.
- **Special-surface ambiguity.** Satellite-network and pitch carry important phase data outside blueprint markdown. Mitigation: the blueprint remains the declaration home, while evidence paths point to the relevant workspace package files.
- **Implementation-plan staleness.** `implementation/plan.md` still contains several "Pending planning synthesis" placeholders. The implementation synthesis should rewrite those before execution, using the finalized planning decision as the authority.

# Simpler Alternative

The simpler acceptable path is not warn mode. It is a smaller internal implementation sequence: first land the import-safe scanner API and fixtures, then docs/template, then backfill and enable failures in the same PR. That keeps the coding risk low without weakening the final block-mode contract.

The too-small alternative would be verifier plus template only, leaving real blueprints for later. I do not recommend that because the planning decision explicitly makes the backfill the cutover. Without backfill, `framework:verify` cannot prove the current framework is covered.

# Checklist

- [ ] Refactor `contracts-verify.ts` into exported report, render, and exit-code functions while preserving current checks.
- [ ] Add blueprint discovery for `.claude/workspaces/*/blueprints/*.md`.
- [ ] Parse frontmatter phases with the existing frontmatter utility.
- [ ] Parse `## Phase Contracts` and the three required subtables.
- [ ] Validate blocking headers, advisory headers, and no-blocking headers exactly.
- [ ] Validate phase references against the same blueprint's frontmatter `phases:` names.
- [ ] Validate `enforced_by`, `blocks_at_kind`, canonical evidence paths, and concrete evidence path existence.
- [ ] Validate `test-verify`, `skill-gate-script`, and `framework-verify` evidence with owner-specific rules.
- [ ] Reject runtime or issue artifact evidence paths.
- [ ] Add fixture tests for every failure mode before backfilling live blueprints.
- [ ] Add docs and global template guidance after the fixture contract is stable.
- [ ] Backfill every current blueprint listed in the implementation brief.
- [ ] Include satellite-network runbook, phase-input-map, schemas, and scripts only through blueprint-local rows that point at those owner paths.
- [ ] Include pitch config and schemas only through blueprint-local rows that point at those owner paths.
- [ ] Write a sibling-retirement matrix after the live backfill proves which rows are blocking, advisory, or no-blocking.
- [ ] Run `bun run contracts:verify`, `bun run skills:scan`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude is right about the main implementation lane: this should stay inside `.claude/workflow/scripts/contracts-verify.ts`, reuse `contracts:verify` / `framework:verify`, keep runtime checks in their existing owners, and keep satellite-network and pitch declarations attached to the owning blueprint while pointing evidence at package-local files. That matches the framework's existing split between framework software in `.claude/`, mutable runtime state in `.spec/`, and workspace packages under `.claude/workspaces/<name>/` (`.claude/docs/architecture.md`). It also respects the runtime model where blueprints sequence phases and hooks / explicit `test-verify` phases enforce progression (`.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/verification.md`).

The main rebuttal is that Claude's proposed authoring surface drifts from the synthesized planning decision in three places that should not be reopened during implementation. The plan locked the section name as `## Phase Contracts`, with `### Blocking`, `### Advisory`, and `### No Blocking Cross-Phase Contract`; Claude switches to `## Contract Coverage`, drops the third sub-table, and encodes no-blocking classification as an advisory row with `none` pseudo-phases. That loses the per-phase inventory guarantee the planning brief explicitly wanted and makes "no blocking contract" look like "unowned advisory contract." The verifier should keep the three-sub-table structure exactly, because phase identity is already local to blueprint frontmatter and phase progression is phase-governed (`.claude/docs/llm-context.md`, `.claude/docs/phase-lifecycle.md`).

I also would not treat the implementation as a single larger CLI file with a `--fixtures` mode as the primary test strategy. Claude correctly noticed the host-codebase pattern in `scan-skill-shape.ts`, but the most important part of that pattern is the import-safe API plus dedicated test file, not just a self-contained scanner. `test-scan-skill-shape.ts` imports `scanRepo()` and proves no import side effects; `contracts-verify.ts` currently calls `main()` at import time. The first change should make `contracts-verify.ts` export a typed report API and thin CLI wrapper, then test the API from `.claude/hooks/tests/test-contracts-verify.ts`. That keeps fixture assertions in the existing `hooks:selftest` lane and avoids turning production verification into its own fixture harness.

The package-script guidance should stay tighter than Claude's proposal. Planning said no new `package.json` script, but also chose `contracts:verify` as the static verifier lane. Appending a second raw `bun .claude/workflow/scripts/contracts-verify.ts --fixtures` invocation to `framework:verify` is technically not a new script, but it creates a parallel invocation shape that future maintainers have to remember. Better: keep `framework:verify` calling `bun run contracts:verify`; add the contract verifier tests to the existing hook test chain, as the current repo already does for scanner, handoff, and phase lifecycle tests (`.claude/docs/validation.md`).

Claude's two-table shape also weakens the all-current-surface backfill. A single advisory `no-blocking-cross-phase-contract` row per blueprint cannot prove "every current phase boundary is covered, advisory, or intentionally not a contract." The verifier needs to see each phase appear either in a blocking/advisory contract row or in the no-blocking table's `phase | reason_no_blocking_contract` row set. Otherwise a blueprint with ten phases and one "none" row can hide an unclassified boundary. This is exactly the kind of silent absence the issue is meant to remove.

Several Claude details are worth adopting with adjustments. The exact markdown headers, row-shape predicates, evidence matrix, artifact path resolution, and line-numbered findings are all good. The `failure_code` global-uniqueness rule is not in the synthesized plan, though, so it should not be added unless synthesis explicitly promotes it. The `skill-gate-script` predicate must include both `.claude/skills/<skill>/scripts/` and workspace package scripts under `.claude/workspaces/<workspace>/<package>/scripts/`, because the planning matrix named both evidence homes. The `framework-verify` predicate should resolve scripts through `package.json` without accepting arbitrary paths or issue artifacts.

I would reject the proposed `.claude/workflow/scripts/contract-coverage-sibling-matrix.md` location. The sibling-retirement matrix is issue-lifecycle evidence, not a durable framework component. Putting a snapshot of current issue folders under `.claude/workflow/scripts/` makes the framework carry transient consult history and forces reference-index maintenance for a document that should age out with the issue. The matrix can live in the implementation issue artifact or merge-readiness notes; runtime code must not read `issues/`, but human issue evidence can stay under `issues/` without becoming a framework data source (`.claude/docs/architecture.md`).

Finally, Claude's "do not touch framework-overview" item conflicts with the synthesized deliverables. The overview update should remain one short paragraph near the verification discussion, because the planning decision explicitly requires it and because `framework-overview.md` is one of the vocabulary surfaces this workflow uses to keep framework concepts coherent. The caution is right: keep it brief. But deleting the overview mention during implementation would be a planning regression, not simplification.

So the merged implementation posture should be: keep Claude's concrete verifier predicates and backfill discipline where they align with the plan, but retain the planning-locked `## Phase Contracts` naming, the three-sub-table model, an import-safe report API with a dedicated hook test, issue-local sibling matrix evidence, and the brief docs trio update.

## Addendum Log

- 2026-05-22: Replaced the placeholder with Codex's independent implementation position after syncing the issue root to `I-draft` in the active worktree.
- 2026-05-22: Added Codex's implementation rebuttal after syncing Claude's substantive implementation position from the primary checkout into the active worktree artifact.
