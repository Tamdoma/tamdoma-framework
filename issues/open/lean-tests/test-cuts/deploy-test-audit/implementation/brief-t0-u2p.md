# Brief: T0-U2p — re-record the media-range plants with named defects (repair of T0-U2 plant evidence)

## 1. Goal

The 15 delete rows (DUP) for `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` in `verdicts/t0-u2.md` cite plant logs `check-plant-media-f1..f7-*` that name no planted defect (plan D6 requires one recorded line per plant), and they ran before the media-range cause fix 8483835d04 changed the file. O1 recorded this gap. Re-run each plant on the current lane head with the defect named, and update only the `| plant:` field of those rows.

## 2. Numbered acceptance criteria

1. For each plant group f1..f7 (rows grouped by the log they cite today), choose a real defect in the product source the rows exercise (`kit/media-range.mjs`, `kit/lens-review-worker.mjs`, `kit/upload-worker.mjs`, follow the imports) that matches the row's DUP reason, apply it in a scratch copy, and record three runs through `akrogon run-check`: (a) the candidate case red (`-t '<exact title>'`, check the run selected it), (b) the named catcher red under the same plant, (c) the candidate green on the reverted scratch.
2. Each updated row's plant field reads `| plant: defect: <one line naming file:line and the change> ; <log a> + <log b> + <log c>`. Keep every other field of the row byte-identical, including the objection and answer.
3. If a plant cannot turn the named catcher red while the candidate is red, change that row to `code: KEEP` with reason `objection-reversal: re-plant on <head>: <what happened> ; <original reason>`, keeping its objection/answer fields, and list it in the report.
4. Commit nothing; no worktree edits. Only `verdicts/t0-u2.md` media-range rows change.

## 3. Read-first list

- Plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/plan.md` D6 and D14.
- `verdicts/t0-u2.md` media-range section (reasons, catchers, O1 objections).
- `media-range.test.ts` and the kit sources it boots.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Edit by absolute path `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/deploy-test-audit/implementation/verdicts/t0-u2.md` (outside git). Scratch: `/home/ivan/.akrogon/scratch-deploy-audit-t0-u2p` (`rsync -a --exclude=node_modules --exclude=.git <worktree>/ <scratch>/`, node_modules symlink to `/home/ivan/.akrogon/worktrees/framework/deploy-test-audit/node_modules`, `git init` + one base commit). Delete the scratch when done.

## 5. Do-not, reasons and exceptions

- No edits to any other table or row, no worktree edits, no commits. Exception: none.
- No live runs. Exception: none.
- Never `git stash`; no human waits, no poll/sleep loops, foreground runs with timeouts above expected time; no pattern kills (`akrogon stop-run <run-id>`). Exception: none.

## 6. Ordered steps

1. Read the rows and sources; name one defect per group.
2. Plant, run a/b/c per group, revert.
3. Update the plant fields (or reverse per criterion 3).

## 7. Commands

`akrogon run-check --name t0u2p-<group>-<a|b|c> -- env -C <scratch> -u NODE_ENV AKROGON_BASE=HEAD bun test --isolate ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts -t '<title>'` run from the worktree (run-check refuses to start inside the scratch).

## 8. Done-when, evidence and report

Done when every media-range delete row's plant field names its defect and cites three fresh logs, or the row is reversed. Report the per-group defect, the `check <label>: <exit> <path>` lines, any reversals.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
