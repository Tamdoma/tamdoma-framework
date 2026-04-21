# Formalise Override Cleanup Registry Planning Brief

## User Intent Snapshot

- Requested change: Refactor the per-daemon override-cleanup
  mechanism in `.claude/browser-core/scripts/cdp-core.mjs` into a
  generalised registry, then ship the next tranche of override-class
  canonical ops deferred from issue 07 against that registry.
- Outcome sought: agree the lifecycle contract for registering,
  draining, and error-handling per-tab cleanup work so future browser
  overrides do not each invent their own teardown path.
- Why this matters now: issue 07 deliberately shipped only stateless
  ops and left `shutdown()` plus `clearGeolocationOverride()`
  untouched. The next canonical-op tranche is blocked until cleanup
  has one durable seam.
- Constraints and exclusions: do not ship `auth_basic`,
  `inject_script`, `inject_css`, `intercept_request`, or
  `block_request` here. Do not couple `get_console_logs` subscription
  lifecycle to the override registry without explicit design
  approval. Do not broaden into unrelated daemon-architecture
  refactors. Do not bundle `set_cookie`, `clear_cookies`,
  `get_performance_metrics`, or `get_accessibility_audit` into this
  issue; they are adjacent but do not exercise the registry contract
  and dilute review.
- Complexity posture: Prefer the lowest net complexity change that
  satisfies the issue. Reuse, reshape, or remove existing code when
  safe instead of layering parallel paths.
- Decision trigger: Planning is complete when the registry contract,
  the in-scope op tranche, the `stop` failure envelope, and the
  per-surface inverse-proof requirements are explicit enough for the
  implementation brief to start without further design work.

## Scope

- Design the cleanup-registry contract inside `runDaemon()` in
  `.claude/browser-core/scripts/cdp-core.mjs`.
- Decide how override setters register cleanup work and how every
  daemon shutdown path drains it.
- Specify the failure envelope returned by the `stop` command when
  cleanup fails, and the observability emitted on passive shutdown.
- Decide which deferred override-class ops ship against the registry
  in this issue.
- Require per-surface inverse-proof enumeration for every in-scope
  command before its code lands, and name the CDP surfaces each
  command mutates.
- Record verification and regression expectations for teardown
  correctness.

## Non-Goals

- Do not revisit the seven stateless ops from issue 07.
- Do not decide the credential surface for `auth_basic`.
- Do not decide the approval boundary for request interception.
- Do not design the `get_console_logs` buffer, attach timing,
  eviction policy, or drain semantics. Defer to a separate planning
  issue.
- Do not ship `set_cookie`, `clear_cookies`,
  `get_performance_metrics`, or `get_accessibility_audit` in this
  issue. They do not depend on the registry and will ship in a
  follow-up execution slice.
- Do not fold daemon infrastructure teardown (`server.close`,
  `cdp.close`, `unlinkSync`, `process.exit`) into the registry.
  Infrastructure stays inline in `shutdown()`.

## Deliverables

- A locked registry contract: entry shape, registration rule, drain
  rule, and failure semantics.
- A concrete op tranche plus per-command surface inventory.
- Failure envelope schema for the `stop` command.
- Bounded-timeout value for `stop`'s drain await.
- Observability contract for passive-shutdown cleanup failures.
- Acceptance criteria covering registration, teardown ordering,
  failure reporting, and regression.
- An implementation brief skeleton keyed to ordered workstreams.

## Inputs Reviewed

- `.claude/browser-core/scripts/cdp-core.mjs`, lines 1141-1333
  (existing `clearGeolocationOverride`, `runDaemon`, `shutdown`, and
  `handleCommand` bodies).
- `planning/claude.md`: independent position plus rebuttal addendum
  plus second-round rebuttal.
- `planning/codex.md`: independent position plus rebuttal addendum.
- `issues/00-browser-platform-tracker.md` for cross-issue context.
- Issue 07 deferral boundary as described in this brief's Findings.
  The path `issues/D-merge-07-expand-canonical-ops/implementation/
  plan.md` referenced at seed time is not present in the current
  worktree; the deferral is carried forward from the brief's own
  prose.

