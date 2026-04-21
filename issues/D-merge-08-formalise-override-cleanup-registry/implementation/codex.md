# Position

- The implementation brief is pointed at the right seam in `.claude/browser-core/scripts/cdp-core.mjs`: the current daemon duplicates geolocation teardown in exactly two places, `shutdown()` and the `stop` case, and that duplication is the root contract we need to replace before adding more override-class commands.
- The highest-risk work is not the `Map` itself. It is proving restore contracts for the surfaces that do not already have a single obvious `clear*` path, especially `user_agent` with client hints and whatever additional surfaces `emulate_device` actually mutates.
- The passive-shutdown behavior in `runDaemon()` is already correct in one important respect: infrastructure teardown is fire-and-forget on a microtask chain, so dead-tab cleanup cannot hang process exit. The implementation should preserve that exact posture and only make the `stop` path await drain under a bounded timeout.
- I agree with keeping the registry daemon-local inside `runDaemon()`. Do not introduce a class, shared singleton, or module-level state just to make the code feel more formal.
- I do not want the test plan to force a broader architectural change than the feature needs. The current unit suite mostly targets exported pure normalizers, not daemon-local internals. If direct registry assertions become awkward, the smallest safe answer is one or two tiny pure helpers for drain-result shaping, not exposing the whole registry API.
- The implementation brief is also right to keep this issue limited to migrated `set_geolocation` plus `set_viewport`, `set_user_agent`, and `emulate_device`. That is enough to prove the registry against both single-surface and composed writers without diluting review with unrelated one-shot commands.

# Recommended Direction

- Implement in strict order: first confirm the concrete `emulate_device` surface list against CDP docs and lock the restore path for each one; then land the registry helpers; then wire passive shutdown and `stop`; then migrate `set_geolocation`; then add `set_viewport`; then add UA baseline capture and `set_user_agent`; then add `emulate_device` on top of the same per-surface contract.
- Keep the registry representation minimal:
  - `Map<string, { source_action: string, cleanup: () => Promise<void> }>`
  - `registerCleanup(surface, source_action, cleanup)`
  - `unregisterCleanup(surface)`
  - `drainCleanups()` returning collected failures
- Preserve the current `handleCommand` response contract. The `stop` path should still speak in `{ ok, result, error, errorJson, stopAfter }`, with `stopAfter: true` on both the success and failure branches so connection shutdown semantics do not drift.
- Treat `source_action` as observability metadata only. It is useful in failure envelopes and `logObservable('cdp.cleanup_failed', ...)`, but runtime correctness must come entirely from the surface key and cleanup function.
- For `set_user_agent`, baseline capture should be lazy and daemon-scoped. Capture it once before the first UA-mutating command, reuse it for later overrides, and restore both `userAgent` and `userAgentMetadata` together. If the default client-hint metadata cannot be captured safely, stop that command from landing rather than guessing a restore shape.
- For `emulate_device`, do not hide multiple surfaces behind one composite cleanup key. Register one cleanup per confirmed surface and let the map's last-write-wins semantics model actual active ownership.
- Keep test strategy close to observable behavior:
  - exported normalizer tests for new argument parsing
  - focused tests for drain ordering and failure aggregation only if a tiny pure helper makes that cheap
  - command-path tests for `stop` envelope behavior
  - no broad daemon-harness abstraction unless the existing test surfaces truly cannot cover the contract

# Risks

- **UA baseline proof may still be under-specified.** `Network.setUserAgentOverride` restoration is only safe if the implementation restores both the UA string and client-hint metadata. Capturing only `navigator.userAgent` would ship a real cleanup bug.
- **`emulate_device` can silently mutate more than the current hypothesis lists.** If touch, scrollbars, or any related emulation surface is set without a matched inverse, the registry will look correct while still leaking state across daemon lifetime.
- **`stop` can regress connection-shutdown behavior if `stopAfter` handling drifts.** The current socket path keys off `stopAfter` to decide between `conn.end(payload, shutdown)` and `conn.write(payload)`. The failure branch must preserve that contract.
- **Testing pressure can cause scope creep.** Exporting daemon-local state or inventing a harness just to unit-test the registry would be the wrong trade. The code change should stay smaller than the test scaffolding around it.
- **CLI drift is easy here.** New dispatch cases, help text, and `NEEDS_TARGET` membership have to move together or the new commands will be inconsistently wired.

