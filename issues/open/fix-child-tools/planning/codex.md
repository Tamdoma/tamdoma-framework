# Position

The planning brief identifies the correct root cause and the correct architectural seam: production capability selection conflates two different concerns—whether a Pi built-in is appropriate for the declared child access mode, and whether a separately loaded extension/custom tool was active in the parent. Exact-name intersection is suitable only for the latter. Applying it to Pi built-ins makes built-in availability depend on unrelated host naming and caused the empty read set reproduced by the smoke test. `selectChildTools` currently begins from `parentActive` and retains only exact names also present in `childDiscovered`, while `piChildConnector.create` passes Pi built-ins into that shared discovered pool; this is the failing coupling. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts`, `selectChildTools`; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts`, `piChildConnector.create`)

The operator-selected built-in read floor should therefore be implemented as an access-derived Pi built-in baseline, not as aliases and not as a special-case empty-list fallback. Read children should receive the names returned by `createReadOnlyTools(cwd)`. Custom or extension tools should continue to require parent activity, child rediscovery, and read-safe classification. This directly restores the documented promise that read children receive Pi read-only built-ins while retaining the documented recursive and operator-question exclusions. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md`, `Model Tools`; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts`, `ALWAYS_EXCLUDED`)

The brief contains one remaining contract gap that implementation planning must close explicitly: what `access: "write"` guarantees when parent and child built-in names differ. The clean, symmetric policy is that access mode selects the Pi built-in baseline—read-only built-ins for `read`, coding built-ins for `write`—while parent intersection governs only rediscovered non-built-in tools. Otherwise the same namespace mismatch can leave an explicitly authorized write child with read-only capability. Pi already provides `createCodingTools(cwd)` and `createReadOnlyTools(cwd)` at the production session boundary, so no alias registry or new abstraction family is needed. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts`, `allBuiltinNames` and `piChildConnector.create`)

This repair should remain blocked until the authoritative source checkout is located. The observed directory is expressly a managed installation target, and its installer refuses tampered trees by validating recorded hashes; editing it directly would violate the release path and may prevent the installer from replacing it. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md`, `Install`)

# Recommended Direction

1. Reshape the pure policy input so Pi built-ins and extension/custom names are separate sets rather than one `childDiscovered` bucket.
2. Derive the mandatory built-in baseline from `ChildAccess`:
   - `read`: `createReadOnlyTools(cwd)` names.
   - `write`: `createCodingTools(cwd)` names, relying on Pi's own coding-tool factory as the access-authorized baseline.