## Findings

- `runDaemon()` currently has one cleanup precedent:
  `clearGeolocationOverride()`, invoked from `shutdown()` on lines
  1181-1189 and again inline from the `stop` command handler on
  line 1285. Both paths know the specific override and duplicate
  the teardown call.
- The `shutdown()` drain is fire-and-forget on a microtask chain
  (`Promise.resolve().then(...).finally(...)`), so infrastructure
  teardown (`server.close`, `cdp.close`, `unlinkSync`,
  `process.exit`) runs regardless of cleanup success. Cleanup
  failures surface only as stderr lines.
- Every shutdown trigger — `SIGINT`, `SIGTERM`,
  `Target.targetDestroyed`, `Target.detachedFromTarget`,
  `cdp.onClose`, idle timeout, and the `stop` command — funnels
  through the single `shutdown()` function guarded by `alive`.
- The `stop` command is the only shutdown path with a live
  requester waiting for a result; all other paths are reactive.
- The likely in-scope override-class ops are `set_viewport`,
  `set_user_agent`, `emulate_device`, and the migrated
  `set_geolocation`. Other commands from the original secondary
  list (`set_cookie`, `clear_cookies`, `get_performance_metrics`,
  `get_accessibility_audit`) are state-holding or stateless
  one-shots that do not exercise the registry and are deferred.
- `Network.setUserAgentOverride` has no documented disable path.
  Restoration requires capturing `{ userAgent, userAgentMetadata }`
  via `Runtime.evaluate` / `Browser.getVersion` before the first
  UA override and replaying those values on teardown. Client hints
  must be captured alongside the UA string or teardown will leave
  Sec-CH-UA-* overrides in place.
- `emulate_device` is a composed writer. Its CDP surface set is
  not yet enumerated in code and must be established before the
  command lands. The likely set is `device_metrics`, `user_agent`,
  `touch`, and possibly `scrollbars`; the implementation plan's
  first deliverable is to confirm the exact list against Chrome
  DevTools Protocol docs and register one teardown per surface.

## Judge Synthesis

The two consultant positions converged after one formal rebuttal
round plus a user-requested second round. Claude entered with a
command-keyed, composite-teardown, uniform fire-and-forget design
and conceded on most of the big axes once Codex surfaced stronger
arguments. The remaining gaps after rebuttal were narrow
sub-decisions rather than forks.

Where Codex won on evidence:

- **Registry keying by CDP surface, not command.** A command-keyed
  composite like `'device'` only stays safe because CDP clears
  happen to be idempotent. That is an architecture leaning on a
  guardrail. Surface-keyed entries give every mutated surface
  exactly one active teardown at any moment, and later writers
  replace earlier ones cleanly. Claude conceded this in
  first-round rebuttal.
- **Differentiated `stop` vs passive drain semantics.** A
  uniform fire-and-forget drain matches today's behaviour but
  leaks cleanup failures on the one path with a live requester.
  The dead-tab risk Claude raised only applies to passive
  shutdowns; `stop` can safely await drain under a bounded timeout
  and return structured aggregated failure.
- **Tighter op tranche.** This issue's purpose is to establish a
  registry contract. Bundling unrelated stateless or
  state-holding ops (`set_cookie`/`clear_cookies`/
  `get_performance_metrics`/`get_accessibility_audit`) weakens
  review and muddies the acceptance signal. They ship in a
  follow-up slice.
- **Observability via `logObservable`.** The daemon already uses
  `logObservable('cdp.attach', ...)` and
  `logObservable('cdp.detach', ...)`. Cleanup failures on
  passive paths should emit the same structured signal with
  `{ targetId, sessionId, surface, source_action, error }`,
  keeping stderr as a secondary human-readable mirror only.
- **Inverse-proof discipline.** Claude's original plan
  hand-waved `set_user_agent` teardown as "empty UA or disable".
  Codex's rule — require a deterministic clear or captured
  baseline per surface before a command enters the issue —
  exposed a real gap and stuck.

Where Claude won on evidence:

