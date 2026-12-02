# bun test file-scoped runs share one process; file order changes results

## Case

batch-lane-module check.review (2026-09-26). Running a subset of hook tests
without `--isolate` (`bun test ./.claude/hooks/tests/a.test.ts
./.claude/hooks/tests/b.test.ts`) executes all selected files in one bun
process in argument order. `write-lane-reachability.test.ts`'s
`malformed skill frontmatter cannot grant a log lane` failed when
`batch-scripts.test.ts` preceded it in the same run and passed when it ran
first or alone. Reproduced identically on the base commit, so the leak is a
pre-existing module-scope cache in the tested code, not the reviewed diff.

## Evidence

- `bun test ./batch-scripts ./write-lane-reachability`: 1 fail.
- `bun test ./write-lane-reachability ./batch-scripts`: all pass.
- Same pair at base `e12399723`: 1 fail in the same test.

## Learning

A green `bun test` on a file subset does not imply the same subset passes in
a different order or fails for the diff under review. When a failure appears
only in one ordering, reproduce it against the base before attributing it to
the change, and treat `bun run hooks:selftest` (`--isolate`) as the
authoritative signal — the per-file subprocess isolation is exactly what
makes the suite immune to module-scope state leaks.

## Case 2026-11-25 (contact-forms-take-a-message, plan.synthesis)

One `bun test` over `dev-render-satellite/test/`, `page-records-e2e.test.ts`, `appended-page-records-e2e.test.ts` and `site-design.test.ts` failed 14 tests in a few milliseconds each with `ENOENT: process.cwd failed ... uv_cwd` (a temp root removed under the shared process). The same file set under `bun test --isolate` passed 395 of 395. Logs: `issues/open/contact-forms-take-a-message/contact-forms-take-a-message/implementation/check-plan-draft-consumers-*.log` (first run red, second green).

Report: https://github.com/Tamdoma/tamdoma-framework/issues/988
