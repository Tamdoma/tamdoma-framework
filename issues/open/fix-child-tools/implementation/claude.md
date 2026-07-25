# Position

The approved planning decision is directly executable in the authoritative source tree with no reinterpretation: `selectChildTools` there is byte-for-byte the same defective function planning analyzed, so the one-expression union lands exactly as specified and `child-session.ts` genuinely needs no change for the selector fix itself. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.ts`, `selectChildTools`; `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts`, `piChildConnector.create`)

Three execution facts change the shape of the work relative to what the planning checklist assumes, and implementation planning should settle them before execution rather than discover them mid-run.

**1. The host-proof rewrite cannot assert active tool names through the production path as written.** `piChildConnector.create` returns a `ChildHandle`, and that interface exposes `transcriptPath`, `prompt`, `steer`, `abort`, `waitForIdle`, `dispose`, `shutdown`, and `promotionPath` — no session reference and no tool-name accessor. The planning checklist's "assert the child's `getActiveToolNames()` includes the read floor" and "assert it excludes `bash`, `edit`, `write`" are unreachable from the connector's return value. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts`, `ChildHandle` and `createHandle`)

The connector's internal `missingExpectedTools` throw already covers **inclusion** once `expected` is non-empty — a read child that fails to activate `read`/`grep`/`find`/`ls` makes `create` reject. It covers nothing about **exclusion**. So the acceptance criterion "read children cannot activate mutation-capable tools" is provable through production only if `ChildHandle` carries the activated names. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts`, missing-tool branch; `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.ts`, `missingExpectedTools`)

Adding a readonly `activeToolNames: readonly string[]` to `ChildHandle`, populated from `session.getActiveToolNames()` inside `createHandle`, is the smallest surface that closes this. It costs one field, one assignment, and a mechanical one-line addition to each inline `ChildHandle` literal in the manager tests, which construct fakes at roughly eight sites. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts`, `createHandle`; `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/manager.test.ts`, inline connector fakes)

This is a correction to the planning brief's "`child-session.ts`: no change" line, not a reopening of the decision. The selector change needs no call-site change; the *proof* does.

**2. The existing host proof's self-filter step must not be folded into the connector-routed step.** Today the proof force-loads the extension with `additionalExtensionPaths: [selfPath]` and then asserts the override removed it — that is what makes the recursion assertion meaningful. `ChildCreateRequest` has no field for additional extension paths, and `piChildConnector.create` builds its own `DefaultResourceLoader` internally, so a connector-routed proof run from the source tree resolves `selfPath` to the source `index.ts` while the loader discovers the *installed* copy at a different path; `filterSelf` then passes without filtering anything. Recursion is still blocked, but by `ALWAYS_EXCLUDED`, not by the self-filter. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/host-proof.ts`, `additionalExtensionPaths` and `extensionsOverride`; `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts`, `ChildCreateRequest` and `filterSelf`; `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.ts`, `ALWAYS_EXCLUDED`)

Keep the existing `resource-filter` step exactly as it is — it needs no session — and add the connector-routed capability step beside it. Replacing the whole proof loses coverage the issue never intended to drop.

**3. `lifecycle-proof.ts` cannot reproduce this bug and will pass unchanged, for a reason worth recording.** It writes its own settings with `packages: []` and creates its parent session with `tools: ["read", "bash", ...PUBLIC_SUBAGENT_TOOLS]`. With no Codex adapter loaded and native Pi names in the parent snapshot, its `access: "read"` children already inherit `read` today. Its green result was never evidence about the reported failure. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/lifecycle-proof.ts`, `prepareEnvironment` and `createProofSession`)

The planning checklist's conditional "extend it only if it does not already spawn a production `access: "read"` child that completes a repository read" resolves to: it does not, and it should not be extended. Its parent namespace is synthetic by construction; making it representative would mean loading the operator's real packages into a proof that deliberately isolates itself. The host proof is the correct lever.

Two smaller execution facts. The existing unit case survives the fix untouched: `readOnlyBuiltins: ["read", "grep"]` unions to `["grep", "read"]` for read and to `["bash", "custom", "grep", "read"]` for write — both identical to the current assertions, so the new fixture is purely additive. And `ToolPolicyInput` is not exported, so the new case constructs its input inline exactly as the existing case does. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.test.ts`, read/write policy case; `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/capabilities.ts`, `ToolPolicyInput`)

