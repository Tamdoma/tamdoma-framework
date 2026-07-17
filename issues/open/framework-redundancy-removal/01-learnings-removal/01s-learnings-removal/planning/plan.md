# Planning Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `01-learnings-removal`
Issue root: `issues/open/framework-redundancy-removal/01-learnings-removal/01s-learnings-removal/`

## User Intent Snapshot

Remove the never-exercised learnings/corrections concept everywhere while relocating the live durable-patch archive to .spec/patches/ with a writable allowlist lane.

- Requested change: delete the learnings/corrections concept from every framework contract surface (template, hooks, orchestrator runbooks, skills, tests, docs) and re-home the durable-patch archive to `.spec/patches/` in the same change.
- Outcome sought: no framework surface advertises or scaffolds learnings state; the patch archive survives at a sanctioned, validator-writable location; consumer projects are migrated losslessly by the update flow.
- Why this matters now: every orchestrator session pays a mandatory startup read on permanently empty state, and the framework's own issue tooling grounds planning in docs that advertise the dead concept.
- Constraints and exclusions: the patch concept must never be homeless mid-change; the framework-update chain stays functional; the open `framework-patch-durability` and `local-patch-preservation` issues re-anchor rather than close.
- Decision trigger: the sentinel destination and migration owner were settled by the operator in the materialization grill round; planning is decided when both consultants have converged on the removal inventory.

## Observed Symptom

corrections.md is scaffolded and read every session but has never received a COR entry anywhere, improvements.md exists only as a validator regex, and the only live artifact in learnings/ is the patch archive trapped inside the dead folder.

Concrete evidence from the materialization grounding pass:

- `.claude/workflow/.spec-template/learnings/` ships `corrections.md` plus `patches/.gitkeep`; `admin-project-init` copies `corrections.md` into every project and counts it as a terminal signal (`.claude/skills/admin-project-init/SKILL.md:4,18,31,52`).
- The orchestrator startup runbook mandates reading `/.spec/learnings/corrections.md` in both startup paths and its tree diagram (`.claude/workflow/orchestrator/startup.md:29,112,125`); `orchestrator.md:61` carries core responsibility 7 ("Handle corrections and coordinate learning") with no implementing runbook.
- `validate-spec-path.ts` defines a `learnings` family and a `learnings/(corrections|improvements).md` write lane (`.claude/hooks/validation/validate-spec-path.ts:46,53,63,120-135,321-322`); no doc, template, or skill defines `improvements.md`.
- `validate-orchestrator-work.ts` special-cases `.spec/learnings/` paths (`.claude/hooks/validation/validate-orchestrator-work.ts:11,304,386`).
- The sole real writer is the mode-drift migration sentinel appended by `ensure-spec-exists.ts` (`.claude/hooks/infrastructure/ensure-spec-exists.ts:88-101`).
- `admin-pre-update-check` documents `/.spec/learnings/patches/` as the durable patch archive (`.claude/skills/admin-pre-update-check/SKILL.md:4,48,50,54,61`) while the spec-path allowlist does not authorize writes to it.

## Expected Behavior

No learnings surface remains in template, hooks, orchestrator, tests, or docs; patches live at .spec/patches/ behind a writable lane; the update flow migrates existing consumer patch archives losslessly; the mode-drift sentinel logs to an infrastructure-owned surface.

Expanded: after this leaf merges, a fresh project init scaffolds no learnings state, session startup reads no corrections file, the spec-path validator accepts a patch write to `.spec/patches/` and rejects `.spec/learnings/` writes as unknown, `admin-pre-update-check` instructs re-apply from `.spec/patches/`, and a consumer running the framework update flow ends with its old `patches/*` content intact at the new path and the old folder retired.

## Scope Of The Leaf

Spec template learnings folder, validate-spec-path learnings family and lanes, validate-orchestrator-work checks, ensure-spec-exists scaffolding, admin-project-init copy step, admin-pre-update-check patch paths, startup.md reads, orchestrator.md responsibility 7, mode-drift sentinel destination, four hook tests, learnings mentions in concepts/architecture/getting-started/framework-overview/reference-index docs, and update-flow migration of consumer patch archives.

Named-surface inventory:

- Template: `.claude/workflow/.spec-template/learnings/corrections.md`, `.claude/workflow/.spec-template/learnings/patches/.gitkeep` (patches template moves to `.claude/workflow/.spec-template/patches/.gitkeep`).
- Hooks: `.claude/hooks/validation/validate-spec-path.ts` (family type line 46, family list 53, family map 63, category lists 120-135, lane rows 321-322 — replace with a `patches` family and writable lane); `.claude/hooks/validation/validate-orchestrator-work.ts:11,304,386`; `.claude/hooks/infrastructure/ensure-spec-exists.ts:88-101` (corrections scaffolding plus sentinel append).
- Skills: `.claude/skills/admin-project-init/SKILL.md` (copy step and terminal signal); `.claude/skills/admin-pre-update-check/SKILL.md` (patch-archive path references).
- Orchestrator: `.claude/workflow/orchestrator/startup.md:29,112,125`; `.claude/workflow/orchestrator.md:61` (responsibility 7).
- Tests: `.claude/hooks/tests/test-mode-drift-pretool.ts:52,111`; `.claude/hooks/tests/test-migrate-mode-source.ts` (subject writes the sentinel; lines 33-122); `.claude/hooks/tests/test-workspace-state-scoping.ts:94,125`; `.claude/hooks/tests/test-write-lane-reachability.ts:444` and its learnings fixtures.
- Docs: `.claude/docs/concepts.md:23` (COR-N contrast), `.claude/docs/architecture.md:21`, `.claude/docs/getting-started.md:62`, `.claude/docs/framework-overview.md:425`.
- Consumer migration: the framework-update flow moves existing `.spec/learnings/patches/*` to `.spec/patches/` and retires `.spec/learnings/`.

## Non-Goals

- Do not delete or weaken the patch concept itself; only its host location changes.
- Do not close `issues/open/framework-patch-durability.md` or `issues/open/local-patch-preservation.md`; they re-anchor to the relocated lane.
- Do not touch the `improve` category, `test-review-code`, or `admin-review-handoff` surfaces (sibling leaves 02 and 03 own those).
- Do not hand-edit consumer `.spec` state; consumers are migrated only by the update flow.
- Local cleanup of this framework repo's own `.spec/learnings/` runtime folder is incidental fallout of the migration step, not a contract deliverable.

## Deliverables

- Template: learnings folder removed; `patches/` template folder in its place.
- `validate-spec-path.ts`: learnings family and both lanes removed; `patches` family with a writable `.spec/patches/` lane added.
- `validate-orchestrator-work.ts`, `ensure-spec-exists.ts`: learnings checks and corrections scaffolding removed; sentinel breadcrumb retired with its guard; session-start patch-archive auto-migration added.
- `admin-project-init`, `admin-pre-update-check`: corrections copy step removed; patch paths re-pointed to `.spec/patches/`.
- `startup.md`, `orchestrator.md`: corrections reads and responsibility 7 removed.
- Four hook tests updated or retired with their subject behavior.
- Doc mentions removed or rewritten in `concepts.md`, `architecture.md`, `getting-started.md`, `framework-overview.md`.
- Update-flow migration step that moves consumer `.spec/learnings/patches/*` to `.spec/patches/` and retires `.spec/learnings/`, exercised by a test or fixture.
- Re-anchor notes on the two open patch issues pointing at the relocated lane.

## Inputs Reviewed

- Parent seed `issues/open/framework-redundancy-removal.md` (imported via consult-issue series materialization).
- Operator-locked decisions inherited from the seed: patch archive relocates to `.spec/patches/`; update chain and `cast-draft-changelog` stay; patch issues stay open.
- Grounded live surfaces listed under `## Grounding Anchors`.

## Findings

- The learnings family is woven through one validator on three distinct layers (family type, family list, lane rows), so removal without the replacement `patches` lane in the same commit would leave the archive unwritable — the exact defect `framework-patch-durability` tracks.
- `ensure-spec-exists.ts` is both the corrections scaffolder and the sentinel writer; the sentinel is telemetry about a legacy-root migration, not operator learning material, so its destination is a genuine planning fork rather than a mechanical move.
- `test-migrate-mode-source.ts` asserts sentinel content verbatim (`MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD |`), so the sentinel fork decides that test's fate too.
- `reference-index.md` carries no learnings/corrections rows today, so the seed's doc-scope claim overstates that one surface (recorded under `## Doc/Code Tensions`).
- `validate-spec-path.ts:120-135` lists `learnings` as a known category in two hardcoded category lists in addition to the family map; a naive lane-only removal would leave the category token behind.