- **Explicit failure envelope for `stop`.** Codex called for
  structured aggregated failure without specifying the shape.
  Claude's envelope reuses the existing `handleCommand` error
  shape: `{ ok: false, error: <aggregated message>, errorJson:
  { failures: [{ surface, source_action, underlying }, ...] } }`.
  Adopt it.
- **Bounded-timeout value.** Claude proposed 2s; Codex did not.
  Adopt 2s with the justification that `Emulation.clear*` calls
  on a live tab finish in well under 100ms.
- **Drop the explicit `registration_sequence` field.** JavaScript
  `Map` already preserves insertion order, so
  `Array.from(cleanups.entries()).reverse()` gives LIFO drain
  without carrying an unused counter on every entry.
- **UA client-hints baseline capture.** Neither rebuttal round
  caught this until Claude's second round:
  `Network.setUserAgentOverride` also takes
  `userAgentMetadata` for Sec-CH-UA-*. Baseline capture must
  restore both fields or teardown leaves client-hint overrides
  in place.

Where the merged position keeps the best of both:

- Registry entry shape: `{ surface, source_action, cleanup_fn }`.
  `source_action` is observability-only; no semantic tests. Map
  insertion order is the implicit sequence.
- `emulate_device` registers one teardown per mutated surface.
  The full surface list is the implementation plan's first
  deliverable.

## Decision

### Registry contract

- Location: inside `runDaemon()` closure in
  `.claude/browser-core/scripts/cdp-core.mjs`, after `sessionId`
  is resolved and before `function shutdown()`.
- Data structure: `Map<string, { source_action: string,
  cleanup: () => Promise<void> }>`. The map key is the CDP
  surface name.
- Surface keys (initial namespace, flat strings): `geolocation`,
  `device_metrics`, `user_agent`, `touch`. Additional surface
  keys may be added only when `emulate_device`'s surface
  enumeration lands in the implementation plan.
- API: `registerCleanup(surface, source_action, cleanup_fn)`,
  `unregisterCleanup(surface)`, `drainCleanups() : Promise<
  Array<{ surface, source_action, error }>>`.
- Registration rule: register only after the CDP setter call
  resolves successfully. A failed setter leaves the previously
  active cleanup entry for that surface unchanged.
- Re-registration rule: registering a surface already in the map
  replaces the prior entry.
- Drain rule: snapshot entries, `Map.clear()` before iterating,
  iterate in reverse-insertion order (LIFO), run each
  `cleanup_fn` under its own `try`/`catch`, collect failures into
  the returned array, never halt drain on a single failure.

### Shutdown integration

- `shutdown()` calls `drainCleanups()` before the existing
  infrastructure teardown (`server.close`, `unlinkSync`,
  `cdp.close`, `process.exit`).
- Passive shutdown paths (`SIGINT`, `SIGTERM`,
  `Target.targetDestroyed`, `Target.detachedFromTarget`,
  `cdp.onClose`, idle timeout) keep drain fire-and-forget on the
  existing microtask chain so a dead tab cannot hang the exit.
  Each entry in the drain's failure array emits one
  `logObservable('cdp.cleanup_failed', { targetId, sessionId,
  surface, source_action, error })`. Stderr remains a secondary
  human-readable mirror.
- The `stop` command drain is different: `handleCommand`'s
  `stop` case awaits `drainCleanups()` under a 2-second bounded
  timeout before triggering `shutdown()`. If drain returns a
  non-empty failure array, the command returns
  `{ ok: false, error: <aggregated message>, errorJson:
  { failures: [{ surface, source_action, underlying }, ...] } }`
  in the existing `handleCommand` error shape. A drain that
  exceeds the 2-second timeout is surfaced as a cleanup
  failure, not an extended wait.
- The `stop` command's existing inline
  `await clearGeolocationOverride(...)` on line 1285 is removed.
  The registry drain handles it.

### Op tranche for this issue

- Migrate `set_geolocation` onto the registry. No change in
  external behaviour.
- Add `set_viewport`. Surface: `device_metrics`. Teardown:
  `Emulation.clearDeviceMetricsOverride`.
