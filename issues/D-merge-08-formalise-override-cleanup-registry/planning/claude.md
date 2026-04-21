# Position

The registry should be a small keyed map of teardown closures scoped to the
`runDaemon()` closure, drained in reverse-registration order with best-effort
error handling, and nothing more. The current cleanup precedent in
`cdp-core.mjs` (lines 1141-1207) already encodes most of the right choices —
one daemon, one session, fire-and-forget drain on `shutdown()`, stderr log on
failure. What is missing is (a) the indirection that lets future override
setters hook in without patching `shutdown()`, and (b) the discipline that the
`stop` command stops duplicating cleanup the drain will already perform.

The op tranche this issue unlocks is narrower than the brief's Findings
section implies. Real override-class ops are `set_viewport`,
`emulate_device`, and `set_user_agent`. `set_cookie` / `clear_cookies` are
state, not overrides, and should ride alongside the registry change without
joining the registry. `get_performance_metrics` and
`get_accessibility_audit` are stateless one-shots and can ship here too.
`get_console_logs` is the odd one out — it needs a subscription lifecycle
(CDP event listener plus a bounded buffer plus drain-on-read semantics) that
the override registry can host via a teardown hook, but whose buffer /
eviction design deserves its own planning pass. That decision is the most
important thing this planning brief must get explicit about, and my position
is: defer `get_console_logs` to a follow-up planning issue and say so in
writing.

# Recommended Direction

## Registry shape

Inside `runDaemon()`, after `sessionId` is resolved and before
`function shutdown()`:

```js
/** @type {Map<string, () => Promise<void>>} */
const cleanups = new Map();

function registerCleanup(name, fn) { cleanups.set(name, fn); }
function unregisterCleanup(name) { cleanups.delete(name); }

async function drainCleanups() {
  const entries = Array.from(cleanups.entries()).reverse();
  cleanups.clear();
  for (const [name, fn] of entries) {
    try { await fn(); }
    catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      process.stderr.write(`Daemon: cleanup '${name}' failed: ${msg}\n`);
    }
  }
}
```

Four deliberate choices:

1. **`Map` keyed by override name, not an array of closures.** A user calling
   `set_viewport` twice should replace the teardown, not stack two copies.
   Keyed storage gives last-write-wins for free and costs nothing extra.
2. **Reverse-registration drain order (LIFO).** Matches stack-unwinding
   intuition and minimises the chance that an earlier cleanup undoes a later
   one still pending. Forward order is never better here and is sometimes
   worse.
3. **Per-entry try/catch, drain continues on failure.** Matches today's
   behaviour for `clearGeolocationOverride` and is the only sane default when
   the tab is already detaching. Stderr line must include the entry name so
   the user can tell which override failed to tear down.
4. **`Map.clear()` before iterating the snapshot.** Prevents accidental
   re-drain if a teardown itself triggers `shutdown()` again via an event.

## Integration with `shutdown()`

Replace the hard-coded branch (lines 1181-1189) with a single
`drainCleanups()` call. Keep the `Promise.resolve().then(...).finally(...)`
shape — the drain remains fire-and-forget relative to
`server.close() / cdp.close() / process.exit()`. That preserves today's
behaviour: the daemon will exit even if a CDP call hangs.

`set_geolocation` moves to:

```js
case 'set_geolocation':
  result = await setGeolocationStr(cdp, sessionId, ...);
  registerCleanup('geolocation', () =>
    cdp.send('Emulation.clearGeolocationOverride', {}, sessionId));
  break;
```

The `stop` command's explicit `await clearGeolocationOverride(...)` on line
1285 must be removed. `stop` should trigger `shutdown()`; the drain does the
rest. Today that line races against the drain's own attempt (the `alive`
guard protects against double-`shutdown()`, but not against the duplicate
CDP send), so removing it is a net simplification and a latent-bug fix.

## Op tranche to ship with the registry

In scope now:

| Op                          | Uses registry? | Teardown                                                                                  |
| --------------------------- | -------------- | ----------------------------------------------------------------------------------------- |
| `set_viewport`              | yes            | `Emulation.clearDeviceMetricsOverride`, key `'viewport'`                                  |
| `set_user_agent`            | yes            | `Network.setUserAgentOverride` with empty UA (or disable), key `'user_agent'`             |
| `emulate_device`            | yes            | composite — registers one teardown under key `'device'` that clears metrics + UA atomically |
| `set_geolocation`           | yes (migrated) | key `'geolocation'`                                                                       |
| `set_cookie`                | no             | cookies are state, not overrides; no teardown needed                                      |
| `clear_cookies`             | no             | action, no teardown                                                                       |
| `get_performance_metrics`   | no             | stateless one-shot (`Performance.getMetrics` or `Runtime.evaluate`)                       |
| `get_accessibility_audit`   | no             | stateless one-shot (`Accessibility.getFullAXTree`)                                        |

Composite rule: `emulate_device` must register a single teardown that clears
all pieces it set, under one stable key. Subsequent `set_user_agent` or
`set_viewport` calls replace their own keyed entries but do not disturb the
composite key — the net effect on drain is that all three teardowns run
(composite restores defaults, then any post-composite override clears itself).
This is acceptable because CDP override-clear calls are idempotent against
already-cleared state.

## `get_console_logs` — deferred with a named follow-up

Open planning questions that do not belong in this issue:

- Does the subscription start eagerly at daemon boot or lazily on first call?
- Ring buffer size and eviction policy (drop-oldest vs drop-newest).
- Drain-on-read vs peek-without-drain.
- Which CDP domains feed it: `Runtime.consoleAPICalled`, `Log.entryAdded`,
  `Runtime.exceptionThrown`, or all three?
- How does the buffer interact with navigation (clear on `Page.loadEventFired`
  or keep across loads)?

Recommendation: split these into a dedicated follow-up planning issue
(`issues/P-draft-09-subscription-log-buffer/` or similar) and name that issue
in this plan's `## Addendum Log` so the deferral is traceable. The
implementation plan here can note that the registry API is deliberately
subscription-compatible — a future subscription start function would
`registerCleanup('console_logs', () => detachListener())` — but does not
ship that code.

# Risks

1. **Fire-and-forget drain under slow CDP.** `shutdown()` schedules drain on
   a microtask but does not await it before `process.exit(0)`. Today this
   affects one override. With five, the probability of a CDP call
   still-in-flight at exit grows. Not a correctness regression vs today, but
   worth naming. If we want stricter guarantees, `shutdown()` can await
   drain with a bounded timeout (e.g. 2s) and then force-exit. My
   recommendation is to keep fire-and-forget and document the limit — the
   daemon exit must not hang on a dead tab.
2. **Composite teardown after piecewise override.** If a caller runs
   `emulate_device` then `set_viewport`, both keys register teardowns. On
   drain, LIFO clears viewport first, then the composite clears metrics +
   UA. That is correct for CDP but surprising if a reader expects exactly
   one "active" override per category. Document the rule.
3. **`stop` handler behavioural change.** Dropping the inline
   `clearGeolocationOverride` call from the `stop` case is a visible change.
   Behaviour stays equivalent (drain does the same work), but the
   implementation plan must explicitly call this out and the regression
   checklist must exercise "run `set_geolocation`, then `stop`, then
   re-attach — no override remains".
4. **Per-key naming collisions.** If two ops pick overlapping keys by
   accident (e.g. future `set_locale` also uses `'locale'` but so does
   `emulate_device`), last-write-wins silently drops a teardown. Pick a
   short flat namespace now and commit to one key per override type.
5. **Registry in closure vs module scope.** Module scope would allow shared
   test access but would leak across daemons in the same process. The
   daemon is one-process-per-tab today, so closure scope is correct. If
   that ever changes, the registry needs a per-session key and this
   assumption breaks quietly. Document.
