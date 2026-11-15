# Interrupted verification capture cleared

Read both `capture-verify-c30663c7-bce6-4c7c-a0b5-5bf71ba23345-{out,err}.log` through `akrogon log`. The run ended with SIGTERM during `framework:verify:core` after 340.7 seconds, without a completed receipt. It is incomplete evidence, not a passing or known-red run.

`readiness.yaml` has no grants or retained resources. This was the configured local merge suite, with local fixture paths under its run root. No external-resource cleanup identity or grant applies.

Discovery: `check interrupted-verify-discovery: 1 implementation/check-interrupted-verify-discovery-1794611221615-370236.log` found the shared leaf temporary parent still present, with no matching processes. That parent also serves later runs and is not this run's cleanup target.

Absence read as local UID 1000: `check interrupted-verify-absence: 0 implementation/check-interrupted-verify-absence-1794611245425-371534.log`, read back through `akrogon log`, proves the exact run root `/var/tmp/akr-1000/6855/1de0019f/run-xolWFF`, its logged browser alias `/tmp/bsr-xdg-TxCIA7`, and disposable checkout `/home/ivan/.akrogon/worktrees/framework/verify-2c0fb889-1da8-4b98-b9b0-64217370b8fe` are absent, including symlinks. No process command or working directory points to these targets. No deletion was needed. No leftovers or retained resources remain for this run. The original capture pair is preserved.
