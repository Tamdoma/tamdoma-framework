## 1. Goal
U1, wave 1. Implement D1/D2: write-satellite-batch gets the evidence contract from its real schema, without writer docs duplicating field lists.

## 2. Numbered acceptance criteria
1. C1: Real slot render includes one section named `## Evidence draft fields` for create/review page units and page repairs. It derives the names, meanings and allowed values from the schema, including every refusal field, anchor judgment fields, the dossier key rule and verbatim topic passage. No stamped fields. No section for other skills, an empty batch, choice-only batches (including choice repair), chrome-only or display-only repair.
2. C4: Existing real satellite batch fixture still fits; A runs the existing suite. No changes to fixtures, limits or pager.

## 3. Read-first list
Read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; `.claude/skills/_shared/scripts/context-build.ts` (shared rendering pattern: log facts), `gate-repairs.ts`, `check-batch-reads.ts`; schema and `writer-contract-context.test.ts` under `.claude/skills/write-satellite-content/`; `resolveBinding`/`assertTopicBindings` in `scripts/content-weaver-contract.ts` for the moved meanings. The optional starting patch is next to this brief, `planning-prototype.patch`; use `git apply --include=<owned path>` for each owned path only, and simplify it rather than taking it verbatim.

## 4. Change list and needed interfaces
Own only `.claude/skills/_shared/scripts/context-build.ts`, `.claude/skills/write-satellite-content/data/page-evidence.schema.json` and the new sibling skill script `.claude/skills/write-satellite-content/scripts/evidence-draft-contract.ts`. No prerequisite or shared test resource. Detached worktree `/home/ivan/.akrogon/worktrees/framework/render-evidence-contract-u1` at `44e02e48c9e52e5bdb58a677ff1cfe7fc3971237`.
- Mark root `_schema_version`, `slug`, `generation`, `session_id` and `tool_use_id`; also mark both IDs on anchor entries with `"x-script-stamped": true`. Keep validators, constraints and schema version unchanged. Descriptions carry writer intent, not duplicate schema value lists. For dossier keys: claim text for fact, literal kind for each Google measurement, ranking criterion name for ranking evidence. The older ranking key is accepted by legacy readers; do not change their behavior or suggest all legacy values are invalid. Topic passage is the printed text verbatim. The verdict allows exactly the schema's options and describes their meaning, not a verdict the worker should choose on given prose.
- `renderEvidenceDraftContract(schemaPath: string): string`: read with `node:fs` at render time. Follow local item refs, nested named fields and allowed options. Exclude marked fields before rendering a subtree. Keep type/use clear for arrays, especially scalar items, and nullable entries. Avoid applying a generic JSON Schema implementation. No `.claude/workspaces/` imports because fixture copies lack that tree. The test identifies the section by heading and checks field-attributed descriptions/options. Use plain short bullets.
- Add the block once after batch mapping/read checks. Choice exclusion must apply before dispatch mode: verify emits stale choices as `links`. Use `deriveUnitMode` and `PAGE_REPAIR_KINDS`; the batch mapper already refuses unknown types and unmapped repairs. Keep error propagation similar to sibling sections.

## 5. Do-not, reasons and exceptions
No tests/docs/other paths, runtime validation change, new dependency or live/paid work. No edits to scratch behavior (#880). On wrong tests, conflicted assumptions or unavailable targeted runner return mismatch evidence instead of crossing the scope unless A revises this brief. Never `git stash`: repository stashes are shared. Use a second worktree for base comparison. If settling WIP commits, `git reset --soft` to creation commit and squash only your chunk into one commit. Do not remove your worktree.

## 6. Ordered steps
1. Set schema annotations and supported shape/meaning (C1).
2. Implement the renderer and gated dispatch (C1/C4).
3. Run the targeted test, review owned Diff, commit only owned files. About 3 files and 14 turns (advisory).

## 7. Commands
From the worker cwd, `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` before testing. Run `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/evidence-fields-rendered/render-evidence-contract --name impl-u1-context -- bun test --isolate ./.claude/skills/write-satellite-content/test/writer-contract-context.test.ts`. A runs the combined criterion proofs and akrogon verify. Do not run merge checks.

## 8. Done-when, evidence and report
Commit C1 behavior and report the full commit hash; A will pick it and verify C4. Keep command output through run-check as above and read via `akrogon log` before citing the receipt. Fill in below before returning:

Commit: `0437962c283a0fe8349463f52a8cedae0517698c`

Changed files and reasons:
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`: Describe writer fields and mark fields stamped by assembly, with no validator or constraint changes.
- `.claude/skills/write-satellite-content/scripts/evidence-draft-contract.ts`: Read the schema at render time and print writer fields, nested entries, and allowed values.
- `.claude/skills/_shared/scripts/context-build.ts`: Include the contract once for eligible satellite page batches, after mapping and read checks.

Tests run: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` succeeded. `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/evidence-fields-rendered/render-evidence-contract --name impl-u1-context -- bun test --isolate ./.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` passed 25 tests, 0 failures, covering C1. Read back with `akrogon log`:
```text
check impl-u1-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/evidence-fields-rendered/render-evidence-contract/implementation/check-impl-u1-context-1795641262314-1011831.log
```

Known limitations: None known within U1.

Unverified criteria: C4 fixture fit and the existing suite are assigned to A after integration.