6. **Scope creep into daemon infrastructure teardown.** The registry is
   for CDP-session overrides only. `server.close()`, `unlinkSync(sp)`,
   `cdp.close()`, and `process.exit()` stay hard-coded in `shutdown()` —
   they are infrastructure, not overrides, and mixing them dilutes the
   registry's contract.

# Simpler Alternative

An array of closures plus a push API:

```js
const cleanups = [];
const onShutdown = (fn) => cleanups.push(fn);
async function drainCleanups() {
  while (cleanups.length) {
    const fn = cleanups.pop();
    try { await fn(); } catch (e) { /* stderr */ }
  }
}
```

Roughly 15 lines total. Advantages: smaller, no Map, no keying. Disadvantages:
repeated `set_viewport` calls stack duplicate teardowns (harmless because
CDP clear is idempotent, but wasteful and noisy in stderr if one fails); no
way for a composite op to "own" its territory; no natural extension point
for the subscription case.

I would accept this alternative only if the final tranche really is just
two or three overrides and the subscription follow-up decides to own its
own teardown outside the registry. Given that `set_viewport`,
`set_user_agent`, `emulate_device`, and `set_geolocation` are all already
in the tranche and `get_console_logs` will plug in later, the keyed map
pays for itself immediately.

# Checklist

## Planning decisions to lock in this issue

- [ ] Registry shape: `Map<string, () => Promise<void>>` in `runDaemon()`
      closure.
- [ ] Drain order: reverse-registration (LIFO).
- [ ] Error semantics: per-entry try/catch, stderr with entry name, drain
      continues.
- [ ] Drain timing: fire-and-forget from `shutdown()` (match today); do not
      await.
- [ ] Every shutdown trigger path routes through the same `shutdown()` →
      drain sequence: `SIGINT`, `SIGTERM`, `Target.targetDestroyed`,
      `Target.detachedFromTarget`, `cdp.onClose`, idle timeout, `stop`
      command.
- [ ] `stop` command drops its inline `clearGeolocationOverride` call.
- [ ] `set_geolocation` migrates to `registerCleanup('geolocation', ...)`.
- [ ] Composite-op rule: one key per composite, single teardown clears all
      pieces.
- [ ] Key namespace: flat strings, one key per override type, documented in
      `implementation/plan.md`.
- [ ] Registry scope: CDP-session overrides only; infrastructure teardown
      (`server.close`, `cdp.close`, `unlinkSync`, `process.exit`) stays
      inline.

## Op tranche for the implementation phase

- [ ] Ship via registry: `set_viewport`, `set_user_agent`, `emulate_device`,
      migrated `set_geolocation`.
- [ ] Ship outside registry but same issue: `set_cookie`, `clear_cookies`,
      `get_performance_metrics`, `get_accessibility_audit`.
- [ ] Defer explicitly: `get_console_logs`. Record deferral in
      `## Addendum Log` with a pointer to the follow-up planning issue.

## Implementation-phase acceptance criteria (for the execution brief)

- [ ] Registry code lives in `runDaemon()` and nowhere else.
- [ ] Every new override setter calls `registerCleanup(name, fn)` only
      after the CDP set call resolves.
- [ ] `shutdown()` calls `drainCleanups()` before the existing
      infrastructure teardown.
- [ ] Drain handles double-invocation safely via `Map.clear()` before
      iteration.
- [ ] `stop` command handler no longer contains override-clear logic.
- [ ] Unit / integration tests cover: single-override drain, multi-override
      drain (LIFO order observed), failing teardown does not block drain,
      double-`shutdown()` is idempotent, `stop` command leaves no residual
      override.
- [ ] Manual verification: for each new override op, run set → kill daemon
      → re-attach → confirm no override remains server-side.
- [ ] Regression checklist: issue 07's stateless ops still behave
      identically; daemon exit time is unchanged in the no-override-
      registered case.