The environment prerequisite is real: the source tree has no `node_modules`, and every verification script runs through `node --experimental-strip-types`, so `npm ci` gates all six gates. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/package.json`, `scripts`)

# Recommended Direction

1. Execute the approved union in `capabilities.ts` verbatim and delete `explicitlyReadSafe` from `ToolPolicyInput` and the function body. No other selector change.
2. Add `activeToolNames: readonly string[]` to `ChildHandle`, set it in `createHandle` from `session.getActiveToolNames()`, and update the inline handle literals in `manager.test.ts`. Treat this as proof infrastructure, not a policy change.
3. Land the unit fixture before the selector edit and confirm it fails with `[]` for read mode, so the regression is demonstrated against real pre-fix behavior rather than asserted after the fact.
4. Extend `host-proof.ts` with a connector-routed step; keep the existing `resource-filter` step and move the question-bridge, abort, idle, dispose, and transcript assertions onto the `ChildHandle`, which already exposes every one of them. Supply `parentActiveTools` as the Codex-shaped array so the proof reproduces the mismatch that failed.
5. Leave `lifecycle-proof.ts` unchanged and record why in the implementation brief, so a future reader does not read its green result as coverage of this defect.
6. Order the release gates as `npm ci`, `typecheck`, `test`, `host-proof`, `lifecycle-proof`, `install`, `verify-install`, reload, smoke test. Do not touch the installed target before `npm run install`.

# Risks

1. **High — the exclusion acceptance criterion silently degrades to unproven.** If the `ChildHandle` gap is not closed, the host proof can only show that a read child *reads*, never that it cannot write. The issue would ship claiming a guarantee it verifies only in a pure unit test. Mitigation: the `activeToolNames` field, asserted for both presence of the floor and absence of `bash`, `edit`, `write`, `subagent_*`, and `request_user_input`.
2. **Medium — proof coverage lost during the host-proof rewrite.** Replacing rather than extending drops the `additionalExtensionPaths` self-filter assertion and the sequential question-bridge call count. Mitigation: keep the existing step, and route the question bridge through the connector's `askParent` callback so the call count is still observed.
3. **Medium — `manager.test.ts` breakage read as scope creep.** Eight inline fakes will fail typecheck the moment `ChildHandle` gains a required field. Mitigation: make the additions mechanical and identical, and do not refactor the fakes while touching them.
4. **Medium — the fixture asserted after the fix instead of before.** A regression test written post-change proves the new behavior but not that it reproduces the reported failure. Mitigation: run the read half against the unmodified selector first and record the `[]` result.
5. **Low — proof run against a stale installed copy.** The connector-routed proof loads the installed extension from the real agent dir. Running it after a partial install could exercise a mixed tree. Mitigation: run `host-proof` before `install`, as the README's order already prescribes. (`D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents/README.md`, `Install`)
6. **Low — README correction drifts into re-documenting policy.** The change is two sentences: drop the read-safe classification claim, state the implemented floor. Mitigation: no new README section, no resolver, no registry.

# Simpler Alternative

Do not touch `ChildHandle`. Land the selector union, the unit fixture, and the README correction; extend `host-proof.ts` only with a behavioral connector step that writes a fixture file, prompts a read child to return a token derived from its contents, and relies on the connector's own `missingExpectedTools` throw for inclusion. Carry the exclusion guarantee entirely in the unit fixture.

This is a smaller diff, keeps the planning brief's "`child-session.ts`: no change" literally true, and still proves the reported failure is fixed through production selection.

I do not recommend it. The exclusion half of the contract is the half that protects the user, and it is the half this alternative leaves provable only against a hand-written array. The extra cost is one interface field and a mechanical test edit — cheap relative to shipping a least-privilege claim that production never demonstrates.

# Checklist

- [ ] `npm ci` in `D:/Code/tamdoma-infrastructure/extensions/tamdoma-subagents`; confirm `SUPPORTED_PI_VERSION` is still `0.82.0`.
- [ ] Add the host-namespace unit case to `capabilities.test.ts`; run it against the unmodified selector and record the read-mode `[]` result.
- [ ] Apply the approved union in `selectChildTools`; delete `explicitlyReadSafe` from `ToolPolicyInput` and the body.
- [ ] Confirm the pre-existing read/write policy case and the `missingExpectedTools` case still pass unmodified.
- [ ] Add `activeToolNames: readonly string[]` to `ChildHandle`; populate it in `createHandle`; update the inline handle literals in `manager.test.ts`.
- [ ] Add a connector-routed step to `host-proof.ts` with Codex-shaped `parentActiveTools`; keep the existing `resource-filter` step intact.
- [ ] In that step: write a fixture file, prompt the read child to return a token derived from it, and assert the token.
- [ ] Assert `activeToolNames` contains `find`, `grep`, `ls`, `read` and `tamdoma_parent_question`.
- [ ] Assert `activeToolNames` contains no `bash`, `edit`, `write`, `subagent_*`, or `request_user_input`.
- [ ] Preserve the question-bridge call count via `askParent`, plus abort, idle, dispose, and transcript-persistence assertions on the handle.
- [ ] Leave `lifecycle-proof.ts` unchanged; record in the implementation brief why its synthetic parent namespace cannot reproduce this defect.
- [ ] Correct the two README claims: read-child floor, and the pi-fff `override`-mode collision limitation.
- [ ] Run `npm run typecheck`, `npm test`, `npm run host-proof`, `npm run lifecycle-proof`.
- [ ] Run `npm run install` from the source tree, then `npm run verify-install`; assert no byte-equality between trees.
- [ ] Reload Pi; rerun the two-child read-only smoke test; confirm both children read files without `tamdoma_parent_question`.
- [ ] Spot-check one `access: "write"` child for unchanged Codex adapter tools plus the new read floor.

## Rebuttal Addendum

Codex's independent position matches mine on the substance: the selector union, the failing-first host-namespace fixture, the removal of `explicitlyReadSafe` with no replacement registry, the refusal to add a runtime guard or alias table, and the managed-release boundary. Its Risk 1 (do not union `createCodingTools`) and Risk 3 (assert a deterministic fixture token rather than model phrasing) are correct and cost nothing to honor. I take issue with four execution details in its recommended direction, all of which are decidable against the live source rather than by preference.

**1. Its item 4 and its two active-set checklist items are not executable as written.** Codex recommends routing `host-proof.ts` through `piChildConnector.create` while "adding ... active-tool assertions", and its checklist asserts inclusion of `find`/`grep`/`ls`/`read`/`tamdoma_parent_question` and exclusion of mutation and recursive tools. `ChildHandle` returns `transcriptPath`, `prompt`, `steer`, `abort`, `waitForIdle`, `dispose`, `shutdown`, and `promotionPath` and nothing else, and the connector consumes `session.getActiveToolNames()` internally for its own missing-tool check. (`D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts`, `ChildHandle` and `piChildConnector.create`) The inclusion half is already enforced by that internal check once `expected` is non-empty, so it needs no new assertion; the exclusion half has no observation point at all. My position's `activeToolNames: readonly string[]` on `ChildHandle` closes it, and it sits inside Codex's own Risk 5 boundary — "beyond what the host proof needs" — rather than outside it, because this is precisely what the host proof needs.

**2. "Route through" must mean extend, not replace.** Codex's item 4 and Risk 2 both frame the fix as replacing direct `createAgentSession` construction. The existing proof's `resource-filter` step is only meaningful because it force-loads the extension through `additionalExtensionPaths: [selfPath]` before asserting the override removed it; `ChildCreateRequest` carries no equivalent field, so a connector-only proof cannot reconstruct that setup. (`D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/host-proof.ts`, `additionalExtensionPaths`; `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts`, `ChildCreateRequest`) Keep that step and add the connector-routed step beside it.

**3. Its "preserve ... event ... proof coverage" item cannot survive the move intact, and the brief should say so.** Today the proof subscribes directly to the session and records the distinct raw event types in its `lifecycle` step detail. Through the connector, the subscription is owned internally and the only externally visible signal is the `onEvent` callback, which emits a single `{ type: "preview" }` shape derived from `message_update`/`message_end`. (`D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/host-proof.ts`, `session.subscribe` in the lifecycle step; `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts`, `piChildConnector.create` subscription and `ChildSessionEvent`) The connector-routed step should assert that preview events were delivered at least once; raw event-type coverage stays with the retained non-connector step. Claiming unchanged event coverage after the move would be inaccurate.

**4. Its item 3 narrows the README work below what planning approved.** Codex would update "only the README claims that depend on [`explicitlyReadSafe`] or on the corrected floor behavior." The planning checklist carries a second README item — recording the pi-fff `override`-mode name-collision boundary as a known limitation — which depends on neither. It is a one-sentence approved deliverable and should not be dropped on that reading.

One correction that lands on both of our positions equally: every anchor path we each wrote as `D:/Code/tamdoma-infrastructure/...` is missing a path segment. The authoritative tree is `D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents`, confirmed by directory listing this pass; the planning brief's `## Scope` and `## Dependencies` lines carry the same truncation. Synthesis should write the corrected root into the implementation brief so execution does not open a nonexistent path.

One addition neither position's checklist names: even after routing through the connector, the proof still needs `ModelRuntime.create()` and `getAvailable()`, because `ChildCreateRequest.model` is required and typed as `NonNullable<ExtensionContext["model"]>`. The connector itself passes no `modelRuntime` to `createAgentSession`, so the runtime is needed only as the model source. (`D:/Code/Tamdoma/tamdoma-infrastructure/extensions/tamdoma-subagents/child-session.ts`, `ChildModel` and `ChildCreateRequest`)

I accept Codex's ordering otherwise, including its explicit "confirm the new read expectation fails before changing `capabilities.ts`" step, which states the same fail-first discipline my item 3 requires.

## Addendum Log

- Initial independent implementation position written against the authoritative source tree after planning synthesis approval.
- Rebuttal round 1 answered Codex's independent position: connector-routed active-tool assertions need a `ChildHandle` field, the self-filter step must be retained rather than replaced, event coverage changes shape through the connector, the second README deliverable stands, and the authoritative source path in both positions is missing its `Tamdoma/` segment.
