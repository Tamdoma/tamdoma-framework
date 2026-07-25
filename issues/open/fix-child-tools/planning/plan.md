# Planning Brief

## User Intent Snapshot

- **Requested change:** Fix `tamdoma-subagents` so read-only children receive usable repository-reading tools instead of only the parent-question bridge.
- **Outcome sought:** A spawned child with `access: "read"` can inspect its assigned repository while remaining unable to mutate it or recursively spawn children.
- **Why this matters now:** Two independent smoke-test children were unable to perform basic repository inspection, making the extension unsuitable for delegated codebase work.
- **Constraints and exclusions:** Preserve intentional child isolation, recursive-tool filtering, parent-question coordination, access-mode separation, lifecycle behavior, and the managed installation boundary. Do not solve this by granting every parent or write-capable tool to read children.
- **Decision trigger:** Approve a capability-selection rule and verification strategy that works with the real parent tool surface rather than only synthetic matching names.

## Scope

The smallest root-cause repair to child-tool selection plus its tests and proofs, executed in the authoritative editable source tree `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents` and released to the managed target `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/` only through the extension's own installer.

## Non-Goals

- Do not remove read/write access modes.
- Do not allow recursive `subagent_*`, `tamdoma_parent_question`, or `request_user_input` inheritance.
- Do not turn access control into a filesystem sandbox claim.
- Do not redesign scheduling, waiting, cancellation, transcripts, result claims, or writer leases.
- Do not modify Tamdoma Framework's Claude `Agent` spawn lane; this issue concerns the separate Pi extension.
- Do not build a replacement read-safe classification registry for extension tools; that is a separate issue.
- Do not add a name-collision resolver for pi-fff `override` mode, which is not the live configuration.
- Do not introduce a byte-equality invariant between the source tree and the installed tree.

## Deliverables

1. A settled capability-selection contract for read and write children (below, under `## Decision`).
2. A minimal implementation change in `capabilities.ts` in the authoritative source tree.
3. A unit regression case built from the real host namespace, failing against the pre-fix selector.
4. A real-host proof routed through the production selection path, proving a read child reads a fixture and cannot mutate.
5. Updated installed extension produced through the managed installer, followed by install verification and a rerun smoke test.
6. A README correction that closes the documented-but-unimplemented read-safe classification claim.

## Inputs Reviewed

- User-provided smoke-test transcripts for `sa-1` and `sa-2`.
- `capabilities.ts`, `child-session.ts`, `tools.ts`, `capabilities.test.ts`, `host-proof.ts`, `install.ts`, and `README.md` in the installed extension tree.
- Pi 0.82.0 SDK: `dist/core/tools/index.js`, `dist/core/agent-session.js`, `dist/core/sdk.js`, and the interactive/print/rpc mode entry points.
- `@howaboua/pi-codex-conversion` activation and extension-event sources; `@ff-labs/pi-fff` tool-name sources; `C:/Users/ijura/.pi/agent/settings.json`.
- `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` for the framework `Agent` vocabulary boundary.
- Both consultant positions and both rebuttal addendums in `planning/claude.md` and `planning/codex.md`.

## Findings

