# Planning Plan — fix-spider-doctor

## User Intent Snapshot

- **Requested change**: Stop the seo-spider doctor (and any future SSH-backed integration's doctor) from rendering transient SSH transport failures as domain-specific remediation text. Represent, classify, retry, and report transport flakiness as a distinct outcome from remote-command non-zero exits.
- **Outcome sought**: Each doctor step's `ok`/`detail` is faithful to what was actually tested. When the SSH handshake flakes, doctor either retries through it silently, or (after retries) emits a transport-layer diagnostic — never a "reinstall the remote software" message for a handshake reset.
- **Why this matters now**: A real user following a misleading domain remediation path wasted time reinstalling already-installed software. The defect lives in a shared primitive that every future SSH-backed integration will inherit. A pragmatic hotfix was drafted against seo-spider but is not committed to this worktree, and even the drafted version stays scoped to one integration's file. The framework-level contract is still broken.
- **Constraints and exclusions**: Do not mask transport errors as OK. Do not broaden retry to cover legitimate non-zero domain exits. Do not change the remote PowerShell scripts. Do not introduce a control-master / SSH multiplexing optimization as part of this issue. Do not parallelize doctor steps. Do not add TCP probes outside SSH.
- **Decision trigger**: Planning synthesis is complete. `## Decision` is finalized. The issue root advances to `P-synth-fix-spider-doctor` pending user approval. On approval, the implementation phase inherits this brief.

## Scope

- The remote-exec primitive currently at `integrations/seo-spider/shared.ts:438–471` — its return type, stderr handling, retry policy, and relocation to a new shared framework module at `integrations/_internal/ssh.ts`.
- The doctor step construction pattern in `runDoctorChecks()` (same file, approximately `shared.ts:824–1060`) — specifically the `ok = (result.exitCode === 0)` idiom that is repeated per step for connectivity, sf-cli, licence, eula, version, and disk.
- The `DoctorStep` result shape (`shared.ts:97–102`) — grows one informational `kind` field.
- The `addAndMaybeStop` short-circuit (`shared.ts:824–837`) — `nextDoc` becomes transport-aware.
- The test harness `setSeoSpiderRuntimeForTests` (called from `integrations/tests/seo-spider.test.ts`) — mock shape updates to match the lifted primitive's classified outcome.
- All non-doctor `sshExec` call sites in seo-spider — `pull`, `resolve`, `project`, `readSfVersion`, `findLatestRemoteCrawlDir`, `listRemoteConfigProfiles`, and the crawl-execution path — wrapped through a thin `unwrapRemoteExit` adapter that throws typed transport/timeout errors.
- The integrations authoring guide — documents the SSH transport contract and mandates use of the `_internal/ssh.ts` primitive for any SSH-backed integration.
- A new seo-spider SSH/network troubleshooting doc, cross-referenced from the existing `vps-setup.md`.

## Non-Goals

- Making the remote host reliable (external).
- Changing doctor step ordering, required/optional semantics, or the domain checks themselves.
- Retrying remote commands that executed and returned a real non-zero domain exit code.
- Adding SSH control-master / connection multiplexing (separate issue).
- Parallelizing doctor steps.
- Adding non-SSH network probes.
- Redesigning `pull`/`resolve`/`project` user-facing transport UX (scoped to a follow-up issue; this plan's `unwrapRemoteExit` adapter preserves their current shape by throwing typed errors).
- Modifying the lens integration's HTTP-based doctor — its transport is `fetch`, not SSH.
- Moving `scpDownload` into `_internal/ssh.ts` — it stays seo-spider-local unless implementation finds a clean reason to move it.

## Deliverables

- A new shared module `integrations/_internal/ssh.ts` that owns SSH types, the classified outcome union, the retryable/non-retryable stderr signature lists, and the `sshExec` implementation with bounded retry.
- A refactored `runDoctorChecks()` in `integrations/seo-spider/shared.ts` where every remote-command step funnels through a new `buildRemoteStep` helper that reads the classified outcome and produces a correct `DoctorStep`.
- A transport-aware `addAndMaybeStop` that routes `nextDoc` based on the stopping step's classification.
- A thin `unwrapRemoteExit` adapter used at every non-doctor `sshExec` call site in seo-spider, throwing typed `TransportError` / `SshTimeoutError` on non-`remote-exit` outcomes.
- Four new unit tests covering retry-then-success, persistent-transport-failure, legitimate-domain-failure-no-retry, and streaming-exclusion.
- An updated `setSeoSpiderRuntimeForTests` harness accepting the lifted primitive's outcome shape.
- A new `integrations/seo-spider/docs/ssh-troubleshooting.md` plus cross-reference from `vps-setup.md`.
- An authoring-guide update (`integrations/docs/add-integration.md` or equivalent) documenting the SSH transport contract.

## Inputs Reviewed

- `issues/P-draft-fix-spider-doctor/seed.md` — portable seeded framework issue report imported from the consumer project.
- `planning/claude.md` — Claude's independent planning position, first rebuttal, and rebuttal-of-rebuttal.
- `planning/codex.md` — Codex's independent planning position and rebuttal.
- `integrations/seo-spider/shared.ts` — `CommandResult` at `:57`; `SshExecOptions` at `:51`; `sshExec` at `:438–471`; `scpDownload` retry at `:476`; `DoctorStep` at `:97–102`; `RuntimeHooks` private injection at `:104–109`; `runDoctorChecks` at `:824–1060` with the sf-cli bug site at `:918–933` and the `addAndMaybeStop` short-circuit at `:824–837`.
- `integrations/seo-spider/commands/doctor.ts:4` — thin delegate into `runDoctorChecks()`.
- `integrations/lens/shared.ts` and `integrations/lens/commands/doctor.ts` — HTTP-only; no `sshExec`; out of scope but useful as the non-SSH comparison.
- `integrations/tests/seo-spider.test.ts` — doctor tests drive `sshExec` via `setSeoSpiderRuntimeForTests`.
- `integrations/tests/seo-spider-shared.test.ts` — covers helpers; does not exercise `sshExec` transport paths.
- `integrations/_internal/*` — confirmed no cross-integration transport layer today; this plan introduces the first.

## Findings

### F1. sshExec is canonical, not duplicated today

`sshExec` is defined exactly once at `integrations/seo-spider/shared.ts:438`. The seed's phrase "each integration's shared file" is forward-looking, warning about copy-paste inheritance once a second SSH consumer ships. This plan eliminates that risk by lifting the primitive before any second consumer exists.

### F2. The pragmatic fix described in the seed report is not in this worktree

Baseline on `worktree-fix-spider-doctor` is pre-fix. `sshExec` has no retry, no stderr classification, and no transport-specific doctor path. The planning brief designs the full fix from scratch.

### F3. The doctor ok/detail idiom is mechanically repeated per step

Every remote-command step in `runDoctorChecks()` builds `ok = (result.exitCode === 0)` inline. Hardening the primitive is necessary but not sufficient; the step-construction layer must also be rewritten or the fix does not land. A step-builder helper centralizes classification reading so the idiom is not duplicated.

### F4. addAndMaybeStop always points nextDoc at the domain install doc

`shared.ts:824–837` short-circuits on the first required-step failure and always sets `nextDoc: 'integrations/seo-spider/docs/vps-setup.md'`. This is a second layer of the same defect. The fix updates this helper to route based on the stopping step's classification.

### F5. Streaming sshExec calls return empty stderr

`shared.ts:451–455` — `stream: true` calls use `'inherit'` stdio and return empty strings. Stderr-signature classification is meaningless for streaming calls. Streaming must bypass the retry/classification path entirely.

### F6. scpDownload already retries — the precedent exists in this file

`shared.ts:476` — `scpDownload` has a 2-attempt retry. Adding retry to `sshExec` is consistent with this file. `scpDownload` remains seo-spider-local in this plan.

### F7. No transport-failure test exists anywhere

No existing test forces exit 255 plus transport stderr. Implementation adds four new tests.

### F8. `_internal/` currently holds framework plumbing, not runtime transport

The existing `_internal/` modules (`config.ts`, `errors.ts`, `profile.ts`, `registry.ts`, `session.ts`, `types.ts`) are metadata and registration plumbing. Adding `ssh.ts` is the first runtime-transport citizen. Synthesis accepts this as a deliberate category addition for a cross-integration primitive, not a category shift to a general runtime-abstraction folder.

### F9. RuntimeHooks test injection must be reworked once regardless of fork outcome

The current `RuntimeHooks` mock surface returns the flat `CommandResult`. Any plan — whether keeping `sshExec` in seo-spider or lifting to `_internal/ssh.ts` — must change the mock shape to produce the classified outcome. The cost of the rework is orthogonal to the location decision. This made "defer the lift" a weaker position: the rework is inevitable, so bundling it with the lift rather than splitting it across two changes is cleaner.

## Decision

Four forks were raised in the original brief. All four are resolved below after two rebuttal rounds plus synthesis. Three forks produced consensus; one (Fork A) was a judgment call where the seed's explicit framework-level framing plus the cost of deferral tipped the synthesis toward Codex's position.

### Decision A — Lift `sshExec` to `integrations/_internal/ssh.ts` now (Codex's A2, narrow scope)

The SSH execution primitive, its classified outcome union, the retryable/non-retryable stderr signature lists, and its retry policy move into a new single-purpose module `integrations/_internal/ssh.ts`. The module owns SSH types (`SshParams`, `SshExecOptions`, the outcome union, the transport-failure-reason enum), the `sshExec` implementation, and the signature constants. The module does NOT own: `scpDownload`, the doctor step-builder, any seo-spider-specific helper, or any non-SSH integration logic.

Rationale: the seed explicitly frames this as a framework-level concern ("The classification of transport vs. domain errors, and the retry policy for transient transport errors, is a framework-level concern"). Claude's A1 position required the authoring guide to name extraction as a prerequisite task for any second SSH consumer — functionally equivalent to doing it now, just deferred with coordination overhead added. Codex's A2 does the extraction once, during this implementation. The RuntimeHooks test-harness rework (Finding F9) is inevitable regardless of fork outcome, so bundling it with the lift has lower total cost than splitting it across two changes.

### Decision B — Layered classification (consensus on B3)

- `sshExec` in `_internal/ssh.ts` returns a discriminated union `SshExecOutcome = { kind: 'remote-exit', stdout, stderr, exitCode } | { kind: 'transport-error', stdout, stderr, exitCode, reason } | { kind: 'timeout', stdout, stderr, exitCode, elapsedMs }`. `reason` is a narrow enum: `kex_reset | connection_reset | connection_aborted | banner_exchange | connection_closed | connect_timeout`.
- Retry lives inside `sshExec` (the only layer where retry can benefit both doctor and non-doctor callers without duplicating policy).
- Doctor step construction goes through a new helper `buildRemoteStep` in `integrations/seo-spider/shared.ts` that reads the outcome and produces `DoctorStep`. Every remote-command step in `runDoctorChecks()` is rewritten to call this helper.
- Non-doctor callers wrap `sshExec` in an `unwrapRemoteExit(outcome)` adapter that returns the `remote-exit` fields or throws a typed `TransportError` / `SshTimeoutError`. The adapter wraps every non-doctor call site: `pull`, `resolve`, `project`, `readSfVersion`, `findLatestRemoteCrawlDir`, `listRemoteConfigProfiles`, and the crawl-execution path. A follow-up issue gives each command a considered user-facing transport behavior.

### Decision C — 3 attempts, linear 250/500 ms backoff, narrow retryable allow-list, hard non-retryable list, streaming excluded

- **Attempt count**: 3. Between attempts: 250 ms, then 500 ms. Maximum added wall clock per step under short-circuit: 750 ms. Rationale: conservative default for a bug fix; Claude withdrew the statistical framing in round two, leaving Codex's "3 is enough for doctor UX" as the stronger argument. The retry helper's attempt count is a named constant so it can be bumped under a tracked change with evidence if field rate proves higher.
- **Retryable stderr allow-list** (substring match, case-insensitive, paired with `exitCode === 255`):
  - `kex_exchange_identification` → reason `kex_reset`
  - `connection reset by peer` → reason `connection_reset`
  - `software caused connection abort` → reason `connection_aborted`
  - `connection closed by remote host` → reason `connection_closed`
  - `banner exchange` → reason `banner_exchange`
  - `connection timed out` → reason `connect_timeout`
- **Non-retryable list** (match before retryable; hard-fail):
  - `permission denied`
  - `no matching host key type`
  - `host key verification failed`
  - `bad permissions`
  - `identity file ... not accessible`
- **Explicitly excluded from initial allow-list** (may be added later under tracked change with evidence): `no route to host`, `host is unreachable`, `network is unreachable`. Rationale: these typically indicate standing conditions (VPN dropped, firewall change, host down), not handshake flakes — retrying delays the user's real remediation.
- **Retry predicate**: `exitCode === 255 && matches one retryable signature && !matches any non-retryable signature && stream !== true`. Any other exit code → no retry.
- **Streaming exclusion**: `stream: true` calls bypass retry/classification. Their stdio is `'inherit'`; captured stderr is empty; signature match is impossible. Documented inline at the streaming code path.
- **Tests do not sleep real time**: the retry helper accepts an injectable delay function; tests pass a no-op.

### Decision D — Per-step short-circuit, transport-aware `nextDoc`, informational `kind` on `DoctorStep`

- First persistent transport failure on a required step triggers the existing `addAndMaybeStop` short-circuit. No collapse. No continue-past.
- `addAndMaybeStop` is upgraded to read the stopping step's `kind` and choose `nextDoc`:
  - `transport-failure` or `timeout` → `integrations/seo-spider/docs/ssh-troubleshooting.md` (new doc).
  - `remote-failure` → `integrations/seo-spider/docs/vps-setup.md` (existing).
- `DoctorStep` grows one informational field: `kind: 'ok' | 'remote-failure' | 'transport-failure' | 'timeout'`. `ok: boolean` remains the canonical success indicator for back-compat with any external consumer; `kind` is documented as informational and used internally by `addAndMaybeStop` and by tests for direct classification assertions. The field is additive and safe.
- The step-builder applies uniformly to required AND optional steps. The optional `version` step is transport-aware in exactly the same way — a transport failure there does not render as "`--version` not supported."
- Scope beyond doctor: kept minimal in this issue via the `unwrapRemoteExit` adapter. A follow-up issue addresses per-command considered transport UX.

## Detailed Checklist

### W1. Create the shared SSH module

- [ ] Create `integrations/_internal/ssh.ts`. Include:
  - `SshParams`, `SshExecOptions` types (moved from `seo-spider/shared.ts`).
  - `SshExecOutcome` discriminated union (`remote-exit`, `transport-error`, `timeout`).
  - `SshTransportFailureReason` enum.
  - `RETRYABLE_SIGNATURES` and `NON_RETRYABLE_SIGNATURES` frozen arrays.
  - `MAX_SSH_ATTEMPTS = 3` named constant.
  - `sshExec` function: spawns `ssh`, captures stdio, classifies outcome, retries up to `MAX_SSH_ATTEMPTS` for retryable classified transport errors, preserves timeout kill-timer, excludes `stream: true` from classification/retry.
  - An injectable delay function (default `setTimeout`-based; tests pass a no-op).
  - A `createSshExec(deps)` factory or equivalent so the process spawner can be stubbed in tests.
- [ ] Update `integrations/seo-spider/shared.ts` to import `SshExecOutcome`, `sshExec`, types from `_internal/ssh.ts`. Remove the local `sshExec` definition.
- [ ] Keep `scpDownload` in seo-spider-local `shared.ts`; do not move.

### W2. Doctor step refactor

- [ ] Introduce `buildRemoteStep({ name, required, outcome, onRemoteExit, onTransportError, onTimeout })` in `integrations/seo-spider/shared.ts`. Returns `DoctorStep` with `kind` populated.
- [ ] Add `kind: 'ok' | 'remote-failure' | 'transport-failure' | 'timeout'` to the `DoctorStep` type at `shared.ts:97–102`. Document as informational.
- [ ] Rewrite every remote-command step in `runDoctorChecks()` to call `buildRemoteStep`:
  - connectivity (`shared.ts:905–912`)
  - sf-cli (`shared.ts:918–933`)
  - licence (`shared.ts:945–955`)
  - eula (`shared.ts:969–980`)
  - version (confirm path during implementation)
  - disk (`shared.ts:1019–1031`)
- [ ] Upgrade `addAndMaybeStop` to branch `nextDoc` on the stopping step's `kind`. Transport/timeout → `ssh-troubleshooting.md`. Remote-failure → existing `vps-setup.md`.

### W3. Non-doctor call site wrapping

- [ ] Add `unwrapRemoteExit(outcome)` helper in `_internal/ssh.ts` (or a thin adjacent module). Returns the `remote-exit` fields or throws a typed `TransportError` / `SshTimeoutError`.
- [ ] Enumerate every `sshExec` caller in the seo-spider integration via repo-wide grep. Wrap each in `unwrapRemoteExit` or branch the union directly, per call site's needs. Known sites:
  - `commands/pull.ts`
  - `commands/resolve.ts`
  - `commands/project.ts`
  - `readSfVersion`
  - `findLatestRemoteCrawlDir`
  - `listRemoteConfigProfiles`
  - crawl-execution path
- [ ] File a follow-up issue to give each non-doctor command a considered user-facing transport UX.

### W4. Test coverage

- [ ] Update `setSeoSpiderRuntimeForTests` mock to return `SshExecOutcome` (or accept a transport-failure scripted sequence: `[first-fail-transport, second-fail-transport, third-succeed]`).
- [ ] Add unit test: retry-then-success (first attempt transport-error, second attempt `remote-exit` exitCode 0). Assert final step is `kind: 'ok'`, detail is domain-success-text, `nextDoc` untouched.
- [ ] Add unit test: persistent transport failure (all 3 attempts transport-error). Assert step is `kind: 'transport-failure'`, detail is SSH-focused, short-circuit fires on required step, `nextDoc` is `ssh-troubleshooting.md`.
- [ ] Add unit test: legitimate domain failure (one attempt with exit 2, domain stderr). Assert no retry, step is `kind: 'remote-failure'`, detail is existing domain-failure text, `nextDoc` is `vps-setup.md`.
- [ ] Add unit test: streaming exclusion. Assert `stream: true` path bypasses classification; returns immediately.
- [ ] Ensure tests use the injectable no-op delay function so no real wall clock elapses.
- [ ] Verify existing scenarios in `seo-spider.test.ts` (all-pass, early-stop, disk-space failure) still pass.

### W5. Documentation

- [ ] Create `integrations/seo-spider/docs/ssh-troubleshooting.md` — user-facing remediation pointer for transport failures. Covers: handshake resets, rate-limiting sshd, firewall/VPN issues, host-side sshd investigation.
- [ ] Cross-reference `ssh-troubleshooting.md` from `vps-setup.md`.
- [ ] Update the integrations authoring guide (`integrations/docs/add-integration.md` or equivalent) to:
  - Mandate use of `integrations/_internal/ssh.ts` for any SSH-backed integration.
  - Document the SSH transport contract (classified outcome, retry semantics, signature allow-list).
  - Document the doctor step-builder pattern as the required way to render `sshExec` outcomes into `DoctorStep` objects.
  - Not point at seo-spider's private file as a canonical import target (Codex's correction).

### W6. Regression preservation

- [ ] `scpDownload` 2-attempt retry at `seo-spider/shared.ts:476` unchanged.
- [ ] `stream: true` semantics preserved — stdio `'inherit'`, no retry attempted, captured strings empty.
- [ ] Timeout kill-timer semantics preserved.
- [ ] Existing `seo-spider.test.ts` scenarios pass (all-pass, early-stop, disk-space failure).
- [ ] Lens integration untouched.
- [ ] No new runtime dependency added.
- [ ] `pull`, `resolve`, `project` commands continue to behave equivalently for happy-path and domain-failure cases; transport failures now throw typed errors (new behavior, non-regressive — previous behavior was leaking transport errors as domain failures).

## Acceptance Criteria

- The remote-exec primitive's return shape encodes transport-vs-remote-exit vs. timeout as a discriminated union. Owned by `integrations/_internal/ssh.ts`.
- A bounded transport-retry policy (3 attempts, linear 250/500 ms backoff) is applied for a documented allow-list of retryable stderr signatures. Non-retryable stderr (permission denied etc.) is never retried.
- Doctor steps never emit domain-specific `detail` text in response to a transport failure. Every remote-command step in `runDoctorChecks()` funnels through `buildRemoteStep`.
- When transport flakes and then recovers within the retry window, doctor reports the step as OK and does not leak retry noise into user-facing output.
- When transport fails persistently, doctor emits a distinct transport-layer step result with a transport-focused remediation pointer (`ssh-troubleshooting.md`), not a domain pointer (`vps-setup.md`).
- Existing behavior for real remote-exit non-zero results is unchanged — legitimate domain failures still produce the correct domain `detail` and are not silently retried.
- Behavior is verified by four new unit tests: retry-then-success, persistent transport failure, legitimate domain failure with no retry, and streaming exclusion.
- The authoring guide mandates use of `integrations/_internal/ssh.ts` for any SSH-backed integration and does not normalize cross-integration imports.
- `DoctorStep` grows one informational `kind` field; `ok: boolean` remains the canonical success indicator.

## Done Means

- `planning/plan.md` is synthesized and carries the locked decisions (this document).
- `planning/claude.md` and `planning/codex.md` each contain substantive independent positions plus rebuttal addendums (Claude contains an additional rebuttal-of-rebuttal at user request).
- Issue root is renamed to `P-synth-fix-spider-doctor` in the worktree; the main checkout's sync happens on merge.
- On user approval, the issue root advances to `I-draft-fix-spider-doctor` and the implementation phase begins. `implementation/plan.md` inherits the decisions above as its execution contract.
- The implementation phase ends when all acceptance criteria are verified and the four new unit tests pass, at which point the root advances to `C-ready-fix-spider-doctor`.

## Addendum Log

- Imported from portable seed report `issues/P-draft-fix-spider-doctor.md` on 2026-04-24. Source file preserved at `issues/P-draft-fix-spider-doctor/seed.md` (now under `P-synth-fix-spider-doctor/seed.md` after rename).
- Discovery during import: the "Applied in seo-spider only" acceptance-criteria annotations in the seed report do not match the baseline of the `worktree-fix-spider-doctor` branch; the pragmatic retry fix has not been committed here. Recorded as Finding F2.
- Planning synthesis completed on 2026-04-24 after one rebuttal round plus a second-round rebuttal from Claude at user request. Resolutions:
  - **Fork A**: Codex's A2 wins on seed-intent alignment and avoidance of deferred-prerequisite coordination overhead. Claude's A1 authoring-guide phrasing was good but functionally identical to deferred A2.
  - **Fork B**: Consensus on B3 (layered); adopted Codex's fuller non-doctor call-site enumeration into the `unwrapRemoteExit` adapter scope.
  - **Fork C attempt count**: 3 attempts (Codex's position) wins after Claude withdrew the statistical framing in the second rebuttal. The named constant allows tuning with evidence.
  - **Fork C allow-list**: consensus after Claude conceded `no route to host` and `network is unreachable` exclusions.
  - **Fork D report shape**: consensus on D1 with Codex's catch on the optional `version` step absorbed.
  - **Fork D `kind` field**: Claude's shape (add to `DoctorStep`) with Codex's public-surface concern addressed by framing the field as informational and additive.
- Synthesis is fair-weighted: Codex wins Fork A and Fork C attempt count; Claude's contributions (step-builder pattern enforcement, `kind` field shape, call-site enumeration prompt) are absorbed into the scope of both sides' converged B3 position.
