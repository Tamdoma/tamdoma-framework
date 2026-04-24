# Implementation Plan — fix-spider-doctor

## Inherited Intent Snapshot

- **Requested change**: Lift the SSH execution primitive out of `integrations/seo-spider/shared.ts` into a new shared module `integrations/_internal/ssh.ts`. Return a classified discriminated-union outcome (`remote-exit` / `transport-error` / `timeout`) instead of a flat `{ stdout, stderr, exitCode }`. Add bounded retry (3 attempts, linear 250/500 ms backoff) for `exitCode === 255` paired with a narrow retryable-stderr allow-list. Rewrite every remote-command doctor step in `runDoctorChecks()` through a new `buildRemoteStep` helper that reads the outcome and produces a faithful `DoctorStep`. Upgrade `addAndMaybeStop` to route `nextDoc` on the stopping step's classification. Wrap every non-doctor `sshExec` call site (in seo-spider helpers) in an `unwrapRemoteExit` adapter that throws typed transport/timeout errors.
- **Execution outcome sought**: `seo-spider doctor` stops rendering transient SSH handshake failures as domain remediation text. The `sf-cli` step and every other remote-command step produces transport-specific `detail` wording when the local `ssh` client exits 255 due to handshake reset, banner exchange failure, connection abort, or connection timeout. A previously-passing connectivity step no longer guarantees that every subsequent step will trust its own `exitCode`. When transport flakes and then recovers inside the retry window, doctor reports the step as OK with no retry noise visible to the user. When transport persists past retries, doctor emits a transport-labeled step and points `nextDoc` at a new `ssh-troubleshooting.md` instead of `vps-setup.md`.
- **Why this implementation matters now**: A real user following a misleading domain remediation path wasted time reinstalling already-installed software. The defect compounds across integrations because any future SSH-backed integration that copies the current primitive inherits the bug silently. Fixing in a shared `_internal/` module closes that copy-paste path at the same time as fixing the user-visible defect.
- **Constraints and exclusions**: Do not mask transport errors as OK. Do not broaden retry to cover legitimate non-zero domain exits. Do not retry `stream: true` calls (their captured stderr is empty so classification is impossible). Do not change the remote PowerShell scripts. Do not introduce SSH control-master / multiplexing. Do not parallelize doctor steps. Do not add non-SSH network probes. Do not redesign `pull`/`resolve`/`project` user-facing transport UX (tracked as a follow-up). Do not move `scpDownload` — it stays in `integrations/seo-spider/shared.ts` with its existing 2-attempt retry. `_internal/ssh.ts` MUST NOT import anything from `integrations/seo-spider/*` (no circular path via `repoRoot()` or similar).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: one helper (`buildRemoteStep`) replaces five repeated `ok = (exitCode === 0)` idioms; retry lives only inside the primitive; the test harness mock shape changes once, not twice; `sshExec` accepts a second optional `SshExecDeps` argument for primitive-level test injection (not a generic DI framework).
- **Execution trigger**: Planning synthesis was approved. Implementation-phase consultation is synthesized. This brief is the execution contract.

## Implementation Scope

- Create `integrations/_internal/ssh.ts` (new file) — owns SSH types, classified outcome union, typed transport/timeout error classes, retry policy, `sshExec` with injectable deps, and `unwrapRemoteExit`.
- Create `integrations/_internal/ssh.test.ts` (new file) — **mandatory** primitive-layer tests exercising `sshExec` directly through a fake spawner. This file is permanent, not scaffolding.
- Modify `integrations/seo-spider/shared.ts` — import the lifted primitive; remove local `sshExec`; add `buildRemoteStep` helper; extend `DoctorStep` type with `kind`; rewrite every remote-command step in `runDoctorChecks()`; ensure every local/pre-remote doctor step also carries a `kind`; upgrade `addAndMaybeStop` for transport-aware `nextDoc`.
- Wrap every non-doctor `sshExec` call site in seo-spider — these live in shared helpers (`readSfVersion`, `findLatestRemoteCrawlDir`, `listRemoteConfigProfiles`, the crawl-execution path), confirmed by pre-flight grep. Command files (`pull.ts`, `resolve.ts`, `project.ts`) are expected to delegate through helpers; verify they need no direct wraps.
- Modify `integrations/tests/seo-spider.test.ts` mock harness (`setSeoSpiderRuntimeForTests`) to produce `SshExecOutcome`, plus add four doctor-layer tests (single post-classification outcomes, not retry sequences).
- Create `integrations/seo-spider/docs/ssh-troubleshooting.md` (new file) — written AFTER code is settled so wording matches emitted reasons.
- Cross-reference the new doc from `integrations/seo-spider/docs/vps-setup.md`.
- Update the integrations authoring guide with the SSH transport contract.

## Non-Goals

- Moving `scpDownload` to `_internal/ssh.ts`.
- Redesigning any `DoctorStep` field other than adding `kind`.
- Changing the `DoctorReport` top-level shape beyond `nextDoc` routing.
- Redesigning user-facing transport UX for `pull`, `resolve`, `project`.
- Lens integration changes.
- Changing doctor step ordering or required/optional semantics.
- Adding new runtime dependencies.
- Introducing a generic DI framework — the `SshExecDeps` seam is a single optional second argument, nothing more.

## Deliverables

