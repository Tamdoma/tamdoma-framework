# Position

The five packets carry the right decisions. They are not executable as written: three name surfaces the executor must touch but the checklist does not authorize, two describe a before-shape the live file does not have, and one packet's acceptance clause contradicts what its own checklist produces. Every claim below is an amendment to a packet, not a reopening of a decision.

### C1 — P2 as written makes every existing fixture case launch Chrome

- Recommendation: P2's checklist gains a `perSiteHandoff` row wiring `mobile_layout_recorded_output` for every per-site fixture case.
- Evidence: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:perSiteHandoff` sets `lighthouse_recorded_output`, `contrast_recorded_output`, and `exiftool_recorded_output` and nothing else; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:loadContrastPages` falls back to `liveContrastEvidence` whenever the recorded path is absent, which is the pattern D8 twins.
- Smallest safe change: one checklist row adding a `writeMobileLayoutFixture` twin of `writeContrastFixture` inside `perSiteHandoff`, plus the `canonicalPerSiteHandoff` mirror row.
- Verify: `bun run test:audit-satellite-network` completes with no Chrome process, which is P2's own acceptance clause 2.

### C2 — P3 breaks every contrast fixture through a coupling it does not name

- Recommendation: P3's checklist gains an explicit `perSiteHandoff` row keeping the contrast sample derivation one-row-per-slug after Lighthouse rows double.
- Evidence: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:perSiteHandoff` derives `samplePaths` from the Lighthouse fixture's `pages[].path` and feeds it straight into `writeContrastFixture`; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:assertContrastSample` compares a joined key list and halts `CONTRAST_SAMPLE_DRIFT` on any difference.
- Smallest safe change: derive `samplePaths` from the desktop form-factor rows only, as one named checklist row.
- Verify: `bun run test:audit-satellite-network` — the existing contrast cases stay green after P3.

### C3 — `form_factor` needs a boundary validator, not a backfill decision

- Recommendation: answer R3 by adding a validator; neither backfill-only nor default-only is safe.
- Evidence: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:checkLighthouse` reads recorded output through a bare `readJson<LighthouseRecordedOutput>` cast with no shape check, unlike `contrastRecordedOutput`, which validates every page before use.
- Smallest safe change: a `validLighthouseRecordedPage` guard halting `LIGHTHOUSE_SAMPLE_DRIFT` on a missing `form_factor`, plus fixture backfill. A defaulted `form_factor` silently groups legacy rows as desktop and the per-form-factor join then compares a half-empty sample against a full one.
- Verify: `bun run test:audit-satellite-network` with one fixture whose recorded page omits `form_factor`; expect a halt, not a pass.

### C4 — P4's probe target does not exist and cannot be made to exist by P2

- Recommendation: P4 probes `audit-core.ts` for `check-mobile-render` and probes `satellite-network.md` for `MRV-SAT-001`, not both strings in one file.
- Evidence: `DCC-SAT-001` occurs exactly once in the tree, in `.claude/workspaces/seo/blueprints/satellite-network.md:158`, and nowhere in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`; the precedent P4 cites therefore keeps contract codes out of check source. P2's halt-code row lists only the six `MOBILE_*` codes.
- Smallest safe change: split the assertion across the two files in P4's checklist.
- Verify: `bun run test:satellite-network-blueprint` passes with the new row declared and no `MRV-SAT-001` string added to `audit-core.ts`.

### C5 — P4 points the assertion at the wrong function

- Recommendation: P4 adds a standalone `Result`-returning validator pushed into `main`'s `results` array, not a branch of `validateCoordinationRegistry`.
- Evidence: `.claude/workflow/scripts/test-satellite-network-blueprint.ts:validateCoordinationRegistry` filters rows of `parseRegistryRows()` and returns `true` (unhonored) for every row past 9; that registry is not the blueprint's Phase Contracts table, so a new branch there asserts about a row that does not exist. The `results` array at the same file's `main` is where an independent check attaches.
- Smallest safe change: name the new function and its `results` entry in P4's checklist.
- Verify: `bun run test:satellite-network-blueprint` prints a PASS line for the new named check.