- Add `set_user_agent`. Surface: `user_agent`. Teardown:
  `Network.setUserAgentOverride` with captured baseline
  `{ userAgent, userAgentMetadata }`. Baseline is captured via
  `Runtime.evaluate('navigator.userAgent')` plus
  `Browser.getVersion` (or equivalent) on the first UA override
  of the session and replayed on teardown.
- Add `emulate_device`. Composed writer that registers one
  cleanup per mutated surface. The surface list is the
  implementation plan's first deliverable; likely set:
  `device_metrics`, `user_agent`, `touch`, possibly
  `scrollbars`. Per-surface teardowns follow the same
  inverse-proof rule.

### Deferred

- `get_console_logs`: separate planning issue covering listener
  attach timing, buffer capacity, eviction policy, drain-on-read
  vs peek semantics, and navigation interaction. The registry
  API is deliberately subscription-compatible — a future
  subscription start can `registerCleanup('console_logs', ...)`
   — but that code does not ship here.
- `set_cookie`, `clear_cookies`, `get_performance_metrics`,
  `get_accessibility_audit`: follow-up execution issue against
  the already-landed registry. No further planning decisions
  required.

### Inverse-proof discipline

- Every in-scope command's surface list must be enumerated in the
  implementation plan before code lands.
- Every enumerated surface must have either (a) a documented
  CDP `clear*` call, or (b) an explicit captured-baseline
  restore path. Guessing an inverse is not acceptable.
- `set_user_agent` specifically requires capture of both
  `userAgent` and `userAgentMetadata` for client hints.
- Where `emulate_device` adds a surface with no documented
  clear call, the implementation plan states the baseline-capture
  strategy for that surface or the command does not land until
  it does.

## Dependencies

- Requires no new external dependencies. All CDP calls used are
  already available on the existing CDP connection.
- Blocks the `get_console_logs` planning issue (must land first
  so the subscription teardown has a registry to hook into).
- Blocks the follow-up execution issue for `set_cookie`,
  `clear_cookies`, `get_performance_metrics`, and
  `get_accessibility_audit`.
- Issue 07's stateless ops must continue to pass their existing
  tests with no behavioural change.

## Detailed Checklist

### Workstream 1: Registry primitives

- [ ] Add the `cleanups` Map and `registerCleanup`,
      `unregisterCleanup`, `drainCleanups` helpers inside
      `runDaemon()` in `cdp-core.mjs`, scoped to the daemon
      closure, after `sessionId` is assigned and before
      `function shutdown()`.
- [ ] Entry shape is `{ source_action: string, cleanup: () =>
      Promise<void> }`. Keys are CDP surface names.
- [ ] `drainCleanups()` snapshots entries, calls `Map.clear()`
      before iterating, runs each cleanup under `try`/`catch`,
      collects failures as `{ surface, source_action, error }`
      objects, and returns the collected array.
- [ ] Drain iterates entries in reverse-insertion order.
- [ ] No module-level state introduced.

### Workstream 2: Shutdown integration

- [ ] `shutdown()` awaits `drainCleanups()` only inside its
      existing microtask chain, not before `process.exit`,
      preserving the "daemon must not hang on dead tab"
      guarantee for passive paths.
- [ ] For each entry in the drain's returned failure array,
      emit `logObservable('cdp.cleanup_failed', { targetId,
      sessionId, surface, source_action, error: <message> })`.
- [ ] Keep a secondary stderr line per failure in the format
      `Daemon: cleanup '<surface>' failed: <message>` for
      human-readable logs; do not rely on it for structured
      tests.
- [ ] Confirm the drain runs from every shutdown trigger:
      `SIGINT`, `SIGTERM`, `Target.targetDestroyed`,
      `Target.detachedFromTarget`, `cdp.onClose`, idle timeout,
      and the `stop` command.

### Workstream 3: `stop` command contract

- [ ] Remove the inline `await clearGeolocationOverride(...)`
      on line 1285.
- [ ] `handleCommand`'s `stop` case awaits `drainCleanups()`
      under a 2-second bounded timeout (`Promise.race` against
      a rejected timer).
- [ ] Return `{ ok: true, result: '', stopAfter: true }` only
      when drain completes with an empty failure array.
