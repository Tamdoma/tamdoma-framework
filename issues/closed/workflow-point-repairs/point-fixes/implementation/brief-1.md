# Brief U1: #134 — advancePhase empty active_skill must not eat the next line

## 1. Goal

Fix `advancePhase`'s `active_skill` clear in `.claude/hooks/infrastructure/hook-state-checkpoint.ts` so clearing an empty `active_skill:` field leaves the following frontmatter line untouched. Plan decisions: D1. Done-criterion: brief criterion 1.

## 2. Numbered acceptance criteria

1. A test in `.claude/hooks/tests/hook-state.test.ts` writes workspace state frontmatter with an empty `active_skill:` line followed by `phase_entered_at:` and then `blueprint_bindings: {}`, calls `advancePhase()` twice, and asserts after both calls that `active_skill` is empty and `phase_entered_at` and `blueprint_bindings` keys are still present with intact values. The test fails at HEAD and passes after the fix.
2. The existing `advancePhase` tests in `hook-state.test.ts` (non-checkpoint advance, workspace-scoped state, final-phase transition) keep passing unchanged.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `advancePhase` `write` callback at ~lines 635-643; `upsertProgressionField` and `renderProgressionField` at ~lines 506-541.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `rewriteFrontmatter`, `splitFrontmatter`.
- `.claude/hooks/tests/hook-state.test.ts` — fixture pattern at lines 184-230 (`writeWorkspaceStateMd`, `readFrontmatter`, `getStringField`); copy it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

One source change: inside `advancePhase`'s `write` callback (hook-state-checkpoint.ts ~:638-641), replace

```ts
if (/active_skill:/.test(rewritten)) {
  rewritten = rewritten.replace(/active_skill:\s*\S*/, 'active_skill:');
}
```

with a single call:

```ts
rewritten = upsertProgressionField(rewritten, 'active_skill', '');
```

`upsertProgressionField(frontmatter: string, key: string, renderedValue: string): string` already exists in the same file. `renderProgressionField` renders `''` as `active_skill:`. The current regex's `\s*` crosses the newline and consumes `phase_entered_at:`'s value when `active_skill:` is empty; `upsertProgressionField` iterates lines and only skips continuation lines it already consumed, so an empty value leaves the next line alone.

Owned paths: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/tests/hook-state.test.ts`. No shared test resource. No prerequisite units.

## 5. Do-not, reasons and exceptions

- Do not change `upsertProgressionField` itself — it is shared by `phase_entered_at` upsert and other callers; the fix is at the call site. Exception: a revised brief from A.
- Do not change `phase:`/`current_phase_index:` replacement regexes in the same callback — they are not part of this defect.
- Do not add `active_skill` handling elsewhere — the single call site covers all `advancePhase` writes.
- Do not alter any existing assertion or fixture — all existing tests must stay byte-identical. Exception: a revised brief from A.
- Return a mismatch with evidence instead of changing scope or an interface.

Restating: the exclusions exist because the shared helper is already correct and the bug is one wrong regex at one call site; the only authorized scope change is a revised brief from A.

## 6. Ordered steps

1. Write the failing test first (acceptance criterion 1) in `.claude/hooks/tests/hook-state.test.ts`, following the existing `advancePhase` fixture pattern. Confirm it fails at HEAD: `cd <worktree> && bun test ./.claude/hooks/tests/hook-state.test.ts` — capture the failure output.
2. Make the one-call-site edit (acceptance criterion 1's fix).
3. Re-run the file; the new test and all existing tests pass.

Advisory size: 2 files, under 12 turns.

## 7. Commands

```sh
export AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7
bun test ./.claude/hooks/tests/hook-state.test.ts
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when the new two-advance test passes, the file's other tests pass, and `hooks:parity` plus `contracts:verify` are green in your worktree. Commit only your chunk (`hook-state-checkpoint.ts` + `hook-state.test.ts`) in one commit whose message ends with a trailer block:

```
Test-Change: .claude/hooks/tests/hook-state.test.ts added empty-active_skill double-advance case; no existing expectation changed
```

Return the commit ID and paste the red (before) and green (after) test outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
