# Position

Proceed with one atomic learnings removal and patch-archive relocation, but do not approve the current planning inventory unchanged. The direction is correct: the framework should stop scaffolding, reading, validating, and teaching corrections while preserving the only live asset under that namespace by moving it to `/.spec/patches/`. The live framework still makes corrections part of root initialization, both startup modes, orchestrator responsibility, validator ownership, and user-facing vocabulary, so deleting only the template folder would leave an active distributed contract behind. (`.claude/skills/admin-project-init/SKILL.md`; `.claude/workflow/orchestrator/startup.md`; `.claude/workflow/orchestrator.md`; `.claude/hooks/validation/validate-spec-path.ts`; `.claude/docs/framework-overview.md`)

The brief needs three mandatory repairs before synthesis:

1. Expand the removal inventory. Beyond the surfaces already listed in the brief, the bounded live scan finds four blueprint surfaces and `agent.schema.yaml`: `.claude/workspaces/global/blueprints/_template.md`, the local-business, national-brand, and ecommerce blueprints, and `.claude/schemas/agent.schema.yaml`. Each blueprint still instructs every phase to check `corrections.md`, and the schema still uses corrections-to-prevention-patterns as its canonical description example. (`.claude/workspaces/global/blueprints/_template.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/schemas/agent.schema.yaml`)
2. Correct the old-path acceptance claim. `decideSpecPath` deliberately allows unmatched `.spec/` paths with an advisory; removing `learnings` from the framework-family map therefore makes `/.spec/learnings/...` unrecognized but allowed, not rejected. Adding a learnings-specific tombstone block would preserve the very vocabulary the issue requires removing. The correct acceptance test is that learnings has no recognized family or lane and no framework writer, while `/.spec/patches/...` is recognized and allowed. (`.claude/hooks/validation/validate-spec-path.ts`, `decideSpecPath`; `.claude/docs/reference-index.md`, `.claude/hooks/validation/validate-spec-path.ts` row)
3. Define “lossless migration” before implementation. The current `ensureSpecExists` hook is invoked before Write/Edit and Task/Agent operations, not at session-open time, and its existing folder copier has no archive relocation or collision contract. Under the operator-locked owner, “session-start migration” must mean the first hooked mutation or spawn boundary after updated framework code lands. (`.claude/hooks/index.ts`, Write/Edit preflight; `.claude/hooks/pretool/pretool-task.ts`, `prepareTaskInvocation`; `.claude/hooks/infrastructure/ensure-spec-exists.ts`, `ensureSpecExists`)

The index itself does not advertise a learnings primitive. Its affected rows describe the generic responsibilities of project init, pre-update checks, startup, blueprints, hook infrastructure, and validators, and those descriptions remain accurate after removal; implementation should run the index-drift audit but should not manufacture a learnings row merely to delete it. (`.claude/docs/reference-index.md`, Skills, Workflow, Schemas, and Hooks sections)

# Recommended Direction

## 1. Replace the root family atomically

In `validate-spec-path.ts`, replace the `learnings` member with a root-only, framework-owned `patches` family in the union, `FRAMEWORK_OWNED_FAMILIES`, and `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT`. Replace the corrections/improvements lane with one descendant lane for `/.spec/patches/`, including `.gitkeep` and archived patch files. This keeps malformed paths under a framework-owned root blocked while making the intended archive recognized. (`.claude/hooks/validation/validate-spec-path.ts`, `SpecPatternFamily`, `FRAMEWORK_OWNED_FAMILIES`, `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT`, and `buildRootControlPatterns`)

Remove `learnings` from both `loadKnownAgents` category lists. Do not replace it with `patches` there: patch storage is a framework-owned path family, not an agent/category name. (`.claude/hooks/validation/validate-spec-path.ts`, `loadKnownAgents`)

