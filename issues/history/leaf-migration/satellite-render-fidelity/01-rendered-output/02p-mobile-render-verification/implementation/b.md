# Position

### C1 — Encode packet dependencies explicitly

**Recommendation:** Preserve P1-P5, but serialize packets that consume or edit the same surfaces.

**Evidence:** .claude/skills/test-audit-satellite-network/scripts/audit-core.ts:checkLighthouse, checkRenderedContrast, runNamedCheck, and perSiteCheckIds show P2 and P3 share audit-core.ts; .claude/skills/test-audit-satellite-network/test/run-fixtures.ts:perSiteHandoff is also shared. .claude/workflow/scripts/test-satellite-network-blueprint.ts:validateCoordinationRegistry consumes the P2 source declaration, while .claude/docs/reference-index.md consumes P1 and P2 counts.

**Smallest safe change:** Declare P2 after P1, P3 after P2, P4 after P2, and P5 after P1 and P2. Do not merge packets or run overlapping edits in parallel.

**Verify:** The synthesized implementation plan parses with these dependencies and no packet edits a prerequisite surface before its producer completes.

### C2 — Keep measurement and policy on opposite sides of one boundary

**Recommendation:** Implement extract_layout_geometry as one render-session measurement operation with a versioned output containing viewport metrics, document scroll width, required rectangles and row data, and toggle SVG viewBox aspect. Keep all thresholds and halt codes in audit-core.ts.

**Evidence:** .claude/browser-core/scripts/render.mjs:withRenderSession already owns navigation, emulation, loading, and evaluation; sourceCommandHandlers owns render dispatch. .claude/skills/test-audit-satellite-network/scripts/audit-core.ts:checkRenderedContrast demonstrates a managed browser operation feeding audit policy.

**Smallest safe change:** Parameterize only device metrics and source on the browser operation. Call it once at 390x844 DPR 3 from check-mobile-render, then validate and evaluate its returned measurements without a second browser path.

**Verify:** bun run browser-core:test and bun run test:audit-satellite-network pass, and an invocation trace shows one extract_layout_geometry call per sampled site.

### C3 — Resolve the missing failure-code mapping before implementation

**Recommendation:** Map every policy branch to the six settled codes and use deterministic first-failure precedence.

**Evidence:** The P2 contract names header control-row count, brand/CTA overlap, toggle overlap, edge padding, and glyph aspect, but provides no dedicated codes for control-row count or toggle overlap. .claude/skills/test-audit-satellite-network/scripts/audit-core.ts:CheckResultHalt and failPerSite serialize one halt code and one failing check row.

**Smallest safe change:** Use MOBILE_HEADER_OVERLAP for brand/CTA overlap, toggle overlap, and an invalid control-row arrangement; use MOBILE_TOGGLE_OFFSCREEN for viewport-edge padding failures. Evaluate malformed or drifted evidence first, then overflow, header structure, toggle presence, toggle bounds, toggle overlap, and aspect.

**Verify:** Fixture cases trigger each of the six codes independently, each with exactly one schema-compliant failing check-mobile-render row.

### C4 — Make recorded evidence deterministic and durable after failure

**Recommendation:** Parse mobile recorded output once at the handoff boundary, reject malformed or non-finite geometry as MOBILE_LAYOUT_SAMPLE_DRIFT, and write normalized evidence before policy evaluation.

**Evidence:** .claude/skills/test-audit-satellite-network/scripts/audit-core.ts:AuditHandoff has established recorded-output inputs; checkRenderedContrast has the corresponding environment twin and drift validation. failPerSite writes failure artifacts and renames 08-audit to 08-audit.failed.event-<n>.

**Smallest safe change:** Add the handoff field and environment twin, validate the exact mobile evidence shape, write mobile-render-evidence.json inside the audit directory, and reference it by a path that remains valid relative to the containing readiness file after the directory rename. Give perSiteHandoff valid recorded mobile evidence by default, with explicit malformed and policy-failure variants.

**Verify:** bun run test:audit-satellite-network proves browser-free pass and failure cases, and the evidence path resolves from both 08-audit/deploy-readiness.json and 08-audit.failed.event-0/deploy-readiness.json.

### C5 — Treat Lighthouse identity as path plus form factor

**Recommendation:** Compare the exact ordered set of (path, form_factor) pairs and apply configured floors only to rows marked desktop.

