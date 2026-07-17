# Planning Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `02-improve-category`
Issue root: `issues/open/framework-redundancy-removal/02-improve-category/02s-improve-category/`

## User Intent Snapshot

Remove the improve skill category that has zero skills, zero usage, and a lane referenced nowhere else.

- Requested change: delete the `improve` category from every contract surface — category table, naming registries, principles file, hook prefix special-cases, and their tests.
- Outcome sought: every prefix registry lists the identical live prefix set, and no surface teaches agents a category that cannot be exercised.
- Why this matters now: the prefix registries have already drifted (`llm-context.md` omits `improve` while three other surfaces include it), which is the predictable end state of unexercised contracts.
- Constraints and exclusions: other category rows and unrelated prefix handling stay untouched; incidental `improve` substrings in URLs or prose are out of scope.
- Decision trigger: the operator settled full-breadth removal across all hook prefix registries in the materialization grill round; planning is decided when both consultants have converged.

## Observed Symptom

The category table advertises an improve lane and a nonexistent example skill, two hooks special-case the improve- prefix, and the prefix registries already disagree about whether improve exists, while zero improve-* skills or usage traces exist anywhere.

Concrete evidence from the materialization grounding pass:

- `orchestrator.md:50` advertises `improve | improvement | /.spec/improvement/ | _principles/principles-improve.md | improve-harden-hooks`; no `improve-*` skill exists on disk and `/.spec/improvement/` is referenced nowhere else.
- `naming-convention.md:28` lists `improve | Optimization | improve-optimize-routing` — a second nonexistent example skill.
- The root project instructions (`CLAUDE.md` conventions section) include `improve` in the skill-prefix list.
- `llm-context.md:145` omits `improve` from its allowed-prefix list — confirmed registry drift.
- `git-messages.ts:23,191` map `improve-` to `refactor`; `validate-handoff-schema.ts:136` exempts the `improve-` prefix; `test-git-messages.ts:48-49,143` pin both behaviors.
- Beyond the seed's named surfaces, the `improve` prefix is hardwired into prefix regexes and category maps in seven more hook files (see `## Doc/Code Tensions`).

## Expected Behavior

No contract surface advertises an improve category, lane, principles file, or prefix special-case, and all prefix registries list the same live set.

Expanded: after this leaf merges, the category table, naming convention, root project instructions, and `llm-context.md` all carry the identical prefix set (`admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`); no hook regex, category map, or exemption list mentions `improve`/`improvement`; `_principles/principles-improve.md` and its index row are gone; hook tests assert the reduced set.

## Scope Of The Leaf

orchestrator.md category-table row, naming-convention.md row, root project-instructions prefix list, _principles/principles-improve.md, git-messages.ts prefix mappings, validate-handoff-schema.ts exempt-prefix entry, test-git-messages.ts cases, reference-index.md row.

