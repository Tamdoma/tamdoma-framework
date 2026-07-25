# Planning Brief

## User Intent Snapshot

- **Requested change:** Fix `tamdoma-subagents` so read-only children receive usable repository-reading tools instead of only the parent-question bridge.
- **Outcome sought:** A spawned child with `access: "read"` can inspect its assigned repository while remaining unable to mutate it or recursively spawn children.
- **Why this matters now:** Two independent smoke-test children were unable to perform basic repository inspection, making the extension unsuitable for delegated codebase work.
- **Constraints and exclusions:** Preserve intentional child isolation, recursive-tool filtering, parent-question coordination, access-mode separation, lifecycle behavior, and the managed installation boundary. Do not solve this by granting every parent or write-capable tool to read children.
- **Decision trigger:** Approve a capability-selection rule and verification strategy that works with the real parent tool surface rather than only synthetic matching names.

## Scope

Plan the smallest root-cause repair to the installed `tamdoma-subagents` extension's child-tool selection and its tests/proofs. The relevant live path currently observed is `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/`; the authoritative editable source location must be confirmed before implementation because that installed target declares itself managed and says not to edit it directly.

## Non-Goals

- Do not remove read/write access modes.
- Do not allow recursive `subagent_*`, `tamdoma_parent_question`, or `request_user_input` inheritance.
- Do not turn access control into a filesystem sandbox claim.
- Do not redesign scheduling, waiting, cancellation, transcripts, result claims, or writer leases.
- Do not modify Tamdoma Framework's Claude `Agent` spawn lane; this issue concerns the separate Pi extension.

## Deliverables

1. A settled capability-selection contract for read and write children.
2. A minimal implementation change in the authoritative extension source.
3. Unit regression coverage for a parent surface whose tool names do not match Pi built-in names.
4. A real-host proof that a read child can inspect a repository and cannot use write tools.
5. Updated installed extension produced through its managed installer, followed by install verification.

## Inputs Reviewed

- User-provided smoke-test transcripts for `sa-1` and `sa-2`.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md`.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts`.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts`.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.test.ts`.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/host-proof.ts`.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/tools.ts`.
- `.claude/docs/reference-index.md` targeted rows for subagent and Agent vocabulary.
- `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` targeted Agent-lane sections.

## Findings

1. The behavior is not an intentional limitation. The extension README promises that read children receive Pi read-only built-ins and explicitly classified read-safe tools.
2. `tools.ts` snapshots the parent surface with `pi.getActiveTools()` and passes it as `parentActiveTools`.
3. `child-session.ts` discovers Pi coding/read-only built-ins in the child and asks `selectChildTools` to intersect them with the parent snapshot.
4. `capabilities.ts::selectChildTools` starts from `parentActive`, requires an exact-name match in `childDiscovered`, and then applies the read-safe filter. If the parent advertises host names such as `exec_command`, `ffgrep`, and `fffind`, while the child discovers Pi built-ins under different names, the exact-name intersection is empty.
5. `tamdoma_parent_question` is then added independently, explaining why it was the only available child tool in both transcripts.
6. The activation check verifies only that all computed `expected` tools activated. An empty `expected` list therefore passes as healthy rather than failing creation.
7. Existing unit coverage uses matching synthetic names (`read`, `grep`, `bash`) and cannot reproduce the host-name mismatch.
8. `host-proof.ts` directly activates `createReadOnlyTools(cwd)` and therefore proves Pi can expose read tools, but it bypasses the production parent-snapshot selection path that failed.

## Decision Framing

The planning decision is not whether read children need read tools; that contract is already explicit. The operator selected a mandatory Pi built-in read floor when parent and child tool namespaces differ.

- **Selected — Built-in floor:** Always include Pi's read-only built-ins for read children, then intersect only extension/custom tools with the parent snapshot. This directly honors the README and keeps custom capabilities parent-bounded.
- **Rejected — Semantic alias mapping:** Translating host names to Pi child built-ins would introduce a registry that can drift as either host changes.
- **Rejected — Fail only:** Rejecting an empty intersection would prevent misleading success but would leave repository delegation unusable.

Implementation must first locate the authoritative editable source and halt rather than modifying the managed installed target. Release requires the full production proof: focused regression tests, typecheck, production-path host proof, lifecycle proof, managed install verification, and a post-reload read/no-write child smoke test.

## Detailed Checklist

### 1. Confirm ownership and source location

- [ ] Locate the authoritative editable source tree for `@ivanjuras/tamdoma-subagents`; do not edit the managed installed target directly.
- [ ] Confirm whether the source and installed trees are intended to remain byte-identical after `npm run install`.
- [ ] Record the release/install procedure and the exact Pi version boundary (`0.82.0`).
- [ ] Confirm the current parent active-tool names from a real extension-host session.

### 2. Settle the capability contract

- [ ] Implement the operator-selected mandatory operational floor for `access: "read"` using `createReadOnlyTools(cwd)`.
- [ ] Define whether write children also receive the same read-only floor plus eligible parent-active write tools.
- [ ] Preserve exclusion of `subagent_*`, `tamdoma_parent_question`, and `request_user_input` from inherited tools.
- [ ] Keep child extension discovery and self-extension filtering intact.
- [ ] Preserve any existing explicitly classified read-safe extension-tool behavior without inventing a new classification system.
- [ ] Specify behavior when expected built-ins fail activation: child creation must raise a diagnostic containing child ID, expected/missing names, and extension errors.

