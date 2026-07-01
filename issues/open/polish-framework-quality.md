# Polish Framework Quality — Portable Seed Report

## User Intent Snapshot

- Requested change: scan every part of the Tamdoma framework — repo code, repo prose, and the global `~/.claude` / `~/.codex` issue-lifecycle and browser-core skills — and polish each part to the standards in `.claude/docs/quality-standards.md`: more elegant, easier to maintain, faster on hot paths, trimmed only where redundancy is proven.
- Outcome sought: the same framework, byte-for-byte identical in observable behavior, but meeting the researched TypeScript and agent-Markdown quality standards section by section.
- Why this matters now: the framework has grown to ~150k lines of skills prose, ~47k lines of hook code, and mirrored global skills with no quality baseline; a source-backed standard now exists (`.claude/docs/quality-standards.md`) and the operator wants the whole surface brought up to it.
- Constraints and exclusions: functionality must absolutely stay the same; see Operator-Locked Decisions.
- Decision trigger: operator completed a multi-round planning grill (2026-07-01) locking every series-wide fork; leaves inherit those decisions and re-open none of them.

## Observed Gap

Framework code and prose predate the quality standard. Concretely observable: hand-rolled logic where runtime equivalents exist, oversized files (19k-line skill folders, 500-line scripts), copy-paste duplication across 87 hook test files, mixed `.js`/`.ts` gate scripts, prose with inconsistent terminology and unbounded section sprawl, a 106-line drift between the `~/.claude` and `~/.codex` copies of `init-issues`, and no measured performance baseline for hooks that fire on every tool event.

## Expected Behavior

Every gate stays green (`hooks:typecheck`, `hooks:verify`, `framework:verify`, all fixture runners), every emitted contract string stays byte-identical, and every reviewed file conforms to `.claude/docs/quality-standards.md` or carries a recorded justification. Hook hot paths are measurably no slower, with improvements documented by before/after numbers.

## Violated Intent / Systemic Contract

The framework's own conventions (`.claude/docs/naming-convention.md`, skill shape contract, "always edit .ts") are unevenly applied to the framework itself; the quality bar the framework enforces on deliverables is not enforced on the machine that produces them.

## Operator-Locked Decisions

Settled during the planning grill; leaves inherit these as binding constraints and do not re-open them.