## Preservation constraints

- [ ] `shutdown()` must continue to complete even if drain hangs on a dead
      tab.
- [ ] Stderr logging format for cleanup failures must remain recognisable
      (prefix `Daemon: cleanup '<name>' failed:`).
- [ ] No new module-level state introduced by the registry.
- [ ] `get_console_logs` not silently folded into this issue.

## Rebuttal Addendum

Read against Codex's independent position in `planning/codex.md`. Did not
read Codex's rebuttal addendum.

### Where Codex and I already agree

Per-daemon closure scope, LIFO drain, continue-on-failure semantics,
`set_geolocation` migrated first, `get_console_logs` deferred to a separate
subscription-lifecycle planning issue, `stop` and `shutdown` converging on
one shared drain path. These are not forks; synthesis should lock them in.

### Fork 1: surface-key vs command-key — concede to Codex

My brief proposed command-shaped keys (`'viewport'`, `'user_agent'`,
`'device'`) with `emulate_device` registering a single composite teardown
under `'device'`. Codex argues the key should identify the mutated **CDP
surface** (`device_metrics`, `user_agent`, `geolocation`, etc.) and that
composed writers should register one entry **per surface they touch**.

Codex is right, and my "idempotent-clear" defence was doing real work to
cover for a weaker abstraction. Under surface-keying:

- At any moment there is exactly one active teardown per CDP surface.
- A later `set_user_agent` cleanly replaces whichever earlier writer
  (direct call or composite) last owned the UA surface.
- Drain never runs a teardown for state that is no longer active.
- Review only has to ask "is every surface a command mutates registered?"
  instead of "does the idempotency of every CDP clear hold?"

Concrete shift:

- Drop the key `'device'`. `emulate_device` registers
  `registerCleanup('device_metrics', ...)` and
  `registerCleanup('user_agent', ...)` (and any additional surface it
  actually mutates, to be enumerated).
- `set_viewport` registers only `'device_metrics'`.
- `set_user_agent` registers only `'user_agent'`.
- `set_geolocation` registers only `'geolocation'`.

This supersedes the "Composite-op rule" bullet in my checklist. Synthesis
should replace it with a "Surface-key rule" that also adopts Codex's
`{ surface, source_action, cleanup_fn, registration_sequence }` entry
shape — the `source_action` field is free operability value for
observability.

### Fork 2: `stop` failure reporting — partial concession, differentiated paths

I argued for uniform fire-and-forget drain across every shutdown trigger
on the grounds that the daemon must not hang on a dead tab. Codex argues
`stop` should await drain and return an aggregated structured failure
because that path has a live requester who wants to know whether cleanup
succeeded, while passive paths (idle timeout, `Target.targetDestroyed`,
`Target.detachedFromTarget`, `cdp.onClose`, `SIGINT`, `SIGTERM`) should
still drain, emit structured observability, and exit.

Codex has the better contract. The dead-tab risk I raised only applies to
passive paths, not to `stop`. On `stop` the tab is by definition still
reachable when the command arrived, so awaiting drain with a bounded
timeout (e.g. 2s) is safe and strictly more informative than the current
behaviour, which leaks cleanup failures only to stderr.

Merged position:

- `stop`: await `drainCleanups()` with a bounded timeout; if any entry
  failed, return `{ ok: false, error: <aggregated message>, errorJson:
  { failures: [{ surface, source_action, underlying }, ...] } }` in the
  existing handleCommand error shape; then trigger `shutdown()`.
- Passive shutdown triggers: keep drain as `Promise.resolve().then(...)
  .finally(...)`, emit per-failure `logObservable('cdp.cleanup_failed',
  { targetId, sessionId, surface, source_action, error })`, and still run
  infra teardown regardless.
- Both paths share the same drain helper; only the caller differs.

This also supersedes my "Drain timing: fire-and-forget from `shutdown()`
(match today); do not await" checklist bullet — it should split into two
bullets, one per caller class.