# Simpler Alternative

- The only simpler alternative I would accept is a staged implementation inside this same issue: land the registry, migrate `set_geolocation`, and add `set_viewport` first while treating `set_user_agent` and `emulate_device` as blocked until baseline capture and surface enumeration are proven from CDP evidence.
- I do not recommend planning around that fallback by default, because the approved brief is specifically trying to validate the registry against real multi-surface override traffic. But if UA baseline proof turns out to be incomplete in the live CDP surface, the correct response is to hold those commands back explicitly, not improvise a restore contract.

# Checklist

- [ ] Confirm the exact `emulate_device` CDP surface inventory before writing command code, and record one inverse per surface in `implementation/plan.md`.
- [ ] Add daemon-local registry helpers inside `runDaemon()` only; no module-level registry state, no class wrapper.
- [ ] Replace the hard-coded geolocation cleanup in passive `shutdown()` with shared drain semantics while preserving the current microtask-based infrastructure teardown flow.
- [ ] Remove the inline `clearGeolocationOverride(...)` call from the `stop` case and make `stop` await the shared drain under the agreed bounded timeout.
- [ ] Keep `stopAfter: true` on both `stop` outcomes so the socket shutdown path remains unchanged.
- [ ] Migrate `set_geolocation` first to prove the registry seam against an already-known inverse before layering new command complexity.
- [ ] Add `set_viewport` next as the simplest new surface-keyed override and use it to validate replacement semantics on `device_metrics`.
- [ ] Do not land `set_user_agent` until baseline capture for both `userAgent` and `userAgentMetadata` is concretely proven from live CDP calls.
- [ ] Implement `emulate_device` only as a per-surface composed writer that reuses the registry and any already-captured UA baseline; no composite ownership key.
- [ ] Add new tests in the smallest shape that proves the contract: new normalizer coverage, `stop` failure-envelope coverage, drain ordering and re-registration coverage, and no regression of existing geolocation and issue 07 stateless-op tests.
- [ ] Keep help text, dispatch wiring, and target-requirement wiring in sync for every new command added.
- [ ] If any restore contract cannot be proven safely during implementation, record that blocker explicitly in `implementation/plan.md` instead of inventing fallback behavior.

## Rebuttal Addendum

