# Position

The defect is real, framework-owned, and under-scoped in the seed's framing. The seed treats this as "lift the pragmatic fix into a shared layer," but the pragmatic fix is not actually in this worktree at baseline — `sshExec` at `integrations/seo-spider/shared.ts:438–471` is still the flat unclassified `{ stdout, stderr, exitCode }` shape and `runDoctorChecks` still reads `exitCode === 0` directly at every remote-command step (`shared.ts:905–912` connectivity, `shared.ts:918–933` sf-cli, `shared.ts:945–955` licence, `shared.ts:969–980` eula, `shared.ts:1019–1031` disk). Planning must not inherit the pragmatic fix as a given; it must design the whole fix.

That said, I reject the seed's structural recommendation to extract `sshExec` into a framework-shared module right now. Today there is exactly one SSH-backed integration in the repo (seo-spider). Lens is HTTP. Creating `integrations/_internal/ssh.ts` before a second SSH consumer exists is designing for a hypothetical future and directly contradicts YAGNI. The defect is present in exactly one file; fix it in exactly that file; document the pattern so the next SSH integration inherits it correctly.

On the other three forks my position is strong. Classification belongs in the primitive because retry belongs in the primitive; both must be co-located or retry leaks policy into every caller. The retry policy should be **4 attempts with a 250/500/750 ms linear backoff**, which matches the seed's "2–3 attempts" recommendation with one margin attempt and stays within ~1.5 s of wall-clock per failing step. The doctor report stays with per-step short-circuit on required failure (D1), with the `nextDoc` hint upgraded to route transport failures at an SSH/network troubleshooting doc instead of `vps-setup.md`. Non-doctor commands (`pull`, `resolve`, `project`) get retry for free from the primitive-layer retry and are protected by a thin `unwrapRemoteExit` adapter that throws on transport-error — a follow-up issue handles considered user-facing transport behavior for each.

The single most important planning point: the doctor steps are the bug site, not the primitive. Hardening `sshExec` to return a classified union is necessary but not sufficient. Every remote-command step in `runDoctorChecks()` currently reads `exitCode` directly; all of them must funnel through a new step-builder helper or the fix does not land. This is the largest surface change in the implementation phase and the most regression-risky.

# Recommended Direction

## Fork A (primitive location) — A1: keep `sshExec` in `integrations/seo-spider/shared.ts`

- Fix in place. Do not create `integrations/_internal/ssh.ts` in this issue.
- Add an obligation to the integrations authoring guide: any new SSH-backed integration must import (not copy) from seo-spider's primitive until a second SSH consumer ships, at which point extraction to a shared module is mandatory and is its own tracked refactor.
- Rationale: one consumer does not justify a shared-module surface. Half-extracting for future use is worse than leaving the canonical primitive where it is and moving it wholesale when a second consumer exists. The repo has no existing cross-integration shared runtime surface; introducing one carries an architectural cost that is not earned by today's reality.

## Fork B (classification layer) — B3 with scope discipline: primitive classifies + retries; doctor step-builder interprets; thin adapter for non-doctor callers

- `sshExec` returns a discriminated union `SshExecOutcome = { kind: 'remote-exit', exitCode, stdout, stderr } | { kind: 'transport-error', reason, stderr, attempts } | { kind: 'timeout', elapsedMs }`. The `reason` field names the matched signature (`kex_reset`, `connection_reset`, `connection_aborted`, `banner_exchange`, `connection_closed`, `connect_timeout`) so the step-builder can choose transport-specific `detail` text.
- Retry lives inside `sshExec`. It is the only place it can live if we want `pull`/`resolve`/`project` to benefit from it without repeating policy at every call site.
- Doctor step construction goes through a new helper `buildRemoteStep({ name, required, onRemoteExit(result) => { ok, detail }, onTransportError(reason) => string, onTimeout(ms) => string })` that reads the union and builds the `DoctorStep`. Every remote-command step in `runDoctorChecks()` is rewritten to call this helper.
- Non-doctor callers keep their existing happy-path by wrapping in a `unwrapRemoteExit(outcome)` that returns `{ stdout, stderr, exitCode }` on `remote-exit` and throws a typed `TransportError` or `SshTimeoutError` otherwise. This preserves their existing code and scopes this issue strictly. A follow-up issue gives each command a considered transport behavior (retry surfacing, graceful abort, resume from state, etc.).
- Rationale: classification and retry are one policy, they must co-locate. But the full user-facing consequence of classification (per-step `detail` wording, `nextDoc` routing) is a doctor-layer concern and does not belong inside the primitive. Layered is the only shape that puts each policy in its correct layer without forcing every caller to reimplement.