### C6 — P2 never registers the check in the dispatch, so the emitted row is generic

- Recommendation: P2's checklist gains an explicit `runNamedCheck` row.
- Evidence: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:runNamedCheck` returns `genericCheckResult(checkId)` for any id it does not match, producing `status: 'pass'`, `details: 'Check passed deterministically.'`, and `evidence_paths: []`. Appending to `perSiteCheckIds` alone yields exactly that row, which defeats D11's evidence reference.
- Smallest safe change: one row adding `if (checkId === 'check-mobile-render') return checkMobileRender(siteRoot, handoff, config);` beside the `check-rendered-contrast` line.
- Verify: `bun run test:audit-satellite-network` asserts the twelfth row's `evidence_paths` contains `mobile-render-evidence.json`.

### C7 — P1's `--mobile` flag has no plumbing anywhere in the engine

- Recommendation: P1's checklist names the option plumbing, not just the signature.
- Evidence: `.claude/browser-core/scripts/render.mjs` hardcodes `mobile: false` in both `Emulation.setDeviceMetricsOverride` calls (lines 805 and 962), and `.claude/browser-core/scripts/render.mjs:flagsToOptions` maps `width`, `height`, `dpr`, `format`, `quality`, `full-page`, `channel`, and `output` only. There is no `mobile` or `hasTouch` option on any normalizer.
- Smallest safe change: rows adding `mobile` to `normalizeRenderOptions`, a `--mobile` case in the geometry flag mapper, and `mobile: true` on the new operation's metrics override, leaving the two existing call sites byte-unchanged.
- Verify: `cd .claude/browser-core && node --test --test-concurrency=1 "tests/unit/**/*.test.mjs"` stays green and the contrast path still emits `mobile: false`.

### C8 — P1's stated before-shape does not match the file

- Recommendation: restate P1's transformation against the live shapes before dispatch.
- Evidence: `.claude/browser-core/scripts/render.mjs:849` declares `TEXT_STYLE_EXPRESSION` as a module-private `const`, not an export; dispatch is `sourceCommandHandlers`, a `ReadonlyMap` of `[name, handler]` pairs; and each operation additionally owns a `flagsTo*Options` mapper and a `run*Command` handler. P1 describes "one exported expression constant plus one `['<op>', runner]` dispatch entry".
- Smallest safe change: correct the before/after shape text and add the two missing rows (`flagsToGeometryOptions`, `runGeometryCommand`).
- Verify: `node .claude/browser-core/scripts/browser-core.mjs --self-check` lists the operation and the new CLI path returns geometry JSON on a fixture file.

### C9 — Three declared-surface paths are outside the executor's edit authority

- Recommendation: add the missing paths to P2 and P5 before dispatch.
- Evidence: all eleven checks own a `.claude/skills/test-audit-satellite-network/subroutines/validation/<check-id>.md` contract, and `.claude/docs/reference-index.md:236-237` carries index rows for them; `.claude/docs/reference-index.md:235` describes `kit/quickref.md` as covering "executable halt-code coverage". P2 names only `SKILL.md` and P5 names only the wrapper row.
- Smallest safe change: `subroutines/validation/check-mobile-render.md` as a P2 row; its index row and the `kit/quickref.md` halt-code rows as P5 rows.
- Verify: `bun run docs:audit-drift` green, and the subroutine directory holds twelve check contracts.

### C10 — P2 is over-cut for the shipped implementer tier

- Recommendation: split P2 at its verification boundary into two packets that both gate on the audit suite.
- Evidence: P2 carries nine checklist rows spanning a two-stage six-invariant check body, five named constants, a determinism input with an env twin and a boundary validator, six halt codes, evidence emission, a new wrapper, a SKILL.md contract, and a full halt-code fixture matrix; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` is 1339 lines and `test/run-fixtures.ts` is 1440.
- Smallest safe change: P2a = the check body, dispatch registration, constants, wrapper, `SKILL.md`, plus pass and stage-one halt fixtures. P2b = `mobile_layout_recorded_output` with its validator, the remaining halt-code fixtures, and the eleven-to-twelve count expectation. `after: P2a`.
- Verify: `bun run test:audit-satellite-network` green at the end of each packet.