- [ ] Return `{ ok: false, error: <aggregated message>,
      errorJson: { failures: [{ surface, source_action,
      underlying }, ...] }, stopAfter: true }` when drain
      returns any failures or the bounded timeout fires.
- [ ] `stopAfter: true` is preserved in both branches so the
      daemon still exits after responding.
- [ ] Verify the aggregated message is human-readable:
      `cleanup failed for <surface> (<source_action>): <underlying>`,
      joined with `; ` across failures.

### Workstream 4: `set_geolocation` migration

- [ ] Replace the hard-coded branch in `shutdown()` with the
      registry call.
- [ ] In `handleCommand`'s `set_geolocation` case, after the
      CDP setter resolves, call `registerCleanup('geolocation',
      'set_geolocation', () => cdp.send(
      'Emulation.clearGeolocationOverride', {}, sessionId))`.
- [ ] No behavioural change for existing callers; verify the
      existing test (if any) under `.claude/browser-core/tests/
      unit/geolocation.test.mjs` still passes.

### Workstream 5: `set_viewport`

- [ ] Add `normalizeSetViewport` for width, height, deviceScaleFactor,
      mobile (strict-typed, consistent with issue 07's
      normalizer style).
- [ ] Implement `setViewportStr(cdp, sid, args)` using
      `Emulation.setDeviceMetricsOverride`.
- [ ] After the setter resolves, call `registerCleanup(
      'device_metrics', 'set_viewport', () => cdp.send(
      'Emulation.clearDeviceMetricsOverride', {}, sessionId))`.
- [ ] Add the case to `handleCommand`'s dispatch and to the
      CLI command list.

### Workstream 6: `set_user_agent`

- [ ] Decide baseline capture mechanism: a session-scoped
      cache of `{ userAgent, userAgentMetadata }` populated
      lazily on the first UA override, via
      `Runtime.evaluate('navigator.userAgent')` plus
      `Browser.getVersion` (or equivalent CDP call that
      returns default client-hint metadata).
- [ ] If `Browser.getVersion` does not expose the default
      `userAgentMetadata` shape, document the alternative
      capture path in the implementation plan before code
      lands.
- [ ] Add `normalizeSetUserAgent` for the user-visible
      arguments. Decide whether callers can pass metadata;
      default is the request overrides only the `userAgent`
      string and metadata is held constant at the captured
      baseline.
- [ ] Implement `setUserAgentStr(cdp, sid, args)` using
      `Network.setUserAgentOverride`.
- [ ] After the setter resolves, call `registerCleanup(
      'user_agent', 'set_user_agent', () => cdp.send(
      'Network.setUserAgentOverride', { userAgent:
      baseline.userAgent, userAgentMetadata:
      baseline.userAgentMetadata }, sessionId))`.
- [ ] Add the case to `handleCommand`'s dispatch and to the
      CLI command list.

### Workstream 7: `emulate_device`

- [ ] As the first deliverable of the implementation plan,
      enumerate every CDP call `emulate_device` will make.
      Starting hypothesis: `Emulation.setDeviceMetricsOverride`,
      `Network.setUserAgentOverride`,
      `Emulation.setTouchEmulationEnabled`, possibly
      `Emulation.setScrollbarsHidden`. Confirm against the
      Chrome DevTools Protocol domain docs.
- [ ] For each enumerated surface, document the inverse
      (documented `clear*` or captured baseline).
- [ ] Implement `emulateDeviceStr(cdp, sid, args)` as a
      composed writer. After each CDP call resolves, register
      the corresponding per-surface cleanup under its own
      surface key with `source_action: 'emulate_device'`.
- [ ] Re-registration of a surface inside `emulate_device`
      must replace any prior entry (map semantics handle
      this automatically).
- [ ] Add the case to `handleCommand`'s dispatch and to the
      CLI command list.

### Workstream 8: Tests

- [ ] Under `.claude/browser-core/tests/unit/`, add a
      registry-focused test file covering:
      - single-override drain
      - multi-override drain order (LIFO observed)
      - re-registration replaces prior entry
      - one failing teardown does not block later teardowns
      - `drainCleanups()` returns the correct failure array
      - double-drain is idempotent (`Map.clear()` guards
        re-entry)
