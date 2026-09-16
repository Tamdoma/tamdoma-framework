# Brief 1: hermetic validator spawn in batch-scripts.test.ts

## 1. Goal

Make the spawned `validate-handoff.ts` in `batch-scripts.test.ts` honor the preload's `TAMDOMA_TEST_SPEC_ROOT` sandbox, per plan D2 and D3. Root cause already proven: `Bun.spawnSync` without an `env` option does not inherit runtime `process.env` writes, so the spawned validator reads the live repo `.spec` and fails `handoff-blueprint-mismatch` in any repo with an active blueprint workspace.

## 2. Acceptance criteria

1. `run()` in `batch-scripts.test.ts` passes `env: { ...process.env }` to `Bun.spawnSync`.
2. A new test at file end pins the mechanism: with `process.env.TAMDOMA_TEST_SPEC_ROOT` pointed at a fixture foreign-spec (workspace `website`, blueprint `local-business-website`), `validateHandoff` on `testpfx-r1-b1.json` exits 1 and its output contains `handoff-blueprint-mismatch`; the env var is restored in `finally`.
3. Red/green evidence: with a `.spec` planted at the worktree root (contents below), the file fails the two named cases before the fix and passes all tests after; with `.spec` removed, all tests pass.
4. `bun run hooks:parity && bun run contracts:verify` exit 0.

## 3. Read-first

- `.claude/hooks/tests/batch-scripts.test.ts` — `run()` :33-36, `writeFixture` :38-43, `validateHandoff` :108-110, `fixtureRoot` :28, named cases :143/:221
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — the sandbox contract
- `.claude/hooks/tests/deliverable-verification.test.ts:22` — sibling pattern for saving/restoring `TAMDOMA_TEST_SPEC_ROOT`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file: `.claude/hooks/tests/batch-scripts.test.ts`.

- `run()`: add `env: { ...process.env }` to the `Bun.spawnSync` options object.
- New test, appended after the last test, reusing `writeFixture` and `validateHandoff`:
  - `writeFixture` paths under `foreign-spec/`: `foreign-spec/orchestrator/state.md` with frontmatter `workspace: website`; `foreign-spec/workspaces/website/orchestrator/state.md` with frontmatter `mode: blueprint`, `blueprint: local-business-website`, `phase: information-architecture`.
  - Save `process.env.TAMDOMA_TEST_SPEC_ROOT`, set it to `path.join(fixtureRoot, 'foreign-spec')`, call `validateHandoff(path.join(handoffDir, 'testpfx-r1-b1.json'))`, assert `code === 1` and output includes `handoff-blueprint-mismatch`, restore in `finally` (delete if previously unset).
  - Depends on the earlier test having emitted `testpfx-r1-b1.json` — same sequential-fixture pattern the file already uses (e.g. 'objective with newline and quote survives intact').

## 5. Do-not, reasons and exceptions

- Do not touch `validate-handoff-schema.ts`, `validate-handoff.ts`, or the three shell scripts — ambient-state resolution is intended validator behavior; the defect is the test spawn (design exclusion: no schema change).
- Do not commit the planted `.spec` or anything under `.temp/` — both are gitignored; remove the planted `.spec` when done.
- Do not weaken or reorder existing tests.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: the fix belongs in the test's spawn helper only; planted state is diagnostic scaffolding, never a deliverable.

## 6. Ordered steps

1. `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` → record all pass (baseline).
2. Plant `.spec/orchestrator/state.md` (`---\nworkspace: website\n---\n`) and `.spec/workspaces/website/orchestrator/state.md` (`---\nmode: blueprint\nblueprint: local-business-website\nphase: information-architecture\n---\n`) at the worktree root; re-run → record the two named cases failing `handoff-blueprint-mismatch` (red evidence). Leave `.spec` planted for step 4.
3. Apply the `run()` edit and add the pin test.
4. Re-run the file with `.spec` still planted → all tests pass, including the pin (green evidence). Remove `.spec`.
5. Re-run clean → all pass.
6. Run the commands in section 7.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```text
bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts
AKROGON_BASE=1f6f24744343354a872e1c0b570858b5bb3a384c bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All four acceptance criteria met with pasted command output; the planted `.spec` removed; `git status` shows only `batch-scripts.test.ts` modified.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
