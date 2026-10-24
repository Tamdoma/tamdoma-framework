# Worker brief W2-U2: shared clear in skill-completion

## 1. Goal

Implement plan decision D4 first bullet in `.claude/hooks/posttool/skill-completion.ts`: the verified-evidence clear in `recordEffortEvidence` uses the shared `clearMatchingEffortFailures`/`effortFailureRerunMatch` from `../infrastructure/hook-state`, replacing the file's private copies.

## 2. Numbered acceptance criteria

1. The private functions `clearMatchingEffortFailures` and `effortFailureRerunMatch` (around line 828) are deleted; `recordEffortEvidence`'s verified branch calls the imported shared `clearMatchingEffortFailures(dispatchId, dispatch.skill || skillName, phase, handoffPath)` unchanged in call shape.
2. Imports trimmed to what the file still uses (`clearEffortFailure`, `listEffortFailures`, `EffortFailure` type are candidates for removal — verify, do not leave unused).
3. The comment above the old clear site still describes the shared clear accurately in one or two lines.
4. `bun test ./.claude/hooks/tests/effort-failures.test.ts` exits 0; `bun run hooks:typecheck` exits 0.

## 3. Read-first list

- `.claude/hooks/posttool/skill-completion.ts` — private pair at ~line 828, call site inside `recordEffortEvidence` at ~line 912.
- `.claude/hooks/infrastructure/hook-state.ts` — facade now exports `clearMatchingEffortFailures` and `effortFailureRerunMatch` (landed in the previous wave).
- `.claude/hooks/tests/effort-failures.test.ts` — locked tests; the respelled-path clear case was red before this change.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/posttool/skill-completion.ts` only. Requires W1-U1 landed. No shared test resource.

The shared pair is a drop-in for the private pair with two semantic upgrades the tests now assert: paths compare under `normalizeRepoRelative` on both sides, and the path arm runs only for `argumentKind === 'handoff'` failures (positional/absent skills skip path comparison). No call-site signature work beyond swapping to the imports.

The file's existing call `clearMatchingEffortFailures(dispatchId, dispatch.skill || skillName, phase, handoffPath)` stays verbatim.

## 5. Do-not, reasons and exceptions

- Do not touch `recordEffortEvidence`'s evidence building, `setEffortFailure`, or `takeDeferredProgressionsForRerun`. Reason: writer behavior is unchanged per design ("no writer change"). Exception: none.
- Do not edit the rule, pretool, reconcile or recheck files. Reason: sibling units own them. Exception: none.
- Do not edit any test. Reason: tests are locked; a wrong or red planned test returns a mismatch. Exception: none.
- Restated: only the private-pair deletion plus import swap; conflicts return as a mismatch.

## 6. Ordered steps

1. Swap the import, delete the private pair, keep the call shape, refresh the one comment.
2. `bun install --frozen-lockfile --backend=copyfile`, `bun run hooks:typecheck`, `bun test ./.claude/hooks/tests/effort-failures.test.ts` → all green.
3. Commit only the owned path. Advisory: 1 file, under 8 turns.

## 7. Commands

```sh
bun install --frozen-lockfile --backend=copyfile
bun run hooks:typecheck
bun test ./.claude/hooks/tests/effort-failures.test.ts
```

Run from the worker worktree root. If `hook-state.ts` does not export the shared pair, return a mismatch immediately. Keep output via `akrogon run-check --name u3-completion -- <cmd>` and cite the printed `check` line.

## 8. Done-when, evidence and report

Done when criteria 1–4 hold with pasted output and one commit on the detached HEAD carrying only the owned path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
