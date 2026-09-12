# Implementation brief: handoff-schema-tests

## 1. Goal

Execute plan.md D1–D8: fold the 13 input test files that exercise `validate-handoff-schema.ts` / `handoff-resolver.ts` into one `<module>.test.ts` per source module under `.claude/hooks/tests/`, on the existing bun:test runner, with no case lost and no hook behavior changed. `handoff-resolver.test.ts` already exists as the resolver owner.

## 2. Acceptance criteria

1. Each source module exercised by the input files has exactly one test file named `<module>.test.ts` under `.claude/hooks/tests/`; none of the 13 input file names remain.
2. Every distinct assertion from the input files appears in an owner file; the leaf log records the input-file → owner-file mapping with the per-file case count before and after.
3. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.
4. `.claude/hooks/checksums.json` regenerated after rebase; `bun run hooks:verify` passes.
5. No file created or edited imports `harness/` other than `resetHookState` and the preload, calls `process.exit`, or spawns a hook with the checkout as cwd.

## 3. Read-first list

- `issues/open/hook-test-consolidation/handoff-schema-tests/{brief,design,plan}.md` (registered checkout)
- `.claude/hooks/AREA.md` — the one-file-per-module rule
- `.claude/hooks/tests/harness/{index,temp-project-root,state-fixtures,spec-sandbox-preload}.ts`
- `.claude/hooks/tests/{handoff-resolver,phase-actor}.test.ts` — existing owners to extend
- This skill's `ponytail.md`

## 4. Units

- brief-1: create `validate-handoff-schema.test.ts`; fold the 6 single-target schema files that use the shared spec root — `handoff-schema-delta`, `handoff-schema-ownership`, `handoff-schema-verified-inputs`, `handoff-schema-when-mode`, `input-manifest-vocabulary`, `fixture-consumer-state-isolation`.
- brief-2: fold the 3 temp-root schema files — `handoff-schema-conformance`, `handoff-schema-subroutine-contracts`, `validate-handoff-schema-invariants` — each into a `describe` block with its `createTempProjectRoot`/backup setup hoisted into `beforeAll`/`afterAll`.
- brief-3: split the 4 multi-module inputs (`effective-phases`, `blueprint-output-declarations`, `workspace-pathing-migration`, `workspace-state-scoping`) per-case into module owners; create `blueprint-resolution`, `ensure-spec-exists`, `hook-state`, `validate-phase-sequence`, `validate-spec-path`, `validate-orchestrator-work`, `manifest-enforcement` owner files; extend `phase-actor`, `handoff-resolver`, `validate-handoff-schema`.
- brief-4: delete the 13 input files, regenerate `checksums.json`, write the leaf-log mapping, run full verification.

## 5. Do-not

- Do not change any file under `.claude/hooks/{validation,infrastructure,pretool,posttool,subagentstart,userprompt}` — this leaf changes tests only.
- No new harness helpers; `harness/` imports limited to `resetHookState` + the preload (criterion 5).
- Do not drop a case silently; every dropped duplicate is recorded in the leaf log.
- Do not commit under `issues/`; artifacts live only in the registered checkout.
- Do not weaken or skip a failing test to go green; a case that cannot pass in its owner returns a mismatch with evidence.
- Do not create an owner file for a module that already has one — extend the existing `<module>.test.ts`.

## 6. Order

brief-1 → brief-2 → brief-3 → brief-4, sequential, one worktree. brief-3 depends on the `validate-handoff-schema.test.ts` owner existing (brief-1/2). brief-4 deletes inputs only after all folds land.

## 7. Commands

Workers run the resolved changed-test command plus a targeted owner-file run:

```
AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775 bun run hooks:parity && bun run contracts:verify
bun test --isolate .claude/hooks/tests/<owner>.test.ts   # each owner file touched
```

B runs the full `bun run hooks:selftest` and `bun run hooks:verify` after the last unit.

## 8. Done-when, evidence and report

All 5 acceptance criteria green; the leaf log carries the input→owner mapping with before/after case counts; full-suite and verify evidence pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
