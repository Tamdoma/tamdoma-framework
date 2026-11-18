# Review B: build-origin-recovery

Date: 2026-11-18
Phase: check.review
Base: `d5f0d61912e57cb0bae0419b0f3802f0bcc23345`
Reviewed head: `36f9bb77abeb42644bb236db58e2c31c30a58fec`
Verdict: **ready**

## Findings

No Fixes, Nits, unresolved questions or operator actions.

The full three-file diff meets the brief and locked design. The production
change is confined to the null-record branch. The existing reader returns
null for absent, unreadable or malformed JSON, so those inputs reach the
repair message. The stale timestamp branch and shared refusal helper are
unchanged. The message names the record, integration, repair section, step
and rebuild without adding an installer or changing gate execution.

## Verification evidence

- E1: C1 and the cited repair section were red with the old product, then
  green with the implementation. Read back with `akrogon log`:
  `check plan-red-tests: 1 implementation/check-plan-red-tests-1794993552768-3411565.log`
  (39 pass, 2 fail) and
  `check impl-criteria: 0 implementation/check-impl-criteria-1794995987431-577373.log`
  (41 pass, 0 fail). The assertions observe recorded gate output and verify
  the refused script did not launch. They check required references rather
  than copying the full refusal sentence.
- E2: C2's deliberate stale-branch repair-text leak is visible in
  `check plan-break-stale: 1 implementation/check-plan-break-stale-1794993570316-3416097.log`.
  C3's deliberate `>=` freshness break is visible in
  `check plan-break-window: 1 implementation/check-plan-break-window-1794995889064-452494.log`.
  The latter log shows equal `built_at` and `opened_at` being refused. Both
  cases pass in E1's implementation run. C3 invokes the actual integration's
  config/build hooks, reads its published record, launches the real gate
  runner and checks the script's resolved argv and recorded build root.
- E3: Read back
  `check impl-sibling: 0 implementation/check-impl-sibling-1794995991958-579799.log`
  (38 pass, 0 fail across the three route-binding files) and
  `check impl-typecheck: 0 implementation/check-impl-typecheck-1794996006198-582270.log`.
  Verify receipt `55a6c25b-65aa-4e0c-9062-444debd038d4` records this reviewed
  head and base, completed with status 0 and configured `cheap` exit 0:
  `check cheap: 0 implementation/check-cheap-1794996048317-603939.log`.
  The configured cheap command does not include the full hook selftest
  suite, despite the report's parenthetical description. The separate
  planned criterion run supplies the hook evidence required here.

The report uses the planned `bun test --isolate` command, with no skipped,
filtered or disabled criterion. The test file's latest change precedes its
green proof. No helper, fixture, runner configuration or dependency change
in the leaf invalidates that proof. The `>=` correction describes the
temporary deliberate break, not a replacement proof command, and its log
supports the reported result. No rerun was needed on this unchanged diff.

The earlier 5ms planning load failure in
`implementation/check-plan-red-tests-1794993545992-3410080.log` was missing
`js-yaml`, not criterion evidence. The subsequent complete red and green
runs above establish the outcomes. No unresolved configured red check or
known-red judgment is being accepted.

## Documentation and contracts

Opened `docs/reference-index.md`, its hooks/skills area entries,
`kit/README.md` and the unchanged `subroutines/phases/post-build-gate.md`.
The changed repair section correctly names the gate refusal. Its step 3
matches the real config template's `createRequire` binding and integrations
entry. Its step 4 fields match the actual `pattern-build-origin.cjs` record,
including `format`, `trailing_slash` and `csp`. The hook uses Node built-ins
and writes both documented files at build completion. The unchanged gate
documentation still correctly describes missing/unparseable/stale refusal.
No AREA.md or index pointer changed in this diff.

The plan's cited cache/reset, cwd/env, artifact-location, trailer and
prose-assertion lessons were checked against their history evidence. The
fixture changes cwd and resets both caches, restores the root variables
through the existing cleanup helper, and deletes its temporary root. Review
artifacts stay in the registered checkout. No lesson line was removed.

## Test-Change trailers

`src/test-files.ts` in the installed akrogon source classifies the modified
`.claude/hooks/tests/verification-gates.test.ts` as a test file. The sole
trailer in base..HEAD is on `4e251a6002c76074b139b0fb9c444c7b2745231f`:

```text
Test-Change: .claude/hooks/tests/verification-gates.test.ts — four cases added for the GATE_DIST_ROOT_FOREIGN_BUILD refusal: missing record names the repair (red at head), stale record names no install step (break-verified), pattern-build-origin astro:build:done record inside the window binds dist_root (break-verified), kit repair section names the refusal and fields (red at head)
```

The trailer matches the four added cases and their brief/design sources.
No prior assertion, fixture or expected output was changed or deleted.

## Live-operation audit

No paid, credentialed or live mutation operation is planned or recorded.
The leaf's local check logs and `issues/timings.jsonl` identify local fixture
proofs and the configured verification. There is no covered-launch count,
grant overrun or resource cleanup obligation to resolve. Review launched no
covered operation and changed no code.
