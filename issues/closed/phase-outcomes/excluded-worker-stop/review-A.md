# Review A: excluded-worker-stop (check.review)

Base: `af72f4f4e746dfa52c9b81c1da2358737ad86911`.
Reviewed head: `c2066852e0eba594b01205d9846029ef10ba53aa`.
Mode: blind initial review; no peer review read.

Scope checked: full diff base...HEAD (27 files), plan decisions D1-D8,
all eight done-criteria, design exclusions, report evidence, live
contracts. No AREA.md in the diff. One modified test file carries a
`Test-Change:` trailer (B judges trailers). All other test files are new.
No existing assertion, fixture, or recorded output changed except the
required stage-7 stand-in deletion. No documented behavior changed except
the halt.md retirement sentence, which matches the implemented behavior.

Verification reruns by A (specific concern): checksums of every touched
pinned hook file recomputed — all current; id-less deadlock probe below
with real functions (no lane mutation, scratch under $TMPDIR, cleaned up).

## Fix

### F1: id-less retired dispatches block close with no supported recovery

- Realistic source: `posttool-skill.ts` binds `agent_id`/`task_id` only
  on a forked receipt, and explicitly leaves records unbound on a
  lease-refused bind; a failed fork yields no receipt at all. Any of
  these leaves an admitted dispatch for variant C with no id.
- Trace (real code, scratch root): `openDeclaredOutputWindow` with no
  bind, then select B retiring C. `pendingRefusals` returns
  `unconfirmed-termination .../run-c.json (task unknown)`, and
  `stop-excluded-worker.ts` refuses both the window key and any task id
  with `STOP_EXCLUDED_UNKNOWN_TASK` (exit 1).
- Consequence today: `advance-phase` close is refused permanently. The
  record is a current-phase blueprint record, which `pruneSkillDispatches`
  exempts from TTL, and the phase can never advance past it because
  advancing requires the refused close. The only recovery is hand-editing
  hook state.
- Hits: criterion 3 (the new close guard deadlocks instead of guarding)
  and the leaf's own new surface.
- Expected repair: the stop CLI falls back to `resolveDispatchByWindowKey`
  when the task-id lookup misses, then runs the same confirm-and-record
  flow (stillness stays the safety gate: a truly running orphan still
  refuses). For an id-less running dispatch the instruction must not name
  a TaskStop id that does not exist. Add a test seeding an id-less
  retired dispatch: close refused, CLI confirms by window key, close
  allowed.

## Nits

### N1: fresh file reads on write and signal hot paths

- Concern: `validateWritePath` reads and parses workspace state.md on
  every admitted forked write, and the signal setters plus
  `pendingRefusals` parse handoff files inside the state lock.
- Deferred because: small local files, full suite green, no measured
  impact; the codebase already reads state.md inside `withProgression`.
- Promote if a write-path benchmark attributes >50 ms to these reads;
  the fix would be an mtime-keyed cache, not removing the checks.

## Tests vs criteria

Every done-criterion has a catching test at a real boundary (real CLI and
hook spawns, real state mutations, one 6-iteration race, one live
harness run with a recorded replay). No test mocks the unit under test.
Fail-before was shown per unit and each deliberate break turned its test
red (report). No duplicate or false expectations found; stages 1-4 and
the 5/6/8 stand-ins are untouched.

## Verdict

`fix` — one Fix (F1), one Nit (N1).
