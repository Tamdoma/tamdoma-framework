# Planning Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `01-learnings-removal`
Issue root: `issues/open/framework-redundancy-removal/01-learnings-removal/01s-learnings-removal/`

## User Intent Snapshot

Remove the never-exercised learnings/corrections concept everywhere while relocating the live durable-patch archive to .spec/patches/ with a writable allowlist lane.

- Requested change: delete the learnings/corrections concept from every framework contract surface (template, hooks, orchestrator runbooks, skills, blueprints, schema, tests, docs) and re-home the durable-patch archive to `.spec/patches/` in the same change.
- Outcome sought: no framework surface advertises or scaffolds learnings state; the patch archive lives at a recognized, framework-owned location; consumer projects are migrated losslessly by the hook-owned auto-migration.
- Why this matters now: every orchestrator session pays a mandatory startup read on permanently empty state, and the framework's own issue tooling grounds planning in docs that advertise the dead concept.
- Constraints and exclusions: the patch concept must never be homeless mid-change; the framework-update chain stays functional; `framework-patch-durability` re-anchors rather than closes; the absent `local-patch-preservation` artifact is reconciled, not recreated.
- Decision trigger: all planning forks are resolved by this synthesis; the phase awaits operator approval to begin implementation planning.

## Observed Symptom

corrections.md is scaffolded and read every session but has never received a COR entry anywhere, improvements.md exists only as a validator regex, and the only live artifact in learnings/ is the patch archive trapped inside the dead folder.

Concrete evidence, re-confirmed against live surfaces during the consultant passes:

- `.claude/workflow/.spec-template/learnings/` ships `corrections.md` plus `patches/.gitkeep`; `admin-project-init` copies `corrections.md` into every project and counts it as one of four terminal signals (`.claude/skills/admin-project-init/SKILL.md`).
- The orchestrator startup runbook mandates reading `/.spec/learnings/corrections.md` in both startup paths and its tree diagram (`.claude/workflow/orchestrator/startup.md:29,112,125`); `orchestrator.md:61` carries core responsibility 7 ("Handle corrections and coordinate learning") with no implementing runbook.
- `validate-spec-path.ts` defines a `learnings` framework-owned family (type union line 46, `FRAMEWORK_OWNED_FAMILIES` line 53, `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT` line 63, two hardcoded category lists at 122-123/132-133) whose only lane is `learnings/(corrections|improvements).md` (lines 321-322); no doc, template, or skill defines `improvements.md`.
- `validate-orchestrator-work.ts` grants `.spec/learnings/` to the orchestrator lane (`isOrchestratorOwnedPath` line 304), documents it in the header comment (line 11), and uses `.spec/learnings/corrections.md` in its CLI self-test list (line 386).
- The sole real writer is the mode-drift migration sentinel appended by `ensure-spec-exists.ts` (`MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` line 85, `legacyRootModeMigrationAlreadyLogged` lines 87-95, `appendCorrectionLog` lines 97-102).
- `admin-pre-update-check` documents `/.spec/learnings/patches/` as the durable patch archive while the archive is blocked for hooked writes — not because "no lane exists" generically, but because `learnings` is a framework-owned family whose non-matching descendants are rejected as "Malformed framework-owned learnings path" (`validate-spec-path.ts`, `protectedCoreViolation`).
- Five surfaces missed by the original inventory still teach the concept: `.claude/workspaces/global/blueprints/_template.md` ("Check corrections.md before starting"), the local-business, national-brand, and ecommerce website blueprints (per-phase corrections checks), and `.claude/schemas/agent.schema.yaml` (corrections-to-prevention-patterns description example).

## Expected Behavior

No learnings surface remains in template, hooks, orchestrator, blueprints, schema, tests, or docs; patches live at .spec/patches/ as a recognized framework-owned family; the auto-migration relocates existing consumer patch archives losslessly; the mode strip runs silently with only its console signal.

Expanded: after this leaf merges, a fresh project init scaffolds `.spec/patches/.gitkeep` (no learnings state), session startup reads no corrections file, the spec-path validator recognizes `.spec/patches/<name>.patch` and `.spec/patches/.gitkeep` writes silently, treats a `.spec/learnings/` write as unmatched (advisory-allowed, not rejected — `decideSpecPath` is default-allow for unmatched `.spec/` paths), blocks workspace-scoped `patches/` placement as a malformed root-only framework family, `admin-pre-update-check` instructs re-apply from `.spec/patches/`, and a consumer's first hooked Write/Edit or Task/Agent preflight boundary after the updated framework code lands migrates its old `patches/*` content byte-for-byte to the new path and retires `.spec/learnings/`.

