# Position

The fix should be treated as a framework-level SSH transport contract, with seo-spider as the first and currently only consumer. The current worktree has exactly one `sshExec` implementation in `integrations/seo-spider/shared.ts`, and there is no existing shared SSH layer under `integrations/_internal`. That means there is no duplication to unwind, but there is a fragile primitive that future SSH integrations would naturally copy. Planning should use this issue to create the canonical primitive now, while keeping the implementation narrow enough that seo-spider behavior remains easy to review.

My preferred shape is a layered fix:

- Move the SSH execution primitive into a small shared module such as `integrations/_internal/ssh.ts`.
- Have that primitive return a classified result instead of only `{ stdout, stderr, exitCode }`.
- Keep retry inside the primitive, because the primitive is the only layer that can consistently distinguish SSH transport failure from a remote process that really ran and exited non-zero.
- Add a seo-spider doctor helper that converts the classified result into `DoctorStep` output and transport-aware `nextDoc` routing.

The main reason is that this bug has two halves. First, an SSH handshake failure is currently represented as only `exitCode: 255` plus stderr text. Second, doctor steps interpret any non-zero as a domain failure. Fixing only one half leaves a trap. The primitive must say what happened, and doctor must stop reading the raw exit code as if all failures mean the remote software is broken.

The planning brief should not assume the seed report's pragmatic hotfix is present. The current `sshExec` has no retry, no classification, and no transport-specific doctor path. Implementation should start from this baseline.

# Recommended Direction

Choose Fork A2: lift `sshExec` into a shared internal integration module.

The shared module should own SSH-specific types and behavior:

```ts
type SshExecResult =
  | { kind: 'remote-exit'; stdout: string; stderr: string; exitCode: number }
  | { kind: 'transport-error'; stdout: string; stderr: string; exitCode: number; reason: SshTransportFailureReason }
  | { kind: 'timeout'; stdout: string; stderr: string; exitCode: number };
```

The exact names can change during implementation, but the shape should be a discriminated union. A flat result plus sidecar flag would keep too much old ambiguity alive; callers could still accidentally branch only on `exitCode`. A union makes the transport decision explicit at every call site touched by this issue.

Choose Fork B3: layered classification.

The primitive should classify and retry. Seo-spider doctor should use a local step-builder helper that receives the classified result and produces correct `ok`, `detail`, and report routing. The helper should cover every remote doctor command in `runDoctorChecks()`:

- `connectivity`
- `sf-cli`
- `licence`
- `eula`
- `version`
- `disk-space`

The optional `version` step should also be transport-aware, even though it is not required. A transport failure there should not be silently described as "`--version` not supported" because that is another false domain explanation.

Choose a conservative Fork C retry policy:

- 3 total attempts.
- Brief linear backoff, for example 250 ms before attempt 2 and 500 ms before attempt 3.
- Retry only when `exitCode === 255` and stderr matches a canonical retryable SSH transport signature.
- Do not retry streaming calls.
- Do not retry permission/authentication failures.

Five attempts is too much for doctor. Doctor is user-facing preflight; it should absorb small handshake flakes, not turn a real outage into a long pause. Two attempts is slightly thin for the real symptom in the seed report. Three attempts is the best balance: first failure, one quick confirmation, one final chance.

The initial retryable allow-list should include:

- `kex_exchange_identification`
- `connection reset by peer`
- `software caused connection abort`
- `connection closed by remote host`
- `banner exchange`
- `connection timed out`

I would exclude `permission denied` and host-key/authentication families explicitly. I would not include `no route to host`, `host is unreachable`, or `network is unreachable` in the first implementation unless the seed has concrete evidence that these were transient in the target environment. They are network failures, but they often indicate routing, VPN, firewall, DNS, or host availability problems that the user should see immediately.

Choose Fork D1: each attempted doctor step renders a transport-specific detail, and required-step short-circuit remains.

The current doctor already stops on the first unresolved required step. Preserve that control flow. When the stopping step is transport-related, `nextDoc` should point to SSH/network/firewall/sshd troubleshooting instead of `integrations/seo-spider/docs/vps-setup.md`. This gives the user one faithful failure at the point the run became blocked, without inventing synthetic skipped steps or continuing through an unreliable connection.