### Fork 3: op tranche scope — concede to the tighter slice

I bundled `set_cookie`, `clear_cookies`, `get_performance_metrics`, and
`get_accessibility_audit` into this issue on adjacency and low-risk
grounds. Codex wants them deferred because they do not depend on the
registry contract and bundling them makes it harder to review whether the
registry contract itself is correct.

Codex's review-quality argument is stronger than my delivery-velocity
argument for a contract-establishing issue. The registry is the
load-bearing design decision here; everything else is noise around it.
The stateless ops cost nothing to ship in a follow-up slice and keeping
them out shrinks the PR's reviewable surface.

Merged tranche for this issue:

- In-scope: register-based migration of `set_geolocation`; new
  registry-using ops `set_viewport`, `set_user_agent`, `emulate_device`.
- Deferred to a follow-up execution issue (with the registry already in
  place): `set_cookie`, `clear_cookies`, `get_performance_metrics`,
  `get_accessibility_audit`.
- Deferred to its own planning issue: `get_console_logs` subscription
  lifecycle.

### Fork 4: inverse-proof discipline — concede and call out a real gap

Codex requires a deterministic `clear*` or captured-baseline restore path
per surface **before** a command enters this issue. I did not impose this
and my table was loose on one item: `set_user_agent`. I wrote
"`Network.setUserAgentOverride` with empty UA (or disable)" but CDP's
`Network.setUserAgentOverride` has no documented disable path — passing
an empty string sets the UA to an empty string, it does not restore the
browser default.

Two acceptable recovery paths, both of which the implementation plan must
pick explicitly:

1. **Capture-and-restore**: before the first `set_user_agent` on a
   session, snapshot `navigator.userAgent` via `Runtime.evaluate` (or
   `Browser.getVersion`) and register the teardown as
   `Network.setUserAgentOverride` back to the captured value.
2. **Reset via `Network.disable`/`Network.enable` or equivalent CDP
   domain-reset**: cheaper but more invasive on a shared session;
   acceptable only if nothing else in the daemon depends on the Network
   domain's prior configuration.

My recommendation: option 1. Option 2 risks surprising other override
ops that arrive later. Either way this must be proven in the
implementation brief, not discovered mid-PR.

### Fork 5: observability format — adopt Codex's structured pattern

I specified stderr-only with the format prefix
`Daemon: cleanup '<name>' failed:`. Codex argues cleanup failures should
emit structured observability with target and session context on passive
shutdown paths. The daemon already uses `logObservable('cdp.attach', ...)`
and `logObservable('cdp.detach', ...)` for the same lifecycle band.

Concede. Use `logObservable('cdp.cleanup_failed', { targetId, sessionId,
surface, source_action, error })` on passive paths, and keep stderr as a
human-readable mirror only if the existing `logObservable` transport
doesn't already cover the stderr case. The "recognisable stderr prefix"
preservation constraint in my checklist should be softened from "must
remain" to "may remain as a secondary channel; the primary is
`logObservable`".

### Where I still push back

**Deferring `set_viewport`, `set_user_agent`, and `emulate_device` past
this issue.** Codex's checklist hedges these behind "add ... only where
each touched surface has a deterministic inverse action or a captured
baseline restore path". I read that as "land the registry first, then
add these per-command in a follow-up". If that is Codex's meaning, I
disagree — the whole point of this issue is to prove the registry
contract with more than one override so the surface-key design is
exercised against real multi-surface cases (`emulate_device`
specifically). Landing only the migrated `set_geolocation` leaves the
registry unvalidated beyond its existing precedent.

Compromise: require the inverse-proof work Codex asks for (per-surface
enumeration, baseline-capture decisions for UA) as a **prerequisite inside
this issue's implementation plan**, not as a gate that defers the
commands to a later issue. The implementation brief can stage the work —
registry first, then geolocation migration, then each new command with
its proven inverse — but all of it lives in the same issue so the
contract is tested end-to-end before merge.

