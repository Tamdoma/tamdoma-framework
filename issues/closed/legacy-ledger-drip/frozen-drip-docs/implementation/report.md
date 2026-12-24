# Report: frozen-drip-docs

Base 6c2704d3f8c9ff0850cad0b84ddb9109bb4debc7 (origin/main, AKROGON_BASE). Head a9eb586f0d8547e9dc3e48833cb8b282f2b3ed1f. No refresh moved the branch (origin/main unchanged since base).

## Changed files

- `.claude/workspaces/seo/satellite-network/README.md` drip-engine paragraph: `--apply` writes on a 0.4.0 ledger only; on a frozen 0.3.0 ledger it refuses `DRIP_APPLY_FROZEN_LEDGER` before any write; `--dry-run` still reads and projects. Criterion 1.
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md` step 5: the exit-0 `none` bullet no longer names a 0.3.0 ledger; the existing "any other failure" bullet names `DRIP_APPLY_FROZEN_LEDGER`, raised in step 4 before the engine's first write. No new early exit. Criterion 2.

No code, schema or test change.

## Proofs

- Engine behaviour both criteria describe, kept fixture T7 (`run-fixture.ts`: refused `--apply` naming 0.3.0, ledger untouched, 0.3.0 `--dry-run` still projects full sites), on head a9eb586f0d:
  `akrogon run-check --name drip-frozen-refusal -- bun run test:drip-cadence`
  `check drip-frozen-refusal: 0 .../implementation/check-drip-frozen-refusal-1797876196148-92022.log`
  ```
  drip fixture smoke: ok
  real-inputs: ok
  ```
- Doc text: for the reviewing seat to read the two passages against `run-drip-cadence.ts` (`args.apply && !isCycleLedger` throws `DRIP_APPLY_FROZEN_LEDGER`).
- `akrogon verify` on head a9eb586f0d: `verify setup: 0`, `verify cheap: 0`, `verify leaf a9eb586f0d8547e9dc3e48833cb8b282f2b3ed1f: green` (11.5 s wall).

## Docs check

The read-only helper returned no usable answer: the project pretool hooks refused every Bash and Read call in the worktree ("running-skill lookup failed", CLAUDE_PROJECT_DIR points to the main checkout). A ran the check itself: `git grep` over tracked `.claude/**/*.md` for 0.3.0 with drip, cadence, apply, receipt, patch or content; for `DRIP_APPLY_FROZEN_LEDGER` and "drip patch"; for "frozen" with drip or cadence; and for pages listing `UPDATE_CYCLE_OPEN`.

- No other false statement found. `runbook.md:117` (drip `--apply` refuses a 0.3.0 ledger) is correct. `write-satellite-publish-cadence/kit/quickref.md:38` ("commits one update cycle plus the drip patch") is true of the only ledger that can commit.
- Not changed: `write-satellite-publish-cadence/kit/quickref.md` "Common failures" does not list `DRIP_APPLY_FROZEN_LEDGER`. The list is common failures, not a complete set, and the page is outside this leaf's owned surfaces (design.md Leaf architecture). Left for the reviewer to judge.

## Limits

- The doc wording is proven only by reading. No live network was touched.

## check.fix round 1

Reviewed base 6c2704d3f8, reviewed head a9eb586f0d. Handed-off base 6c2704d3f8 (origin/main unchanged after fetch), head c8786fd83d.

- F1 (review-B.md) fixed in c8786fd83d: README drip-engine paragraph and `write-satellite-publish-cadence/kit/quickref.md` wrapper contract now say a 0.4.0 `--apply` commits a cycle plus the drip patch only when a live site carries ideas, otherwise only handed-off drip history (`run-drip-cadence.ts` `commits` requires `cycleMembers.length > 0`, else-branch appends `handedOffHistory`). The quickref line also names the 0.3.0 refusal. The quickref is outside the named surfaces; changed under the docs-check rule (a false statement about the changed contract on a page no other leaf owns).
- Proof: docs only. No input of `test:drip-cadence` changed, so its green run on a9eb586f0d stands. `akrogon verify` on c8786fd83d: see lines below.
    verify setup: 0
    verify cheap: 0
    verify leaf c8786fd83d0be214f19b1329141c0485e40402f2: green

## Red merge exit (check.repair, door as A)

merge_exit: reason red, run 5a13bd94-fb76-446a-b587-79e5ac636b44, top c8786fd83d0be214f19b1329141c0485e40402f2, no base_verdict recorded. Land log: implementation/check-verify-1797876561371-110952.log, `error: script "framework:verify" exited with code 1`; failing unit `test:lane-shared`, 21 tests in `check-site-design` (rendered reachability, render coverage, pinned renderer prepare, design constraint, client-link own-block rule), each `expect(result.status).toBe(0)` received 1.

Judgment: main-caused. The leaf diff changes three Markdown files only (README.md, admin-satellite-publish-cadence/SKILL.md, write-satellite-publish-cadence/kit/quickref.md), none read by these tests.

- Head c8786fd83d, narrowest rerun: `akrogon run-check --name site-design-narrow -- bun test ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts`: exit 1, "36 pass / 21 fail".
- Base 6c2704d3f8 (origin/main, detached temp worktree, removed after): same command with `--holder issues/chart/legacy-ledger-drip/direct --name site-design-base`: `check site-design-base: 1 .../issues/chart/legacy-ledger-drip/direct/check-site-design-base-1797876682136-293280.log`, "36 pass / 21 fail", the same 21 failing titles as the head.

Main is red on these tests without the leaf. The leaf stops `failed` (main red) until main's `check-site-design` tests are green again; then the leaf returns to merge unchanged.

Filed the main red: https://github.com/Tamdoma/tamdoma-framework/issues/1091
