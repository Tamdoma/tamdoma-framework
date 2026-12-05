# Sub-brief 1: capture flags (unit U1)

## 1. Goal

Implement plan decisions D5 and D12: the two capture scripts gain `--recording-dir` and `--max-budget-usd`, and `--prep-only` extends to the writer-lane cases, so the bench can run capture trials without overwriting committed fixture recordings and with a per-session spending limit. You own exactly these files:

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts`
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts`
- `.claude/workflow/scripts/lib/phase-capture.ts`

Edit nothing else. Write and edit no test file: the planned tests already exist and are A's.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/capture-bench-flags.test.ts` passes fully (9 assertions across T12, T14, T15). The test file is locked; read it first — it defines the exact exported names and signatures you implement.
2. `bun run hooks:typecheck` passes (your four files are inside the typecheck surface).
3. Behavior with no new flags is byte-identical to today: default recording destinations unchanged, no budget flag added to the claude argv when none is passed.
4. The in-file header comments (usage blocks) of both capture scripts document the new flags.

The test file `.claude/hooks/tests/capture-bench-flags.test.ts` imports, with signatures to match exactly:

```ts
import { caseDirFor, validateFlagCombination } from '.../capture-website';
import { sessionLaunchInput } from '.../capture-shared';
import { recordingDestFor } from '.../capture-seo-planning';
import { stageLaunchInput } from '../../workflow/scripts/lib/phase-capture';

caseDirFor('unique-pages', false, '', '/tmp/bench-recording') === '/tmp/bench-recording/unique-pages'
caseDirFor('unique-pages', false, '', null) // contains '.claude/hooks/tests/fixtures', ends with 'unique-pages'
recordingDestFor('national', '/tmp/bench-recording') === '/tmp/bench-recording/national'
recordingDestFor('national', null)          // contains '.claude/hooks/tests/fixtures'

validateFlagCombination(['unique-pages'], { records: null, prepOnly: true, pageVariant: null, fixture: null }) === null
validateFlagCombination(['happy'],         same) === null
validateFlagCombination(['ecommerce'],     same) === null
validateFlagCombination(['rewrite'],       same) !== null   // an error string
validateFlagCombination(['unique-pages'], { records: 'x', prepOnly: false, pageVariant: null, fixture: null }) !== null

sessionLaunchInput('/tmp/consumer', 'prompt', { model: 'claude-sonnet-5-5', effort: 'high' }, { maxBudgetUsd: '6' }).maxBudgetUsd === '6'
sessionLaunchInput('/tmp/consumer', 'prompt', { model: 'claude-sonnet-5-5', effort: 'high' }, {}).maxBudgetUsd === undefined
stageLaunchInput('/tmp/consumer', 'prompt', { model: 'claude-opus-5-5', effort: 'medium' }, { maxBudgetUsd: '6' }).maxBudgetUsd === '6'
```

`sessionLaunchInput`/`stageLaunchInput` return the exact object passed to `launchSkillSession` in their module (a `SkillLaunch`): `consumer`, `prompt`, `model`, `effort`, and `maxBudgetUsd` only when the third argument carries it.

## 3. Read-first list

- `.claude/hooks/tests/capture-bench-flags.test.ts` — the locked test, read first
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` — target; note `runWriterLane` (prep → batch-lane create → slots → sync → verify), `capture()` where `caseDir` is computed, `main()` flag validation, the `EcomOptions` shape
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `runSession` builds the launch input inline in the `launchSkillSession({...})` call
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts` — `runCase` computes `dest` and calls `captureStage` through `capture()`
- `.claude/workflow/scripts/lib/phase-capture.ts` — `captureStage` builds its launch input inline around line 320 (`const session = await launch({ consumer: consumer.root, prompt, model: parent.model, effort: parent.effort })`)
- `.claude/workflow/scripts/lib/session-trace.ts` — `SkillLaunch` type, `maxBudgetUsd` is a `string` added verbatim as `--max-budget-usd`
- `pi` skill file `.pi` none; ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

One existing pattern to copy: how `capture-website.ts` already parses flags in `main()` (`argValue`, `args.includes`) and how `EcomOptions` threads case flags into the run.

## 4. Change list and needed interfaces

**capture-website.ts**
- Export `caseDirFor(caseName: CaseName, ecommerce: boolean, caseDirName: string, recordingDir: string | null): string` implementing exactly: `recordingDir !== null` → `path.join(recordingDir, ecommerce ? caseDirName : caseName)`; else the existing computation (`path.join(ECOMMERCE_ROOT, caseDirName)` for ecommerce, `path.join(FIXTURE_ROOT, caseName)` otherwise). Use it inside `capture()` where `caseDir` is computed today.
- Export `validateFlagCombination(caseNames: CaseName[], ecom: EcomOptions): string | null` holding the rejection logic `main()` currently inlines (ecom flags on non-ecommerce first case; `--prep-only` + `--page-variant`; solo-case rules stay in `main`), extended: `prepOnly` with a first case of `rewrite`, `refine` or `repair` returns an error string; `prepOnly` with `happy`, `spec-sections`, `unique-pages`, `ecommerce` and the prep-only cases (`stop`, `neutral`, `no-voc`, `no-voc-approved`) returns null. `main()` calls it and prints/exit-2 exactly as its current rejections do.
- `--prep-only` runtime: thread `prepOnly` into `runWriterLane` (add a parameter with the other lane arguments) so it returns right after the prep session publishes `CONTENT_REL + '/manifest.yaml'` and `SPEC_DIR_REL + '/_batch-assignments.yaml'` — before `batch-lane create`. Verify the publish check still runs (it is the proof prep completed). `runCase` passes `options.prepOnly` for the writer-lane cases.
- `--recording-dir <dir>` and `--max-budget-usd <n>` flags in `main()`: `--recording-dir` feeds `caseDirFor`; `--max-budget-usd` becomes `maxBudgetUsd` on every `SessionSpec` built in this file (the objects passed to `runSession`).
- Update the header usage block.