1. The behavior is not an intentional limitation. The README promises read children receive Pi read-only built-ins.
2. `tools.ts` snapshots the parent surface with `pi.getActiveTools()` and passes it as `parentActiveTools`.
3. The parent's snapshot contains no Pi read-only built-ins. The operator's Pi settings load `@howaboua/pi-codex-conversion`, which on `session_start` replaces the native coding tools with `exec_command`, `write_stdin`, and `apply_patch`, plus `@ff-labs/pi-fff`, which adds `ffgrep`/`fffind` in its default `tools-and-ui` mode. Pi's read-only built-ins are named `read`, `grep`, `find`, `ls`.
4. `selectChildTools` builds its result by starting from `parentActive` and filtering. `readOnlyBuiltins` is used only as a filter predicate, never as a source. Parent actives ∩ `{read, grep, find, ls}` is empty, so a read child's `expected` is `[]`.
5. `tamdoma_parent_question` is appended independently, which is why it was the only child tool in both transcripts.
6. The activation check is correct but was vacuous: `missingExpectedTools` over an empty expectation passes. Making `expected` non-empty restores its meaning with no restructuring and no new guard.
7. The defect is read-access-specific. For `access: "write"` the read-safe filter short-circuits, and the child rediscovers the adapter and pi-fff tools because it loads every extension except this one. Write delegation works today.
8. Existing unit coverage uses matching synthetic names and cannot reproduce the host-name mismatch.
9. `host-proof.ts` hand-builds a session with `createReadOnlyTools(cwd)` and therefore proves Pi activation but bypasses the production selection step that failed.
10. The Codex adapter cannot re-shape tools inside a child. Its tool switching runs from `pi.on("session_start", ...)`; `session_start` is emitted only from `AgentSession.bindExtensions`, called only by interactive, print, and rpc modes. `createAgentSession` never calls it, so a child keeps exactly the `tools:` list it was given. The built-in floor is therefore safe to grant and will actually activate.
11. `ToolPolicyInput.explicitlyReadSafe` is optional and never supplied by the production call site. The README's "explicitly classified read-safe tools" describes a classification system that does not exist in code.
12. The authoritative editable source is `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`, distinct from the managed target and with no `node_modules` present. Editing the installed tree in place is structurally impossible: `installPackage` runs `validateIdentity`, which refuses a source equal to or nested with the target, and a hand-edited target would then fail `verifyManagedUpdateTarget`.

## Judge Synthesis

Both consultants reached the same diagnosis independently and converged on the same repair after one rebuttal round. Three forks existed in the independent positions; all three are resolved on evidence, none require an operator call.

**Fork 1 — what baseline `access: "write"` receives.** Codex's independent position proposed a symmetric access-derived baseline: `createReadOnlyTools(cwd)` for read, `createCodingTools(cwd)` for write. Claude rejected the write half on two grounds — the write mode is not broken on this host, and an unconditional coding baseline severs parent-bounded inheritance by granting `bash`, which the parent does not have active at all under the Codex adapter, placing a shell outside the writer-lease coordination model. Codex's rebuttal withdrew the coding baseline after inspecting the live parent surface. Resolved to Claude's shape: a single mandatory read-only floor applied to both access modes, with everything else still bounded by parent-active ∩ child-rediscovered. Write children gain only `read`, `grep`, `find`, `ls` — a strict addition inside an authority class they already hold.

**Fork 2 — whether `ToolPolicyInput` should be split into separate built-in and extension pools.** Codex proposed the split; Claude argued the separation already exists at both ends (`child-session.ts` computes `builtins`, `readBuiltins`, and `extensionNames` separately; `ToolPolicyInput` already carries `readOnlyBuiltins` as its own field) and the only missing operation is a union. Codex's rebuttal accepted the narrower shape as smaller and safer. Resolved to the union: one expression in `selectChildTools`, no new input family, no change to `child-session.ts`.

**Fork 3 — the dead read-safe classification.** Codex's independent position listed "preserve read-safe classification" as a constraint; Claude showed the parameter has no production caller, so there is nothing to preserve. Codex's rebuttal agreed the parameter is dead and agreed no replacement registry should be built, while correctly narrowing the scope: removing it is not required to restore reads, and it belongs in this issue only because the README currently claims a capability the live path does not implement. Resolved as documentation-alignment cleanup bundled with this fix — delete the field, correct the README sentence, build no registry.

Convergent points requiring no arbitration: the read floor must be sourced from Pi's own pinned factory rather than derived by intersection or by an alias registry; the existing missing-tool assertion needs no new guard once `expected` is non-empty, and that non-emptiness should be an explicit acceptance criterion rather than an incidental effect; the host proof must run through `piChildConnector.create` because the failure occurred before activation; and release must come from the authoritative source through the managed installer.

