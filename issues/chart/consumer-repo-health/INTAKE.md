# Intake: consumer-repo-health

## Scope
Consumer verification stops failing on old markerless relay files without deleting consumer-owned files, and the hook-test runs reliably on consumer hosts.

Two independent forks. Territory code M16 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#132
- GitHub: Tamdoma/tamdoma-framework#133
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#132
# hooks:verify is permanently red after the relay-to-connector retirement: the updater never removes retired relay paths and the new policy rule fails closed on them

Source: Tamdoma/tamdoma-framework#132
URL: https://github.com/Tamdoma/tamdoma-framework/issues/132

Unverified intake.

## Observation
`bun run hooks:verify` is permanently red on a consumer after the relay-to-connector browser retirement, because the snapshot updater never removes the retired relay-era files and the new policy rule fails closed on them.

Consumer `doctor-lanna` updated to release `672f4ff37ac5609ca5c88cad311471a034a7631e`. The update itself is a clean no-op (`bun run framework:update --check` exits 0, no `write:`/`remove:` operations). `bun run hooks:typecheck` exits 0. `bun run hooks:verify` exits 1:

```
(fail) repo tree has zero default-browser-policy violations
expected zero violations; got [
 {"filePath":".claude/docs/browser-automation.md","lineNumber":98,
  "lineContent":".claude/services/browser-automation/tamdoma-relay/",
  "expectedReplacement":"Use connectors/browser-automation instead of the relay-era .claude/services/browser-automation path."},
 ... lines 108, 119, 306, same rule
]
```

The mechanism is the interaction of two shipped behaviours that pull in opposite directions:

- `.claude/docs/browser-automation.md` and `.claude/services/browser-automation/**` (29 tracked files) exist only at the consumer's HEAD. Upstream deleted them when browser automation became the subroutine connector `.claude/skills/_shared/subroutines/connectors/browser-automation.md`, which this release does ship.
- The updater's owned set is `(installed ∪ incoming) ∩ (HEAD ∪ incoming)` minus protected. Running markerless, `installed` is null, so owned reduces to `incoming`. A path that exists only at HEAD and was never in a release is not owned and is deliberately left alone — which is the behaviour #45 and #66 asked for.
- `scanDefaultBrowserPolicy` (`.claude/hooks/infrastructure/default-browser-policy.ts`) scans `.claude/docs/` among its roots and fails closed on `RELAY_PATH_PATTERN` (`browser-policy.ts:665-670`).

So the release ships a fail-closed rule against paths it also guarantees it will not clean up. `git diff --stat HEAD tamdomasource/release -- .claude/` on this consumer shows exactly these 30 paths and nothing else, i.e. the retired relay tree is the whole remaining delta.

Note the rule's precision is fine — only the doc trips it; `.claude/services/` is not a scan root, so the 29 service files are inert. The problem is that nothing tells the operator the doc must go, and nothing removes it.

## Location
`bun run hooks:verify` → `hooks:selftest` → `.claude/hooks/tests/default-browser-policy.test.ts` ("repo tree has zero default-browser-policy violations"). Rule: `.claude/hooks/infrastructure/browser-policy.ts` `classifyStaticBrowserText` / `RELAY_PATH_PATTERN` (:665). Scan roots: `.claude/hooks/infrastructure/default-browser-policy.ts` `scanDefaultBrowserPolicy` (:380-392). Updater ownership: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (owned-set computation, D1).

## Reproduction
1. On a consumer whose HEAD still carries the relay-era `.claude/docs/browser-automation.md` (any consumer that installed before the connector cutover), update to release `672f4ff37`.
2. `bun run framework:update --check` → exit 0, nothing to write.
3. `bun run hooks:verify` → exit 1 on the default-browser-policy test, naming `.claude/docs/browser-automation.md` lines 98, 108, 119, 306.

Frequency: every run, for every consumer that pre-dates the connector cutover. Reproduced on `doctor-lanna` at `672f4ff37`.

## Expected behavior
A release that retires a subsystem and adds a fail-closed rule against its paths should also retire the consumer's copies of those paths, or document the removal as part of the update. Options named for context, not as a recommendation: a release-carried removal list the updater applies to retired framework paths; or the policy rule limited to paths the current release actually ships; or a one-line transition note in `.claude/docs/commands.md` alongside the retired-skill list, so the operator knows to delete the relay doc and service tree.

The general shape is worth deciding once: #45 and #66 established that the updater must not delete HEAD-only paths, which means retired framework files accumulate in consumers forever. Any future fail-closed rule written against a retired path reproduces this failure.