In `validate-orchestrator-work.ts`, replace the broad `/.spec/learnings/` orchestrator-owned prefix with `/.spec/patches/` and update its executable sample path. This is not optional: the archive is described as a framework-update durability mechanism, and its current host is explicitly orchestrator-owned. (`.claude/hooks/validation/validate-orchestrator-work.ts`, `isOrchestratorOwnedPath`; `.claude/skills/admin-pre-update-check/SKILL.md`, “Check for patches”)

## 2. Make the template and init contract converge on patches

Move `.claude/workflow/.spec-template/learnings/patches/.gitkeep` to `.claude/workflow/.spec-template/patches/.gitkeep` and remove `learnings/corrections.md`. The physical template currently contains exactly the corrections file and patch placeholder under `learnings`, so the move preserves the only non-corrections scaffold. (`.claude/workflow/.spec-template/learnings/corrections.md`; `.claude/workflow/.spec-template/learnings/patches/.gitkeep`)

Update `admin-project-init` by replacing the corrections terminal signal and copy rule with `/.spec/patches/.gitkeep`, rather than merely shrinking the terminal contract from four signals to three. That makes repeated project initialization converge additively on the new durable archive without overwriting consumer content. (`.claude/skills/admin-project-init/SKILL.md`, Ownership, Terminal State, and Step 2)

Update `admin-pre-update-check` so its description, reapply command, listing step, and key points name only `/.spec/patches/`. The update coordinator should otherwise remain unchanged because it already composes pre-check, fetch/merge, optional schema sync, and reconciliation as independent existing units. (`.claude/skills/admin-pre-update-check/SKILL.md`; `.claude/skills/admin-factory-update/SKILL.md`, Process)

## 3. Implement a preflighted, one-way archive migration

Add one single-purpose migration function beside `migrateLegacyRootMode` and call it from `ensureSpecExists` before workspace seeding and before returning. It should:

- inspect `/.spec/learnings/patches/` and map every source file to the same relative path under `/.spec/patches/`;
- preflight the complete source tree before moving anything;
- accept an already-present destination only when its bytes are identical, treating it as an idempotent duplicate;
- raise a specific collision error naming both paths when destination bytes differ;
- raise a specific residue error if `/.spec/learnings/` contains consumer material outside `corrections.md` and `patches/`, so unknown user data is never silently deleted;
- create `/.spec/patches/`, move all preflighted files, remove identical source duplicates, then remove the dead `corrections.md` and empty `learnings/` directories; and
- do nothing when the source namespace is absent, making subsequent hook calls idempotent.

This contract supplies the missing failure semantics without a fallback or partial success shape. It also accounts for the destination `.gitkeep` that new templates or project init may already have created. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`, `copyFolderSync` and `ensureSpecExists`; `.claude/workflow/.spec-template/learnings/patches/.gitkeep`)

Keep `migrateLegacyRootMode`, but remove its local correction-log constant, `legacyRootModeMigrationAlreadyLogged`, and `appendCorrectionLog`. When a legacy root `mode:` field appears, strip it every time and return `{ migrated: true, mode }`; when test migration is disabled, `validateModeSource` should continue to block the illegal root field with its existing diagnostic code. This implements the operator's settled “strip again silently” choice without weakening the independent mode-source invariant. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`, `migrateLegacyRootMode`; `.claude/hooks/validation/validate-mode-source.ts`, `validateModeSource`; `.claude/hooks/tests/test-mode-drift-pretool.ts`)

## 4. Remove every remaining contract mention

Delete the corrections reads and tree entry from both startup modes, and remove orchestrator responsibility 7 rather than replacing it with another learning abstraction. (`.claude/workflow/orchestrator/startup.md`, Blueprint Startup and Direct Mode; `.claude/workflow/orchestrator.md`, Core Responsibilities)

Delete “check corrections” from the global blueprint template and all three live website blueprints. Remove the corrections example from `agent.schema.yaml` or rewrite it using an existing non-learning framework behavior. (`.claude/workspaces/global/blueprints/_template.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/schemas/agent.schema.yaml`)

