# Implementation report: theme-owned-research-plan (slot A)

## Grant count

- Grant: readiness.yaml grants[0] (operator 2026-11-13, "c4 1a 2a 3a - loosen the themes, don't make it too strict"; N11 "yes, run everything you need to"). Bound: at most 2 recorder invocations, USD 4 each, USD 8 total.
- Invocation 1 (unit U7), count before launch 0 of 2: `bun .claude/workflow/scripts/record-topic-ownership.ts --grant "c4 1a 2a 3a - loosen the themes, don't make it too strict" --max-budget-usd 4` on head 9fbbb259bb. Result: completed, exit 0, wall 133s, session b6f505b2-e500-4d79-a057-69e1157496b1, subtype success, total_cost_usd 0.7775, consumer_absent true, trust_entry_absent true (recorder check; `jq '.projects|keys[]' ~/.claude.json` shows no record-topic-ownership key, evidence dir holds only receipt.json). Log `check-record-topic-ownership-1794609826579-3737654.log`. The recording met the record-to-theme map, the accepted-records check and the short-site check (criterion 4 run `check-crit45-1794609837723-3757366.log` reached runInit), then runInit refused the U6 fixture config (missing site-type counts) and init's hosting labels moved the seed hash. The config fix (6c95d9205d) makes recording 1 STALE, so it is kept as evidence in `implementation/recording-1/` and not committed. Count after: 1 of 2, USD 0.78 of 8 spent.
- Invocation 2 (unit U7, re-record on the fixed config), count before launch 1 of 2: same command on head 6c95d9205d. Result: launched, session e56c638d-bdaa-481b-abd8-8d59b7dd7c89, subtype success, total_cost_usd 0.7968, consumer_absent true, trust_entry_absent true, recorder outcome failed: replay plain_build_exit 0, owned_build_exit 1, `HALT: POOL_DRAWS_FAILED: site-3: PAGE_RECORD_POOL_TOO_SMALL page_kind article need 10 have 9` after the subroutine's one top-up (the refusal C4 requires). Log `check-record-topic-ownership-2-1794610189650-3893609.log`, evidence `implementation/recording-2/`. Count after: 2 of 2, USD 1.57 of 8 spent. Grant exhausted.

## Committed recording

b30dbb6222 commits invocation 1's recording (no transcript: it holds the operator's email from session context). It proves criterion 5. It is bound to the pre-6c95d9205d config, so criterion 4's replay stops `TOPIC_OWNERSHIP_STALE` on `/binding/config_sha256`.

## Criterion results (head b30dbb6222)

- C1, C2, C3, C6: green (`check-crit45-final` covers 4 and 5; C1/C2/C3/C6 runs under `check-pre-slow-criteria-*` and `check-r1-criteria-*`).
- C5: green, `bun test ./.claude/hooks/tests/record-topic-ownership.test.ts` in `check-crit45-final-1794610290209-4036289.log`.
- C4: RED. Same log: owned build `TOPIC_OWNERSHIP_STALE` on the invocation 1 recording. Map setup case and theme-blind break case pass.
- `akrogon verify` not run: the pass ends failed before handoff.

## Blocker (criterion 4, operator)

- Input: readiness.yaml grants[0], recorder invocation bound (2 of 2 used).
- Attempted operation: `bun .claude/workflow/scripts/record-topic-ownership.ts --grant "<approval words>" --max-budget-usd 4` on the fixed three-theme config.
- Identity: the operator's Claude Code login on this host.
- Error: invocation 1 met the record-to-theme map but is bound to the old config (STALE). Invocation 2 on the fixed config stopped at `site-3 article need 10 have 9` after its one top-up.
- Owner: operator. Signpost 5a: criterion cut and recorded, never retried past the limit. Rebinding or editing the recording is a hand-patch of recorded output and is not allowed.
- Operator action, one of: (a) grant one more invocation (USD 4) on the fixed config, optionally with a three-theme network whose short theme (site-3) still leaves enough related stock to fill 10 articles after one top-up; or (b) accept criterion 4 as cut and amend the brief so the leaf can go to review with C4 reported unproven.

## Resume after the failed stop (2026-11-14)

Operator decision (hc t6, 2026-11-14): do not fail the leaf, no new grant. Skip the criterion 4 test that needs a new paid capture, record criterion 4 as unverified, move to check.review. The operator moved the leaf back to implement. This supersedes the Blocker above. No paid run made in this pass (count stays 2 of 2).

### Refresh

- Prior base 048383df93, new base f3bd730ecc (origin/main). Prior head b30dbb6222, rebased head a9bf6e90d7, no conflicts.

### Change

- a2b76dfbaa: `test.skip` on the criterion 4 replay case in `.claude/workspaces/seo/satellite-network/test/three-theme-network.test.ts`, with a comment giving the reason. `Test-Change:` trailer cites the operator decision. The criterion 4 setup case and the theme-blind break case still run.

### Proof on head a2b76dfbaa