**Keeping the `stop` command explicit `clearGeolocationOverride` removal
on the critical path.** Codex's shared-drain framing implicitly does
this but does not call it out. Line 1285 of `cdp-core.mjs` is a
concrete, currently-duplicated call that will become wrong the moment
the registry lands. I still want this named explicitly in the
implementation plan's ordered steps, not folded into the generic
"converge on shared drain" bullet.

### Net effect on my checklist

Replace in my earlier Checklist:

- Key namespace: drop command-shaped keys; use surface-shaped keys
  enumerated in an explicit surface inventory.
- Composite-op rule → Surface-key rule: composed writers register
  per-surface entries, not one composite entry.
- Drain timing: split into two bullets — `stop` awaits with bounded
  timeout and aggregates failures; passive paths stay fire-and-forget
  with structured observability.
- Op tranche outside registry: remove from this issue; move to a named
  follow-up.
- Inverse proof: add a prerequisite bullet requiring per-surface
  `clear*`-or-baseline enumeration before each command's code change
  lands, with `set_user_agent` explicitly flagged as needing baseline
  capture.
- Observability: primary channel is `logObservable('cdp.cleanup_failed',
  {...})`; stderr format is secondary and not load-bearing.

With those edits the two positions converge. The only remaining fork I
want synthesis to adjudicate is whether all three new registry-using
commands (`set_viewport`, `set_user_agent`, `emulate_device`) must land
inside this issue or may slide to a follow-up — I argue for inside.

### Second-round rebuttal (against Codex's rebuttal addendum)

The workflow normally requires exactly one rebuttal pass before synthesis.
This second round exists because it was explicitly requested, not because
the debate needs it. Read that way: most of what Codex pushes on in its
rebuttal, my first-round rebuttal already conceded. Codex wrote its
rebuttal against my original independent position, not against my
concessions, so the apparent disagreement is larger than the real one.

Actual convergence after both rebuttals:

- Surface-keyed entries (not command-keyed). Aligned.
- Idempotence is a guardrail, not an architectural rule. Aligned — I
  dropped the idempotency defence when I dropped the `'device'`
  composite key.
- `set_cookie`, `clear_cookies`, `get_performance_metrics`, and
  `get_accessibility_audit` out of this issue. Aligned.
- Differentiated failure semantics: `stop` awaits drain and returns
  aggregated failure; passive paths drain best-effort with structured
  observability. Aligned.
- `get_console_logs` deferred to its own planning issue. Aligned.
- Registry lives in `runDaemon()` closure. Aligned.
- Inverse-proof discipline per surface before the command enters this
  issue. Aligned, with `set_user_agent` specifically flagged.
- All three new registry-using commands (`set_viewport`,
  `set_user_agent`, `emulate_device`) land inside this issue against
  the same lifecycle contract. Aligned — Codex's rebuttal reads as
  "keep the first tranche focused on reversible override-class ops",
  which matches my hold-position.

Narrow gaps that neither rebuttal resolves and that synthesis should
close:

1. **Failure envelope shape on `stop`.** I proposed
   `{ ok: false, error: <aggregated message>, errorJson: { failures:
   [{ surface, source_action, underlying }, ...] } }`. Codex says
   "structured aggregated failure" without specifying the envelope.
   Synthesis should lock the envelope explicitly so the implementation
   plan can test against it. Open sub-question: does `stop` report
   partial success (surfaces that cleared OK listed alongside the ones
   that failed), or only the failures? My position: only the failures;
   the caller already knows which surfaces were active.
2. **Bounded-timeout value on `stop`'s drain await.** I proposed 2s.
   Codex did not propose a value. 2s is a guess; it should either be
   justified against typical CDP round-trip times on a live tab
   (sub-100ms for `Emulation.clear*`) or made configurable via an env
   var. My position: hard-code 2s, document that per-surface teardown
   should never take that long on a live tab, and if it does, surface
   the timeout as a cleanup failure rather than extending the wait.