## Recommended Direction

Delete the concept and its lanes, add the .spec/patches/ family and writable lane in the same change, re-point admin-pre-update-check and the two open patch issues at the new path, and re-point or retire the sentinel logging with its tests.

Reasoning: the seed's audit shows zero COR-N entries anywhere and a live patch archive trapped in the dead folder; a single atomic leaf that removes the host and lands the new lane together means the archive never has a homeless intermediate state, and the update-flow migration extends losslessness to consumers.

## Decision Framing

- Settled (operator, grill round): the mode-drift sentinel breadcrumb is retired entirely — the legacy mode-field strip in `ensure-spec-exists.ts` keeps running but writes no marker anywhere; the `legacyRootModeMigrationAlreadyLogged` guard goes with it, so a reappearing legacy `mode:` field is simply stripped again silently.
- Settled (operator, grill round): the consumer patch-archive migration is session-start auto-migration owned by `ensure-spec-exists.ts` — it idempotently moves `.spec/learnings/patches/*` to `.spec/patches/` and retires `.spec/learnings/` on the first session after the updated framework code lands.
- Settled (inherited): the relocation target is `.spec/patches/`; the two open patch issues re-anchor rather than close.
- Remaining for consultants: the exact removal inventory and test coverage shape, including the workspace-scoped learnings path noted under `## Doc/Code Tensions`.

## Detailed Checklist

- [ ] Workstream A — validator lane swap (atomic):
  - [ ] Remove `learnings` family (type union, family list, family map) and both lane rows from `validate-spec-path.ts`.
  - [ ] Remove `learnings` from both hardcoded category lists (`validate-spec-path.ts:120-135`).
  - [ ] Add `patches` family and writable `.spec/patches/` root lane in the same edit.
  - [ ] Remove `.spec/learnings/` checks from `validate-orchestrator-work.ts` (lines 11, 304, 386); add `.spec/patches/` handling if orchestrator-writable.
- [ ] Workstream B — scaffolding and sentinel:
  - [ ] Remove corrections scaffolding from `ensure-spec-exists.ts`; scaffold `.spec/patches/` instead.
  - [ ] Remove the sentinel append (`appendCorrectionLog`) and the `legacyRootModeMigrationAlreadyLogged` guard; the mode strip stays and runs whenever a legacy `mode:` field is present.
  - [ ] Update `test-migrate-mode-source.ts` / `test-mode-drift-pretool.ts` to assert the strip without any marker (including the strip-again-on-reappearance behavior).
- [ ] Workstream C — template and skills:
  - [ ] Move `.spec-template/learnings/patches/` to `.spec-template/patches/`; delete `.spec-template/learnings/`.
  - [ ] Remove the corrections copy step and terminal signal from `admin-project-init/SKILL.md`.
  - [ ] Re-point all patch paths in `admin-pre-update-check/SKILL.md` to `.spec/patches/`.
- [ ] Workstream D — orchestrator and docs:
  - [ ] Remove startup reads at `startup.md:29,112` and the tree-diagram line at 125.
  - [ ] Remove responsibility 7 from `orchestrator.md:61` and renumber if needed.
  - [ ] Rewrite or remove learnings mentions in `concepts.md`, `architecture.md`, `getting-started.md`, `framework-overview.md`.
- [ ] Workstream E — migration and tests:
  - [ ] Implement session-start auto-migration in `ensure-spec-exists.ts`: move `.spec/learnings/patches/*` losslessly to `.spec/patches/`, retire `.spec/learnings/`, idempotent on re-run.
  - [ ] Cover the migration with a test or fixture (populated archive, empty archive, already-migrated idempotence).
  - [ ] Update `test-workspace-state-scoping.ts` and `test-write-lane-reachability.ts` learnings fixtures to the new lane.
