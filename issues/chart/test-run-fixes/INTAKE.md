# Intake: test-run-fixes

## Scope

Destination: framework (registered). Grouped by A at open 2026-11-19 from the 19 seeds pulled that no chart or leaf held: #723, #740. Scope is settled by the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#723
- GitHub: Tamdoma/tamdoma-framework#740
- Operator: door message 2026-11-19 (A's terminal t1xr)

## Source: Tamdoma/tamdoma-framework#723

# bun test commands written with a bare path (no ./ prefix) run no tests: bun reads the path as a name filter

Source: Tamdoma/tamdoma-framework#723
URL: https://github.com/Tamdoma/tamdoma-framework/issues/723

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md

Unverified intake.

## Observation

A lifecycle worker brief told the worker to run `bun test .claude/hooks/tests/blueprint-phase-split.test.ts`. The path has no `./` prefix, so bun treated it as a test-name filter, found no test and exited 1. The same file run as `bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts` passed 8 tests.

This is the second recorded case. In the first, on 2026-09-13, `bun test .claude/hooks/tests/validate-handoff-schema.test.ts` matched nothing and the run exited green, so it passed with no test run.

## Location

`bun test` commands written into lifecycle briefs, plans and proof commands. This case was the leaf `mockup-content-closes`, worker brief-3, on 2026-11-19. The lesson is `learnings/LESSONS.md:61`.

## Reproduction

Run `bun test .claude/hooks/tests/blueprint-phase-split.test.ts` from the repo root. No test runs: this case exited 1, and the earlier case exited 0. Running the same path with a `./` prefix runs the file. It happens every time.

Logs: `issues/open/mockup-content-evidence/mockup-content-closes/implementation/check-u3-blueprint-split-1795064328687-3882997.log` (bare path, exit 1) and `check-u3-blueprint-split-1795064335230-3884155.log` (`./` prefix, 8 pass).

## Expected behavior

A `bun test` command that names a test file runs that file.

## Urgency

When the bare-path run exits 1, it fails loudly and costs one rerun. When it exits 0, the check passes with no test run, so a proof can look green without proving anything. The workaround is to prefix the path with `./`.

## Suspected cause

The cause is how bun reads arguments: a `bun test` argument that does not start with `./` or `/` is matched against test names, not used as a file path. Authors writing commands into briefs and plans use repo-relative paths without `./`, and nothing checks those commands for the bare-path pattern. A fixed pattern check could detect it.

View: agent.

Files read: `learnings/LESSONS.md:61` and `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md`.

Not inspected: whether the current bun version exits 0 or 1 for a filter with no match in every setup. The two cases differ (0 in September, 1 now).

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, for "bun test prefix" (limit 8) and "dot-slash name filter" (limit 6), plus the filing account's reports from the last two days (limit 30).

## Source: Tamdoma/tamdoma-framework#740

# foundation-split-acceptance 'each split check is accepted only by its own empty-envelope run' failed once in a full hooks:verify run and passed alone and on rerun

Source: Tamdoma/tamdoma-framework#740
URL: https://github.com/Tamdoma/tamdoma-framework/issues/740

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

On 2026-11-19, the first of two `bun run hooks:verify` runs exited 1 with one failure in `hooks:selftest` (5,496 pass, 1 fail):

```
(fail) each split check is accepted only by its own empty-envelope run, in sequence [395.88ms]
error: pretool refused: ... [tamdoma][BLOCK][phase-sequence] Skipped phases in blueprint sequence blueprint=test-foundation-split attempted=development-foundation-component-verify expected=development-foundation-data-verify skipped=1
[tamdoma][ERROR][block-ledger-write-failed] path=unresolved error=git rev-parse exited 128: fatal: not a git repository (or any parent up to mount point /)
      at completeDispatch (.claude/hooks/tests/foundation-split-acceptance.test.ts:365:86)
      at <anonymous> (.claude/hooks/tests/foundation-split-acceptance.test.ts:453:24)
```

Then:
- `bun test ./.claude/hooks/tests/foundation-split-acceptance.test.ts` alone: 4 pass, 0 fail.
- A second full `bun run hooks:verify` with no changes in between: exit 0, 5,497 pass, 0 fail.

## Location

`.claude/hooks/tests/foundation-split-acceptance.test.ts` lines 360-365 and 453, run inside `hooks:selftest`.

## Reproduction

Run `bun run hooks:verify` in full. It failed 1 of 2 runs, and passed 1 of 1 when run alone.

## Expected behavior

The test gives the same result in the full suite and alone.

## Urgency

Low to medium. A spurious red in `hooks:verify` costs a rerun of about 5 minutes and can hide a real failure.

## Suspected cause

No supported hypothesis. The failing run's previous phase for the test blueprint was not recorded (phase-sequence expected `development-foundation-data-verify`). That fits shared state between tests: a process-wide env or cwd, or the ledger, set by another test. Evidence needed next: run the selftest with a fixed test order, or seed, several times and log which test ran before the failure.

Whose view: agent.

Files read: the hooks:verify output for both runs.

Not inspected: the test file body beyond the stack lines, and the test-order settings for `hooks:selftest`.

Related reports: Tamdoma/tamdoma-framework#705 (closed). It covered a late cleanup resetting process-wide env under the next test, which is a similar cross-test leak but in a different test. Searched Tamdoma/tamdoma-framework, all states: "foundation-split-acceptance" (limit 6) and the filer's reports since 2026-11-17 (limit 40).

## Source: operator door message 2026-11-19 (A's terminal t1xr, /chart-issues args)

I just pulled 30 issues. Many of them were decided by inside of the project that's consuming the framework. Use slot b consultant (fable 5.2 medium effort) and slot c consultant (agy neon high) as helpers. Consolidate all issues and chart them out. Notify w-framework watcher agent after every chart is handed off so it can start akrogon next. Full autopilot mode even with signposts. Make sure teh slot A in the lifecycle is Claude Opus 5.5 on medium effort. Go.

## Agent findings

Seed summaries (A's Explore pass, 2026-11-19) are not attributed to reporters; the map records inspected evidence.
