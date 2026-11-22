# Slot B review

Base `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50`  
Reviewed head `f3937b5c511bfa944a877f1744da555f29cf3822`  
Verdict `ready`

The diff changes only the deadline test file. The pinned Astro 7.3.3 CLI takes its foreground startup path for the launcher’s command with `ASTRO_DEV_BACKGROUND=1`. The launcher starts it inside the fixture directory in a detached process group, then kills the group before rejecting. The fixture delays exporting its config for 31 s, so the immediate process scan covers the surviving server that could have listened after the old sleep. No documented behavior changed. Checked the EmDash runtime guide, kit README, and kit quick reference.

## Criteria and checks

- **C1.** The planned removal of `await stopChild()` made the updated test fail at the config cleanup assertion. With cleanup restored, the test passed. I also delayed only the group kill until test exit in a scratch copy while preserving config cleanup. The same filtered test reached the process assertion and failed with two live fixture PIDs. Both PIDs were gone after the run and the scratch directory was removed. The first scratch invocation failed to select the test because the file argument lacked `./`. The corrected invocation ran the intended case. Logs: `check impl-c1-test2-red: 1 implementation/check-impl-c1-test2-red-1795287633710-389323.log`, `check impl-c1-test2-green: 0 implementation/check-impl-c1-test2-green-1795287646871-401137.log`, `check review-b-process-scan-red-retry: 1 implementation/check-review-b-process-scan-red-retry-1795288280667-995767.log`. The surviving test still checks rejection details, the deadline, config cleanup and process absence.
- **C2.** The cap-crossing case still awaits the 31,000 ms fixture delay and reaches a real HTTP origin. The filtered case passed in 58.61 s, and it passed in the final full EmDash kit run. Log: `check impl-c2-test1: 0 implementation/check-impl-c2-test1-1795287707336-409315.log`.
- **C3.** The checked export is the launcher’s default parameter value. Changing it to 60,000 made the check fail, and the final EmDash kit run passed the case. Logs: `check plan-c3-default-red: 1 implementation/check-plan-c3-default-red-1795287163362-3815781.log`, `check plan-c3-default-green: 0 implementation/check-plan-c3-default-green-1795287166504-3830717.log`.
- **C4.** The changed test went from 48.27 s to 7.09 s in solo runs. The planned `bun run test:emdash-kit` ran all 145 tests successfully in both solo suite runs, with Bun totals of 298.71 s before and 352.70 s after. Q6 gates the changed test’s time. Logs: `implementation/check-impl-c4-test2-before-1795287313771-4062433.log`, `implementation/check-impl-c4-test2-after-1795287719906-436084.log`, `implementation/check-impl-c4-script-before-1795287614566-4102598.log`, `implementation/check-impl-c4-script-after-1795288074107-445679.log`.
- The current-head `akrogon verify` receipt `21b5806f-23f3-4bec-a388-0532020d14d3` records `cheap` exit 0. The final suite used the existing package runner after the last test change. The diff changes no runner or fixture. The leaf has no grants, and its kept results reconcile with `issues/timings.jsonl`.

## Test-Change trailers

Both trailers name the exact existing test path matched by `src/test-files.ts`.

- `f28003ca5200ba6828b3ede12d879ce1a0f3fe61` — `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts adds the default-value check criterion 3 requires where the test injects a short bound in place of the shipped deadline`. The added case checks the shipped value as required by the plan and design.
- `f3937b5c511bfa944a877f1744da555f29cf3822` — `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts removes the post-scan sleep and accepts() probe per the emdash-dev-waits brief; the kept processesIn assertion still proves absence, shown red once against the missing deadline kill`. The brief names both removals and requires the scan to retain the absence proof. The scratch run exercised that assertion directly.