1. `integrations/_internal/ssh.ts` — new module owning SSH types, outcome union, signature constants, retry policy, `sshExec` with `SshExecDeps` seam, explicit `timedOut` tracking, typed error classes with structured fields, and `unwrapRemoteExit`.
2. `integrations/_internal/ssh.test.ts` — **mandatory permanent** primitive-layer tests: retry-then-success (fake spawner returns `exit 255` + retryable stderr twice then success; assert 3 spawns, 2 delays, final `remote-exit`), persistent-transport-failure, non-retryable auth failure (short-circuits to `remote-exit`), timeout precedence (kill-timer fires regardless of stderr), streaming bypass (single attempt, unclassified), per-attempt timer scope.
3. `integrations/seo-spider/shared.ts` — imports from `_internal/ssh.ts`; hosts `buildRemoteStep`, extended `DoctorStep`, refactored `runDoctorChecks()` step construction, transport-aware `addAndMaybeStop`. Every local doctor step (`env`, `ssh-key`, `ssh-binary`, `scp-binary`) carries a `kind`.
4. Every non-doctor `sshExec` caller in seo-spider helpers wrapped or union-aware.
5. `integrations/tests/seo-spider.test.ts` with updated mock harness and four doctor-layer tests: retry-then-success (outcome = `remote-exit` exit 0 — retry happened below the mock and is invisible here by construction), persistent-transport-failure, legitimate-domain-failure, streaming-exclusion.
6. `integrations/seo-spider/docs/ssh-troubleshooting.md` — user-facing transport-failure remediation doc, authored after emitted reason labels are finalized in code.
7. `integrations/seo-spider/docs/vps-setup.md` — cross-reference to the new doc.
8. Authoring-guide entry documenting the SSH transport contract.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Specifically:

- One helper (`buildRemoteStep`) replaces five repeated `ok = (exitCode === 0)` idioms.
- Retry lives in exactly one place (`_internal/ssh.ts`).
- `unwrapRemoteExit` is a thin ~10-line exhaustive switch, not a wrapping framework.
- `sshExec` accepts `(options, deps?: SshExecDeps)`. `SshExecDeps` is `{ spawn?, delay?, cwd? }` — optional fields with real defaults. No module-level overrides, no globals.
- `DoctorStep` grows exactly one field; `ok: boolean` stays canonical.

## Risks

1. **False test confidence on retry**. Mocking `runtime.sshExec` at the seo-spider harness layer cannot prove retry — that layer IS the post-retry boundary. Mitigation: primitive-layer tests in `_internal/ssh.test.ts` are mandatory and exercise `sshExec` below `RuntimeHooks` via a fake spawner. Doctor-layer tests use single post-classification outcomes.

2. **Circular-import hazard**. Current `sshExec` calls `repoRoot()` from seo-spider. Naively lifting it would leave `_internal/ssh.ts` depending back on seo-spider, defeating the whole point. Mitigation: pre-flight check #4 enumerates every helper the current `sshExec` body calls. `cwd` is either resolved independently inside `_internal/` (e.g., `process.cwd()` at call time) or accepted as an `SshExecDeps.cwd` / `SshExecOptions.cwd` field — never imported from seo-spider.

3. **`DoctorStep.kind` cascades into generic report consumers**. If any file outside seo-spider reads `DoctorStep` fields generically, a required `kind` may break compilation. Pre-flight check #3 identifies consumers. Mitigation if hit: make `kind` optional with a default of `'ok'` when omitted; preferred remains required.

4. **`CommandResult` shared with non-SSH code**. Planning assumes SSH-only. Pre-flight check #2 confirms. Mitigation: rename non-SSH usage locally before removing the type.

5. **Test-mock cascade**. Mock shape changes union-wide. Mitigation: `SshExecOutcome.kind` is required-non-optional; stale flat-shape mocks fail at compile time.

6. **Backoff real-time sleep in tests**. Mitigation: `SshExecDeps.delay` defaults to real `setTimeout`; tests inject `() => Promise.resolve()`.

7. **`unwrapRemoteExit` throwing in code paths that currently assume success**. Non-doctor helpers currently read `result.exitCode` and branch or fail. After wrapping, `unwrapRemoteExit` throws typed errors on transport/timeout. Mitigation: error classes carry structured fields (`reason`, `stderr`, `exitCode`, `attempts`, `elapsedMs`) so downstream renderers can `instanceof`-check and surface structured information without re-parsing `.message`. Propagation is strictly better than today's behavior of rendering transport failures as domain failures.

8. **Timeout classification vs. transport-error reason**. A timeout during handshake may produce both kill-timer firing AND `kex_exchange_identification` in stderr. Classifier precedence: if `timedOut === true` when the process settles, return `{ kind: 'timeout' }` regardless of stderr. Otherwise classify on stderr.

9. **Per-attempt timer scope**. Retry loop creates three invocations; each needs its own kill-timer scope. Verify during Step 1.

10. **Bun process typing resistance to fake spawner**. If `Bun.spawn`'s type proves impractical to stub, fall back to: (a) export a pure `classifyOutcome(stderr, exitCode, timedOut)` helper and a pure `shouldRetry(outcome, attempt)` helper, unit-test those, and (b) keep ONE higher-level process-boundary test. Record residual risk (loop orchestration — spawn invocation count, delay count, per-attempt timer scope — is not proven in fallback mode). **This fallback is acceptable only if the fake-spawner path is genuinely unreasonable**; do not default to it.

