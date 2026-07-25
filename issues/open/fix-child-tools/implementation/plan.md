# Implementation Brief

## Inherited Intent Snapshot

- **Requested change:** Restore usable repository-reading capabilities to read-only `tamdoma-subagents` children.
- **Execution outcome sought:** Implement the approved planning decision in the authoritative extension source and release it through the managed installer.
- **Why this implementation matters now:** Current read children start successfully but cannot perform their delegated work.
- **Constraints and exclusions:** Preserve least privilege, recursive-tool exclusions, lifecycle behavior, and the managed installation contract; do not edit the installed target directly.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Begin only after planning synthesis is approved and implementation consultation reaches `I-ready`.

## Implementation Scope

All source edits happen in the authoritative editable tree `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`. The managed target `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/` is written only by `npm run install` from that source.

Five files change:

| File | Change |
| --- | --- |
| `capabilities.ts` | Union the read floor into `selectChildTools`; delete `explicitlyReadSafe`. |
| `capabilities.test.ts` | Add the host-namespace regression case, landed failing first. |
| `child-session.ts` | Add one readonly `activeToolNames` field to `ChildHandle`, populated in `createHandle`. |
| `manager.test.ts` | Mechanically add that field to seven inline handle literals. |
| `host-proof.ts` | Add a connector-routed capability step beside the retained self-filter step. |
| `README.md` | Two claim corrections. |

`lifecycle-proof.ts` is deliberately unchanged. `tools.ts`, `manager.ts`, `install.ts`, and `paths.ts` are untouched.

## Non-Goals

- No scheduler, UI, transcript, cancellation, or result-claim redesign.
- No broad permission framework or filesystem sandbox.
- No changes to the Tamdoma Framework Claude Agent lane.
- No replacement read-safe classification registry, no tool-alias table, no pi-fff name-collision resolver.
- No runtime guard asserting a non-empty floor, and no session accessor or fake-handle refactor beyond the single `activeToolNames` field.
- No byte-equality assertion between the source and installed trees.

## Deliverables

1. The approved `selectChildTools` union in `capabilities.ts`, with `explicitlyReadSafe` deleted.
2. A `capabilities.test.ts` case built from the observed Codex/pi-fff host namespace, demonstrated failing before the selector edit.
3. `ChildHandle.activeToolNames` as an immutable snapshot, plus mechanical updates to the inline test handles.
4. A connector-routed capability step in `host-proof.ts` proving a fixture read and exact inclusion/exclusion, with the existing self-filter and lifecycle steps preserved.
5. Two README corrections: the read-child floor contract, and the pi-fff `override`-mode name-collision limitation.
6. A managed installation from the authoritative source, verified, reloaded, and re-smoke-tested.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Inherited Decision

From `planning/plan.md`, `## Decision` — executed verbatim, with no reinterpretation:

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

## Corrections To The Planning Brief

Both consultants converged; three planning statements need correcting before execution, and none reopens the decision.

1. **The authoritative source path in `planning/plan.md` `## Scope` and `## Dependencies` is truncated.** It reads `D:/Code/tamdoma-infrastructure/...`; the tree that exists is `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`. This brief carries the corrected root everywhere.
2. **"`child-session.ts` is unchanged" holds for the selector call site, not for the file.** Its call to `selectChildTools` and everything downstream of it are untouched; `ChildHandle` gains one readonly diagnostic field so the host proof can observe the child's activated tool set. `ChildHandle` today exposes only `transcriptPath`, `prompt`, `steer`, `abort`, `waitForIdle`, `dispose`, `shutdown`, and `promotionPath`, and `piChildConnector.create` consumes `session.getActiveToolNames()` internally, so the planning checklist's active-set assertions are otherwise unreachable from production.
3. **The host proof is extended, not replaced.** Planning checklist §4 says "replace the hand-built session"; the loader setup that force-loads the extension via `additionalExtensionPaths: [selfPath]` must survive, because `ChildCreateRequest` has no equivalent field and the self-filter assertion is meaningless without it.

## Risks