3. Apply parent-active intersection only to child-rediscovered extension/custom tools, then apply `ALWAYS_EXCLUDED` and read-safe classification before unioning those tools with the built-in baseline.
4. Keep one deterministic dedupe/sort operation at the selector boundary.
5. Keep the existing post-session missing-tool assertion, but ensure its expected set includes the non-empty access-derived baseline so accidental baseline activation failures cannot pass vacuously. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts`, `piChildConnector.create`; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts`, `missingExpectedTools`)
6. Make production-path proof—not direct `createAgentSession` setup—the release gate. The current host proof directly supplies `readTools`, so it proves Pi activation but not the selector path that failed. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/host-proof.ts`, direct `createAgentSession` setup as recorded in the planning brief's grounding)

This is preferable to alias mapping because the Pi factories already define the authoritative built-in vocabulary for the pinned Pi version. It is preferable to an empty-set guard because it restores work rather than merely producing a clearer failure.

# Risks

1. **High — accidental write capability in read mode.** Unioning all built-ins before filtering would grant coding tools to read children. The selector must construct the baseline from the access-specific factory and tests must inspect exact active names.
2. **High — write mode remains semantically broken.** Fixing only `read` without settling the write baseline leaves the same namespace mismatch latent for `access: "write"`. The implementation contract should state and test the symmetric access-derived baseline.
3. **Medium — extension tools are over-granted.** Built-in baseline logic must not be generalized to every child-discovered extension. Non-built-ins must remain parent-active and child-rediscovered; read mode additionally requires explicit read-safe classification. The README promises this distinction. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md`, `Model Tools`)
4. **Medium — false-green proof persists.** A host proof that manually supplies `createReadOnlyTools` can pass while production spawn remains broken. Verification must invoke the production connector/manager selection route.
5. **Medium — managed install corruption.** Editing the installed target can invalidate manifest hashes and violates the documented replacement procedure. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md`, `Install`)
6. **Low — terminology causes scope drift.** Tamdoma Framework's canonical `Agent` lane is a separate Claude runtime contract and should remain untouched; configured framework docs confirm that lane is owned by the orchestrator and PreToolUse handoff enforcement. (`.claude/docs/llm-context.md`, `Key Rules`; `.claude/docs/framework-overview.md`, `Level 4: Skills`)

# Simpler Alternative

The smallest safe alternative is narrower: add `readOnlyBuiltins` unconditionally for `access: "read"`, preserve the existing intersection for write and extension tools, and add the production read proof. This satisfies the immediate observed failure with a smaller diff.

I do not recommend it as the final contract because it leaves `access: "write"` vulnerable to the identical namespace mismatch and preserves the conceptual mixing of Pi built-ins with inherited extension tools. If implementation evidence shows write children already receive stable matching built-in names in the real host, the narrower patch becomes acceptable, but that must be demonstrated by a production-path test rather than assumed.

# Checklist

- [ ] Locate the authoritative source checkout and verify it is distinct from the managed target.
- [ ] Capture real parent-active names and Pi read/coding built-in names in a bounded diagnostic test.
- [ ] Separate built-in baseline selection from extension/custom inheritance in the pure policy API.
- [ ] Give read access only the Pi read-only built-in baseline.
- [ ] Settle and test the write baseline before implementation approval.
- [ ] Preserve recursive, parent-question, and operator-question exclusions.
- [ ] Preserve parent-active plus child-rediscovered constraints for non-built-in tools.
- [ ] Add mismatched-namespace unit fixtures for both access modes.
- [ ] Assert missing baseline activation fails with child ID, missing names, and extension diagnostics.
- [ ] Exercise repository read and read-mode write denial through production spawn.
- [ ] Exercise write-mode mutation only if the final planning contract authorizes the coding baseline.
- [ ] Run typecheck, unit tests, host proof, lifecycle proof, managed install, install verification, reload, and the original multi-child smoke test.

## Rebuttal Addendum

Claude's deeper host inspection resolves the main uncertainty in my independent position. I accept the narrower policy and withdraw my recommendation that write access receive the full `createCodingTools(cwd)` baseline. The live parent already exposes write-capable adapter tools, write selection skips the read-safe filter, and child extension discovery can rediscover those tools; the observed collapse is therefore specific to read access. (`C:/Users/ijura/.pi/agent/settings.json`, `packages` and default model; `C:/Users/ijura/.pi/agent/npm/node_modules/@howaboua/pi-codex-conversion/src/adapter/activation/tool-set.ts`, `DEFAULT_TOOL_NAMES` and adapter tool names; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts`, `selectChildTools`; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts`, `piChildConnector.create`)

The merged planning direction should make `readOnlyBuiltins` a mandatory source for both access modes, then preserve the existing parent-active/child-discovered intersection for every other tool. This is smaller and safer than separating full coding and extension namespaces: read children regain `read`, `grep`, `find`, and `ls`; write children gain only that read floor while retaining the adapter tools they already inherit. Pi's pinned factory establishes the exact four-tool floor. (`C:/Users/ijura/AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent/dist/core/tools/index.js`, `createReadOnlyTools`; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts`, `selectChildTools`)

I also accept that the existing missing-tool assertion needs no new guard. Once the expected set includes the mandatory floor, its current missing-name comparison and diagnostic become non-vacuous automatically. The fix should test this behavior rather than add parallel validation. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts`, `missingExpectedTools`; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts`, missing-tool branch)

Claude is also correct that the authoritative source blocker is now resolved: the editable tree is `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`, distinct from the managed installation. Implementation must still avoid touching the installed target before the managed install step. The source and installed `capabilities.ts` are logically the same but are not byte-identical in the current checkout, consistent with the identified line-ending boundary; implementation verification should rely on the managed manifest/install checks rather than an unstated byte-equality invariant. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.ts`, `selectChildTools`; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md`, `Install`)

One point should be narrowed in synthesis: removing `explicitlyReadSafe` and rewriting the README is reasonable because the parameter has no production caller, but it is not required to restore repository reads. Treat that cleanup as part of this issue only because the current README claims a capability the live path does not implement; do not introduce a replacement classification registry. The production call supplies no `explicitlyReadSafe` value, so preserving the optional field would preserve only a test-level possibility, not runtime behavior. (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts`, `ToolPolicyInput`; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts`, `selectChildTools` call; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md`, `Model Tools`)

Finally, I support routing the host proof through `piChildConnector.create`. The direct proof currently establishes that Pi can activate read-only tools, while the failure occurred before activation in production selection. A fixture-read assertion through the connector is the smallest proof that covers both the policy and actual model use. The adapter's active-tool replacement is registered on `session_start`, while the child SDK session is created with an explicit tool list, further supporting Pi-native read tools as the correct child floor. (`C:/Users/ijura/.pi/agent/npm/node_modules/@howaboua/pi-codex-conversion/src/extension/events.ts`, `session_start`; `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts`, `piChildConnector.create`)

## Addendum Log

- Initial independent planning position written after the operator-set planning grill.
- Rebuttal round 1 accepted the read-only floor for both modes, withdrew the full coding-baseline proposal, and narrowed dead read-safe classification cleanup to documentation alignment without a new registry.