Two smaller judgments, decided against the position that raised them:

- Codex's checklist item for a bounded diagnostic test capturing real parent-active names is dropped. The unit fixture built from the observed Codex/pi-fff namespace covers the same ground, and a diagnostic test that asserts nothing about the host's future state is maintenance without coverage.
- The brief's prior checklist item asking whether source and installed trees stay byte-identical is answered: they do not. The source is CRLF under `core.autocrlf=true` with no `.gitattributes`; the installed tree is LF. Verification relies on the managed manifest and `verify-install`, which hash the bytes the installer actually wrote. Byte-equality between trees is not an invariant and must not be asserted.

Against the six review lenses the merged path holds: **QA** — the fixture reproduces the reported failure and fails pre-fix; **Systems** — no new abstraction, no parallel path, one function body changes and the call site does not; **Security** — read children gain only Pi's four read-only built-ins and every exclusion is preserved, while the rejected coding baseline would have granted a shell; **Scale** — selection stays a pure O(n) set operation with unchanged dedupe and sort; **Intent** — the floor is exactly the operator-selected built-in floor from the grill; **DRY** — routing the host proof through the production connector deletes duplicated session construction rather than adding code.

## Decision

Make the Pi read-only built-in set a **source** in the pure policy function, applied to both access modes, and change nothing else in the production path.

```ts
export function selectChildTools(input: ToolPolicyInput): string[] {
  const discovered = new Set(input.childDiscovered);
  const readSafe = new Set(input.readOnlyBuiltins);
  const inherited = [...new Set(input.parentActive)]
    .filter((name) => discovered.has(name))
    .filter((name) => !ALWAYS_EXCLUDED.has(name))
    .filter((name) => input.access === "write" || readSafe.has(name));
  return [...new Set([...input.readOnlyBuiltins, ...inherited])].sort();
}
```

Contract consequences:

- Every child, in both access modes, receives Pi's read-only built-ins for its `cwd`.
- Every non-built-in tool remains bounded by parent activity and child rediscovery. `bash`, `edit`, and `write` are rediscovered by the child but dropped because the parent does not have them active — the parent bound working as designed.
- `ALWAYS_EXCLUDED` is unchanged; `tamdoma_parent_question` continues to be appended separately at the session boundary.
- The floor is not re-intersected with `childDiscovered`. `allBuiltinNames(cwd)` is built from the same two factories on the same cwd, so the floor is a guaranteed subset; an intersection there would duplicate a caller-enforced invariant.
- `child-session.ts` is unchanged. `expected` becomes non-empty automatically, which is what restores meaning to the existing `missingExpectedTools` assertion.
- `ToolPolicyInput.explicitlyReadSafe` is deleted and the README's read-child sentence is corrected to describe the implemented policy.

## Dependencies

- Work happens in `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`, which has no `node_modules`; `npm ci` precedes any verification.
- The installed target must remain untouched before `npm run install`, or `verifyManagedUpdateTarget` refuses the update.
- The post-install smoke test requires a Pi restart/reload.

## Detailed Checklist

### 1. Source and environment

- [ ] Work only in `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`; make no edit to the installed target.
- [ ] Run `npm ci` in that tree.
- [ ] Confirm the Pi version boundary is still `0.82.0` (`capabilities.ts`, `SUPPORTED_PI_VERSION`).

### 2. Implementation

- [ ] `capabilities.ts`: union `readOnlyBuiltins` into the result of `selectChildTools` as shown under `## Decision`; keep `ALWAYS_EXCLUDED`, the read-safe filter for read mode, dedupe, and sort.
- [ ] `capabilities.ts`: delete `explicitlyReadSafe` from `ToolPolicyInput` and its use in the body.
- [ ] `child-session.ts`: no change. Verify `expected` is non-empty for `access: "read"`.
- [ ] Add no runtime guard asserting a non-empty floor; `createReadOnlyTools` always returns its four tools.
- [ ] `README.md`, `Model Tools`: restate the read-child contract as "read children always receive Pi's read-only built-ins, plus any parent-active tool that is itself a read-only built-in"; remove the "explicitly classified read-safe tools" claim.
- [ ] `README.md`, `Lifecycle And Coordination` or `Model Tools`: record the pi-fff `override`-mode name-collision boundary as a known limitation without adding resolver code.

