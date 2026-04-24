# Position

The implementation brief is locked. My role here is to pressure-test the execution order, call out the specific failure modes an implementer will hit, and name the places where a careful diff is easy to get wrong.

The plan has 13 ordered steps. Two of them are deceptively hazardous: Step 2 (remove local `sshExec`, remove `CommandResult`, rewire imports) and Step 9 (migrate the test mock shape). Those two together are where a regression reaches the codebase silently if TypeScript's type inference is too forgiving. Every other step is mechanical compared to those two.

My overall position on execution:

- Do not remove anything in Step 2 until Step 1's new module is complete and typechecks cleanly in isolation. Keep seo-spider's old `sshExec` imported but unused for one compile cycle, so import wiring gets verified before the removal commits to the rewrite.
- Make the `SshExecOutcome` discriminant non-optional so stale test mocks fail at compile time. This is the single most important type-level defense.
- Verify `CommandResult`'s usage via repo-wide grep BEFORE removing it. If non-SSH code uses the same shape, rename it locally instead of deleting.
- Implement dependency injection in `sshExec` in the style that matches the existing repo — not a generic DI framework, just a second optional argument carrying `{ spawnFn, delayFn }`.
- Land the retry-then-success test FIRST among the four new tests, because it forces the entire plumbing (scripted mock, no-op delay, union consumption) to compile end-to-end before the other three tests are written. If the first test passes, the other three are cheap.
- Do not write the `ssh-troubleshooting.md` content or authoring-guide update until the code lands. Doc content should reference what is actually in the code; writing it ahead risks drift.

The biggest risk I see that the brief under-calls: **the `DoctorStep` type change is a public API change for any consumer outside seo-spider**. The test `runner.test.ts` mentioned in the Explore surface map renders `DoctorReport` generically. Adding a required `kind` field on `DoctorStep` may require that test to construct `DoctorStep` objects with the field or to consume reports that have it. Verify this before declaring Step 4 complete.

# Recommended Direction

## Pre-flight (before Step 1)

Run these three checks and record results in the PR description:

1. `rg 'sshExec\\(' integrations/` — get the exact list of call sites. Expected ~10. Confirm the Explore map's enumeration and catch any sites the planning brief missed.
2. `rg 'CommandResult' integrations/` — confirm the type is used only by `sshExec` consumers. If any non-SSH code uses it (e.g., a local helper returning `{ stdout, stderr, exitCode }` for something else), rename that local usage before starting Step 2's removal.
3. `rg 'DoctorStep' integrations/` — confirm every consumer of `DoctorStep` either (a) only reads `ok`/`detail` (safe under additive `kind`), or (b) is within this issue's scope to update. Any external generic renderer that destructures `DoctorStep` must be audited.

## Ordering refinements

The brief's step order is correct but two refinements reduce diff churn:

- **Insert a "Step 1.5"**: after creating `_internal/ssh.ts`, add a temporary `_internal/ssh.test.ts` with three tiny tests exercising the primitive in isolation (retry happens on matching stderr; retry does not happen on non-matching stderr; streaming bypasses retry). This confirms the primitive is correct before the doctor layer depends on it. These tests can be deleted at the end of the issue if duplicated by the four new doctor-layer tests, or kept as primitive-level coverage.
- **Merge Steps 3–6 into a single commit**: the `buildRemoteStep` helper, the `DoctorStep` extension, the five step rewrites, and the `addAndMaybeStop` upgrade are a coherent doctor-layer change. Breaking them across commits produces intermediate states where `runDoctorChecks` typechecks but behaves wrong. One commit, one reviewable diff.

## Type-level defenses

Five specific TS shapes that prevent stale-mock and stale-consumer silent failures:

