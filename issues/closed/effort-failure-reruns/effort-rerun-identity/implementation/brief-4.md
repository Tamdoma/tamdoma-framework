# Worker brief W2-U3: record-less verified clear in pretool-skill

## 1. Goal

Implement plan decision D4 second bullet in `.claude/hooks/pretool/pretool-skill.ts`: in `reconcileOneInline`'s record-less branch (dispatch record pruned or already claimed), a `verified` evidence record runs the shared `clearMatchingEffortFailures` before `completeDispatch(null, …)`. `no-model-request` keeps today's behavior: no clear.

## 2. Numbered acceptance criteria

1. In `reconcileOneInline`, inside `dispatch === null || dispatch.claimed_at !== undefined`, when `record.status === 'verified'`, call `clearMatchingEffortFailures(dispatchId, taken.skill, phase, path)` where `phase` is `handoff?.phase` when it is a string else `'direct-mode'` and `path` is `taken.ctx.argsPath !== '' ? taken.ctx.argsPath : null`. The `handoff` parse already exists at that site — reuse it (its declaration may need moving above the status split). `no-model-request` reaches `completeDispatch` with no clear, as today.
2. `clearMatchingEffortFailures` is imported from `../infrastructure/hook-state` in the file's static import block.
3. `bun run hooks:typecheck` exits 0; `bun test ./.claude/hooks/tests/pretool-skill.test.ts -t "record-less inline rerun"` exits 0; the full `pretool-skill.test.ts` file exits 0.

## 3. Read-first list

- `.claude/hooks/pretool/pretool-skill.ts` `reconcileOneInline` (~line 128–180) — the record-less branch is the only change site.
- `.claude/hooks/infrastructure/hook-state.ts` — facade now exports `clearMatchingEffortFailures`.
- `.claude/hooks/tests/pretool-skill.test.ts` — the locked "verified record-less inline rerun of a positional skill clears its open effort failure" case was red before this change.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/pretool/pretool-skill.ts` only. Requires W1-U1 landed. No shared test resource.

Current shape (verbatim, ~line 165):

```ts
appendEvidence(record);
const handoff = parseHandoffFile(taken.ctx.argsPath)?.handoff ?? null;
if (record.status === 'verified' || record.status === 'no-model-request') {
  return completeDispatch(null, { ...taken.ctx, handoff }, held);
} else if (record.status === 'mismatch') {
```

New shape: keep `verified`/`no-model-request` in one arm; inside it, `record.status === 'verified'` runs the shared clear first with the identity above, then `completeDispatch`. `parseHandoffFile` is already imported. The shared clear signature is `clearMatchingEffortFailures(dispatchId, skill, phase, handoffPath: string | null): void`.

## 5. Do-not, reasons and exceptions

- Do not give `no-model-request` a clear. Reason: locked design keeps own-id-only behavior for it (off route). Exception: none.
- Do not touch the dispatch-bound branch, the mismatch arm, `openPendingInlineCompletion` writers, or `posttool-skill.ts`. Reason: out of unit scope and sibling-owned. Exception: none.
- Do not edit any test. Reason: tests are locked; a wrong or red planned test returns a mismatch. Exception: none.
- Restated: one arm of one branch, no test edits; conflicts return as a mismatch.

## 6. Ordered steps

1. Add the import; add the verified-only shared clear in the record-less branch.
2. `bun install --frozen-lockfile --backend=copyfile`, `bun run hooks:typecheck`, targeted test, then the full `pretool-skill.test.ts` file → all green.
3. Commit only the owned path. Advisory: 1 file, under 8 turns.

## 7. Commands

```sh
bun install --frozen-lockfile --backend=copyfile
bun run hooks:typecheck
bun test ./.claude/hooks/tests/pretool-skill.test.ts -t "record-less inline rerun"
bun test ./.claude/hooks/tests/pretool-skill.test.ts
```

Run from the worker worktree root. If `hook-state.ts` does not export `clearMatchingEffortFailures`, return a mismatch immediately. Keep output via `akrogon run-check --name u4-pretool -- <cmd>` and cite the printed `check` line.

## 8. Done-when, evidence and report

Done when criteria 1–3 hold with pasted output and one commit on the detached HEAD carrying only the owned path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
