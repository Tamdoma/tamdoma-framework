# Brief U3: walk receipt, checked entry, final-advance retention (crit 4-7 logic)

## 1. Goal

Implement plan D4, D5, D6, D7: new pure `walk-receipt.ts`, `enterBlueprintChecked` project-value validation plus write-receipt-before-delete ordering with `receiptPath` on the result, the `enter-blueprint.ts` receipt line, and final-advance record retention at the three deletion call sites. Unit-test the pure module; replay integration belongs to U5.

## 2. Numbered acceptance criteria

1. `buildWalkReceipt` returns null with no blueprint-mode records, else the receipt with previous bindings, phase, workflow state, `finished` true only when phase is `completed`, each record's key/skill/paths/times, step commits, and `schema: walk-receipt-v1`; `walkReceiptPath` builds `walks/<blueprint>/<values joined by "+" in key order>/<firstOpenedAt>.json` with segments sanitized (normal slugs byte-identical).
2. `enterBlueprintChecked` refuses a missing/non-string/off-pattern project value with `BLUEPRINT_BINDING_INVALID` before any record change, then on success writes the receipt file before deleting records; a write failure refuses with zero state mutation.
3. The entered result carries `receiptPath: string | null`; the CLI prints `receipt: <path>` when non-null and is otherwise behavior-identical.
4. Final advance (destination `completed`) retains departed-phase records at all three call sites; non-final advances delete exactly as today.
5. New `walk-receipt.test.ts` proves AC1 (table cases incl. `finished` both ways, null case, sanitization of an adversarial value); `bun run hooks:typecheck`, the new test file, the untouched `phase-advance-replays.test.ts` run read-only, and the section 7 command pass.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: `enterBlueprintChecked` (l.669), `withProgression` (l.473), approval deletion (l.317). Copy the existing `refuse()` shape and the binding-mismatch refusal string style.
- `.claude/hooks/infrastructure/hook-state-core.ts`: `SkillDispatch` fields, `parseHandoffFile`-based blueprint-mode test (`blueprintHandoffForRecord`), and the fact `mutateHookStateStrict` always persists (so pre-write code must not mutate).
- `.claude/hooks/posttool/posttool-core.ts` deletion (l.417), `.claude/workflow/scripts/advance-phase.ts` deletion (l.534), `.claude/workflow/scripts/enter-blueprint.ts` (result print).
- `.claude/hooks/infrastructure/phase-actor.ts`: `PROJECT_BINDING_VALUE_PATTERN` and `parseBlueprintProjectBinding` (landed by U1; names byte-exact).
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Chunks that must land first: U1 (pattern, parser). Paths this unit owns: `.claude/hooks/infrastructure/walk-receipt.ts` (new), `.claude/hooks/tests/walk-receipt.test.ts` (new), `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/workflow/scripts/enter-blueprint.ts`, `.claude/hooks/posttool/posttool-core.ts`, `.claude/workflow/scripts/advance-phase.ts`. Shared test resource: none (U5 owns the replay file; this unit only runs it).

Needed shapes (names byte-exact):

```ts
// walk-receipt.ts
interface WalkReceipt { schema: 'walk-receipt-v1'; blueprint: string; bindings: Record<string, string>; phase: string; workflow_state: string; finished: boolean; dispatches: Array<{ key: string; skill: string; handoff_path: string; log_path: string; opened_at: number; completed_at: number }>; step_commits: string[]; written_at: string; }
export function buildWalkReceipt(state: HookStateData, snapshot: WorkspaceStateSnapshot): WalkReceipt | null;
export function walkReceiptPath(orchestratorDir: string, blueprint: string, bindings: Record<string, string>, firstOpenedAt: number): string;

// checkpoint result (via hook-state.ts facade)
type BlueprintEntryResult = { status: 'entered'; blueprint: string; phase: string; phaseIndex: number; enteredAt: number; receiptPath: string | null } | { status: 'refused'; message: string };
```

Ordering contract: validate keys → validate project value → unfinished check → build receipt (previous walk's `snapshot.blueprint`/`blueprintBindings`/phase, `finished` iff phase is `completed`) → `mkdir -p` plus `writeFileSync` under `dirname(snapshot.path)` (catch: refuse, no mutation) → delete records (computing min `opened_at` in the same scan) → arm gate → result. Every receipt dispatch has `completed_at` because the unfinished check runs first. D6 guards read `advancement.to !== 'completed'` at exactly the three listed sites.

## 5. Do-not, reasons and exceptions

- Do not mutate hook state before the receipt write succeeds: a failed write must leave `.hook-state.json` content-identical (R2). Exception: none.
- Do not accumulate receipts across advances or touch non-final deletion: locked scope keeps re-entry as the single write moment (open limitation L1 stands). Exception: none.
- Do not add a `validate-spec-path.ts` allowlist entry: the script writes via `fs`, not an agent lane (D9). Exception: none.
- Do not touch resolver, schema, validator, blueprint, `contracts.ts`, or replay-test files: other units own them. Exception: none.
- Do not touch `.claude/hooks/checksums.json`: A regenerates it last. Exception: none.
- Do not change CLI exit codes or existing refusal strings. Mismatch with evidence goes back to A instead of a scope change; the exception is a revised brief from A authorizing that change.
- Restated: no pre-write mutation, no accumulation, no allowlist, no foreign files, no checksums, no CLI contract change, without a revised brief.

## 6. Ordered steps

1. `walk-receipt.test.ts` + `walk-receipt.ts` (AC1): table tests first (null case, `finished` true/false, path shape, adversarial-value sanitization), red then green.
2. `hook-state-checkpoint.ts` (AC2, AC4-approval-site): validation plus receipt ordering plus the approval-site retention guard.
3. `enter-blueprint.ts` (AC3): receipt line only.
4. `posttool-core.ts`, `advance-phase.ts` (AC4): the two remaining retention guards, same one-line shape.
5. Run `bun run hooks:typecheck`, `bun test --isolate ./.claude/hooks/tests/walk-receipt.test.ts`, read-only `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` (must stay green; report any D6 fallout as a limitation, do not edit that file), and the section 7 command.
6. Commit only the six owned files.

Advisory size: 6 files, under 20 turns; the checkpoint edit is the delicate one.

## 7. Commands

```bash
export AKROGON_BASE=633e9b22046d03d2540198eac737f433f8005951
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root after `bun install` there.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red/green and command output, including the read-only replay run result. Report the commit ID plus the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
