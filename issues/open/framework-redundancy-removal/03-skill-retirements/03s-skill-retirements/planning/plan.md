# Planning Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `03-skill-retirements`
Issue root: `issues/open/framework-redundancy-removal/03-skill-retirements/03s-skill-retirements/`

## User Intent Snapshot

Retire test-review-code and admin-review-handoff, the two skills with zero blueprint wiring and zero usage traces in any observed project.

- Requested change: delete both skill folders and purge every routing row, command row, enforcement allowlist entry, test fixture, and doc mention that references them.
- Outcome sought: code review and pre-merge checking are owned by the global issue lifecycle; no table routes work to a skill nothing invokes.
- Why this matters now: routing tables pointing at dead skills corrupt doc-grounded planning, and harness fixtures using a dead skill as their baseline re-teach it to future agents.
- Constraints and exclusions: `test-verify`, `test-audit-*` skills, `cast-draft-changelog`, and the entire framework-update chain stay untouched.
- Decision trigger: the operator settled the routing disposition (row removed) and the fixture baseline (`test-verify`) in the materialization grill round; planning is decided when both consultants have converged.

## Observed Symptom

Routing tables send code review to a skill no blueprint or project has ever invoked, and the command table lists a handoff-review command with zero usage traces anywhere.

Concrete evidence from the materialization grounding pass:

- `domain-routing.md:48` routes "Code review" to `test-review-code`; `delegation.md:38` uses it as the delegation example; `orchestrator.md:49` uses it as the test-category example skill.
- `orchestrator.md:131` lists `/admin-review-handoff` in the command table.
- `spawn-gate.ts:41-45` carries `admin-review-handoff` in `SPAWN_UTILITY_ALLOWLIST` — a live enforcement surface the seed did not name.
- Both skill folders exist with full internals (`test-review-code` ships four subroutine files plus `kit/quickref.md`).
- A repo-wide reference scan finds 32 files mentioning the two skills, including eight hook-test harness fixtures that use `test-review-code` as their baseline skill name and two registry/canonicalization tests.
- The seed's consumer-trace audit found zero handoffs or log traces for either skill in both observed projects.

## Expected Behavior

Neither skill exists on disk or in any routing table, command table, doc, or test fixture; code review and pre-merge checking are owned by the global issue lifecycle; harness fixtures use a live skill as baseline.

Expanded: after this leaf merges, `.claude/skills/test-review-code/` and `.claude/skills/admin-review-handoff/` are gone; `domain-routing.md`, `delegation.md`, and both `orchestrator.md` tables carry no reference; `spawn-gate.ts`'s allowlist holds only live skills; every harness fixture and hook test passes with a live baseline skill name; all doc mentions are purged.

## Scope Of The Leaf

Both skill folders, domain-routing.md code-review row, delegation.md example, orchestrator.md category-table example and command-table row, hook-test harness fixtures and hook tests using test-review-code as baseline skill name, and doc mentions in llm-context.md, commands.md, creating-components.md, naming-convention.md, troubleshooting.md, and reference-index.md.