- Claude's strongest contribution is not a change in direction but a sharper execution posture. I agree with the emphasis on atomic reviewer-sized commits, on preserving `stopAfter: true` across both `stop` outcomes, and on treating the timeout race as a real correctness surface instead of assuming `Promise.race` is enough by itself.
- I also agree with Claude's main substance point on UA metadata capture: the current brief's "`Browser.getVersion` or equivalent" wording is too soft if read literally. `set_user_agent` cannot land on a guessed restore path. The implementation needs one concrete proof path for both the UA string and any client-hint metadata it will later replay, and that proof has to be recorded before the command code lands.
- Claude is also right to push the `emulate_device` surface list from "likely set" into a true gate. That workstream should be treated as a real prerequisite, not as a note someone can keep in their head while coding.
- My main reservation is around exporting a new module-level `drainEntries` helper as the default answer to testability. I agree with the problem statement: the current unit suite imports exported pure helpers, and daemon-local closures are awkward to test directly. But I do not want the implementation to widen the public script surface unless we actually need it. The brief already allows the smallest safe pure helper if registry assertions are otherwise awkward, and that remains my position: acceptable if needed, but not a new architectural goal in itself.
- Put differently, I buy Claude's testing seam, but only as an implementation convenience, not as something the plan should now optimize around. If the final code can keep the drain loop local and still test the observable contract cleanly, that is preferable. If not, one tiny exported helper is the right fallback and still within scope.
- I partly agree on Claude's proposed live UA capture path, but I want one caution made explicit in synthesis: `navigator.userAgentData` is a page-runtime surface, so availability can vary with browser/runtime conditions. The plan should require a concrete capture probe and a documented blocker if that metadata cannot be captured reliably on the target page context. What it should not do is silently demote cleanup to restoring only the UA string.
- I also agree with Claude's orphan-proofing recommendation for the timeout race. Wrapping cleanup invocation in `Promise.resolve().then(() => fn())` is a small, targeted hardening that converts synchronous throws into the same failure-collection path as async rejections. That is exactly the kind of low-complexity safety improvement this issue should accept.
- Where I still push back is on over-prescribing commit structure inside the phase position. Reviewer-atomic commits are a good execution tactic, but they are not the contract. The implementation brief should lock workstream ordering and verification requirements; the exact commit slicing can stay flexible as long as those boundaries remain reviewable.
- So my narrowed merged stance for implementation is: keep the approved brief's scope and sequencing, accept Claude's hardening around the timeout race and the need for a concrete UA metadata capture path, treat `emulate_device` surface inventory as a true gate, and only export a pure drain helper if observable testing cannot be kept small without it.

### Second-Round Response

- Claude's rebuttal mostly strengthens points I already accept. The real remaining fork is not the registry design anymore; it is whether the implementation plan should make the exported pure `drainEntries` helper mandatory up front or keep it as a smallest-safe escape hatch if direct observable tests prove too awkward.
- I still land on "fallback, not default" there. The reason is not that Claude's helper is bad. It is actually a clean seam. The reason is scope discipline: once we decide a new export is part of the contract, we subtly shift this issue from "formalise override cleanup and ship the blocked commands" toward "refactor daemon cleanup for test ergonomics." That is a worthwhile tool only if we need it.
- What I am happy to adopt from Claude is the stronger wording on the underlying problem: Workstream 9 should not be allowed to stall because the registry stays trapped in a closure. So the implementation brief should say explicitly that if observable command-path coverage cannot prove drain ordering, failure aggregation, and synchronous-throw handling cleanly, the approved fallback is to extract one tiny pure helper such as `drainEntries(entries)` and test that directly. That gives the execution agent a clear off-ramp without pre-committing us to an extra public symbol.
- On UA metadata capture, I think Claude improves the plan materially by naming `navigator.userAgentData.getHighEntropyValues(...)` as the likely working probe. I would merge that into the brief as the primary candidate path, with one explicit caveat: it is still a probe, not an assumption. If the target page context cannot provide it reliably, the command blocks and the issue records `Status: Blocked` for that slice rather than degrading cleanup correctness.
- I also agree with Claude that the timeout-race orphaning concern is concrete enough to deserve an explicit implementation bullet, not just a passing thought in rebuttal prose. The small `Promise.resolve().then(() => fn())` wrapper belongs in the merged plan.
- Where I still do not want to go as far as Claude is on commit structure is turning seven atomic commits into part of the phase contract. Reviewable sequencing matters; exact commit count does not. The merged brief can say "land in reviewer-atomic slices with tests alongside each slice" and leave the exact breakdown to implementation reality.
- So my second-round implementation stance is: no real design fork remains. The merged brief should lock Claude's hardening on UA capture and timeout orphan-proofing, keep reviewer-atomic slicing as guidance rather than law, and keep the pure exported drain helper as an explicitly approved fallback if closure-local testing proves too thin.

## Addendum Log

- Initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, live `cdp-core.mjs` daemon paths, the current unit-test layout, and `.claude/browser-core/package.json`.
- Rebuttal addendum written after reviewing Claude's independent implementation position only, without reading Claude's rebuttal section.
- Second-round response written after reviewing Claude's implementation rebuttal addendum in full at the user's explicit request for a deeper debate round.