### 3. Unit regression

- [ ] Add a `capabilities.test.ts` case using the observed host namespace:
      `parentActive = ["exec_command", "write_stdin", "apply_patch", "ffgrep", "fffind", "subagent_spawn", "tamdoma_parent_question", "request_user_input"]`,
      `childDiscovered = [...parentActive, "read", "grep", "find", "ls", "bash", "edit", "write"]`,
      `readOnlyBuiltins = ["read", "grep", "find", "ls"]`.
- [ ] Assert `access: "read"` returns exactly `["find", "grep", "ls", "read"]`.
- [ ] Assert `access: "write"` returns exactly `["apply_patch", "exec_command", "ffgrep", "fffind", "find", "grep", "ls", "read", "write_stdin"]`.
- [ ] Confirm the read half fails against the pre-fix selector (returns `[]`).
- [ ] Assert `subagent_*`, `tamdoma_parent_question`, and `request_user_input` are excluded in both modes.
- [ ] Retain the existing synthetic same-name policy case and the `missingExpectedTools` case.
- [ ] Add no separate bounded host-name diagnostic test; this fixture is the coverage.

### 4. Host proof

- [ ] Replace the hand-built session in `host-proof.ts` with a `piChildConnector.create` call, passing a Codex-shaped `parentActiveTools` array.
- [ ] Write a fixture file into the temp cwd; prompt the read child to read it and return a deterministic token derived from its contents.
- [ ] Assert the child's `getActiveToolNames()` includes the read floor and `tamdoma_parent_question`.
- [ ] Assert it excludes `bash`, `edit`, `write`, every `subagent_*`, and `request_user_input`.
- [ ] Preserve the existing abort, idle, dispose, and transcript-persistence assertions.
- [ ] Confirm `lifecycle-proof.ts` passes unchanged; extend it only if it does not already spawn a production `access: "read"` child that completes a repository read without parent assistance.

### 5. Verify and release

- [ ] `npm run typecheck`.
- [ ] `npm test`.
- [ ] `npm run host-proof`.
- [ ] `npm run lifecycle-proof`.
- [ ] `npm run install` from the authoritative source tree.
- [ ] `npm run verify-install`; confirm manifest hashes match. Do not assert byte-equality between the source and installed trees.
- [ ] Restart/reload Pi and rerun the original two-child read-only smoke test.
- [ ] Confirm both children identify repository files without using `tamdoma_parent_question` for ordinary reads.
- [ ] Spot-check one `access: "write"` child for no regression in inherited Codex adapter tools.
- [ ] Confirm no recursive spawn, lifecycle, transcript, or result-delivery regression.

## Acceptance Criteria

- A real `subagent_spawn` with `access: "read"` reads and searches files under its assigned `cwd` without parent-supplied file contents.
- Read children cannot activate mutation-capable tools.
- Recursive subagent tools, `request_user_input`, and inherited `tamdoma_parent_question` remain excluded; the dedicated child question bridge remains available.
- Parent/child namespace differences no longer collapse a read child's operational tool set to empty.
- `expected` is non-empty for both access modes, so the existing `missingExpectedTools` assertion is non-vacuous; this is verified explicitly rather than assumed.
- Write children retain the parent-active adapter tools they inherit today and additionally receive the read floor.
- Production selection and the real-host proof exercise the same capability path.
- The new unit case reproduces the original mismatch and fails on the pre-fix behavior.
- The README no longer claims a read-safe classification the code does not implement.
- Typecheck, unit tests, host proof, lifecycle proof, install, and install verification pass.
- The managed installed target is updated only through the installer from the authoritative source.

