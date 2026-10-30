# Worker report — package-era-gates U3 (brief-3)

Commit: 63f3bc12d3 feat(render-sites): limit homepage-design pre-pass to pooled sites (detached HEAD, 1 file, +6/-3)

## Changed files and reasons

- .claude/skills/dev-render-satellite/scripts/render-sites.ts — inside the `if (!devSource)` homepage-design pre-pass loop, `rendererVersion` is now read once at the loop top and the loop `continue`s when `!versionLt(rendererVersion, PACKAGE_MIN_RENDERER)`, before `hasHomepageDesign` is consulted (criterion 1). Loop comment updated to state the pre-pass is pooled-only (criterion 4). Pooled legs unchanged: `designVersionLt`/`DESIGN_MIN_RENDERER` halt and `resolveHomepageDesign`/`binding-repair.json` path untouched (criterion 2).

## Tests run

- `akrogon run-check --name u3-peg4 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "ignored legacy design"`
  - Printed check line: `check u3-peg4: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/package-era-gates/implementation/check-u3-peg4-1793270691897-1746961.log` — FAIL
- Diagnostic runs (bun test directly, stash vs. diff applied, with temporary instrumentation since reverted):
  - At HEAD (change stashed): fails `DESIGN_BINDING_UNRESOLVED site-1` at render-sites.ts:614 — the expected red-first state, matching the planner's recorded red in check-photo-gate-peg4-1793270508708-1622251.log.
  - With my diff: the design gate is correctly skipped for site-1 and the site renders to completion. Failure surfaces later in the success path: `HALT: LEDGER_SCHEMA_INVALID ... (root): must have required property 'operator_intents'`, thrown by `assertLedgerSchemaValid` via `updateNetworkLedger` <- `appendPhaseLog` <- `appendSiteRenderEntry` <- `renderSites` (render-sites.ts:775, the "completed" status branch).
  - Instrumented `updateNetworkLedger` caller trace confirmed the first write in the test is the successful site-1 render entry; `recordPrepassFailure` is never reached.

## Known limitations / blocking mismatch

Mismatch evidence: the test's `resetGateArtifacts` helper (photo-gate.test.ts:305-318, not editable per brief section 5) deletes `operator_intents` — a schema-required property in `schemas/ledger.schema.json` — from the fixture ledger. After that, EVERY `updateNetworkLedger` write fails `LEDGER_SCHEMA_INVALID` because `updateNetworkLedger` post-validates the mutated ledger (satellite-ledger.ts:255), and `appendPhaseLog` only appends `phase_log`, never restoring `operator_intents`. `runPhotoGate` never writes the ledger, so U1/U2 tests were unaffected; criterion 4 is the first test that calls audited `renderSites` to completion after `resetGateArtifacts`, which is why the defect surfaces only now and only on the green path.

A fix within brief scope does not exist: healing `operator_intents` in `render-sites.ts` would be unrelated normalisation of corrupt ledger state; the natural fix points are `satellite-ledger.ts` mutators / `appendPhaseLog` (not in "Owns: scripts/render-sites.ts") or the test helper (edit forbidden). Returning as mismatch for A.

## Unverified criteria

- Criterion 3 (planned test green): blocked by the ledger defect above. My gate change verified correct — site-1 rendered to completion, bypassing the legacy folder — but the site-1 summary/audit assertions, no-binding-repair assertion, and the site-2 (`DESIGN_BINDING_UNRESOLVED` + repair file) and site-3 (`DESIGN_VERSION_UNSUPPORTED`) legs never execute. Pooled legs do not touch the ledger (the design pre-pass has no `recordPrepassFailure` wrapper; halts propagate directly to `renderHaltOf`), so they are expected green once site-1's ledger write is unblocked.