- [ ] Verification:
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
  - [ ] Repo-wide scan finds zero `learnings`/`corrections`/`COR-N`/`improvements.md` references outside `issues/`.
  - [ ] A patch write to `.spec/patches/` passes the spec-path validator; a write to `.spec/learnings/` is rejected.
- [ ] Preservation:
  - [ ] The framework-update chain skills remain invocable end to end.
  - [ ] The two open patch issues gain re-anchor addendum notes and stay open.

## Acceptance Criteria

hooks verify and typecheck pass; a repo-wide scan finds zero learnings/corrections/COR-N/improvements.md references outside issues/; a patch file write to .spec/patches/ passes the spec-path validator; the migration step is exercised by a test or fixture.

Individually checkable expansion:

- [ ] `bun run hooks:verify` passes.
- [ ] `bun run hooks:typecheck` passes.
- [ ] Repo-wide scan (excluding `issues/`) returns zero matches for `learnings`, `corrections.md`, `COR-N`, `improvements.md`.
- [ ] A `.spec/patches/<file>.patch` write passes `validate-spec-path.ts`.
- [ ] The consumer migration step has at least one executable test or fixture proving lossless relocation.
- [ ] `admin-pre-update-check` names `.spec/patches/` exclusively.

## Constraints And Exclusions

Do not delete or weaken the patch concept; do not close the framework-patch-durability or local-patch-preservation issues (re-anchor them); the update chain and admin-pre-update-check remain functional; consumer .spec state is migrated by the update flow, never hand-edited here.

Inherited operator-locked decisions: the framework-update chain (`admin-factory-update`, `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync`, `admin-apply-framework-update`) stays; `cast-draft-changelog` stays; business/project skills and `test-verify` are out of scope.

## Done Means

A fresh session starts without reading corrections, patches are writable at `.spec/patches/`, consumers migrate losslessly through the update flow, and no learnings reference survives outside `issues/`.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; consulted for learnings/skill rows (partial read: Skills section plus targeted row greps).
- `.claude/hooks/validation/validate-spec-path.ts` - learnings family, category lists, and lane rows this leaf removes and replaces.
- `.claude/hooks/validation/validate-orchestrator-work.ts` - learnings path checks.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` - corrections scaffolding and the sentinel writer.
- `.claude/skills/admin-project-init/SKILL.md` - corrections copy step and terminal signal.
- `.claude/skills/admin-pre-update-check/SKILL.md` - documented patch-archive paths.
- `.claude/workflow/orchestrator/startup.md` - mandatory corrections reads.
- `.claude/workflow/orchestrator.md` - core responsibility 7.
- `.claude/workflow/.spec-template/` - shipped learnings scaffold (directory listing).
- `.claude/docs/concepts.md`, `.claude/docs/architecture.md`, `.claude/docs/getting-started.md`, `.claude/docs/framework-overview.md` - learnings doc mentions.
- `.claude/hooks/tests/test-migrate-mode-source.ts`, `test-mode-drift-pretool.ts`, `test-workspace-state-scoping.ts`, `test-write-lane-reachability.ts` - learnings test fixtures.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Seed scope claims `reference-index.md` rows for learnings; a case-insensitive grep of the live index finds zero learnings/corrections rows — the index never advertised the concept, so this leaf has no index row to remove (confirmed divergence from seed).
- `admin-pre-update-check` documents `/.spec/learnings/patches/` as durable while `validate-spec-path.ts` authorizes no write lane there (confirmed; independently tracked by `framework-patch-durability` and `local-patch-preservation`).
- `validate-spec-path.ts:321-322` authorizes a ghost `learnings/improvements.md` lane defined by no doc, template, or skill (confirmed).
- `orchestrator.md:61` responsibility 7 has no implementing runbook and no writer (confirmed).
- `test-write-lane-reachability.ts:444` exercises a workspace-scoped `learnings/` path (`.spec/workspaces/website/learnings/foo.md`) the seed does not mention; implementation must decide whether workspace-scope learnings handling also falls out of the family removal.

## Addendum Log

- 2026-07-17: Materialized from parent seed `issues/open/framework-redundancy-removal.md` during series import; planning grill round pending in the same invocation.
- 2026-07-17: Grill round 1 settled the sentinel retirement and the session-start migration owner; answers integrated into the brief.