Remove or rewrite the concept in `architecture.md`, `getting-started.md`, `concepts.md`, and both learnings passages in `framework-overview.md`. No change is needed in `llm-context.md` because its current live vocabulary contains no learnings/corrections reference. (`.claude/docs/architecture.md`; `.claude/docs/getting-started.md`; `.claude/docs/concepts.md`; `.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md`)

## 5. Give each behavior an executable proof

Keep mode-strip assertions in `test-migrate-mode-source.ts` and `test-mode-drift-pretool.ts`, but change them to prove no corrections file is created and a reintroduced root mode is stripped again. Preserve the test-disabled case proving that the mode-source validator still blocks. (`.claude/hooks/tests/test-migrate-mode-source.ts`; `.claude/hooks/tests/test-mode-drift-pretool.ts`; `.claude/hooks/validation/validate-mode-source.ts`)

Add a focused patch-migration test and register it in `hooks:selftest`. Existing tests cover mode migration, workspace template scoping, path reachability, and pretool enforcement, but none owns archive collision and residue semantics. The focused test should cover populated nested content, empty archive, absent source, already-migrated rerun, identical destination, conflicting destination, unexpected residue, and preservation of destination bytes after failure. (`.claude/docs/reference-index.md`, Hooks test rows; `.claude/hooks/tests/test-migrate-mode-source.ts`; `.claude/hooks/tests/test-mode-drift-pretool.ts`; `.claude/hooks/tests/test-workspace-state-scoping.ts`; `.claude/hooks/tests/test-write-lane-reachability.ts`; `package.json`, `hooks:selftest`)

Update `test-workspace-state-scoping.ts` fixtures to seed `patches/.gitkeep` without corrections. Update `test-write-lane-reachability.ts` to prove a root patch descendant is recognized, a workspace-scoped patch descendant is blocked as a malformed root-only framework family, and an old learnings path is merely unmatched/advisory rather than protected. Add or update the existing orchestrator-work assertions to prove the orchestrator may write under the new archive. (`.claude/hooks/tests/test-workspace-state-scoping.ts`; `.claude/hooks/tests/test-write-lane-reachability.ts`; `.claude/hooks/validation/validate-orchestrator-work.ts`)

# Risks

- A move-first implementation can partially relocate an archive before discovering a collision. Full preflight is therefore part of correctness, not optional hardening. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`, current absence of patch migration)
- Calling the behavior “session-start” can create a false timing guarantee. The current owner runs on Write/Edit and Task/Agent pretool boundaries, so a read-only session will not migrate anything. (`.claude/hooks/index.ts`; `.claude/hooks/pretool/pretool-task.ts`)
- Removing the `learnings` family changes the workspace fixture from blocked to default-allowed unless the test is deliberately rewritten around the new root-only `patches` family. (`.claude/hooks/tests/test-write-lane-reachability.ts`; `.claude/hooks/validation/validate-spec-path.ts`, `protectedCoreViolation`)
- The brief's zero-reference scan will fail unless blueprint constraints and the schema example are added to scope. (`.claude/workspaces/global/blueprints/_template.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/schemas/agent.schema.yaml`)
- `issues/open/local-patch-preservation.md` is currently absent from the working tree, so the implementation pass must reconcile that operator-owned deletion before attempting the brief's required re-anchor; this planning pass must not recreate or overwrite it.

# Simpler Alternative

The smallest safe solution is still the atomic leaf above. A narrower “delete corrections, leave patches under learnings” edit would preserve the dead namespace and the mandatory startup vocabulary. A narrower “move the template only” edit would strand existing consumers. A learnings-specific rejection tombstone would contradict the zero-reference outcome and the validator's default-allow design. (`.claude/workflow/orchestrator/startup.md`; `.claude/workflow/.spec-template/learnings/patches/.gitkeep`; `.claude/hooks/validation/validate-spec-path.ts`, `decideSpecPath`)

# Checklist

- [ ] Add the five omitted removal surfaces to the planning inventory: global blueprint template, three website blueprints, and `agent.schema.yaml`.
- [ ] Replace the learnings family with a root-only framework-owned patches family and descendant lane.
- [ ] Replace orchestrator ownership of `/.spec/learnings/` with `/.spec/patches/`.
- [ ] Change old-learnings acceptance from “rejected” to “unrecognized and advisory-allowed.”
- [ ] Move the template `.gitkeep`; remove the corrections template.
- [ ] Make `admin-project-init` converge on `/.spec/patches/.gitkeep` as its fourth terminal signal.
- [ ] Repoint every `admin-pre-update-check` archive reference.
- [ ] Implement full-tree migration preflight, identical-byte idempotence, collision failure, residue failure, move, and cleanup.
- [ ] Remove correction logging while preserving repeated legacy-mode stripping and the test-disabled validator block.
- [ ] Remove startup, orchestrator, blueprint, schema, and docs vocabulary.
- [ ] Add focused migration tests and register them in `hooks:selftest`.
- [ ] Update workspace, path-lane, mode-drift, and orchestrator ownership tests.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify` because indexed blueprints, docs, hooks, and package test registration all change. (`package.json`, `hooks:typecheck`, `hooks:verify`, and `framework:verify`)
- [ ] Run the bounded zero-reference scan outside `issues/`, accepting no remaining `learnings`, `corrections.md`, `COR-N`, or `improvements.md` matches.
- [ ] Re-anchor `framework-patch-durability` and reconcile the missing `local-patch-preservation` artifact without closing either issue.

