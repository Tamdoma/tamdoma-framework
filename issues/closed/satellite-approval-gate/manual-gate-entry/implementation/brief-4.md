# Brief-4: repair selftest structural violation (U4)

## 1. Goal

Fix the one red full-suite test without changing arming behavior: `runtime phase reasoning has no file-only phase consumers` fails because `hook-state-checkpoint.ts` calls `parseBlueprintPhases(`. Covers plan AC6.

Binding facts: only `infrastructure/phase-actor.ts` may call `parseBlueprintPhases(`. `enterBlueprintChecked` already holds the entry phase as `entry.phase` with `entry.phaseIndex`, so it needs no phase-list read at all.

Failing output pasted:

```text
error: file-only runtime phase consumers: .../.claude/hooks/infrastructure/hook-state-checkpoint.ts
Expected: true
Received: false
  at <anonymous> (.../.claude/hooks/tests/phase-actor.test.ts:771:98)
(fail) runtime phase reasoning has no file-only phase consumers
```

## 2. Numbered acceptance criteria

U4-1: No production hook file outside `phase-actor.ts` contains `parseBlueprintPhases(` or a raw frontmatter `phases` read.
U4-2: `enterBlueprintChecked` arms through the entry phase it already holds (`entry.phase`, `entry.phaseIndex`) with identical gate output as before.
U4-3: The exported `armManualCheckpointGate(state, blueprint, phases, enteredIndex)` signature and behavior are unchanged; all existing callers keep working.
U4-4: `bun test --isolate ./.claude/hooks/tests/phase-actor.test.ts` passes fully. Section 7 commands pass.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (pattern to copy: the current `armManualCheckpointGate` body)
- `.claude/hooks/tests/phase-actor.test.ts` (the closure detector around line 755)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open `docs/reference-index.md` only for a gap in this list.

## 4. Change list and needed interfaces

Files and changes:

1. `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: split the core so entry needs no list. Add a module-internal function taking the entered phase directly, for example `armManualCheckpointGateForPhase(state, blueprint, entered, enteredIndex)` with `entered: ParsedPhase | undefined`; move the predicate plus gate-write body there; keep exported `armManualCheckpointGate` delegating with `phases[enteredIndex]`; change `enterBlueprintChecked` to call the internal function with `entry.phase` and `entry.phaseIndex`; remove the now-unused `parseBlueprintPhases` import.
2. `.claude/hooks/checksums.json`: surgical entry for file 1 only via exported `generateChecksum`, as the last edit.

Chunks that must land first: U1, U2, U3 (all landed at this worktree HEAD). Paths this unit owns: the two files above. Shared test resource: none. Consumed output: U1 arming body, unchanged in behavior.

## 5. Do-not, reasons and exceptions

- Do not change gate output, predicate, or idempotency; this is a structural repair only. Exception: none.
- Do not change the exported `armManualCheckpointGate` signature; callers and tests depend on it. Exception: none.
- Do not add a facade export; the new function stays module-internal. Exception: none.
- Do not touch test files, the fixture runner, or other runtime files. Exception: none.
- Do not regenerate all of `checksums.json`. Exception: none.
- Do not open or write `.env` files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.

Reasons restated: behavior is already proven green, minimal diff, no secrets in worktrees. Exceptions restated: only a revised brief from B changes scope or an interface.

## 6. Ordered steps

Step 0 names no criterion: run `bun install` in the worktree, then reproduce red with `bun test --isolate ./.claude/hooks/tests/phase-actor.test.ts -t "no file-only phase consumers"`.
Step 1 (hook-state-checkpoint.ts, U4-1, U4-2, U4-3): split the function, rewire entry, drop the import.
Step 2 (checksums.json, U4-4): surgical update for the one file.
Step 3: run section 7 commands, fix within this brief, then commit only the two owned files.

Advisory size: about 2 files and under 8 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Targeted checks first, each from the worktree root with the `./` prefix:

```text
bun test --isolate ./.claude/hooks/tests/phase-actor.test.ts
bun test --isolate ./.claude/hooks/tests/manual-gate-entry.test.ts
bun test --isolate ./.claude/hooks/tests/posttool-progression.test.ts
```

Then the changed-test command with the supplied base:

```text
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
bun run hooks:parity && bun run contracts:verify
```

Use a 600s timeout for slow suites. Do not run the full selftest; B runs it.

## 8. Done-when, evidence and report

Done when U4-1 through U4-4 hold with pasted command results and one commit on the worker worktree containing only the two owned files. Report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
