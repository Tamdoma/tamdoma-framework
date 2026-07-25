# Position

The brief's Finding 4 hypothesis is correct, and the live surfaces now let it be stated as a mechanism rather than a suspicion.

**1. The parent's read tools are removed by an unrelated extension, and `selectChildTools` has no other source of tools.**

The operator's Pi settings load two packages (`C:/Users/ijura/.pi/agent/settings.json`, `packages`): `npm:@howaboua/pi-codex-conversion` and `npm:@ff-labs/pi-fff`. The default model is `openai-codex/gpt-5.6-sol`, which activates the Codex adapter. On `session_start` the adapter calls `pi.setActiveTools(mergeAdapterTools(...))`, and `mergeAdapterTools` filters the preserved set against `DEFAULT_TOOL_NAMES = ["read", "bash", "edit", "write"]` before prepending its own tools (`C:/Users/ijura/.pi/agent/npm/node_modules/@howaboua/pi-codex-conversion/src/adapter/activation/activation.ts`, `mergeAdapterTools`; `.../src/adapter/activation/tool-set.ts`, `DEFAULT_TOOL_NAMES`). Its README states the consequence directly: "There is no separate text `read`, `edit`, or `write` tool."

So the parent's `pi.getActiveTools()` snapshot taken at spawn (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/tools.ts`, `subagent_spawn`) contains `exec_command`, `write_stdin`, `apply_patch`, plus `ffgrep` and `fffind` from pi-fff's default `tools-and-ui` mode (`C:/Users/ijura/.pi/agent/npm/node_modules/@ff-labs/pi-fff/src/index.ts`, `FFF_TOOL_NAMES`). It contains none of Pi's read-only built-ins, which are named `read`, `grep`, `find`, `ls` (`C:/Users/ijura/AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent/dist/core/tools/index.js`, `createReadOnlyTools`).

`selectChildTools` builds its result by starting from `parentActive` and filtering (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts`, `selectChildTools`). `readOnlyBuiltins` is only ever used as a *filter predicate*, never as a *source*. Parent actives ∩ `{read, grep, find, ls}` is empty, so a read child's `expected` is `[]` and the only surviving tool is the separately appended `PARENT_QUESTION_TOOL`. That is exactly the `sa-1`/`sa-2` transcript.

**2. The defect is read-access-specific.** For `access: "write"` the `readSafe` filter is skipped, so a write child inherits `exec_command`, `apply_patch`, `ffgrep`, `fffind` — all of which the child rediscovers, because the child loads every extension except this one (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts`, `piChildConnector.create` extension-name collection). Write delegation works today; only read children collapse. Any fix and any test should say so explicitly rather than describing this as a general inheritance failure.

**3. `explicitlyReadSafe` is dead code, so the README's read-safe classification contract is currently unimplemented.** `ToolPolicyInput.explicitlyReadSafe` is optional and `child-session.ts` never passes it (`capabilities.ts`, `ToolPolicyInput`; `child-session.ts`, `selectChildTools` call site). The README sentence "Read children receive only Pi read-only built-ins and explicitly classified read-safe tools" describes a classification system that does not exist (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md`, "Model Tools"). The brief's checklist item "Preserve any existing explicitly classified read-safe extension-tool behavior" therefore has nothing to preserve.

**4. The activation assertion is vacuous only because `expected` is empty.** `missingExpectedTools([...expected, PARENT_QUESTION_TOOL], active)` is a correct check (`capabilities.ts`, `missingExpectedTools`); it passed because the expectation itself was empty (`child-session.ts`, missing-tool branch). Once the floor is a source, the same check becomes meaningful with no restructuring. No new guard is needed here.