**Evidence:** .claude/skills/test-audit-satellite-network/scripts/audit-core.ts:LighthouseRecordedOutput, checkLighthouse, and runLighthouse currently model and compare only paths, so duplicated, missing, or mislabeled form-factor rows cannot yet be distinguished.

**Smallest safe change:** Emit one explicit desktop row and one explicit mobile row per sampled path, reject missing, duplicate, reordered, or unknown form-factor entries as LIGHTHOUSE_SAMPLE_DRIFT, and filter floor evaluation to desktop rows.

**Verify:** Fixtures prove exact dual-row acceptance, duplicate or missing pair drift, a failing desktop floor, and a below-floor mobile score that does not fail the desktop policy.

### C6 — Register the operation atomically without altering existing rendering

**Recommendation:** Update every canonical operation surface in P1 as one change and leave TEXT_STYLE_EXPRESSION byte-identical.

**Evidence:** .claude/browser-core/scripts/browser-core.mjs:COMMAND_MAP, .claude/browser-core/scripts/render.mjs:sourceCommandHandlers and buildSelfCheckPayload, .claude/browser-core/SKILL.md:Canonical Operations, .claude/schemas/browser-pack.schema.yaml:ops.items.op.enum, and .claude/docs/browser-pack-authoring.md:ops independently publish the operation set. The unit suites assert separate command lists.

**Smallest safe change:** Add only extract_layout_geometry to those registries, tests, help, and self-check lists; add its own expression and normalizer beside the text-style implementation rather than editing the existing expression.

**Verify:** bun run browser-core:test, the browser-core self-check, and the browser-pack schema tests report 30 operations; the extracted pre/post bytes of TEXT_STYLE_EXPRESSION match.

### C7 — Keep declaration verification on stable framework sources

**Recommendation:** Add only the Blocking contract row and declaration-level source probes authorized by P4.