Named-surface inventory (grounded; wider than the seed's list):

- Skill folders: `.claude/skills/test-review-code/` (SKILL.md, `subroutines/passes/{overview,main-components,systematic-review}.md`, `subroutines/reporting/{classify-findings,validate-verdict}.md`, `kit/quickref.md`); `.claude/skills/admin-review-handoff/` (SKILL.md).
- Orchestrator: `orchestrator.md:49` (category-table example), `:131` (command row); `domain-routing.md:48`; `delegation.md:38`.
- Enforcement: `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:44` (`SPAWN_UTILITY_ALLOWLIST`).
- Harness fixtures: `.claude/hooks/tests/harness/fixtures/{pretool-skill-baseline,pretool-task-baseline,pretool-task-contract-block-no-emit,pretool-task-contract-subagent-bypass,posttool-skill-baseline,posttool-task-baseline,posttool-task-contract-pending-log,posttool-task-contract-halt-rearm}.json`.
- Hook tests: `.claude/hooks/tests/test-registry-path-normalization.ts`; `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`; `.claude/hooks/tests/context-loading-coverage.md`.
- Skill-side references: `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`; `.claude/skills/test-audit-deliverable/libraries/rules/testing.md`; `.claude/skills/admin-pre-update-check/SKILL.md` (mention).
- Docs: `.claude/docs/{llm-context,commands,creating-components,naming-convention,troubleshooting}.md`; `reference-index.md:52,197`.

## Non-Goals

- `test-verify`, `test-audit-*` skills, `cast-draft-changelog`, and the framework-update chain are explicitly out of scope and must remain untouched.
- No new review skill or command replaces the retired ones; review ownership moves to the global issue lifecycle, which lives outside `.claude/` contract surfaces.
- The learnings concept and `improve` category belong to sibling leaves 01 and 02.

## Deliverables

- Both skill folders deleted.
- Routing row (dropped entirely, operator-settled), delegation example, category-table example, and command row removed.
- `spawn-gate.ts` allowlist entry removed with its tests.
- All eight harness fixtures retargeted to `test-verify` (operator-settled); dependent hook tests green.
- Registry/canonicalization tests updated.
- Doc mentions purged across the six named docs plus `meta-create-skill` and `test-audit-deliverable` subroutine references; both `reference-index.md` rows removed.

## Inputs Reviewed

- Parent seed `issues/open/framework-redundancy-removal.md`.
- Operator-locked decisions inherited from the seed: both skills retire; review ownership is the global issue lifecycle.
- Grounded live surfaces listed under `## Grounding Anchors`.

## Findings

- `admin-review-handoff` is not doc-only: it sits in `spawn-gate.ts`'s `SPAWN_UTILITY_ALLOWLIST` (line 44), so retirement touches a live enforcement rule and whatever tests pin that allowlist.
- `test-review-code` is the baseline skill name in eight harness fixtures spanning pretool and posttool contract cases; the replacement baseline must be a real, spawn-eligible skill or the fixtures change meaning.
- `meta-create-skill`'s default-phase subroutine and `test-audit-deliverable`'s testing rules mention `test-review-code`, so two live skills' internals reference the retiree — purging them is in scope but must not alter those skills' own behavior.
- The seed's phrase "two hook tests" undercounts: registry-path normalization and agent-name canonicalization tests also use the names.

## Recommended Direction

Delete both skill folders, remove routing and command rows, swap harness-fixture baseline skill names to a live spawned skill, and purge doc mentions in the same pass.

Reasoning: both skills have zero blueprint wiring and zero observed usage; the framework's review needs are served by the global issue lifecycle (consult/implement/check/merge), so retirement removes contradiction rather than capability.

## Decision Framing

- Settled (operator, grill round): the "Code review" row is removed from `domain-routing.md` entirely — code review stops being a routed domain and the table lists only skill-routed domains.
- Settled (operator, grill round): `test-verify` replaces `test-review-code` as the baseline skill name in all eight harness fixtures.
- Settled (inherited): both skills retire; no replacement skill is created.
- Remaining for consultants: which live skill replaces the `delegation.md:38` and `orchestrator.md:49` examples, and how the spawn-gate allowlist tests adjust.

## Detailed Checklist

- [ ] Workstream A — skill deletion:
  - [ ] Delete `.claude/skills/test-review-code/` (all seven files).
  - [ ] Delete `.claude/skills/admin-review-handoff/`.
- [ ] Workstream B — orchestrator and enforcement:
  - [ ] Remove the "Code review" row at `domain-routing.md:48` entirely (operator-settled).
  - [ ] Remove the `delegation.md:38` example (replace with a live skill example).
  - [ ] Replace the `orchestrator.md:49` test-category example with a live `test-*` skill; remove the command row at `:131`.
  - [ ] Remove `admin-review-handoff` from `spawn-gate.ts` `SPAWN_UTILITY_ALLOWLIST`; update any test pinning the allowlist.
- [ ] Workstream C — fixtures and tests:
  - [ ] Retarget all eight harness fixtures to `test-verify` as the baseline skill name (operator-settled).
  - [ ] Update `test-registry-path-normalization.ts` and `test-normalize-agent-canonicalization.ts`.
  - [ ] Update `context-loading-coverage.md` references.
- [ ] Workstream D — docs and skill internals:
  - [ ] Purge mentions in `llm-context.md`, `commands.md`, `creating-components.md`, `naming-convention.md`, `troubleshooting.md`.
  - [ ] Remove `reference-index.md:52` and `:197` rows.
  - [ ] Purge references in `meta-create-skill/subroutines/phases/whole-skill-default.md` and `test-audit-deliverable/libraries/rules/testing.md` without changing those skills' behavior.
  - [ ] Purge the mention in `admin-pre-update-check/SKILL.md` without touching its update-chain behavior.
- [ ] Verification:
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass, including retargeted fixtures.
  - [ ] Repo-wide scan (excluding `issues/`) finds zero `test-review-code` or `admin-review-handoff` references.
- [ ] Preservation:
  - [ ] `test-verify`, `test-audit-*`, `cast-draft-changelog`, and the update chain byte-identical apart from purged mentions.
  - [ ] Harness fixture semantics (block/bypass/pending-log/halt-rearm cases) unchanged apart from the baseline name.

## Acceptance Criteria

hooks verify and typecheck pass including the retargeted harness fixtures; a repo-wide scan finds zero test-review-code or admin-review-handoff references outside issues/; domain-routing leaves code review unrouted or explicitly notes global-lifecycle ownership.

Individually checkable expansion:

- [ ] `bun run hooks:verify` passes with the retargeted fixtures.
- [ ] `bun run hooks:typecheck` passes.
- [ ] Repo-wide scan (excluding `issues/`) returns zero matches for `test-review-code` and `admin-review-handoff`.
- [ ] `domain-routing.md` carries no "Code review" row.
- [ ] `spawn-gate.ts` allowlist contains only live skills.

## Constraints And Exclusions

test-verify, test-audit-* skills, cast-draft-changelog, and the entire framework-update chain are explicitly out of scope and must remain untouched.

Inherited operator-locked decisions: review ownership is the global issue lifecycle; the framework-update chain stays; business/project skills are out of scope.

## Done Means

Neither retired skill exists anywhere outside `issues/`, every table and fixture points at live machinery, and the full hook verification suite passes.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; rows 52 and 197 name both retirees (partial read plus targeted row greps).
- `.claude/workflow/orchestrator.md` - category-table example and command-table row.
- `.claude/workflow/orchestrator/domain-routing.md` - code-review routing row.
- `.claude/workflow/orchestrator/delegation.md` - delegation example.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - SPAWN_UTILITY_ALLOWLIST carrying admin-review-handoff.
- `.claude/skills/test-review-code/SKILL.md`, `.claude/skills/admin-review-handoff/SKILL.md` - the retiring skill folders.
- `.claude/hooks/tests/harness/fixtures/` - eight baseline/contract fixtures naming test-review-code.
- `.claude/skills/admin-pre-update-check/SKILL.md` - live update-chain skill carrying an incidental mention.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The seed's scope omits `spawn-gate.ts:44`, where `admin-review-handoff` sits in a live enforcement allowlist — retirement touches enforcement code, not just docs and fixtures (confirmed divergence).
- The seed counts "two hook tests" using `test-review-code` as baseline; grounding found the name in eight harness fixtures plus `test-registry-path-normalization.ts`, `test-normalize-agent-canonicalization.ts`, and `context-loading-coverage.md` (confirmed divergence).
- `meta-create-skill/subroutines/phases/whole-skill-default.md` and `test-audit-deliverable/libraries/rules/testing.md` reference `test-review-code` from inside live skills the seed does not list (confirmed divergence).
- `domain-routing.md:48` and `delegation.md:38` route to a skill with zero blueprint wiring and zero observed invocations (confirmed).

## Addendum Log

- 2026-07-17: Materialized from parent seed `issues/open/framework-redundancy-removal.md` during series import; planning grill round pending in the same invocation.
- 2026-07-17: Grill round 1 settled the routing-row removal and the test-verify fixture baseline; answers integrated into the brief.