## Scope Of The Leaf

Spec template learnings folder, validate-spec-path learnings family and lanes, validate-orchestrator-work checks, ensure-spec-exists scaffolding and sentinel, admin-project-init copy step and terminal signal, admin-pre-update-check patch paths, startup.md reads, orchestrator.md responsibility 7, the global blueprint template, the three website blueprints, agent.schema.yaml, four-plus hook tests, learnings mentions in concepts/architecture/getting-started/framework-overview docs, and the hook-owned migration of consumer patch archives.

Named-surface inventory:

- Template: `.claude/workflow/.spec-template/learnings/corrections.md` (delete), `.claude/workflow/.spec-template/learnings/patches/.gitkeep` (move to `.claude/workflow/.spec-template/patches/.gitkeep`).
- Hooks: `.claude/hooks/validation/validate-spec-path.ts` (family union 46, family list 53, family map 63, category lists 122-123/132-133, lane rows 321-322); `.claude/hooks/validation/validate-orchestrator-work.ts` (lines 11, 304, 386); `.claude/hooks/infrastructure/ensure-spec-exists.ts` (sentinel constant 85, guard 87-95, `appendCorrectionLog` 97-102, `migrateLegacyRootMode`, `ensureSpecExists`).
- Skills: `.claude/skills/admin-project-init/SKILL.md` (copy step, fourth terminal signal); `.claude/skills/admin-pre-update-check/SKILL.md` (description, re-apply command, listing step, key points).
- Orchestrator: `.claude/workflow/orchestrator/startup.md:29,112,125`; `.claude/workflow/orchestrator.md:61`.
- Blueprints and schema: `.claude/workspaces/global/blueprints/_template.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/schemas/agent.schema.yaml`.
- Tests: `.claude/hooks/tests/test-mode-drift-pretool.ts`; `test-migrate-mode-source.ts`; `test-workspace-state-scoping.ts` (fixtures at 94, 125); `test-write-lane-reachability.ts` (workspace fixture at 444 plus learnings lane fixtures); one new focused patch-migration test registered in `hooks:selftest`.
- Docs: `.claude/docs/concepts.md:23`, `.claude/docs/architecture.md:21`, `.claude/docs/getting-started.md:62`, `.claude/docs/framework-overview.md:425` plus its second learnings passage. `llm-context.md` needs no change (zero live matches).
- Consumer migration: preflighted one-way move of `.spec/learnings/patches/*` to `.spec/patches/` with retirement of `.spec/learnings/`, owned by `ensureSpecExists()`.

## Non-Goals

- Do not delete or weaken the patch concept itself; only its host location changes.
- Do not close `issues/open/framework-patch-durability.md`; it re-anchors to the relocated lane. Do not recreate `issues/open/local-patch-preservation.md` (absent from the working tree); reconcile that operator-owned deletion at implementation time.
- Do not touch the `improve` category, `test-review-code`, or `admin-review-handoff` surfaces (sibling leaves 02 and 03 own those).
- Do not hand-edit consumer `.spec` state; consumers are migrated only by the hook-owned auto-migration.
- Do not add a learnings tombstone block to the validator, a `TAMDOMA_TEST_DISABLE_*` switch for the patch migration, or a blanket descendant write lane under `patches/` (all rejected in synthesis; see Judge Synthesis).
- Local cleanup of this framework repo's own `.spec/learnings/` runtime folder is incidental fallout of the migration step, not a contract deliverable.

## Deliverables

- Template: learnings folder removed; `patches/.gitkeep` template in its place.
- `validate-spec-path.ts`: learnings family, category tokens, and lane removed; root-only framework-owned `patches` family with explicit `patches/[name].patch` and `patches/.gitkeep` lanes added atomically.
- `validate-orchestrator-work.ts`: orchestrator ownership transferred from `.spec/learnings/` to `.spec/patches/` (grant, header comment, CLI self-test path).
- `ensure-spec-exists.ts`: sentinel constant, guard, and `appendCorrectionLog` removed; `migrateLegacyRootMode` strips a legacy root `mode:` whenever present, returns `{ migrated: true, mode }`, and keeps its console signal; new single-purpose preflighted patch-archive migration called from `ensureSpecExists()`.
- `admin-project-init`: corrections copy rule and terminal signal replaced by `.spec/patches/.gitkeep` as the fourth convergence signal.
- `admin-pre-update-check`: every archive reference re-pointed to `.spec/patches/`; gitignore coverage of the new path verified (the whole `.spec/` tree is ignored by the root rule).
- `startup.md`, `orchestrator.md`: corrections reads, tree line, and responsibility 7 removed (with a grep for responsibility-number cross-references before renumbering).
- Blueprint template, three website blueprints, and `agent.schema.yaml`: corrections language removed or rewritten against an existing non-learning framework behavior.
- Doc mentions removed or rewritten in `concepts.md`, `architecture.md`, `getting-started.md`, `framework-overview.md`.
- Tests: mode tests updated to markerless strip semantics; focused migration test added and registered in the enumerated `hooks:selftest` chain; workspace-scoping fixtures reseeded; write-lane reachability fixtures repointed; orchestrator-work assertion for the new archive grant.
- Re-anchor addendum on `framework-patch-durability`; reconciliation note for the absent `local-patch-preservation` artifact.

