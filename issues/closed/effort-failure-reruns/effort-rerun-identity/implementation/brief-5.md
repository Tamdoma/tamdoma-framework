# Worker brief W3-U1: shared clear in effort-evidence-reconcile + recheck confirmation

## 1. Goal

Implement plan decisions D4 third/fourth bullets and D5 in `.claude/hooks/scripts/effort-evidence-reconcile.ts`: verified rebuilds clear through the shared `clearMatchingEffortFailures`; `no-model-request` keeps the own-id `clearEffortFailure`; the file header stops claiming "clears only that dispatch_id's entry". Confirm `.claude/hooks/scripts/recheck-completion.ts` needs no change (its verified drain reaches `recordEffortEvidence` through `completeDispatchResult`).

## 2. Numbered acceptance criteria

1. In `reconcilePendingEntry`, the `probe.status === 'verified'` arm runs `clearMatchingEffortFailures(dispatchId, entry.skill, phaseOf(entry.ctx.argsPath), entry.ctx.argsPath !== '' ? entry.ctx.argsPath : null)`; the `no-model-request` arm keeps `clearEffortFailure(dispatchId)`. The existing `reconcileBlocked` check and its `blocked:` return stay in place.
2. In `main`'s deferred branch, `next.status === 'verified'` runs `clearMatchingEffortFailures(dispatchId, latest.skill, phaseOf(latest.handoff_path), latest.handoff_path)`; `no-model-request` keeps `clearEffortFailure(dispatchId)`.
3. `clearMatchingEffortFailures` is imported from `../infrastructure/hook-state`; `clearEffortFailure` stays imported for the `no-model-request` arms.
4. The file header's "clears only that dispatch_id's effort_failures entry" sentence is corrected to the shared clear.
5. `bun run hooks:typecheck` exits 0; `bun test ./.claude/hooks/tests/effort-evidence-reconcile.test.ts` exits 0.

## 3. Read-first list

- `.claude/hooks/scripts/effort-evidence-reconcile.ts` — `reconcilePendingEntry` verified/nmr block (~line 228) and `main`'s verified/nmr block (~line 300); `phaseOf` helper already exists.
- `.claude/hooks/scripts/recheck-completion.ts` `replayDeferred` — read to confirm D5; record the confirmation in your report, do not edit.
- `.claude/hooks/infrastructure/hook-state.ts` — facade exports `clearMatchingEffortFailures`.
- `.claude/hooks/tests/effort-evidence-reconcile.test.ts` — locked tests; the two older-failure cases were red before this change.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/scripts/effort-evidence-reconcile.ts` only. Requires W1-U1 landed. No shared test resource.

The shared clear signature: `clearMatchingEffortFailures(dispatchId, skill, phase, handoffPath: string | null): void` — clears the entry at `dispatchId` plus every failure matching skill/phase/path under the rerun identity.

`reconcilePendingEntry` current shape (~line 228):

```ts
if (probe.status === 'verified' || probe.status === 'no-model-request') {
  clearEffortFailure(dispatchId);
  const logPath = parseHandoff(entry.ctx.argsPath)?.outputs?.log_path;
  const blocked = reconcileBlocked(...);
  if (blocked !== null) return 'blocked:' + blocked;
}
```

Keep the shared `reconcileBlocked` call and structure; only the clear differs per status arm. `main`'s branch (~line 300) mirrors it: `verified` → shared clear, `no-model-request` → own-id. The record-less sub-branch inside `reconcilePendingEntry` (`dispatch === null || claimed`) inherits the earlier shared clear — it already ran before `takePendingInlineCompletion`; do not add a second clear there.

## 5. Do-not, reasons and exceptions

- Do not edit `recheck-completion.ts`. Reason: D5 confirmed it already reaches the shared clear via `completeDispatchResult`. Exception: if reading it proves otherwise, return a mismatch with the evidence.
- Do not change `reconcileBlocked`, `writeFailure`, or the unverified arms. Reason: out of scope; `no-model-request` clear is own-id by design. Exception: none.
- Do not edit any test. Reason: tests are locked; a wrong or red planned test returns a mismatch. Exception: none.
- Restated: only the two verified arms plus the header line; conflicts return as a mismatch.

## 6. Ordered steps

1. Import the shared clear; split the two verified/nmr blocks; fix the header sentence.
2. Read `recheck-completion.ts` `replayDeferred` and confirm no change needed.
3. `bun install --frozen-lockfile --backend=copyfile`, `bun run hooks:typecheck`, `bun test ./.claude/hooks/tests/effort-evidence-reconcile.test.ts` → all green.
4. Commit only the owned path. Advisory: 1 file (+1 read), under 8 turns.

## 7. Commands

```sh
bun install --frozen-lockfile --backend=copyfile
bun run hooks:typecheck
bun test ./.claude/hooks/tests/effort-evidence-reconcile.test.ts
```

Run from the worker worktree root. If `hook-state.ts` does not export `clearMatchingEffortFailures`, return a mismatch immediately. Keep output via `akrogon run-check --name u5-reconcile -- <cmd>` and cite the printed `check` line.

## 8. Done-when, evidence and report

Done when criteria 1–5 hold with pasted output, the recheck confirmation is written in the report, and one commit on the detached HEAD carries only the owned path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