## Rebuttal Addendum

Claude's independent position is directionally strong and corrects the brief's most important validator misconception. I agree that `decideSpecPath` default-allows unmatched `.spec/` paths with an advisory, that removing the `learnings` family therefore cannot make the old path reject, that a tombstone would preserve dead vocabulary, and that the replacement `patches` family should be root-scoped and inherit orchestrator ownership. The synthesis should adopt those points and rewrite the brief's writability rationale and old-path assertions. (`.claude/hooks/validation/validate-spec-path.ts`, `decideSpecPath`, `frameworkFamilyFromPath`, and `protectedCoreViolation`; `.claude/hooks/validation/validate-orchestrator-work.ts`, `isOrchestratorOwnedPath`; `.claude/docs/reference-index.md`, `validate-spec-path.ts` row)

I also accept Claude's narrower recognized-lane shape: the only live archive command writes and reapplies root-level `*.patch` files, so lanes for `patches/<name>.patch` and `patches/.gitkeep` fit the current contract better than an unrestricted descendant lane. Migration must still preserve every existing file beneath the old `patches/` directory, including nested or non-`.patch` consumer content, because lossless relocation is broader than authorization for future framework writes. The gitignore check is useful and already confirms that the whole `.spec/` tree, including the new path, remains consumer-owned and ignored. (`.claude/skills/admin-pre-update-check/SKILL.md`, re-apply command and patch-safety statement; `.gitignore`, `.spec/` rule)

Four material gaps remain in Claude's recommendation:

1. **The removal inventory is not yet accurate.** Claude treats the brief's inventory as complete, but the global blueprint template, all three live website blueprints, and `agent.schema.yaml` still carry corrections language and are absent from the brief's named scope, deliverables, checklist, and zero-reference workstream. Leaving them out guarantees that the stated acceptance scan fails. Synthesis must add these five surfaces explicitly. (`.claude/workspaces/global/blueprints/_template.md`, Constraints; `.claude/workspaces/website/blueprints/local-business-website.md`, Constraints; `.claude/workspaces/website/blueprints/national-brand-website.md`, Constraints; `.claude/workspaces/website/blueprints/ecommerce-website.md`, Constraints; `.claude/schemas/agent.schema.yaml`, description example)

