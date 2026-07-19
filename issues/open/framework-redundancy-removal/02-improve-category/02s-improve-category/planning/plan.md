# Planning Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `02-improve-category`
Issue root: `issues/open/framework-redundancy-removal/02-improve-category/02s-improve-category/`

## User Intent Snapshot

Remove the improve skill category that has zero skills, zero usage, and a lane referenced nowhere else.

- Requested change: delete the `improve` category from every contract surface — category table, naming registries, principles file, hook prefix special-cases, schemas, skill-authoring templates, category-owned rule packs, and their tests.
- Outcome sought: every prefix registry lists the identical live prefix set, and no surface teaches agents a category that cannot be exercised.
- Why this matters now: the prefix registries have already drifted (`llm-context.md` omits `improve` while three other surfaces include it), which is the predictable end state of unexercised contracts.
- Constraints and exclusions: other category rows and unrelated prefix handling stay untouched; incidental `improve` substrings in URLs or prose are out of scope.
- Decision trigger: the operator settled full-breadth removal in the materialization grill round; both consultants have converged after one independent round, one rebuttal round, and one operator-requested deeper round. Planning is decided.

## Observed Symptom

The category table advertises an improve lane and a nonexistent example skill, two hooks special-case the improve- prefix, and the prefix registries already disagree about whether improve exists, while zero improve-* skills or usage traces exist anywhere.

Concrete evidence (materialization pass plus both independent consultant passes):

- `orchestrator.md:50` advertises `improve | improvement | /.spec/improvement/ | _principles/principles-improve.md | improve-harden-hooks`; no `improve-*` skill exists on disk and `/.spec/improvement/` is referenced nowhere else.
- `naming-convention.md:28` lists `improve | Optimization | improve-optimize-routing` — a second nonexistent example skill.
- The root project instructions (`CLAUDE.md:12` conventions section) include `improve` in the skill-prefix list.
- `llm-context.md:145` omits `improve` from its allowed-prefix list — confirmed registry drift.
- `git-messages.ts` maps `improve-` to `refactor` in `resolveBranchType` and `resolveCommitType`; `validate-handoff-schema.ts` exempts the `improve-` prefix in `BUSINESS_DATA_EXEMPT_PREFIXES` (line 141); `test-git-messages.ts:48-49,143` pin both behaviors.
- The `improve` prefix and `improvement` category token are hardwired across nine hook files, four schema files, one component-authoring doc, six skill-authoring template surfaces, three category-registry docs, and one default-loaded audit rule pack (full inventory in `## Scope Of The Leaf`).

## Expected Behavior

No contract surface advertises an improve category, lane, principles file, prefix special-case, schema pattern, authoring template option, or category rule pack, and all prefix registries list the same live set.

Expanded: after this leaf merges, the category table, naming convention, root project instructions, component guide, and `llm-context.md` all carry the identical prefix set (`admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`); no hook regex, category map, exemption list, schema pattern, or authoring template mentions `improve`/`improvement` as a category token; `_principles/principles-improve.md`, its index row, and `test-audit-deliverable/libraries/rules/improvement.md` with both bindings are gone; hook tests assert the reduced set; `git-messages.ts` return unions no longer declare unreachable `refactor` states.

## Scope Of The Leaf

Full-breadth removal across four layers (operator-settled; union of both consultant inventories). Line numbers are locator hints only — implementation locates every edit by token or symbol, not by line.