**5. The brief's largest open risk is disproven, not merely unlikely.** The obvious objection to the operator-selected built-in floor is that the Codex adapter would strip `read` inside the child too, converting a silent degradation into a hard spawn failure. It cannot: the adapter's tool switching runs from `pi.on("session_start", ...)` (`.../pi-codex-conversion/src/extension/events.ts`), and `session_start` is emitted only from `AgentSession.bindExtensions` (`C:/Users/ijura/AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent/dist/core/agent-session.js`, `bindExtensions`), which is called only by the interactive, print, and rpc modes (`.../dist/modes/interactive/interactive-mode.js`, `.../dist/modes/print-mode.js`, `.../dist/modes/rpc/rpc-mode.js`). `createAgentSession` never calls it (`.../dist/core/sdk.js`, `createAgentSession`). A child built through `createAgentSession` keeps exactly the `tools:` list it was given. `host-proof.ts` already demonstrates this empirically today: it activates `createReadOnlyTools(cwd)` names in a session created with the same resource loader and asserts none are missing (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/host-proof.ts`).

**6. Checklist item 1 (source of truth) is settled.** The authoritative editable source is `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents` — a git working tree whose last commit touching it is `d748c7e feat(build-tamdoma-subagents): finalize changes`. It is content-identical to the installed target except for line endings (source CRLF under `core.autocrlf=true` with no `.gitattributes`; installed LF). It has no `node_modules`, so `npm ci` is required before any verification. Editing the installed tree in place is not merely discouraged, it is structurally impossible: `installPackage` calls `validateIdentity`, which throws `Install source/target ambiguity` when source and target are the same or nested (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/install.ts`, `validateIdentity`). Hand-editing the installed tree would additionally make the next install fail at `verifyManagedUpdateTarget` (`install.ts`, `verifyManagedUpdateTarget`).

# Recommended Direction

Make the read floor a **source** in the pure policy function, and change nothing else in the production path.

**Change 1 — `capabilities.ts`, `selectChildTools` (the whole production fix).**

Keep parent-bounded inheritance for every non-built-in tool; union the Pi read-only built-ins in unconditionally:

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

Why this shape:

- The floor applies to **both** access modes. Under the Codex adapter a write child today gets `apply_patch` but no `read`; giving both modes the same read floor removes a mode-conditional branch instead of adding one, and it is consistent with the README's "Write children may receive other eligible tools."
- The floor is **not** re-intersected with `childDiscovered`. `allBuiltinNames(cwd)` is built from `createCodingTools` + `createReadOnlyTools` on the same cwd (`child-session.ts`, `allBuiltinNames`), so the floor is a guaranteed subset. An intersection there would be a runtime guard duplicating an invariant the caller already enforces.
- Deterministic dedupe and sort are preserved.
- `child-session.ts` needs **no** change: it already passes `readOnlyBuiltins: readBuiltins`, and `expected` automatically becomes non-empty, which is what makes the existing `missingExpectedTools` assertion meaningful again.

**Change 2 — remove the dead `explicitlyReadSafe` parameter and correct the README sentence.** Drop the optional field from `ToolPolicyInput` and the union in the body (already absent in the snippet above). Then change the README's "Read children receive only Pi read-only built-ins and explicitly classified read-safe tools" to state what the code does: read children always receive Pi's read-only built-ins, plus any parent-active tool that is itself a read-only built-in. This is the only edit that closes the Doc/Code tension rather than deferring it. If the operator wants a real read-safe classification for extension tools (so a read child could get `ffgrep`), that is a separate issue — it needs a classification source that neither this extension nor Pi currently provides.

**Change 3 — one unit test that reproduces the real host.** Add a case using the actual observed namespaces:

```ts
const parentActive = ["exec_command", "write_stdin", "apply_patch", "ffgrep", "fffind",
                      "subagent_spawn", "tamdoma_parent_question", "request_user_input"];
const childDiscovered = [...parentActive, "read", "grep", "find", "ls", "bash", "edit", "write"];
const readOnlyBuiltins = ["read", "grep", "find", "ls"];
// read  -> ["find", "grep", "ls", "read"]
// write -> ["apply_patch", "exec_command", "ffgrep", "fffind", "find", "grep", "ls", "read", "write_stdin"]
```