11. **Authoring-guide drift**. Deliverable 8 is in scope.

12. **`nextDoc` deep-link audit**. Existing deep-links to `vps-setup.md` keep working; `ssh-troubleshooting.md` is additive. Low risk.

## Verification Contract

The authoritative verification gates for this issue are:

- `bun test integrations/tests` — runs both the existing doctor tests and the four new ones.
- `bun test integrations/_internal` (or equivalent) — runs the new mandatory primitive tests.
- `bun run integrations:verify` — repo's integration-level verification script (confirm exact name during pre-flight).

**Do NOT use `bun run hooks:typecheck` as a gate for integration code.** That script's `tsconfig.hooks.json` includes `.claude/hooks/**` and `.claude/workflow/**`, not `integrations/**`. If the implementer wants TypeScript-only coverage for integrations, add or use an integration-specific typecheck rather than assuming `hooks:typecheck` covers these files.

## Ordered Execution Structure

Execute in this order. Each step has explicit verification before moving on.

### Pre-flight (before Step 1)

Run these checks and record results in the PR description:

1. `rg 'sshExec\(' integrations/` — exact list of call sites. Confirm the enumeration. Identify which sites are in helpers (expected: most) vs command files (expected: none direct).
2. `rg 'CommandResult' integrations/` — confirm SSH-only. If any non-SSH code uses it, rename that local usage before Step 3.
3. `rg 'DoctorStep' integrations/` — identify any consumer outside seo-spider that reads fields generically. If found, decide: update here, or make `kind` optional.
4. `rg '^import' integrations/seo-spider/shared.ts | head -40` and cross-reference against the current `sshExec` body — identify every helper the primitive currently calls back into (`repoRoot()`, etc.). Each such dependency must be either lifted, inlined, or accepted via `SshExecDeps` / `SshExecOptions`. `_internal/ssh.ts` MUST NOT import from `integrations/seo-spider/*`.
5. Identify the exact spawn API currently used (expected: `Bun.spawn`) so the `SshExecDeps.spawn` seam matches.
6. Confirm the repo's integration verification command(s) by reading `package.json` scripts. Record the exact commands.

### Step 1 — Create `integrations/_internal/ssh.ts`

- Define `SshParams`, `SshExecOptions` types (moved from seo-spider/shared.ts).
- Define `SshTransportFailureReason` literal union: `'kex_reset' | 'connection_reset' | 'connection_aborted' | 'connection_closed' | 'banner_exchange' | 'connect_timeout'`.
- Define `SshExecOutcome` discriminated union with **required** `kind`:
  - `{ kind: 'remote-exit'; stdout: string; stderr: string; exitCode: number }`
  - `{ kind: 'transport-error'; stdout: string; stderr: string; exitCode: number; reason: SshTransportFailureReason; attempts: number }`
  - `{ kind: 'timeout'; stdout: string; stderr: string; exitCode: number; elapsedMs: number }`
- Define `RETRYABLE_SIGNATURES` as a frozen array of `{ pattern: string; reason: SshTransportFailureReason }` pairs covering the 6 allow-listed signatures. Pattern match is case-insensitive substring.
- Define `NON_RETRYABLE_SIGNATURES` as a frozen string array covering the 5 non-retryable patterns.
- Define `MAX_SSH_ATTEMPTS = 3` and `RETRY_BACKOFF_MS = [250, 500]` as named exported constants.
- Define the `SshExecDeps` seam:
  ```ts
  export interface SshExecDeps {
    spawn?: typeof Bun.spawn; // or the repo's actual spawn API
    delay?: (ms: number) => Promise<void>;
    cwd?: string;
  }
  ```
- Implement `sshExec(options: SshExecOptions, deps: SshExecDeps = {}): Promise<SshExecOutcome>`. Defaults: real `Bun.spawn`, real `setTimeout`-based delay, `cwd` from `process.cwd()` or the `options.cwd` override. **Do not import `repoRoot()` or any seo-spider helper.**
- Retry loop: each attempt runs spawn; captures stdout/stderr/exitCode; tracks an explicit `timedOut` flag that is set **before** `proc.kill()` fires. When the process settles:
  - If `timedOut === true` → classify as `{ kind: 'timeout', elapsedMs }` regardless of stderr. No retry.
  - Else if stderr matches a `NON_RETRYABLE_SIGNATURES` pattern → classify as `{ kind: 'remote-exit' }` with the failing `exitCode` preserved so the user sees auth/config failure immediately. No retry.
  - Else if `exitCode === 255` and stderr matches a `RETRYABLE_SIGNATURES` pattern and `attempt < MAX_SSH_ATTEMPTS` and `options.stream !== true` → delay `RETRY_BACKOFF_MS[attempt - 1]`, increment attempt, loop.
  - Otherwise → classify as `{ kind: 'remote-exit' }`.
  - If retry loop exits with a still-matching retryable signature → `{ kind: 'transport-error', reason, attempts }`.
