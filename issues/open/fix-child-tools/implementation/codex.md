# Position

The planning decision is implementation-ready and should be executed as a narrow policy correction rather than a session redesign. The defect is entirely visible in `selectChildTools`: `readOnlyBuiltins` participates only in a filter, so Pi's read floor disappears whenever the parent exposes adapter names instead of native Pi names. The production caller already derives the floor from `createReadOnlyTools(request.cwd)` and already supplies the complete child-discovered set; no change to `child-session.ts` is required for the selector fix. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.ts::selectChildTools`; `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts::piChildConnector.create`)

Implementation should preserve the approved asymmetry: both access modes receive Pi's read-only built-ins as a mandatory floor, while every inherited non-floor tool remains bounded by parent activity, child discovery, and `ALWAYS_EXCLUDED`. This restores read children without granting `bash`, `edit`, or `write`, and it preserves the working Codex-adapter tool inheritance for write children. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.ts::ALWAYS_EXCLUDED`; `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts::allBuiltinNames`)

The current host proof cannot close the reported regression because it constructs a session directly from `createReadOnlyTools(cwd)`, bypassing `selectChildTools`. It should be reshaped to create the child through `piChildConnector.create` with a Codex-shaped parent namespace and prove an actual fixture read. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/host-proof.ts::runHostProof`)

# Recommended Direction

1. Add the real host-namespace regression fixture to `capabilities.test.ts` first and confirm the read assertion fails against the current selector.
2. Change `selectChildTools` to compute the existing inherited intersection, then return the sorted deduplicated union of `input.readOnlyBuiltins` and that inherited set.
3. Remove the unused `explicitlyReadSafe` input and update only the README claims that depend on it or on the corrected floor behavior.
4. Route `host-proof.ts` through `piChildConnector.create`; retain its lifecycle and transcript assertions while adding deterministic fixture-read and active-tool assertions.
5. Run the package's declared typecheck, unit, host, lifecycle, install, and install-verification commands from the authoritative source tree, then rerun the original smoke test after Pi reload. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/package.json::scripts`)

The selector should remain a pure set operation. Do not add a runtime non-empty guard, policy abstraction, tool-alias table, or coding-tool baseline.

# Risks

1. **Accidental authority expansion:** Unioning `createCodingTools` instead of only `readOnlyBuiltins` would grant tools outside the approved parent-bounded policy. Verification must assert exact read and write outputs, not merely the presence of `read`.
2. **False-positive host proof:** Keeping direct `createAgentSession` construction would prove activation while still bypassing the failed production selection path. The proof must call `piChildConnector.create`.
3. **Overfitted model assertion:** The model may phrase its answer variably. Use a fixture with a deterministic token and require that token, while tool-set assertions independently prove the access boundary.
4. **Managed-target drift:** Editing the installed extension before running the installer can violate the managed-update checks. All source edits and pre-install tests belong in `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md::Install Or Update`; `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/package.json::scripts`)
5. **Unnecessary surrounding churn:** `child-session.ts` already supplies the correct inputs and checks activation. Changing it beyond what the host proof needs would broaden the patch without addressing the root cause.

# Simpler Alternative

The smallest acceptable patch is the selector union plus the host-shaped unit regression. That would repair the pure policy and prove the original mismatch. It is not the recommended complete implementation because the existing host proof bypasses production selection; without reshaping that proof, the release would still lack end-to-end evidence that the connector activates the selected floor.

# Checklist