## Fork C (retry policy) — 4 attempts, linear backoff at 250/500/750 ms, canonical retryable-stderr allow-list, permission-denied family explicitly excluded

- **Attempt count**: 4. Rationale: per-call failure rate of ~20 % (seed's empirical 1-in-5) gives per-attempt success probabilities 80 %, 96 %, 99.2 %, 99.84 %. Doctor runs ~5 SSH steps per pass, so the per-step target should be ≥99 % to keep per-run pass rate > 95 %. 3 attempts is borderline; 5 is what the pragmatic fix used but contributes only 0.13 % over 4. 4 is the minimum defensible choice.
- **Backoff**: linear, 250 ms increments. Delays 250 / 500 / 750 ms between attempts 1→2, 2→3, 3→4. Maximum added wall clock per step: 1.5 s. Total maximum wall clock for a 5-step doctor where every step's first three attempts fail: 7.5 s of retry overhead on top of baseline. Acceptable for a preflight.
- **Retryable stderr allow-list** (substring match, case-insensitive):
  - `kex_exchange_identification` → `kex_reset`
  - `connection reset by peer` → `connection_reset`
  - `software caused connection abort` → `connection_aborted`
  - `connection closed by remote host` → `connection_closed`
  - `banner exchange` → `banner_exchange`
  - `connection timed out` → `connect_timeout`
  - `no route to host` → `network_transient` (weaker evidence; include with inline comment)
  - `network is unreachable` → `network_transient` (same)
- **Non-retryable** (explicit — match before retryable, hard fail):
  - `permission denied`
  - `no matching host key type`
  - `host key verification failed`
  - `bad permissions`
  - `identity file ... not accessible`
- **Retry predicate**: `exitCode === 255 && matches one retryable signature && !matches any non-retryable signature && stream !== true`. Any other exit code skips retry.
- **Streaming exclusion**: `stream: true` calls bypass the retry path entirely. Their stdio is `'inherit'` and captured stderr is empty, so signature matching is impossible. Document this at `shared.ts:451–455` with a line of comment.

## Fork D (doctor report shape) — D1: per-step short-circuit with transport-aware `nextDoc`

- First persistent transport failure on a required step triggers the existing `addAndMaybeStop` short-circuit. No collapse, no continue-past.
- `addAndMaybeStop` is updated to read the `DoctorStep.kind` (or equivalent classification passed through) and pick the `nextDoc` accordingly:
  - transport failure → `integrations/seo-spider/docs/ssh-troubleshooting.md` (new doc)
  - domain failure → `integrations/seo-spider/docs/vps-setup.md` (existing)
- The `DoctorStep` type grows one field: `kind: 'ok' | 'remote-failure' | 'transport-failure' | 'timeout'`. `ok: boolean` remains for backward compatibility but is derived (`kind === 'ok'`). This minimizes downstream churn in any consumer that renders the step list.
- Scope of classification beyond doctor: kept minimal in this issue via the `unwrapRemoteExit` adapter described in Fork B. Follow-up issue `improve-remote-command-transport-behavior` (or similar) handles per-command transport strategy for `pull`/`resolve`/`project`.

## Execution order (for the implementation phase)

1. Define `SshExecOutcome` union and the retryable/non-retryable signature constants in a new small module co-located with `shared.ts` (e.g., `integrations/seo-spider/ssh-outcome.ts`). Keeps `shared.ts` from ballooning; positioned for trivial extraction if Fork A flips later.
2. Rewrite `sshExec` at `shared.ts:438–471` to build the outcome union and loop the retry internally. Preserve timeout kill-timer semantics, `stream: true` passthrough, `scpDownload` untouched.
3. Introduce `buildRemoteStep` helper.
4. Rewrite each remote-command step in `runDoctorChecks()` to call `buildRemoteStep`. Five call sites minimum (connectivity, sf-cli, licence, eula, disk).
5. Upgrade `addAndMaybeStop` to branch `nextDoc` on the stopping step's kind.
6. Introduce `unwrapRemoteExit` adapter. Wrap the three non-doctor call sites in `pull`, `resolve`, `project`.
7. Update `setSeoSpiderRuntimeForTests` mock shape to return `SshExecOutcome` (or accept a transport-failure policy the mock expands into a sequence of outcomes).
8. Add four new unit tests (retry-then-success, persistent-transport-fail, legitimate-domain-fail, streaming-exclusion).
9. Verify existing doctor tests pass (all-pass, early-stop, disk-space failure).
10. Write `integrations/seo-spider/docs/ssh-troubleshooting.md`. Cross-reference from `vps-setup.md`.
11. Update the integrations authoring guide with the retry + classification contract.

# Risks

- **Test mock signature cascade**. `setSeoSpiderRuntimeForTests` is the single mock point, but the shape change propagates into every test case that stubs `sshExec`. Risk of silent test staleness if a mock returns the old `{ stdout, stderr, exitCode }` shape and TypeScript does not catch it. Mitigation: make the old shape structurally incompatible (e.g., union has no `exitCode` at top level), forcing a type error at every stale mock.
- **`runDoctorChecks` refactor regression**. Rewriting five step-construction sites is where a correctness regression is most likely. The existing tests pin happy-path and one unhappy path (disk-space) — that is not enough. The four new tests must also cover each step's transport wiring for at least one step.
- **Backoff timing in tests**. Tests must not sleep 1.5 s of real wall clock per retry. The retry helper must accept an injectable delay function; tests pass a no-op delay.
- **`unwrapRemoteExit` swallowing classification**. Non-doctor callers wrapped in the adapter will `throw` on transport-error, but nothing in their current error-handling distinguishes that from a generic shell error. Risk: pull/resolve/project surface a user-unfriendly error until the follow-up issue considers their transport behavior. Mitigation: document this as the explicit tradeoff of scoping this issue to doctor; the follow-up is tracked.
- **`nextDoc` rename breaks deep links**. If documentation elsewhere (README, project docs, external onboarding) deep-links to `vps-setup.md#something`, those links are fine. But if any doc deep-links to the old sf-cli section expecting that to be the routed doc for CLI-missing, we need to audit. Low risk.
- **Non-retryable list false-negatives**. If a real transient failure emits stderr matching `permission denied` (e.g., ssh-agent flake), it will hard-fail. Mitigation: be conservative on the non-retryable list — only include patterns that are definitively auth/config errors. The listed five qualify.
- **Retry count under-provisioning**. 4 attempts is math-justified at ~20 % per-call failure. If the real failure rate is higher (network degradation) the retry budget is insufficient. Mitigation: log retry events through existing runtime logging so the count is visible; raise the attempt count under a tracked change with evidence if the field rate is higher.
- **Seed report's acceptance criteria mismatch**. The seed says several items are "Applied in seo-spider only" but the repo baseline has none of them. Risk: a reader of the seed expects to audit the current code against those annotations and gets confused. Mitigation: the plan's addendum log notes this and the seed file is preserved as `seed.md` but not relied on for state.

# Simpler Alternative

The smallest-possible defensible fix, if the user prefers scope minimization over seed fidelity:

- Add a `kind` field to the existing `CommandResult` without changing to a union: `CommandResult = { stdout, stderr, exitCode, kind: 'remote-exit' | 'transport-error' | 'timeout' }`. Existing fields remain set; `kind` is informational.
- Retry inside `sshExec` against a hard-coded signature list. No exports, no new file.
- Introduce only one helper (`buildRemoteStep`) at the doctor layer; rewrite the five step sites.
- `nextDoc` routing stays as-is in this alternative (always `vps-setup.md`). Transport-specific `detail` text is the only user-facing improvement.
- Skip the authoring-guide rewrite. Skip the `ssh-troubleshooting.md` doc. Skip the `unwrapRemoteExit` adapter — non-doctor callers read `result.kind` directly if they care (zero for now).

This alternative lands in a significantly smaller diff. It satisfies the seed's core intent (doctor stops rendering transport failures as domain failures) but does not fully honor the seed's "transport-layer remediation pointer" acceptance criterion. I recommend against it only because the `nextDoc` routing is the piece the user directly feels — routing them at SSH troubleshooting instead of `vps-setup.md` is half the UX win of the fix, and the new doc is one small markdown file. But if the user wants the absolute minimum change, this alternative works.

# Checklist

This is a planning checklist — decisions the synthesis must lock in. The implementation checklist will inherit from these.

- [ ] Lock Fork A: confirm A1 (keep in seo-spider) vs A2 (lift now).
- [ ] Lock Fork B: confirm B3 (layered) vs B1 (primitive only) vs B2 (doctor only).
- [ ] Lock Fork C attempt count: 3, 4, or 5.
- [ ] Lock Fork C backoff shape and max wall-clock per step.
- [ ] Lock Fork C retryable-stderr allow-list, including final decision on `no route to host` / `network is unreachable`.
- [ ] Lock Fork C non-retryable list.
- [ ] Lock Fork D report shape: D1 (short-circuit), D2 (collapse), or D3 (continue).
- [ ] Lock sub-fork: scope non-doctor commands in this issue, or defer via `unwrapRemoteExit` adapter + follow-up issue.
- [ ] Confirm `DoctorStep` shape extension (add `kind` field vs. reuse `ok`/`detail` only).
- [ ] Confirm authoring-guide update is in scope for this issue or deferred.
- [ ] Confirm new `ssh-troubleshooting.md` doc is in scope or deferred.
- [ ] Confirm test delay-injection approach (tests must not sleep real time).
- [ ] Confirm no new runtime dependency is acceptable (the plan adds zero).

## Rebuttal Addendum

Written against Codex's independent planning position only (not against Codex's rebuttal). Three of the four forks land close enough that synthesis is straightforward; Fork A is the real debate, Fork C has two small refinements, and Codex surfaced two completeness catches that I should concede.

