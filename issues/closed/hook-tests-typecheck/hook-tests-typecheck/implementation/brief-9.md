# Sub-brief U8b — repair shard F: mid tail, second half

## 1. Goal

Zero `strict` errors under the new `tsconfig.hooks.json` in the owned files. Plan decision D4: fix at the type or the data, never a new cast or suppression.

## 2. Acceptance criteria

1. Zero `tsc` errors in owned files.
2. No added `as` cast, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`.
3. Owned `.test.ts` files still pass under `bun test --isolate`.

Owned files (base errors):
- `.claude/hooks/tests/phase-capture.test.ts` (3)
- `.claude/hooks/tests/contracts-verify.test.ts` (3)
- `.claude/hooks/tests/check-shape-inline-trace.test.ts` (3)
- `.claude/hooks/tests/agent-ledger.test.ts` (3 — `p.stdout` possibly null ~253, 447, 452: narrow before use)
- `.claude/hooks/tests/writer-proof.test.ts` (2 — TS7016 untyped `.js` imports may vanish under `allowJs`; if not, type the imported binding)
- `.claude/hooks/tests/wireframe-readers-move.test.ts` (2)
- `.claude/hooks/tests/step-commit.test.ts` (2)
- `.claude/hooks/tests/step-commit-retry-ownership.test.ts` (2)
- `.claude/hooks/tests/session-lease-replay.test.ts` (2)
- `.claude/hooks/tests/scan-section-shape-alignment.test.ts` (2)
- `.claude/hooks/tests/retirement-signals.test.ts` (2)
- `.claude/hooks/tests/residue-gate-runner.test.ts` (2)
- `.claude/hooks/tests/motion-probe-judgment.test.ts` (2)
- `.claude/hooks/tests/manual-gate-entry.test.ts` (2 — `P1Result` fixture missing `state` ~212: data fix; `enteredAt` not on `BlueprintEntryResult` ~468: use the field the type exposes or fix the data)
- `.claude/hooks/tests/internal-gate-function.test.ts` (2)
- `.claude/hooks/tests/heading-only-ref.test.ts` (2)
- `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` (2)
- `.claude/hooks/tests/effort-evidence-reconcile.test.ts` (2)
- `.claude/hooks/tests/blueprint-resolution.test.ts` (2)
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` (2)

## 3. Read-first list

Owned files and each import that errors. Per-line errors: `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation/check-tsc-leaf-program-baseline-1794997534308-1406886.log | grep "^<file>"`. `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the 20 files above. Prerequisite: U1. No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not edit other files; a cause in an imported module is a mismatch.
- Do not change expectations; wrong expectations are mismatches.
- Invalid-data-at-boundary literals type at the boundary input, never cast.
- Do not run `git stash`; WIP commit then `git reset --soft <creation commit>` into one commit.
- No `akrogon verify`/`akrogon phase`/framework:verify.
- Restated: owned files only, strict-clean, no casts; else mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. `npx tsc --noEmit -p tsconfig.hooks.json 2>&1 | grep` owned paths.
3. Fix file by file; re-grep until zero.
4. Run section-7.
5. One commit; `Test-Change:` trailer per changed `.test.ts` file.

Advisory size: 20 files, ~50 errors, under 90 turns.

## 7. Commands

- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u8b-tsc -- npx tsc --noEmit -p tsconfig.hooks.json` — cite check line; owned-error count must be `0`.
- `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-tests-typecheck/hook-tests-typecheck/implementation --name u8b-tests -- bun test --isolate` + each owned `.test.ts` path — must exit 0.

## 8. Done-when, evidence and report

Zero owned errors; tests green; check lines cited; one commit with `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