Non-doctor commands should be updated only as much as needed to compile and preserve current behavior. If the shared primitive returns a union, `pull`, `resolve`, `project`, and helper paths such as `readSfVersion`, `findLatestRemoteCrawlDir`, `listRemoteConfigProfiles`, and crawl execution must handle `kind`. They should surface transport failures as transport failures in thrown errors, but this issue should not redesign their user-facing command contracts. A broader UX pass for non-doctor commands can be a follow-up.

Documentation should be modest but real:

- Update `integrations/docs/add-integration.md` to say SSH-backed integrations must use the shared SSH primitive and must not classify raw SSH stderr independently.
- Add or update a seo-spider SSH troubleshooting doc target for transport `nextDoc`.
- Cross-reference that target from the existing VPS setup guide if needed.

# Risks

The largest risk is over-expanding the shared layer. There is only one SSH-backed integration today. The shared module should contain the primitive, classification helpers, retry policy, and types. It should not become a broad integration runtime abstraction.

The second risk is breaking existing call sites that expect `CommandResult`. This is manageable because repo search shows the call sites are concentrated in `integrations/seo-spider/shared.ts` and the seo-spider tests. The implementation plan should require updating every `result.exitCode` branch touched by the new union, not leaving mixed old and new semantics.

The third risk is misclassifying remote command failures as transport. The retry predicate must be strict: `exitCode === 255` plus known transient stderr signature. Domain failures like missing CLI, missing licence, missing EULA, insufficient disk space, or remote PowerShell script exits must remain immediate `remote-exit` results.

The fourth risk is retrying commands with side effects. The doctor commands are safe to retry, but the primitive is also used by crawl execution and other non-doctor paths. Because transport failures occur before the remote command has successfully executed, retrying transport handshakes is acceptable, but streaming calls should be excluded in this issue because their stderr is inherited and unavailable for safe signature matching.

The fifth risk is documentation drift. If implementation creates shared behavior but only documents the seo-spider-local pattern, the next integration may still copy the wrong thing. The shared primitive needs one canonical authoring note.

# Simpler Alternative

The smallest acceptable alternative is to keep `sshExec` in `integrations/seo-spider/shared.ts`, add classification/retry there, and build a seo-spider-local doctor helper. That would fix the immediate user harm with less file movement.

I do not recommend that as the main plan because the issue intent is explicitly about future SSH-backed integrations inheriting the bug. A local-only fix preserves the copy-paste hazard. The shared-module lift is small enough to justify now because the primitive is already isolated, the imports are concentrated, and `integrations/_internal` is the existing place for integration-wide framework support.

# Checklist

- [ ] Create a small shared SSH module under `integrations/_internal/ssh.ts` or another synthesis-approved internal path.
- [ ] Move `SshParams`, `SshExecOptions`, `CommandResult` replacement types, `readProcessOutput`, and `sshExec` behavior into that module as appropriate.
- [ ] Keep `scpDownload` seo-spider-local unless implementation finds a clean reason to move it; the issue is SSH command execution, not SCP architecture.
- [ ] Define a discriminated SSH result union with `remote-exit`, `transport-error`, and `timeout`.
- [ ] Implement strict transport classification from `exitCode === 255` plus retryable stderr signatures.
- [ ] Implement 3 total attempts with brief bounded linear backoff for non-streaming classified transport failures.
- [ ] Exclude `stream: true` calls from retry/classification that depends on captured stderr.
- [ ] Preserve timeout kill-timer behavior.
- [ ] Update seo-spider runtime hooks and `setSeoSpiderRuntimeForTests` so tests can inject the new result shape.
- [ ] Update all seo-spider `sshExec` call sites to branch on the classified result instead of blindly reading `exitCode`.
- [ ] Add a doctor step-builder/helper that maps classified SSH results to faithful `DoctorStep` values.
- [ ] Keep current required-step short-circuiting, but route `nextDoc` according to whether the stopping failure is transport or domain.
- [ ] Ensure persistent transport failure never renders domain messages such as reinstalling Screaming Frog, adding a licence, accepting EULA, or fixing disk space.
- [ ] Ensure retry-then-success produces an OK doctor step and does not expose retry noise in the report.
- [ ] Preserve legitimate domain failures and their existing detail text where possible.
- [ ] Add tests for retry-then-success, persistent transport failure, legitimate domain failure with no retry, and streaming exclusion.
- [ ] Run `bun test integrations/tests/seo-spider.test.ts integrations/tests/seo-spider-shared.test.ts` if Bun supports those exact paths in this repo; otherwise run `bun test integrations/tests`.
- [ ] Run `bun run integrations:verify`.
- [ ] Update the integration authoring guide with the shared SSH primitive contract.
- [ ] Add or update the SSH/network troubleshooting doc target used by transport-aware `nextDoc`.