### Fork A — I still prefer A1, but Codex's A2 is defensible and the diff delta is smaller than it looks

Codex's core argument for A2 is the copy-paste hazard: "A local-only fix preserves the copy-paste hazard." I disagree with the framing. Copy-paste is a review-discipline failure mode, not a module-layout failure mode. A future SSH-backed integration author who is willing to copy a hardened primitive from `integrations/seo-spider/shared.ts` is equally willing to copy from `integrations/_internal/ssh.ts`; moving the file does not change that person's behavior. The actual lever against copy-paste is the authoring guide plus review, and my plan already commits to that lever regardless of fork outcome.

Codex's secondary argument is that `integrations/_internal/` is "the existing place for integration-wide framework support." I want to contest that framing without over-claiming. The existing `_internal` modules (`config.ts`, `errors.ts`, `profile.ts`, `registry.ts`, `session.ts`, `types.ts`) are framework plumbing — they load config, register integrations, define errors and types, exchange session data. Adding a runtime transport primitive that spawns child processes, manages timeouts, and owns retry policy is a category shift for that folder. It may still be the right place; but "already the place for cross-integration support" is not the full picture.

Where I concede: the `SshExecOutcome` union type, the retryable/non-retryable signature constants, and the transport-failure-reason enum are legitimate shared-type citizens even if `sshExec` itself stays in seo-spider. A middle position — "types in `_internal`, implementation in seo-spider until a second SSH consumer exists" — is worse than either extreme because it fragments the primitive. So I still prefer A1 cleanly, but I will not fight A2 if synthesis picks it. My execution-order step 1 (`integrations/seo-spider/ssh-outcome.ts`) is mechanically identical to Codex's step 1 (`integrations/_internal/ssh.ts`); the implementation diff is nearly the same, and the decision is essentially "does the test-harness rework of `RuntimeHooks` land in this issue or in a follow-up extraction." Codex's A2 asks for that rework now. I prefer to defer it.

