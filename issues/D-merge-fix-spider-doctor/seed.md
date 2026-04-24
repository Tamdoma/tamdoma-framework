# Seeded Framework Issue

## Status

A minimal pragmatic fix was applied against one integration (seo-spider) to unblock an in-progress workflow:

- `sshExec` now classifies known SSH transport-layer stderr signatures (`kex_exchange_identification`, `connection reset by peer`, `software caused connection abort`, `connection closed by remote host`, `banner exchange`, `connection timed out`) against an exit code of 255 and retries a bounded number of times (5 attempts with linear backoff) before returning the last result.
- Streaming calls are excluded from retry to preserve their semantics.

**Observed effect:** before the fix, approximately 1-in-5 remote-command SSH invocations failed at the handshake under rapid-fire use, causing doctor to emit misleading domain remediation text (e.g., "Screaming Frog CLI not found — install it"). After the fix, 30/30 consecutive doctor runs against the same host pass cleanly.

**What remains systemic and unfixed:** the classification and retry live only inside one integration's shared file. Other integrations that adopt the same remote-exec pattern still inherit the original defect. The richer result-type classification (transport-error vs remote-exit vs timeout) recommended below is not yet applied. Doctor still has no transport-specific step output if transport errors ever exceed the retry budget — it will fall through to domain `detail` text. The root cause driving the flakiness (burst of handshakes per doctor run against a rate-limiting sshd) is not addressed at the structural level; a better long-term fix is batching doctor checks into fewer SSH sessions.

The rest of this report remains the canonical framework-level description to be carried into consult-issue planning.

## User Intent Snapshot

A user running an integration's `doctor` preflight expects each step's `ok`/`detail` pair to describe the actual remote condition being tested. If the step fails, the `detail` should point at a real remediation action for that step. Specifically, when the SSH transport itself flakes during a doctor step, the user expects either a transport-level diagnostic or an automatic retry — not a misleading domain-specific remediation instruction telling them to reinstall software that is already installed.

## Observed Symptom

During an integration's doctor run, one of the remote-command steps failed with a domain-specific message ("Screaming Frog CLI not found on VPS. Install it and ensure `<path>` is on PATH."). Earlier connectivity steps had just passed in the same run. A direct manual reproduction of the exact same remote check — same user, same host, same key, same PowerShell script, same encoded command — returned success with the expected stdout and exit code 0.

Repeated back-to-back runs of the identical remote check showed that roughly 1-in-5 SSH invocations under the integration's default `ConnectTimeout` fail at the SSH handshake with stderr such as:

- `kex_exchange_identification: read: Connection reset by peer`
- `kex_exchange_identification: read: Software caused connection abort`
- `Connection reset by <host> port 22`

Each such handshake failure causes the local `ssh` client to exit with code 255 (or similar transport-layer non-zero code) without ever running the remote PowerShell payload. The doctor step reads that exit code as proof that the remote check ran and returned a domain failure, and emits the step's domain-specific `detail` message.

The user follows that remediation path — reinstall, check install paths, re-verify licence — and finds nothing wrong, because the real fault was an SSH handshake abort, not a domain fault.

## Expected Behavior

A doctor step's `ok` / `detail` result should depend on the remote command having actually executed. In particular:

1. If the SSH transport could not establish the session (handshake reset, connection aborted before banner exchange, auth layer failure, etc.), the step must not fall through to a domain-specific `detail` message. The remote check never ran, so the domain outcome is unknown.
2. Transient transport failures should be retried a small, bounded number of times inside a single doctor step before the step is declared failed.
3. If transport failure persists after retries, the step must surface a transport-layer diagnostic identifying the problem as an SSH handshake / connectivity issue, not a domain failure inside the remote system.
4. A previously-passing connectivity step must not be treated as a permanent guarantee that all subsequent per-step SSH calls will also succeed. Each remote-command step must classify its own transport outcome.

## Violated Framework Intent

Doctor preflight exists to give the user an accurate, specific diagnosis of the next blocker to unblock the integration. Its contract is: each step's output is faithful to what it actually tested.

The runtime currently compresses two fundamentally different error domains — SSH transport failure, and remote-command non-zero exit — into a single numeric `exitCode` field, then makes `ok = (exitCode === 0)` the whole truth. This destroys information the user needs. It turns "the SSH handshake flaked" into "your software is missing," and directly defeats doctor's diagnostic purpose.

Secondary intent violation: the framework's remote-exec primitive advertises itself as a way to run commands on a remote host and get their result. A transport failure means no command ran, so the primitive is leaking an implementation detail (the local `ssh` client's exit code) into the consumer's decision logic.

## Why This Is Framework-Owned

All three layers involved are inside the framework:

- the shared remote-exec primitive that spawns `ssh` and returns an unclassified `exitCode`
- the per-integration doctor implementations that build `ok`/`detail` from that `exitCode`
- the preflight contract documented to users of integrations

No consumer-project code contributed to the defect. Any integration that adopts the same remote-exec primitive and the same doctor pattern will silently inherit the same misleading behavior. Fixing it in one integration would not protect the others. The classification of transport vs. domain errors, and the retry policy for transient transport errors, is a framework-level concern.

The underlying SSH flakiness originates in the remote host / network and is external to the framework. What is in scope for the framework is: how to represent, classify, retry, and report that flakiness so it never masquerades as a domain failure.

## Broken Systemic Contract

Current contract (implicit):

> Each doctor step's `ok` field reflects whether the remote command exited zero. `detail` is the domain-specific remediation for this step.

Intended contract:

> Each doctor step's `ok` field reflects whether the remote command was successfully executed AND returned a success result. If the remote command could not be executed (transport failure, auth failure), the step reports a transport-layer diagnostic distinct from any domain remediation, after a bounded retry.

Gap between the two: any SSH transport failure that happens after the connectivity step passes is silently reclassified as a domain failure for whichever step it occurred in. The user-facing `detail` message is then wrong by construction.

## Scope Of The Framework Problem

In scope:

- the remote-exec primitive (e.g., `sshExec`) used by integration commands — its return type currently encodes only a numeric `exitCode` and must carry an additional transport-vs-remote classification
- the per-step doctor implementation pattern that builds `ok` and `detail` — it must read the new classification and branch on transport failures separately from domain failures
- retry policy for transient transport errors at the remote-exec layer or at the doctor step boundary, with a bounded cap and the stderr signatures that qualify as "retryable transport errors" (including handshake resets, connection aborts, dropped banner exchange)
- the doctor report schema — per-step `detail` should be able to say "SSH transport error" distinct from any domain `detail`
- the user-facing `nextDoc` hint — a transport error should point at SSH/network troubleshooting, not at domain installation docs

Out of scope:

- making the remote host reliable (external)
- redesign of the doctor step list, step ordering, or required/optional semantics
- changes to the domain checks themselves (they are correct when actually executed)
- retrying remote commands that did execute and returned a real non-zero domain exit code — those are legitimate step failures and must not be silently retried
- parallelizing doctor steps; transport flakiness tolerance should not require concurrency

## Recommended Direction

1. Extend the remote-exec primitive's result type so callers can distinguish three outcomes: `{ kind: 'remote-exit', exitCode, stdout, stderr }`, `{ kind: 'transport-error', reason, stderr }`, and `{ kind: 'timeout' }`. Classification happens inside the primitive by inspecting the local `ssh` exit code together with stderr signatures like `kex_exchange_identification`, `Connection reset by peer`, `Connection timed out`, `no route to host`, and auth-layer patterns.
2. Add a small bounded retry (2–3 attempts with brief backoff) for `transport-error` outcomes with retryable reasons. Do not retry `remote-exit` non-zero results.
3. Update each integration's doctor to branch on the classified result. A `transport-error` after retries must produce a step with a transport-specific `detail` and must not emit any domain remediation text.
4. Consider whether transport errors should collapse into a single terminal `ssh-transport` step once observed, rather than stamping each subsequent step with an unrelated domain message.
5. Document the classification and retry contract in the integrations authoring guide so future integrations inherit correct behavior by default.

During consult-issue planning, the framework team should decide:

- where classification lives (primitive layer, doctor layer, or both)
- the exact stderr signature allow-list for retryable transport errors
- whether to also apply the same classification to non-doctor remote commands (pull, resolve, project) and how those should surface transport errors to their callers

## Acceptance Criteria

- The remote-exec primitive's return type encodes transport vs. remote-exit outcomes, not just a numeric exit code. _(Not yet applied.)_
- A bounded transport-retry policy is applied for a documented allow-list of retryable stderr signatures; non-retryable stderr (e.g., permission denied) is not retried. _(Applied in seo-spider only; pattern needs to be lifted into a shared layer so every integration inherits it.)_
- Doctor steps never emit domain-specific `detail` text in response to a transport failure. _(Not yet applied — today, if retries are exhausted, the step still falls through to domain `detail`.)_
- When transport flakes and then recovers within the retry window, doctor reports the step as OK and does not leak retry noise into user-facing output. _(Applied in seo-spider; verified by 30/30 back-to-back doctor runs passing cleanly after the retry change.)_
- When transport fails persistently, doctor emits a distinct transport-layer step result with a transport-focused remediation pointer (SSH / network / firewall / host-side sshd), not a domain remediation pointer. _(Not yet applied.)_
- Existing behavior for real remote-exit non-zero results is unchanged — legitimate domain failures still produce the correct domain `detail` and are not silently retried. _(Applied — the retry predicate strictly requires exit code 255 plus a transport-signature stderr match.)_
- The behavior is verified by a reproducible test that forces a transport failure on the first attempt and a success on the second attempt, and asserts the doctor step reports OK with no domain `detail` shown to the user. _(Not yet applied — empirical stress run substituted for a unit test during the pragmatic fix.)_

## Constraints And Exclusions

- Do not mask transport errors by pretending the step passed. OK must still mean the remote command actually ran and succeeded.
- Do not broaden the retry policy to cover arbitrary remote-exit non-zero codes.
- Do not make doctor depend on network-layer probes outside SSH (e.g., raw TCP reachability to other ports); the scope is the SSH transport already in use.
- Do not change the remote PowerShell scripts used by domain checks; those scripts are correct.
- Do not introduce a dependency on an SSH control-master / multiplexed-connection setup as part of this issue; that is a separate optimization and its own tradeoff.

## Sanitized Evidence Summary

Under the default doctor `ConnectTimeout`, an identical remote check repeated in a tight loop against the same host from the same local shell produced one transport-layer handshake failure in roughly every five attempts, alongside four clean successes with exit code 0 and the expected stdout. The transport-layer failure surfaced through the local `ssh` client with an exit code the runtime could not distinguish from a legitimate remote non-zero exit. As a result, a previously-passing connectivity step was followed by a per-step transport failure that doctor rendered as a domain-specific remediation message ("install the remote software at path X"), even though the remote software was already installed at exactly that path and a direct re-run confirmed it. The same failure mode was also observed earlier in the session as a false "SSH connectivity failed" step, underscoring that the bug is not specific to any one step but to the classification layer shared by all steps.
