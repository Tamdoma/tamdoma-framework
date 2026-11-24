# Cleared abandoned capture: final-selftest run c7fb4a71

The `akrogon run-check --name final-selftest -- bun run hooks:selftest`
invocation hit the 120 s shell timeout before run-check could print its
`check` line, leaving the capture pair abandoned. The suite is a local bun
test run; it spawns no paid or live resources, needs no discovery or
cleanup, and `env_names` is empty. Read the pair: the out/err logs show
only the bun selftest starting (per-file suite headers). The run was
re-executed as `final-selftest2` and passed
(`check final-selftest2: 0 .../check-final-selftest2-1795356472972-4098987.log`).