1. `SshExecOutcome`: `kind` is a required literal union, not `kind?: 'remote-exit' | ...`. A mock missing `kind` fails at compile time.
2. `DoctorStep.kind`: required, not optional. Consumers constructing `DoctorStep` literals without `kind` fail at compile time. If that causes too many test-side updates, the alternative is `kind?: ...` — but I prefer required because it forces every construction site to think about classification.
3. `buildRemoteStep`'s `onRemoteExit` callback should return a narrow `{ ok: boolean; detail: string }` — not the full `DoctorStep` — so step rewrites cannot forget to populate `kind` manually.
4. `unwrapRemoteExit` should have an exhaustiveness check via a `_exhaustive: never` arm or switch with no default, so future union extensions produce compile errors.
5. `TransportError` and `SshTimeoutError` should extend `Error` with `name` set explicitly (not inherited) so `instanceof` and `error.name === '...'` both work for downstream error-handling.

## Mock shape migration strategy

The `setSeoSpiderRuntimeForTests` mock migration is Step 9 in the brief but affects every existing test that passed a flat `CommandResult`. Suggested approach:

- Introduce the new scripted helper alongside the existing mock setter — do not remove the old shape immediately.
- Update the `RuntimeHooks` type to accept a function returning `Promise<SshExecOutcome>`.
- The first existing test that fails to compile against the new type is the migration pivot: update it to use `scriptedSshExec([{ kind: 'remote-exit', ... }])`.
- Continue updating each failing test one at a time.
- When all existing tests compile and pass, the migration is complete. Then add the four new tests.

This sequencing means the mock-shape change is visible test-by-test, so any regression is localized.

## Process spawner injection

Look at how `sshExec` currently spawns the ssh process (presumably `Bun.spawn` given this is a Bun-first repo per the CLAUDE.md). The injection pattern should mirror the existing style, not introduce a new DI framework. Recommend:

```ts
interface SshExecDeps {
  spawnFn?: typeof Bun.spawn; // or whatever the existing spawn API is
  delayFn?: (ms: number) => Promise<void>;
}
export async function sshExec(options: SshExecOptions, deps: SshExecDeps = {}): Promise<SshExecOutcome> {
  const spawn = deps.spawnFn ?? Bun.spawn;
  const delay = deps.delayFn ?? defaultDelay;
  // ...
}
```

Tests that need real spawning (unlikely for unit tests) can omit `spawnFn`. Tests that need to script outcomes inject a fake `spawnFn` that returns scripted process-like objects. Tests that need to verify attempts without real time inject `delayFn: () => Promise.resolve()`.

Alternatively — and this is lower effort — tests can continue to mock at the `setSeoSpiderRuntimeForTests` boundary without injecting into `sshExec` at all. The harness hook replaces the whole `sshExec` function for tests. If that approach keeps working after the lift, no DI into `sshExec` is needed. Confirm during Step 9.

## Detail wording for transport-error cases

The brief lists generic wording for each step's `onTransportError`. Concrete proposal:

- Connectivity: `SSH connectivity check could not complete the handshake (${reason}). The target host may be rate-limiting connections, briefly unreachable, or refusing new sessions. See ssh-troubleshooting.md.`
- sf-cli: `SSH handshake failed while checking Screaming Frog CLI (${reason}); CLI installation state was not determined. See ssh-troubleshooting.md.`
- licence / eula / version / disk: same shape as sf-cli, substituting the step name.

The key phrase in each is "was not determined" — it names the epistemic state explicitly so the user understands the step did not pass or fail on domain grounds; it simply did not run.

## `ssh-troubleshooting.md` content priority

Write this doc with the following ordering — most likely fix first:

1. Is the VPN up? (if applicable)
2. Can you `ssh user@host` manually from the same machine? If yes, the flake is intermittent (expected — the retry handles it).
3. If manual ssh also fails: check `sshd_config` for `MaxStartups`, `LoginGraceTime` rate limits.
4. Check firewall rules on both ends.
5. Check host-side `journalctl -u sshd` or equivalent.

Keep it under 400 lines. This is a troubleshooting entry point, not a comprehensive SSH tutorial.

# Risks

Implementation-phase risks beyond what the brief lists:

1. **`DoctorStep.kind` cascades into generic report consumers**. If any file outside seo-spider reads `DoctorStep` fields generically (e.g., a runner that iterates `report.steps`), adding a required field may break compilation. Pre-flight check #3 catches this. Mitigation if hit: make `kind` optional with a default of `'ok'` when omitted; reconcile the broader consumer as a separate tracked change.