**Where this leaves synthesis**: A1 is the YAGNI-aligned, smaller-diff choice and I will defend it. A2 is the framework-signaling choice and Codex makes a clear case. If the user wants a single right answer, I recommend the user make the call; both positions are execution-ready and the delta is narrow.

### Fork B — Aligned, but Codex caught call sites I under-enumerated

Codex and I both land on B3 (layered: primitive classifies + retries, doctor step-builder interprets, thin adapter for non-doctor callers). The shape and direction match.

Codex's addition is correctness-positive: the `unwrapRemoteExit` adapter must cover `pull`, `resolve`, `project`, **and also** `readSfVersion`, `findLatestRemoteCrawlDir`, `listRemoteConfigProfiles`, and the crawl-execution path. I listed only the three command entry points. I concede this is an incomplete enumeration — the adapter needs to wrap every `sshExec` call site in seo-spider, not just the user-facing commands. The implementation plan should enumerate them exhaustively (likely via a repo-wide grep of `sshExec(` during the implementation draft) and wrap each one.

No forked decision to synthesize here; both positions agree. Execution-checklist update: add an explicit sub-step that enumerates every `sshExec` caller and decides per-call-site whether the adapter is the right shape or whether the caller wants to branch on the union directly.

### Fork C — Two small deltas, one concession and one defense