## Rebuttal Addendum

Claude's position is strongest where it insists the doctor step-builder is the real user-facing fix. I agree with that emphasis. A classified primitive alone would not prevent the current misleading message, because `runDoctorChecks()` is where raw command results become remediation text and `nextDoc`. Synthesis should keep the doctor helper mandatory, not optional.

I also agree with Claude on these points:

- Retry and classification should live together. Splitting retry into doctor would duplicate policy and deny non-doctor callers the transport resilience they can safely inherit.
- The persistent transport path should preserve the existing required-step short-circuit instead of collapsing the report into a synthetic terminal step or continuing through later remote checks.
- Tests should avoid real retry sleeps. The implementation plan should include injectable delay or an equivalent no-op test path.
- Non-doctor command UX should not be redesigned in this issue. Those paths should either branch on the union or use a narrow adapter that throws explicit transport/timeout errors, then leave richer command-specific handling for a follow-up.

Where I disagree is the physical location decision. Claude recommends keeping `sshExec` in `integrations/seo-spider/shared.ts` because there is only one SSH-backed integration today. That is a reasonable YAGNI instinct, but I think it undershoots the issue's stated framework intent. The seed and planning brief are not only asking "fix today's one file"; they are asking that future SSH-backed integrations' doctors do not inherit the same broken contract. If the implementation leaves the primitive in seo-spider and documents "new SSH integrations must import from seo-spider until a second consumer ships," it creates an awkward dependency direction: future unrelated integrations would depend on another app integration's private shared file. That is less clean than a tiny `integrations/_internal/ssh.ts` module.

The shared lift does not need to become an abstraction spree. It can be a single-purpose module with `SshParams`, `SshExecOptions`, `SshExecResult`, retry signatures, and `sshExec`. Seo-spider can still own its doctor helper, `scpDownload`, docs, and app-specific command logic. That keeps the diff bounded while avoiding a misleading "seo-spider is the canonical transport library" precedent.

I partially disagree on the retry count. Claude's 4-attempt argument is more quantitative than my original 3-attempt recommendation, and the 1.5 second worst-case retry delay per step is tolerable for doctor. Still, the math depends on an inferred 20 percent independent per-attempt failure rate. The seed proves at least one real flaky pattern, not a stable distribution. I would accept 4 attempts if synthesis wants the extra margin, but only with a strict allow-list, no streaming retries, no broad network probing, and no retry for auth/config errors. If the synthesis chooses 4, it should describe the choice as pragmatic margin, not as a statistically proven optimum.

I disagree with including `no route to host` and `network is unreachable` in the initial retryable list. Those can sometimes be transient, but they more often point to route, VPN, firewall, host, or local network state that the user needs to fix. The brief's strongest acceptance criterion is faithfulness: do not make the report say the wrong thing. Retrying `connection reset by peer`, banner exchange, kex reset, and timeout signatures is enough to cover the observed SSH handshake flake. Broader network-unreachable signatures should require field evidence before joining the allow-list.

I am cautious about adding `kind` to `DoctorStep`. Claude's proposed `kind: 'ok' | 'remote-failure' | 'transport-failure' | 'timeout'` is useful for `nextDoc` routing and tests, but it expands the public report shape. The plan should first ask whether `addAndMaybeStop` can receive the failure classification internally without exposing it in every step object. If there are no consumers relying on a stable `steps` shape beyond tests, exposing `kind` is fine. If the runner or downstream tooling renders these reports generically, keeping classification internal to the doctor helper may be the smaller safe change.

Finally, I disagree with the "authoring guide imports from seo-spider" compromise. The authoring guide should point SSH-backed integrations at a framework-owned internal primitive, not at another integration. If synthesis rejects the shared lift for this issue, the guide should simply document the required contract and explicitly mark shared extraction as the first task when a second SSH integration is introduced. It should not normalize cross-integration imports from seo-spider.

