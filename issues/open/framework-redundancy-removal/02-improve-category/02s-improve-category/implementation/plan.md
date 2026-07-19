# Implementation Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `02-improve-category`
Issue root: `issues/open/framework-redundancy-removal/02-improve-category/02s-improve-category/`

## Inherited Intent Snapshot

- Requested change: delete the `improve` category from every contract surface — category table, naming registries, principles file, hook prefix special-cases, schemas, skill-authoring templates, category-owned rule packs, and their tests.
- Execution outcome sought: every prefix registry lists exactly `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`; no surface advertises, validates, routes, templates, or teaches the retired category; three green gates and a zero-blocking-hit residue scan prove it.
- Why this implementation matters now: the registries have already drifted (`llm-context.md` omits `improve` while three other surfaces include it), and the planning brief's line references drifted twice in two days — the longer the dead lane survives, the more surfaces re-teach it.
- Constraints and exclusions: other category rows and unrelated prefix handling stay untouched; incidental `improve` substrings in URLs or prose are out of scope; the learnings concept and the two skill retirements belong to sibling leaves 01 and 03.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Direct edits to existing registries only — no compatibility layer, migration path, helper module, or new dependency.
- Execution trigger: operator approval of this synthesis advances the leaf to `I-ready`; `implement-issue` then executes in the managed issue worktree.

## Implementation Scope

The approved planning inventory, executed as four ordered workstreams. All edits locate by token or symbol — line numbers in this brief are this-pass confirmations, not edit instructions (drift proven twice during planning).

- **Workstream B — hook code + tests (first):** nine hook files (`git-messages.ts`, `validate-handoff-schema.ts`, `validate-batch.ts`, `skill-naming.ts`, `posttool-task.ts`, `validate-skill-invocation.ts`, `validate-spec-path.ts`, `phase-actor.ts`, `skill-registry.ts`) plus `test-git-messages.ts` surgery. Includes narrowing `resolveBranchType`'s return union by dropping `'refactor/'` and `resolveCommitType`'s by dropping `'refactor'` — `improve-` is each value's sole producer.
- **Workstream C — schemas:** seven prefix-pattern sites across `agent.schema.yaml`, `batch.schema.yaml`, `skill.schema.yaml`, `state-workspace.schema.yaml` (four sites). No schema restructuring.
- **Workstream A — contract docs and registries:** `orchestrator.md` category row, `naming-convention.md` naming row, root `CLAUDE.md` prefix list, `creating-components.md` prefix list; delete `_principles/principles-improve.md` together with its `reference-index.md` row.
- **Workstream D — authoring templates and category surfaces:** `_template/SKILL.md`, five `meta-create-skill` surfaces, three `meta-update-skill-subroutines` surfaces, `meta-create-blueprint/libraries/skill-gap-analysis.md`, `agents/README.md`; delete `test-audit-deliverable/libraries/rules/improvement.md` together with both bindings (`SKILL.md` `libraries.required`, `kit/quickref.md` bindings).

## Non-Goals

- No behavior change for any surviving prefix: other category rows, prefix mappings, exempt prefixes, schema alternations, and template lists stay byte-identical apart from the removed tokens.
- No deletion of ordinary-English `improve`/`improvement` prose: `naming-convention.md` verb synonym, `framework-overview.md` meta-category description, `quality-standards.md`, `_principles/principles-meta.md`, `orchestrator/parallel.md`, and the legacy-snapshot fixture prose are classified exceptions, not targets.
- No new abstractions, helpers, or configuration for this cleanup.
- No touching sibling-leaf scope (learnings removal, skill retirements, series-wide verification).

## Deliverables

- All nine hook files free of `improve`/`improvement` category tokens; `git-messages.ts` unions narrowed; the improve-specific test case deleted; the shared `with summary` fixture retargeted to a live prefix.
- All seven schema pattern sites reduced to the eight-prefix alternation.
- Four registry docs edited; `principles-improve.md` and its index row gone.
- All authoring-template and category surfaces converged on the eight-prefix set; the audit rule pack deleted with both bindings removed.
- Verification record: three green gates plus the classified residue-scan output, recorded in this brief's `## Rollout Notes` at execution time.

## Risks