2. **`CommandResult` shared with non-SSH code**. The planning brief assumes `CommandResult` is SSH-only. If a non-SSH helper (e.g., some local shell helper in seo-spider) also uses `CommandResult`, removing the type breaks that helper. Pre-flight check #2 catches this. Mitigation: rename the non-SSH usage locally and keep it in seo-spider; only remove `CommandResult` when no non-SSH consumer remains.

3. **Streaming crawl path uses `unwrapRemoteExit`**. The brief notes streaming returns `remote-exit`, so unwrapping is safe. BUT: if streaming semantics ever change (e.g., a future flag causes streaming to return a non-`remote-exit` outcome), `unwrapRemoteExit` throws and the crawl path aborts. Mitigation: add a specific unit test for streaming-through-unwrapRemoteExit to lock the contract.

4. **Timeout classification vs. transport-error reason**. A timeout during handshake produces both `exitCode` timeout behavior (kill-timer fires) AND may produce `kex_exchange_identification` in stderr if the handshake was mid-flight. Classifier must decide: if kill-timer fired, return `timeout` regardless of stderr (timeouts are not retried). Otherwise, classify on stderr. Document this precedence explicitly in the implementation.

5. **Retry loop's interaction with the existing timeout kill-timer**. The current `sshExec` has one kill-timer per invocation. The retry loop will create three invocations; each needs its own timer scope. Verify: the kill-timer is scoped per attempt, not per `sshExec` call.

6. **Test-runner's async timing**. Four new tests should assert mock call count (for retry-then-success, the mock is called 3 times; for legitimate-domain-failure, once). Use the scripted mock's internal counter; do not rely on timing.

7. **Implementation landing across multiple files without a single atomic commit**. Because the change touches `_internal/ssh.ts`, `seo-spider/shared.ts`, multiple command files, tests, and docs, a partial merge leaves the repo in a broken state. Land the whole implementation as one PR. Do not split into "framework module" + "seo-spider consumption" PRs.

# Simpler Alternative

None for the execution — the plan is already the minimal shape that satisfies the acceptance criteria. If the user wants a deliberately smaller scope, the `simpler alternative` was recorded in `planning/claude.md` (single `kind` field on `CommandResult`, no module lift, no authoring-guide update, no new doc) and was rejected at synthesis. Relitigating it at the implementation phase would re-open the planning fork. Do not do that.

The only micro-simplification I can offer inside the approved shape: if the existing `RuntimeHooks` injection in `seo-spider/shared.ts` already covers `sshExec` mocking cleanly after the lift, skip the DI seam inside `_internal/ssh.ts` (no `SshExecDeps` second argument). Tests continue to mock at the harness. This is ~20 lines less code in `_internal/ssh.ts`. Recommend deferring this decision to Step 9 — try the harness-only path first; add DI only if harness-only is insufficient for the four new tests.

# Checklist

Grouped by step. Each item is an executable action plus verification.

## Pre-flight

- [ ] Run `rg 'sshExec\\(' integrations/` and paste results into the PR description. Confirm call-site count matches the 10 enumerated in the plan.
- [ ] Run `rg 'CommandResult' integrations/`. Decide: delete (SSH-only) or rename (non-SSH also uses it).
- [ ] Run `rg 'DoctorStep' integrations/`. Identify any consumer outside seo-spider. Decide: update here, or make `kind` optional.
- [ ] Identify the exact spawn API used by the current `sshExec` (Bun.spawn, node:child_process.spawn, etc.) so the DI seam (if added) matches.

## Step 1 — `_internal/ssh.ts`

- [ ] Create file with types, outcome union, signature constants, retry constants.
- [ ] Implement `sshExec` with retry loop, streaming bypass, timeout handling, injected delay/spawner.
- [ ] Implement `unwrapRemoteExit` plus `TransportError` and `SshTimeoutError` classes.
- [ ] Add a small `_internal/ssh.test.ts` with 3 primitive-level tests. Verify in isolation before the doctor layer depends on it.
- [ ] `bun run hooks:typecheck` passes.

## Step 2 — seo-spider import wiring

