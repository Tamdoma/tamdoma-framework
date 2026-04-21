# Position

The implementation brief is materially correct and ready to execute. Nine of its ten workstreams are ordered sensibly: `emulate_device` surface inventory first, then registry primitives, then shutdown and `stop` integration, then per-command migration, then tests and manual verification. The risks and regression checklist cover the behaviours that matter (`alive` guard, passive-path fire-and-forget, `stopAfter` preserved, Map.clear guards re-entry).

The biggest execution risks are NOT the registry code itself. They are:

1. **Testability.** The registry primitives live inside `runDaemon()` closure and are not importable. `tests/unit/geolocation.test.mjs` uses named-export imports (`normalizeGeolocationOverride`) — there is no daemon harness and no fake CDP. The brief's Workstream 9 names the tests to write but not the import seam for writing them. Without a deliberate seam, Workstream 9 either bloats into a harness or gets skipped.

2. **UA metadata capture.** The planning synthesis says "`Browser.getVersion` (or equivalent)". Per CDP spec, `Browser.getVersion` does NOT return `userAgentMetadata`; its response is `{ protocolVersion, product, revision, userAgent, jsVersion }`. The working capture path is `Runtime.evaluate` against `navigator.userAgentData.getHighEntropyValues([...])` to read client-hint brand/platform/architecture/model/mobile/bitness, then serialise to the CDP `userAgentMetadata` shape. This must be named explicitly before `set_user_agent` code lands.

3. **Orphan cleanup promises after `stop` timeout.** The `Promise.race([drain, timer])` contract hands the winner's value back and drops the loser. If `drain` loses, the underlying cleanup promises continue to resolve or reject on the microtask queue after `handleCommand` has already replied. Per-entry `try`/`catch` catches most cases, but any rejection that escapes (e.g. throw inside the cleanup closure body before the await) becomes an unhandled rejection. Needs explicit orphan-proofing.

4. **`emulate_device` surface list.** Workstream 1 correctly gates on CDP-doc confirmation before code lands. The hypothesis list (`setDeviceMetricsOverride`, `setUserAgentOverride`, `setTouchEmulationEnabled`, possibly `setScrollbarsHidden`) is reasonable but unproven. Execute Workstream 1 literally — open the docs, write the surfaces into plan.md, THEN code.

The rest of the plan is in good shape. No workstream reordering required.

# Recommended Direction

## Execution ordering — atomic commits, not a monolithic PR

Split execution into reviewer-atomic commits inside the same PR:

1. Workstream 1 output (surface inventory written into plan.md; doc-only commit).
2. Registry primitives + pure exported `drainEntries` helper (no consumer migration yet; tests for the helper).
3. `set_geolocation` migration + `stop` inline-clear removal + `shutdown()` call site replacement. Existing `geolocation.test.mjs` must pass unchanged — that IS the behavioural-preservation proof.
4. `stop` command bounded-timeout envelope + failure aggregation + tests.
5. `set_viewport` + dispatch + USAGE + NEEDS_TARGET + tests.
6. `set_user_agent` (only after UA metadata capture is proven live) + dispatch + USAGE + NEEDS_TARGET + tests.
7. `emulate_device` (only after Workstream 1 is locked) + dispatch + USAGE + NEEDS_TARGET + tests.

This ordering lets a reviewer confirm each step is behaviour-preserving or strictly additive in isolation. Tests go with their commit, not batched at the end.

## Factor a pure exported drain helper

Inside `runDaemon()`, keep Map state closure-local. But factor the drain loop into a module-level pure function:

```js
/**
 * @param {Array<[string, string, () => Promise<void>]>} entries
 * @returns {Promise<Array<{ surface: string, source_action: string, error: string }>>}
 */
export async function drainEntries(entries) {
  const failures = [];
  for (const [surface, source_action, fn] of entries) {
    try {
      await fn();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      failures.push({ surface, source_action, error: msg });
    }
  }
  return failures;
}
```

Then daemon-local `drainCleanups()` is:

```js
async function drainCleanups() {
  const snapshot = Array.from(cleanups.entries())
    .reverse()
    .map(([surface, { source_action, cleanup }]) => [surface, source_action, cleanup]);
  cleanups.clear();
  return drainEntries(snapshot);
}
```

