# Brief 1: span splitter + crash repair (plan F1-F2, D1-D3)

## 1. Goal

Fix the #43 crash (`shellSeparators` null-match throw at
`classify-spec-bash-mutation.ts:786`) by making the splitter track process
substitution and return spans with recorded separators, and making the spec
scanner consume spans instead of re-deriving offsets. Plan D1, D2, D3.

## 2. Numbered acceptance criteria

- C1: `classifySpecBashMutation("comm <(ls | sort) && ls .spec/x", "website", null)`
  returns a result object and does not throw (it throws `TypeError: null is not
  an object` before this change; demonstrate that red first).
- C2: `splitShellSegments` output is byte-identical to before for every input
  without `<(` or `>(` (it becomes a projection over the new primitive).
- C3: `shellSeparators` no longer exists; no code path re-searches command text
  to recover separators.
- C4: `bun run hooks:typecheck` passes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (follow it)
- `.claude/hooks/infrastructure/browser-policy.ts:240-360` (splitter to extend)
- `.claude/hooks/validation/classify-spec-bash-mutation.ts:781-812` (crash site),
  `:395-455` (sub-split), `:935-1000` (guarded branch, do not change)
- Pattern to copy: the existing `$(` depth tracking inside `splitShellSegments`;
  extend the same mechanism to `<(` and `>(`.

## 4. Change list and needed interfaces

Files: only these two (plus nothing else):

1. `.claude/hooks/infrastructure/browser-policy.ts`
   - New export (you name it, e.g. `splitShellSegmentsWithSpans`): input
     `command: string`, output one entry per segment with `text` and the
     recorded separator string (`;`, `|`, `&&`, `||`, `&`, `\n`, `;;`, null
     for the last segment). Track `<(...)` and `>(...)` nesting like `$(...)`.
     Recognize `<(` and `>(` only as exact two-char sequences at depth 0,
     alongside the existing `$(` check; do not confuse with `<<` heredoc,
     `>>`, `>&`, `<&`, `<>`, or spaced `< (`. Keep quote, escape, heredoc,
     comment, and empty-segment behavior identical.
   - `splitShellSegments` becomes `spans.map(s => s.text)`.
2. `.claude/hooks/validation/classify-spec-bash-mutation.ts`
   - Delete `shellSeparators`. Change `hasPipeConnectedInterpreter` to take
     spans and use recorded separators (`|` maps to pipe, everything else to
     other). `splitAdditionalSegments` sub-splits propagate the parent span;
     boundaries it introduces are always `other` (`isInterpreterSeparator`
     matches only `\n` and single `&`). `commandSegments` keeps returning
     strings.

Crash chain for reference: splitter splits inside `<(...)` -> sub-split sees
`<(` with no `)` in its fragment and drops it via the `expansionEnd < 0` early
return -> offset re-derivation lands mid-text -> null match -> throw.

## 5. Do-not, reasons and exceptions

- Do not add `try/catch` around the crash site or any new early return: the fix
  removes offset re-derivation, not the symptom. No exception.
- Do not change `decideGuardedCommand`, interpreter detection, schema-bound
  copy, or non-reconstructable content verdicts: locked scope. No exception.
- Do not touch `READ_ONLY_COMMANDS` or `TRUSTED_RUNNERS`. No exception.
- Do not edit tests or checksums in this unit: later units own them. No exception.
- Do not change the plan or an interface on mismatch: return a mismatch naming
  the conflict, the actual code, and the smallest brief correction; the only
  exception is a revised brief from B authorizing the change.
- Restated: no catch, no verdict changes outside substitution nesting, tests
  and checksums belong to later units, mismatches return to B.

## 6. Ordered steps

1. In `browser-policy.ts`, demonstrate red: run the C1 command via
   `bun --eval` and paste the throw (file: step covers C1-red).
2. Implement the span primitive + projection (file 1, covers C2).
3. Update the classifier per section 4 (file 2, covers C1-green, C3).
4. Run `bun run hooks:typecheck` (covers C4).
5. Run the section 7 commands.

Advisory size: 2 files, under 10 turns.

## 7. Commands

From the worktree root `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-scan-spans`:

```
export AKROGON_BASE=e1239972329b38c00aa8e99f4e6366e7cafcad5c
bun run hooks:typecheck
bun test --isolate ./.claude/hooks/tests/browser-policy.test.ts
bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts
bun test --isolate ./.claude/hooks/tests/integration-write-non-canonical.test.ts
```

(`./` prefix is required or bun matches zero tests green. Keep to these
targeted commands; B runs the full suite.)

## 8. Done-when, evidence and report

Done when C1-C4 hold with pasted red (throw) and green (result object) output
for C1 and pasted passing output for the section 7 commands.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
