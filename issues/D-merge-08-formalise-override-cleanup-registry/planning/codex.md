# Position

- The current daemon cleanup contract in `.claude/browser-core/scripts/cdp-core.mjs` is not a reusable lifecycle seam. `runDaemon()` hard-codes geolocation cleanup in both `shutdown()` and the `stop` command, so every new reversible override would have to hand-edit those same call paths again.
- The registry should be owned per daemon inside `runDaemon()`, not as a process-global helper. Cleanup ownership belongs to one attached tab session, and the state has to die with that session.
- The registry should be keyed by mutated browser surface rather than by command name. `emulate_device`, `set_viewport`, and `set_user_agent` overlap only partially; a command-keyed registry would let one command clear state that a later command intentionally replaced.
- Each registry entry should carry a stable surface key, the source action that registered it, an async cleanup function, and a registration sequence. Registration should happen only after the setter succeeds. Re-registering the same surface should replace the prior entry so shutdown drains only the currently active state.
- `shutdown()` and `stop` should converge on one shared drain path. That drain should run all active entries in reverse registration order, continue after individual failures, and retain enough context to report which surface and source action failed.
- `get_console_logs` should not be folded into this registry. A cleanup registry solves reversible override teardown. Console logging is a listener-plus-buffer lifecycle with separate questions about attach timing, retention, and drain semantics.

# Recommended Direction

- Formalise a per-daemon cleanup registry inside `runDaemon()` in `.claude/browser-core/scripts/cdp-core.mjs`.
- Define registry ownership by CDP surface, starting with `geolocation`, `device_metrics`, `user_agent`, and any additional surface `emulate_device` mutates once implementation proves it.
- Treat `emulate_device` as a composed writer that may register more than one surface entry. `set_viewport` should own only the viewport or device-metrics surface it changes. `set_user_agent` should own only the user-agent surface it changes.
- Keep the first implementation tranche limited to reversible override-class commands: migrate existing `set_geolocation` cleanup onto the registry, then add `set_viewport`, `set_user_agent`, and `emulate_device` only where each touched surface has a deterministic inverse action or a captured baseline restore path.
- Defer `get_console_logs` to a separate planning decision covering listener attach and detach, buffer capacity, eviction, and read semantics.
- Defer `set_cookie`, `clear_cookies`, `get_performance_metrics`, and `get_accessibility_audit` from this issue. They do not depend on the cleanup registry, and bundling them here would make it harder to judge whether the registry contract itself is correct.
- For cleanup failure handling, make `stop` surface an aggregated failure when any registered cleanup fails because that path still has a live requester. For passive shutdown paths such as idle timeout, tab detach, tab close, `SIGINT`, and `SIGTERM`, still drain every entry, emit structured cleanup-failure observability, and then detach.

# Risks

- A command-keyed registry is the main design trap. If cleanup ownership is attached to `emulate_device` or `set_viewport` as whole commands instead of the surfaces they mutate, later overrides can be silently undone during shutdown.
- `set_user_agent` may not have a simple clear call. If the plan assumes a direct inverse without proving one, implementation will either invent fallback behavior or leak altered state across the daemon lifetime.
- `emulate_device` may affect more than viewport dimensions. If the plan does not enumerate every touched CDP surface before coding starts, the registry can look complete while still missing real teardown work.
- Returning success from `stop` before the shared drain finishes would preserve the current blind spot where cleanup errors are visible only on stderr.
- Pulling `get_console_logs` into the same issue would hide a second state machine inside registry work and make review much harder.

# Simpler Alternative

- The simpler alternative is to keep adding one-off cleanup branches beside geolocation and maybe collapse future overrides into one coarse `emulation` slot.
- I do not recommend that path. It is only simpler for the first extra command, and then it recreates the current problem: shutdown logic grows command-specific branches, overlap between overrides becomes ambiguous, and verification has no single contract to test.

# Checklist