## Inputs Reviewed

- Parent seed `issues/open/framework-redundancy-removal.md` (imported via consult-issue series materialization).
- Operator-locked decisions inherited from the seed and grill round: patch archive relocates to `.spec/patches/`; sentinel breadcrumb retired entirely; migration owned by `ensure-spec-exists.ts`; update chain and `cast-draft-changelog` stay; patch issues stay open.
- Both consultant independent positions plus two rebuttal rounds each (`planning/claude.md`, `planning/codex.md`).
- Grounded live surfaces listed under `## Grounding Anchors`.

## Findings

- `decideSpecPath` is default-allow: unmatched `.spec/` paths return `allowed: true` with an advisory. Three consequences: the archive is blocked today by the framework-owned-family rule (not by generic lane absence); `.spec/patches/` writes are already advisory-allowed today, so the lane work is about recognition and protection, not writability; and post-removal `.spec/learnings/` writes become advisory-allowed, not rejected (`validate-spec-path.ts`, `decideSpecPath`, `protectedCoreViolation`).
- `ensureSpecExists()` runs on Write/Edit and Task/Agent pretool boundaries (`hooks/index.ts:222`, `pretool-task.ts:24`), not at literal session open; "session-start auto-migration" means the first hooked mutation or spawn boundary after updated framework code lands. A read-only session migrates nothing.
- Every lane in `buildRootControlPatterns` is an explicit enumerated pattern tied to a documented producer; the catalog contains no freeform descendant lane (`validate-spec-path.ts`, `buildRootControlPatterns`).
- `validate-spec-path.ts:120-135` lists `learnings` in two hardcoded category lists in addition to the family map; a lane-only removal would leave the category token behind.
- `test-migrate-mode-source.ts` asserts sentinel content verbatim; the settled sentinel retirement decides that test's rewrite.
- `reference-index.md` carries no learnings/corrections rows and its `validate-spec-path.ts` row already states the default-allow contract; no index row is manufactured merely to delete it, but the index-drift audit runs at implementation.
- The conversation-start git snapshot listed `issues/open/local-patch-preservation.md`, but the file is absent from the live working tree (re-confirmed this pass).

## Recommended Direction

Delete the concept and its lanes, add the root-only .spec/patches/ family with flat patch and gitkeep lanes in the same change, implement the preflighted hook-owned migration, re-point admin-pre-update-check and project-init at the new path, sweep all nine doc/blueprint/schema surfaces, and retire the sentinel with its tests.

Reasoning: the seed's audit shows zero COR-N entries anywhere and a live patch archive trapped in a framework-owned family with no archive lane; a single atomic leaf that removes the host family and lands the new family together means the archive never has an unprotected intermediate state, and the preflighted migration extends losslessness to consumers without partial-move or silent-deletion failure modes.

## Judge Synthesis

Both consultants converged, across one independent round and two rebuttal rounds each, on everything except two forks. Convergence (adopted without change): the five-surface inventory expansion; the default-allow validator correction and no-tombstone stance; root-only family registration; orchestrator-grant transfer; the full preflight migration contract (enumerate the complete source tree before any mutation; accept byte-identical destinations as idempotent duplicates; raise a specific collision error naming both paths on differing bytes; raise a residue error if `.spec/learnings/` holds material outside `corrections.md` and the `patches/` subtree; preserve unknown files inside `patches/` as archive content; only then move, dedupe, delete the retired corrections file, and remove empty directories; no-op when the source is absent); "first hooked mutation or spawn boundary" timing vocabulary; `.spec/patches/.gitkeep` as the replacement fourth project-init terminal signal; retention of `migrateLegacyRootMode`'s console signal; `framework:verify` once at leaf close; explicit `hooks:selftest` registration; and reconciliation (not recreation) of the absent `local-patch-preservation` artifact.

