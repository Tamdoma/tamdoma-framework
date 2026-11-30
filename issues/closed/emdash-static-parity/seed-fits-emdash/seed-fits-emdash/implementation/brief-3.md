# Worker brief U3: routed supports, wave 1

Worktree: `/home/ivan/.akrogon/worktrees/framework/seed-fits-emdash-u3` (detached at creation commit `b7181d6351`).

## 1. Goal

Implement plan decision D6 of the seed-fits-emdash leaf: every routed collection carries `["seo", "revisions", "drafts"]` supports; the site collection keeps none.

## 2. Numbered acceptance criteria

1. In `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts`, `mapSectionsToSchema`'s supports rule becomes: `urlPattern === null ? [] : ["seo", "revisions", "drafts"]`. Exactly that, in that order.
2. Nothing else in the file changes: field mapping, slug derivation, group logic and the site-rows rule are untouched.
3. The unit test command in section 7 is green with every pre-existing case passing unchanged. You write and edit NO test: a planned test that is wrong or red is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts` — `mapSectionsToSchema` at ~line 248; the supports ternary sits in the collection schema assembly. Read the function.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (you touch nothing else):
- `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts`

One expression change: the supports field of the collection schema inside `mapSectionsToSchema` currently reads `urlPattern === null ? [] : ["seo"]`; it becomes `urlPattern === null ? [] : ["seo", "revisions", "drafts"]`.

This reaches everything downstream with no other code change: build-seed writes these rows into the seed, add-offer's `createCollectionInput` passes `plan.collection.supports` through unchanged, and fill-local consumes the same rows. Do not touch any of those files.

Chunks that must land first: none — you are wave 1. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture or helper: tests are locked; a red or wrong planned test is a mismatch returned to A with evidence. Exception: none.
- Do not edit build-seed.ts, offer-content.ts or add-offer.ts: the supports reach them through this one row. Exception: a revised brief from A.
- Do not reorder, dedupe or extend the array beyond the exact three entries in criterion 1: tests assert `["seo", "revisions", "drafts"]` in exactly this order. Exception: none.
- Never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft b7181d6351` and make your single returned commit once, so A's cherry-pick carries all the work.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected time and wait on its exit inside your turn. A harness denial is a formulation problem: re-express the same operation inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a workaround. Reason: no human answers your commands.
- Do not stop any process by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. A stuck run is stopped with `akrogon stop-run <run-id>` or reported in your report.
- Restating the reasons: tests are locked because A owns them; scope discipline keeps the wave disjoint; the exact array because tests assert it literally; no stash because the stash is shared; unattended commands because no human is present; no pattern kills because they hit sibling processes.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/seed-fits-emdash-u3` and install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (budget: a few minutes; other leaves share the lock, so a wait on it is normal).
2. Read `block-mapping.ts` around `mapSectionsToSchema`.
3. Make the one expression change. Acceptance criteria 1-2.
4. Run the targeted test from section 7. Acceptance criterion 3.
5. Commit exactly your one owned file in one commit. Message: `fix(seed-fits-emdash): routed collections carry seo revisions and drafts supports` (or close). NO test files in your commit.

Advisory size: 1 file and under 12 turns.

## 7. Commands

Targeted test, from the worktree root:

```
bun test --isolate ./.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts
```

Keep output through `akrogon run-check --name u3-block-mapping -- <cmd>` and cite the printed `check u3-block-mapping: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

Done when: the command is green, the commit holds exactly the one owned file, and criteria 1-3 hold. Report back with the commit id, pasted command results (the check citation), and these four lines filled in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