- **Layer 1 — contract docs and registries:** `.claude/workflow/orchestrator.md:50` (category-table row); `.claude/docs/naming-convention.md:28` (naming row); root `CLAUDE.md:12` (prefix list); `.claude/docs/creating-components.md:24` (prefix list); `.claude/docs/reference-index.md:237` (principles-improve row); `.claude/skills/_principles/principles-improve.md` (delete).
- **Layer 2 — hook code and tests:** `.claude/hooks/infrastructure/git-messages.ts` (`resolveBranchType`, `resolveCommitType` improve branches plus unreachable `refactor/`/`refactor` union members); `.claude/hooks/validation/validate-handoff-schema.ts:141` (`BUSINESS_DATA_EXEMPT_PREFIXES`); `.claude/hooks/validation/validate-batch.ts:99` (`AGENT_PREFIX_PATTERN`); `.claude/hooks/validation/skill-naming.ts:13,61,109` (comment, `VALID_PREFIXES`, `SKILL_NAME_PATTERN`); `.claude/hooks/posttool/posttool-task.ts:47` (`SKILL_PREFIX_PATTERN`); `.claude/hooks/validation/validate-skill-invocation.ts:31,34` (`SKILL_PREFIX_PATTERN`, `YOU_ARE_SKILL_PATTERN`); `.claude/hooks/validation/validate-spec-path.ts:17,109,122,132` (`improve: 'improvement'` map, skill pattern, `improvement` category entries); `.claude/hooks/infrastructure/phase-actor.ts:529` (`improvement` category); `.claude/hooks/infrastructure/skill-registry.ts:63,70,109,111` (`SKILL_NAME_PATTERN`, `PREFIX_TO_CATEGORY`, path regexes); `.claude/hooks/tests/test-git-messages.ts:48-49,143` (prefix-specific case deleted, `with summary` fixture retargeted).
- **Layer 3 — schemas:** `.claude/schemas/agent.schema.yaml:14`, `.claude/schemas/batch.schema.yaml:28`, `.claude/schemas/skill.schema.yaml:13`, `.claude/schemas/state-workspace.schema.yaml:64,99,159,167` — seven prefix patterns.
- **Layer 4 — skill-authoring and category surfaces:** `.claude/skills/_template/SKILL.md:29` (workspace list); `.claude/skills/meta-create-skill/kit/skill-template.md:10`, `kit/partitioned-skill-template.md:10`, `libraries/skill-quickref.md:61`, `subroutines/phases/whole-skill-default.md:131,204,537`; `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md:106`, `subroutines/spec/validate-schema.md:77`, `kit/subroutine-spec-template.yaml:24`; `.claude/skills/meta-create-blueprint/libraries/skill-gap-analysis.md:36`; `.claude/agents/README.md:26`; `.claude/skills/test-audit-deliverable/` (delete `libraries/rules/improvement.md`, unbind `SKILL.md` `libraries.required` and `kit/quickref.md` bindings).

## Non-Goals

- Do not touch other category rows or unrelated prefix handling in `git-messages.ts` and `validate-handoff-schema.ts`.
- Incidental `improve` substrings in URLs, prose, or fixture narrative text are out of scope; the known legacy-snapshot prose hits are classified exceptions, not deletion targets (see scan criteria).
- The learnings concept and the two skill retirements belong to sibling leaves 01 and 03.
- `naming-convention.md:52` uses "improve" as a plain-English verb synonym under `optimize`; that is prose, not the category, and stays. Same for `framework-overview.md:284` ("Improve the framework itself" describing the meta category) and generic quality prose in `quality-standards.md` and `_principles/principles-meta.md`.

## Deliverables

- Layer 1: category-table row, naming row, root `CLAUDE.md` prefix entry, `creating-components.md` prefix entry removed; `_principles/principles-improve.md` deleted; `reference-index.md` row removed.
- Layer 2: `improve`/`improvement` removed from every hook prefix regex, category map, and exemption list across all nine hook files; `git-messages.ts` return unions narrowed by removing the unreachable `'refactor/'` and `'refactor'` members; prefix-specific test case deleted; `with summary` fixture retargeted to a live prefix with its real expected commit type.
- Layer 3: `improve` removed from all seven schema prefix patterns across four schema files.
- Layer 4: `improve`/`improvement` removed from all authoring templates, checklists, and category registries; `test-audit-deliverable` rule pack deleted with both bindings removed.
- Verification: all three registered gates pass and the deterministic residue scan returns zero blocking hits.

## Inputs Reviewed

- Parent seed `issues/open/framework-redundancy-removal.md`.
- Operator-locked decisions inherited from the seed: `llm-context.md`'s already-improve-free prefix list is the canonical set.
- Both consultant independent positions, both round-1 rebuttals, and both operator-requested round-2 responses (`planning/claude.md`, `planning/codex.md`).
- Grounded live surfaces listed under `## Grounding Anchors`.

## Findings