Fork 1 — recognized lane shape (narrow flat lanes vs. blanket descendant lane). Decided for the narrow lanes (`patches/[name].patch` + `patches/.gitkeep`). Migration preservation and write authorization are distinct guarantees: the validator is consulted only at future mutation boundaries and never invalidates bytes already on disk, so losslessly migrated nested residue survives regardless of lane shape; the migration test matrix proves that survival byte-for-byte. The host catalog contains only enumerated producer-backed lanes, and no live producer writes nested or non-`.patch` archive content — the runbook's contract is flat `*.patch` files and the template's is `.gitkeep`. A blanket descendant lane would be the catalog's first freeform lane, weakening the protected family without a producer; a future archive shape earns its lane when a producer appears. Accepted tradeoff: a hooked Write/Edit against hypothetical migrated nested residue is blocked with lane guidance (bytes remain readable and Bash-editable); this is rarer and cheaper than a standing catalog weakening.

Fork 2 — a `TAMDOMA_TEST_DISABLE_*` switch for the patch migration. Rejected. The existing mode-source switch serves a specific negative invariant (proving `validateModeSource` blocks the illegal root field while migration is suppressed); the patch migration has no equivalent invariant. Coverage comes from a single-purpose exported migration function tested over temporary fixture roots plus at least one enabled hooked-path integration case. If implementation uncovers a concrete isolation requirement, it is judged then.

## Decision

Approved shape: one atomic leaf that (a) removes the `learnings` family, category tokens, and lane while registering a root-only framework-owned `patches` family with explicit `patches/[name].patch` and `patches/.gitkeep` lanes; (b) transfers orchestrator ownership to `.spec/patches/`; (c) retires the mode-drift sentinel while keeping the silent repeat-strip with its console signal; (d) implements the preflighted, one-way, hook-owned archive migration with collision and residue errors and no disable switch; (e) replaces project-init's fourth terminal signal with `.spec/patches/.gitkeep`; (f) sweeps startup, orchestrator, four docs, four blueprints, and the agent schema; and (g) proves each behavior with registered tests and the three verification gates. No user-choice fork remains; the phase awaits approval.

## Detailed Checklist

- [ ] Workstream A — validator lane swap (single commit):
  - [ ] Remove `learnings` from the family union (46), `FRAMEWORK_OWNED_FAMILIES` (53), `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT` (63), both hardcoded category lists (122-123, 132-133), and the lane row (321-322) in `validate-spec-path.ts`. Do not add `patches` to the category lists — it is a path family, not an agent category.
  - [ ] Add `patches` to the family union, `FRAMEWORK_OWNED_FAMILIES`, and `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT`; add `patches/[name].patch` and `patches/.gitkeep` lanes in `buildRootControlPatterns`, root scope only.
  - [ ] Replace `.spec/learnings/` with `.spec/patches/` in `isOrchestratorOwnedPath` (304), the header comment (11), and the CLI self-test list (386) in `validate-orchestrator-work.ts`.
- [ ] Workstream B — sentinel retirement:
  - [ ] Remove `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` (85), `legacyRootModeMigrationAlreadyLogged` (87-95), and `appendCorrectionLog` (97-102) from `ensure-spec-exists.ts`; `migrateLegacyRootMode` strips whenever a legacy root `mode:` is present, returns `{ migrated: true, mode }`, and keeps its `console.log` signal (130).
  - [ ] Preserve the `TAMDOMA_TEST_DISABLE_MODE_SOURCE_MIGRATION` negative case: with migration disabled, `validateModeSource` still blocks the illegal root field.
  - [ ] Update `test-migrate-mode-source.ts` / `test-mode-drift-pretool.ts`: strip without any marker, strip-again-on-reappearance, no corrections file created, disabled-case block intact.
- [ ] Workstream C — template and skills:
  - [ ] Move `.spec-template/learnings/patches/.gitkeep` to `.spec-template/patches/.gitkeep`; delete `.spec-template/learnings/` (including `corrections.md`).
  - [ ] `admin-project-init/SKILL.md`: replace the corrections copy rule and terminal signal with `.spec/patches/.gitkeep` as the fourth convergence signal.
  - [ ] `admin-pre-update-check/SKILL.md`: re-point the description, re-apply command, listing step, and key points to `.spec/patches/`; confirm the root `.spec/` gitignore rule keeps the survival claim true at the new path.