## Urgency
`hooks:verify` is the framework's own gate and is wired as `merge_checks.verify` in `issues/config.yaml`, so it is red on an otherwise fully-updated consumer, and the red is unrelated to anything the consumer did. It is not obvious from the failure that the fix is "delete files upstream already deleted".

Workaround: `git rm -r .claude/docs/browser-automation.md .claude/services/browser-automation` once the operator confirms nothing local still depends on the relay. The policy scanner's ```historical / ```deprecated fenced-block escape would also silence it, but that preserves documentation for a subsystem the framework no longer supports.

## Source: Tamdoma/tamdoma-framework#133
# write-lane-reachability: 36-spawn test exceeds Bun's default 5s per-test timeout and misreports the timeout as a Bash-policy miss

Source: Tamdoma/tamdoma-framework#133
URL: https://github.com/Tamdoma/tamdoma-framework/issues/133

Unverified intake.

## Observation
One test in `write-lane-reachability.test.ts` spawns 36 `bun` subprocesses serially inside Bun's default 5000 ms per-test timeout, so it fails by timeout on ordinary hardware. The reported failure names whichever command was in flight when the clock ran out, which points at the Bash mutation classifier rather than at the timeout.

Test: `spawned Bash hook blocks compact, option-addressed, path-qualified, assignment-prefixed, multi-target, and node-e bypasses` (`.claude/hooks/tests/write-lane-reachability.test.ts:865`). Its loop (:891-904) runs, per command:

```js
spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], { ... })
```

36 commands, each a cold `bun` start that loads the hook bundle. Measured on the affected machine: 147 ms per spawn averaged over 10 runs, so about 5.3 s for the loop against a 5000 ms budget.

The failure is deterministic but the *named command changes every run*, which is the tell:

```
run 1: error: Expected spawned Bash hook to block: sh -cx "printf x > .spec/.../foo.md"
run 2: error: Expected spawned Bash hook to block: bash -c "printf x > .spec/.../foo.md"
run 3: error: Expected spawned Bash hook to block: sh -c "printf x > .spec/.../foo.md"
(fail) ... [5001-5003 ms]
  ^ this test timed out after 5000ms
```

Each run gets a different distance through the list before the budget expires. The assertion message reads as a policy hole in `spec-bash-write-unresolved` coverage; the three bare `sh -c` / `bash -c` / `sh -cx` cases are simply the ones near the end of the list.

Run in isolation the file is 39 pass / 1 fail; the same single test is the second of the two failures in a full `bun run hooks:selftest` (2194 pass / 2 fail / 2196 tests across 146 files, 183 s).

Related in shape but not in cause: #113 (deploy-core gate-wiring tests hang to the 300 s timeout under load).

## Location
`.claude/hooks/tests/write-lane-reachability.test.ts:865` (test) and :891-904 (the 36-spawn loop). Surfaces through `bun run hooks:selftest` and therefore `bun run hooks:verify`. Hook under test: `.claude/hooks/pretool/pretool-bash-astro-init.ts`.

## Reproduction
```bash
bun test ./.claude/hooks/tests/write-lane-reachability.test.ts -t "spawned Bash hook blocks compact"
```

Fails every run on a machine where a cold `bun <hook>.ts` spawn averages more than roughly 110 ms (5000 / 36 ≈ 139 ms including assertion overhead). Reproduced 3 of 3 runs on Linux x64, Bun 1.4.2, at release `672f4ff37ac5609ca5c88cad311471a034a7631e`. Per-spawn cost measured with:

```bash
for i in $(seq 10); do bun .claude/hooks/pretool/pretool-bash-astro-init.ts < in.json >/dev/null 2>&1; done
# avg_ms=147
```

## Expected behavior
The test should pass on ordinary developer hardware, and should not be able to fail in a way that misreports a timeout as a policy miss. Options named for context, not as a recommendation: an explicit per-test timeout sized to the spawn count; invoking the classifier in-process instead of spawning a `bun` per command, with one or two spawned cases kept to cover the process boundary; or splitting the 36 cases across several tests. Whichever is chosen, a timeout should be distinguishable from a failed assertion in the output.

## Urgency
`bun run hooks:selftest` and `bun run hooks:verify` are red on a clean, fully-updated consumer checkout for a reason unrelated to the consumer, and `hooks:selftest` is listed under `checks:` in `issues/config.yaml`. The misleading message costs real diagnosis time: it invites a search for a Bash-policy bypass that does not exist. Faster hardware hides it, so it will read as flaky rather than as a fixed-budget problem.

Workaround: none from the consumer side. Re-running does not help; the test is deterministic on a given machine.

## Agent findings
- Doctor Lanna still red today (A). #133 measured 3.71 s vs 5 s budget here; consumer timing unmeasured (A,B).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