Unit tests import `drainEntries` exactly like they import `normalizeGeolocationOverride`. No harness, no closure gymnastics, no exposing the Map. This matches the existing test style in `tests/unit/` and it adds exactly one exported symbol.

## Pin UA metadata capture to a concrete CDP call sequence

In Workstream 7, before `set_user_agent` code lands, prove this two-call capture works against a live tab:

```js
// Capture UA string
const uaRes = await cdp.send('Runtime.evaluate',
  { expression: 'navigator.userAgent', returnByValue: true }, sid);
const userAgent = uaRes.result.value;

// Capture client-hint metadata
const metaRes = await cdp.send('Runtime.evaluate', {
  expression: `navigator.userAgentData.getHighEntropyValues([
    'architecture','bitness','brands','fullVersionList',
    'mobile','model','platform','platformVersion','wow64'
  ])`,
  awaitPromise: true,
  returnByValue: true,
}, sid);
const userAgentMetadata = normalizeUaMetadata(metaRes.result.value);
```

Where `normalizeUaMetadata` reshapes the `NavigatorUAData.getHighEntropyValues()` response into the CDP `UserAgentMetadata` shape (keys like `brands`, `fullVersionList`, `platform`, `platformVersion`, `architecture`, `model`, `mobile`, `bitness`, `wow64`).

If `navigator.userAgentData` is undefined in the target (older Chromium or non-secure context), the command blocks with a documented error rather than a guessed restore shape. Record the live-probe result in plan.md's `## Addendum Log` before writing the command.

## Orphan-proof the `stop` timeout race

When the 2s timer wins the race, `drainCleanups()`'s already-awaiting in-flight cleanups continue on the microtask queue. Per-entry try/catch inside `drainEntries` catches promise rejections, but does NOT catch synchronous throws that happen BEFORE the `await fn()` point (e.g. `fn` is not a function) or rejections scheduled on detached promise chains inside the closure.

Defensive shape: wrap each cleanup invocation in `Promise.resolve().then(() => fn())` before the await. This converts all synchronous errors into rejections that the same try/catch handles.

```js
for (const [surface, source_action, fn] of entries) {
  try {
    await Promise.resolve().then(() => fn());
  } catch (e) { ... }
}
```

Add a unit test: a cleanup function that throws synchronously. Confirm it appears in the failures array and does not crash the daemon.

## `stop` double-drain is a no-op (verify, don't remove)

Flow on `stop`:

1. `handleCommand`'s `stop` case calls `drainCleanups()` under the 2s race.
2. Returns envelope with `stopAfter: true`.
3. Socket layer (line 1319) invokes `conn.end(payload, shutdown)`.
4. `shutdown` callback fires after the ACK is written.
5. `shutdown()`'s microtask chain calls `drainCleanups()` again.
6. Map is already cleared. Drain returns `[]`. Passive-path logObservable emits nothing.
7. Infrastructure teardown runs.

This is correct but worth an explicit Workstream 10 verification item. Don't try to "optimise" by skipping `shutdown()`'s drain on the stop path — the uniformity of "every shutdown trigger routes through `shutdown()` → `drainCleanups()`" is load-bearing against future maintainers.

## Per-command sub-checklist pattern

Every new command commit carries the same four-item sub-checklist:

- [ ] `handleCommand` dispatch case
- [ ] `USAGE` block entry (lines ~1480-1520)
- [ ] `NEEDS_TARGET` entry (line ~1522)
- [ ] Tests: normalizer + dispatch happy-path + cleanup registration verified

Pin this in Workstreams 5/6/7/8 so it can't drift.

# Risks

1. **Registry not exportable, Workstream 9 stalls.** Without the pure `drainEntries` helper, the plan is stuck between exporting daemon internals (wrong) and building a harness (overkill). Mitigation: factor `drainEntries` in Workstream 2.

2. **UA metadata capture fails live.** `navigator.userAgentData` is gated on secure contexts. An `http://` target or a target with no active Page navigation may return undefined. Mitigation: live-probe before Workstream 7 and document the blocker path if capture is unreliable.