- [ ] Workstream D — orchestrator, blueprints, schema, docs:
  - [ ] Remove startup reads at `startup.md:29,112` and the tree-diagram line at 125.
  - [ ] Remove responsibility 7 from `orchestrator.md:61`; grep for responsibility-number cross-references before renumbering.
  - [ ] Remove the corrections check from `_template.md` and all three website blueprints.
  - [ ] Rewrite the `agent.schema.yaml` description example using an existing non-learning framework behavior.
  - [ ] Rewrite or remove learnings mentions in `concepts.md:23`, `architecture.md:21`, `getting-started.md:62`, and both `framework-overview.md` passages; leave `llm-context.md` untouched.
- [ ] Workstream E — migration and tests:
  - [ ] Implement the preflighted one-way migration as a single-purpose exported function beside `migrateLegacyRootMode`, called from `ensureSpecExists()` before workspace seeding: full source-tree preflight → byte-identical destinations idempotent → collision error naming both paths → residue error for unknown material outside `corrections.md` and `patches/` → preserve unknown files inside `patches/` → move, dedupe, delete corrections, remove empty dirs → no-op when absent. No disable switch.
  - [ ] Add the focused migration test covering: populated nested content, empty archive, absent source, already-migrated rerun, identical destination, conflicting destination, unexpected residue, destination bytes preserved after failure; register it in the enumerated `hooks:selftest` chain in `package.json`.
  - [ ] Add at least one enabled hooked-path test proving the production call site runs the migration.
  - [ ] Update `test-workspace-state-scoping.ts` fixtures to seed `patches/.gitkeep` without corrections.
  - [ ] Update `test-write-lane-reachability.ts`: flat `.spec/patches/<name>.patch` recognized; `.spec/patches/nested/…` blocked as malformed framework-owned; repoint the line-444 fixture to `.spec/workspaces/website/patches/foo.md` (workspace-scoped block preserved); `.spec/learnings/…` unmatched/advisory-allowed.
  - [ ] Add or update orchestrator-work assertions proving the orchestrator may write under `.spec/patches/`.
- [ ] Verification:
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass; `bun run framework:verify` passes once at leaf close (blueprints, docs, and package registration all change).
  - [ ] Repo-wide scan (excluding `issues/`) returns zero matches for `learnings`, `corrections.md`, `COR-N`, `improvements.md`.
  - [ ] Run the index-drift spot-check on edited indexed files; record any drift.
- [ ] Preservation:
  - [ ] The framework-update chain skills remain invocable end to end.
  - [ ] `framework-patch-durability` gains a re-anchor addendum and stays open; the absent `local-patch-preservation.md` is reconciled without recreation.

## Acceptance Criteria

hooks verify and typecheck pass; a repo-wide scan finds zero learnings/corrections/COR-N/improvements.md references outside issues/; a patch file write to .spec/patches/ passes the spec-path validator; the migration step is exercised by a test or fixture.

Individually checkable expansion:

- [ ] `bun run hooks:verify`, `bun run hooks:typecheck`, and `bun run framework:verify` pass.
- [ ] Repo-wide scan (excluding `issues/`) returns zero matches for `learnings`, `corrections.md`, `COR-N`, `improvements.md` — including the blueprint and schema surfaces.
- [ ] A `.spec/patches/<file>.patch` write is recognized by a lane (silent pass, not advisory); `.spec/patches/.gitkeep` likewise.
- [ ] A `.spec/workspaces/<ws>/patches/…` write is blocked as a malformed root-only framework family.
- [ ] A `.spec/learnings/…` write is unmatched and advisory-allowed (no tombstone).
- [ ] The focused migration test matrix passes and is registered in `hooks:selftest`.
- [ ] `admin-pre-update-check` names `.spec/patches/` exclusively.

## Constraints And Exclusions

Do not delete or weaken the patch concept; do not close framework-patch-durability (re-anchor it); reconcile, never recreate, the absent local-patch-preservation artifact; the update chain and admin-pre-update-check remain functional; consumer .spec state is migrated only by the hook-owned auto-migration, never hand-edited here.

Inherited operator-locked decisions: the framework-update chain (`admin-factory-update`, `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync`, `admin-apply-framework-update`) stays; `cast-draft-changelog` stays; business/project skills and `test-verify` are out of scope; the sentinel is retired entirely; the migration owner is `ensure-spec-exists.ts`; the relocation target is `.spec/patches/`.

## Done Means