- The `improve` category is not two special-cases plus docs; it spans four layers — docs/registries, nine hook files, four schema files, and the skill-authoring path — roughly thirty distinct token sites. The seed's acceptance criterion ("every prefix registry lists the identical live prefix set") already implied this breadth; the seed's scope list understated it.
- `improve-` is the sole producer of `'refactor/'` in `resolveBranchType` and `'refactor'` in `resolveCommitType`; no other prefix branch returns either value, so branch removal without union narrowing would leave the declared return types describing unreachable states.
- `test-git-messages.ts:48-49` exists solely to pin the dead prefix mapping (delete); the `buildTaskCommitMessage: with summary` case at `:143` also pins summary selection and co-author rendering (retarget, never delete).
- The `improvement` category token and the `improve` prefix token travel together in `validate-spec-path.ts` and `skill-registry.ts` family/category maps; removing one without the other leaves a dangling map entry.
- `test-audit-deliverable` default-loads `libraries/rules/improvement.md` through both `SKILL.md` `libraries.required` and `kit/quickref.md` bindings; deleting the file without both bindings leaves the skill pointing at a missing required library.
- No `improve-*` skill or handoff artifact exists anywhere on disk, so tightening schema patterns cannot reject any live artifact.

## Recommended Direction

Delete the category across all four layers in one atomic pass, treating `llm-context.md`'s already-improve-free prefix list as the canonical set, narrowing the `git-messages.ts` return unions, retargeting rather than deleting shared-coverage tests, and gating on all three registered verification commands plus a deterministic category-aware residue scan.

Reasoning: zero `improve-*` skills exist, zero usage traces appear, and the registries have already drifted. A partial pass fails the leaf's own acceptance criterion and leaves authoring surfaces re-teaching the retired prefix, guaranteeing new drift. The edits are mechanical single-token removals sharing one regression gate, so splitting them buys no risk reduction.

## Judge Synthesis

Both consultants converged on every material point across one independent round, one rebuttal round, and one operator-requested deeper round. The synthesis unions the two inventories and adopts each side's verified corrections; no fork required operator escalation.