**Concession on the allow-list.** Codex excludes `no route to host` and `network is unreachable` from the retryable set. My plan included them with a "weaker evidence" caveat. Codex is right. Those two signatures typically indicate a standing condition — VPN dropped, routing table broken, firewall change, host down — not a handshake flake. Retrying for 1.5 s and then giving up with "SSH transport flake" is actively worse UX than immediately surfacing "no route to host" because the real remediation in those cases is "fix your network stack," not "wait for sshd to calm down." I withdraw those two signatures from my retryable list and concede Codex's narrower initial set. If later evidence shows they are transient in some environment, they can be added under a tracked change with evidence — consistent with how I framed retry-count revisions.

**Defense of 4 attempts over 3.** Codex argues "Five attempts is too much... Three attempts is the best balance." I don't dispute 5 is excessive; my plan agrees. The question is 3 vs. 4. Codex's latency argument is that 4 attempts adds 250 ms over 3 attempts in the worst case. That is true in isolation but gets much smaller under the existing short-circuit behavior: `addAndMaybeStop` stops on the first required-step failure, so a real transport outage burns at most one step's retry budget (not five steps' worth). The practical worst-case latency delta between 3 and 4 attempts is 250 ms of user-perceivable wait on the step that actually fails, not 250 ms × 5 across a failing preflight run. The correctness benefit is real: at ~20 % per-call failure, 3 attempts gives 99.2 % per-call success and a 5-step doctor compounds to ~96 % run pass rate; 4 attempts gives 99.84 % per-call and ~99.2 % per-run. That 3-percentage-point compound improvement is worth 250 ms of tail latency on the single step that triggers short-circuit.

That said, this is a calibration decision, not a correctness decision. If Codex holds 3, I am fine synthesizing to 3 as long as the retry helper accepts attempt count as a parameter so it can be bumped without a primitive rewrite if field evidence later shows 3 is insufficient. My 4-attempt preference is the minimum-defensible against math; Codex's 3-attempt preference is the minimum-defensible against latency. Either is acceptable; synthesis should pick one and document the reasoning so the decision is auditable.

### Fork D — Aligned, and Codex caught an optional-step completeness gap

Both positions land on D1 (short-circuit, transport-aware `nextDoc`). No structural disagreement.

Codex's completeness catch: the `version` step is optional but must be transport-aware, because a transport failure there that gets rendered as "`--version` not supported" is the same class of false-domain-message bug that this issue exists to fix. I did not name `version` in my list (connectivity, sf-cli, licence, eula, disk) — Codex's enumeration is more complete and should be the source of truth for the implementation checklist. The step-builder helper must apply uniformly to required AND optional remote-command steps. I concede this and my position absorbs it.