1. **High — the exclusion acceptance criterion silently degrades to unproven.** The connector's internal `missingExpectedTools` throw already covers inclusion once `expected` is non-empty, but nothing covers exclusion. Without `activeToolNames`, "read children cannot activate mutation-capable tools" is provable only against a hand-written unit array. Mitigation: the field, asserted for both floor presence and mutation/recursion absence.
2. **High — accidental authority expansion.** Unioning `createCodingTools` instead of `readOnlyBuiltins` would grant `bash`, `edit`, and `write` outside the parent bound. Mitigation: assert exact expected arrays for both access modes, not mere presence of `read`.
3. **Medium — proof coverage lost while reshaping `host-proof.ts`.** Replacing rather than extending drops the `additionalExtensionPaths` self-filter assertion and the raw session-event coverage. Mitigation: retain both existing steps unchanged and add the connector step beside them.
4. **Medium — `manager.test.ts` breakage read as scope creep.** Seven inline handle literals fail typecheck the moment `ChildHandle` gains a required field. Mitigation: identical one-line additions; no fake-handle refactor.
5. **Medium — the fixture asserted after the fix instead of before.** A post-change regression test proves new behavior but not reproduction of the reported failure. Mitigation: run the read half against the unmodified selector and record the `[]` result before editing `capabilities.ts`.
6. **Medium — overfitted model assertion.** The model may phrase its answer variably. Mitigation: a fixture file with a deterministic token; require the token, and let the tool-set assertions carry the boundary proof independently.
7. **Low — managed-target drift.** Editing the installed tree before running the installer violates `validateIdentity` and `verifyManagedUpdateTarget`. Mitigation: all edits and all pre-install gates run in the source tree; `host-proof` runs before `install`.
8. **Low — README correction drifting into re-documentation.** Mitigation: two sentences, no new section, no registry.

## Ordered Execution Structure

### Step 1 — Environment

Run `npm ci` in `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`; the tree has no `node_modules` and every script runs through `node --experimental-strip-types`. Confirm `SUPPORTED_PI_VERSION` is still `0.82.0`.

### Step 2 — Failing regression first

Add the host-namespace case to `capabilities.test.ts` and run it against the **unmodified** selector. `ToolPolicyInput` is not exported, so the case constructs its input inline exactly as the existing case does. Record the read-mode `[]` result before proceeding.

### Step 3 — Selector

Apply the union in `selectChildTools`; delete `explicitlyReadSafe` from `ToolPolicyInput` and from the `readSafe` construction. Confirm the pre-existing synthetic policy case and the `missingExpectedTools` case still pass unmodified — with `readOnlyBuiltins: ["read", "grep"]` they union to the same expected arrays.

### Step 4 — Proof observability

Add `activeToolNames: readonly string[]` to `ChildHandle`. Populate it in `createHandle` as an immutable copy — `[...session.getActiveToolNames()]` — not the host-owned array. Add the same one-line field to each of the seven inline handle literals in `manager.test.ts`; change nothing else there.

### Step 5 — Host proof

Keep the existing loader construction, self-filter check, and `resource-filter` step exactly as they are. Keep the existing `persisted-child` and `lifecycle` steps, which are the only place raw `session.subscribe` event types are observed. Add a new connector-routed step that:

- writes a fixture file into the temp cwd containing a deterministic token;
- calls `piChildConnector.create` with `access: "read"` and a Codex-shaped `parentActiveTools` array, reproducing the namespace that failed;
- sources `model` from the already-created `ModelRuntime` — `ChildCreateRequest.model` is required and typed `NonNullable<ExtensionContext["model"]>`, and the connector passes no `modelRuntime` of its own to `createAgentSession`, so the runtime is needed purely as the model source;
- prompts the child to read the fixture and return the token, and asserts the token;
- asserts `handle.activeToolNames` contains `find`, `grep`, `ls`, `read`, and `tamdoma_parent_question`;
- asserts it contains no `bash`, `edit`, `write`, `subagent_*`, or `request_user_input`;
- asserts the `onEvent` callback delivered at least one preview;
- exercises `abort`, `waitForIdle`, `dispose`, and transcript persistence through the handle, and counts `askParent` invocations through the connector's callback.

Event coverage changes shape here and the brief records it deliberately: the connector owns its subscription internally and surfaces only `ChildSessionEvent` (`{ type: "preview"; text: string }`) derived from `message_update`/`message_end`. Raw event-type coverage stays with the retained `lifecycle` step; the connector step asserts preview delivery. Do not claim unchanged event coverage.

### Step 6 — Lifecycle proof left alone

Leave `lifecycle-proof.ts` unchanged, and record why in this brief so a future reader does not misread its green result. It writes its own settings with `packages: []` and creates its parent session with native Pi names (`read`, `bash`, plus `PUBLIC_SUBAGENT_TOOLS`). With no Codex adapter loaded, its read children already inherit `read` today — it never could reproduce the adapter-namespace mismatch, and making it representative would mean loading the operator's real packages into a proof that deliberately isolates itself. Its role is lifecycle regression coverage; the connector-routed host proof owns the capability evidence.