1. Parity bar: all gates green (`bun run hooks:typecheck`, `hooks:verify`, `framework:verify`, plus every fixture runner touching the leaf's scope) AND a per-file behavior-parity note in the leaf's implementation plan.
2. Frozen surfaces: every machine-parsed or machine-matched string is byte-frozen — halt codes, gate names, schema keys and values, frontmatter keys and values, skill and subroutine IDs, locked template blocks, grepped substrings, file paths. Single exemption: `SKILL.md` `description` (and other pure-prose frontmatter) may be rewritten meaning-preserving within its 40–80-word schema bound.
3. Test code: structure, naming, and duplication polishable; assertions, expected values, and fixture expectations byte-frozen. Fixture corpora and generated artifacts are out of scope entirely.
4. Trim rights: evidence-backed only — delete or merge only what is provably dead (zero references) or verbatim-duplicated, with evidence cited in the leaf plan before implementation.
5. Prose: clarity wins over brevity; no token-reduction targets; teaching docs keep their beginner voice and ASCII diagrams; reference docs get Diátaxis reference austerity.
6. Performance: deliberate work targets hot paths (hooks, lifecycle scripts, verification gates); elsewhere only free wins. Claims proven with throwaway before/after benchmarks recorded in the plan; bench scripts are not committed.
7. Rule layering: `.claude/docs/quality-standards.md` governs; its Operator Layer wins all conflicts.
8. Restructuring: file splits/merges/moves within the leaf's own file set only, `git mv` for history, imports updated. Exported symbols renameable only when every importer is inside the leaf; otherwise frozen and logged.
9. Idioms and dependencies: already-available stdlib/runtime equivalents allowed when provably behavior-identical; a NEW dependency is allowed only when it deletes substantial hand-rolled code, is named with justification in the leaf plan, and passes the operator's plan approval.
10. JS→TS conversion: only for files already being substantially restructured in the same pass.
11. Hook/gate messages: wording polishable around frozen codes and matched substrings.
12. Kit emission templates (files copied into client deliverables): polishable only with byte-identical fixture-build output proof.
13. Reference index: each leaf updates rows whose described purpose its changes materially altered; the closeout leaf runs `issues/.scripts/audit-reference-index-drift.ts` plus a manual sweep.
14. Global mirrors: `~/.claude` and `~/.codex` skill copies must end role-swap-identical; no git init, no formal backup mandated — mirror parity diffs are the cross-check. The 106-line `init-issues` mirror drift is investigated and reconciled in leaf 17.
15. Lifecycle sync lane: polish the payload sources at `~/.claude/skills/init-issues/payload/issues/.scripts/` (and the `.codex` mirror), then sync this repo's `issues/.scripts/` via `bun run issues:pull-init-payload` (byte-identity + self-tests).
16. Bug protocol: obviously-safe one-line fixes may ship inline, each flagged in the plan; anything larger is recorded as a deferred finding (optionally exported via seed-issue). Operator-rule violations in existing behavior (fallbacks, broad catches) are logged, never semantically fixed this series.
17. Broadcasts: per-leaf merge broadcast plus a series closeout broadcast.
18. Leaf 17 runs sequentially, only when no other leaf is in flight; leaf 18 closes the series.
19. No live operations: no satellite network, deploy, or teardown is mid-flight; all skill families are safe to polish.
20. Investment: uniform polish depth across all skill families.

## Recommended Direction

Materialize an 18-leaf series in five phases: hooks and workflow code (4 parallel leaves), skills (8 parallel leaves), prose/config/bridges (4 parallel leaves), the global issue-lifecycle law (1 sequential leaf), and closeout (1 sequential integration leaf). Each leaf reviews every in-scope file against `.claude/docs/quality-standards.md`, applies Part III (Behavior-Preserving Application Protocol), and proves parity per the locked decisions.

### Issue Series Breakdown

```yaml
series_slug: polish-framework-quality
phases:
  - phase_folder: 01-hooks-and-workflow-code
    parallelization_claim:
      files_disjoint: each leaf owns disjoint folders under .claude/hooks/ or .claude/workflow/scripts/ with no shared file
      runtime_independent: behavior-preserving edits with frozen cross-boundary exports keep every other leaf's runtime unchanged
      acceptance_independent: each leaf's gates and fixture runners execute on its own scope without another leaf's completion
    leaves:
      - leaf_slug: polish-hooks-infrastructure
        leaf_file: 01p-polish-hooks-infrastructure.md
        execution_mode: parallel
        summary: Polish .claude/hooks/infrastructure (56 TS files, ~12.8k lines) to quality-standards Part I
        scope: .claude/hooks/infrastructure/** only
        observed_symptom: Largest hook code area; enforcement, normalization, and resolver logic predate the quality standard
        expected_behavior: Identical enforcement behavior with cleaner types, structure, and measured hot-path performance
        recommended_direction: Review file by file against Part I; restructure within-leaf; benchmark PreToolUse-relevant paths
        acceptance_criteria: All gates green, parity note per changed file, benchmarks recorded for touched hot paths
        constraints_and_exclusions: Halt codes and matched strings frozen; exports imported outside the leaf keep names
      - leaf_slug: polish-hooks-pipeline
        leaf_file: 02p-polish-hooks-pipeline.md
        execution_mode: parallel
        summary: Polish hooks validation, pretool, posttool, userprompt, scripts, and types folders (~10.5k lines)
        scope: .claude/hooks/{validation,pretool,posttool,userprompt,scripts,types}/** only
        observed_symptom: Event-pipeline hook code with mixed idioms and unmeasured per-event overhead
        expected_behavior: Identical hook decisions and emissions with tighter types and faster per-event execution
        recommended_direction: Review against Part I; prioritize per-tool-event hot paths; benchmark before/after
        acceptance_criteria: All gates green, parity note per changed file, hot-path benchmarks recorded
        constraints_and_exclusions: Hook block/warn message tokens and halt codes frozen; cross-leaf exports keep names
      - leaf_slug: polish-hooks-tests
        leaf_file: 03p-polish-hooks-tests.md
        execution_mode: parallel
        summary: Polish 87 hook test files (~23.2k lines) with every assertion byte-frozen
        scope: .claude/hooks/tests/** only
        observed_symptom: Heavy copy-paste across test files; setup duplication obscures what each test proves
        expected_behavior: Same assertions and expected values verbatim, deduplicated setup, clearer test names
        recommended_direction: Extract shared in-leaf test helpers; consolidate duplicated scaffolding; never touch an expectation
        acceptance_criteria: hooks:selftest and all gates green; diff shows zero assertion/expected-value changes
        constraints_and_exclusions: Assertions, expected values, and fixture expectations byte-frozen; fixture corpora untouched
      - leaf_slug: polish-workflow-scripts
        leaf_file: 04p-polish-workflow-scripts.md
        execution_mode: parallel
        summary: Polish .claude/workflow/scripts (7 TS files, ~2.4k lines) of merge/docs/contracts tooling
        scope: .claude/workflow/scripts/** only
        observed_symptom: Workflow tooling scripts predate the quality standard
        expected_behavior: Identical script outputs and self-test results with cleaner structure
        recommended_direction: Review against Part I; keep one-line stdout contracts and self-test lanes byte-stable
        acceptance_criteria: All gates green including each script's --self-test; parity note per changed file
        constraints_and_exclusions: issues/.scripts is leaf 17's territory; script CLI contracts and matched output frozen
  - phase_folder: 02-skills
    parallelization_claim:
      files_disjoint: each leaf owns disjoint skill folders under .claude/skills/ grouped by prefix with no shared file
      runtime_independent: skills execute independently; frozen shared-library exports keep cross-skill contracts unchanged
      acceptance_independent: each leaf's fixture runners and scans execute on its own skill folders
    leaves:
      - leaf_slug: polish-shared-skills
        leaf_file: 05p-polish-shared-skills.md
        execution_mode: parallel
        summary: Polish skills/_shared, _principles, and _template (~24.1k lines of shared libraries and subroutines)
        scope: .claude/skills/{_shared,_principles,_template}/** excluding _fixtures
        observed_symptom: Highest-leverage shared surface; every skill leans on these libraries and subroutines
        expected_behavior: Identical library behavior and subroutine contracts with cleaner code and prose
        recommended_direction: Review code against Part I and subroutine prose against Part II; exports used by other leaves keep names
        acceptance_criteria: All gates green; parity note per changed file; consumers unaffected
        constraints_and_exclusions: Subroutine IDs and library INDEX contracts frozen; cross-leaf exported symbols keep names
      - leaf_slug: polish-admin-meta
        leaf_file: 06p-polish-admin-meta.md
        execution_mode: parallel
        summary: Polish admin-* and meta-* skills (~11.9k lines)
        scope: .claude/skills/admin-*/** and .claude/skills/meta-*/** excluding fixtures
        observed_symptom: Lifecycle and self-authoring skills with prose sprawl and mixed script idioms
        expected_behavior: Identical skill behavior and halt semantics with clearer instructions
        recommended_direction: SKILL.md and subroutines against Part II; scripts against Part I
        acceptance_criteria: All gates green including skills:scan; parity note per changed file
        constraints_and_exclusions: Frontmatter values frozen except description; dispatch tables and halt codes frozen
      - leaf_slug: polish-arch-cast
        leaf_file: 07p-polish-arch-cast.md
        execution_mode: parallel
        summary: Polish arch-* and cast-* skills (~18k lines)
        scope: .claude/skills/arch-*/** and .claude/skills/cast-*/** excluding fixtures
        observed_symptom: Architecture and reporting skills with verbose subroutine prose and untyped gate scripts
        expected_behavior: Identical outputs, gates, and HALT behavior with tighter prose and code
        recommended_direction: Part II for prose, Part I for scripts; JS→TS only where restructuring anyway
        acceptance_criteria: All gates green including affected fixture runners; parity note per changed file
        constraints_and_exclusions: Verification-gate registrations and gate names frozen; fixture corpora untouched
      - leaf_slug: polish-design-skills
        leaf_file: 08p-polish-design-skills.md
        execution_mode: parallel
        summary: Polish design-* skills (~13.4k lines)
        scope: .claude/skills/design-*/** excluding fixtures
        observed_symptom: Design pipeline skills with duplicated validation prose and mixed-language verify scripts
        expected_behavior: Identical component/mockup/composition contracts with cleaner material
        recommended_direction: Part II for prose, Part I for scripts; kit emission templates only with byte-identical output proof
        acceptance_criteria: All gates green including design fixture runners; parity note per changed file
        constraints_and_exclusions: Component contracts, coverage-contract strings, and canonical-section names frozen
      - leaf_slug: polish-astro-builder
        leaf_file: 09p-polish-astro-builder.md
        execution_mode: parallel
        summary: Polish dev-build-astro alone (~19.3k lines; the largest single skill)
        scope: .claude/skills/dev-build-astro/** excluding fixtures and test corpora
        observed_symptom: The build pipeline's verifier scripts and phase prose are the framework's densest single surface
        expected_behavior: Identical builds, gates, and HALT semantics with decomposed oversized scripts and tighter prose
        recommended_direction: Split oversized verify scripts within-leaf; Part II for phase/subroutine prose; kit templates need output-parity proof
        acceptance_criteria: All dev-build-astro fixture runners and gates green; parity note per changed file
        constraints_and_exclusions: All gate names, HALT codes, and contract strings frozen; emission templates need byte-identical proof
      - leaf_slug: polish-dev-rest
        leaf_file: 10p-polish-dev-rest.md
        execution_mode: parallel
        summary: Polish remaining dev-* skills (~9.7k lines; deploy, domains, pitch, anonymizer, indexer)
        scope: .claude/skills/dev-*/** except dev-build-astro, excluding fixtures
        observed_symptom: Deploy and infrastructure skills with connector code predating the quality standard
        expected_behavior: Identical deploy/purchase/anonymize behavior with cleaner connectors and prose
        recommended_direction: Part I for connector libraries; Part II for subroutine prose; schemas' structure frozen
        acceptance_criteria: All gates green including affected runners; parity note per changed file
        constraints_and_exclusions: Handoff schemas, halt codes, and API contracts frozen; no live operations exist to disturb
      - leaf_slug: polish-test-skills
        leaf_file: 11p-polish-test-skills.md
        execution_mode: parallel
        summary: Polish test-* skills (~22.2k lines of audit and verification skills)
        scope: .claude/skills/test-*/** excluding fixtures and test corpora
        observed_symptom: Audit skills carry the framework's judging logic in sprawling prose and scripts
        expected_behavior: Identical audit verdicts and report shapes with clearer criteria prose
        recommended_direction: Part II for audit criteria prose; Part I for runner scripts; report-shape strings frozen
        acceptance_criteria: All gates green including test-* fixture runners; parity note per changed file
        constraints_and_exclusions: Verdict vocabulary, report schemas, and gate names frozen
      - leaf_slug: polish-write-skills
        leaf_file: 12p-polish-write-skills.md
        execution_mode: parallel
        summary: Polish write-* skills (~15.3k lines)
        scope: .claude/skills/write-*/** excluding fixtures
        observed_symptom: Content skills with long methodology prose and duplicated humanizer guidance
        expected_behavior: Identical content contracts and validators with deduplicated prose
        recommended_direction: Part II for methodology prose; evidence-backed dedup against _shared libraries
        acceptance_criteria: All gates green including content-quality runners; parity note per changed file
        constraints_and_exclusions: Humanizer-contract rules and validator-matched strings frozen
  - phase_folder: 03-prose-config-bridges
    parallelization_claim:
      files_disjoint: leaves own disjoint sets - workflow prose, docs, workspaces+schemas+shared+root strays, and browser bridges
      runtime_independent: prose and config edits preserve all machine-parsed values; bridge code keeps its external contracts
      acceptance_independent: each leaf's verification (gates, contracts-verify, browser-core tests) runs on its own scope
    leaves:
      - leaf_slug: polish-workflow-prose
        leaf_file: 13p-polish-workflow-prose.md
        execution_mode: parallel
        summary: Polish .claude/workflow prose (~6k lines; orchestrator, runbooks, templates, guides)
        scope: .claude/workflow/**/*.md only
        observed_symptom: Orchestrator runbooks carry dense contract prose with duplicated canonical-lane explanations
        expected_behavior: Identical orchestration contracts with clearer runbook prose
        recommended_direction: Part II throughout; the normalize.ts coordinated-triple wording stays intact
        acceptance_criteria: contracts:verify and framework:verify green; parity note per changed file
        constraints_and_exclusions: Phase Contract vocabulary, halt codes, and forbidden-phrase-tested wording frozen
      - leaf_slug: polish-framework-docs
        leaf_file: 14p-polish-framework-docs.md
        execution_mode: parallel
        summary: Polish .claude/docs (28 docs, ~5.6k lines including the 477-line reference index)
        scope: .claude/docs/** only
        observed_symptom: Docs mix teaching and reference registers; index rows vary in density and style
        expected_behavior: Same facts and contracts; teaching docs keep their voice, reference docs read austere
        recommended_direction: Part II section 9 (document shapes) drives per-doc treatment; preserve ASCII teaching diagrams
        acceptance_criteria: All gates green; parity note per changed file; quality-standards.md itself exempt (just authored)
        constraints_and_exclusions: Teaching voice preserved; documented contract sentences that hooks/tests match stay frozen
      - leaf_slug: polish-workspaces-config
        leaf_file: 15p-polish-workspaces-config.md
        execution_mode: parallel
        summary: Polish workspaces, schemas, shared assets, small strays, and root files (~14k lines)
        scope: .claude/workspaces/**, .claude/schemas/**, .claude/shared/**, .claude/{agents,browser-packs,extensions,guides,scripts}/**, .claude/README.md, root CLAUDE.md, README.md, package.json scripts, tsconfig files
        observed_symptom: Blueprints, schema descriptions, and stray configs accumulated without a shared quality pass
        expected_behavior: Identical schema validation, blueprint phase behavior, and script wiring with cleaner text
        recommended_direction: Schema structure frozen, description text polishable; blueprint phase names frozen, narratives polishable
        acceptance_criteria: All gates green; schema-consuming tests unchanged; parity note per changed file
        constraints_and_exclusions: Every schema key/value/enum/default frozen; blueprint phase names and skill refs frozen
      - leaf_slug: polish-browser-bridges
        leaf_file: 16p-polish-browser-bridges.md
        execution_mode: parallel
        summary: Polish repo browser-core, integrations/, and the global browser-core skill in both mirrors (~16.8k lines)
        scope: .claude/browser-core/**, integrations/**, ~/.claude/skills/browser-core/**, ~/.codex/skills/browser-core/**
        observed_symptom: Bridge subsystems with their own npm test suites sit outside the bun gate chain and quality baseline
        expected_behavior: Identical CDP/rendering/integration behavior with cleaner adapter code and docs
        recommended_direction: Part I for adapter code (npm test suites are the parity instrument); Part II for integration docs; mirrors end identical
        acceptance_criteria: browser-core:test, browser-core:test-render, integrations:verify green; mirror parity diff clean; parity note per changed file
        constraints_and_exclusions: Canonical operation surface names frozen; config.yaml keys frozen; global edits mirrored to both copies
  - phase_folder: 04-lifecycle-law
    parallelization_claim:
      files_disjoint: sole leaf in its wave; owns global issue-skill folders in both mirrors plus repo issues/.scripts sync
      runtime_independent: runs only when no other leaf is in flight because it edits the series' own state machinery
      acceptance_independent: lifecycle self-tests, payload sync byte-identity, and mirror parity diffs verify this leaf alone
    dependency_barrier: all phase 01-03 leaves merged and no other leaf in flight before this leaf starts
    leaves:
      - leaf_slug: polish-issue-lifecycle
        leaf_file: 17s-polish-issue-lifecycle.md
        execution_mode: sequential
        summary: Polish all 8 global issue-series skills in both mirrors plus the init-issues payload and repo issues/.scripts sync (~13.6k lines)
        scope: ~/.claude/skills/{broadcast,check,consult,explain,implement,init,merge,seed}-issue*/** and the ~/.codex mirrors, plus repo issues/.scripts via the sanctioned sync lane
        observed_symptom: Lifecycle law prose and payload scripts predate the standard; init-issues mirrors show 106 lines of drift
        expected_behavior: Identical lifecycle semantics, state transitions, and skill behavior; mirrors role-swap-identical; repo scripts byte-match the payload
        recommended_direction: Part II for SKILL.md prose (mirror-paired edits), Part I for payload TS; investigate and reconcile init-issues drift; sync repo via bun run issues:pull-init-payload
        acceptance_criteria: lifecycle --self-test green, payload sync byte-identity green, mirror parity diff shows only role swaps, all repo gates green
        constraints_and_exclusions: Lifecycle phase names, CLI verbs, state.yaml fields, and locked skill templates frozen; edits land in both mirrors
  - phase_folder: 05-closeout
    is_integration_phase: true
    parallelization_claim:
      files_disjoint: sequential single-leaf integration phase
      runtime_independent: sequential single-leaf integration phase
      acceptance_independent: sequential single-leaf integration phase
    dependency_barrier: all prior leaves merged before closeout begins
    leaves:
      - leaf_slug: verify-series-closeout
        leaf_file: 18s-verify-series-closeout.md
        execution_mode: sequential
        summary: Full-gate sweep, reference-index drift audit, cross-leaf terminology consistency pass, standards spot-check, closeout report and broadcast
        scope: read-mostly across the whole repo and global mirrors; writes limited to index repairs, consistency fixes, and the closeout report
        observed_symptom: Seventeen independently merged leaves may have drifted stylistically or left stale index rows
        expected_behavior: Every gate green on the final tree; index truthful; terminology consistent; deviations documented
        recommended_direction: Run all gates and fixture runners; run audit-reference-index-drift plus manual sweep; sample ~10 files per leaf scope against quality-standards.md; write closeout report; broadcast
        acceptance_criteria: Full gate suite green, index audit clean or repaired, spot-check findings resolved or logged, closeout report written, closeout broadcast sent
        constraints_and_exclusions: No new polish scope; only reconciliation of what prior leaves left inconsistent
```

## Series-Wide Acceptance Criteria

- Every leaf: all repo gates green plus the leaf's scoped runners; per-file parity notes in the implementation plan; frozen surfaces byte-identical; evidence cited for every deletion.
- Global-mirror leaves: `.claude`/`.codex` copies end role-swap-identical; repo `issues/.scripts/` byte-matches the polished payload.
- Series end: closeout leaf's full sweep green; reference index truthful; per-leaf merge broadcasts plus one closeout broadcast sent.

## Constraints And Exclusions

- Functionality must absolutely stay the same; the only sanctioned exceptions are operator-flagged one-line fixes (Locked Decision 16).
- Excluded surfaces: test fixture corpora, `_fixtures/`, generated artifacts, `node_modules`, live project state under `.spec/`, and `issues/` work product other than the sanctioned `issues/.scripts` sync.
- `.claude/docs/quality-standards.md` is the governing standard; its Operator Layer wins conflicts.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/quality-standards.md`
- `.claude/workflow/orchestrator.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `package.json`

## Doc/Code Tensions

- `init-issues` mirrors differ by 106 lines (`~/.claude` 2781 vs `~/.codex` 2675) despite the mirrored-copy contract; leaf 17 investigates and reconciles.
- Neither `~/.claude` nor `~/.codex` is version-controlled; operator declined git init — mirror parity diffs are the only cross-check for global edits.
- The framework rule "always edit .ts, never .js" (CLAUDE.md) is contradicted by ~dozens of shipped `.js` gate scripts; operator locked conversion to restructuring-passes only.
