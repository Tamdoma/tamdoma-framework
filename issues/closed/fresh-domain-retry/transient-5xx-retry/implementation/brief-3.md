# Sub-brief U3: SKILL.md terminal-failure invariant bullet

## 1. Goal

The SKILL.md `## Invariants` terminal-failure bullet states the rollback rule accurately, including the reconciliation exception (plan decision D5, design taken 3a). Documentation-only unit — no code.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-cf-pages-deploy/SKILL.md` `## Invariants`, the bullet currently reading `Terminal deploy failures write `09-deploy/deploy_error.json`, preserve structured evidence, and roll `deploying` back to `domain_ready`.` becomes one bullet stating: terminal deploy failures write `09-deploy/deploy_error.json`, preserve structured evidence, and roll `deploying` back to the prior state (`domain_ready`, or `live` on a redeploy) unless `09-deploy/deploy_pending.json` owns reconciliation, in which case `deploying` and the holder stay for the next run. One bullet, same list position, plain prose matching the file's existing style.
2. The literals `` `deploying` `` and `` `domain_ready` `` both still appear in SKILL.md (the test `skill contract preserves deploy-mode implementation fields` in `deploy-core.test.ts` pins them).
3. No other line of SKILL.md changes.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/SKILL.md` — read the `## Invariants` section first.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (edit nothing else): `.claude/skills/dev-cf-pages-deploy/SKILL.md`, the one bullet only.

Verification context (read-only): `deploy-core.ts` around line 561 computes `priorState` as `live` when the ledger shows `live` (a redeploy) else `domain_ready`, and the `writeDeployPending`/reconcile path implements the holder exception — the wording above is what the code already does; this is a documentation correction, not a behavior change.

Prerequisites: none. No other unit's output is consumed. Worker worktree created at commit `4c7c590210` (the leaf lane HEAD at wave creation).

## 5. Do-not, reasons and exceptions

- Do not edit any other line of SKILL.md or any other file: other bullets and sections belong to other units or are out of scope. Exception: none.
- Do not edit any test: the literal-pinning test exists and must not change. Exception: none.
- Do not run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 4c7c590210` and make the unit's one returned commit. Exception: none.
- Do not write commands that wait on a human; no poll or sleep loops. Re-express a harness-denied command inside the same identity; if nothing answers, return a mismatch with the denial text verbatim. There is no exception: no human answers your commands.

Restated: the reasons above are why each exclusion exists, and the only exceptions are the ones stated inline.

## 6. Ordered steps

1. Read SKILL.md `## Invariants` (criterion 1).
2. Edit the one bullet (criteria 1-3).
3. Run the command in section 7 (criterion 2's mechanical check).
4. Commit as ONE commit on the detached HEAD, conventional style `docs(dev-cf-pages-deploy): ...`. No `Test-Change:` trailer — no test file changes.

Advisory size: 1 file, under 8 turns.

## 7. Commands

No dependency install is needed for a doc edit. Targeted check (run from the worktree root):

```
akrogon run-check --name u3-skill-literals -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t "skill contract preserves deploy-mode implementation fields"
```

It must exit 0. If it errors for an environment reason unrelated to your edit (module load), report the verbatim error instead of retrying differently. Cite the printed `check u3-skill-literals: <exit> <path>` line in your report. Run nothing else — wider suites belong to A.

Note: if the test fails to even load without dependencies, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` once, then the command above.

## 8. Done-when, evidence and report

Done when the bullet reads as criterion 1 states, the targeted check exits 0, and one commit on the detached HEAD holds the change. Return the commit ID plus the report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