- [ ] Registry contract: add per-daemon helpers in `.claude/browser-core/scripts/cdp-core.mjs` for register, replace, and drain using a stable surface key, source action label, async cleanup function, and registration sequence.
- [ ] Shared shutdown path: route both `shutdown()` and the `stop` command through the same drain helper so teardown logic lives in one place.
- [ ] Registration rule: mutate the registry only after a setter succeeds; a failed setter must leave the previously active cleanup entry unchanged.
- [ ] Drain order: drain active entries in reverse registration order and keep draining after individual failures so one bad cleanup does not mask later ones.
- [ ] Surface inventory: explicitly list which CDP surfaces are mutated by `set_geolocation`, `set_viewport`, `set_user_agent`, and `emulate_device` before implementation starts.
- [ ] Inverse proof: require a deterministic clear or restore path for every in-scope surface before adding the command to this issue; where no `clear*` method exists, capture and restore the daemon baseline intentionally rather than guessing.
- [ ] Command tranche: migrate `set_geolocation` to the registry first, then add `set_viewport`, `set_user_agent`, and `emulate_device` against the same lifecycle contract.
- [ ] Deferred scope: leave `get_console_logs`, `set_cookie`, `clear_cookies`, `get_performance_metrics`, and `get_accessibility_audit` out of this planning issue.
- [ ] Failure contract: on `stop`, return a structured aggregated failure if any cleanup action fails; on passive shutdown, emit structured observability with target and session context for each failed cleanup.
- [ ] Unit coverage: add registry-focused tests under `.claude/browser-core/tests/unit/` covering register, replace, reverse-order drain, and multi-failure aggregation.
- [ ] Regression coverage: preserve existing `.claude/browser-core/tests/unit/geolocation.test.mjs` behavior and add targeted tests for any new override normalization or command-routing logic.
- [ ] Manual verification: prove that repeated override changes on the same tab are fully cleared on explicit `stop` and on daemon shutdown triggered by tab close.

## Rebuttal Addendum

- Claude's strongest point is the simplification around one daemon-local drain path. I agree with keeping the registry inside `runDaemon()`, draining in reverse-registration order, and removing the `stop` command's duplicate geolocation clear so teardown ownership stops being split across two paths.
- I also agree that `get_console_logs` should stay out of this issue. Claude usefully spells out why: listener attach, buffer size, eviction policy, and drain semantics are a separate lifecycle problem even if a future subscription can reuse the same cleanup-registration seam.
- My main disagreement is the ownership model for registry keys. Claude frames the map as keyed by override name and suggests a composite `'device'` key beside separate `'viewport'` and `'user_agent'` keys. I still think that is too command-shaped. The problem we need to model is mutated browser surfaces, not whichever helper happened to write them. If `emulate_device` mutates device metrics and user agent, then those surfaces need explicit ownership or we end up with overlapping teardown authority that is only "safe" because duplicate clear calls happen to be idempotent. That is a brittle contract to plan around.
- Related to that, I do not want this plan to rely on "composite clears plus later piecewise clears are acceptable because CDP clears are idempotent" as a primary design rule. Idempotence is a nice safety property, but it should be a guardrail, not the architecture. The architecture should make it obvious which active cleanup owns which surface after a sequence like `emulate_device` followed by `set_viewport`.
- I also disagree with broadening the implementation tranche to include `set_cookie`, `clear_cookies`, `get_performance_metrics`, and `get_accessibility_audit` in the same issue. Claude is right that they do not need the registry. That is exactly why they should stay out. This issue exists to formalise reversible override cleanup and unlock the override-class commands blocked on that seam. Pulling unrelated stateful or stateless one-shots into the same implementation makes the registry harder to review and weakens the acceptance signal if something breaks.
- On shutdown semantics, I agree with Claude for passive paths such as idle timeout, detach, close, and signals: best-effort drain and then exit is the right posture. I still think `stop` is different because it has a live requester waiting for a result. The planning brief explicitly asks for failure-reporting expectations, and this is the one path where the daemon can surface aggregated cleanup failure instead of always relegating it to stderr.
- So my narrowed merged stance remains: daemon-local registry, reverse-order drain, one shared shutdown seam, explicit `get_console_logs` deferral, but key cleanup by mutated surface ownership, keep the first implementation tranche focused on reversible override-class ops, and preserve a stronger error contract for explicit `stop` than for passive shutdown.

### Second-Round Response

