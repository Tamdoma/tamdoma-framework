# Sub-brief 4 (W2-U4): homepage-design timing recorded before the phase advances

## 1. Goal

Implement plan decision D7: the homepage-design lane's design-step `recordStep` calls run
before `advanceChecked` closes `network-homepage-design`, via a `beforeAdvance` hook on
`runBatchPhase` and an exported module-scope `recordDesignSteps`. Depends on landed commits
`a8e8785bf1` (leave deletes records) and `b6281c77bc` (record-design-step reads live records)
— both already on the lane HEAD this worktree was cut from.

## 2. Numbered acceptance criteria

1. `runBatchPhase` gains a trailing optional parameter `beforeAdvance?: () => void`, invoked
   immediately before its `advanceChecked(...)` call (~line 875). Nothing else in the
   function changes.
2. An exported module-scope function exists with exactly this signature and call order
   (the committed test calls it positionally):
   ```ts
   export function recordDesignSteps(
     consumerRoot: string,
     emit: (phase: string, event: string, toolUseId: string) => void,
     paths: ConsumerPaths,
     networkId: string,
     handoffsDir: string,
     files: string[]
   ): void
   ```
   For each file in `files` it reads `<handoffsDir>/<file>` JSON, derives
   `site = String(doc.work?.items?.[0]?.unit_id ?? '-')`, chooses step
   `'repair'` when `doc.inputs?.repair !== undefined` else `'design'`, resolves the revision
   exactly as today's `recordStep` closure does (site manifest `05-design-system/site-design/
   manifest.json` `revision` under `paths.artifactRoot`, else `/‐(\d+)$/` tail of `doc.id`,
   else `'null'`), calls `emit('network-homepage-design', 'dispatched', 'script:record-design-step:' + site)`
   then `runBun([RECORD_DESIGN_SCRIPT, '--handoff', <abs>, '--step', <step>, '--site', site,
   '--revision', revision, '--network', networkId], consumerRoot, 'record-design-step ' + <step> + ' ' + site)`.
   Match today's `recordStep` body exactly for the design-step case — the current closure is
   at `.claude/workflow/scripts/run-satellite-live-replay.ts` ~:977.
3. `runDesignPhase` removes its post-`runBatchPhase` `recordStep` loop (~:1094-1101) and
   passes `beforeAdvance: () => recordDesignSteps(consumer.root, (p, e, t) => emit(p, e, t),
   paths, networkId, handoffsDir, prep.design_handoffs)` — or equivalent — into its
   `runBatchPhase` call (~:1078). The `runWave`-internal `recordStep` calls for `plan` and
   `display-copy` steps (~:1057, ~:1069) stay exactly as they are — those records are not the
   design wave's.
   The inner `recordStep` closure may be lifted to module scope and shared between the
   closure and `recordDesignSteps` to avoid duplication — a private `recordDesignStep`
   helper that both call is the intended shape; `recordStep`'s existing `emit`+`runBun`
   behavior must not change.
4. The other two `runBatchPhase` call sites (~:1597 content-writing, ~:1786 rendered-review)
   pass no `beforeAdvance` — unchanged.
5. The full file `./.claude/hooks/tests/record-design-step-timing.test.ts` passes, including
   the `pre-advance` test: pre-advance rows carry non-null elapsed, the phase advances,
   and the post-advance call logs `elapsed_ms: null`. `dispatchOutcome` gains nothing.
6. `bun run hooks:typecheck` is clean.

## 3. Read-first list

- `docs/reference-index.md`, `.claude/workflow/AREA.md`
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `runBatchPhase` (~:820),
  `runDesignPhase` (~:935), `recordStep` closure (~:977), `runWave` (~:1006), the
  post-advance loop (~:1094), `advanceChecked` (~:465), `RECORD_DESIGN_SCRIPT` (:123),
  `emit`/`phaseEmitters` usage.
- `.claude/hooks/tests/record-design-step-timing.test.ts` — the `pre-advance` test is the
  contract (call signature, ordering, post-advance null). Do not edit it.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns: `.claude/workflow/scripts/run-satellite-live-replay.ts` only.

Prerequisite units: W1-U1 + W1-U3 — already landed on this worktree's HEAD. Shared test
resource: none — the unit's test file is `record-design-step-timing.test.ts` only, already
committed on branch HEAD.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a planned test that is wrong or red returns a mismatch.
- Do not change `recordStep`'s emit/runBun behavior or the plan/display-copy recording
  points — only the design wave's post-advance loop moves.
- Do not alter `dispatchOutcome`, `runGatePhase`, `runRepairSession`, or the other two
  `runBatchPhase` callers.
- Do not reorder `advanceChecked` semantics — `beforeAdvance` runs after the session-event
  loop and before the manifest close; the phase must still be open while records are read.
- An interface conflict is a mismatch to return, never a scope change: the exception is a
  revised brief from A.

## 6. Ordered steps

0. `bun install --frozen-lockfile --backend=copyfile` in this worktree (deps not installed).
1. Read `runBatchPhase`, `runDesignPhase`, `recordStep`, and the `pre-advance` test.
2. Add `beforeAdvance` to `runBatchPhase`; lift/share the step body; export
   `recordDesignSteps`; wire `runDesignPhase`.
3. Run the full timing test file; iterate to green.
4. `bun run hooks:typecheck`.
5. Commit with a `fix(phase-leave-retention):` message.

Advisory size: 1 file, ~15 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/record-design-step-timing.test.ts
bun run hooks:typecheck
```
Keep output only via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>:`
line.

## 8. Done-when, evidence and report

The full timing test file is green on this worktree and typecheck is clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
