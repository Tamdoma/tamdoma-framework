# Position

The approved planning decision is implementation-ready, but the execution brief is still its materialization scaffold. Implementation synthesis should therefore promote the planning contract into `implementation/plan.md` without changing its scope: one atomic removal of the dead `improve` category across documentation, hooks, schemas, authoring templates, and the audit rule pack.

This is a coordinated contract edit rather than a feature migration. The live vocabulary source already defines the canonical eight prefixes as `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, and `write`; every edited registry should converge on that exact set. (`.claude/docs/llm-context.md` `### Skills`)

The runtime work is mechanically broad but locally simple. Nine hook files independently encode the retired prefix or its `improvement` category mapping, so implementation should edit those existing registries directly rather than introduce a new abstraction solely for this cleanup. (`.claude/hooks/validation/validate-batch.ts` `AGENT_PREFIX_PATTERN`; `.claude/hooks/validation/skill-naming.ts` `VALID_PREFIXES`; `.claude/hooks/posttool/posttool-task.ts` `SKILL_PREFIX_PATTERN`; `.claude/hooks/validation/validate-skill-invocation.ts` `SKILL_PREFIX_PATTERN`; `.claude/hooks/validation/validate-spec-path.ts` `PREFIX_TO_CATEGORY`; `.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/infrastructure/skill-registry.ts` `PREFIX_TO_CATEGORY`; `.claude/hooks/validation/validate-handoff-schema.ts` `BUSINESS_DATA_EXEMPT_PREFIXES`; `.claude/hooks/infrastructure/git-messages.ts` `resolveBranchType`)

The `git-messages.ts` correction must include its types and tests. `improve-` is the only branch producing `refactor/` and `refactor`, while `meta-` already produces `chore/` and `chore`; removing the dead branch therefore makes the two `refactor` union members unreachable and provides a surviving prefix for the shared summary/co-author fixture. (`.claude/hooks/infrastructure/git-messages.ts` `resolveBranchType`; `.claude/hooks/infrastructure/git-messages.ts` `resolveCommitType`; `.claude/hooks/tests/test-git-messages.ts` `buildTaskCommitMessage: with summary`)

# Recommended Direction

Execute four ordered workstreams in one implementation patch:

1. **Runtime and tests:** remove `improve`/`improvement` from the nine hook registries, narrow both git-message return unions, delete the improve-specific branch-type test, and retarget the shared summary/co-author case to a `meta-*` skill expecting `chore`. Preserve every surviving prefix branch and assertion. (`.claude/hooks/infrastructure/git-messages.ts`; `.claude/hooks/tests/test-git-messages.ts`)
2. **Schemas:** remove `improve` from all seven pattern sites in the four named YAML schemas. Make no schema restructuring changes. (`.claude/schemas/agent.schema.yaml`; `.claude/schemas/batch.schema.yaml`; `.claude/schemas/skill.schema.yaml`; `.claude/schemas/state-workspace.schema.yaml`)
3. **Docs, templates, and owned files:** converge the category registries and authoring templates on the canonical eight-prefix set; delete `principles-improve.md` and its reference-index row; delete the improvement audit rule and remove both default-load bindings. (`CLAUDE.md`; `.claude/workflow/orchestrator.md` `## Skill-Category Mapping`; `.claude/docs/naming-convention.md` `## Skill Naming`; `.claude/docs/creating-components.md`; `.claude/docs/reference-index.md`; `.claude/skills/_principles/principles-improve.md`; `.claude/skills/test-audit-deliverable/SKILL.md` `libraries.required`; `.claude/skills/test-audit-deliverable/kit/quickref.md` `bindings`)
4. **Residue and verification:** run a high-signal structural scan first, then a lexical `improve`/`improvement` scan whose remaining hits are classified by the planning decision. Run `hooks:typecheck`, `hooks:verify`, and `framework:verify` only after the structural residue is clean; all three commands are registered project gates. (`package.json` `scripts`)

Use symbols and exact tokens to locate edits. The planning pass already observed line-number drift, while the live symbols remain stable.

# Risks

- **Partial registry cleanup:** missing one regex, schema alternation, or authoring template would keep the retired category exercisable or teach it again. Mitigate with the named-file checklist plus the final structural scan.
- **Over-broad prose deletion:** a blind lexical replacement would remove ordinary English such as the `optimize` synonym and the meta-category description. Mitigate by deleting only category-semantic uses and recording prose-only scan hits as allowed exceptions. (`.claude/docs/naming-convention.md` `Improve performance`; `.claude/docs/framework-overview.md` `meta-` category)
- **Dangling required library:** deleting the audit rule without removing both bindings would leave `test-audit-deliverable` pointing to a missing default-loaded file. (`.claude/skills/test-audit-deliverable/SKILL.md` `libraries.required`; `.claude/skills/test-audit-deliverable/kit/quickref.md` `bindings`)
- **False type/test residue:** removing only the runtime branches would leave unreachable `refactor` union members and an obsolete fixture expectation. (`.claude/hooks/infrastructure/git-messages.ts`; `.claude/hooks/tests/test-git-messages.ts`)
- **Execution-brief drift:** `implementation/plan.md` is still a pending scaffold despite the `I-draft` lifecycle phase. Synthesis must replace it with the inherited ordered contract before execution is declared ready.