- **Intermediate broken trees at coupling boundaries.** `hooks:verify-libraries` (`scan-context-loading.ts`, chained inside `hooks:verify:core`) fails any tree where `libraries/rules/improvement.md` is deleted but a binding survives, or vice versa; the same logic applies to `principles-improve.md` and its `reference-index.md` row, and to hook code versus its pinning tests (`hooks:selftest`). Mitigation: the three coupling rules below are hard constraints regardless of commit count.
- **Partial registry cleanup.** Missing one regex, schema alternation, or template would keep the category exercisable or re-teach it. Mitigation: the named-surface checklist is the floor; the full-stem residue scan is the gate.
- **Over-broad prose deletion.** A blind lexical replacement would remove the `optimize` verb synonym and the meta-category description. Mitigation: delete only category-semantic uses; classify prose hits against the planning `## Decision` criteria.
- **Hidden prefix-set assertions in tests.** Mitigation: bounded sweep of `.claude/hooks/tests/` for the `improve` stem, classifying every hit.
- **`framework:verify` breadth.** It wraps a root-state guard plus `framework:verify:core`; an unrelated failure must be triaged and recorded here before merge, not waived, and must not expand this leaf's scope.

## Ordered Execution Structure

Execute via `implement-issue` in the managed issue worktree; consult artifacts stay in the control root.