My synthesis preference after reading Claude remains:

- A2 for location: create a narrow framework-owned SSH module now.
- B3 for layering: primitive classifies/retries, doctor helper renders.
- C with either 3 or 4 attempts acceptable; prefer 3 for minimal latency, accept 4 for extra resilience if the retry list stays narrow.
- D1 for report shape: keep required-step short-circuit, make `nextDoc` transport-aware.
- Defer richer non-doctor UX, but make non-doctor transport errors explicit enough that they are not confused with remote domain exits.

### Rebuttal of Claude's Rebuttal

Claude's rebuttal usefully narrows the field. We are now aligned on B3, D1, the narrow retryable allow-list, no broad network-unreachable retry signatures, transport-aware optional steps, exhaustive `sshExec` call-site enumeration, and no real sleeps in tests. That means synthesis should not spend much energy on those topics except to record the merged agreement.

The remaining real disagreement is Fork A. Claude says copy-paste is a review-discipline problem, not a module-layout problem. I agree review discipline matters, but module layout is still part of the system's guidance. A future SSH integration importing from `integrations/seo-spider/shared.ts` is a code smell even if the authoring guide blesses it temporarily. It makes one app integration look like framework infrastructure. That is the exact boundary confusion `_internal` exists to avoid. If the primitive is framework-owned in intent, the path should say so.

Claude also argues that `_internal` currently holds plumbing, while `sshExec` is runtime transport behavior and therefore a category shift. That is true, but the category shift exists either way once the framework says "SSH-backed integrations must share this behavior." The cleaner move is to make the new category explicit with one narrow module. A small `integrations/_internal/ssh.ts` is not a broad runtime layer; it is a named home for a shared transport contract. The alternative creates a hidden shared contract inside seo-spider and then asks docs and reviewers to remember the exception.

I do not think this should become a user-call fork. Both options are executable, but the phase brief already states that the framework-level contract is broken and that future SSH-backed integrations are part of the intent. Given that intent, A2 is the stronger synthesis answer. A1 is a valid smaller patch, but it optimizes for today's one consumer at the cost of a confusing dependency rule tomorrow. The implementation delta is small enough that we should pay it now.

On Fork C, Claude's rebuttal makes 4 attempts more compelling by pointing out that required-step short-circuit caps the retry overhead on a persistent outage. I can accept 4 attempts as the synthesized policy if the plan also locks in:

- no retry for `stream: true`;
- no retry for auth, host-key, identity-file, or permission failures;
- no retry for `no route to host`, `network is unreachable`, or similar broad network-state errors in the first implementation;
- injectable delay for tests;
- no configuration surface for attempt count in this issue.

I still prefer 3 attempts as the simplest first budget, but the difference is no longer worth blocking synthesis. If 4 wins, the rationale should be "small bounded resilience margin for a flaky preflight," not "proven statistically optimal." That keeps the plan honest.

On `DoctorStep.kind`, Claude's rebuttal did not push further. My position remains: expose a classification field only if implementation confirms the report shape is not treated as a stable external contract. If the only consumers are tests and generic rendering of `Record<string, unknown>`, `kind` is acceptable and may make `nextDoc` routing and assertions cleaner. If there is any external renderer that assumes the current four-field step shape, keep classification internal to the helper and report-level routing.

Net update for synthesis:

- Prefer A2 and do not escalate Fork A to the user unless synthesis wants an explicit product call on architecture style.
- Accept 4 attempts if the narrow allow-list and non-retryable exclusions are locked.
- Treat B3 and D1 as settled.
- Add implementation checklist items for every `sshExec` call site, optional-step transport detail, test delay injection, and either a public `DoctorStep.kind` field or an internal equivalent chosen after checking report consumers.

## Addendum Log

- Initial independent planning position written on 2026-04-24 from `planning/plan.md` and live repo inspection, without reading `planning/claude.md`.
- Rebuttal addendum written on 2026-04-24 against Claude's independent planning position only; Claude's rebuttal addendum was not read or answered.
- Second rebuttal addendum written on 2026-04-24 at explicit user request, responding to Claude's rebuttal addendum.