# Recommended Direction

Keep all five decisions and all five packets. Amend P1, P2, P3, P4, and P5 for the ten defects above, and re-cut P2 into P2a/P2b, before any implementer child is dispatched.

# Simpler Alternative

Dispatch as written and let the executor repair the gaps. Rejected: C1, C2, C6, and C9 are silent — the suite goes green with a generic check row, or the executor hits an unauthorized path and cannot legally proceed. Those are not failures a literal executor reports as such.

# Checklist

- Read `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runNamedCheck`, `checkRenderedContrast`, `loadContrastPages`, `assertContrastSample`, `checkLighthouse`, `genericCheckResult`.
- Read `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` `perSiteHandoff`, `canonicalPerSiteHandoff`, `writeContrastFixture`.
- Read `.claude/browser-core/scripts/render.mjs` `TEXT_STYLE_EXPRESSION`, `sourceCommandHandlers`, `flagsToTextStyleOptions`, `buildSelfCheckPayload`.
- Read `.claude/workflow/scripts/test-satellite-network-blueprint.ts` `validateCoordinationRegistry`, `main`.
- Amend P2 with `runNamedCheck`, `perSiteHandoff`, and the subroutine contract path. Basis: C1, C6, C9.
- Amend P3 with the `samplePaths` derivation row and the recorded-output validator. Basis: C2, C3.
- Amend P4 with the split probe and the standalone validator function. Basis: C4, C5.
- Amend P1 with the `mobile` option plumbing and the corrected before/after shape. Basis: C7, C8.
- Amend P5 with the subroutine index row and the quickref halt rows. Basis: C9.
- Re-cut P2 into P2a and P2b. Basis: C10.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Whether P2's fixtures are browser-free as its acceptance claims | No — wire `mobile_layout_recorded_output` through `perSiteHandoff` as a named row | The live fallback fires whenever the recorded path is absent, and no fixture sets it | If left as written, every per-site fixture case launches Chrome and P2's acceptance clause 2 passes only because nobody checks for the process | C1 |
| F2 | Who owns the Lighthouse-to-contrast fixture coupling | P3, as an explicit `samplePaths` derivation row | `perSiteHandoff` feeds Lighthouse page paths into the contrast fixture writer | If unnamed, doubling Lighthouse rows halts every contrast fixture on `CONTRAST_SAMPLE_DRIFT` and the executor debugs a coupling the packet never mentioned | C2 |
| F3 | R3's backfill-versus-default question | Neither — add a boundary validator and backfill | Recorded Lighthouse output is an unvalidated cast today | If defaulted, legacy rows group as desktop and the per-form-factor join compares a half sample against a full one without halting | C3 |
| F4 | Where P4's declaration probe asserts | Split: `check-mobile-render` in `audit-core.ts`, `MRV-SAT-001` in the blueprint | The `DCC-SAT-001` precedent keeps contract codes out of check source | If both strings are probed in `audit-core.ts`, the assertion never passes or P2 must emit an undeclared code | C4 |
| F5 | Which function carries P4's assertion | A standalone `Result` validator in the `results` array | `validateCoordinationRegistry` walks a different registry and marks unknown rows unhonored | If added as a branch there, the blueprint test fails on a row the registry does not define | C5 |
| F6 | Whether appending to `perSiteCheckIds` is enough to emit the check | No — register it in `runNamedCheck` too | Unmatched ids fall through to `genericCheckResult` | If unregistered, the twelfth row reports a deterministic pass with no evidence path and the gate never fires | C6 |
| F7 | Whether `--mobile` is a signature detail or new plumbing | New plumbing across the normalizer, flag mapper, and metrics override | `mobile: false` is hardcoded at both call sites and no option carries it | If treated as a signature detail, the operation emulates a narrow desktop viewport and D10's mobile pass is not what runs | C7, C8 |
| F8 | Whether the declared-surface set is complete | No — add the subroutine contract, its index row, and the quickref halt rows | All eleven checks own those surfaces today | If unnamed, the executor either skips them and leaves the skill inconsistent or edits an unauthorized path and fails the scope check | C9 |
| F9 | Whether P2 ships as one packet | Split into P2a and P2b at the suite boundary | P2 spans a six-invariant check, a determinism input, six halt codes, a wrapper, a contract, and a full fixture matrix | If shipped whole, budget exhaustion forces a mid-packet re-cut with partial edits already in the worktree | C10 |