Named-surface inventory (grounded, wider than the seed's list — see Fork 1):

- Docs/registries: `.claude/workflow/orchestrator.md:50`; `.claude/docs/naming-convention.md:28`; root `CLAUDE.md` prefix list; `.claude/docs/reference-index.md:232` (principles-improve row); `.claude/skills/_principles/principles-improve.md`.
- Seed-named hooks: `.claude/hooks/infrastructure/git-messages.ts:23,191`; `.claude/hooks/validation/validate-handoff-schema.ts:136`; `.claude/hooks/tests/test-git-messages.ts:48-49,143`.
- Additional live prefix registries found during grounding: `.claude/hooks/validation/validate-batch.ts:99`; `.claude/hooks/validation/skill-naming.ts:13,61,109`; `.claude/hooks/posttool/posttool-task.ts:47`; `.claude/hooks/validation/validate-skill-invocation.ts:31,34`; `.claude/hooks/validation/validate-spec-path.ts:17,109,120-135` (`improve`/`improvement` entries); `.claude/hooks/infrastructure/phase-actor.ts:529` (`improvement` category); `.claude/hooks/infrastructure/skill-registry.ts:63,70,109,111`.

## Non-Goals

- Do not touch other category rows or unrelated prefix handling in `git-messages.ts` and `validate-handoff-schema.ts`.
- Incidental `improve` substrings in URLs, prose, or fixture narrative text (e.g. legacy snapshot fixtures) are out of scope.
- The learnings concept and the two skill retirements belong to sibling leaves 01 and 03.
- `naming-convention.md:52` uses "improve" as a plain-English verb synonym under `optimize`; that is prose, not the category, and stays.

## Deliverables

- Category-table row removed from `orchestrator.md`; naming row removed from `naming-convention.md`; `improve` removed from the root `CLAUDE.md` prefix list.
- `_principles/principles-improve.md` deleted; its `reference-index.md` row removed.
- `improve`/`improvement` removed from every hook prefix regex, category map, and exemption list across all nine grounded hook files (full breadth, operator-settled).
- `test-git-messages.ts` improve cases removed or retargeted; any prefix-set assertions in other hook tests updated.
- All prefix registries verified identical, with `llm-context.md:145` as the canonical set.

## Inputs Reviewed

- Parent seed `issues/open/framework-redundancy-removal.md`.
- Operator-locked decisions inherited from the seed: `llm-context.md`'s already-improve-free prefix list is the canonical set.
- Grounded live surfaces listed under `## Grounding Anchors`.

## Findings

- The `improve` prefix is not two special-cases plus docs; it is embedded in at least nine hook files as regex alternations (`validate-batch.ts`, `skill-naming.ts`, `posttool-task.ts`, `validate-skill-invocation.ts`, `validate-spec-path.ts`, `skill-registry.ts`, `posttool-task.ts`) and category vocabularies (`phase-actor.ts:529`, `validate-spec-path.ts:120-135`). The seed's acceptance criterion ("every prefix registry lists the identical live prefix set") already implies the full breadth; the seed's scope list understates it.
- `git-messages.ts` maps `improve-` to `refactor` in two independent functions (branch type at line 23, commit type at line 191); both are pinned by `test-git-messages.ts`.
- The `improvement` category token and the `improve` prefix token travel together in `validate-spec-path.ts` and `skill-registry.ts` family/category maps; removing one without the other leaves a dangling map entry.

## Recommended Direction

Delete the category row, principles file, prefix-registry entries, hook special-cases, and their tests in one pass, treating llm-context.md's already-improve-free prefix list as the canonical set.

Reasoning: zero `improve-*` skills exist, zero usage traces appear in any observed project, and the registries have already begun drifting; a single pass across every registry restores the advertised-equals-exercised contract with the least residue risk.

## Decision Framing

- Settled (operator, grill round): full-breadth removal — this leaf strips `improve`/`improvement` from all nine hook files found in grounding (prefix regexes, category maps, and exemption lists), not just the seed-named surfaces.
- Settled (inherited): `llm-context.md`'s prefix list is canonical; other category rows stay untouched.
- Remaining for consultants: sequencing of the regex edits against their tests and any prefix-set assertion the grounding pass has not yet enumerated.

## Detailed Checklist

- [ ] Workstream A — contract docs and registries:
  - [ ] Remove the `improve` row from `orchestrator.md:50`.
  - [ ] Remove the `improve` row from `naming-convention.md:28`.
  - [ ] Remove `improve` from the root `CLAUDE.md` prefix list.
  - [ ] Delete `.claude/skills/_principles/principles-improve.md`; remove `reference-index.md:232`.
- [ ] Workstream B — hook special-cases (seed-named):
  - [ ] Remove `improve-` mappings from `git-messages.ts:23,191`.
  - [ ] Remove `improve-` from `BUSINESS_DATA_EXEMPT_PREFIXES` in `validate-handoff-schema.ts:136`.
  - [ ] Remove or retarget `test-git-messages.ts:48-49,143` cases.
- [ ] Workstream C — prefix registries (full breadth, operator-settled):
  - [ ] `validate-batch.ts:99` AGENT_PREFIX_PATTERN.
  - [ ] `skill-naming.ts:13,61,109` (comment, prefix list, SKILL_NAME_PATTERN).
  - [ ] `posttool-task.ts:47` SKILL_PREFIX_PATTERN.
  - [ ] `validate-skill-invocation.ts:31,34` (two patterns).
  - [ ] `validate-spec-path.ts:17` (`improve: 'improvement'` map), `:109` (skill pattern), `:120-135` (`improvement` category entries).
  - [ ] `phase-actor.ts:529` (`improvement` category).
  - [ ] `skill-registry.ts:63,70,109,111` (pattern, map, path regexes).
- [ ] Verification:
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
  - [ ] Repo-wide scan (excluding `issues/`) finds zero improve-category references (`improve-` prefix tokens, `improvement` category tokens, `/.spec/improvement/`, `principles-improve`).
  - [ ] Every prefix registry (root `CLAUDE.md`, `orchestrator.md`, `naming-convention.md`, `llm-context.md`, hook regexes) lists the identical live set.
- [ ] Preservation:
  - [ ] All other category rows and prefix mappings byte-identical apart from the removed entries.
  - [ ] `git-messages.ts` behavior for every other prefix unchanged, pinned by remaining tests.

## Acceptance Criteria

hooks verify and typecheck pass; a repo-wide scan finds zero improve-category references outside issues/; every prefix registry lists the identical live prefix set.

Individually checkable expansion:

- [ ] `bun run hooks:verify` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] Repo-wide scan (excluding `issues/`) returns zero matches for the `improve` category, `improvement` lane/category tokens, `principles-improve`, `improve-harden-hooks`, `improve-optimize-routing`.
- [ ] All prefix registries list exactly: `admin`, `arch`, `cast`, `design`, `dev`, `meta`, `test`, `write`.