Planning checklist §4's conditional — "extend it only if it does not already spawn a production `access: "read"` child that completes a repository read" — resolves to: it does not, and it is not extended.

### Step 7 — README

Two edits, no new section:

- `Model Tools`: restate the read-child contract as "read children always receive Pi's read-only built-ins, plus any parent-active tool that is itself a read-only built-in", and remove the "explicitly classified read-safe tools" claim.
- Record the pi-fff `override`-mode name-collision boundary as a known limitation. This item depends on neither `explicitlyReadSafe` nor the floor correction; it is an independently approved planning deliverable and is not dropped.

### Step 8 — Verify and release

`npm run typecheck` → `npm test` → `npm run host-proof` → `npm run lifecycle-proof` → `npm run install` → `npm run verify-install` → reload Pi → smoke test. Do not touch the installed target before `npm run install`.

## Review Addendum

No implementation review findings yet.

## Regression Checklist

### Environment

- [ ] `npm ci` in `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`; no edit to the installed target.
- [ ] `SUPPORTED_PI_VERSION` still `0.82.0`.

### Unit regression

- [ ] Host-namespace case added with `parentActive = ["exec_command", "write_stdin", "apply_patch", "ffgrep", "fffind", "subagent_spawn", "tamdoma_parent_question", "request_user_input"]`, `childDiscovered = [...parentActive, "read", "grep", "find", "ls", "bash", "edit", "write"]`, `readOnlyBuiltins = ["read", "grep", "find", "ls"]`.
- [ ] Read mode returns exactly `["find", "grep", "ls", "read"]`.
- [ ] Write mode returns exactly `["apply_patch", "exec_command", "ffgrep", "fffind", "find", "grep", "ls", "read", "write_stdin"]`.
- [ ] The read half was confirmed to return `[]` against the pre-fix selector, before the selector edit.
- [ ] `subagent_*`, `tamdoma_parent_question`, and `request_user_input` excluded in both modes.
- [ ] Existing synthetic policy case and `missingExpectedTools` case still pass unmodified.
- [ ] No separate host-name diagnostic test added.

### Selector

- [ ] Union applied exactly as in `## Inherited Decision`; `ALWAYS_EXCLUDED`, the read-mode filter, dedupe, and sort preserved.
- [ ] `explicitlyReadSafe` removed from `ToolPolicyInput` and the body, with no replacement registry.
- [ ] No runtime non-empty-floor guard, no policy abstraction, no alias table, no coding-tool baseline.
- [ ] `selectChildTools`'s call site in `child-session.ts` unchanged.

### Proof observability

- [ ] `ChildHandle.activeToolNames: readonly string[]` added and populated as `[...session.getActiveToolNames()]`.
- [ ] Seven inline handle literals in `manager.test.ts` updated mechanically; no fake-handle refactor.
- [ ] No session reference or other accessor exposed on the handle.

### Host proof

- [ ] Existing `resource-filter` step retained with `additionalExtensionPaths: [selfPath]` intact.
- [ ] Existing `persisted-child` and `lifecycle` steps retained, including raw `session.subscribe` event-type capture.
- [ ] New connector-routed step calls `piChildConnector.create` with Codex-shaped `parentActiveTools` and `access: "read"`.
- [ ] Model sourced from `ModelRuntime.create()` / `getAvailable()`.
- [ ] Fixture file written; child returns the deterministic token; token asserted.
- [ ] `activeToolNames` asserted to include `find`, `grep`, `ls`, `read`, `tamdoma_parent_question`.
- [ ] `activeToolNames` asserted to exclude `bash`, `edit`, `write`, every `subagent_*`, and `request_user_input`.
- [ ] Preview event delivery asserted through `onEvent`; `askParent` call count observed.
- [ ] `abort`, `waitForIdle`, `dispose`, and transcript persistence exercised through the handle.
- [ ] `lifecycle-proof.ts` unchanged and passing.

### Behavior

- [ ] Read child can inspect files.
- [ ] Read child cannot activate mutation-capable tools.
- [ ] Write child retains its parent-active Codex adapter tools and additionally receives the read floor.
- [ ] Parent-question bridge remains functional.
- [ ] Recursive subagent inheritance remains blocked.
- [ ] Lifecycle and transcripts remain functional.

