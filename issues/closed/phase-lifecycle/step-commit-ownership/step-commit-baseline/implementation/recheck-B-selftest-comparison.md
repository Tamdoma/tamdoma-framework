# B whole-scope selftest retry

Command: bun run hooks:selftest
Cwd: /home/ivan/.akrogon/worktrees/framework/step-commit-baseline
Scope: entire hook test folder through configured hooks:selftest runner.
Head: 9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3
First run: A check.fix, exit 1, complete, 3721 pass / 3 fail; checkout guard also reports gained ignored entries. Preserved log: implementation/recheck-B-selftest-first.log.
Three failed units are capture-landing stop named/default evidence and record-mockup-video claude failure cleanup. Repair changes only baseline acceptance tests and an empty-root condition in step commits, with no plausible cause for those failures. A single-file retry does not prove whole-run green.
Material: same worktree/head, real git; installed frozen dependencies, ownership guard passes. This record is written before B's one whole-scope retry. No additional retry will run.
Retry: pending; output goes to implementation/recheck-B-selftest-retry.log.

Retry completed: exit 0, 3724 pass / 0 fail, checkout guard passed.

Same worktree and head, full hooks:selftest runner, real git, frozen dependencies installed and ownership guard passed. Original first-run exit 1; B whole-command retry exit 0. Per failing unit: capture-failure-mode.test.ts | capture-landing.ts --case stop keeps named failure evidence at the caller holder | first: fail (/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/step-commit-ownership/step-commit-baseline/implementation/recheck-B-selftest-first.log) | retry: pass (/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/step-commit-ownership/step-commit-baseline/implementation/recheck-B-selftest-retry.log)
capture-failure-mode.test.ts | capture-landing.ts --case stop names the default evidence root as the failure holder | first: fail (/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/step-commit-ownership/step-commit-baseline/implementation/recheck-B-selftest-first.log) | retry: pass (/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/step-commit-ownership/step-commit-baseline/implementation/recheck-B-selftest-retry.log)
driver-failure-mode.test.ts | record-mockup-video.ts: claude exit 1 removes owned scratch, the consumer link, and releases the flock | first: fail (/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/step-commit-ownership/step-commit-baseline/implementation/recheck-B-selftest-first.log) | retry: pass (/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/step-commit-ownership/step-commit-baseline/implementation/recheck-B-selftest-retry.log)
../scripts/run-with-checkout-guard.ts | checkout guard gained ignored entries | first: fail (/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/step-commit-ownership/step-commit-baseline/implementation/recheck-B-selftest-first.log) | retry: pass (/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/step-commit-ownership/step-commit-baseline/implementation/recheck-B-selftest-retry.log). All 3724 tests and the checkout guard pass on retry. No base run and no known-red/base-defect claim; units[] is empty because this inconsistent record introduces no known-red units.

Disposition: inconsistent. No base run.