- [ ] Install dependencies with `npm ci` in the authoritative extension source.
- [ ] Add the Codex/pi-fff-shaped read and write regression case to `capabilities.test.ts`.
- [ ] Confirm the new read expectation fails before changing `capabilities.ts`.
- [ ] Union `readOnlyBuiltins` into the final `selectChildTools` result for both access modes.
- [ ] Preserve parent-active/child-discovered intersection for all inherited non-floor tools.
- [ ] Preserve `ALWAYS_EXCLUDED`, deduplication, and deterministic sorting.
- [ ] Remove `explicitlyReadSafe` without creating a replacement registry.
- [ ] Correct the README's read-floor and nonexistent-classification claims.
- [ ] Route `host-proof.ts` through `piChildConnector.create` using a Codex-shaped parent tool list.
- [ ] Prove a read child reads a deterministic fixture token.
- [ ] Assert the active set includes `find`, `grep`, `ls`, `read`, and `tamdoma_parent_question`.
- [ ] Assert the active set excludes mutation tools, recursive subagent tools, and `request_user_input`.
- [ ] Preserve abort, idle, dispose, event, and transcript-persistence proof coverage.
- [ ] Run `npm run typecheck`, `npm test`, `npm run host-proof`, and `npm run lifecycle-proof`.
- [ ] Run `npm run install` and `npm run verify-install` from the authoritative source.
- [ ] Reload Pi and rerun the original two-read-child smoke test.
- [ ] Spot-check one write child retains its parent-active adapter tools plus the read floor.

## Rebuttal Addendum

Claude identifies a real proof-surface gap that my independent position missed. I recommended asserting the production child's active tool set after routing `host-proof.ts` through `piChildConnector.create`, but `ChildHandle` exposes no active-tool snapshot. The connector's existing activation check proves that expected tools are present; it cannot let the proof assert that mutation and recursive tools are absent. (`D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts::ChildHandle`; `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts::createHandle`)

I therefore accept Claude's narrowly scoped correction: add `activeToolNames: readonly string[]` to `ChildHandle`, populate it once from `session.getActiveToolNames()` in `createHandle`, and mechanically update the inline test handles. This is justified proof observability, not a production policy change or a reason to expose the underlying session. The implementation synthesis should revise the planning statement that `child-session.ts` remains entirely unchanged: its selector call site remains unchanged, while its returned handle gains one immutable diagnostic field. The manager tests contain multiple structural `ChildHandle` literals, so their updates must remain mechanical and must not become a fake-handle refactor. (`D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/manager.test.ts`; `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts::piChildConnector.create`)

I also accept Claude's preservation point for `host-proof.ts`. The current `resource-filter` step deliberately force-loads the source extension with `additionalExtensionPaths` before checking that self-filtering removes it. Replacing the whole proof with a connector call would lose that distinct assertion because `ChildCreateRequest` has no equivalent override input. The correct shape is to retain the resource-loader self-filter step and replace or add only the session/capability step with `piChildConnector.create`, preserving the question bridge, lifecycle, and transcript checks through `ChildHandle`. (`D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/host-proof.ts::runHostProof`; `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts::ChildCreateRequest`)

Claude is also correct that `lifecycle-proof.ts` should remain unchanged. Its isolated settings disable packages and its parent session uses native `read` and `bash` names, so it cannot reproduce the adapter namespace mismatch. Its role is regression coverage for lifecycle behavior, not evidence for this capability defect; the connector-routed host proof owns that evidence. (`D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/lifecycle-proof.ts::prepareEnvironment`; `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/lifecycle-proof.ts::createProofSession`)

One refinement: the new `activeToolNames` field should be captured as an immutable copy rather than retaining any host-owned mutable array, for example `[...session.getActiveToolNames()]`. The implementation should assert exact inclusion and exclusion from that snapshot in `host-proof.ts`, while the pure unit fixture remains the primary proof of selector output. No further API, session accessor, or test abstraction is warranted.

With those corrections, the implementation sequence is settled: failing host-shaped unit fixture; selector union and dead-field removal; minimal readonly handle snapshot and mechanical fake updates; preserved self-filter proof plus connector-routed capability proof; unchanged lifecycle proof; README alignment; then the declared verification and managed-release gates. There is no remaining implementation fork requiring operator choice.

## Addendum Log

- Initial independent implementation position written after approval of the planning synthesis.
- Rebuttal round 1 accepted Claude's proof-observability, self-filter preservation, and lifecycle-proof boundaries, with the active tool names captured as an immutable snapshot.
