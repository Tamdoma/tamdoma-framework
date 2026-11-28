## 1. Goal

Fix Review B F4 (D3–D4, brief criterion 2). A selected writer rewrite that returns to an old list of source paths must not revive an old request or lose the newest untouched page completions.

## 2. Acceptance criteria

1. When selected writer source paths change, the published manifest gets the next inventory generation and current untouched outcomes transfer. Use the same rule as reconcile. When selected source paths are unchanged, keep the manifest byte-identical.
2. Removing a service record, completing Summit, and restoring the record leaves only sports-injury pending in real create. The new test fails on the reviewed head with Summit incorrectly emitted.
3. Reconcile preserves generation, batch naming, and refusal behavior. Do not change request hashing, transferInventory, revision inputs, or any record access rule.

## 3. Read first

Read /home/ivan/.pi/agent/skills/implement-issue/ponytail.md, the rewrite and reconcile callers of transferInventory in batch-lane.ts, the transferInventory contract in unit-outcomes.ts, and the remove/restore test in batch-lane-rewrite.test.ts. Red log: check-check-fix-rewrite-cycle-red-1795658001981-3319587.log beside this brief.

## 4. Owned files and interfaces

One repair unit, wave 1. Worktree /home/ivan/.akrogon/worktrees/framework/specs-hold-no-copies-u1, created at 3442730f502514e88b46cf8fc0c468ebe981bdd4 after A's red test commit. Own only .claude/skills/_shared/scripts/batch-lane.ts. Reuse reconcile's numeric inventory_generation increment (default previous generation zero) via a shared local expression/helper. Persist the generation only on the changed rewrite manifest in the existing gated publication, before transferInventory reads the successor. No new state or test resource.

## 5. Do-not, reasons and exceptions

Do not edit tests, records, captures, other scripts or unrelated prose. Return a mismatch with evidence instead of widening; only a revised brief authorizes scope changes. No paid session, no merge checks, no further agents. Run unattended, no prompts or manual poll/sleep loops; run each command in foreground, wait for exit with ample timeout. Reformulate a harness denial only within the same identity and grant. Never read or name a secret env file; an undeclared needed variable is a mismatch. Never use git stash, which worktrees share. For base runs, use a separate worktree. If setting aside work is necessary, make a WIP commit, then soft-reset to the creation SHA and return one scoped commit. Do not stop by process name; use akrogon stop-run with the printed run ID.

## 6. Ordered steps

1. Trace the two inventory transitions in batch-lane.ts and use the existing generation convention in both. Keep the unchanged rewrite path and validation/staging order.
2. Run section 7, review the diff, and commit only the owned file. Expected size: one file, under 8 turns.

## 7. Commands

`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, then `akrogon run-check --name check-fix-rewrite-cycle-worker -- bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/batch-lane-reconcile.test.ts`. No full verify.

## 8. Done-when, evidence and report

Record the commit and the printed check exit/path in this section. Then notify A with `hc send t3v5 "<commit and report or blocker>"`.

Commit: `ea2a653fd07a6a936084828d7a95827a10645f9a`

Changed files and reasons: `.claude/skills/_shared/scripts/batch-lane.ts` shares the reconcile generation rule with writer rewrite. A source-path change advances the staged manifest generation before outcome transfer. The unchanged-source path returns before staging any manifest write.

Tests run: The locked Bun install exited 0. The prescribed rewrite and reconcile check passed all 18 tests. The remove-and-restore regression now emits only `sports-injury` in `create`.

```text
check check-fix-rewrite-cycle-worker: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/one-home-copies/specs-hold-no-copies/implementation/check-check-fix-rewrite-cycle-worker-1795658084117-3323393.log
```

Known limitations: Verification was limited to the two suites in section 7.

Unverified criteria: None within F4. The unchanged-source manifest behavior was verified by inspecting the return before the publication callback.