**Evidence:** .claude/workspaces/seo/blueprints/satellite-network.md:Phase Contracts already provides the skill-gate-script row shape. .claude/workflow/scripts/test-satellite-network-blueprint.ts:validateCoordinationRegistry uses stable source-presence probes. .claude/docs/framework-overview.md:Verification prohibits mutable issues/open/** as framework fixture data.

**Smallest safe change:** Declare MRV-SAT-001 at per-site-audit, probe check-mobile-render and MRV-SAT-001 in stable .claude sources, and add no phase-execution assertion or issue-state dependency.

**Verify:** bun .claude/workflow/scripts/test-satellite-network-blueprint.ts passes without reading issues/open/**.

# Recommended Direction

Carry the inherited design forward with the dependency, boundary, failure-mapping, and evidence-path corrections above. These changes make the five packets executable without widening scope.

# Simpler Alternative

An audit-local browser invocation would reduce registry edits, but reject it. It creates a second browser adapter and bypasses browser-core's tested command, emulation, and self-check surfaces.

# Checklist

- [ ] Read browser-core dispatch, render-session, self-check, and unit command-list surfaces first.
- [ ] Add explicit packet dependencies. Basis: C1
- [ ] Define one versioned, policy-free geometry boundary and one mobile invocation. Basis: C2
- [ ] Lock deterministic policy-to-code mapping and precedence. Basis: C3
- [ ] Validate, persist, and fixture recorded mobile evidence across failure renames. Basis: C4
- [ ] Compare Lighthouse samples by path and form factor; floor desktop only. Basis: C5
- [ ] Update all canonical operation registries while preserving text-style bytes. Basis: C6
- [ ] Keep blueprint verification declaration-only and independent of issue state. Basis: C7

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | How should the five packets be scheduled? | Preserve five packets with explicit dependencies | Shared files and producer-consumer relationships make parallel execution unsafe | If P2 and P3 run concurrently, audit-core or fixture edits can overwrite each other | C1 |
| F2 | Where should mobile layout policy execute? | Measure once in browser-core and decide in audit-core | Browser-core owns rendering while the audit owns thresholds and halt codes | If policy enters browser-core, shared rendering gains satellite-specific thresholds | C2 |
| F3 | How should uncovered policy branches halt? | Reuse the settled header and offscreen codes with fixed precedence | The contract permits six codes but names more than six failure branches | If mapping remains implicit, equivalent defects can emit unstable halt codes | C3 |
| F4 | How should mobile and Lighthouse recorded output be trusted? | Validate exact sample identity and preserve normalized evidence | Recorded output is an external boundary used for deterministic tests and runs | If duplicates or malformed rows pass, a network can record a false mobile verdict | C4, C5 |
| F5 | How should cross-surface contracts be published and tested? | Update canonical registries and stable declaration probes only | Existing runtime, schema, documentation, and blueprint tests already define these extension points | If a registry or probe is skipped, runtime capability and published contracts diverge | C6, C7 |

## Outside Frame

Do not create .claude/docs/operations.md, edit installed browser-core copies, change header markup or site CSS, add thresholds or an advisory tier, or make framework verification depend on mutable issue state. Keep audit-report.schema.json unchanged unless the existing required check-row fields cannot represent the result.

## Rebuttal Addendum

### Rebuttal Round 1

- **a-C1/a-F1 — adopt.** Amend b-C4/b-F4 to name both fixture handoff builders so recorded evidence remains browser-free: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:perSiteHandoff`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:canonicalPerSiteHandoff`.
- **a-C2/a-F2 — adopt.** Add the desktop-only fixture derivation to P3 because duplicated paths would trigger ordered-key drift: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:perSiteHandoff`, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:assertContrastSample`.
- **a-C3/a-F3 — adopt.** Make b-C5/b-F4's missing-form-factor rejection an explicit recorded-output boundary validator, with no legacy default: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:checkLighthouse`.
- **a-C4/a-F4 — adopt.** Correct b-C7/b-F5's probe placement to follow the existing source ownership boundary: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runNamedCheck`, `.claude/workspaces/seo/blueprints/satellite-network.md:Phase Contracts`.
- **a-C5/a-F5 — adopt.** P4 needs an independent result entry because the coordination registry is unrelated to phase contracts: `.claude/workflow/scripts/test-satellite-network-blueprint.ts:main`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts:validateCoordinationRegistry`.
- **a-C6/a-F6 — adopt.** Add dispatch registration to P2 or the new check reaches the generic pass path: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runNamedCheck`.
- **a-C7/a-F7 — adopt.** Make b-C2/b-F2 executable by carrying `mobile` through normalization and geometry-only flag mapping while preserving existing calls: `.claude/browser-core/scripts/render.mjs:normalizeRenderOptions`, `.claude/browser-core/scripts/render.mjs:flagsToOptions`.
- **a-C8/a-F8 — adopt.** Correct P1's transformation rows to the live registration pattern before dispatch: `.claude/browser-core/scripts/render.mjs:TEXT_STYLE_EXPRESSION`, `.claude/browser-core/scripts/render.mjs:sourceCommandHandlers`, `.claude/browser-core/scripts/render.mjs:flagsToTextStyleOptions`, `.claude/browser-core/scripts/render.mjs:runTextStyleCommand`.
- **a-C9/a-F8 — adopt.** These are existing canonical audit-contract surfaces, not scope expansion: `.claude/skills/test-audit-satellite-network/subroutines/validation/check-rendered-contrast.md:Halt Conditions`, `.claude/skills/test-audit-satellite-network/kit/quickref.md:Test Harness`, `.claude/docs/reference-index.md:Skills`.
- **a-C10/a-F9 — contest.** File size is not a concrete execution defect. Preserve b-C1/b-F1's five packets and keep P2's dispatch and fixture changes under one audit-suite gate: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runNamedCheck`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:perSiteHandoff`.

### Rebuttal Round 2

Slot B contests `a-C10/a-F9` and preserves `b-C1/b-F1` and `b-C10/b-F1`: keep P2 as one packet.

This is a real execution-policy fork because splitting changes packet count, dependencies, and acceptance gates, although runtime behavior remains unchanged. The split is not justified. P2 has one natural verification boundary: `package.json:test:audit-satellite-network`. Dispatch and failure serialization remain within `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runNamedCheck`, `runPerSiteStrict`, and `failPerSite`; fixture coverage remains one handoff path at `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:perSiteHandoff` and `canonicalPerSiteHandoff`.

`a-C10` identifies edit breadth but no separate runnable acceptance boundary or concrete evidence that P2 exceeds the luna-class budget. P2a/P2b would duplicate grounding and QA while both depend on the same audit-suite gate.

The final implementation plan therefore remains five packets, with P2 unsplit and its dispatch, evidence, halt-code, wrapper, skill-contract, and fixture changes accepted together after P1.

## Addendum Log

- 2026-08-24: recorded slot b's independent implementation position.
- 2026-08-24: recorded slot b's implementation rebuttal round 1.
- 2026-08-24: recorded slot b's implementation rebuttal round 2.