This fails on the pre-fix implementation (read returns `[]`) and pins both the read floor and the exclusion set in one assertion. The existing synthetic same-name test stays as the policy-shape test.

**Change 4 — route `host-proof.ts` through `piChildConnector.create`.** Today the proof hand-builds its own session and hard-codes `tools: [...readTools, PARENT_QUESTION_TOOL]`, which is precisely the production step that failed (`host-proof.ts`). Replacing that block with a call to `piChildConnector.create` (`child-session.ts`, `piChildConnector`) passing a Codex-shaped `parentActiveTools` array both exercises the real selection path and *deletes* duplicated session-construction code — a net simplification, not an addition. The proof should then write a fixture file into the temp cwd, prompt the read child to read it and echo a token derived from its contents, and assert the child's `getActiveToolNames()` contains the read floor and excludes `bash`, `edit`, `write`, `subagent_*`, and `request_user_input`. Keep the existing abort/idle/dispose/transcript assertions.

**Change 5 — release from the authoritative tree only.** From `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`: `npm ci`, `npm run typecheck`, `npm test`, `npm run host-proof`, `npm run lifecycle-proof`, `npm run install`, `npm run verify-install`, then restart Pi and rerun the two-child smoke test.

# Risks

Severity-ordered.

1. **pi-fff `override` mode would collide with the built-in names.** In `override` mode pi-fff registers its tools as `grep`, `find`, `multi_grep` (`.../pi-fff/src/index.ts`, `OVERRIDE_TOOL_NAMES`), resolved from the `fff-mode` flag or `PI_FFF_MODE` env at extension load. The operator's live parent is in the default `tools-and-ui` mode (the transcripts show `ffgrep`/`fffind`), so this is latent, not active. Mitigation: none in code — do not add a collision resolver for a state that does not exist. Record it as a known boundary in the README's coordination section and let a real occurrence drive a real fix.
2. **The child runs a Codex-family model without the Codex adapter's prompt/tool shaping.** This is pre-existing (the adapter cannot activate in a `createAgentSession` child, per Position 5) and is why the child must be given Pi-native tools rather than Codex-shaped ones. The risk is only that a `gpt-5.6-sol` child is prompted with Pi-native tool schemas; the host proof's fixture-read assertion is what confirms the model actually uses them. If that assertion fails, the issue is model/prompt shaping, not capability selection, and should be re-scoped rather than patched by widening tools.
3. **Widening the floor to write children changes their tool set.** Write children gain `read`, `grep`, `find`, `ls` on top of what they inherit. This is a strict capability increase for an already-write-capable child, so it grants no new authority class. Covered by the write assertion in Change 3.
4. **Optional adapter tools may be absent from child discovery.** The adapter registers its optional tools via `tools.ensureOptionalTools()` inside its `session_start` handler (`.../pi-codex-conversion/src/extension/events.ts`), which never fires in a child. A parent-active `view_image` or `web_run` will therefore not be rediscovered and will be dropped from a write child's set. That is correct behavior for parent-∩-child bounded inheritance and needs no code, but it should be stated so a future reader does not treat it as a second bug.
5. **The next install rewrites the target with CRLF bytes.** Source is CRLF, the installed tree is LF, and `installPackage` copies bytes verbatim and writes a manifest from the source inventory (`install.ts`, `inventory` / `prepareStage`). `verify-install` will pass because the manifest is generated from the same bytes, but anyone diffing source against target afterwards will see a whole-file diff. Low severity; record it in the issue rather than adding a `.gitattributes` change that is out of scope.

# Simpler Alternative

Do not touch `capabilities.ts` at all. In `child-session.ts`, widen the snapshot at the call site:

```ts
const expected = selectChildTools({
  access: request.access,
  parentActive: [...request.parentActiveTools, ...readBuiltins],
  childDiscovered: [...builtins, ...extensionNames],
  readOnlyBuiltins: readBuiltins,
});
```