- Each retry attempt gets its own kill-timer scope — do not reuse a single timer across attempts.
- Streaming path (`options.stream === true`): `stdio: 'inherit'`, single attempt, no classification beyond `remote-exit`. Return `{ kind: 'remote-exit', stdout: '', stderr: '', exitCode }`. Inline comment explaining why.
- Implement `unwrapRemoteExit` with an exhaustive switch (no default arm; rely on the union to flag future additions):
  ```ts
  export function unwrapRemoteExit(outcome: SshExecOutcome): { stdout: string; stderr: string; exitCode: number } {
    switch (outcome.kind) {
      case 'remote-exit': return outcome;
      case 'transport-error': throw new TransportError(outcome.reason, outcome.stderr, outcome.exitCode, outcome.attempts);
      case 'timeout': throw new SshTimeoutError(outcome.elapsedMs, outcome.exitCode);
    }
  }
  ```
- Implement typed error classes with **structured fields** and explicit `name`:
  ```ts
  export class TransportError extends Error {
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
  export class SshTimeoutError extends Error {
    constructor(
      public readonly elapsedMs: number,
      public readonly exitCode: number,
    ) {
      super(`SSH timeout after ${elapsedMs}ms`);
      this.name = 'SshTimeoutError';
    }
  }
  ```

**Verification**: module typechecks in isolation; no imports from `integrations/seo-spider/*`.

### Step 2 — Create `integrations/_internal/ssh.test.ts` (MANDATORY)

This file is **permanent**, not scaffolding. Doctor-layer tests cannot prove retry.

Tests (each injects a no-op `delay` and a fake `spawn` that returns scripted process-like objects):

1. **retry-then-success**: fake spawner scripts `[exit 255 + kex stderr, exit 255 + kex stderr, exit 0 + success stdout]`. Assert: `spawn` called exactly 3 times, `delay` called exactly 2 times with `[250, 500]`, final outcome is `{ kind: 'remote-exit', exitCode: 0, ... }`.
2. **persistent-transport-failure**: fake spawner scripts three consecutive `exit 255 + kex stderr`. Assert: `spawn` called 3 times, outcome is `{ kind: 'transport-error', reason: 'kex_reset', attempts: 3 }`.
3. **non-retryable-auth**: fake spawner scripts `exit 255 + "Permission denied"`. Assert: `spawn` called exactly once, no retry, outcome is `{ kind: 'remote-exit', exitCode: 255 }` with the original stderr preserved.
4. **timeout-precedence**: fake spawner simulates a long-running process; kill-timer fires; stderr happens to contain a kex signature. Assert: outcome is `{ kind: 'timeout' }`, NOT `{ kind: 'transport-error' }`. No retry.
5. **streaming-bypass**: call `sshExec({ ..., stream: true })` with a fake spawner scripting `exit 255 + kex stderr`. Assert: `spawn` called exactly once, outcome is `{ kind: 'remote-exit', exitCode: 255, stdout: '', stderr: '' }`.
6. **per-attempt timer scope**: across a 3-attempt retry-then-success, assert each attempt's timer is created and cleared independently (no cross-attempt leakage).

**Verification**: `bun test integrations/_internal/ssh.test.ts` all green.

### Step 3 — Replace local `sshExec` in `integrations/seo-spider/shared.ts` (immediate-replace)

Do **not** keep the old `sshExec` imported-but-unused. Immediate replace in one focused change, then let typecheck errors drive Step 4.

- Remove the local `sshExec` definition at lines 438–471.
- Remove the local `SshParams`, `SshExecOptions` type definitions (now imported).
- Remove the local `CommandResult` interface at line 57 if pre-flight #2 confirms SSH-only usage. If non-SSH code shares the shape, rename the non-SSH usage locally first.
- Import from `_internal/ssh.ts`: `sshExec`, `SshExecOutcome`, `SshParams`, `SshExecOptions`, `SshTransportFailureReason`, `unwrapRemoteExit`, `TransportError`, `SshTimeoutError`, relevant constants.
- Update `RuntimeHooks` at `shared.ts:104–109` so the injected `sshExec` returns `Promise<SshExecOutcome>`.
- Keep `scpDownload` definition at `shared.ts:476` in place.

**Verification**: typecheck. Every site still reading `.exitCode` off an un-unwrapped outcome now errors. Those errors drive Step 4 and Step 6.

### Step 4 — Doctor-layer rewrite (ONE atomic commit)

Combines `buildRemoteStep`, `DoctorStep.kind` extension, the five step rewrites, and `addAndMaybeStop` routing. Breaking these across commits produces intermediate states where `runDoctorChecks` typechecks but behaves wrong. One commit, one reviewable diff.

#### 4a — Extend `DoctorStep` at `shared.ts:97–102`

Add `kind` as a required field with the **five-literal** union:

```ts
kind: 'ok' | 'local-failure' | 'remote-failure' | 'transport-failure' | 'timeout';
```

TSDoc: `kind` is informational for `nextDoc` routing and user-facing wording; `ok: boolean` remains the canonical success indicator. A step MAY have `ok: true, kind: 'ok'` or `ok: false` with any of the four failure variants.

Rationale for `local-failure`: local pre-remote steps (`env`, `ssh-key`, `ssh-binary`, `scp-binary`) fail for reasons that are neither transport nor remote domain — missing local env var, missing key file, missing local `ssh`/`scp` binary. Stretching `remote-failure` to cover them is a semantic mismatch both consultants flagged. One extra literal is low cost, improves wording, and makes `addAndMaybeStop` routing cleaner.

#### 4b — Implement `buildRemoteStep` helper in `shared.ts`