There is also a subtle consequence of this for `addAndMaybeStop`: an optional step failing on transport does not trigger short-circuit (it is optional), but its `detail` must still be transport-faithful. The step-builder handles this regardless of `required`; the short-circuit logic only changes `nextDoc` routing when a required step fails.

### Net effect on my position for synthesis

- Fork A: I still prefer A1; Codex's A2 is defensible; user call.
- Fork B: aligned on B3; adopt Codex's fuller call-site enumeration.
- Fork C: adopt Codex's narrower retryable allow-list; I defend 4 attempts but will accept 3.
- Fork D: aligned on D1; adopt Codex's transport-aware treatment of optional steps including `version`.

Three of four forks are synthesis-ready with a minor position update on my side. Fork A is the only fork with a real choice left; both positions are execution-ready so the decision does not block implementation drafting.

## Rebuttal Addendum II — Rebuttal of Codex's Rebuttal

Added at user request for a second round before synthesis. This is a departure from the default one-rebuttal-per-side rule and should not be treated as a pattern to repeat.

### Fork A — "Awkward dependency direction" overstates what would actually exist

Codex sharpened the A2 case with a new argument: "If the implementation leaves the primitive in seo-spider and documents 'new SSH integrations must import from seo-spider until a second consumer ships,' it creates an awkward dependency direction: future unrelated integrations would depend on another app integration's private shared file."

This argument runs against a hypothetical, not today's reality. Today there are zero integrations depending on `integrations/seo-spider/shared.ts` — lens uses HTTP. The "awkward dependency direction" only materializes when a second SSH integration ships, and at that exact moment the extraction to `_internal/ssh.ts` becomes the obvious move because the requirement is suddenly concrete. My A1 position is not "normalize cross-integration dependency on seo-spider forever"; it is "fix in place today and extract when there are actually two consumers," which is when the extraction is cheapest to design correctly because the real second caller is sitting right next to it.

However, Codex is right on one sub-point that improves my A1 position: documenting the authoring guide as "import from seo-spider's shared.ts until extraction" would normalize cross-integration imports. That is a bad precedent even temporarily. I withdraw that phrasing. My updated A1 stance is: **authoring guide documents the SSH transport contract (classified outcome, retry predicate, signature allow-list, step-builder pattern) without pointing at any specific implementation file. The guide explicitly marks "extract `sshExec` and its classification into `integrations/_internal/ssh.ts`" as a **prerequisite task** for introducing a second SSH-backed integration — a blocker to integration work, not an afterthought.** This keeps A1 honest: the primitive stays in seo-spider today, but the day a second consumer arrives, the extraction happens first and then the second consumer is written against the already-shared module.

Codex also narrowed A2's scope to a minimal single-purpose module (`SshParams`, `SshExecOptions`, `SshExecResult`, signatures, `sshExec` — no `scpDownload`, no doctor helper, no app logic). That narrowing defuses my "category shift for `_internal/`" objection partially; a single-purpose transport module is a smaller category shift than a broad transport-runtime abstraction. I will not repeat the category-shift argument against this narrower scope.

**Net Fork A update**: I continue to hold A1, with the authoring-guide phrasing tightened per Codex's point. The real fork is now narrower than before: A1 defers the extraction + test-harness rework until a second consumer exists; A2 does it now. Both are execution-ready. The user's call at synthesis.

### Fork C — Concede the statistical framing, hold 4 attempts on pragmatic grounds

Codex is right that I overclaimed when I called 4 attempts "math-justified" or "the minimum defensible against math." The 20 % per-call failure figure comes from one stress-run observation in the seed report; it is a single empirical data point, not a measured failure distribution. Retry math conditioned on that one point is illustrative, not definitive.

I accept Codex's reframing: **if synthesis picks 4, it should be described as pragmatic margin over the seed's 3-attempt recommendation, not as a statistical optimum**. My earlier characterization overreached. The underlying preference — one extra attempt gives meaningful headroom under short-circuit-bounded latency — stands, but the case for it is pragmatic, not proven.

