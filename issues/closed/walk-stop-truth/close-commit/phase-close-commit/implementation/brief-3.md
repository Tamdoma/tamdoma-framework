# U3: advance-phase close commit + manifest output_dir — `advance-phase.ts`

## 1. Goal

Implement plan D5 + D7 for the `advance-phase.ts` site: `decide` collects the closing roots inside the state callback (unioning the manifest's `output_dir`), returns them on the advanced decision, and `main()` runs `commitPhaseClose` after `withProgression` returns. Only `.claude/workflow/scripts/advance-phase.ts` changes.

## 2. Acceptance criteria

- `AdvanceDecision`'s advanced variant carries `closingRoots: string[]`.
- In `decide`, where `advancement.to !== 'completed'` currently calls `deleteBlueprintPhaseRecords(...)` (~line 1198): capture `let closingRoots = advancement.to === 'completed' ? collectClosingRoots(state, blueprint, phases, advancement.to) : deleteBlueprintPhaseRecords(state, blueprint, phases, advancement.to);` — 'completed' keeps records for the walk receipt.
- Manifest union (D7): when `args.manifest !== null` and the decision is advanced, resolve the manifest's `output_dir` to a repo-relative root and add it to `closingRoots` before returning:
  - `const manifestAbs = resolveRepoPathField(args.manifest);`
  - load the manifest YAML the same way `checkManifestRule`/`coverageMissingUnits` do (find the existing `loadYaml`/`readManifest` usage in this file — reuse, don't re-invent);
  - root = `unitOutcomes().resolveOutputDir(path.dirname(manifestAbs), manifest.output_dir)` when `output_dir` is a non-empty string; absent/non-string contributes nothing. Convert the resolved absolute path to repo-relative with `normalizeRepoRelative` (import from `../hooks/infrastructure/paths` — check the file's existing imports for what's already there).
  - Add `resolveOutputDir(envelopeDir: string, outputDir: unknown): string` to the `OutcomesApi` type at ~line 84 (the function exists in `.claude/skills/_shared/scripts/unit-outcomes.ts` ~line 121; it is required lazily in this file — confirm the require includes it, it should since `requestIdFor`/`unfinishedUnits` come from the same module).
  - Dedupe naturally falls out of `commitPhaseClose`'s `normalizeDeclared`.
- `main()`'s advanced case: after the existing `commitStepOutputs` try/catch and before `renderHeldPrint`, add:
  ```ts
  try {
    commitPhaseClose({
      blueprint: decision.blueprint,
      step: decision.from,
      index: decision.commitIndex,
      total: decision.commitTotal,
      roots: decision.closingRoots,
      commitKey: `phase-close:${decision.blueprint}:${decision.from}:${decision.phaseEnteredAt ?? ''}`
    });
  } catch (error) {
    process.stdout.write(`advance-phase: phase close commit warning: ${error instanceof Error ? error.message : String(error)}\n`);
  }
  ```
  For `phaseEnteredAt` on the decision: the advanced decision is built inside `decide` where `enteredAt` is in scope (the `phase:` commitKey already uses `:${enteredAt}`) — carry it through as `commitPhaseEnteredAt: number` on the advanced variant so the key matches the other sites exactly (`phase-close:<blueprint>:<from>:<enteredAt>`). Do NOT leave it empty.
- `decide` runs inside `withProgression`: collect roots inside, commit outside in `main()` — never git inside the callback.

## 3. Read-first

- `.claude/workflow/scripts/advance-phase.ts` — `OutcomesApi` type (~84), `decide` (~1100–1230, delete call ~1198, advanced return ~1219), `main` advanced branch (~1246–1275), `resolveRepoPathField`, `checkManifestRule` (~690, manifest loading idiom)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `collectClosingRoots`, the `resolveGateTransition` commitPhaseClose call (~692) for the call shape/key format
- `.claude/hooks/infrastructure/step-commit.ts` — `commitPhaseClose` signature (~600)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `resolveOutputDir` (~121)
- `plan.md` at the leaf folder root (D5, D7)

## 4. Change list

Owns ONLY `.claude/workflow/scripts/advance-phase.ts`.
Prerequisite: U1 landed (0a3f8a3845 — your worktree is created from it).
Shared test resource: `.claude/hooks/tests/phase-close-commit.test.ts` P5 and `step-commit-baseline.test.ts` C3b exercise you; do NOT edit tests.
Creation commit: 0a3f8a3845.

## 5. Do-not, reasons and exceptions

- Do NOT edit any other file — posttool-core.ts is U2's; test files are U4's.
- Do NOT git inside `decide` — it's inside `withProgression`.
- Do NOT run `git stash`. WIP commit + `git reset --soft <creation commit>` instead.
- Mismatch, don't improvise — exception is a revised brief from A.

## 6. Ordered steps

1. Add `closingRoots` (+ `commitPhaseEnteredAt`) to the advanced `AdvanceDecision` variant and populate in `decide`, including the manifest `output_dir` union.
2. Add the `commitPhaseClose` call in `main()`.
3. `bun run hooks:typecheck`; run targeted tests — P5 green; C3b in step-commit-baseline changes behavior (its `extra.md`/`late.md` now commit — the test's old assertions will fail; that's U4's job, report the failure lines).

Advisory: 1 file, ~15 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` missing.
- `bun run hooks:typecheck`
- `akrogon run-check --name u3-tests -- bun test --isolate --timeout=30000 -t "P5" ./.claude/hooks/tests/phase-close-commit.test.ts`
- `akrogon run-check --name u3-c3b -- bun test --isolate --timeout=30000 -t "C3b" ./.claude/hooks/tests/step-commit-baseline.test.ts`

## 8. Done-when, evidence and report

Done when: typecheck clean; P5 passes (advance exits 0, `out-par` clean, `late.md` committed). C3b failing on the changed sweep semantics is expected — report its failure lines verbatim.

Commit once: `feat(phase-close-commit): commit closing roots at advance-phase`. Return the SHA.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