This is a one-line diff and produces an identical tool set in both access modes. I recommend against it: `parentActive` would no longer mean "the parent's active tools," which is the input the whole policy is documented and tested around, and the capability policy would then live half in the pure module and half at the impure call site. The unit test in Change 3 would also become untrustworthy, because it would assert against a fabricated parent snapshot rather than the real one. Take this alternative only if the operator wants the smallest possible diff and is willing to accept the weaker test.

# Checklist

## Contract

- [ ] Confirm with the operator that the read floor applies to **both** access modes rather than read only.
- [ ] Confirm removal of the dead `explicitlyReadSafe` parameter, or an explicit decision to keep it pending a real classification source.
- [ ] Confirm the README sentence is corrected in the same change (Doc/Code tension closure).

## Implementation (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`)

- [ ] `capabilities.ts`: union `readOnlyBuiltins` into the result of `selectChildTools`; keep exclusions, dedupe, and sort.
- [ ] `capabilities.ts`: delete `explicitlyReadSafe` from `ToolPolicyInput` and its use in the body.
- [ ] `child-session.ts`: no change; verify `expected` is non-empty for `access: "read"` and that the existing `missingExpectedTools` branch now carries real weight.
- [ ] Add no new runtime guard for a non-empty floor — `createReadOnlyTools` always returns four tools.
- [ ] `README.md`: restate the read-child contract to match the implemented policy.

## Tests

- [ ] Add the Codex/fff-namespace case asserting the exact read and write sets from Change 3.
- [ ] Verify the new case fails against the pre-fix `selectChildTools`.
- [ ] Retain the existing synthetic same-name policy case and the `missingExpectedTools` ordering case.
- [ ] Assert `subagent_*`, `tamdoma_parent_question`, and `request_user_input` stay excluded in both modes.

## Host proof

- [ ] Replace the hand-built session in `host-proof.ts` with a `piChildConnector.create` call using a Codex-shaped `parentActiveTools` array.
- [ ] Write a fixture file into the temp cwd and require the read child to return a token derived from its contents.
- [ ] Assert the child's active tools include the read floor and exclude `bash`, `edit`, `write`, `subagent_*`, and `request_user_input`.
- [ ] Preserve the existing abort, idle, dispose, and transcript-persistence assertions.
- [ ] Confirm `lifecycle-proof.ts` still passes unchanged; extend it only if it does not already spawn a production `access: "read"` child.

## Release

- [ ] `npm ci` in `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents` (no `node_modules` present).
- [ ] `npm run typecheck`, `npm test`, `npm run host-proof`, `npm run lifecycle-proof`.
- [ ] Leave the installed tree untouched before installing, or `verifyManagedUpdateTarget` will refuse the update.
- [ ] `npm run install`, then `npm run verify-install`.
- [ ] Restart Pi; rerun the two-child read-only smoke test and confirm both children inspect files without `tamdoma_parent_question`.
- [ ] Spot-check one `access: "write"` child for no regression in inherited Codex tools.

## Rebuttal Addendum

Codex and I agree on the diagnosis and on the shape of the floor: the read baseline must be sourced from `createReadOnlyTools(cwd)` rather than derived by intersection, exclusions stay as they are, and the fix must be released from an authoritative source rather than the managed target. Three parts of Codex's independent position I do not accept.

**1. The symmetric `createCodingTools(cwd)` baseline for write children breaks parent-bounded inheritance, and the problem it solves does not exist on this host.**

Codex's Recommended Direction step 2 gives `access: "write"` an unconditional baseline of `createCodingTools(cwd)` names — `read`, `bash`, `edit`, `write` (`C:/Users/ijura/AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent/dist/core/tools/index.js`, `createCodingTools`). Its stated justification (Risk 2) is that "the same namespace mismatch is latent for `access: write`." On the live host it is not. The read-safe filter is the only mode-conditional step in the selector — `input.access === "write" || readSafe.has(name)` short-circuits for write (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/capabilities.ts`, `selectChildTools`) — so a write child keeps every parent-active tool the child rediscovers. The child rediscovers them because it loads every extension except this one (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/child-session.ts`, `piChildConnector.create` extension-name collection), which is where `exec_command`, `apply_patch`, `ffgrep`, and `fffind` come from. Write children are not collapsing; they are working. The collapse is read-specific.