3. **Orphan rejection after timeout.** Fixed by the `Promise.resolve().then(() => fn())` wrapper pattern. Without it, a hanging-teardown test can observe unhandled-rejection warnings.

4. **`emulate_device` surface under-enumeration.** Workstream 1 gates on this, but ordering discipline matters — if an engineer starts coding `emulate_device` while "the docs are pulled up", surfaces will be missed. Mitigation: Workstream 1 commits to plan.md before any `emulate_device` code lands. Treat the commit boundary as the gate.

5. **`stop` envelope drift.** Easy to break: forget to set `stopAfter: true` on the failure branch, and the socket layer at line 1319 falls through to `conn.write(payload)` without calling the shutdown callback. Then the daemon doesn't exit. Regression test: `stop` failure envelope must still trigger `conn.end(payload, shutdown)`.

6. **CLI drift.** Three new commands = three USAGE lines, three NEEDS_TARGET entries, three dispatch cases. A missed USAGE line silently breaks the CLI but passes tests. Mitigation: per-command sub-checklist above.

7. **Issue 07 regression.** Any edit to `cdp-core.mjs` can touch unrelated dispatch surfaces. Mitigation: run full `.claude/browser-core/tests/unit/` before each commit push.

# Simpler Alternative

The brief's nine workstreams are not over-sized. The simpler alternative is not fewer workstreams — it's tighter scoping on failure.

**Fallback tranche (only if UA metadata capture is unprovable live):**

- In-scope for this issue: registry + `set_geolocation` migration + `stop` envelope + `set_viewport`.
- Block `set_user_agent` with `Status: Blocked, Unblocks when: UA metadata capture proven via navigator.userAgentData.getHighEntropyValues in a secure-context probe`.
- Block `emulate_device` with `Status: Blocked, Unblocks when: set_user_agent baseline capture proven AND full surface inventory confirmed`.

This fallback preserves the registry contract's core validation (multi-surface via `set_viewport` + `set_geolocation` both live on the Map) while not shipping incorrect UA restore. The planning synthesis correctly held that the primary path keeps all three commands in this issue; the fallback is a guardrail, not a default.

Do NOT plan around this fallback unless the live-probe result in Workstream 7 rules out clean capture.

# Checklist

## Pre-code

- [ ] Workstream 1 complete: `emulate_device` CDP surface list written into `implementation/plan.md` with inverses per surface.
- [ ] UA metadata capture live-probed against a secure-context target. Result (works / insufficient / blocked) recorded in plan.md `## Addendum Log`.
- [ ] Agreed commit structure locked: seven atomic commits per "Recommended Direction" above.

## Registry commit

- [ ] Daemon-local `Map<string, { source_action: string, cleanup: () => Promise<void> }>` declared inside `runDaemon()` after `sessionId` assignment, before `shutdown()`.
- [ ] `registerCleanup(surface, source_action, cleanup)` and `unregisterCleanup(surface)` helpers.
- [ ] Module-level pure exported `drainEntries(entries)` helper; daemon-local `drainCleanups()` delegates to it over a snapshot.
- [ ] `drainCleanups()` snapshots entries, `Map.clear()`s, reverses, delegates.
- [ ] Unit test file `cleanup-registry.test.mjs` imports `drainEntries` as a named export and covers single-surface, multi-surface LIFO order, failing teardown isolation, returned failures array, idempotent double-drain, synchronous throw handled.

## `set_geolocation` migration commit

- [ ] Replace `clearGeolocationOverride` call in `shutdown()` (lines 1181-1189) with a call that drains via `drainCleanups()` on the existing microtask chain.
- [ ] For each entry in the returned failures, emit `logObservable('cdp.cleanup_failed', { targetId, sessionId, surface, source_action, error })` plus the stderr mirror line.
- [ ] Remove inline `await clearGeolocationOverride(cdp, sessionId)` on line 1285.
- [ ] `handleCommand`'s `set_geolocation` case registers cleanup after the setter resolves: `registerCleanup('geolocation', 'set_geolocation', () => cdp.send('Emulation.clearGeolocationOverride', {}, sessionId))`.
- [ ] Existing `tests/unit/geolocation.test.mjs` passes unchanged.