- [ ] Add a `stop` command test covering:
      - clean drain returns `{ ok: true, stopAfter: true }`
      - drain with failures returns the documented
        `errorJson.failures` shape
      - bounded timeout surfaces as a failure entry
- [ ] Preserve existing `.claude/browser-core/tests/unit/
      geolocation.test.mjs` behaviour.
- [ ] Issue 07's stateless-op tests continue to pass
      unchanged.

### Workstream 9: Manual verification

- [ ] For each in-scope override op: set → kill daemon
      (passive path via `SIGTERM`) → re-attach → confirm no
      server-side override remains.
- [ ] For `set_user_agent`: verify `navigator.userAgent` and
      Sec-CH-UA-* headers both return to baseline after
      teardown.
- [ ] For `emulate_device`: verify every enumerated surface
      returns to baseline after teardown.
- [ ] `stop` command negative test: force a cleanup failure
      (e.g. detach the tab between override-set and `stop`)
      and verify the aggregated `errorJson.failures` shape.

## Acceptance Criteria

- [ ] Registry lives in `runDaemon()` closure, keyed by CDP
      surface, with the documented entry shape.
- [ ] Registration happens only after the CDP setter resolves;
      failed setters never touch the registry.
- [ ] Drain runs in reverse-insertion order, continues on
      individual failures, and returns a collected failure
      array.
- [ ] Every shutdown trigger routes through the same
      `shutdown()` → `drainCleanups()` path.
- [ ] `stop` command awaits drain under a 2s bounded timeout
      and returns the documented aggregated failure envelope
      on any failure.
- [ ] Passive shutdown emits
      `logObservable('cdp.cleanup_failed', ...)` per failure
      with `{ targetId, sessionId, surface, source_action,
      error }`.
- [ ] `set_geolocation` migrated to the registry with no
      external behavioural change.
- [ ] `set_viewport`, `set_user_agent`, and `emulate_device`
      land in this issue, each with enumerated surfaces and
      proven inverses.
- [ ] `set_user_agent` baseline capture covers both
      `userAgent` and `userAgentMetadata`.
- [ ] `emulate_device`'s CDP surface enumeration is recorded
      in the implementation plan as its first deliverable.
- [ ] `get_console_logs`, `set_cookie`, `clear_cookies`,
      `get_performance_metrics`, and `get_accessibility_audit`
      are not touched.
- [ ] Issue 07's stateless ops show no regression.

## Done Means

Planning is done when this brief records:

- one explicit per-daemon cleanup-registry contract keyed by
  CDP surface,
- one differentiated failure contract that distinguishes `stop`
  from passive shutdown,
- one op tranche that is small enough to exercise the contract
  end-to-end without diluting review,
- one set of inverse-proof rules with `set_user_agent` and
  `emulate_device` specifically addressed,
- and one detailed checklist ready for the implementation
  brief to pick up without further design work.

## Addendum Log

- Seeded from issue 07 implementation follow-up planning.
  Inherits the deferral boundary recorded in the issue 07
  implementation plan (path referenced at seed time no longer
  present in this worktree; carried forward in prose here).
- Claude independent planning position written from `plan.md`
  and `cdp-core.mjs` lines 1141-1333.
- Codex independent planning position written from `plan.md`,
  `cdp-core.mjs`, `issues/00-browser-platform-tracker.md`,
  and the current `.claude/browser-core/tests/unit/` layout.
- One formal rebuttal round completed. Claude conceded on
  surface-keying, differentiated `stop`-vs-passive drain,
  tighter op tranche, `logObservable` observability, and
  inverse-proof discipline. Held on the requirement that all
  three new override commands (`set_viewport`,
  `set_user_agent`, `emulate_device`) land inside this issue.
- One user-requested second-round rebuttal surfaced six
  narrow sub-decisions. Synthesis resolved all six without
  user escalation: adopt `errorJson.failures` envelope shape,
  2s bounded timeout, drop explicit `registration_sequence`
  field, keep `source_action` as observability-only, require
  UA client-hints baseline capture, treat `emulate_device`
  surface enumeration as the implementation plan's first
  deliverable.
- Synthesis written.
