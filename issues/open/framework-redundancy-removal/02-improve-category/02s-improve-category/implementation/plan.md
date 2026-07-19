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

Pending first `check-issue` pass.

## Regression Checklist

- [ ] Workstream B: nine hook files edited; both `git-messages.ts` unions narrowed; test case deleted and fixture retargeted to `dev-optimize-queries` => `feat:`; `bun run hooks:typecheck` green.
- [ ] Workstream C: seven schema pattern sites across four files reduced to the eight-prefix set.
- [ ] Workstream A: four registry docs edited; `principles-improve.md` deleted with its `reference-index.md` row.
- [ ] Workstream D: `_template/SKILL.md`, five `meta-create-skill` surfaces, three `meta-update-skill-subroutines` surfaces, `skill-gap-analysis.md`, `agents/README.md` edited; rule pack deleted with both bindings removed.
- [ ] Bounded test sweep: `rg -n 'improve' .claude/hooks/tests/` — every hit classified against the planning `## Decision` criteria.
- [ ] Full-stem residue scan (covers bare `improve` in alternations and registries, not just `improve-`/`improvement`):
  - [ ] `rg -n --hidden -g '!issues/**' -g '!.git/**' 'improve' .` — every hit classifies as allowed prose per the planning criteria; blocking hits must be zero.
  - [ ] `rg -n --hidden -g '!issues/**' -g '!.git/**' 'principles-improve|\.spec/improvement' .` — zero hits.
  - [ ] `git status --short` — no untracked residue.
- [ ] `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify` all green on the final tree.
- [ ] Every prefix registry (root `CLAUDE.md`, `orchestrator.md`, `naming-convention.md`, `creating-components.md`, `llm-context.md`, hook regexes, schema patterns, authoring templates) lists exactly `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`.
- [ ] Preservation: `git diff` shows only removed tokens/rows on every multi-entry surface; `git-messages.ts` behavior for every surviving prefix unchanged and pinned by remaining tests; `test-audit-deliverable` still loads its remaining rule packs.

## Rollout Notes

To be filled at execution: the classified allowed-prose residue list and any `framework:verify` triage findings. No deployment surface exists; rollout is the merge itself via `merge-issue` after `check-issue` sign-off.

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

- Codex's implementation rebuttal asserted `rg` is unavailable in this checkout and proposed `git grep` as the executable scan form; verified diverged — ripgrep 14.1.1 is on PATH (`where.exe rg` in the synthesis pass), so the brief keeps `rg` commands. Codex's underlying coverage correction (full-stem `improve` scan, not just `improve-`/`improvement`) is adopted regardless.
- Planning-brief line references drifted twice in two days; this brief therefore carries no line numbers as edit instructions — token/symbol location only (inherited resolution from planning synthesis).

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; implementation planning pending.
- 2026-07-19: Implementation synthesis merged both consultant positions and rebuttals into this execution brief: workstream order B→C→A→D→scan→gates, `dev-optimize-queries` => `feat:` fixture retarget, full-stem residue scan with rg (Codex's rg-unavailable claim diverged on verification), coupling constraints made commit-shape-independent, all three gates recorded on the final tree.