## Outside Frame

R1's integration-suite failure is unchanged by this position; P1 gating on the unit suite stays correct. R2 is a consequence of D5 and D6 and needs no amendment.

## Rebuttal Addendum

### Rebuttal Round 1

No `alignment` artifact reached this packet, so this round answers slot B's table in full.

**b-F1 — adopt, narrowed.** The gap is one packet, not five. `implementation/plan.md` already declares `after: P1` on P2, `after: P2` on P4, and `after: P1, P2` on P5; only P3 carries no `after:` line. Contest the enforcement reading: `after:` declares that a packet consumes an earlier packet's output (`authoring-reference.md` `## Authored Acceptance`), not a mutual exclusion over shared files, so "do not run overlapping edits in parallel" is not what the metadata buys. The concrete ordering P3 needs is the `perSiteHandoff` coupling in a-C2, and under a-C10's re-cut it resolves to `after: P2b`. Amends a-C10, no change to a-C2.

**b-F2 — adopt, no change to a-C7 or a-C8.** The measure-in-browser-core, decide-in-audit-core boundary is what a-C7 and a-C8 assume. b-C2's "parameterize only device metrics and source" is exactly the plumbing a-C7 shows is absent: `mobile` is not a parameter of `normalizeRenderOptions` or `flagsToOptions` and is hardcoded `false` at `.claude/browser-core/scripts/render.mjs:805` and `:962`, so b-C2 cannot be executed until a-C7's rows exist.

**b-F3 — adopt in full; concedes a gap in my position.** I checked the six halt codes against P2's checklist and not against the invariant count, and B is right that D10's five invariants plus toggle resolution produce more branches than named codes: header control-row count and toggle-involving overlap have no dedicated code. Adopt b-C3's mapping — `MOBILE_HEADER_OVERLAP` for brand/CTA overlap, toggle overlap, and an invalid control-row count; `MOBILE_TOGGLE_OFFSCREEN` for edge padding — and its first-failure precedence, which matches D6's two-stage order. New claim id not opened; this attaches to a-C10's P2a as a checklist row.

**b-F4 — adopt in full; confirmed against live code.** `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:failPerSite` calls `renameSync(siteAuditDir, failedDir)` at line 446, so an evidence path recorded before the halt is stale in the failure readiness file. I missed this. b-C4's "give `perSiteHandoff` valid recorded mobile evidence by default" is a-C1 reached independently, which raises confidence in both. b-C5 and a-C3 converge on the same fix; a-C3 supplies the mechanism B's claim needs — `readJson<LighthouseRecordedOutput>` at `:748` is an unchecked cast, so exact (path, form_factor) identity has to be asserted by a new validator, not by the type.

