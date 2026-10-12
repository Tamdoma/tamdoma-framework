# Sub-brief 1: host-reminder predicate in context-delivery.ts

## 1. Goal

Implement plan decisions D1 + D2: make `firstPrompt` in
`.claude/hooks/infrastructure/context-delivery.ts` skip a sidechain user entry
whose whole text is exactly one `<system-reminder>…</system-reminder>` block,
so it counts neither as a prompt candidate nor as the first user entry
(issue #225). Verdict strings and every other classification stay unchanged.

## 2. Acceptance criteria

1. A transcript whose only "extra" entry is the recorded host reminder returns
   the same verdict as without it, both when the reminder follows the prompt
   and when it precedes it.
2. A reminder block plus other text, or an entry holding two reminder blocks,
   still counts as a prompt candidate (refuses `prompt-ambiguous` with a real
   prompt present).
3. `isMeta` is never consulted; reminder wording is never matched.
4. The already-committed planned tests in
   `.claude/hooks/tests/context-delivery.test.ts` and
   `.claude/hooks/tests/subagent-stop-completion.test.ts` turn green; every
   pre-existing test in those files stays green.

## 3. Read-first list

- `.claude/hooks/infrastructure/context-delivery.ts` — the only file you edit.
  `isPromptCandidate` :75-82, `firstPrompt` :87-122, `promptText` :46-58.
- `.claude/hooks/tests/context-delivery.test.ts` — the committed red tests
  (read the last ~120 lines for the expected semantics; do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

One file: `.claude/hooks/infrastructure/context-delivery.ts`.

Add one predicate after `hasToolResultBlock` (the planned shape, adjust names
only if the file's own style requires it):

```ts
const SYSTEM_REMINDER_CLOSE = '</system-reminder>';
// A sidechain user entry whose whole text is one <system-reminder> block is a
// host-injected notice (#225), not a fork prompt: excluded from candidate
// counting and first-entry ordering. Any other text or a second block keeps it
// a candidate.
function isHostReminder(entry: TranscriptEntry): boolean {
  const text = promptText(entry);
  if (text === null) return false;
  const trimmed = text.trim();
  return trimmed.startsWith('<system-reminder>')
    && trimmed.endsWith(SYSTEM_REMINDER_CLOSE)
    && trimmed.indexOf(SYSTEM_REMINDER_CLOSE) === trimmed.length - SYSTEM_REMINDER_CLOSE.length;
}
```

In `firstPrompt`'s line loop, add `if (isHostReminder(entry)) continue;` after
the `if (hasToolResultBlock(entry)) continue;` line and before
`firstIdentityLine` is set. This is the whole diff.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. The planned tests are committed and red on this
  base; if a test is still red after your change, return a mismatch with the
  failing output, never a test fix.
- Do not change `isPromptCandidate`, `promptText`, verdict strings, or anything
  outside `context-delivery.ts`; the design locks delivery verdicts.
- Do not skip every `isMeta` entry (foreclosed; the real prompt is `isMeta`).
- Do not match the reminder's wording (foreclosed; host text varies by release).
- Do not add exports, helpers beyond `isHostReminder`, or refactors.
- Exceptions: none. Any conflict returns as a mismatch to A.

Reasons restated: locked verdicts and foreclosed semantics keep the diff to the
single predicate plus its call site; anything beyond that is scope.

## 6. Ordered steps

1. Read the two read-first files and `ponytail.md`.
2. `bun install --frozen-lockfile --backend=copyfile` in the worktree if
   `node_modules` is absent.
3. Apply the one-predicate edit.
4. Run section 7's command; all 5 previously-red tests must pass.

Advisory size: 1 file, under 8 turns.

## 7. Commands

`bun test ./.claude/hooks/tests/context-delivery.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts`

from the worktree root. `AKROGON_BASE` is not needed: this leaf has no
changed-test runner requirement beyond these files; run them whole.

## 8. Done-when, evidence and report

Commit your change on the worktree's detached HEAD with message
`fix(host-reminder-delivery): skip single-block host reminder entries` (no
test files change, so no Test-Change trailer), then return:

Changed files and reasons: <paths and why>
Tests run: <commands and pasted tail results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Also return the commit ID.