1. **Workstream B — hook code + tests together.** Remove both `improve-` branches in `git-messages.ts` and narrow both return unions; remove the `improve`/`improvement` tokens from the other eight hook files; delete the `resolveBranchType: improve-* => refactor/` test case; retarget the `buildTaskCommitMessage: with summary` fixture to `skill: 'dev-optimize-queries'` expecting `feat: optimize database queries`, keeping its summary and co-author assertions (`dev-` => `'feat'` is the live mapping in `resolveCommitType`; the fixture's implementation-shaped summary matches the `dev` prefix). Run `bun run hooks:typecheck` as the union-narrowing smoke check before moving on.
2. **Workstream C — schemas.** Seven pattern sites across the four schema files. Independent of B: no runtime consumer re-validates artifacts at rest and no `improve-*` artifact exists on disk (planning-confirmed absence).
3. **Workstream A — contract docs and registries.** Four registry docs; `principles-improve.md` deleted in the same change as its `reference-index.md` row.
4. **Workstream D — authoring templates and category surfaces.** All template/checklist surfaces plus `agents/README.md`; the rule pack deleted in the same change as both bindings.
5. **Residue pass.** Bounded test sweep, then the full-stem residue scan (commands in `## Regression Checklist`), classifying every hit against the planning `## Decision` blocking/allowed criteria; record surviving prose hits in `## Rollout Notes`.
6. **Final gates.** Run all three approved commands on the final tree: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify`. The chain composition (`hooks:verify` already invokes `hooks:typecheck`; `framework:verify` invokes `hooks:verify:core`) makes the explicit typecheck redundant in machine terms, but the acceptance contract names three commands, so all three are recorded.

Coupling constraints (hard, independent of commit shape):

- Hook code and its pinning tests move together.
- `libraries/rules/improvement.md` and both of its bindings move together.
- `principles-improve.md` and its `reference-index.md` row move together.

Commit shape: per-workstream commits in the order above are the recommended mechanics — they give `check-issue` a layer-by-layer diff at zero extra cost — but commit count is not part of acceptance. `implement-issue` may collapse to fewer commits as long as every coupling constraint holds in every intermediate tree.

## Review Addendum

The environment exposed no agent-spawn tool, so the mandatory additional reviewer pass was completed as degraded self-QA against the final worktree diff and verification evidence.

- [x] Contract compliance: all four workstreams landed, including the two required deletion/binding coupling boundaries and the generated context-loading count.
- [x] Missed-file sweep: the full-stem scan found zero category-semantic residue; every remaining match is ordinary-English prose classified under `## Rollout Notes`.
- [x] Regression and preservation review: surviving git-message mappings, prefix entries, schema alternatives, audit rule bindings, and strict workspace-schema validation remained intact; focused tests and all three final gates passed.
- [x] Scope review: no new abstraction, helper, dependency, compatibility layer, or sibling-leaf change was introduced. Schema patch-version bumps, strict current-version fixture updates, and the generated coverage count are direct verification-contract consequences of the requested removals.
- [x] Duplication and naming review: no new clone family or naming convention was introduced; every executable prefix registry now uses the canonical eight-prefix set.
- [x] Quality evidence review: the 35-path inventory matches `git diff --name-status`; manual complexity and structure counts were reproduced from the two changed decision functions; unavailable cognitive, clone-density, and maintainability measurements are explicitly labeled with optional analyzers.
- [x] Verification-gap review: no unresolved checklist item or verification gap remains. Independent implementation review is still required through `check-issue`.

### Quality Self-Check

Assessed inventory from `git diff --name-status`, `git diff --numstat`, and the final worktree diff: 35 changed paths, 44 insertions, and 102 deletions. The TypeScript band covers the ten hook/runtime/test files plus `test-validate-mode-source.ts`; the schema/config band covers four schema YAML files and `subroutine-spec-template.yaml`; the Agent Markdown band covers the remaining modified Markdown contracts, templates, generated coverage report, root `CLAUDE.md`, and the two deleted category-owned Markdown files. No file, export, dependency, abstraction, or clone family was added. The direct dependency changes are the deleted principles file with its index row, the deleted audit rule pack with both bindings and generated coverage count, the narrowed workspace schema with its strict current-version fixtures, and the removed git-message branches with their pinning tests.

- AQ-COMPLEXITY-01 — low — Complexity — manual McCabe counting on the only changed decision functions measured `resolveBranchType` at 10 and `resolveCommitType` at 10 after branch removal, at the advisory threshold of 10; counted constructs were each `if` plus each short-circuit `||`, with no remedy required.
- AQ-STRUCTURE-01 — low — Nesting, function size, and signature width — manual inspection measured both changed decision functions at maximum nesting 1, under 20 physical lines, and one declared parameter, below thresholds of 4, 50, and 3; all other TypeScript changes are constants, regexes, fixture values, or deleted branches.
- AQ-COGNITIVE-01 — low — Readability — Sonar cognitive complexity was not measured because the repository has no configured Sonar-compatible analyzer; the smallest optional analyzer is `eslint-plugin-sonarjs`, and the diff removes rather than adds control flow.
- AQ-DRY-01 — low — Duplication — numeric duplicate-line density was not measured because the repository has no configured clone analyzer; `jscpd` is the smallest optional analyzer. The diff updates existing parallel prefix registries in place and introduces no new clone family or re-inlined constant.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased Maintainability Index was not measured because no configured tool produced Halstead Volume for the changed TypeScript; the diff removes two branches and no function grows.
- AQ-DEAD-CODE-01 — low — Dead code — `git grep -n -I -E 'principles-improve|\.spec/improvement|improve-' -- . ':(exclude)issues/**'` returned zero hits; the two unreachable `refactor` union members, two dead files, and their bindings were removed, with no new exports or dependencies.
- AQ-CHURN-01 — low — Churn and elegance — `git diff --shortstat` measured net deletion (44 insertions, 102 deletions); there are no new abstractions, comments, or moved/copied blocks, and the changes preserve existing seams.
- AQ-MARKDOWN-01 — low — Agent Markdown — size growth is not applicable to this diff because every hand-authored Agent Markdown change removes a category token, row, or binding; heading structure is unchanged, and the only generated-report edit changes the audit library count from 7 to 6.
- AQ-PERFORMANCE-01 — low — Execution speed — no timing budget applies to this registry cleanup; qualitative hot-loop inspection found no added loop, allocation, I/O, or recomputation, and runtime branch counts decrease.

## Regression Checklist

- [x] Workstream B: nine hook files edited; both `git-messages.ts` unions narrowed; test case deleted and fixture retargeted to `dev-optimize-queries` => `feat:`; `bun run hooks:typecheck` green.
- [x] Workstream C: seven schema pattern sites across four files reduced to the eight-prefix set; patch versions bumped and strict current-version workspace fixtures updated.
- [x] Workstream A: four registry docs edited; `principles-improve.md` deleted with its `reference-index.md` row.
- [x] Workstream D: `_template/SKILL.md`, five `meta-create-skill` surfaces, three `meta-update-skill-subroutines` surfaces, `skill-gap-analysis.md`, `agents/README.md` edited; rule pack deleted with both bindings removed; generated context-loading coverage updated from 7 to 6 libraries.
- [x] Bounded test sweep: `git grep -n -I 'improve' -- .claude/hooks/tests/` — every hit classified against the planning `## Decision` criteria.
- [x] Full-stem residue scan (covers bare `improve` in alternations and registries, not just `improve-`/`improvement`):
  - [x] `git grep -n -I -E 'improve|improvement' -- . ':(exclude)issues/**'` — every hit classifies as allowed prose per the planning criteria; blocking hits are zero.
  - [x] `git grep -n -I -E 'principles-improve|\.spec/improvement|improve-' -- . ':(exclude)issues/**'` — zero hits.
  - [x] `git status --short --untracked-files=all` — no untracked residue.
- [x] `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify` all green on the final tree.
- [x] Every prefix registry (root `CLAUDE.md`, `orchestrator.md`, `naming-convention.md`, `creating-components.md`, `llm-context.md`, hook regexes, schema patterns, authoring templates) lists exactly `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`.
- [x] Preservation: `git diff` shows only required category-token/row removals plus schema patch-version and strict-fixture updates; `git-messages.ts` behavior for every surviving prefix is unchanged and pinned by remaining tests; `test-audit-deliverable` still loads its six remaining rule packs.

## Rollout Notes

The blocking scan `git grep -n -I -E 'principles-improve|\.spec/improvement|improve-' -- . ':(exclude)issues/**'` returned zero hits. The full-stem scan's remaining matches are ordinary-English prose only: controlled-verb guidance and quality prose under `.claude/docs/`; legacy snapshot prose under `.claude/hooks/tests/fixtures/`; surviving category principles; shared methodology/design libraries; skill guidance, examples, audit recommendation prose, and workspace reference packs. None registers, validates, routes, templates, or loads an `improve` category.

Final `hooks:typecheck`, `hooks:verify`, and `framework:verify` runs passed. Triage during execution found two live-contract requirements omitted by the brief: the schema producer gate required patch-version bumps on all four changed schemas, and strict workspace-schema fixtures had to move to `1.1.1` so they did not enter compatibility mode. An initial `hooks:verify` run also materialized the ignored root sentinel from an absent state; rerunning against the stable sentinel passed, and the final framework gate passed under the same root-state guard. No deployment surface exists; rollout is the merge itself via `merge-issue` after `check-issue` sign-off.

## Done Means

No framework surface — doc, hook, schema, template, or rule pack — advertises, validates, routes, or teaches an `improve` category; every prefix registry lists the same eight live prefixes; all three gates are green and the full-stem residue scan returns zero blocking hits, with allowed prose hits recorded above.

## Grounding Anchors

- `.claude/hooks/infrastructure/git-messages.ts` - `resolveBranchType`/`resolveCommitType` improve branches, sole-producer union members, and the live `dev-` => `feat` mapping for the fixture retarget.
- `.claude/hooks/tests/test-git-messages.ts` - the improve-specific case and the `buildTaskCommitMessage: with summary` fixture to retarget.
- `.claude/hooks/validation/validate-spec-path.ts`, `.claude/hooks/infrastructure/skill-registry.ts` - paired `improve: 'improvement'` map entries, name patterns, and path regexes.
- `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/validation/validate-batch.ts`, `.claude/hooks/validation/skill-naming.ts`, `.claude/hooks/posttool/posttool-task.ts`, `.claude/hooks/validation/validate-skill-invocation.ts`, `.claude/hooks/infrastructure/phase-actor.ts` - remaining hook prefix registries.
- `.claude/schemas/agent.schema.yaml`, `.claude/schemas/batch.schema.yaml`, `.claude/schemas/skill.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml` - the seven schema pattern sites.
- `.claude/skills/test-audit-deliverable/SKILL.md`, `.claude/skills/test-audit-deliverable/kit/quickref.md` - the exactly-two rule-pack bindings; other `improvement` hits in that skill are prose-only.
- `package.json` - gate composition: `hooks:verify:core` chains `hooks:typecheck && hooks:typecheck:state-fixtures && hooks:selftest && hooks:parity && hooks:verify-libraries && hooks:verify-mojibake && test:image-prop-wiring`; `hooks:verify-libraries` runs `scan-context-loading.ts`; `framework:verify` wraps a root-state guard plus `framework:verify:core`.
- `.claude/docs/reference-index.md` - configured grounding index; principles-improve row coupled to the file deletion.
- Planning inventory anchors inherited from `planning/plan.md` `## Grounding Anchors` for the doc/template surfaces.

## Doc/Code Tensions

- The synthesis pass found ripgrep 14.1.1 through `where.exe rg`, but the managed implementation worktree's Git Bash environment returns `rg: command not found`; implementation uses equivalent `git grep` scans plus `git status --short` for untracked residue while preserving the full-stem coverage requirement.
- The brief required schema pattern edits without naming version changes, while the live `test:schema-version-bumps` gate rejects content changes without top-level version bumps. The four schemas receive patch-version bumps, matching the repository's prior dead-contract cleanup precedent; no live `improve-*` artifact requires migration. The workspace-schema current-version fixtures move with that bump so strict validation remains exercised instead of silently entering compatibility mode.
- Planning-brief line references drifted twice in two days; this brief therefore carries no line numbers as edit instructions — token/symbol location only (inherited resolution from planning synthesis).

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; implementation planning pending.
- 2026-07-19: Implementation synthesis merged both consultant positions and rebuttals into this execution brief: workstream order B→C→A→D→scan→gates, `dev-optimize-queries` => `feat:` fixture retarget, full-stem residue scan with rg (Codex's rg-unavailable claim diverged on verification), coupling constraints made commit-shape-independent, all three gates recorded on the final tree.
- 2026-07-19: Implementation quality self-check recorded the 35-path deletion-focused diff, measured changed-function complexity, and documented non-applicable or unavailable advisory dimensions.
- 2026-07-19: Mandatory QA ran as degraded self-review because no agent-spawn tool was available; all implementation and regression checklist items were verified and closed.