- Criteria 1 to 6: `akrogon run-check --name criteria-final -- bun test <topic-ownership-plan, topic-ownership-check, topic-ownership-fixtures, three-theme-network, record-topic-ownership tests>` -> 23 pass, 1 skip, 0 fail, wall 9s. Log `implementation/check-criteria-final-1794611432927-468368.log`.
- `akrogon verify` -> `verify leaf a2b76dfbaac247d1deb47302e4667eb516f183e7: green`, wall 39s.

### Criteria status

| C | Status | Evidence |
|---|---|---|
| 1 | proven | criteria-final log, topic-ownership-plan.test.ts |
| 2 | proven | criteria-final log, topic-ownership-check.test.ts |
| 3 | proven | criteria-final log, topic-ownership-fixtures.test.ts |
| 4 | UNVERIFIED | replay case skipped. Invocation 1's recording met the map but is bound to the pre-6c95d9205d config. Invocation 2 stopped at site-3 article need 10 have 9. Paid re-record deferred, operator checks it live. Setup and theme-blind break cases pass. |
| 5 | proven | criteria-final log, record-topic-ownership.test.ts (committed receipt from invocation 1) |
| 6 | proven | criteria-final log, criterion 6 case in topic-ownership-plan.test.ts |

### Known limitations

- Criterion 4 is unproven until a new recording on the fixed config replays green. Slot B's read of found records applies to invocation 1's `accepted-records.json`, which is committed but stale for replay.
- The recording transcript is not committed (it holds the operator's email from session context).

### Handoff

- Trailer-only commits 7c27b22e34 and b0d54ebbe6 cite the fixture, three-theme network and recording files the phase guard listed (no content change). Handed-off base f3bd730ecc, head b0d54ebbe6.
- `akrogon phase theme-owned-research-plan check.review --slot A` -> `moved check.review`.

## check.fix after red merge (2026-11-14)

### Recorded failure (review-B.md Merge, attempt 66479dad)

- Rejected run 7cdb26ac-78e2-4fce-a005-11a205656ae1, `bun run framework:verify` (merge_checks `verify`) exit 1, log `implementation/check-verify-1794612574523-700951.log`. Base 15b0555a5b, rejected head 25146be7e7.
- Failing: `page-records-e2e.test.ts` and `editorial-identity-e2e.test.ts` (`TOPIC_OWNERSHIP_MISSING`), and `run-real-inputs.ts` (`TOPIC_OWNERSHIP_STALE` on config). No other test failed (`--no-exit-on-error`, every script ran).
- Cause: the leaf's diff. These three not-live setups are in plan U4 but were not updated. A's earlier `akrogon verify` runs only `cheap`, which does not include these scripts.

### Refresh

- origin/main 15b0555a5b equals the branch base. No move. Prior reviewed base f3bd730ecc and head b0d54ebbe6. Rejected rebased head 25146be7e7.

### Reproduction on the rejected head 25146be7e7 (red)

- `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts` exit 1, `check-repro-page-records-1794612665004-1013733.log`
- `bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` exit 1, `check-repro-editorial-1794612665047-1013735.log`
- `bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts` exit 1, `check-repro-cadence-1794612664667-1013737.log`

### Repair

- fdf98fc2e0 (A, two lines per file): page-records-e2e and editorial-identity-e2e write whole-kind bound ownership before the first plan. run-real-inputs rebinds the snapshot's whole-kind ownership after `patchConfig` moves the config hash. `Test-Change:` trailers cite brief What bullet 3. No expectation changed.
- e01a000593 picked as b49ac6d4fb (worker, `implementation/brief-r2.md`): the page-records-e2e live replan then failed `site-1: PAGE_RECORD_POOL_TOO_SMALL topic_hub need 3 have 2`, because the peer site-5 fixture sitemap holds two hub groups that whole-kind rows gave to site-1. Before the live replan the peer now owns its fixture groups, and site-1 and site-2 alternate over the rest. This is the same pattern as b039b11703. Setup only, with `Test-Change:` trailer. Worker log `check-r2-page-records-1794612822647-1133627.log` exit 0. The worker worktree is removed.

### Rerun on head b49ac6d4fb (base 15b0555a5b), all green

- page-records-e2e: `check-rerun-page-records-1794612861743-1174559.log` exit 0
- editorial-identity-e2e: `check-rerun-editorial-1794612862457-1174561.log` exit 0
- run-real-inputs: `check-rerun-cadence-1794612867080-1174563.log` exit 0
- Criteria 1 to 6: `check-criteria-fix-1794612867831-1174565.log`, 23 pass, 1 skip (criterion 4, operator decision), 0 fail
- `akrogon verify` → `verify leaf b49ac6d4fb0518e43fcb3b61e1946433e0cec103: green`, wall 33s

Repair before/after commits: 25146be7e7 → b49ac6d4fb. Handed-off base 15b0555a5b, head b49ac6d4fb.