```ts
function buildRemoteStep(args: {
  name: string;
  required: boolean;
  outcome: SshExecOutcome;
  onRemoteExit: (result: { stdout: string; stderr: string; exitCode: number }) => { ok: boolean; detail: string };
  onTransportError: (reason: SshTransportFailureReason) => string;
  onTimeout: (elapsedMs: number) => string;
}): DoctorStep;
```

`onRemoteExit` returns only `{ ok, detail }` — the helper attaches `kind` so callers cannot forget it. Internals branch on `outcome.kind`:
- `remote-exit` → `{ name, required, ok, detail, kind: ok ? 'ok' : 'remote-failure' }`.
- `transport-error` → `{ name, required, ok: false, detail: onTransportError(reason), kind: 'transport-failure' }`.
- `timeout` → `{ name, required, ok: false, detail: onTimeout(elapsedMs), kind: 'timeout' }`.

#### 4c — Rewrite each remote-command step in `runDoctorChecks()`

Replace the inline `ok = (result.exitCode === 0)` pattern with a `buildRemoteStep` call at:

- Connectivity (approximately `shared.ts:905–912`).
- sf-cli (approximately `shared.ts:918–933`).
- Licence (approximately `shared.ts:945–955`).
- Eula (approximately `shared.ts:969–980`).
- Version.
- Disk (approximately `shared.ts:1019–1031`).

Detail wording (concrete proposal — finalize during implementation; `ssh-troubleshooting.md` wording must reflect what lands):

- Connectivity transport: `SSH connectivity check could not complete the handshake (${reason}). The target host may be rate-limiting connections, briefly unreachable, or refusing new sessions. See ssh-troubleshooting.md.`
- sf-cli transport: `SSH handshake failed while checking Screaming Frog CLI (${reason}); CLI installation state was not determined. See ssh-troubleshooting.md.`
- licence / eula / version / disk: same shape as sf-cli, substituting the step name. The key phrase in each is "was not determined" — explicit epistemic state.
- Timeout detail for each: `SSH <step-name> timed out after <ms>ms. See ssh-troubleshooting.md.`
- `onRemoteExit` produces the existing domain-success or domain-failure text unchanged.

#### 4d — Assign `kind` to every local/pre-remote doctor step

Every `DoctorStep` constructed in `runDoctorChecks()` — including `env`, `ssh-key`, `ssh-binary`, `scp-binary`, and any others — must set `kind`. Success → `kind: 'ok'`. Failure → `kind: 'local-failure'`. No type casts.

#### 4e — Upgrade `addAndMaybeStop` for `nextDoc` routing

Current behavior (approximately `shared.ts:824–837`): on first required failure, short-circuit to `vps-setup.md`.

New behavior: on first required failure, branch on `step.kind`:
- `'transport-failure'` or `'timeout'` → `nextDoc: 'integrations/seo-spider/docs/ssh-troubleshooting.md'`.
- `'local-failure'` or `'remote-failure'` → `nextDoc: 'integrations/seo-spider/docs/vps-setup.md'` (unchanged routing for both).
- `'ok'` cannot short-circuit (by definition).

**Verification for Step 4 as a whole**: typecheck. Existing test cases (all-pass, early-stop, disk-space) continue to pass with the mock returning `{ kind: 'remote-exit', exitCode: 0, ... }` for success and `{ kind: 'remote-exit', exitCode: 1, ... }` for domain failure.

### Step 5 — Confirm `unwrapRemoteExit` exports

Already written in Step 1. Confirm `TransportError`, `SshTimeoutError`, and `unwrapRemoteExit` are exported from `_internal/ssh.ts` and importable from seo-spider.

### Step 6 — Wrap every non-doctor `sshExec` call site

Use pre-flight #1's grep output as the authoritative enumeration. Expected wrap targets (helpers in `integrations/seo-spider/shared.ts` and possibly adjacent files):

- `readSfVersion` helper — wrap.
- `findLatestRemoteCrawlDir` helper — wrap.
- `listRemoteConfigProfiles` helper — wrap.
- Crawl-execution path — wrap (this one uses `stream: true`; the adapter still works because streaming returns `remote-exit`, so `unwrapRemoteExit` passes through).
- Any additional helper the grep reveals.

Command files (`integrations/seo-spider/commands/pull.ts`, `resolve.ts`, `project.ts`) are expected to delegate through helpers and NOT need direct wraps; verify by grep. Do not add wrapping code to files that do not call `sshExec` directly.

For each wrap: change `const result = await sshExec(...)` and subsequent `result.exitCode` / `result.stdout` / `result.stderr` access to `const result = unwrapRemoteExit(await sshExec(...))` with unchanged subsequent access. Callers get the same shape back on success; transport failures throw typed errors with structured fields.

**Verification**: typecheck. Any site that still reads `.exitCode` off an un-unwrapped outcome errors at compile time.

### Step 7 — Update `setSeoSpiderRuntimeForTests` mock harness

The harness currently accepts an `sshExec` mock returning `CommandResult`. Update it to return `SshExecOutcome`.

Introduce a small `stubSshExec(outcome: SshExecOutcome)` helper for doctor-layer tests (single outcome per call — not a sequence; retry is not visible at this layer by construction):

```ts
function stubSshExec(outcome: SshExecOutcome): () => Promise<SshExecOutcome> {
  return async () => outcome;
}
```