# Simpler Alternative

There is no smaller safe scope than the approved full-breadth removal. The simplest implementation is the direct one: edit the existing lists and patterns, delete the two category-owned files, retarget one shared test, and add no compatibility layer, migration path, helper module, or new dependency.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the approved planning decision before implementation synthesis; retain the exact scope, exclusions, scan criteria, and three verification gates.
- [ ] Remove runtime category handling from all nine named hook files.
- [ ] Narrow `resolveBranchType` and `resolveCommitType` return unions after deleting their `improve-` branches.
- [ ] Delete only the improve-specific git-message test; retarget the summary/co-author fixture to `meta-*` => `chore`.
- [ ] Remove `improve` from all seven schema pattern sites across four schemas.
- [ ] Update the root instructions, orchestrator table, naming guide, component guide, reference index, agent categories, blueprint guidance, subroutine guidance, and skill-authoring templates.
- [ ] Delete `.claude/skills/_principles/principles-improve.md`.
- [ ] Delete `.claude/skills/test-audit-deliverable/libraries/rules/improvement.md` and remove both bindings.
- [ ] Run the deterministic structural and lexical residue scans outside `issues/`, including fixtures; classify only non-category prose as allowed.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify`.
- [ ] Review the final diff for preservation of every surviving category, mapping, schema alternative, template entry, audit rule, and shared test behavior.

## Rebuttal Addendum

Claude's ordering and coupling analysis is useful, and I adopt two concrete refinements: move hook code and its pinning tests together, and retarget the summary/co-author fixture to `dev-optimize-queries` expecting `feat:` because that surviving prefix matches the fixture's implementation-shaped summary better than my proposed `meta-*` replacement. The live mapping confirms `dev-*` resolves to `feat`, while the fixture separately preserves summary and co-author coverage. (`.claude/hooks/infrastructure/git-messages.ts` `resolveCommitType`; `.claude/hooks/tests/test-git-messages.ts` `buildTaskCommitMessage: with summary`)

Three corrections should enter synthesis:

1. **The proposed residue commands do not cover the approved blocking set.** Searching `\bimprove-`, `improvement`, and the two owned paths misses bare `improve` values in regex alternations and prefix registries, including all seven schema patterns and the `PREFIX_TO_CATEGORY`/path-regex surfaces. (`.claude/schemas/agent.schema.yaml`; `.claude/schemas/batch.schema.yaml`; `.claude/schemas/skill.schema.yaml`; `.claude/schemas/state-workspace.schema.yaml`; `.claude/hooks/validation/validate-spec-path.ts` `PREFIX_TO_CATEGORY`; `.claude/hooks/infrastructure/skill-registry.ts` `SKILL_NAME_PATTERN`) The final lexical scan must search the full `improve` stem outside `issues/`, then classify every remaining hit using the planning decision. In this checkout `rg` is unavailable, so the executable form should use the existing Git toolchain, for example `git grep -n -I -E 'improve|improvement' -- . ':(exclude)issues/**'`, supplemented by `git status --short` for untracked residue.
2. **Run all three approved gates on the final tree.** `hooks:verify` does invoke `hooks:typecheck`, and `framework:verify` invokes `hooks:verify:core`, so Claude's dependency reading is correct. (`package.json` `hooks:verify:core`; `package.json` `framework:verify:core`) But the approved acceptance contract names three explicit commands. A mid-pass typecheck is a useful smoke check, not a substitute for recording `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify` after every workstream is complete.
3. **Preserve coupling requirements without making commit count part of acceptance.** The rule pack and its two bindings must move together, as must `principles-improve.md` and its index row; those live dependencies are confirmed. (`.claude/skills/test-audit-deliverable/SKILL.md` `libraries.required`; `.claude/skills/test-audit-deliverable/kit/quickref.md` `bindings`; `.claude/docs/reference-index.md` principles row) Four review commits are optional implementation mechanics. The execution contract should require one coherent final patch and the named coupling boundaries, while leaving one-versus-several commits to `implement-issue` so commit shape cannot block an otherwise correct implementation.

With those corrections, the positions converge: direct edits only, code/tests first, schemas and documentation/template surfaces next, coupled deletions, deterministic full-stem classification, and all three final verification gates.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; independent position pending.
- 2026-07-19: Codex wrote the initial implementation position from the approved planning decision and freshly confirmed live contract surfaces.
- 2026-07-19: Codex completed implementation rebuttal round 1, adopting Claude's fixture retarget and coupling order while correcting residue-scan coverage, final-gate timing, and commit-shape requirements.