3. **Explicit `registration_sequence` field.** Codex's entry shape
   carries `{ surface, source_action, cleanup_fn, registration_sequence }`.
   JavaScript `Map` already preserves insertion order, so
   `Array.from(cleanups.entries()).reverse()` gives reverse-registration
   order without a counter. My position: drop the explicit
   `registration_sequence`. If we want it for observability (e.g. "entry
   #3 failed"), the drain loop can compute index-from-end on the fly.
   Carrying an unused field in every entry is dead weight.
4. **`source_action` field — keep or drop.** I adopted it in my first
   rebuttal. On reflection it is observability-only; the surface key is
   the semantic identity. Position: keep the field but mark it
   informational in the implementation plan, and treat a missing or
   stale `source_action` as a non-error. Not worth writing a test
   against.
5. **UA baseline capture must include client hints, not just
   `navigator.userAgent`.** Both rebuttals talk about capturing a UA
   baseline. Neither mentions that
   `Network.setUserAgentOverride` takes an optional `userAgentMetadata`
   for Sec-CH-UA-* client hints; if `set_user_agent` or
   `emulate_device` sets metadata, the baseline capture must include
   metadata too, or the teardown restores the UA string but leaves the
   client-hint override in place. The surface inventory item must list
   client hints as a separately-owned sub-surface or fold them into
   `user_agent` explicitly. My position: fold them into
   `user_agent`; a single `Network.setUserAgentOverride` call carrying
   the captured `{ userAgent, userAgentMetadata }` pair restores both
   at once.
6. **`emulate_device` real surface enumeration.** Both rebuttals
   demand it; neither does it. The implementation plan must list every
   CDP call `emulate_device` will make. Likely set:
   `Emulation.setDeviceMetricsOverride`,
   `Network.setUserAgentOverride`,
   `Emulation.setTouchEmulationEnabled`, and potentially
   `Emulation.setScrollbarsHidden`. Each is a distinct surface and
   registers its own teardown under the relevant key
   (`device_metrics`, `user_agent`, `touch`, `scrollbars`). Synthesis
   should either enumerate this list in `plan.md` or explicitly note
   that the enumeration is the implementation plan's first
   deliverable.

None of these gaps block synthesis. They are concrete sub-decisions the
synthesizer can resolve from the merged content of both rebuttals plus
CDP documentation. I do not see a real fork on any of them that requires
user adjudication — the evidence points the same way on each. Write
them into `plan.md` with the positions above, or flip any of them with
reasoned justification; either way the brief is ready to advance to
`P-synth`.

## Addendum Log

- Independent planning position written against `planning/plan.md` and
  `.claude/browser-core/scripts/cdp-core.mjs` lines 1141-1333 (the existing
  `clearGeolocationOverride`, `runDaemon`, `shutdown`, and `handleCommand`
  bodies). Did not read `planning/codex.md` per the workflow's
  independent-pass rule.
- Rebuttal addendum written against Codex's independent position in
  `planning/codex.md`. Did not read Codex's own rebuttal addendum (still
  pending at time of writing). Net effect: conceded on surface-keying,
  `stop`-vs-passive drain differentiation, tighter op tranche, inverse-
  proof discipline, and structured observability; held position that
  `set_viewport`, `set_user_agent`, and `emulate_device` should land
  inside this issue alongside the registry to exercise the contract.
- Second-round rebuttal written after reading Codex's rebuttal
  addendum, at explicit user request. Breaks the workflow's normal
  "exactly one rebuttal round before synthesis" rule. Finding: the two
  rebuttals converge on almost every point because Codex's rebuttal was
  written blind to my first-round concessions. Surfaces six narrow
  sub-decisions (failure envelope, stop-drain timeout, registration
  sequence, source_action field, UA client-hints baseline, emulate_device
  surface enumeration) for synthesis to close.