## Done Means

Read-only subagents can independently inspect repositories while the extension's deliberate isolation and lifecycle guarantees remain intact.

## Grounding Anchors

- `.claude/docs/reference-index.md` - confirms this repository's indexed Claude Agent/subagent surfaces and distinguishes them from the external Pi extension.
- `.claude/docs/llm-context.md` - vocabulary source for the framework's canonical Claude Agent lane.
- `.claude/docs/framework-overview.md` - confirms the framework Agent lane's purpose and ownership boundary.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md` - child-tool inheritance contract, coordination model, and managed-install warning.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts` - `selectChildTools`, `ToolPolicyInput`, `ALWAYS_EXCLUDED`, `missingExpectedTools`.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts` - `piChildConnector.create`, `allBuiltinNames`, the self-extension filter, and the activation assertion.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/tools.ts` - parent active-tool snapshot source.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.test.ts` - synthetic same-name policy coverage that misses the reproduced mismatch.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/host-proof.ts` - direct read-tool activation proof that bypasses production selection.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/install.ts` - `validateIdentity` and `verifyManagedUpdateTarget` release-path guards.
- `C:/Users/ijura/AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent/dist/core/tools/index.js` - `createCodingTools` and `createReadOnlyTools` name sets.
- `C:/Users/ijura/AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent/dist/core/agent-session.js` - `bindExtensions` as the sole `session_start` emitter.
- `C:/Users/ijura/AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent/dist/core/sdk.js` - `createAgentSession` does not bind extensions.
- `C:/Users/ijura/.pi/agent/npm/node_modules/@howaboua/pi-codex-conversion/src/adapter/activation/activation.ts` - `mergeAdapterTools` removes the native coding tools from the parent's active set.
- `C:/Users/ijura/.pi/agent/npm/node_modules/@howaboua/pi-codex-conversion/src/extension/events.ts` - adapter tool switching registered on `session_start`.
- `C:/Users/ijura/.pi/agent/npm/node_modules/@ff-labs/pi-fff/src/index.ts` - `FFF_TOOL_NAMES` and `OVERRIDE_TOOL_NAMES`.
- `C:/Users/ijura/.pi/agent/settings.json` - loaded packages and default model that produce the live parent namespace.

## Doc/Code Tensions

- The extension README states that read children receive Pi read-only built-ins, but production code removes every such built-in when parent and child tool names differ. Confirmed against `capabilities.ts::selectChildTools` and the live smoke test. Closed by this issue's `## Decision`.
- The README promises read children receive "explicitly classified read-safe tools", but `ToolPolicyInput.explicitlyReadSafe` is never supplied by `child-session.ts`, so no such classification exists in the live code. Closed by deleting the parameter and correcting the README.
- The README's `npm run install` instruction reads as if it can be run from any copy of the tree, but `install.ts::validateIdentity` refuses a source that equals or nests with the target, so the installed tree can never install itself. Recorded; not repaired by this issue.
- The configured Tamdoma Framework docs use `Agent` for the Claude framework spawn lane. This issue uses "subagent" for the separate Pi `tamdoma-subagents` extension; the terms must not be treated as the same runtime.
- `.claude/docs/reference-index.md` does not index the external Pi extension source. External absolute paths are therefore recorded directly as grounding anchors rather than as framework-owned indexed files.
- The authoritative source tree and the installed tree are content-identical but not byte-identical (source CRLF, installed LF). Byte-equality is not a contract; the managed manifest and `verify-install` are the authority.

## Addendum Log

- Initial planning brief created from the reproduced two-child smoke test.
- Planning grill settled the built-in read floor, source-discovery block, and full production-proof requirement.
- Planning synthesis merged both consultant positions and both rebuttals: read floor sourced from `createReadOnlyTools(cwd)` for both access modes, no policy-input split, no symmetric coding baseline, dead read-safe classification removed as documentation alignment, host proof routed through `piChildConnector.create`.