- Inventory (merged): Codex's independent pass added the agent/meta category registries and the audit rule pack; Claude's independent pass added the schema layer and the skill-authoring templates. Each side adopted the other's additions in rebuttal. The merged scope is the union.
- Union narrowing (Codex, adopted by Claude after live verification): remove the unreachable `refactor` return-union members with the branches.
- Test handling (Codex's sharper split, adopted by Claude): delete only the prefix-specific case; retarget the shared-coverage fixture to a live prefix with its real expected type — no dead `refactor` expectation survives.
- Residue scan (merged): Codex's scan-fixtures-and-classify beats Claude's initial directory exclusion; Claude's boundary note makes the classification deterministic (criteria below) rather than a per-run judgment call.
- Verification (Codex, adopted by Claude): all three registered gates — `hooks:typecheck`, `hooks:verify`, `framework:verify` — because the change spans TypeScript hooks, YAML schemas, skill-library bindings, templates, and indexed docs.

## Decision

Approved for synthesis: one atomic full-breadth removal pass across all four layers, with token-based edit location, union narrowing in `git-messages.ts`, retargeted shared tests, the deterministic residue-scan criteria below, and the three-gate verification. Awaiting operator approval to begin implementation planning.

Deterministic residue-scan criteria (blocking vs. allowed):

- Blocking (must be zero after the pass, scanning everything outside `issues/` including test fixtures): `improve-` as an identifier, prefix, or example skill name; `improvement` as a category, list, map, or template value that registers, validates, routes, templates, or loads the category; `principles-improve`; `/.spec/improvement/`; the audit rule-pack path or its bindings; the fake examples `improve-harden-hooks` and `improve-optimize-routing`.
- Allowed (classified exceptions, recorded not deleted): ordinary English uses of improve/improved/improves/improvement in prose that do not register, validate, route, template, or load the category — including `naming-convention.md:52`, `framework-overview.md:284`, `quality-standards.md`, `_principles/principles-meta.md`, `orchestrator/parallel.md:478`, and the legacy-snapshot prose in `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt` and `write-content.txt`.

## Detailed Checklist

- [ ] Workstream A — contract docs and registries (locate by token, not line):
  - [ ] Remove the `improve` row from `orchestrator.md` `## Skill-Category Mapping`.
  - [ ] Remove the `improve` row from `naming-convention.md` `## Skill Naming` (leave the verb synonym at line 52).
  - [ ] Remove `improve` from the root `CLAUDE.md` conventions prefix list.
  - [ ] Remove `improve` from the `creating-components.md` prefix list.
  - [ ] Delete `.claude/skills/_principles/principles-improve.md`; remove its `reference-index.md` row.
- [ ] Workstream B — hook code:
  - [ ] `git-messages.ts`: remove both `improve-` branches; narrow `resolveBranchType`'s return union by dropping `'refactor/'` and `resolveCommitType`'s by dropping `'refactor'`.
  - [ ] `validate-handoff-schema.ts`: remove `'improve-'` from `BUSINESS_DATA_EXEMPT_PREFIXES`; remaining three entries byte-identical.
  - [ ] `validate-batch.ts` `AGENT_PREFIX_PATTERN`.
  - [ ] `skill-naming.ts`: comment, `VALID_PREFIXES` entry, `SKILL_NAME_PATTERN`.
  - [ ] `posttool-task.ts` `SKILL_PREFIX_PATTERN`.
  - [ ] `validate-skill-invocation.ts`: `SKILL_PREFIX_PATTERN` and `YOU_ARE_SKILL_PATTERN`.
  - [ ] `validate-spec-path.ts`: `improve: 'improvement'` map entry, skill pattern, both `improvement` category-list entries.
  - [ ] `phase-actor.ts`: `'improvement'` category entry.
  - [ ] `skill-registry.ts`: `SKILL_NAME_PATTERN`, `PREFIX_TO_CATEGORY` entry, both path regexes.
- [ ] Workstream B tests:
  - [ ] Delete the `resolveBranchType: improve-* => refactor/` case (`test-git-messages.ts:48-49`).
  - [ ] Retarget the `buildTaskCommitMessage: with summary` fixture (`skill: 'improve-perf'`) to a live prefix with that prefix's real expected commit type; keep its summary and co-author assertions.
  - [ ] Sweep remaining hook tests for prefix-set assertions and update to the eight-prefix set.
- [ ] Workstream C — schemas:
  - [ ] `agent.schema.yaml`, `batch.schema.yaml`, `skill.schema.yaml`: name/agent pattern alternations.
  - [ ] `state-workspace.schema.yaml`: all four pattern sites (`current_agent`, batch `agent`, invocation `skill`/`agent`).
- [ ] Workstream D — skill-authoring and category surfaces:
  - [ ] `_template/SKILL.md` workspace list.
  - [ ] `meta-create-skill`: `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `libraries/skill-quickref.md`, `subroutines/phases/whole-skill-default.md` (three sites).
  - [ ] `meta-update-skill-subroutines`: `libraries/subroutine-spec-schema.md`, `subroutines/spec/validate-schema.md`, `kit/subroutine-spec-template.yaml`.
  - [ ] `meta-create-blueprint/libraries/skill-gap-analysis.md` category list.
  - [ ] `agents/README.md` `## Categories` entry.
  - [ ] `test-audit-deliverable`: delete `libraries/rules/improvement.md`; remove the `SKILL.md` `libraries.required` entry and the `kit/quickref.md` binding.
- [ ] Verification:
  - [ ] `bun run hooks:typecheck` passes.
  - [ ] `bun run hooks:verify` passes.
  - [ ] `bun run framework:verify` passes.
  - [ ] Deterministic residue scan (criteria in `## Decision`) returns zero blocking hits outside `issues/`, fixtures included; allowed prose hits recorded as classified exceptions.
  - [ ] Every prefix registry (root `CLAUDE.md`, `orchestrator.md`, `naming-convention.md`, `creating-components.md`, `llm-context.md`, hook regexes, schema patterns, authoring templates) lists exactly `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`.
- [ ] Preservation:
  - [ ] All other category rows, prefix mappings, exempt prefixes, schema alternations, and template lists byte-identical apart from the removed tokens.
  - [ ] `git-messages.ts` behavior for every surviving prefix unchanged, pinned by remaining tests.
  - [ ] `test-audit-deliverable` still loads its remaining rule packs.

## Acceptance Criteria

hooks verify, hooks typecheck, and framework verify pass; the deterministic residue scan finds zero blocking improve-category references outside issues/; every prefix registry lists the identical live prefix set.

Individually checkable expansion:

- [ ] `bun run hooks:verify` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run framework:verify` passes.
- [ ] Residue scan per the blocking/allowed criteria in `## Decision` returns zero blocking matches (fixtures scanned, prose exceptions recorded).
- [ ] All prefix registries — docs, hooks, schemas, templates — list exactly: `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`.
- [ ] `resolveBranchType` and `resolveCommitType` return unions contain no unreachable members.

## Constraints And Exclusions

Do not touch other category rows or unrelated prefix handling in git-messages.ts and validate-handoff-schema.ts; incidental improve substrings in URLs or prose are out of scope.

Inherited operator-locked decisions: `llm-context.md`'s prefix list is the canonical set; the framework-update chain and `cast-draft-changelog` stay; business/project skills and `test-verify` are out of scope. Implementation locates every edit by token or symbol; the line numbers in this brief are hints that have already drifted once.

## Done Means

No framework surface — doc, hook, schema, template, or rule pack — advertises, validates, routes, or teaches an `improve` category, and every prefix registry lists the same eight live prefixes, verified by three green gates and a zero-blocking-hit residue scan.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; principles-improve row (line 237 at last check).
- `.claude/workflow/orchestrator.md` - category-table row this leaf removes.
- `.claude/docs/naming-convention.md` - naming registry row.
- `.claude/docs/llm-context.md` - canonical (already improve-free) prefix list at line 145.
- `.claude/docs/creating-components.md` - prefix list including `improve`.
- `.claude/hooks/infrastructure/git-messages.ts` - improve-to-refactor mappings and return unions.
- `.claude/hooks/validation/validate-handoff-schema.ts` - exempt-prefix entry (`BUSINESS_DATA_EXEMPT_PREFIXES`).
- `.claude/hooks/tests/test-git-messages.ts` - pinned improve cases.
- `.claude/hooks/validation/validate-batch.ts`, `.claude/hooks/validation/skill-naming.ts`, `.claude/hooks/posttool/posttool-task.ts`, `.claude/hooks/validation/validate-skill-invocation.ts`, `.claude/hooks/validation/validate-spec-path.ts`, `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/infrastructure/skill-registry.ts` - live hook prefix registries.
- `.claude/agents/README.md` - agent-category registry listing the orphaned improvement category.
- `.claude/skills/meta-create-blueprint/libraries/skill-gap-analysis.md` - skill-category guidance offering improvement as an existing folder.
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`, `.claude/skills/meta-update-skill-subroutines/subroutines/spec/validate-schema.md`, and `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` - target-category value lists that still accept improvement.
- `.claude/skills/test-audit-deliverable/SKILL.md`, `.claude/skills/test-audit-deliverable/kit/quickref.md`, and `.claude/skills/test-audit-deliverable/libraries/rules/improvement.md` - default-loaded category rule pack and its two bindings.
- `.claude/schemas/agent.schema.yaml`, `.claude/schemas/batch.schema.yaml`, `.claude/schemas/skill.schema.yaml`, and `.claude/schemas/state-workspace.schema.yaml` - schema-level prefix patterns that still accept `improve-*` names.
- `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-skill/kit/skill-template.md`, `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`, `.claude/skills/meta-create-skill/libraries/skill-quickref.md`, and `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` - skill-authoring templates that still teach the removed prefix.
- `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt` and `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` - known prose-only fixture hits, classified exceptions for the residue scan.
- `package.json` - registered verification commands (`hooks:typecheck`, `hooks:verify`, `framework:verify`).
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `llm-context.md:145` omits `improve` while `orchestrator.md:50`, `naming-convention.md:28`, root `CLAUDE.md:12`, and `creating-components.md:24` include it — the seed's registry-drift claim is confirmed against live surfaces; this leaf resolves the drift toward the `llm-context.md` set.
- `orchestrator.md:50` advertises example skill `improve-harden-hooks` and lane `/.spec/improvement/`; neither exists anywhere on disk (confirmed).
- The seed's scope list named only two hook files; grounding across three passes established the true surface spans nine hook files, four schema files, six authoring-template surfaces, three category registries, and a default-loaded rule pack. The seed's own acceptance criterion implied this breadth; the merged scope in this brief is now the authoritative inventory (resolved during synthesis).
- Brief line references drifted within two days of materialization (`validate-handoff-schema.ts` 136→141, `reference-index.md` 232→237); the merged plan therefore mandates token/symbol-based edit location (resolved during synthesis).

## Addendum Log

- 2026-07-17: Materialized from parent seed `issues/open/framework-redundancy-removal.md` during series import; planning grill round pending in the same invocation.
- 2026-07-17: Grill round 1 settled full-breadth prefix-registry removal; answer integrated into the brief.
- 2026-07-18: Codex independent grounding identified omitted agent/meta category registries and the default-loaded audit rule pack; recorded under Doc/Code Tensions for synthesis.
- 2026-07-19: Claude independent grounding identified the omitted schema layer, skill-authoring template surfaces, and two stale line references; recorded under Doc/Code Tensions for synthesis.
- 2026-07-19: Operator-requested round-2 rebuttals confirmed full convergence (union narrowing, test retarget, deterministic scan criteria, three gates).
- 2026-07-19: Planning synthesis merged both consultant inventories and settled points into this decision brief; awaiting operator approval.