I also accept Codex's gate on whatever count is chosen: strict allow-list, no streaming retries, no broad network probing, no retry for auth/config errors. Those are all in my position already; re-affirming them here.

### `DoctorStep.kind` — valid objection; I accept this as a synthesis-negotiable

Codex's point is sharp: adding `kind` to the public `DoctorStep` shape expands the report surface for a feature primarily needed by `nextDoc` routing (internal) and tests (internal). If no downstream consumer renders the `steps` array with transport-specific behavior, exposing classification publicly is premature.

Concede: the classification does not need to live on `DoctorStep` to satisfy the acceptance criteria. Two viable shapes are:

1. **Field on `DoctorStep`** (my original): `kind: 'ok' | 'remote-failure' | 'transport-failure' | 'timeout'`. Smallest code; tests and `addAndMaybeStop` read the same field.
2. **Classification passed laterally** (Codex-aligned): the step-builder returns `{ step: DoctorStep, classification: StepClassification }` internally. `addAndMaybeStop` consumes the classification for `nextDoc`. Tests use the step-builder's return shape (not the public `DoctorStep`) to assert classification. `DoctorStep` public shape is unchanged.

Shape (2) is the smaller public surface. Shape (1) is the smaller implementation. Both satisfy every acceptance criterion. Synthesis should pick based on whether any non-test consumer is expected to read step classification; if not, (2) is the better default.

I withdraw my implicit preference for (1). **Synthesis choice; no position lock from me.**

### Where Codex and I now stand

- **Fork A**: Codex A2 vs. Claude A1, with the "awkward dependency" framing contested and the authoring-guide phrasing fixed. One real decision left for the user.
- **Fork B**: Fully aligned. No residual disagreement.
- **Fork C**: Attempt count — 3 or 4, both acceptable. Allow-list and non-retryable list — aligned after my first rebuttal's concession. Framing of the attempt-count rationale — pragmatic, not statistical. Aligned.
- **Fork D**: Aligned on D1, with `version` step absorbed. `DoctorStep.kind` open as a synthesis-choice sub-decision.

The second round narrows the residual fork set to exactly one real user call (Fork A location) plus two micro-calibrations (Fork C attempt count 3 vs. 4, Fork D classification surface exposure). Synthesis remains unblocked.

## Addendum Log

- Independent planning position written on 2026-04-24 from `planning/plan.md` plus live repo evidence (via an Explore agent surface map), without reading `planning/codex.md`.
- Position disagrees with the seed's framing on Fork A (primitive location), recommending A1 (in-place fix) rather than immediate extraction to a shared framework module. All other forks are aligned or refined beyond the seed's recommendation range.
- Rebuttal addendum written on 2026-04-24 against Codex's independent planning position only (Codex's `## Rebuttal Addendum` was still `Pending` and was not read). Net position update after rebuttal: concede `no route to host` and `network is unreachable` off the retryable stderr list (Codex's call), absorb Codex's fuller enumeration of non-doctor `sshExec` call sites into the `unwrapRemoteExit` adapter scope, absorb Codex's catch that the optional `version` doctor step must also be transport-aware. Still hold A1 for Fork A and still hold 4 attempts for Fork C, but both are synthesis-negotiable and do not block implementation drafting.
- Rebuttal Addendum II (rebuttal-of-rebuttal) written on 2026-04-24 at explicit user request. This is a departure from the default one-rebuttal-per-side rule. Net position updates after second round: withdraw "import from seo-spider's shared.ts" authoring-guide phrasing and replace with "document the contract; mark extraction to `_internal/ssh.ts` as a prerequisite task for any second SSH integration" (Codex's point — avoids normalizing cross-integration imports); concede the statistical framing of the 4-attempt argument and reclassify it as pragmatic margin not statistical optimum (Codex's correction); withdraw implicit preference for `kind` on the public `DoctorStep` and accept lateral internal classification as an equally valid synthesis choice (Codex's YAGNI point on public surface). Residual forks for synthesis: Fork A (A1 vs. A2, user call), Fork C attempt count (3 vs. 4, calibration), Fork D classification surface (field on `DoctorStep` vs. lateral internal).
