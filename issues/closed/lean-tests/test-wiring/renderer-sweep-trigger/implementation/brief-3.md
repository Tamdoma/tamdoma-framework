# Unit brief U3: criterion-6 split in site-address-binding.test.ts

## 1. Goal

Move the earlier-version closure-hash loop of `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` (criterion 6) behind the sweep gate decision, while the newest-version (RENDERER_VERSION) closure and existence assertions stay unconditional — plan decision D4. The gate script already exists on your HEAD at `.claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts` and exports `computeSweepTrigger({ repoRoot, base, bunVersion })` returning `{ run, base, triggers, scanNotes }`; do not edit it.

## 2. Numbered acceptance criteria

1. The current single test `renderers/<RENDERER_VERSION> is complete and every earlier frozen file keeps its closure bytes` inside `describe("criterion 6: ...")` becomes two tests in the same describe block:
   - Test A (name it so `-t "criterion 6"` still matches, e.g. `the new release exists as a frozen version with recorded expectations`): keeps `releasePending()`, the existence assertions (render.js/closure.json/runtimes.json/expectations file), the non-empty closure check, and the NEW_VERSION closure-hash loop — all unconditional, byte-identical assertions.
   - Test B (also matching `-t "criterion 6"`, e.g. `every earlier frozen file keeps its closure bytes behind the sweep gate`): holds the earlier-version loop, which executes only when `computeSweepTrigger({ repoRoot: REPO, base: process.env.AKROGON_BASE ?? null, bunVersion: Bun.version }).run` is true.
2. Both skip and run paths print exactly one console line inside test B before the decision is acted on: `criterion-6 sweep loop: run (<first trigger>)` or `criterion-6 sweep loop: skip (no trigger)` — so kept verify logs carry the evidence. When skipped, the loop does not execute and the test passes.
3. No other test, describe block, import or helper in the file changes behavior. The file's other tests must remain byte-identical except for the import addition and the criterion-6 describe block.
4. `bun test ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts -t "criterion 6"` passes in the worktree (seconds — the criterion-6 tests do not render sites) with the printed decision line visible.
5. `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json` still exits 0 (the test file is excluded from that project, but the gate script import must typecheck through it — the scan already passed at U1; verify nothing regressed).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` — the file; the criterion-6 describe block is near its end.
- `.claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts` — the export you consume (`computeSweepTrigger` signature in its head comment and code).
- The file's existing path constants: `REPO` is already defined as `resolve(HERE, "../../../..")` — reuse it for the `repoRoot` argument.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Files owned: `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` only.

Interface details:

- Import: `import { computeSweepTrigger } from "../scripts/renderer-sweep-gate";` (matching the file's existing extensionless-ish import style — check how sibling imports like `../scripts/render-sites` are written and copy that exactly).
- The decision computation is cheap (one git diff, closure scan only when needed) and deterministic for a given tree state.
- In the leaf worktree right now `AKROGON_BASE` may be unset in your shell — then the decision fails closed to `run` and the loop executes: correct behavior, and the `-t` validation stays green either way because the closure bytes are intact.

Landed-first chunks: U1's gate script is on your HEAD. Shared test resources: none. Worker worktree created at commit `6eb95318d8d7a7e767813a138833e8175c59e92e`; `node_modules` is symlinked already.

## 5. Do-not, reasons and exceptions

- Do NOT edit any other file — especially not the gate script, `package.json` or `verify-on-demand.txt` (other units own them; cherry-pick collisions lose work).
- Do NOT restructure or "improve" the loop or assertions — the split is the whole scope; satellite-render-test-audit judges the rest of this file later.
- A worker writes and edits no test logic beyond this planned split: if the split as specified cannot preserve behavior, return a mismatch with evidence instead of improvising. The exception is a revised brief from A.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 6eb95318d8d7a7e767813a138833e8175c59e92e` and make the unit's one returned commit.
- You run commands unattended: no command that waits on a human, no poll or sleep loop, slow commands once in the foreground with the timeout above their expected run time, waiting on exit inside your turn. Re-express a harness denial inside the same grant and identity; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line. Reason: no human answers a seat's command; there is no exception.

Restating: single-file ownership prevents cherry-pick collisions, byte-identical preservation is what makes the split provable, and unattended commands are the only kind that finish. The only exception is a revised brief from A.

## 6. Ordered steps

1. Read the file and the gate export. Apply the split (criteria 1-3).
2. Validate: `cd /home/ivan/.akrogon/worktrees/framework/renderer-sweep-trigger-u3 && bun test ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts -t "criterion 6"` — expect pass in under a few seconds with the printed decision line (2 tests run now instead of 1 — confirm both execute). Keep through `akrogon run-check --name u3-criterion6 -- sh -c 'cd /home/ivan/.akrogon/worktrees/framework/renderer-sweep-trigger-u3 && bun test ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts -t "criterion 6"'` run from `/home/ivan/.akrogon/worktrees/framework/renderer-sweep-trigger`; cite the `check u3-criterion6:` line.
3. Extra evidence, seconds: in a scratch copy of the worktree (rsync without .git/node_modules + symlink node_modules, no git init needed — `AKROGON_BASE` unset fails closed to run) verify the loop still catches drift: corrupt one byte of an earlier renderer file listed in its closure.json (e.g. append a space inside `.claude/skills/dev-render-satellite/renderers/1.0.0/render.js`), rerun the same `-t "criterion 6"` command, expect exit 1 naming the drifted version. Restore nothing — the scratch is disposable. Then verify the skip path: in a SECOND scratch that is a real git repo (init, add, commit as base AND head), corrupt an earlier renderer byte WITHOUT committing it, run the same command with `env AKROGON_BASE=<base-sha>` — expect exit 0 with the skip line, since the uncommitted corruption is invisible to the committed diff. Keep both through run-check (`u3-loop-catches-drift`, `u3-loop-skips-untriggered`) and cite. Delete scratches after.
   If either validation contradicts the expectation, do not patch around it: return a mismatch with the output.
4. Typecheck gate through `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json` exit 0 (criterion 5).
5. Commit the one file: `feat(renderer-sweep-trigger): gate the earlier-version closure loop on the sweep decision` with body naming D4, ending with the trailer:
   `Test-Change: .claude/skills/dev-render-satellite/test/site-address-binding.test.ts renderer-sweep-trigger leaf (design leaf architecture): criterion-6 earlier-version closure loop moves behind the sweep gate decision; newest-version assertions unconditional; no existing expectation changed`
6. Return the commit id and the report lines.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- The two validation commands of step 2-3 exactly as written, wrapped in `akrogon run-check` as shown.
- Typecheck command of step 4.
- A runs criterion proofs separately; do not run the full file (the other criteria render sites and cost minutes).

## 8. Done-when, evidence and report

Done when: the diff is confined to the import plus the criterion-6 describe block, both new tests pass under `-t "criterion 6"`, the drift-catch and skip-path validations are recorded with citations, and the commit carries the trailer. Report links each acceptance criterion to evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