**capture-shared.ts**
- `SessionSpec` gains `maxBudgetUsd?: string`.
- Export `sessionLaunchInput(consumerRoot: string, prompt: string, parent: { model: string; effort: string }, budget: { maxBudgetUsd?: string }): SkillLaunch` returning `{ consumer: consumerRoot, prompt, model: parent.model, effort: parent.effort, ...(budget.maxBudgetUsd !== undefined ? { maxBudgetUsd: budget.maxBudgetUsd } : {}) }`. `runSession` builds its launch through it, passing `spec.maxBudgetUsd`.

**phase-capture.ts**
- `StageSpec` gains `maxBudgetUsd?: string` (it is an interface; check its exact declaration).
- Export `stageLaunchInput(consumerRoot: string, prompt: string, parent: { model: string; effort: string }, budget: { maxBudgetUsd?: string }): SkillLaunch` with the same shape. `captureStage` builds its launch input through it, passing `spec.maxBudgetUsd` — including when `deps.launch` is injected, the same input object reaches the injected launcher.

**capture-seo-planning.ts**
- Export `recordingDestFor(name: string, recordingDir: string | null): string`: `recordingDir !== null` → `path.join(recordingDir, name)`; else `path.join(FIXTURE, 'seo-planning', name)`. `runCase` uses it for `dest`; `runCase`'s signature gains a trailing optional budget/recording parameter object (keep existing positional parameters `name`, `evidenceRoot`, `deps` untouched — add one optional fourth parameter).
- `stageSpec`/`capture` thread `maxBudgetUsd` into the `StageSpec`.
- `main()` gains `--recording-dir <dir>` and `--max-budget-usd <n>`; update the usage block.

Chunks that must land first: none — your unit is independent. Shared test resource: none. Worktree creation commit: filled by A at launch.

Worktree creation commit (filled by A at launch): `c7edf3877f33f20ffa998af7f6f89be6fa7b0117` — your detached HEAD starts there; your final `git reset --soft` target if you WIP-commit is this commit.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A planned test that is wrong or stays red once your code is correct is a mismatch — return it with evidence. Reason: tests are locked after planning; exception: none in your power, A corrects them.
- Do not change default behavior when no new flag is passed. Reason: every existing replay test and future hand-capture depends on the current destinations and argv; exception: none.
- Do not alter `EcomOptions`' existing fields or the `--records`/`--page-variant`/`--fixture` semantics. Reason: the ecommerce cases consume them; exception: none.
- Do not run `git stash` — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once. Reason: A cherry-picks exactly one commit; exception: none.
- Do not write any command that waits on a human, and no poll or sleep loop: run a slow command once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity (simpler command, configured runner, read/edit tools); never around a secret or `.env`; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line. Reason: no human answers a seat's command; there is no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the locked test and the four target files end to end. (criterion 1)
2. `capture-shared.ts`: `SessionSpec.maxBudgetUsd`, `sessionLaunchInput`, rewire `runSession`. (1, 3)
3. `phase-capture.ts`: `StageSpec.maxBudgetUsd`, `stageLaunchInput`, rewire `captureStage`. (1, 3)
4. `capture-website.ts`: `caseDirFor`, `validateFlagCombination` + `main()` rewiring, `prepOnly` through `runWriterLane`/`runCase`, the two CLI flags, `maxBudgetUsd` on session specs, header docs. (1, 3, 4)
5. `capture-seo-planning.ts`: `recordingDestFor`, budget threading, CLI flags, usage docs. (1, 3, 4)
6. Run the commands in section 7. Red that is your code: repair. Red that is the test's own wrong expectation: mismatch, do not edit the test.
7. `bun install` is already done in your worktree if `node_modules` exists; if the test runner complains about missing packages run `bun install --frozen-lockfile` first.
8. Commit once on the detached HEAD with a message naming the unit; no test files in it.

Advisory size: 4 files, under 30 turns.

## 7. Commands

Run each through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` line:

```
akrogon run-check --name u1-capture-flags -- bun test --isolate ./.claude/hooks/tests/capture-bench-flags.test.ts
akrogon run-check --name u1-typecheck -- bun run hooks:typecheck
```

Never `akrogon verify`, never the full selftest suite.

## 8. Done-when, evidence and report

Done when both commands exit 0 on your worktree. Return the commit id, the check lines, and the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