## Constraints And Exclusions

Do not touch other category rows or unrelated prefix handling in git-messages.ts and validate-handoff-schema.ts; incidental improve substrings in URLs or prose are out of scope.

Inherited operator-locked decisions: `llm-context.md`'s prefix list is the canonical set; the framework-update chain and `cast-draft-changelog` stay; business/project skills and `test-verify` are out of scope.

## Done Means

No framework surface advertises or special-cases an `improve` category, and every prefix registry — doc or hook — lists the same eight live prefixes.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; principles-improve row at line 232 (partial read plus targeted row greps).
- `.claude/workflow/orchestrator.md` - category-table row this leaf removes.
- `.claude/docs/naming-convention.md` - naming registry row.
- `.claude/docs/llm-context.md` - canonical (already improve-free) prefix list at line 145.
- `.claude/hooks/infrastructure/git-messages.ts` - improve-to-refactor mappings.
- `.claude/hooks/validation/validate-handoff-schema.ts` - exempt-prefix entry.
- `.claude/hooks/tests/test-git-messages.ts` - pinned improve cases.
- `.claude/hooks/validation/validate-batch.ts`, `.claude/hooks/validation/skill-naming.ts`, `.claude/hooks/posttool/posttool-task.ts`, `.claude/hooks/validation/validate-skill-invocation.ts`, `.claude/hooks/validation/validate-spec-path.ts`, `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/infrastructure/skill-registry.ts` - additional live prefix registries found during grounding.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Seed scope names only `git-messages.ts` and `validate-handoff-schema.ts` as hook surfaces, but the `improve` prefix appears in prefix regexes/category maps across nine hook files (`validate-batch.ts:99`, `skill-naming.ts:13,61,109`, `posttool-task.ts:47`, `validate-skill-invocation.ts:31,34`, `validate-spec-path.ts:17,109,120-135`, `phase-actor.ts:529`, `skill-registry.ts:63,70,109,111`) — the seed's own acceptance criterion implies these must be swept too (confirmed divergence; Fork 1).
- `llm-context.md:145` omits `improve` while `orchestrator.md:50`, `naming-convention.md:28`, and root `CLAUDE.md` include it — the seed's registry-drift claim is confirmed against live surfaces.
- `orchestrator.md:50` advertises example skill `improve-harden-hooks` and lane `/.spec/improvement/`; neither exists anywhere on disk (confirmed).

## Addendum Log

- 2026-07-17: Materialized from parent seed `issues/open/framework-redundancy-removal.md` during series import; planning grill round pending in the same invocation.
- 2026-07-17: Grill round 1 settled full-breadth prefix-registry removal; answer integrated into the brief.