If any existing doctor-layer test requires multiple different outcomes within one scenario (not for retry — retry is invisible here — but for different sequential calls), introduce a small `scriptedSshExec(sequence)` helper for that specific case. The general default is `stubSshExec(singleOutcome)`.

Migrate each existing test one at a time: the first existing test that fails to compile against the new type is the migration pivot; update it; continue until all existing tests compile and pass.

**Verification**: all existing `seo-spider.test.ts` scenarios green.

### Step 8 — Add four doctor-layer tests

In `integrations/tests/seo-spider.test.ts`. Each uses a **single post-classification outcome**, NOT a retry sequence. Retry is proven at the primitive layer in Step 2.

1. **retry-then-success (doctor view)**: mock returns `{ kind: 'remote-exit', exitCode: 0, stdout: <expected-sf-cli stdout> }`. Assert step `ok === true`, `kind === 'ok'`, `detail` is domain-success text, `nextDoc` undefined (no short-circuit). (Name retained from behavioral contract; at the doctor layer, "retry happened" is invisible by construction — it was proven in `_internal/ssh.test.ts`.)
2. **persistent-transport-failure**: mock returns `{ kind: 'transport-error', reason: 'kex_reset', attempts: 3, exitCode: 255, stderr: <kex> }`. Assert step `ok === false`, `kind === 'transport-failure'`, `detail` contains `'SSH'` and `'kex_reset'` and does NOT contain `'Screaming Frog CLI'` in a domain-remediation sense, `nextDoc === 'integrations/seo-spider/docs/ssh-troubleshooting.md'`.
3. **legitimate-domain-failure**: mock returns `{ kind: 'remote-exit', exitCode: 2, stderr: <domain stderr> }`. Assert mock called exactly once (no retry — which the doctor layer cannot trigger anyway), step `ok === false`, `kind === 'remote-failure'`, `detail` is existing domain-failure text unchanged, `nextDoc === 'integrations/seo-spider/docs/vps-setup.md'`.
4. **streaming-exclusion**: invoke a doctor step (or direct call) with `stream: true`; assert the helper is invoked with `stream: true` and the returned outcome is `remote-exit` with empty captured strings.

**Verification**: `bun test integrations/tests`.

### Step 9 — Write `integrations/seo-spider/docs/ssh-troubleshooting.md`

Author AFTER Steps 1–8 land so the doc references the exact `reason` labels and wording the code emits. Keep under 400 lines.

Ordering (most-likely fix first):

1. When this doc applies: doctor emitted a transport-labeled step (`kind: 'transport-failure'` or `kind: 'timeout'`).
2. Is the VPN up (if applicable)?
3. Can you `ssh user@host` manually from the same machine? If yes, the flake is intermittent (expected — retry handles it).
4. If manual ssh also fails: check sshd rate limits (`MaxStartups`, `LoginGraceTime`).
5. Banner exchange failure: MTU, PMTUD, middlebox, network-layer issues.
6. Connection closed by remote host: sshd logs, auth attempts, IP allow-lists.
7. Connection timeout: firewall, DNS, routing.
8. Host-side checks: `journalctl -u sshd` or equivalent.
9. What this doc does NOT cover: domain-level issues (Screaming Frog CLI missing, licence issues, disk space) → `vps-setup.md`.

### Step 10 — Cross-reference from `vps-setup.md`

Add a short pointer at the top or top-level "Troubleshooting" section: "If `seo-spider doctor` reports an SSH transport failure (connection reset, handshake reset, banner exchange, timeout), see `ssh-troubleshooting.md` instead — the issue is at the network/SSH layer and the domain remediation in this guide does not apply."

### Step 11 — Update the integrations authoring guide

Locate the authoring guide (likely `integrations/docs/add-integration.md` or equivalent; confirm path during implementation; create if missing). Add a section:

- SSH-backed integrations MUST import `sshExec`, `SshExecOutcome`, error classes, and signature constants from `integrations/_internal/ssh.ts`. Do not define a local `sshExec` or copy the implementation.
- Doctor steps that invoke remote commands MUST read the classified outcome through a step-builder helper. Do not branch on `exitCode` directly.
- `nextDoc` routing MUST distinguish transport/timeout failures from local/remote domain failures. Transport/timeout → the integration's SSH/network troubleshooting doc; local/remote → the integration's setup doc.
- The retry policy is a framework-owned default (3 attempts, linear 250/500 ms backoff, 6-signature allow-list). Integrations should not override the retryable signature list without evidence that a new signature is genuinely transient in their target environment.
- Primitive-layer tests are mandatory for any integration that consumes `_internal/ssh.ts`' retry or timeout behavior. Doctor-layer tests cannot prove retry because they mock above the retry loop.

## Review Addendum