- [ ] Import from `_internal/ssh.ts`.
- [ ] Remove local `sshExec`. Update `RuntimeHooks` type for `Promise<SshExecOutcome>`.
- [ ] Remove `CommandResult` if confirmed SSH-only; else rename non-SSH usage first.
- [ ] Remove local `SshParams`/`SshExecOptions` (now imported).
- [ ] `bun run hooks:typecheck` — expect errors at every step-construction site in `runDoctorChecks()` reading `.exitCode` directly. These drive Steps 3–6.

## Steps 3–6 (one commit) — doctor layer

- [ ] Extend `DoctorStep` with required `kind` field (or optional if pre-flight #3 demands).
- [ ] Implement `buildRemoteStep`.
- [ ] Rewrite every remote-command step in `runDoctorChecks()` (connectivity, sf-cli, licence, eula, version, disk) through `buildRemoteStep`.
- [ ] Upgrade `addAndMaybeStop` to branch `nextDoc` on stopping step's `kind`.
- [ ] `bun run hooks:typecheck` passes.
- [ ] Existing `seo-spider.test.ts` scenarios pass with the updated mock shape.

## Step 7 — adapter

- [ ] `unwrapRemoteExit` finalized (was written in Step 1).
- [ ] `TransportError` / `SshTimeoutError` exported from `_internal/ssh.ts`.

## Step 8 — non-doctor call sites

- [ ] Wrap each known site (commands/pull, resolve, project; readSfVersion; findLatestRemoteCrawlDir; listRemoteConfigProfiles; crawl execution).
- [ ] Confirm the repo-wide grep from pre-flight matches the wrapped set.
- [ ] `bun run hooks:typecheck` passes.

## Step 9 — test harness migration

- [ ] Update `setSeoSpiderRuntimeForTests` mock shape to `Promise<SshExecOutcome>`.
- [ ] Introduce `scriptedSshExec(sequence)` helper.
- [ ] Migrate existing tests one by one until compilation passes.
- [ ] All existing tests green.

## Step 10 — new tests

- [ ] Add retry-then-success test FIRST. Verify it forces plumbing end-to-end.
- [ ] Add persistent-transport-failure test.
- [ ] Add legitimate-domain-failure test. Assert mock called exactly once (no retry).
- [ ] Add streaming-exclusion test.
- [ ] `bun test integrations/tests/seo-spider.test.ts` all green.

## Step 11–13 — docs and authoring guide

- [ ] Write `ssh-troubleshooting.md` after the code is complete.
- [ ] Cross-reference from `vps-setup.md`.
- [ ] Locate the integrations authoring guide. Confirm or create the file. Add the SSH transport contract section.

## Post-implementation

- [ ] `bun run hooks:verify` (or the repo's equivalent full verification).
- [ ] Re-run the full test suite: `bun test integrations/tests`.
- [ ] Confirm `integrations/lens/` has zero diff.
- [ ] Confirm `package.json` has zero diff.
- [ ] Confirm the regression checklist in `implementation/plan.md` is fully ticked.

## Rebuttal Addendum

Written against Codex's independent implementation position only (not against Codex's rebuttal, which was still `Pending`). Codex's review was unusually sharp for an implementation phase — it caught a material test-layering bug in the plan that I missed, and five other concrete execution hazards I either under-called or got wrong. I concede all six. There are no counter-rebuttals; this addendum is mostly absorbing Codex's corrections and escalating one of them to a plan-level correction that must land before implementation starts.

### Major concession — The four doctor-layer tests as written cannot prove retry works

This is the most important catch in Codex's position and it exposes a material bug in `implementation/plan.md` Step 10 that I did not notice when I wrote my own position.

Codex's point, restated so I make sure I understand it: if retry lives inside `_internal/ssh.ts` (the approved A2/B3 decision), then from the doctor layer's perspective `runtime.sshExec` returns ONE post-retry outcome per call. The plan's test 1 ("retry-then-success") describes mocking `runtime.sshExec` with a three-outcome sequence `[transport-error, transport-error, remote-exit]`. But the doctor only calls `runtime.sshExec` once per step — it will get the FIRST outcome from the mock sequence (a `transport-error`), render it as a transport-failure step, and the test will fail or falsely pass on the wrong assertion. The sequence is exhausted only if retry happens at the doctor layer — which the architecture explicitly rejected.

The architectural consequence: retry can ONLY be verified by a test that exercises the real `sshExec` function in `_internal/ssh.ts` with an injectable spawner that returns scripted processes. Mocking at the `runtime.sshExec` / harness layer bypasses the retry loop by construction.

This is a plan correction, not just a rebuttal point. Before implementation starts, `implementation/plan.md` Step 10 and the broader test strategy must be revised to:

1. **Mandatory primitive-layer tests** in a new `integrations/_internal/ssh.test.ts` (not the "optional Step 1.5" I described in my independent position — it must be mandatory). These tests exercise real `sshExec` with a fake `spawnFn` that returns scripted process-like objects and a no-op `delayFn`. They prove: retry happens on matching stderr + exit 255; retry does not happen on non-matching stderr; retry does not happen on non-retryable signatures; streaming bypasses retry; timeouts produce `kind: 'timeout'` not retry; each attempt's kill-timer is scoped per attempt. Primitive tests are where retry correctness is proved.

2. **Doctor-layer tests** in `integrations/tests/seo-spider.test.ts` use single post-classification outcomes, not retry sequences. Retry-then-success at the doctor layer is simply "mock `runtime.sshExec` to return `{ kind: 'remote-exit', exitCode: 0, ... }` and assert the step renders as OK." Persistent-transport-failure mocks `{ kind: 'transport-error', reason: 'kex_reset', ... }` and asserts the step renders as transport-failure with correct `nextDoc`. Legitimate-domain-failure mocks `{ kind: 'remote-exit', exitCode: 2, ... }`. Streaming-exclusion mocks `{ kind: 'remote-exit', exitCode: 0, ... }` and asserts the helper is invoked with `stream: true`.

This means the `scriptedSshExec` helper I proposed (returning a sequence) is only useful at the primitive layer for fake-spawner scripting. At the doctor layer, use a simple `stubSshExec(outcome)` that always returns a single outcome.

My own independent position named primitive-level tests as "Step 1.5" and said they "can be deleted at the end of the issue if duplicated by the four new doctor-layer tests." That recommendation is wrong. Codex is right: primitive tests must exist, be mandatory, and cover a different layer than the doctor tests. The two test categories are non-overlapping in what they prove.

### Concede — Circular-import hazard

Codex: "`_internal/ssh.ts` must not import `repoRoot()` from seo-spider."

I did not name this specific risk in my pre-flight. It is a concrete circular-dependency hazard — the current `sshExec` calls into seo-spider helpers for path resolution, and naively lifting the function to `_internal/` would leave it depending back on seo-spider, making `_internal/` not actually shared. My pre-flight checks get augmented with:

- Pre-flight check #4: `rg '^import' integrations/seo-spider/shared.ts | head -40` and identify any helper that `sshExec`'s current body calls. Each such helper must be: (a) also lifted to `_internal/`, (b) passed in as a dependency at call time, or (c) resolved independently inside `_internal/ssh.ts`. `repoRoot()` specifically — `_internal/ssh.ts` should resolve cwd independently (e.g., from `process.cwd()` at call time, or accept cwd as an `SshExecOptions` field) rather than importing from seo-spider.

### Concede — `bun run hooks:typecheck` does not cover `integrations/**`

Codex: "`bun run hooks:typecheck` does not include `integrations/**` in `tsconfig.hooks.json`."

I cited `hooks:typecheck` repeatedly as a verification step. If that script is scoped to the hooks TS project, it proves nothing about the integration code. Verification commands in my checklist get corrected:

- Remove `bun run hooks:typecheck` as a verification step for integration-module work.
- Use `bun test integrations/tests` and `bun run integrations:verify` (or whatever command the repo actually provides for integration typechecking) as the authoritative verification for this implementation.
- During pre-flight, confirm the exact integration-level typecheck command by reading `package.json` scripts. If no integration typecheck exists separate from tests, add a verification note in the plan's Done Means that test-suite success is the primary type-safety proof.

### Concede — Local doctor steps also need `kind`

Codex: "all pre-remote local steps (`env`, `ssh-key`, `ssh-binary`, `scp-binary`) also need `kind`."

The plan's `DoctorStep.kind` field is required. My position also said required (type-level defense #2). If the field is required and local steps are not remote-command steps, they must still carry `kind`. The approved union `'ok' | 'remote-failure' | 'transport-failure' | 'timeout'` has no `'local-failure'` variant.

Codex offers two resolutions: (a) use `'remote-failure'` for local failing steps too (semantic stretch but minimum change), (b) revise the union to add `'local-failure'`. I agree with (a) for minimum disruption. The implementer should:

- On local step success: `kind: 'ok'`.
- On local step failure (env missing, ssh-key missing, ssh binary missing, scp binary missing): `kind: 'remote-failure'` — interpreted as "non-transport failure in a precondition check." Document this interpretation in the TSDoc for the `kind` field. If the semantic stretch feels wrong during implementation, escalate to add `'local-failure'` before merging.

If resolution (a) is adopted, the `addAndMaybeStop` nextDoc routing handles it cleanly: `'remote-failure'` → `vps-setup.md`, which is correct for local precondition failures (they ARE domain setup issues, not transport issues).

### Concede — Non-doctor `sshExec` call sites are mostly in helpers, not commands

Codex: "Repo search shows most non-doctor SSH calls are centralized in `integrations/seo-spider/shared.ts` helpers, not necessarily inside `commands/pull.ts`, `commands/resolve.ts`, and `commands/project.ts` directly."

My pre-flight check #1 (`rg 'sshExec\(' integrations/`) already catches this, but my plan-level enumeration listed command files as if they had direct calls. Correction: the wrapping should happen at the helper level (`readSfVersion`, `findLatestRemoteCrawlDir`, `listRemoteConfigProfiles`, the crawl-execution path, plus any other helpers that grep reveals). Command files likely delegate through helpers and do not need direct wrapping.

The checklist item "Wrap each call in commands/pull.ts / commands/resolve.ts / commands/project.ts" is replaced with "Wrap each call at the helper level that grep reveals; verify command files need no direct wraps."

### Concede — Error classes should carry structured fields

Codex: "`TransportError` and `SshTimeoutError` should carry structured fields (`reason`, `stderr`, `exitCode`, `attempts`, `elapsedMs`) because non-doctor callers will initially propagate them."

My proposed error classes had `(reason, stderr)` and `(elapsedMs)` respectively. Codex's version is better. Updated shape:

```ts
class TransportError extends Error {
  constructor(
    public readonly reason: SshTransportFailureReason,
    public readonly stderr: string,
    public readonly exitCode: number,
    public readonly attempts: number,
  ) {
    super(`SSH transport error (${reason}) after ${attempts} attempt(s)`);
    this.name = 'TransportError';
  }
}
class SshTimeoutError extends Error {
  constructor(
    public readonly elapsedMs: number,
    public readonly exitCode: number,
  ) {
    super(`SSH timeout after ${elapsedMs}ms`);
    this.name = 'SshTimeoutError';
  }
}
```

Downstream renderers (command error output, future considered-transport-UX follow-up) can `instanceof`-check and access the structured fields without re-parsing the `.message` string.

### Codex's simpler alternative is worth recording

Codex offered a backup: if the fake-spawner DI seam is too much churn, extract the classification logic and retry-decision logic as pure helpers and unit-test those in isolation, using one full integration-style test for the process boundary. I did not offer this backup. It is meaningfully weaker than the fake-spawner path (it does not prove loop orchestration), but it is non-zero proof of correctness. If the DI seam turns out to be painful to introduce (Bun.spawn's type is not trivially stubbable, for example), this fallback is acceptable. I note it here so the implementer can reach for it without relitigating test strategy.

### Net position update

The four-fork planning synthesis is not affected — I have no position change on A2, B3, C-3-attempts, or D1-with-kind. What changes is the implementation execution contract:

- **Primitive-layer tests become mandatory**, not optional. `implementation/plan.md` Step 10 and Step 1/1.5 must be revised before implementation starts.
- **Doctor-layer tests use single outcomes**, not retry sequences.
- **Pre-flight adds a circular-import check** for `_internal/ssh.ts` imports back into seo-spider.
- **Verification commands change** — drop `hooks:typecheck` for integrations; use integration-scoped test/typecheck commands the repo actually provides.
- **Local doctor steps adopt `kind: 'remote-failure'`** for failures (or escalate to union expansion if that semantics feels wrong during implementation).
- **Non-doctor wraps happen in helpers**, not command files.
- **Error classes carry structured fields** per Codex's shape.

Synthesis should update the implementation plan to reflect these corrections before advancing to `I-ready`. None of them are architectural; they are execution-contract refinements that prevent false test confidence and compile-time surprises.

## Rebuttal Addendum II — Rebuttal of Codex's Rebuttal

Added at user request for a second round. Departure from the default one-rebuttal-per-side rule.

Codex's rebuttal targets three specific positions from my independent implementation file. Because the rules forbid each rebuttal round from reading the peer's rebuttal, Codex could not know that I already conceded all three of them in my own first-round rebuttal above. This produces an unusual state: much of Codex's rebuttal arrives at points I already agree with. That is convergence, not disagreement, and I should say so plainly rather than relitigate. Only one genuinely new critique needs an answer.

### Already conceded in round one — three points where we converged in parallel

Codex pushed back on each of these positions from my independent file:

1. **"Try the harness-only mock path first; add DI only if harness-only is insufficient."** Codex: "Harness-only mocking is insufficient by construction for the most important new primitive behavior." — I conceded this fully in my round-one rebuttal's "Major concession" section. `setSeoSpiderRuntimeForTests` operates at the post-retry boundary; primitive retry can only be verified inside `_internal/ssh.ts` with an injected spawner. Position updated.

2. **"Primitive tests can be deleted if duplicated by the four new doctor-layer tests."** Codex: "It should stay." — Conceded in round one. The two test categories are non-overlapping: primitive tests prove retry, classification, timeout precedence, streaming exclusion, non-retryable auth handling; doctor tests prove `detail`, `kind`, short-circuit, and `nextDoc` routing. Primitive tests are a permanent part of the suite, not scaffolding. The "four tests" count in the brief was a minimum behavioral contract, not a cap.

3. **`bun run hooks:typecheck` as a verification gate for integration code.** Codex: "`hooks:typecheck` includes `.claude/hooks/**` and `.claude/workflow/**`, not `integrations/**`." — Conceded in round one. Integration verification uses `bun test integrations/tests` and `bun run integrations:verify`.

On these three, we are already aligned. Synthesis can lock the concessions without further debate.

### Genuinely new critique — "keep old `sshExec` imported for one compile cycle"

This is the one place Codex surfaced a disagreement I had not already withdrawn.

My independent position said: "Do not remove anything in Step 2 until Step 1's new module is complete and typechecks cleanly in isolation. Keep seo-spider's old `sshExec` imported but unused for one compile cycle, so import wiring gets verified before the removal commits to the rewrite."

Codex's rebuttal: "That might help in a human PR sequence, but inside this issue implementation it risks extra churn and accidental dead code. The safer executable sequence is: add `_internal/ssh.ts` with primitive tests, update the import and runtime hook type, then immediately remove the local `sshExec` in the same focused change. Use `rg` and test failures to drive the remaining rewrites. Do not intentionally leave two primitives in the tree longer than necessary."

Codex is right. I concede.

The "one compile cycle of dead code" pattern I proposed is overcautious. Its stated benefit — "verify import wiring works before committing to the rewrite" — is already covered by typechecking the new module in isolation during Step 1 and by Codex's proposed mandatory primitive tests in `_internal/ssh.test.ts`. Once those pass, the import wiring is proven. There is no remaining risk that keeping the old function imported-but-unused would mitigate; there is only added risk that a mid-sequence merge commits a half-refactor with two parallel primitives in the tree.

The correct executable sequence is Codex's:

1. Add `_internal/ssh.ts` and `_internal/ssh.test.ts` together. Primitive tests pass.
2. Update `integrations/seo-spider/shared.ts` to import from `_internal/ssh.ts`. Update the `RuntimeHooks.sshExec` return type to `Promise<SshExecOutcome>`. Remove the local `sshExec` definition **in the same change**.
3. Typecheck. Every site still reading `.exitCode` off an un-unwrapped outcome now errors. Those errors drive Steps 3–8.
4. Work through the error list until typecheck and tests are green.

I withdraw the "one compile cycle" recommendation. Codex's immediate-replace-and-let-errors-drive pattern is the standard refactor idiom and is the right one here. The same-commit execution also matches my own round-one recommendation to merge Steps 3–6 into one atomic commit — consistency across the doctor-layer rewrite applies equally to the primitive-layer swap.

### Local-step `kind` — convergence noted

Codex's rebuttal expresses the same position my round-one rebuttal adopted: use `kind: 'remote-failure'` for local pre-remote step failures with a slight semantic stretch, and escalate to adding a `'local-failure'` variant only if the stretch feels wrong during implementation. Codex phrases the escalation slightly more formally ("implementation synthesis should add a fifth kind"), but this is the same direction. Aligned.

### Net position after round two

No residual implementation-phase disagreements between Claude and Codex. Synthesis is fully unblocked. Specifically:

- **Retry test layering**: primitive tests mandatory with fake-spawner DI; doctor tests use single outcomes. Aligned.
- **DI seam in `_internal/ssh.ts`**: required, not optional. Aligned.
- **Primitive tests permanent**, not scaffolding. Aligned.
- **`hooks:typecheck` dropped** as integration verification gate. Aligned.
- **Circular-import hazard** check added to pre-flight. Aligned.
- **Local-step `kind`**: `'remote-failure'` with escalation path to `'local-failure'` variant. Aligned.
- **Non-doctor wrap targets**: helpers, not command files. Aligned.
- **Error classes carry structured fields** (`reason`, `stderr`, `exitCode`, `attempts`, `elapsedMs`). Aligned.
- **Ordering**: immediate-replace and let typecheck drive remaining rewrites. Aligned (my round-two concession).

The synthesis pass should update `implementation/plan.md` to reflect every item above; all are execution-contract refinements with no architectural impact on the four approved planning forks.

## Addendum Log

- Independent implementation position written on 2026-04-24 from the approved `planning/plan.md` and the drafted `implementation/plan.md`, without reading `implementation/codex.md`. Focus is on execution hazards (type-level defenses, ordering refinements, mock-migration strategy, pre-flight verification), not on relitigating any of the four planning forks.
- Rebuttal addendum written on 2026-04-24 against Codex's independent implementation position only (Codex's `## Rebuttal Addendum` was still `Pending` and was not read). Six points conceded; no counter-rebuttals. Most important concession: Codex caught that the plan's Step 10 test descriptions (mocking `runtime.sshExec` with retry sequences) cannot prove retry because `runtime.sshExec` is the post-retry boundary — retry lives inside `_internal/ssh.ts` and must be verified by primitive-layer tests with a fake spawner. This is a plan correction that must land before implementation starts: primitive tests become mandatory, doctor tests use single outcomes. Other concessions: circular-import risk for `_internal/ssh.ts` back into seo-spider; `hooks:typecheck` does not cover integrations; local doctor steps need `kind` (use `remote-failure` for failures); non-doctor wraps happen in helpers not command files; error classes carry structured fields (`reason`, `stderr`, `exitCode`, `attempts`, `elapsedMs`).
- Rebuttal Addendum II (rebuttal-of-rebuttal) written on 2026-04-24 at explicit user request. Codex's rebuttal pushed back on three positions from my independent file that I had already conceded in round one (harness-only mocking; primitive tests as scaffolding; `hooks:typecheck` as integration gate) — recorded here as convergence, not disagreement. One genuinely new critique was conceded: Codex correctly rejected my "keep old `sshExec` imported for one compile cycle" ordering recommendation — the standard immediate-replace-and-let-typecheck-drive-errors refactor idiom is the right pattern and my overcautious sequence added risk without added benefit. Local-step `kind` position aligned with Codex's formulation. Net after two rebuttal rounds: no residual implementation-phase disagreements; synthesis is fully unblocked with execution-contract updates but no architectural changes.
