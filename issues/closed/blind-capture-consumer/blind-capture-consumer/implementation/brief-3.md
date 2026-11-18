# Brief 3: composition-spine stage seed helpers

## 1. Goal

Plan D5 (composition-spine couplings): with `.claude/hooks/tests/fixtures` excluded from the consumer, stage 2's `FAMILY_REL` handoff inputs and stage 6's `FAMILY_REL`/`REC_REL` handoff paths must be seeded into the consumer from the driver checkout. Criterion 3 (stage-2/6/10 input staging); also removes the stage-10 planted `rmSync` test lines now covered by the `*.test.*` exclusion.

## 2. Acceptance criteria

1. `capture.ts` exports `seedFamilyConsumer(root: string, consumer: string): void` — copies the whole `FAMILY_REL` tree from `root` into `consumer` at the same relative path (same `copyDir`-style recursion the file already has).
2. `capture.ts` exports `seedStage6Consumer(root: string, consumer: string): void` — runs `seedFamilyConsumer` then copies `root + REC_REL + '/stage-2/output/templates/service.json'` to the same rel under `consumer`.
3. `stage2()` calls `seedFamilyConsumer(ROOT, CONSUMER)` after `buildConsumer()`; `stage6()` calls `seedStage6Consumer(ROOT, CONSUMER)` after `buildConsumer()`; `stage10()` keeps `seedStage10Consumer`.
4. The two planted `fs.rmSync` lines in `stage10()` deleting `.claude/hooks/tests/composition-spine.test.ts` and `build-routes.test.ts` from the consumer are removed (the `*.test.*` archive exclusion covers them).
5. `bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts` exits 0 — new cases assert the family tree and the stage-2 composition land under the consumer's `FAMILY_REL`/`REC_REL` paths.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` — `FAMILY_REL`/`REC_REL` constants, `stage10Inputs`/`seedStage10Consumer` (the pattern to mirror), `stage2()`/`stage6()`/`stage10()`.
- `.claude/hooks/tests/recording-driver-inputs.test.ts` — the committed test.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts`

Wave/commit records: wave 2, no unmet prerequisites (shared exclusion list landed in wave 1), no shared test resource, worker worktree created at the leaf's committed HEAD `c4e958db8c`.

Interface (final):

```ts
export function seedFamilyConsumer(root: string, consumer: string): void;
export function seedStage6Consumer(root: string, consumer: string): void;
```

Both copy to identical rels under the consumer (the recorded stage-6 handoff pins those paths; staged inputs may sit under an excluded path when they hold inputs only — design's staged-inputs correction).

## 5. Do-not, reasons and exceptions

- Do not change `stage10Inputs`/`seedStage10Consumer` signatures or behavior.
- Do not touch `capture-finalize.ts`, `capture-landing-composition.ts` or any other driver; another unit owns the strip-list deletion.
- Do not edit the test file; a planned test that is wrong or stays red returns a mismatch.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand; to set work aside commit it as WIP, then `git reset --soft c4e958db8c` and make the one returned commit.

## 6. Ordered steps

1. Add the two exported seed helpers beside `seedStage10Consumer` (criteria 1–2).
2. Call them in `stage2()`/`stage6()` after `buildConsumer()` (criterion 3).
3. Remove the two planted `rmSync` lines in `stage10()` (criterion 4).
4. Run the targeted test; green.
5. Commit all changes as ONE commit.

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once, in the worktree)
- `akrogon run-check --name u3-driver-inputs -- bun test --isolate ./.claude/hooks/tests/recording-driver-inputs.test.ts`

Cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

The test exits 0; one commit on the worktree HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