## `stop` envelope commit

- [ ] `handleCommand`'s `stop` case awaits `Promise.race([drainCleanups(), timer(2000)])`.
- [ ] Clean drain → `{ ok: true, result: '', stopAfter: true }`.
- [ ] Drain with failures → `{ ok: false, error: <aggregated>, errorJson: { failures: [{ surface, source_action, underlying }, ...] }, stopAfter: true }`.
- [ ] Timer win → single synthetic failure entry, surface `'<timeout>'`, source_action `'stop'`, underlying `'drain exceeded 2s timeout'`; same envelope shape.
- [ ] Aggregated message: `cleanup failed for <surface> (<source_action>): <underlying>`, joined with `; `.
- [ ] Each cleanup invoked via `Promise.resolve().then(() => fn())` to orphan-proof sync throws during the timeout race.
- [ ] `stopAfter: true` preserved on both branches so `conn.end(payload, shutdown)` still fires.
- [ ] New tests in `stop-command.test.mjs` (or extension of existing): clean case, failure case, timeout case, envelope-shape assertions.

## Per-new-command sub-checklist (applies to `set_viewport`, `set_user_agent`, `emulate_device`)

- [ ] `normalizeXxx(raw)` with strict typing, matching issue 07 style.
- [ ] `xxxStr(cdp, sid, args)` setter that issues the CDP call(s).
- [ ] `handleCommand` dispatch case calls setter, then `registerCleanup(surface, source_action, inverseFn)` per surface touched.
- [ ] `USAGE` block entry added at the right alphabetical / grouping position.
- [ ] `NEEDS_TARGET` entry added.
- [ ] Unit test for normalizer + dispatch happy-path.
- [ ] Manual verification line added to Workstream 10.

## `set_user_agent` extra items

- [ ] `uaBaseline` declared inside `runDaemon()`: `let uaBaseline = null;`.
- [ ] Lazy capture populated via `Runtime.evaluate('navigator.userAgent')` + `Runtime.evaluate('navigator.userAgentData.getHighEntropyValues([...])')` + reshape to `userAgentMetadata` shape.
- [ ] Registered cleanup replays `{ userAgent, userAgentMetadata }` via `Network.setUserAgentOverride`.
- [ ] `emulate_device` reuses the same `uaBaseline` closure; no double-capture.

## `emulate_device` extra items

- [ ] Workstream 1 surface list enforced as implementation gate.
- [ ] Per-surface `registerCleanup` calls after each CDP write resolves.
- [ ] Map replace-semantics tested: a subsequent `set_viewport` after `emulate_device` replaces the `device_metrics` entry cleanly.

## Verification

- [ ] Manual: set → SIGTERM → re-attach → no override remains (per command).
- [ ] Manual: `set_user_agent` → SIGTERM → re-attach → `navigator.userAgent` AND Sec-CH-UA-* headers return to baseline.
- [ ] Manual: `stop` after forced teardown failure returns the documented envelope with `stopAfter: true`.
- [ ] Manual: `stop` with a hanging teardown returns within 2-3 seconds with the synthetic `'<timeout>'` failure entry; daemon exits.
- [ ] Full `tests/unit/` suite passes on each commit.
- [ ] Issue 07 stateless-op tests unchanged.

## Post-merge

- [ ] Help text entries visible in `--help` output verified manually.
- [ ] Registry entry shape documented once in a comment at the Map declaration site; not re-documented anywhere else.

## Rebuttal Addendum

