# Merge verify comparison

Attempt: 37ddc822-7d86-45ca-a09d-976e15eab2f3
Base: bd562668dea904aad6bb1f9124801dcd6b7334a3
Head: 9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3
Cwd: /home/ivan/.akrogon/worktrees/framework/step-commit-baseline
Scope: full configured verify check, including all framework:verify stages.
Material: frozen install, ownership guard, real git and local browser fixtures.
First run: complete, exit 1; log implementation/merge-B-37ddc822-verify.log.
Failing unit: test:playback-probe / .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts / pause persistence observes the page re-entry callback inside the window. Browser callback did not resume inside its timed window (paused=true, resumed=false). No touched playback/browser files or plausible step-commit cause: the test injects a page timer/callback, not skill admission/completion or git machinery. Other [FAIL] lines are expected negative-fixture output in passing stages.
Retry: pending; exact same command/args and full scope, only one retry. No base run unless this retry is red.

Exact command argv:
["akrogon", "run-check", "--name", "verify", "--", "sh", "-c", "flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify'"]

Retry complete: exit 0, full command passed. Disposition: inconsistent.
Same worktree and head; frozen install and ownership guard; complete full verify scope with real git and local browser fixtures. First exit 1; one identical-command retry exit 0. Failing unit: test:playback-probe / .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts / pause persistence observes the page re-entry callback inside the window. First: fail (/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/step-commit-ownership/step-commit-baseline/implementation/merge-B-37ddc822-verify.log:12013), resumed=false. Retry: pass (/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-lifecycle/step-commit-ownership/step-commit-baseline/implementation/merge-B-37ddc822-retry.log), entire verify exit 0. No touched playback source or fixture in stack diff and no plausible leaf cause. No base run or known-red claim; units[] is empty because this inconsistent record introduces no known-red units.