The cost of the symmetric baseline is not cosmetic. `parentActive` is what bounds a child's authority to a subset of its parent's; an unconditional coding baseline severs that bound and hands the child `bash`, which the parent does not have active at all under the Codex adapter (`C:/Users/ijura/.pi/agent/npm/node_modules/@howaboua/pi-codex-conversion/src/adapter/activation/activation.ts`, `mergeAdapterTools`). Codex's own Risk 1 names "accidental write capability" as the highest risk of a baseline approach; its recommendation grants precisely that capability class by construction, relabelled as authorized. A shell in a child also sits outside the write-root/writer-lease coordination the README describes (`C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md`, "Lifecycle And Coordination"). Widening a working mode to fix a mode that is not broken is the wrong trade. My position widens write children only by the four read-only built-ins — a strict addition inside an authority class they already hold.

**2. Splitting `ToolPolicyInput` into separate built-in and extension pools adds a parallel path where the existing shape already suffices.**

Codex's step 1 reshapes the pure policy input so built-ins and extension/custom names are separate sets. That separation already exists on both sides of the boundary. `child-session.ts` computes `builtins`, `readBuiltins`, and `extensionNames` as three distinct values before merging two of them (`child-session.ts`, `piChildConnector.create`), and `ToolPolicyInput` already carries `readOnlyBuiltins` as its own field alongside `childDiscovered` (`capabilities.ts`, `ToolPolicyInput`). The single missing operation is that `readOnlyBuiltins` is consumed only as a filter predicate, never unioned into the result (`capabilities.ts`, `selectChildTools`). A one-expression union closes the gap; a new input family adds a second capability vocabulary that every future test and caller must keep aligned, for no behavior the union does not already produce. Note the consequence for write children under my shape: `bash`, `edit`, and `write` are rediscovered by the child but are dropped because the parent does not have them active — that is the parent bound doing its job, not a gap to be filled by a baseline.

**3. "Preserve read-safe classification" preserves nothing.**

Codex's Risk 3 and checklist treat explicit read-safe classification as an existing distinction the README promises and the fix must retain. `ToolPolicyInput.explicitlyReadSafe` is optional and the production call site never supplies it (`capabilities.ts`, `ToolPolicyInput`; `child-session.ts`, `selectChildTools` call). The classification exists in the type and in the README sentence only. Carrying it forward as a preserved contract keeps a documented capability that no code implements; the honest options are to delete the parameter and correct the README, or to build a real classification source in a separate issue. It should not be listed as a constraint on this fix.

**Where Codex moves my position.** Its Recommended Direction step 5 — make the expected set non-empty so the activation assertion stops passing vacuously — matches my Position 4 and is worth stating as an explicit acceptance criterion rather than an incidental effect. Its checklist item to capture real parent-active names in a bounded diagnostic is reasonable but redundant once the unit fixture uses the observed Codex/fff namespace; I would keep the fixture and skip the extra diagnostic. And its own Simpler Alternative — union `readOnlyBuiltins` unconditionally, leave the intersection otherwise intact — is my recommendation minus the write-mode floor; the gap between our positions is one boolean, not an architecture.

## Addendum Log

- Independent planning position written from the live Pi host surfaces: the extension source, the installed Pi 0.82.0 SDK, `pi-codex-conversion`, `pi-fff`, and the operator's Pi settings.
- Root cause confirmed as parent-namespace replacement by the Codex adapter rather than an unexplained name mismatch; authoritative source tree located at `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`.
- Rebuttal round 1 rejected the symmetric coding-tool baseline for write children and the policy-input split, and rejected treating dead read-safe classification as a preserved contract.
