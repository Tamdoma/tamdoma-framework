# Brief: playback-to-core

## What
The real-browser playback proof moves from hooks:selftest into framework:verify:core, as its own package.json script with a typecheck home. A browser that does not launch makes that proof fail with a reason naming the launch failure. Today `.claude/skills/_shared/libraries/page-measure.mjs:349,:355` call `process.exit(3)` and kill the whole test process. (B,C)

## Why
It is the only real-browser test in the 180 s fast lane that every leaf check runs, and it flaked there under load. A browser launch failure today ends the process, so its server and scratch are left behind and no reason reaches the report. Consumes probe-waits: the probe waits on state and has its new result shape before it moves into parallel core and gets a declaration.

## Done-criteria
1. hooks:selftest no longer launches a browser.
2. The playback proof runs once per core run, as its own member, and passes on the leaf head.
3. With the browser binary unavailable, the playback proof fails with a reason naming the binary and the launch error, the test process exits normally reporting that failure, and its server and scratch are cleaned up. (B)
4. The playback proof and the playback probe library it imports are type-checked by the repo's cheap checks. (C)