2. **Move-as-you-go is not a lossless migration contract.** Claude proposes moving entries and failing on a same-name collision, but a collision discovered after earlier moves leaves a partially relocated archive. The existing `ensure-spec-exists.ts` provides only recursive copy/bootstrap behavior; it has no transactional archive primitive, collision policy, or rollback path to make that sequence safe. The migration must enumerate and preflight the complete source tree before the first mutation, map each file to the identical relative destination, accept an existing destination only when bytes are identical, and raise a specific collision error when they differ. Identical-byte acceptance is required because the new template or project-init may already have created `patches/.gitkeep`. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`, `copyFolderSync` and `ensureSpecExists`; `.claude/workflow/.spec-template/learnings/patches/.gitkeep`)

   Claude's final `remove .spec/learnings/ entirely` step is also unsafe without residue classification. Before deletion, the migration must fail if the old namespace contains anything outside the retired `corrections.md` file and the archive subtree; otherwise an undocumented consumer file can be erased even though the issue promises lossless migration. Unknown files *inside* `patches/` are archive content and must be preserved, not rejected. Only after the full preflight passes may the migration move files, remove identical source duplicates, delete the retired corrections file, and remove empty old directories. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`, current learnings paths in `legacyRootModeMigrationAlreadyLogged` and `appendCorrectionLog`; `.claude/workflow/.spec-template/learnings/corrections.md`)

3. **The timing guarantee must match the actual hook topology.** Claude calls `ensureSpecExists()` session-start bootstrap and says the migration runs every session. The live call sites run it before routed Write/Edit operations and before Task/Agent invocation; a read-only session does not execute it. Keep the operator's settled owner, but define "session-start auto-migration" precisely as the first hooked mutation or spawn boundary after updated framework code lands. Tests should exercise both adapters or the shared owner directly instead of claiming literal session-open behavior. (`.claude/hooks/index.ts`, Write/Edit pretool entry; `.claude/hooks/pretool/pretool-task.ts`, `prepareTaskInvocation`; `.claude/hooks/infrastructure/ensure-spec-exists.ts`, file header and `ensureSpecExists`)

4. **Project initialization should replace, not silently drop, its fourth convergence signal.** `admin-project-init` currently owns three root files plus the framework marker and reports "already configured" only when all four signals exist. Replacing the corrections signal and copy rule with `.spec/patches/.gitkeep` preserves that established additive convergence shape and gives the relocated archive an explicit initialization owner. Merely deleting the fourth signal weakens the terminal contract even though the replacement scaffold is part of this same leaf. (`.claude/skills/admin-project-init/SKILL.md`, Ownership, Terminal State, and Step 2; `.claude/workflow/.spec-template/learnings/patches/.gitkeep`)

I would not make a new `TAMDOMA_TEST_DISABLE_*` migration switch part of the planning contract. The existing mode-source switch supports a specific negative test in which migration must be disabled so `validateModeSource` can prove it blocks the illegal root field. The patch migration has no equivalent runtime invariant that requires bypassing its owner; a single-purpose exported migration function plus temporary fixture roots can test it directly, while at least one hooked-path test should prove the enabled production call. If implementation uncovers a concrete isolation requirement, it can be judged then rather than adding a production bypass speculatively. (`.claude/hooks/infrastructure/ensure-spec-exists.ts`, `TAMDOMA_TEST_DISABLE_MODE_SOURCE_MIGRATION` and exported `migrateLegacyRootMode`; `.claude/hooks/tests/test-mode-drift-pretool.ts`)

The synthesis should therefore merge Claude's validator semantics, root-only `*.patch`/`.gitkeep` lanes, orchestrator-ownership transfer, and gitignore verification with Codex's complete removal inventory, full-tree preflight, identical-byte idempotence, residue protection, pretool-boundary timing, replacement project-init signal, and focused migration coverage. No user decision remains: these are compatible refinements of the operator-locked atomic removal and relocation.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; independent position pending.
- 2026-07-17: Added Codex's detailed independent planning position from the sharpened brief and live framework surfaces; rebuttal remains pending.
- 2026-07-17: Added planning rebuttal round 1 against Claude's independent position; accepted its validator correction while tightening inventory, migration safety, timing, and initialization ownership.
