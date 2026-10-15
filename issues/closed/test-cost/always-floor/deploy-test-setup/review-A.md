# Review A: deploy-test-setup

Phase: check.review, initial blind review, 2026-10-14. No peer review read.
Base: `1394befa26da21553cddc7afcb442d2e1e407324`.
Reviewed head: `cd7d4116e0314417935b576edfc484401bacc616`.
Verdict: **ready**. No Fix, Nit or operator action.

## Scope and correctness

Read brief, plan, design, implementation report, ponytail guidance, reference index, skills area, deploy skill/prep contract, the changed test helpers and their capture/comparison implementations. The diff changes only `deploy-core.test.ts`. No AREA.md or lesson changed. No documented behavior changed.

D1/D2 are implemented: each key includes capture mode/routes bytes and every sorted dist file's relative path and bytes. Both live and candidate sites share the promise for that key. Each case still builds its own declared additions and runs its own unchanged verdict assertions. `compareSites` reads the captures without mutation. The sole routes.json fixture is case 10 live, so candidate capture modes stay unchanged and URL-mode results cannot collide with dist-mode keys. Gate cases retain the same fetch wrapper and sequential execution. D3's join-prep exclusion and the shared browser's lifetime/context isolation are preserved.

Independently counted the actual fixture keys: 58 capture calls, 43 distinct sites, duplicate groups of 14 and 3. This removes 15 captures. The counter's red log shows precisely those repeated groups before reuse; its green proof includes the whole gate loop, rather than running the counter alone.

## Criteria and verification

1. Behavior coverage preserved. Independently compared passing test names in the base/head lane logs: all 360 original names remain, and the only added name is the capture-count test. The diff removes no case and changes no verdict expectation. The report maps the affected gate behaviors to their existing cases.
2. Repeated identical captures removed. Red: `implementation/check-gate-red-1791979330562-4144813.log`, 31 pass / 1 fail, with counts 14 and 3. Green lane: `implementation/check-cfwd-head-1791980889546-2516298.log`, 361 pass / 0 fail. Reported base/head lane times are 222.5/190.0 s and gate times 140.4/107.8 s, on `287d22b1d`/`c71e694c0`, with recorded load start/end 6.1/16.1 and 11.1/5.4. Timing improvement is indicative because load differed. The capture-count reduction is deterministic.
3. Current required check passes. Main removed test_changed and changed the leaf check to full verify. Accepted `implementation/check-verify-1791989162078-2055504.log`: locked install, own-modules guard and `bun run framework:verify` on a fresh checkout of this exact head. The log identifies base/head, reports fast exit 0 in 203.8 s, and includes the current 361-case deploy lane and green capture-count test. Authoritative `check_end` for run `aa8c0ba9-34e0-471e-937d-35612a88440b` records exit 0 and 690.497 s. Full verify includes cheap and the entire core lane set, preserving the breadth required by the earlier planned checks. No old red/comparison record is used as a waiver.

Computed `git range-diff 287d22b1d..c71e694c0 1394befa2..HEAD`: both implementation commits compare equal. Current full verify is after the final rebase and proves the unchanged feature against refreshed helpers/config. No test or required runner was skipped or filtered. No rerun was needed for unchanged code with complete current evidence. Worktree clean and `git diff --check` passes. No code edits or commits.

Requesting merge with slot A verdict ready. Actual phase result follows below.

Phase result: `env -u TMPDIR akrogon phase deploy-test-setup merge --slot A --verdict ready` exited 0 and returned `moved merge`.