A fresh session scaffolds and reads no learnings state, flat patch writes validate silently at `.spec/patches/`, consumers migrate losslessly at their first hooked mutation or spawn boundary, and no learnings reference survives outside `issues/`.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; consulted for learnings/skill/validator rows (partial reads plus targeted row greps).
- `.claude/hooks/validation/validate-spec-path.ts` - family maps, category lists, lane catalog, `protectedCoreViolation`, `decideSpecPath` default-allow contract.
- `.claude/hooks/validation/validate-orchestrator-work.ts` - orchestrator ownership grant, header comment, CLI self-test path.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` - sentinel writer, guard, `migrateLegacyRootMode`, `ensureSpecExists` migration owner.
- `.claude/hooks/validation/validate-mode-source.ts` - the blocking validator behind the disabled-migration negative case.
- `.claude/hooks/index.ts`, `.claude/hooks/pretool/pretool-task.ts` - the two `ensureSpecExists` call boundaries that define migration timing.
- `.claude/skills/admin-project-init/SKILL.md` - corrections copy step and four-signal terminal contract.
- `.claude/skills/admin-pre-update-check/SKILL.md` - documented patch-archive paths, re-apply command, gitignore survival claim.
- `.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator.md` - mandatory corrections reads and responsibility 7.
- `.claude/workflow/.spec-template/` - shipped learnings scaffold (`corrections.md`, `patches/.gitkeep`).
- `.claude/workspaces/global/blueprints/_template.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md` - per-phase corrections checks.
- `.claude/schemas/agent.schema.yaml` - corrections description example.
- `.claude/docs/concepts.md`, `.claude/docs/architecture.md`, `.claude/docs/getting-started.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md` - learnings doc mentions (llm-context confirmed clean).
- `.claude/hooks/tests/test-migrate-mode-source.ts`, `test-mode-drift-pretool.ts`, `test-workspace-state-scoping.ts`, `test-write-lane-reachability.ts` - affected test fixtures.
- `package.json` - `hooks:selftest` enumerated chain, `hooks:verify`, `hooks:typecheck`, `framework:verify`.
- `.gitignore` - whole-tree `.spec/` consumer-ownership rule.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Seed scope claimed `reference-index.md` rows for learnings; the live index has zero learnings/corrections rows, and its `validate-spec-path.ts` row already states the default-allow contract — no index drift (confirmed).
- The materialized brief claimed the validator "rejects `.spec/learnings/` writes as unknown" and that removal without a replacement lane "would leave the archive unwritable"; both diverged from `decideSpecPath`'s default-allow contract and are corrected in this synthesis (the archive is blocked today by the framework-owned-family rule; old paths become advisory-allowed after removal).
- The grill-round term "session-start auto-migration" diverged from the live hook topology; resolved to "first hooked Write/Edit or Task/Agent preflight boundary" (`hooks/index.ts:222`, `pretool-task.ts:24`).
- `admin-pre-update-check` documents `/.spec/learnings/patches/` as durable while the validator blocks hooked writes there (confirmed; the defect this leaf fixes, tracked by `framework-patch-durability`).
- `validate-spec-path.ts:321-322` authorizes a ghost `learnings/improvements.md` lane defined by no doc, template, or skill (confirmed).
- `orchestrator.md:61` responsibility 7 has no implementing runbook and no writer (confirmed).
- The `test-write-lane-reachability.ts:444` workspace-scoped learnings fixture flips from blocked to advisory-allowed on family removal; resolved by repointing it to `.spec/workspaces/website/patches/foo.md` in the same commit.
- The conversation-start git snapshot listed `issues/open/local-patch-preservation.md` as present; the live working tree does not contain it (re-confirmed this pass) — reconcile at implementation, do not recreate.

## Addendum Log

- 2026-07-17: Materialized from parent seed `issues/open/framework-redundancy-removal.md` during series import; planning grill round pending in the same invocation.
- 2026-07-17: Grill round 1 settled the sentinel retirement and the session-start migration owner; answers integrated into the brief.
- 2026-07-17: Planning synthesis from both independent positions plus two rebuttal rounds each: adopted the converged inventory expansion, preflight migration contract, timing vocabulary, init fourth signal, and sentinel semantics; decided Fork 1 (lane shape) for narrow `patches/[name].patch` + `.gitkeep` lanes on the preservation-versus-authorization distinction and lane-catalog idiom; decided Fork 2 against a patch-migration disable switch; corrected the brief's rejection-expectation and writability framing to the validator's default-allow contract.