**b-F5 — adopt the substance, contest two specifics.** First, both b-C2 and b-C6 verify through `bun run browser-core:test`, which is `cd .claude/browser-core && npm test` (`package.json:25`) and is red today on the pre-existing integration parity assertion recorded as R1. Use P1's unit-suite command instead; a Verify that cannot pass is not a gate. Second, retain a-C5: b-C7 cites `.claude/workflow/scripts/test-satellite-network-blueprint.ts:validateCoordinationRegistry` as the probe pattern, which carries P4's own error forward — that function filters a nine-row registry and marks every unknown row unhonored, so the assertion belongs in a standalone `Result` validator. Third, new evidence narrowing b-C6's "every canonical operation surface": two further published surfaces exist and must **not** be touched. `.claude/hooks/infrastructure/pack-manifest-shared.ts:CANONICAL_BROWSER_OPS` lists 28 ops and omits `extract_text_style_evidence`, and `.claude/skills/_shared/subroutines/connectors/browser-automation.md` publishes the same set under `checkConnectorDocMatchesAdapter` (`.claude/hooks/infrastructure/pack-registry.ts:340`), which requires exact equality in both directions. The managed-render evidence operation is deliberately absent from both while present in the pack schema enum (`.claude/schemas/browser-pack.schema.yaml:124`) and the authoring doc (`.claude/docs/browser-pack-authoring.md:70`). P1's eight surfaces are therefore exactly right, and adding the ninth and tenth would break `bun run hooks:selftest`. Consequence for a-C9 and P5: the index's "29 operations" describes the schema enum, not the 28-entry `CANONICAL_BROWSER_OPS`, so P5's 29→30 edit must be verified against the enum.

**Retained without change:** a-C6 (the `runNamedCheck` dispatch registration) and a-C4 (P4's probe target split). Neither appears anywhere in slot B's table, and both remain silent failures.

### Rebuttal Round 2

Fork a-F9 — split P2 into P2a/P2b, or keep P2 whole.

**I withdraw a-F9 and concede the fork to keeping P2 as one packet.** My round-1 argument rested on line counts and checklist-row counts, and slot B's objection that file size is not an execution defect is correct as far as it goes. The decisive reason is different from either side's and it defeats my own proposal: the split I named cuts finer than the verification grain, which `authoring-reference.md` `## Execution Packet Granularity` rule 4 calls a defect equal to under-chunking.

The evidence is a single assertion. `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:574` asserts `readiness.checks.length === 11` in the pass case, and it is the only per-site check-count assertion in the skill (the `=== 1` at `:603` is the failure-row case and is unaffected). The moment `check-mobile-render` enters `perSiteCheckIds` and is registered in `runNamedCheck`, that assertion fails and every per-site pass case additionally runs the new check with no recorded output — live Chrome or a halt, per a-C1. So P2a as I proposed it cannot leave `bun run test:audit-satellite-network` green, which means it cannot be called done, which means it is not a packet. Registration, the count move to 12, and the fixture wiring are one atomic unit against one gate. There is no second command that proves a subset.

**Considered and rejected: the inverted cut.** A genuinely two-gate split exists in the other order — a first packet adding `mobile_layout_recorded_output`, its boundary validator, and the `perSiteHandoff` fixture writer while the check stays unregistered, leaving the suite green at 11 checks; then a second packet registering the check and moving the count to 12. Both halves would pass a real gate. Reject it anyway: the first packet ships inert code, it re-pays the ~10-20 turn grounding overhead a second time, and it adds a QA cycle without adding safety, which is rule 4's over-chunking failure in the opposite direction.

**What this does not change.** Every amendment from round 1 stands and all of them land inside the single P2: a-C1 (fixture recorded output), a-C6 (the `runNamedCheck` registration), b-C3's halt-code mapping and precedence, and b-C4's evidence path surviving the `renameSync` at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:446`. They make P2 larger, not smaller, which is the honest reading of the disagreement: P2's problem was always under-specification, never size. If the packet exhausts its executor's budget at dispatch, granularity rule 3's re-cut is the remedy — a re-cut is a dispatch-time response to a measured overrun, not an authored boundary invented where no gate exists.

No other fork was frozen, and a-F1 through a-F8 carry into synthesis unchanged.
