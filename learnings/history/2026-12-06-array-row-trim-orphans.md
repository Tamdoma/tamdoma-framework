# Array-row trim orphans

## Case

2026-12-06, deploy-trim-area: a custom brace-matching trim tool removed `test.each` array rows and whole array entries by cutting spans it had extracted with a regex tuned for `test(` invocations. Where an entire `test.each` invocation was meant to go, the extraction sometimes cut only part of the statement, leaving the callback body behind as a parenthesized comma-expression fragment. The file still parsed, every bun-test run was green, and 16 orphaned dead bodies sat in six files — the cases they held never ran again. The corruption was invisible to green test runs; only a structural scan for `^\s*\(\s*['"]` orphan openers plus duplicated describe blocks found it.

## Evidence

deploy-trim-area repair commit `7be24fe431` (rebased): six files rebuilt from base — deploy-core, upload-worker, wrangler-replay (workers), formspark-domain/provision/update — with 252 insertions restoring correct `test.each` structure. Before the rebuild, `bun test` reported 128 pass 0 fail over files containing dead comma-expression fragments, duplicated describe blocks and interleaved test bodies.

## Learning

Never trim `test.each` arrays with span-cutting tools that don't parse the invocation shape. An array-level trim must edit the array literal rows in place or remove the entire invocation including `test.each([` through `])(`, and every bulk trim of any kind must end with a structural scan (orphaned parenthesized string invocations, duplicated describe blocks) plus a per-file test-count comparison against the expected removal count, because green runs cannot see dead code.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/1062