- Last review date: 2026-04-24 (second independent pass)
- Checked by agent: Claude (Opus 4.7, 1M context)
- Prior pass: Codex (GPT-5-based session)
- Issue state: D-merge-fix-spider-doctor
- Summary: Contract review confirms merge-readiness. Implementation faithfully realises the synthesized plan — lifted `_internal/ssh.ts` with `SshExecDeps` seam, discriminated `SshExecOutcome`, explicit `timedOut` precedence, per-attempt timer scope, exhaustive `unwrapRemoteExit`, structured typed errors, five-literal `DoctorStep.kind`, `buildRemoteStep`, transport-aware `addAndMaybeStop`, wrapped non-doctor helpers, doc cross-reference, authoring guide. No imports from `integrations/seo-spider/*` in `_internal/ssh.ts`. Tests: 6/6 primitive in `integrations/_internal/ssh.test.ts`; 16/16 in `integrations/tests/seo-spider.test.ts` (four plan-required doctor tests plus four bonus TransportError-propagation tests for `pull`/`project` that validate the structured-fields contract from Risk #7). `bun run integrations:verify` passes. The only broader-suite failure is the pre-existing `seo-spider-subroutines` markdown-regex test on `ingest`/`triage` docs — no intersection with SSH surfaces.

### Fix Checklist
- [x] No required implementation fixes.

### Non-blocking Observations
- `NON_RETRYABLE_SIGNATURES` list membership differs from the planning-synthesized set. Plan referenced: `permission denied`, `no matching host key type`, `host key verification failed`, `bad permissions`, `identity file not accessible`. Implementation has: `Permission denied`, `Host key verification failed`, `Could not resolve hostname`, `No route to host`, `REMOTE HOST IDENTIFICATION HAS CHANGED`. Behaviorally equivalent — `NON_RETRYABLE` is a short-circuit that only has an observable effect when stderr could also match a `RETRYABLE_SIGNATURES` pattern; none of the plan-specified-missing patterns overlap with the retryable list, so they fall through to `remote-exit` anyway (no retry). The added patterns (`Could not resolve hostname`, `No route to host`, `REMOTE HOST IDENTIFICATION HAS CHANGED`) are defensible non-retryable classifications that align with the planning synthesis's exclusion list ("`no route to host`, `network is unreachable`, `host is unreachable`"). Not a blocker. If the exact plan-referenced signatures are desired for documentation alignment, a follow-up patch can add the three missing patterns without behavioral change.
- Pre-existing `integrations/tests/seo-spider-subroutines.test.ts:106` failure is outside this issue's scope (markdown regex on `ingest`/`triage` docs, unrelated to SSH lift).

## Regression Checklist

- [x] `scpDownload` 2-attempt retry at `integrations/seo-spider/shared.ts:476` behaves identically before and after.
- [x] `stream: true` semantics preserved — `stdio: 'inherit'`, no retry, captured strings empty.
- [x] Timeout kill-timer fires per-attempt and produces `{ kind: 'timeout' }`.
- [x] Explicit `timedOut` flag wins over stderr classification (timeout-precedence test green).
- [x] Existing `seo-spider.test.ts` scenarios pass without modification to their assertions (only mock shape changes).
- [x] Lens integration is untouched (`integrations/lens/` has no diff).
- [x] No new runtime dependency added to `package.json`.
- [x] `pull`, `resolve`, `project` happy-path behavior unchanged for a successful remote command.
- [x] `pull`, `resolve`, `project` domain-failure behavior unchanged for a legitimate non-zero exit.
- [x] `pull`, `resolve`, `project` transport-failure behavior is improved (previously rendered as domain failure; now throws a typed `TransportError` with structured fields). Not a regression — a defect fix for them too.
- [x] `_internal/ssh.ts` has zero imports from `integrations/seo-spider/*` (pre-flight check #4 verified, recheck after landing).
- [x] Every `DoctorStep` construction in `runDoctorChecks()` sets `kind`; no casts.

## Rollout Notes

- No feature flag. No migration. No persisted state.
- The `DoctorReport` shape is additive (`DoctorStep` grows one field); external consumers that ignore `kind` continue to work.
- The authoring-guide change is docs-only; no runtime impact.

## Done Means

- All 11 execution steps complete (after the pre-flight).
- All six primitive-layer tests in `integrations/_internal/ssh.test.ts` pass.
- All four doctor-layer tests in `integrations/tests/seo-spider.test.ts` pass.
- All existing tests pass unchanged except mock-shape migration.
- `bun test integrations/tests` and `bun test integrations/_internal` both green.
- `bun run integrations:verify` passes (exact command confirmed during pre-flight).
- `integrations/_internal/ssh.ts` exists, is imported by seo-spider, and has zero imports from `integrations/seo-spider/*`.
- `integrations/seo-spider/docs/ssh-troubleshooting.md` exists and is cross-referenced from `vps-setup.md`.
- Authoring guide is updated.
- `check-issue` pass leaves `## Review Addendum` empty (or the follow-up fix lands and re-check passes).
- Issue root advances `I-synth-fix-spider-doctor` → `I-ready-fix-spider-doctor` (on approval of this synthesis) → `C-ready-fix-spider-doctor` → `D-merge-fix-spider-doctor` in sequence.

## Addendum Log

- Implementation plan drafted on 2026-04-24 from the approved `planning/plan.md`. Inherits all four resolved forks (A2, B3, C-3-attempts, D1-with-kind-field). Initial execution contract specified 13 steps.
- Implementation consultation synthesized on 2026-04-24 after two rebuttal rounds (Claude: independent + rebuttal I + rebuttal II; Codex: independent + rebuttal I + rebuttal II). No residual disagreements. All convergences folded into this brief.
  - **Primitive-layer tests are mandatory and permanent**: `integrations/_internal/ssh.test.ts` exercises the real `sshExec` through a fake-spawner DI seam. Doctor-layer tests cannot prove retry because `runtime.sshExec` is the post-retry boundary by architecture. This was Codex's major catch, conceded by Claude in round one.
  - **`sshExec` takes `(options, deps?: SshExecDeps)`**: `SshExecDeps = { spawn?, delay?, cwd? }`. Not a generic DI framework — one optional second argument. Production supplies real defaults; tests override. A fallback to pure helpers + one integration-style test is acceptable **only** if Bun process typing makes fake-spawner impractical.
  - **Explicit `timedOut` tracking**: timeout wins over stderr classification when the kill-timer fired.
  - **Per-attempt kill-timer scope**: each retry attempt gets its own timer; no cross-attempt leakage.
  - **Five-literal `DoctorStep.kind` union**: `'ok' | 'local-failure' | 'remote-failure' | 'transport-failure' | 'timeout'`. Adds `'local-failure'` for pre-remote steps (`env`, `ssh-key`, `ssh-binary`, `scp-binary`) — Codex preferred union expansion; Claude accepted either but named the `'remote-failure'` stretch a semantic mismatch. Synthesis resolves in favor of expansion: one extra literal is low cost, improves wording, clarifies routing.
  - **`addAndMaybeStop` routing**: `'transport-failure' | 'timeout'` → `ssh-troubleshooting.md`; `'local-failure' | 'remote-failure'` → `vps-setup.md`.
  - **Circular-import prohibition**: `integrations/_internal/ssh.ts` MUST NOT import from `integrations/seo-spider/*`. Pre-flight check #4 catches this. `cwd` resolved independently or via `SshExecDeps.cwd` / `SshExecOptions.cwd`.
  - **Verification commands corrected**: `bun run hooks:typecheck` is NOT an integration gate. Authoritative gates: `bun test integrations/tests`, `bun test integrations/_internal`, `bun run integrations:verify`.
  - **Immediate-replace ordering**: do not keep old `sshExec` imported-but-unused for one compile cycle. Remove local `sshExec` in the same commit that adds the import; typecheck errors drive the remaining rewrites. Claude's round-two concession.
  - **Non-doctor wraps happen at helpers**: `readSfVersion`, `findLatestRemoteCrawlDir`, `listRemoteConfigProfiles`, crawl execution. Command files (`pull.ts`, `resolve.ts`, `project.ts`) are expected to delegate through helpers; verify via grep.
  - **Error classes carry structured fields**: `TransportError` has `(reason, stderr, exitCode, attempts)`; `SshTimeoutError` has `(elapsedMs, exitCode)`. Both set `this.name` explicitly.
  - **`buildRemoteStep` takes a narrow `onRemoteExit` callback** returning only `{ ok, detail }` — helper attaches `kind`.
  - **`unwrapRemoteExit` is an exhaustive switch** (no default arm; future union additions produce compile errors).
  - Doctor-layer tests use **single post-classification outcomes**, not retry sequences. `stubSshExec(outcome)` is the default helper; `scriptedSshExec(sequence)` reserved for fake-spawner tests at the primitive layer.
  - Step count compresses from 13 to 11 execution steps plus a formal pre-flight section. Atomic commits: Step 4 (`buildRemoteStep` + `DoctorStep.kind` + step rewrites + `addAndMaybeStop`) is ONE commit.
- Review completed on 2026-04-24 by Codex; Checker LLM: Codex (GPT-5-based session); Addendum authored by Codex. No implementation fixes required; issue advanced to `D-merge-fix-spider-doctor`. Residual note: `bun test integrations/tests` still fails in an unrelated existing `seo-spider-subroutines` doc-regex test outside the changed SSH surfaces.
- Independent re-check completed on 2026-04-24 by Claude (Opus 4.7, 1M context). Confirmed merge-readiness. Verified: `_internal/ssh.ts` has no imports from `seo-spider/`; `DoctorStep.kind` is a required five-literal union; `buildRemoteStep.onRemoteExit` returns narrow `{ ok, detail }`; `unwrapRemoteExit` is an exhaustive switch with no default arm; `TransportError`/`SshTimeoutError` carry structured fields and explicit `this.name`; `timedOut` is set before `proc.kill()` and wins over stderr classification; kill-timer is scoped per `runAttempt`; streaming is single-attempt with empty captured strings; every remote-command doctor step and every local/pre-remote doctor step carries `kind` with no casts; every non-doctor `sshExec` site (`readSfVersion`, `findLatestRemoteCrawlDir`, `listRemoteConfigProfiles`, crawl-execution path) is wrapped with `unwrapRemoteExit`; `addAndMaybeStop` routes `transport-failure`/`timeout` to `ssh-troubleshooting.md` and `local-failure`/`remote-failure` to `vps-setup.md`; `ssh-troubleshooting.md` cross-referenced from `vps-setup.md`; authoring guide updated with the SSH transport contract. Tests: 6/6 primitive (retry-then-success, persistent-transport, non-retryable-auth, timeout-precedence, streaming-bypass, per-attempt timer scope); 16/16 in `seo-spider.test.ts` including the four plan-required doctor tests plus four bonus tests that validate the structured-`TransportError` propagation through `pull` and `project`. One non-blocking observation recorded above about `NON_RETRYABLE_SIGNATURES` list membership (behaviorally equivalent deviation). Pre-existing `seo-spider-subroutines` regex-test failure confirmed unrelated.