### 3. Repair production selection

- [ ] Update `capabilities.ts::selectChildTools` or reshape its inputs so Pi read-only built-ins are not accidentally removed solely because the parent exposes a different namespace.
- [ ] Keep custom/extension tool inheritance bounded by both parent activity and child rediscovery.
- [ ] Keep deterministic deduplication and sorting.
- [ ] Update `child-session.ts` only as needed to provide distinct built-in and extension/custom capability sets to the pure selector.
- [ ] Ensure the activation assertion checks the intended non-empty read capability set rather than validating an accidentally empty expectation.

### 4. Add regression tests

- [ ] Add a unit case where parent tools are host-style names and child read-only built-ins are Pi-style names; assert the read built-ins survive.
- [ ] Assert a read child excludes coding/write tools.
- [ ] Assert a write child receives only the intended built-in floor and eligible inherited tools.
- [ ] Retain recursive/operator-question exclusion cases.
- [ ] Add a test for missing mandatory read-tool activation diagnostics.
- [ ] Avoid tests that merely restate synthetic same-name intersection behavior.

### 5. Strengthen real-host verification

- [ ] Route `host-proof.ts` through the same production selection path used by spawned children.
- [ ] Prompt a read child to inspect a known fixture file and return a deterministic token derived from its contents.
- [ ] Verify the child active-tool list includes repository-reading capability.
- [ ] Verify the read child active-tool list excludes mutation tools and recursive subagent tools.
- [ ] Add or extend a lifecycle proof so a production `subagent_spawn(access: "read")` completes a repository-read task without parent assistance.
- [ ] Preserve bounded execution, authenticated model use, transcript persistence, abort, idle, and disposal checks.

### 6. Verify and release

- [ ] Run `npm ci` in the authoritative project environment if dependencies are not already installed.
- [ ] Run `npm run typecheck`.
- [ ] Run `npm test`.
- [ ] Run `npm run host-proof`.
- [ ] Run `npm run lifecycle-proof`.
- [ ] Run `npm run install` from the authoritative source tree.
- [ ] Run `npm run verify-install` and confirm the managed manifest hashes match.
- [ ] Restart/reload Pi as required and repeat the original two-child read-only smoke test.
- [ ] Confirm both children can identify repository files without using `tamdoma_parent_question` for ordinary reads.
- [ ] Confirm no write, recursive spawn, lifecycle, transcript, or result-delivery regression.

## Acceptance Criteria

- A real `subagent_spawn` call with `access: "read"` can read and search files under its assigned `cwd` without parent-supplied file contents.
- Read children cannot activate mutation-capable tools.
- Recursive subagent tools, `request_user_input`, and inherited `tamdoma_parent_question` remain excluded; the dedicated child question bridge remains available.
- Parent/child tool-name namespace differences no longer collapse the read child's operational tool set to empty.
- Production selection and real-host proof exercise the same capability path.
- Unit tests reproduce the original mismatch and fail on the pre-fix behavior.
- Typecheck, unit tests, host proof, lifecycle proof, install, and install verification pass.
- The managed installed target is updated only through the installer from the authoritative source.

## Done Means

Read-only subagents can independently inspect repositories while the extension's deliberate isolation and lifecycle guarantees remain intact.

## Grounding Anchors

- `.claude/docs/reference-index.md` - confirms this repository's indexed Claude Agent/subagent surfaces and distinguishes them from the external Pi extension.
- `.claude/docs/llm-context.md` - vocabulary source for the framework's canonical Claude Agent lane.
- `.claude/docs/framework-overview.md` - confirms the framework Agent lane's purpose and ownership boundary.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md` - explicit child-tool inheritance contract and managed-install warning.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts` - pure exact-name capability selection logic.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts` - production child discovery, selection, activation, and missing-tool check.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/tools.ts` - parent active-tool snapshot source.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.test.ts` - synthetic same-name policy coverage that misses the reproduced mismatch.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/host-proof.ts` - direct read-tool activation proof that bypasses production selection.

## Doc/Code Tensions

- The extension README states that read children receive Pi read-only built-ins, but production code can remove every such built-in when parent and child tool names differ. The live smoke test confirms this divergence.
- The configured Tamdoma Framework docs use `Agent` for the Claude framework spawn lane. This issue uses “subagent” for the separate Pi `tamdoma-subagents` extension; the terms must not be treated as the same runtime.
- `.claude/docs/reference-index.md` does not index the external Pi extension source. External absolute paths are therefore recorded directly as grounding anchors rather than represented as framework-owned indexed files.
- The extension README promises read children receive "explicitly classified read-safe tools", but `ToolPolicyInput.explicitlyReadSafe` is never supplied by `child-session.ts`, so no such classification exists in the live code.
- The README's `npm run install` instruction reads as if it can be run from any copy of the tree, but `install.ts::validateIdentity` refuses a source that equals or nests with the target, so the installed tree can never install itself.

## Addendum Log

- Initial planning brief created from the reproduced two-child smoke test.
- Planning grill settled the built-in read floor, source-discovery block, and full production-proof requirement.