Read against Codex's independent implementation position in `implementation/codex.md`. Did not read Codex's rebuttal addendum. Note honestly: my own independent position above was written after I read `codex.md` during an initial file survey (the user asked directly for the rebuttal, so I needed to know both files' state first); the position is grounded primarily in `implementation/plan.md`, `planning/plan.md`, and the live `cdp-core.mjs` daemon body. Codex's content served as a cross-check, not a source.

### Where Codex and I align

- Surface-keyed registry, daemon-local in `runDaemon()`, no class, no module-level state.
- `source_action` is observability-only; no runtime branching on it.
- Preserve microtask fire-and-forget on passive paths; only `stop` awaits.
- `stopAfter: true` on both `stop` branches to keep socket-shutdown semantics unchanged.
- UA baseline capture must include client-hint metadata or the command doesn't land.
- `emulate_device` registers one cleanup per surface; no composite key.
- Strict execution order: surface inventory → primitives → passive shutdown → `stop` → `set_geolocation` → `set_viewport` → UA baseline + `set_user_agent` → `emulate_device`.
- Minimal test scaffolding; don't invent a daemon harness.
- CLI dispatch/help/NEEDS_TARGET have to move together per command.

### Where I push on Codex's position

1. **Testability — Codex treats it as a fallback, I treat it as a primary deliverable.** Codex's Position line 7 says: "If direct registry assertions become awkward, the smallest safe answer is one or two tiny pure helpers for drain-result shaping, not exposing the whole registry API." I agree with the conclusion but not with the "if it becomes awkward" framing. It IS awkward today — the registry lives in a closure and the existing test pattern imports named exports. Don't wait to discover this mid-Workstream-9. Factor `drainEntries` upfront in Workstream 2 as a named deliverable. Codex's rule is correct; my edit is to promote it from contingency to plan.

2. **UA metadata capture — Codex's safety valve is not a plan.** Codex says: "If the default client-hint metadata cannot be captured safely, stop that command from landing rather than guessing a restore shape." Correct safety posture. But the planning synthesis already names `Browser.getVersion` as a candidate, which per CDP spec does NOT return `userAgentMetadata`. The working path is `navigator.userAgentData.getHighEntropyValues(...)` via `Runtime.evaluate`. The implementation plan should name this call explicitly as the primary capture mechanism, not describe the blocker-path as the primary posture. Otherwise the execution agent starts with the wrong CDP call, burns a live-probe cycle, and then falls back. Give them the right starting point.

3. **Orphan cleanup promises after `stop` timeout race — Codex does not address this.** Risk #3 above is a concrete semantic gap. When `Promise.race([drain, timer])` concedes to the timer, in-flight cleanups keep running on the microtask queue. Per-entry `try`/`catch` catches most rejections, but synchronous throws inside the cleanup closure body (e.g. `fn` is not callable) bypass the catch because they happen before the `await`. `Promise.resolve().then(() => fn())` converts all throws into rejections. Codex's risk list covers drift and stopAfter preservation but omits orphan-proofing. Add it.

4. **Atomic commits — Codex recommends sequence but not commit boundaries.** Codex's "implement in strict order" is the right ordering. I'd go further: each step its own atomic commit inside the same PR, with tests per commit. This makes review genuinely incremental and lets a reviewer confirm each commit preserves behaviour or is additive in isolation. Codex doesn't argue against it; just doesn't say it. I want it in the brief.

5. **CLI drift — Codex names the risk generally; I want a per-command sub-checklist.** Codex's line 34: "CLI drift is easy here. New dispatch cases, help text, and NEEDS_TARGET membership have to move together or the new commands will be inconsistently wired." Correct risk. The mitigation is concrete: Workstreams 5, 6, 7, 8 each carry the four-item sub-checklist (dispatch / USAGE / NEEDS_TARGET / tests). Pin the line-number region for USAGE (~1480-1520) and NEEDS_TARGET (~1522) so it can't be missed.

6. **Blocker-branch explicitness — we agree; make it actionable.** Codex's Simpler Alternative lands at "if UA baseline proof is incomplete in live CDP, the correct response is to hold those commands back explicitly, not improvise a restore contract." I agree. Make it actionable: if the live probe fails, the execution agent marks `Status: Blocked` in plan.md with `Unblocks when:` naming the specific CDP capability that needs to exist. Don't improvise, don't silently ship a broken restore, don't stall the PR.

### Where I don't push

- Codex's framing that `source_action` is observability-only and must never drive runtime correctness is exactly right. This closes off tempting future extensions (retry policies, priority ordering, cleanup class flags) that would turn the registry into a policy engine. Keep it as metadata.
- Codex's point on preserving the `conn.end(payload, shutdown)` vs `conn.write(payload)` distinction (via `stopAfter: true`) is well-placed. This is the exact kind of subtle contract that drifts when an engineer "cleans up" the failure branch.
- Codex's rejection of module-level registry state is correct. The daemon is one-process-per-tab; closure scope is load-bearing.

### Net effect

No real fork. Six narrow tightenings to the implementation brief:

1. Workstream 2: add "factor a module-level pure exported `drainEntries(entries)` helper" as a named deliverable.
2. Workstream 4: add "orphan-proof the timeout race via `Promise.resolve().then(() => fn())` wrapper" plus corresponding unit test.
3. Workstream 7: pin UA metadata capture to `navigator.userAgentData.getHighEntropyValues(...)` via `Runtime.evaluate`, with explicit blocker-branch if unavailable.
4. Rollout Notes: commit-structure note — seven atomic commits inside one PR rather than monolithic.
5. Workstreams 5/6/7/8: per-command sub-checklist (dispatch / USAGE / NEEDS_TARGET / tests) with line-number regions pinned.
6. Risks section: name the blocker-branch formally so the execution agent has a defined path rather than improvising.

Synthesis can roll these directly into plan.md. None require user adjudication — all are narrow sub-decisions consistent with both consultant positions.

### Second-round rebuttal (against Codex's rebuttal addendum)

The workflow normally caps at one rebuttal pass before synthesis. This round exists at explicit user request. Read against Codex's `## Rebuttal Addendum` in `implementation/codex.md` only.

**Additional convergence Codex's rebuttal made explicit:**

- Orphan-proofing via `Promise.resolve().then(() => fn())` — Codex explicitly accepts: "exactly the kind of low-complexity safety improvement this issue should accept."
- UA metadata capture needs a concrete proof path, not a guessed restore — explicitly agreed: "cannot land on a guessed restore path."
- `emulate_device` surface inventory is a true gate, not a mental note — explicitly agreed.
- Timeout race is a real correctness surface — explicitly agreed.
- `stopAfter: true` preservation on both `stop` branches — explicitly agreed.
- `navigator.userAgentData` availability varies with browser/runtime conditions — Codex's valid tightening; my round 1 Risk #2 already named it but framed it as "might fail" rather than "must probe before coding". Codex's framing is sharper: require a concrete probe, require a documented blocker on failure, never silently demote cleanup to UA string only.

That narrows the delta to two real points.

**Fork 1: `drainEntries` export — primary deliverable vs conditional fallback.**

Codex: "acceptable if needed, but not a new architectural goal in itself... only export a pure drain helper if observable testing cannot be kept small without it."

Me (round 1): "Factor `drainEntries` upfront in Workstream 2 as a named deliverable."

On reflection Codex is narrowly right on framing. The goal is testing the observable contract, not shipping a specific exported symbol. Reframe against the actual test bar:

Workstream 9 mandates eight test cases. Three are `stop`-envelope behavioural tests — they work through observed command output. The remaining five (LIFO order, re-registration replaces, failure isolation, failure array shape, idempotent double-drain) are drain-internal contract tests.

To reach them without export, a test would register N surfaces via multiple override commands, force failures on some, call `stop`, inspect the failure array. Registering via override commands requires real CDP or a fake CDP. There is no fake CDP today; `tests/unit/` imports normalizers directly and does not have a harness. Building one is exactly the "daemon harness" both consultants rule out.

So the practical choice is: (a) export `drainEntries`, or (b) skip the five drain-internal unit tests and rely only on manual/integration verification plus the three `stop`-envelope command-path tests. Option (b) leaves LIFO order and re-registration replacement untested at unit level.

Narrowed position: export `drainEntries` is the smaller widening. Codex's framing accepted — but the conditional resolves true because the evidence bar is already met by Workstream 9's own test list. Synthesis should phrase it as a consequence, not a goal:

> If Workstream 9's drain-semantic tests (LIFO, re-registration, failure isolation, failure array shape, idempotent double-drain) cannot be written against a named export without inventing a daemon harness, factor `drainEntries(entries)` as a single module-level pure helper. Do not widen the public script surface further. Do not build a harness.

Same operative outcome as my round 1 position. Different framing. Codex's objection is satisfied by the phrasing — the export is a response to the test bar, not an independent architectural goal.

**Fork 2: commit structure — contract vs tactic.**

Codex: "Reviewer-atomic commits are a good execution tactic, but they are not the contract. The implementation brief should lock workstream ordering and verification requirements; the exact commit slicing can stay flexible."

Fair. I conflated ordering-contract with commit-slicing-tactic. The workstream boundaries are the reviewable gate; the commit count is not.

Narrowed position: demote the seven-atomic-commit shape from a locked contract to a rollout-style recommendation. The brief locks workstream ordering and per-workstream verification. Commit structure is execution style.

Operative synthesis line:

> Rollout Notes recommends splitting the PR into reviewer-atomic commits aligned to workstream boundaries. The brief's binding contract is workstream ordering plus per-workstream verification, not a specific commit count.

Same practical outcome; different load-bearing weight.

**Where Codex and I now fully agree after both rebuttals:**

- Surface-keyed registry, daemon-local, no class, no module-level registry state.
- Three registry primitives (`registerCleanup`, `unregisterCleanup`, `drainCleanups`) inside `runDaemon()` closure.
- `source_action` observability-only.
- Passive paths stay microtask fire-and-forget; only `stop` awaits with 2s timeout.
- `stopAfter: true` preserved on both `stop` branches.
- Orphan-proofing wrapper for the timeout race.
- UA metadata capture via concrete `navigator.userAgentData.getHighEntropyValues(...)` probe with mandatory pre-code live run; block the command if unavailable.
- `emulate_device` surface inventory is a hard workstream gate.
- Per-command sub-checklist for CLI drift (dispatch / USAGE / NEEDS_TARGET / tests).
- Strict execution ordering.
- Minimal test scaffolding; `drainEntries` export only as a test-bar consequence; no daemon harness.
- Formal blocker-status in plan.md with `Status: Blocked, Unblocks when: ...` format if UA metadata capture fails live.

**Remaining narrow sub-decisions for synthesis (no real forks):**

1. `drainEntries` export framing — conditional consequence of Workstream 9's test bar, not an independent architectural goal. Operative outcome: the helper lands because the test list requires it; the brief phrases it as Codex prefers.
2. Commit structure — Rollout-Notes recommendation, not brief contract.
3. UA metadata capture — mandatory pre-code live probe, result in Addendum Log, blocker on failure.
4. Orphan-proofing — unconditional in Workstreams 4 and 9.
5. Per-command sub-checklist — unconditional in Workstreams 5/6/7/8 with line-number regions pinned.
6. Blocker-branch — formal `Status: Blocked` marker when triggered.

No user escalation needed. Synthesis can close all six from the converged content above.

## Addendum Log

- Independent implementation position written against `implementation/plan.md`, inherited `planning/plan.md`, and `.claude/browser-core/scripts/cdp-core.mjs` lines 1130-1340 plus the `NEEDS_TARGET` / `USAGE` surfaces at lines 1500-1530. Cross-checked test pattern against `tests/unit/geolocation.test.mjs` (named-export import style, no harness).
- Transparency: the independent position was drafted after a preliminary read of `implementation/codex.md`. The read was performed before the user's explicit rebuttal ask was scoped correctly; Claude's independent position file was still a placeholder at that moment. The position above is grounded in the plan, the inherited planning brief, and the live repo — Codex's independent content served as a cross-check, not as a source. Drafting blind would have produced a substantively similar position because the planning synthesis already locked the design; the remaining variance is execution detail.
- Rebuttal addendum written against Codex's independent implementation position only. Codex's `## Rebuttal Addendum` was still pending at time of writing and was not read at that pass.
- Second-round rebuttal written at explicit user request against Codex's now-landed `## Rebuttal Addendum`. This breaks the workflow's normal "exactly one rebuttal round before synthesis" rule. Finding: two narrow framing gaps (drainEntries as primary vs conditional; commit structure as contract vs tactic). Both resolved by adopting Codex's framing without changing the operative outcome. Six sub-decisions locked for synthesis; no user escalation required.
