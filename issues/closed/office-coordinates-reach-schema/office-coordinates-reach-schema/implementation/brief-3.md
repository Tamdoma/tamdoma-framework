# Brief 3: U3 re-records (producer-local, worker, Buffalo seo-planning)

## 1. Goal

Re-record the three recordings whose model-facing inputs U1 and U2 changed, from one real run each, never hand-patched. Plan decisions D13, D14, D15.

## 2. Numbered acceptance criteria

1. `schema-spine/recordings/producer-local/` is re-recorded by one real capture run. The replayed plan binds no `geo` on any route (the family's only office is SAB).
2. `schema-spine/recordings/worker/` is re-recorded by one real run on the re-recorded producer-local plan (its `schema_facts` are injected from that plan).
3. `ia-spine/seo-planning/buffalo/` is re-recorded by one real run. Its recorded `check-seo-plan` step exits 0.
4. After all three: `bun test ./.claude/hooks/tests/schema-spine.test.ts` and `bun test ./.claude/hooks/tests/ia-spine.test.ts` pass, including "office coordinates in the recorded Buffalo plan ..." (stage 7), "the recorded producer-local plan binds no geo ...", the stage 9 joined-run cases and `[seo-c1]`.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/schema-spine/recordings/README.md` (layout, trigger) and `.claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts` header (producers before worker, consumer rebuilt from committed HEAD).
- `.claude/hooks/tests/fixtures/ia-spine/README.md` §Stage 7 (capture command, clean-tree rule, restart boundary).
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts:1-40`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Worktree: `/home/ivan/.akrogon/worktrees/framework/office-coordinates-reach-schema-u3`, created detached at `3916f0ab4c` (U1 and U2 landed). Prerequisites: U1, U2. Owned paths: `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/`, `.../recordings/worker/`, `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/`. Shared resource: the capture consumer `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` (the drivers lock it) and the leaf grant.

Grant (`readiness.yaml` `grants[0]`, `by: standing`, 2026-11-23, bounds none): operations are exactly the three commands in section 7, each wrapped in `akrogon run-check`. Stop line: no capture against a consumer repo, no hand-patched recording, no DataForSEO or other paid API call. The drivers take no session or minute parameter, so no budget is passed. Expected size: Buffalo about 7 min (433 s last green, 2.43 USD). Schema-spine stages have no timing history: guess under 15 min each, so set the tool timeout to the maximum (600000 ms) and wait on the exit.

## 5. Do-not, reasons and exceptions

- Never edit a recording, test or fixture by hand. Recordings come only from the capture runs. A failing test after a re-record is returned to A as a mismatch with the failing output, never edited.
- Never run a capture on a dirty tree. The drivers archive committed HEAD (seo-planning refuses a dirty tree, schema-spine silently uses HEAD).
- Run each command exactly once. After a red capture, run no further capture of that operation. Return to A with the kept logs. A free reproduction of the cause must pass after a repair before any second launch (lifecycle rule).
- Run no other paid command (no `claude -p`, no DataForSEO, no national or ecommerce captures, D15).
- Never run any `git stash` subcommand. Every worktree shares one stash.
- Stop a run only with `akrogon stop-run <run-id>`, never by pattern (`pkill -f`, `killall`).
- Do not run `akrogon verify`.

Reasons and exceptions: recordings must show a real model run on the committed inputs (no exception). The grant covers only these three operations (exception: none for a worker). The stash is shared across leaves (no exception).

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is missing. `git status --short` must be empty.
2. Run the producer-local command. On exit 0, commit the changed `recordings/producer-local/` as WIP (`git add` that folder only). (criterion 1)
3. Run the worker command. On exit 0, commit `recordings/worker/` as WIP. (criterion 2)
4. Run the Buffalo command. On exit 0, commit `ia-spine/seo-planning/buffalo/` as WIP. (criterion 3)
5. Run the two replay suites in section 7. (criterion 4)
6. `git reset --soft <creation commit>` and make one commit, message `test(office-coordinates): re-record producer-local, worker and Buffalo seo-planning`, no Co-Authored-By line. The phase guard matches trailers by exact file path, never by folder. So the final trailer block holds one line per file the commit adds, changes or deletes (`git diff --cached --no-renames --name-only <creation commit>`), each `Test-Change: <exact path> real capture run <label> on the changed planner, kit and coordinates record (design 8)`, where the label is `occ-rec-producer-local`, `occ-rec-worker` (on the re-recorded producer-local plan, plan D13) or `occ-rec-buffalo`. Generate the lines with a script and check that the count equals the file count.

Advisory size: 3 runs plus 2 suites, under 20 turns.

## 7. Commands

Paid, each once, foreground, timeout 600000:

1. `akrogon run-check --name occ-rec-producer-local -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-local`
2. `akrogon run-check --name occ-rec-worker -- bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage worker`
3. `akrogon run-check --name occ-rec-buffalo -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case buffalo`

Free:

4. `akrogon run-check --name occ-c4-schema -- bun test ./.claude/hooks/tests/schema-spine.test.ts`
5. `akrogon run-check --name occ-c4-ia -- bun test ./.claude/hooks/tests/ia-spine.test.ts`

## 8. Done-when, evidence and report

All five exit 0. For each, cite the `check <label>: <exit> <path>` line, the wall time, and for paid runs the cost and session id from the recording's `meta.json`. If a run printed no `check <label>:` line, say so and stop.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