- Claude's rebuttal resolves most of the earlier forks in a way I can live with. Surface-key ownership, differentiated `stop` versus passive shutdown behavior, explicit inverse-proof discipline, and structured cleanup observability are now aligned enough that I would expect synthesis to treat them as settled.
- The one remaining point Claude calls out is whether my earlier wording meant "land the registry first, then maybe ship `set_viewport`, `set_user_agent`, and `emulate_device` in a later issue." That was not my intent. My phrase "add ... only where each touched surface has a deterministic inverse action or a captured baseline restore path" was meant as a proof requirement inside this issue, not a recommendation to split those override-class commands away by default.
- So on that remaining fork, my clarified position is: this issue should aim to land the registry plus the real registry-dependent override tranche in the same implementation issue, specifically migrated `set_geolocation` plus `set_viewport`, `set_user_agent`, and `emulate_device`, provided the implementation brief first nails the per-surface inventory and restore path for each one.
- What I still do not want is a success-shaped plan that promises all three commands unconditionally and leaves the hardest restoration question to be improvised during coding. `set_user_agent` is the clearest example. If the implementation brief cannot prove a safe restore strategy up front, the plan should treat that as an unresolved blocker on that command, not silently lower the bar or broaden fallback behavior.
- Put differently: I agree with Claude that the registry should be exercised against real multi-surface overrides before this issue is considered complete. I disagree only with any reading that turns that goal into a commitment to ship commands whose inverse contract has not yet been proven. The implementation plan should therefore stage the work as registry seam first, then per-command proof and landing for `set_geolocation`, `set_viewport`, `set_user_agent`, and `emulate_device`, all under this same issue unless one of those proofs genuinely fails.
- That leaves the merged planning direction in a strong place: keep unrelated non-registry ops out, keep `get_console_logs` in its own planning follow-up, and use this issue to validate the registry on the exact override-class commands that were blocked on cleanup formalization.

### Third-Round Response

- Claude's second-round rebuttal is mostly synthesis material rather than a live disagreement. I agree with the headline point: by this stage the real forks are small implementation-contract details, not direction-of-travel disputes.
- On the `stop` failure envelope, Claude's proposed shape is reasonable and I would keep it close to the existing daemon contract: `ok: false`, a short aggregated `error` string, and `errorJson` carrying a `failures` array of `{ surface, source_action, underlying }`. I do not think we need a parallel success list. The caller asked the daemon to clear active overrides; the useful debugging signal is which ones failed and why.
- On the bounded timeout for `stop`, I agree that the implementation brief should pick an explicit value instead of hand-waving. I am fine with a small hard-coded timeout such as 2 seconds in the implementation plan, with timeout reported as just another cleanup failure for the affected surface. That keeps the contract deterministic and avoids inventing configuration surface area for a planning issue.
- On `registration_sequence`, I no longer think it needs to be stored as a first-class field if the implementation uses a `Map` and drains a reversed snapshot. The ordering behavior can come from the container. If synthesis keeps the field for observability clarity, that is acceptable, but I would mark it optional rather than load-bearing.
- On `source_action`, I still think it is worth carrying. It is cheap context when a cleanup fails and helps explain whether a lingering `user_agent` surface came from `set_user_agent` directly or from `emulate_device`. I agree with Claude that it should be informational rather than something the runtime depends on for correctness.
- Claude is also right to call out UA metadata. If any in-scope command uses `Network.setUserAgentOverride` with `userAgentMetadata`, the restore contract has to treat that metadata as part of the same `user_agent` surface. Restoring only the string while leaving client hints overridden would be a real cleanup bug.
- On `emulate_device` surface enumeration, I agree synthesis should make that expectation explicit in `plan.md` even if it does not lock the exact final list yet. The implementation brief should start by enumerating the concrete CDP methods the command will call and mapping each one to a surface key and restore path before code lands.
- So my third-round position is that no user-facing fork remains. The merged plan should now lock: surface-keyed ownership, differentiated `stop` versus passive drain behavior, explicit failure envelope for `stop`, hard-coded bounded timeout, `source_action` as informational metadata, UA metadata restoration folded into the `user_agent` surface, and an implementation-first requirement to enumerate every `emulate_device` surface before coding.

## Addendum Log

- Initial independent planning position written from `planning/plan.md`, `.claude/browser-core/scripts/cdp-core.mjs`, `issues/00-browser-platform-tracker.md`, and the current `.claude/browser-core/tests/unit/` layout.
- The `issues/D-merge-07-expand-canonical-ops/implementation/plan.md` path referenced by `planning/plan.md` was not present in this worktree, so this position relied on live repo evidence available here.
- Rebuttal addendum written after reviewing Claude's independent planning position only, without reading Claude's rebuttal section.
- Second-round response written after reviewing Claude's rebuttal addendum in full at the user's explicit request for an extra debate round.
- Third-round response written after reviewing Claude's second-round rebuttal in full at the user's explicit request for another extra debate round.
