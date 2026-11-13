# Brief: library-tests-wired

## What

Name the 11 `*.test.ts` files directly under `.claude/skills/_shared/libraries/` that no package.json script runs (build-record, chrome-copy, homepage-design, page-measure, page-measure-full-id, page-measure-lifecycle, page-measure-runtime, satellite-review-records, satellite-site-capture, static-http, tree-hash) as `./`-prefixed operands of the existing `bun test --isolate` call in the `test:audit-satellite-network` script, which `framework:verify:core` runs at merge. Change the three reads of the machine-wide `/tmp` in `page-measure-runtime.test.ts` so its leak checks judge only what the test's own child processes created.

## Why

Those 11 files run in no script, so a change can break them unseen (learnings/LESSONS.md, 2026-11-12, sibling test no configured check runs). New test files are already caught by the never-wired guard in `hooks:selftest`; these 11 predate it. `page-measure-runtime.test.ts` compares the whole machine's `/tmp` before and after, so any other page-measure run at the same moment fails it, and at merge other browser suites always run beside it.

## Done-criteria

1. `bun run test:audit-satellite-network` runs every top-level test file of the shared libraries folder that no other package.json script runs, alongside the audit skill's own tests, and goes red when any one of the added files has a failing assertion.
2. Each top-level test file of the shared libraries folder is run by exactly one package.json script, and the script-coverage guard in `hooks:selftest` counts the added files as run, reporting nothing orphaned or unwired.
3. The shared libraries' browser runtime tests pass while another process creates and removes `page-measure-*` entries in `/tmp` during their run, and still fail when their own child leaves its runtime link or real folder behind after a close, after an XDG_RUNTIME_DIR refusal or after a throw between runtime mint and browser return, and when a launch mints its real folder under `/tmp` instead of the child's TMPDIR.