### Release

- [ ] `npm run typecheck`, `npm test`, `npm run host-proof`, `npm run lifecycle-proof` all pass from the source tree.
- [ ] `npm run install` run from the authoritative source, then `npm run verify-install`; manifest hashes match. No byte-equality assertion between trees.
- [ ] Pi reloaded; the original two-child read-only smoke test rerun.
- [ ] Both children identify repository files without using `tamdoma_parent_question` for ordinary reads.

## Rollout Notes

Use the extension's managed installer and verify manifest hashes. Reload Pi before the final smoke test. Gate order is fixed: all four verification scripts pass in the source tree *before* `npm run install`, because the connector-routed proof loads the installed extension from the real agent dir and a partial install would exercise a mixed tree.

## Done Means

The approved fix is installed and the original smoke test passes without weakening child isolation, with the exclusion half of the least-privilege contract demonstrated through the production connector rather than only in a unit test.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.ts` - `selectChildTools`, `ToolPolicyInput`, `ALWAYS_EXCLUDED`, `missingExpectedTools`, `SUPPORTED_PI_VERSION`.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts` - `ChildHandle`, `ChildCreateRequest`, `ChildSessionEvent`, `createHandle`, `piChildConnector.create`, `allBuiltinNames`, `filterSelf`.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/host-proof.ts` - `runHostProof` self-filter, model sourcing, activation, and lifecycle steps.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/manager.test.ts` - inline `ChildHandle` literals requiring the mechanical field addition.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/lifecycle-proof.ts` - `prepareEnvironment` and `createProofSession`, the synthetic parent namespace that cannot reproduce this defect.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.test.ts` - existing synthetic policy coverage that the new fixture supplements.
- `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/package.json` - declared `typecheck`, `test`, `host-proof`, `lifecycle-proof`, `install`, `verify-install` scripts.
- `C:/Users/ijura/.pi/agent/extensions/tamdoma-subagents/README.md` - the two claims corrected here, and the managed-install ordering.

## Doc/Code Tensions

- Inherited from planning: the promised read-only built-in capability does not survive production exact-name intersection in the reproduced host environment. Confirmed against `capabilities.ts::selectChildTools`, where `readOnlyBuiltins` feeds only the `readSafe` filter predicate and is never a source.
- `planning/plan.md` `## Scope` and `## Dependencies` name the authoritative source as `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`. That path does not exist; the live tree is `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`. Both implementation consultant positions inherited the truncation. Corrected throughout this brief.
- `planning/plan.md` `## Decision` states "`child-session.ts` is unchanged". Confirmed for the selector call site and for `piChildConnector.create`'s selection logic; diverged for the file as a whole, because `ChildHandle` exposes no active-tool accessor and the approved acceptance criterion "read children cannot activate mutation-capable tools" has no production observation point without one.
- `planning/plan.md` checklist §4 says "replace the hand-built session in `host-proof.ts`". Diverged: the self-filter step depends on `DefaultResourceLoader`'s `additionalExtensionPaths`, and `ChildCreateRequest` carries no equivalent field, so the step cannot be reconstructed through the connector. Resolved as extend-not-replace.
- `planning/plan.md` checklist §4 says "preserve the existing abort, idle, dispose, and transcript-persistence assertions". Those all survive on `ChildHandle`; raw session event-type coverage does not, because `piChildConnector.create` owns its subscription and emits only `ChildSessionEvent`. Resolved by retaining the existing non-connector lifecycle step.
- `.claude/docs/reference-index.md` does not index the external Pi extension source, so external absolute paths are recorded directly as grounding anchors rather than as framework-owned indexed files. Index coverage for this issue: not consulted.

## Addendum Log

- Initial implementation scaffold created; execution details await planning approval.
- Both independent implementation positions written against the authoritative source tree after planning synthesis approval.
- Rebuttal round 1: Codex accepted the `ChildHandle.activeToolNames` field, extend-not-replace for the host proof, and leaving `lifecycle-proof.ts` unchanged; Claude accepted Codex's fail-first ordering, its refusal of a coding-tool baseline, and its deterministic-token requirement.
- Implementation synthesis merged both positions and both rebuttals: selector union executed verbatim, one immutable `activeToolNames` snapshot added for proof observability, host proof extended rather than replaced, event coverage split between the retained lifecycle step and the connector step's preview assertion, both README deliverables retained, and the truncated authoritative source path corrected.
