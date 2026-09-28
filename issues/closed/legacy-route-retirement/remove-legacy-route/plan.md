# Plan: remove-legacy-route

Direct synthesis (debate off, no positions/rebuttals). Dependency
`repair-shutdown-deploy` is merged. Credentials: none named by brief or
design, no env check needed.

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/README.md`
- `learnings/LESSONS.md` (notably 2026-09-27 grep self-match,
  2026-09-26 surgical checksum, 2026-09-13 leaf artifacts in authoritative
  checkout, 2026-09-12 routed-subroutine manifest replacement)
- This leaf: `issues/open/legacy-route-retirement/remove-legacy-route/brief.md`,
  `design.md`

## Decisions

- D1: `run-fixture-network.ts` is rewritten, not deleted. Its network-stage
  executors are shared v2 test infrastructure imported by
  `write-satellite-content/test/prepare-briefs-live-plan.test.ts` and
  `dev-render-satellite/test/fixture-ctx.ts`. The v1-only steps go.
- D2: `orchestrator-wrapper.ts` keeps the image-bootstrap, content-weave and
  ia resolvers plus the CLI (pinned by `test-satellite-network-paths.ts` and
  `satellite-config-gate.test.ts`, which are not in scope for removal).
  Deleted: phase handling (`loadPhaseInputMap`, `resolvePhaseInputPath`,
  `phaseInputPaths`, `decidePhaseRun`, `PHASE_COMPLETION_SITE_STATE`),
  the Astro resolver (`buildDevBuildAstroHandoffInputs`,
  `resolveDevBuildAstroHandoffInputs`, CLI command, usage string), the
  wrapper class, `StatusDebouncer` and `readNetworkConcurrencyCap` (zero
  non-test callers; their tests are v1 cases), and `phase-input-map.json`.
- D3: The shutdown keep-set (criterion 4) is exactly: the 0.3.0 branch of
  `ledgerBuildContract` plus `LEGACY_BUILD_PHASE`, the legacy branch of
  `readRecordedOutputHash`, `assertBuildFresh`, `BUILD_SUMMARY_PATH` /
  `BUILD_REPORT_PATH`, the `0.3.0` ledger type union member and schema, and
  the checked-in 0.3.0 shutdown fixtures. Zero code change inside the
  keep-set; hits there are classified as keep-set in the report.
- D4: Criterion 5's "no code path knows the v1 blueprint, its phase ids or
  its skill names" governs build, resume, rebuild and update routes. The
  keep-set matches historical `phase_log` entries only; that is not
  offering the route.
- D5: Approve (`admin-satellite-approve/scripts/resolve-gate.ts`) refuses a
  0.3.0 ledger with an explicit halt (design: its 0.3.0 branch is reduced
  to what criterion 4 needs, which is nothing). Reject keeps its 0.3.0
  site-halt semantics (not in the design's reduction list; frozen live
  networks have no open gate so it cannot act on them). Both get
  `legacy` wording replaced with `0.3.0` / `frozen`.
- D6: `write-satellite-content` loses 10 subroutines:
  `phases/per-site`, `phases/dry-run-feasibility`,
  `validation/preflight`, `validation/post-weave`,
  `validation/anchor-text-probe`, `validation/banned-word-paragraph-scan`,
  `finalize/link-plan-injection`, `finalize/dilutor-injection`,
  `prep/persona-prompt-fragment`, `prep/banned-word-system-prompt`.
  None is referenced by `phases/prep|finalize|verify` or by
  `write-satellite-batch` (batch carries only unit and repair
  subroutines). Kept: all scripts, `targeted/*`, `units/*`.
- D7: `write-satellite-content` routes become `default: []` plus
  `prep` / `finalize` / `verify` (`default: []` has precedent in
  `test-audit-journey-strategy`; the schema requires `default` when
  `subroutines/` exists). Mode enums are trimmed to
  `[prep, finalize, verify]` in SKILL.md and in `prep.md`, `finalize.md`,
  `verify.md` (routed subroutine manifests replace the skill manifest, so
  trimming SKILL.md alone would not refuse). Legacy modes then fail
  handoff-schema enum validation; that failure is the criterion-5
  content-generation refusal.
- D8: Audit refuses non-renderer ledgers (`auditContract` halts; frozen
  networks are not audited again). Removed: the 2.0.0 `buildPayload`
  return, the `requiredInputPaths` alternative, `2.0.0` from
  `payloadSchemaVersions` plus message, `designSystemSlug` (sole caller
  was the legacy return), the `readContrastTokenModel` legacy branch,
  `parseLegacyContrastTokens`, the `repairLegacyCarrierClasses` re-export,
  and the `2.0.0` / `anonymizer_summary_hash` parts of
  `per-site-comparison-payload.schema.json`. The network comparison doc
  stays at its own `2.0.0`. In `_shared/schemas/semantic-carrier-contract.ts`
  only the two now-callerless functions go
  (`repairLegacyCarrierClasses`, `isSemanticCarrierToken`); the
  `SEMANTIC_*` constants stay (used by token generation, colour
  allowlist, contrast core).
- D9: `site-fixture.ts` `createFixture` emits the same on-disk 0.3.0
  fixture without running the anonymizer: static summary/report via the
  `paths.ts` constants, the phase_log entry via imported
  `LEGACY_BUILD_PHASE`, `output_dist_hash` via `treeHash` of the staged
  dist. No criterion-3 literal may appear in the helper. This keeps
  `deploy-core.test.ts` (including the 0.3.0/0.4.0 schema-version loop)
  and `renderer-deploy-contract.test.ts` green.
- D10: Criterion-3 bare-word search excludes the frozen renderer bundle
  `dev-render-satellite/renderers/1.0.0/render.js` (vendored js-yaml
  `legacy` option bytes; the bundle is frozen and regeneration preserves
  them). The report states the exclusion and shows the excluded file's
  hits are only those bytes. Every other non-allowed hit is eliminated,
  including unrelated-vocabulary prose (reworded, meaning preserved).
- D11: Keep-set pins in tests avoid the literals instead of naming them:
  `build-record.test.ts` asserts not-`renderer` rather than the
  `legacy-anonymizer` string; `purchase-approval.test.ts` becomes a
  0.3.0-refusal test; `renderer-deploy-contract.test.ts` and
  `run-render-sites.test.ts` use the `paths.ts` constants.
- D12: The `LINK_PLAN_EVIDENCE_PATHS` entry naming
  `dev-anonymize-dom/test/run-legacy-scoped-style.ts` is removed. It is a
  stale doc string, not code the shutdown fixtures exercise, and no test
  pins `evidence_paths` content.
- D13: Dormant wiring stays: `design-create-design-system`
  `verification-gates.json` phase `per-site-design-system` and its two
  test pins, plus kept `per-site-*` step labels in the rewritten fixture
  runner (except `per-site-build`, renamed because it is a search term).
  These name no route and offer no entry point; `per-site-design-system`
  is not a criterion-3 term. Recorded as an open limitation.
- D14: `test-satellite-network-blueprint.ts` stays as the v2 validator:
  v1 validators removed, route-agnostic validators kept (D-section
  checklist names each), `validateCheckpointBehavior` rewritten to
  approve-refuses-0.3.0 plus reject-halts, `validateLifecycleIsolation`
  re-pointed at `expectedPhasesV2`, row-4 probe drops the debounce half.
  The runbook sentences pinned by rows 7 and 8
  (`dev-cf-domain-purchase` + `sequential`;
  `admin-bootstrap-operator-ds` + `idempotent no-op`) and the README
  `Per-Site Folder Ownership` section pinned by
  `orchestrator-wrapper.test.ts` are preserved verbatim in meaning.
- D15: Negative tests live with their owners: republish refusal in
  `hooks/tests/republish.test.ts` (0.3.0 fixture flipped to refusal plus
  a 0.4.0 success case, driven through the existing CLI helper);
  drip `--apply` refusal in `write-satellite-publish-cadence/test/run-fixture.ts`;
  blueprint-unknown / phase-unknown / resume-offers-no-force-reset in the
  rewritten `v2-resume.test.ts`; legacy-mode refusal by flipping the
  `batch-admission.test.ts` admit cases to `enforce()` refusal. Drip
  dry-run read path on 0.3.0 is unchanged; only `--apply` mutation
  refuses.
- D16: Checksums and generated docs are the last writes before commit:
  surgical `checksums.json` refresh for touched/deleted hooks files via
  the exported `generateChecksum`, and
  `context-loading-coverage.md` regenerated by running
  `hooks:verify-libraries`. No full checksum regen on this base.

## Needed interfaces

- Keep-set (unchanged signatures): `ledgerBuildContract`,
  `LEGACY_BUILD_PHASE`, `SITE_RENDER_PHASE`, `readRecordedOutputHash`,
  `assertBuildFresh`, `runPreflight`, `BUILD_SUMMARY_PATH`,
  `BUILD_REPORT_PATH`, `LedgerSchemaVersion`, `ledger.schema.json`.
- New refusals: republish reuses `SATELLITE_REPUBLISH_REFUSED` with a
  frozen-0.3.0 detail; drip `--apply`, approve and audit halt with
  dedicated codes following each file's existing halt style, naming the
  0.3.0 ledger; content legacy modes fail handoff-schema enum
  validation; blueprint `satellite-network` resolves to the existing
  `BLUEPRINT_UNAVAILABLE` path with the identical message as any missing
  manifest (no new code; the manifest deletion does it).
- `enter-blueprint.ts` / `enterBlueprintChecked` is the direct-entry
  vehicle for the blueprint-unknown negative test.
- Preserved exports of the rewritten fixture runner: `NETWORK_ID`,
  `REPO`, `seedRun`, `trap`, `buildSteps`, `executeSteps`,
  `execNetworkInit`, `execProviderBuild`, `execPoolBuild`,
  `execNetworkPlan`, `execWeaveCopy`, `Ctx`, `FixtureStep`.

## Ordered checklist

### C1 deletions

- [ ] C1.1 Delete `.claude/skills/dev-anonymize-dom/`.
- [ ] C1.2 Delete `.claude/workspaces/seo/blueprints/satellite-network.md`.
- [ ] C1.3 Delete `.claude/workspaces/seo/satellite-network/phase-input-map.json`.
- [ ] C1.4 Delete `.claude/skills/admin-satellite-resume/scripts/force-reset.ts`.
- [ ] C1.5 Delete the 10 content subroutines in D6.
- [ ] C1.6 Delete `.claude/hooks/tests/force-reset.test.ts`.
- [ ] C1.7 Delete
  `.claude/skills/dev-cf-pages-deploy/test/anonymize-deploy-contract.test.ts`
  (replaced by the checked-in 0.3.0 shutdown fixture).
- [ ] C1.8 Delete
  `.claude/workspaces/seo/satellite-network/test/fixtures/satellite-network-blueprint-handoff.json`
  (sole reader is the removed `validateHandoff`).
- [ ] C1.9 Delete
  `.claude/workspaces/seo/satellite-network/test/fixture-network/control/anonymizer-network-config.json`
  and any recorded `anonymizer.*` / `07-build/anonymizer.log` bytes under
  `test/fixture-network/sites/` (check each site dir; recorded `dist/`
  stays).
- [ ] C1.10 `package.json`: remove `test:legacy-scoped-style` script and
  its `framework:verify:core` entry. Keep `test:satellite-fixture-network`.

### C1 edits: wrapper, resume, audit, content

- [ ] C1.11 `satellite-network/scripts/orchestrator-wrapper.ts`: apply D2.
  CLI keeps three commands; usage string drops the Astro command.
- [ ] C1.12 `admin-satellite-resume/SKILL.md`: drop `--from-phase` input,
  force-reset description and process steps, reset Must-Not line;
  reword step 7 to regenerate STATUS through
  `cast-satellite-status-report` (the wrapper class is gone).
- [ ] C1.13 `test-audit-satellite-network/scripts/audit-core.ts`: apply
  D8 (refusal + branch removal). `contrast-core.ts`: delete
  `parseLegacyContrastTokens` (collapse the strict path) and the
  re-export; drop the two legacy comments.
- [ ] C1.14 `_shared/schemas/semantic-carrier-contract.ts`: delete
  `repairLegacyCarrierClasses` and `isSemanticCarrierToken` (caller
  audit: zero remaining callers after C1.1/C1.13).
- [ ] C1.15 `test-audit-satellite-network/data/per-site-comparison-payload.schema.json`:
  drop `2.0.0` from the enum, drop `anonymizer_summary_hash`, drop the
  2.0.0 `allOf` branch and the now-vacuous `not required` clauses.
- [ ] C1.16 `test-audit-satellite-network/SKILL.md:48-49` and the two
  validation subroutines `:27`: renderer-only inputs
  (`build-record.json`; no `anonymizer-summary.json` alternative).
- [ ] C1.17 `write-satellite-content/SKILL.md`: trim description, mode
  enum (`:22`), variants block, routes (`:79`, D7), the 10 catalog rows
  (`:117` region), the mode-dispatch paragraph (`:131` region), Startup
  `output_dir` wording, the `CROSS_LINKS_NOT_SUPPORTED_V1` preflight
  contract line, and the `dry-run-report.json` Outputs line.
- [ ] C1.18 `write-satellite-content/subroutines/phases/{prep,finalize,verify}.md`:
  trim mode enums to `[prep, finalize, verify]`.
- [ ] C1.19 `write-satellite-content/kit/quickref.md:7`: remove the
  legacy per-site line with the route deletion.

### C1 edits: runbook, README, v2 manifest, kept skills

- [ ] C1.20 `satellite-network/runbook.md`: rewrite Entry and
  Prerequisites to the v2 route; delete the v1 Phase Reference table,
  v1 Failure Modes rows, Resume And Force Reset (replace with
  halted-only resume, no `--from-phase`), Legacy Old-Contract Rebuild,
  Partial Deploy Recovery, and Idempotency sections; reword Status
  Refresh to drop the wrapper-debounce sentence while keeping the
  `admin-bootstrap-operator-ds` / `idempotent no-op` sentences (pinned
  by coordination-registry row 8); keep Domain Purchase with
  `dev-cf-domain-purchase` + `sequential` (row 7); keep Commands table
  with the resume row reworded to halted-only; rewrite the v2 section's
  frozen-network paragraph (no "stay on v1" path; frozen networks take
  only shutdown); reword Fixture Replay (no Stage A/B Astro builder).
- [ ] C1.21 `satellite-network/README.md`: rewrite `:46` (no init writes
  0.3.0 anymore) and `:119` (`anonymized DOM`); keep `:160` only if it
  describes no legacy-route sentence (it describes domain purchase;
  keep the non-legacy wording, drop any legacy-route clause); preserve
  `Per-Site Folder Ownership` content (pinned by test).
- [ ] C1.22 `blueprints/satellite-network-v2.md:110` Verification
  section: the runner validates only this manifest now.
- [ ] C1.23 `arch-discover-page-schema/process.md`: delete Downstream
  Contract 2 (`dev-anonymize-dom`); trim contract 3's `0.3.0` legacy
  sentence to the renderer-only rule.
- [ ] C1.24 `dev-build-astro/subroutines/phases/whole-skill-default.md:257`:
  delete the `satellite-network` scope / `scopedStyleStrategy` sentence
  (sole wiring; no schema, kit template, or surviving test pins it).
- [ ] C1.25 `write-satellite-publish-cadence/SKILL.md:65`: replace the
  0.3.0 `--apply` drip-patch sentence with the refusal rule.
- [ ] C1.26 Caller audit for criterion 2 (evidence for the report):
  `dev-build-astro` in `landing-pages/blueprints/advertising-landing-page.md`,
  `website/blueprints/{ecommerce,local-business,national-brand,technical-seo-fix}.md`;
  `write-network-link-plan` schemas read by
  `arch-plan-satellite-network/scripts/link-allocator.ts:115`;
  `design-bootstrap-image-slots` imported by
  `dev-render-satellite/scripts/site-dist.ts:19`. No legacy-route text
  found in `write-network-link-plan` or
  `design-bootstrap-image-slots`; the one dev-build-astro sentence goes
  in C1.24.

### C2/C3 search-term sweep (criterion-3 terms, ordered by file)

- [ ] C3.1 `admin-satellite-network-decommission/scripts/link-resolution.ts:41`:
  remove the evidence-path entry (D12).
- [ ] C3.2 `dev-cf-pages-deploy/subroutines/validation/preflight.md:86`:
  reword to the frozen-baseline rule without the
  `per-site-dom-anonymize` literal (keep-set code keeps it).
- [ ] C3.3 `hooks/scripts/scan-section-shape-alignment.ts:96` + test
  `blueprintRows()`: drop the v1 manifest entry (the scanner reads the
  file; v2 has no section-shape row). Update any blueprint-count
  assertion in the test.
- [ ] C3.4 `meta-create-blueprint/SKILL.md:201,210`: repoint the pure-manifest
  example at `satellite-network-v2.md`.
- [ ] C3.5 `test-audit-design-impeccable/test/run-fixtures.ts:275`: drop
  the seo blueprint smoke entry (reader breaks on the deleted file; v2
  uses no impeccable-audit phases). Check for a smoke-count assertion.
- [ ] C3.6 `backlink-portfolio-audit.md:109,259`: reword `legacy`
  (unrelated benchmark vocabulary; meaning preserved).
- [ ] C3.7 `data-led-pr-campaign/.../research-bundle.md:19`: reword
  `anonymized` (unrelated privacy vocabulary; meaning preserved).
- [ ] C3.8 `dev-render-satellite/SKILL.md:59,126` and
  `scripts/render-sites.ts:118`: reword `legacy` (no route meaning).
- [ ] C3.9 `cast-satellite-status-report/scripts/gather-network-state.ts:159`
  + `test/run-fixtures.ts:397-398`: `legacy-contract` / `legacyHtml` /
  `LEGACY_NETWORK_NO_REVIEW` become `0.3.0` / `frozen` wording;
  behavior unchanged.
- [ ] C3.10 `arch-differentiate-satellite-anatomy/SKILL.md:114`: reword
  `legacy sitemap` per its local meaning (check the surrounding list).
- [ ] C3.11 `admin-satellite-network-decommission/SKILL.md:7,38` +
  `test/run-fixtures.ts:164,320`: reword `legacy CF Pages` (hosting
  vocabulary, not the route); behavior unchanged.
- [ ] C3.12 `admin-satellite-reject/SKILL.md:8,38` +
  `scripts/resolve-gate.ts:33`: `legacy behavior` becomes `0.3.0`
  behavior; branch unchanged (D5).
- [ ] C3.13 `admin-satellite-discard/test/fixture.ts` +
  `reject-branch.test.ts`: rename `legacyLedger` to `frozenLedger`,
  reword comments; 0.3.0 behavior unchanged.
- [ ] C3.14 `admin-satellite-approve/scripts/resolve-gate.ts:22,192`:
  comments reworded as part of the C5.3 refusal rewrite.
- [ ] C3.15 `satellite-network/test/satellite-ledger-write-paths.test.ts:12`:
  drop the `atomic-ledger.ts` allowlist line (file deleted; the test
  asserts no violations, so it stays green).
- [ ] C3.16 `satellite-network/test/update-cycle.test.ts:254-257`:
  rename `legacy` variable to `frozen030` or similar; the 0.3.0
  no-cycle assertion stays.
- [ ] C3.17 `satellite-network/test/fixture-network/phases/pools-test.ts:181-183`:
  rename `legacyPaths`; behavior unchanged.
- [ ] C3.18 `satellite-network/test/fixture-network/README.md`: rewrite
  the step table and conventions without anonymizer content.
- [ ] C3.19 `dev-cf-pages-deploy/test/_helpers/site-fixture.ts`: apply
  D9 (drop both anonymize-dom imports).
- [ ] C3.20 `dev-cf-pages-deploy/test/renderer-deploy-contract.test.ts:49,67`
  and `dev-render-satellite/test/run-render-sites.test.ts:160`: use the
  `paths.ts` constants instead of the `anonymizer-summary.json`
  literal (D11).

### C4 keep-set (verify, do not change)

- [ ] C4.1 Confirm zero diff in `_shared/libraries/build-record.ts`,
  `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`,
  `dev-cf-pages-deploy/scripts/libraries/{ledger,paths,contracts}.ts`,
  `satellite-network/scripts/satellite-ledger.ts`,
  `satellite-network/schemas/ledger.schema.json`, and
  `admin-satellite-network-decommission/test/fixtures/shutdown-proof/network-0-3-0/`.
- [ ] C4.2 Run `test:satellite-shutdown-proof` unchanged; save the
  output under the OS temp dir and record the path in the report.

### C5 refusals

- [ ] C5.1 `admin-satellite-republish/scripts/republish.ts`: refuse a
  0.3.0 ledger before the state check, reusing
  `SATELLITE_REPUBLISH_REFUSED` with frozen-ledger detail. SKILL.md:
  add the refusal to description / Process / Must Not (2 lines max).
- [ ] C5.2 `write-satellite-publish-cadence/scripts/run-drip-cadence.ts:919-921`:
  `args.apply` on a non-cycle (0.3.0) ledger halts with a dedicated
  code following the file's halt style; dry-run read path unchanged.
- [ ] C5.3 `admin-satellite-approve/scripts/resolve-gate.ts`: remove the
  0.3.0 branch; refuse explicitly (D5). SKILL.md: add one refusal line.
- [ ] C5.4 Blueprint-unknown needs no code: deleting the manifest routes
  `satellite-network` into the existing `BLUEPRINT_UNAVAILABLE` path.
  The negative test asserts byte-identical messages for
  `satellite-network` and a gibberish name via `enter-blueprint.ts`.
- [ ] C5.5 Resume refusal is the SKILL rewrite (C1.12): no force-reset
  mode, no `--from-phase`. The negative test asserts the SKILL text
  offers neither.

### C6 tests

- [ ] C6.1 `workflow/scripts/test-satellite-network-blueprint.ts`:
  remove `expectedPhases`, `validateBlueprint`,
  `validateLegacyManifestUnchanged`, `validateHandoff`,
  `validatePhaseWalk`, `validateIdempotencyWithInputChange`,
  `validateIdempotencyChangeReruns`, `validateStatusRegeneration`,
  `validateForceResetEnvelope`, `validateForceResetLiveRefusal`,
  `validateFoundationInitCanonical`, `validateDebounceBehavior`,
  `validateDebounce`; trim imports (`SatelliteNetworkOrchestratorWrapper`,
  `StatusDebouncer`, `forceResetSite`, `appendPhaseLog` if unused).
  Rewrite `validateCheckpointBehavior` (approve refuses 0.3.0, reject
  halts site-1), `validateLifecycleIsolation` (against
  `expectedPhasesV2`), and the row-4 probe (status-header half only).
  Keep the rest, including `setUpFixtureRun` (0.3.0 fixture stays for
  the reject probes) and the fixture stubs.
- [ ] C6.2 `test/fixtures/blueprint-integration-fixture/coordination-ask-registry.md`:
  update rows 4 and 9 verification probes to the rewritten behavior.
- [ ] C6.3 `hooks/tests/orchestrator-wrapper.test.ts`: remove the phase,
  Astro, wrapper-class, manifest and phase-map cases (lines ~100, 137,
  164, 198, 305, 337, 347, 398, 418, 431, 457, 468, 510) and the
  `wrapper` fixture; drop `SATELLITE_BLUEPRINT` / `SATELLITE_INPUT_MAP`
  constants; keep the image/ia/content-weave resolver cases and the
  README / subroutine / producer doc pins.
- [ ] C6.4 `satellite-network/test/v2-resume.test.ts`: rewrite to
  negative tests (D15): v1 phase id unresolved, blueprint
  `satellite-network` unavailable, resume SKILL offers no force-reset.
  Drop the `git show` base-manifest reads and wrapper usage.
- [ ] C6.5 `hooks/tests/republish.test.ts`: flip the 0.3.0 fixture to a
  refusal case (assert code + unchanged ledger) and add a 0.4.0 success
  case through both `republishSite` and the existing CLI helper.
- [ ] C6.6 `dev-cf-domain-purchase/test/purchase-approval.test.ts:347-350`:
  rewrite to assert approve refuses 0.3.0 (no `legacy-anonymizer`
  literal).
- [ ] C6.7 `hooks/tests/validate-handoff-schema.test.ts`: delete the
  dev-anonymize-dom rows (~1734, 1783-1786, 2633-2636, 4394-4396) and
  the content per-site/dry-run rows (~1851, 1854, 1856, 4505-4506);
  update any count assertions the runner derives from these tables.
- [ ] C6.8 `hooks/tests/network-paths.test.ts` + `site-state.test.ts`:
  drop the `forceResetLockPath` / `canForceResetSiteState` cases with
  the deleted helpers (`network-paths.ts:28-29`, `site-state.ts:39`).
- [ ] C6.9 `test-audit-satellite-network/test/run-fixtures.ts`: drop the
  anonymizer imports, legacy fixtures, 2.0.0 payload cases, #59 legacy
  cases and the `legacy-anonymizer` contract selection; add one 0.3.0
  audit-refusal case.
- [ ] C6.10 `write-satellite-content` tests: flip `batch-admission.test.ts`
  admit cases to `enforce()` refusal (negative tests, may name removed
  modes); drop the `banned-word-fragment.test.ts` preflight-doc pin;
  audit `content-weaver-contract`, `finalize-network`,
  `prepare-briefs`, `verify-network`, `review-page-contracts`,
  `phase-close`, `content-batch-*`, `update-units`,
  `writer-handoff-no-layout-key` tests for per-site/dry-run cases and
  remove only those cases.
- [ ] C6.11 `satellite-network/test/run-fixture-network.ts`: remove
  `execAnonymize`, the `per-site-dom-anonymize` step, anonymizer
  reads/writes and D13 anonymizer paths; replace both
  `buildDevBuildAstroHandoffInputs` uses with inline ledger-domain
  `site_url` derivation (the `execBuild` pattern); rename the
  `per-site-build` step (search term); keep all D-section exports and
  the remaining steps.
- [ ] C6.12 `test/fixture-network/phases/negative-suite.ts:58`:
  re-point the fault's `afterStep` at the renamed build step.
- [ ] C6.13 `_shared/libraries/build-record.test.ts:53`: assert
  not-`renderer` for 0.3.0 (D11).

### Regeneration and close

- [ ] C7.1 Run `bun run hooks:verify-libraries` to regenerate
  `context-loading-coverage.md` (drops the deleted skill row).
- [ ] C7.2 Surgical `checksums.json` refresh: delete entries for
  removed hooks files, refresh edited ones via exported
  `generateChecksum`. Last write before commit.
- [ ] C7.3 Run the criterion-3 search (D10 exclusion stated), classify
  every hit in the implementation report with command + output, plus
  the D13 dormant-wiring note and the criterion-2 caller audits.
- [ ] C7.4 Run C4.2 and the full verification below; record the
  shutdown-fixture output path in the report.

## Docs affected

Agent docs (one line each): runbook.md (v1 sections removed, v2 entry);
README.md (two legacy sentences reworded); satellite-network-v2.md
(Verification section); arch-discover-page-schema/process.md (contract 2
deleted, contract 3 trimmed); admin-satellite-resume/SKILL.md (force-reset
removed); admin-satellite-republish/SKILL.md (refusal added);
admin-satellite-reject/SKILL.md (0.3.0 reword);
admin-satellite-network-decommission/SKILL.md (hosting reword);
admin-satellite-approve/SKILL.md (refusal added);
write-satellite-content/SKILL.md + kit/quickref.md + 3 phase docs (routes
removed); write-satellite-publish-cadence/SKILL.md (refusal rule);
test-audit-satellite-network/SKILL.md + 2 subroutines (renderer-only);
dev-build-astro whole-skill-default.md (1 sentence deleted);
dev-cf-pages-deploy preflight.md (baseline reword);
meta-create-blueprint/SKILL.md (example repointed);
cast-satellite-status-report + dev-render-satellite + arch-differentiate
comments/wording (reword only); coordination-ask-registry.md (probes 4, 9);
fixture-network/README.md (step table); context-loading-coverage.md
(regenerated); checksums.json (surgical refresh).
Human docs: none (criterion-3 search found no `.claude/docs` hit).

## Verification

- `bun run hooks:parity && bun run contracts:verify` (akrogon checks).
- `bun run hooks:verify:core` (typecheck + full hooks selftest,
  covers edited/deleted hooks tests).
- `bun run test:satellite-network-blueprint test:satellite-network-paths
  test:satellite-fixture-network test:content-prep-live-plan
  test:satellite-vocabulary-enums test:satellite-ledger-write-paths
  test:satellite-ledger-instructions test:satellite-ledger-concurrency
  test:render-satellite test:renderer-colour test:renderer-expectations
  test:cast-satellite-status-report test:audit-satellite-network
  test:satellite-update-discard test:satellite-shutdown-proof
  test:audit-design-impeccable test:factory-update
  test:schema-version-bumps test:cf-workers-deploy test:satellite-tokens`
  plus `skills:scan`, `sections:scan`, `skills:typecheck`.
- Criterion-3 search with the D10 exclusion; output empty of
  non-allowed hits. Negative tests prove each refusal through direct
  entry (republish CLI, drip CLI, enter-blueprint, enforce()).
- Shutdown fixtures pass unchanged (C4.2); v2 suites listed above pass.

## Notes

- Conflict resolved for review: brief criterion 5's opening sentence
  versus the keep-set's historical phase-id match; resolved by D4
  (routes, not history reads). Brief criterion 6's test list is not
  exhaustive; the general rule ("tests that assert v1 behaviour")
  covers the additional files in C6.
- Open limitation: D13 dormant wiring stays (gate-phase string, kept
  fixture step labels). No code path routes through them.
- `issues/` history is not edited (design exclusion), including any
  legacy-route mentions in chart/leaf records.
