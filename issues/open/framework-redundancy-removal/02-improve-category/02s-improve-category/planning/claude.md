# Position

The improve category is a fully advertised but never-exercised contract lane: the category table promises a workspace, principles file, and example skill that do not exist as live artifacts, while the prefix token is hardwired into hook regexes, category maps, schema patterns, and skill-authoring templates. Zero `improve-*` skills exist under `.claude/skills/` (confirmed by prefix scan of `.claude/skills/`), and the canonical prefix list already excludes it (`.claude/docs/llm-context.md:145`). The brief's direction — one-pass full-breadth removal with `llm-context.md` as the canonical set — is correct, and I endorse it.

My independent grounding pass confirms every surface the brief lists, but the brief's inventory is still incomplete. The removal surface has a fourth layer the checklist does not carry: the **schema layer** and the **skill-authoring template layer**. Both re-teach the improve prefix to future skills even after the hooks and docs are cleaned:

- Four schema files carry seven `improve`-bearing prefix patterns: `.claude/schemas/agent.schema.yaml:14`, `.claude/schemas/batch.schema.yaml:28`, `.claude/schemas/skill.schema.yaml:13`, `.claude/schemas/state-workspace.schema.yaml:64,99,159,167`. Schemas are an indexed scope in `issues/config.yaml` and are exactly the kind of prefix registry the acceptance criterion "every prefix registry lists the identical live prefix set" binds (`.claude/schemas/skill.schema.yaml:13`).
- `.claude/docs/creating-components.md:24` lists `improve` in its prefix line (`.claude/docs/creating-components.md:24`).
- The skill-authoring path teaches `improve` in six template/checklist surfaces: `.claude/skills/_template/SKILL.md:29`, `.claude/skills/meta-create-skill/kit/skill-template.md:10`, `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md:10`, `.claude/skills/meta-create-skill/libraries/skill-quickref.md:61`, `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md:131,204,537`.
- `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml:24` is a third improve-bearing surface in that skill beyond the two markdown lists already recorded in the brief's tensions (`.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml:24`).

Two line references in the brief have drifted against live code: the exempt-prefix list now sits at `validate-handoff-schema.ts:141` (brief says 136) (`.claude/hooks/validation/validate-handoff-schema.ts:141`), and the principles-improve index row now sits at `reference-index.md:237` (brief says 232) (`.claude/docs/reference-index.md:237`). Neither changes the plan's substance; both should be corrected at synthesis so implementation does not chase stale line numbers.

Prose-only matches correctly stay out of scope: `framework-overview.md:284` uses "Improve the framework itself" as the meta-category description, `naming-convention.md:52` uses "improve" as a verb synonym, and workspace/fixture files use it as ordinary English (`.claude/docs/framework-overview.md:284`).

# Recommended Direction

Adopt the brief's one-pass full-breadth removal, extended to four explicit workstreams so the acceptance scan can actually reach zero:

1. **Contract docs and registries** (as briefed) — plus `creating-components.md:24`.
2. **Hook code and tests** (as briefed, all nine files) — with the corrected line for `validate-handoff-schema.ts:141`.
3. **Schemas** (new) — remove `improve` from all seven patterns across the four schema files. This is mechanical alternation-token removal; the schemas are consumed by validation hooks, so `bun run hooks:verify` is the regression gate (`package.json` registers `hooks:verify`).
4. **Skill-authoring surfaces** (new plus the brief's tension-recorded ones) — `_template/SKILL.md`, the five `meta-create-skill` surfaces, all three `meta-update-skill-subroutines` surfaces, `meta-create-blueprint/libraries/skill-gap-analysis.md:36`, `agents/README.md:26`, and the `test-audit-deliverable` rule pack (delete `libraries/rules/improvement.md` and its two bindings in `SKILL.md:44` and `kit/quickref.md:8`).

Sequencing for the hook edits (the fork the brief leaves to consultants): edit code and tests in the same commit, tests first conceptually — delete the two pinned improve cases in `test-git-messages.ts:48-49` and retarget the line-143 fixture to a live prefix, then strip the code paths, then run `hooks:verify`. There is no reason to stage doc and code edits separately; the removal is atomic per the parent seed's one-pass decision, and any intermediate state where regexes disagree with docs is exactly the drift this leaf exists to kill.

Verification should be scan-driven, not checklist-driven: after edits, run a repo-wide case-insensitive scan for `improve-`, `improvement`, `principles-improve`, and `/.spec/improvement/` excluding `issues/`, `.claude/hooks/tests/fixtures/`, and prose-verb hits, and require zero category hits. The checklist enumerates known surfaces; the scan catches the ones nobody enumerated.

# Risks

- **Schema-pattern removal changes validation behavior.** Any existing artifact naming an `improve-*` skill would start failing schema validation. Grounded mitigation: no `improve-*` skill or handoff exists on disk, so the tightened patterns cannot reject any live artifact; `hooks:verify` confirms.
- **`test-git-messages.ts:143` uses `skill: 'improve-perf'` as a fixture value.** Deleting it outright would silently drop coverage of the commit-type mapping path; it must be retargeted to a live prefix (e.g. `meta-`/`refactor` equivalent), not just removed (`.claude/hooks/tests/test-git-messages.ts:143`).
- **Enumeration residue.** My pass found surfaces two prior passes missed; a later pass may find more. The scan-based acceptance criterion, not the checklist, is the real gate — implementation must treat the checklist as a floor.
- **Line drift between planning and execution.** Two brief line references are already stale after one day; implementation should locate edits by token, not by line number.
- **`BUSINESS_DATA_EXEMPT_PREFIXES` shrinkage** (`validate-handoff-schema.ts:141`) tightens handoff validation for a prefix that can no longer occur — nil behavior change, but the remaining three entries must stay byte-identical.

# Simpler Alternative

Seed-named surfaces only (docs rows, principles file, `git-messages.ts`, `validate-handoff-schema.ts`, its tests) and defer the other hook regexes, schemas, and templates. Rejected: the operator already settled full breadth in the grill round, and the partial version fails the leaf's own acceptance criterion — the scan would still find ~20 category references, and `meta-create-skill` would keep teaching new skills a prefix the docs no longer allow, recreating the drift this series exists to remove.

A second narrowing — doing hooks but deferring schemas/templates to a follow-up leaf — is also rejected: the edits are mechanical single-token removals with a shared regression gate (`hooks:verify` plus the scan); splitting them buys no risk reduction and guarantees a second drift window.

# Checklist

- [ ] Workstream A — docs/registries: `orchestrator.md:50` row, `naming-convention.md:28` row, root `CLAUDE.md:12` prefix list, `creating-components.md:24` prefix line, delete `_principles/principles-improve.md`, remove `reference-index.md:237` row.
- [ ] Workstream B — hooks: `git-messages.ts:23,191`; `validate-handoff-schema.ts:141`; `validate-batch.ts:99`; `skill-naming.ts:13,61,109`; `posttool-task.ts:47`; `validate-skill-invocation.ts:31,34`; `validate-spec-path.ts:17,109,122,132`; `phase-actor.ts:529`; `skill-registry.ts:63,70,109,111`.
- [ ] Workstream B tests: delete `test-git-messages.ts:48-49` cases; retarget the `improve-perf` fixture at `:143` to a live prefix; sweep other hook tests for prefix-set assertions.
- [ ] Workstream C — schemas: `agent.schema.yaml:14`, `batch.schema.yaml:28`, `skill.schema.yaml:13`, `state-workspace.schema.yaml:64,99,159,167`.
- [ ] Workstream D — skill-authoring and category surfaces: `_template/SKILL.md:29`; `meta-create-skill` (kit/skill-template.md:10, kit/partitioned-skill-template.md:10, libraries/skill-quickref.md:61, subroutines/phases/whole-skill-default.md:131,204,537); `meta-update-skill-subroutines` (libraries/subroutine-spec-schema.md:106, subroutines/spec/validate-schema.md:77, kit/subroutine-spec-template.yaml:24); `meta-create-blueprint/libraries/skill-gap-analysis.md:36`; `agents/README.md:26`; `test-audit-deliverable` (delete `libraries/rules/improvement.md`, unbind `SKILL.md:44` and `kit/quickref.md:8`).
- [ ] Verification: `bun run hooks:typecheck`, `bun run hooks:verify`, then repo-wide category scan (excluding `issues/`, test fixtures, and prose-verb hits) returns zero; confirm all prefix registries list exactly `admin, arch, cast, design, dev, meta, test, write`.
- [ ] Preservation: other category rows, prefix mappings, exempt prefixes, and schema alternations byte-identical apart from the removed tokens.

## Rebuttal Addendum

Codex's independent position and mine converge on every settled point: full-breadth one-pass removal, the nine runtime hook sources, the agent/meta authoring surfaces, deletion of the `test-audit-deliverable` rule pack with both bindings, a category-aware residue scan that spares prose-verb uses, and retargeting rather than deleting the broad git-message test. No fork requires operator escalation. Three specific responses:

1. **Codex's union-narrowing point is correct, and I adopt it.** I verified that `improve-` is the sole producer of both `'refactor/'` in `resolveBranchType` and `'refactor'` in `resolveCommitType`; no other prefix branch returns either value, so removing the branches without narrowing the declared return unions would leave the types describing unreachable states (`.claude/hooks/infrastructure/git-messages.ts:17-26,184-194`). My independent checklist missed this; synthesis should carry it.

2. **Codex's test-preservation distinction is sharper than mine and should win.** I said "retarget the `improve-perf` fixture"; Codex correctly splits the two cases — delete only the prefix-specific branch-type assertion at `test-git-messages.ts:48-49`, retarget the `buildTaskCommitMessage: with summary` case because it also pins summary and co-author rendering (`.claude/hooks/tests/test-git-messages.ts:143`). Same intent, but Codex's framing prevents the coverage-loss failure mode explicitly.

3. **Codex's inventory is still incomplete on two layers my pass found.** Codex expands the boundary to authoring guidance and the audit rule pack but does not name the schema layer — `agent.schema.yaml:14`, `batch.schema.yaml:28`, `skill.schema.yaml:13`, `state-workspace.schema.yaml:64,99,159,167` all carry `improve` in prefix patterns (`.claude/schemas/skill.schema.yaml:13`) — nor the skill-authoring templates that re-teach the prefix to every future skill: `creating-components.md:24`, `_template/SKILL.md:29`, five `meta-create-skill` surfaces, and `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml:24` (`.claude/skills/_template/SKILL.md:29`). Codex's own argument for expanding past the seed ("predictable residue in operative authoring instructions") applies with identical force to these; the synthesis should union both inventories.

On Codex's addition of `framework:verify` to the verification gate: verified registered at `package.json:70` and appropriate since the edits span docs and skill libraries, not just hooks — I adopt it.

Round 2 — response to Codex's rebuttal addendum (operator-requested deeper debate):

1. **Conceded: the "`meta-`/`refactor` equivalent" phrasing in my round-1 rebuttal was wrong.** Codex is correct that no live prefix maps to `refactor` — `meta-` resolves to `chore` in both functions (`.claude/hooks/infrastructure/git-messages.ts:25,193`), and once the `improve-` branches are gone nothing produces `refactor/` or `refactor` at all. The correct move is exactly what Codex states: retarget the `with summary` fixture to a live prefix with that prefix's real expected commit type, and drop the unreachable `refactor` union members. This was already the substance of my point 1; the "equivalent" example was a sloppy phrase, not a competing proposal — synthesis should carry Codex's precise wording.

2. **Conceded with a boundary note: scan the fixture tree, don't blanket-exclude it.** Codex's argument is sound — excluding all of `.claude/hooks/tests/fixtures/` would also mask any future category-bearing contract fixture. I adopt scan-and-classify: the residue scan covers the fixture tree, and the two known prose hits (`legacy-full-snapshots/dev-build-astro.txt`, `legacy-full-snapshots/write-content.txt`) are named in the plan as classified-out prose rather than excluded by path (`.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt`). The boundary note: classification criteria must be written into the plan (category tokens vs. English verb/noun), or "classify" degrades into per-run judgment calls.

No residual disagreement remains after this round; both inventories and both corrections point at one merged plan.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; independent position pending.
- 2026-07-19: Independent planning position written from `planning/plan.md` and a fresh live-surface grounding pass; peer file not read.
- 2026-07-19: Rebuttal addendum written against Codex's independent position; adopted union-narrowing and test-split points after live verification, flagged schema and template layers missing from Codex's inventory.
- 2026-07-19: Round-2 rebuttal (operator-requested) answering Codex's rebuttal addendum; conceded the refactor-retarget phrasing and fixture-scan points, added classification-criteria boundary note. No residual disagreement.
