# Implementation report: remove-legacy-route

Base: `c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f`
Head: `dee5dd96460d7693d347af63799f17e3fc279d11`
Diff: 167 files, +461/−6872. 12 worker chunks (U1-U12) in 5 waves plus
B-owned regens and one runbook wording repair.

## Changed files and reasons

U1 (`15eab6eaf`): deleted `.claude/skills/dev-anonymize-dom/`, the v1
blueprint, `phase-input-map.json`, `force-reset.ts`,
`force-reset.test.ts`; shrank `orchestrator-wrapper.ts` to the three
kept resolvers + CLI; rewrote the resume SKILL (no force-reset, no
`--from-phase`); deleted `canForceResetSiteState`/`forceResetLockPath`
+ tests; removed `test:legacy-scoped-style` from `package.json` and
`framework:verify:core`.

U3 (`e2af01a19`): deleted the 10 content subroutines; SKILL mode enum
`[prep, finalize, verify]`, routes `default: []` + prep/finalize/verify,
catalog/flow/Startup/Contracts/Outputs trimmed (also the stale
`MISSING_PERSONA_PROPER_NOUN_EVIDENCE` paragraph pinning removed
inputs); trimmed mode enums in `prep/finalize/verify.md`; quickref
trimmed; `batch-admission` flipped to refusal; preflight-doc pin
dropped; `writer-handoff-no-layout-key` retargeted to prep;
`content-weaver-contract` dry-run case dropped, catalog pin 31→21.

U9 (`d0039b4ac`): runbook rewritten to the v2 route (v1 sections
deleted, halted-only resume, frozen-take-only-shutdown); README
`:46`/`:119`/`:156`/`:160` reworded, ownership section kept; v2
manifest Verification section; arch `process.md` contract 2 deleted,
contract 3 renderer-only; `whole-skill-default.md:257` sentence
deleted; meta-create-blueprint example → v2; backlink + research-bundle
unrelated-vocabulary rewords.

U2 (`f8b4c40a3`): audit refuses non-renderer (`AUDIT_CONTRACT_REFUSED`);
2.0.0 payload return, `requiredInputPaths` alternative, `2.0.0` schema
version, `designSystemSlug`, legacy contrast branch removed; dead
`contract` params dropped (one-line `rendered-pairs-test.ts` call-site
fix included); `parseLegacyContrastTokens`, `repairLegacyCarrierClasses`
(+ re-export), `isSemanticCarrierToken`, `assertSupersetKeys` deleted;
payload schema dropped 2.0.0/`anonymizer_summary_hash`; SKILL + 2
subroutines renderer-only; `run-fixtures.ts` legacy cases dropped, 0.3.0
refusal case added; `build-record.test.ts:53` asserts not-`renderer`.

U4 (`e21b02569`): deleted `anonymize-deploy-contract.test.ts`;
`site-fixture.ts` emits the 0.3.0 fixture without the anonymizer
(constants + `LEGACY_BUILD_PHASE` import + `treeHash`); two
`anonymizer-summary.json` literals → constants; `preflight.md:86`
reworded; republish refuses 0.3.0 (`SATELLITE_REPUBLISH_REFUSED`);
drip `--apply` refuses non-0.4.0 (`DRIP_APPLY_FROZEN_LEDGER`, thrown
before any write; dry-run unchanged); approve refuses 0.3.0
(`SATELLITE_APPROVAL_REFUSED`); evidence-path entry removed;
`republish.test.ts` (0.3.0 refusal + 0.4.0 success via CLI),
`purchase-approval.test.ts` (refusal),
`write-satellite-publish-cadence/test/run-fixture.ts` (refusal, ledger
bytes unchanged), `resolve-gate.test.ts` (two 0.3.0 approve cases
flipped; required, no other owner).

U5 (`5d3f982cc`): fixture runner lost `execAnonymize`, the anonymize
step/reads/D13 paths; two `site_url` derivations inlined
(`execBuild` pattern); `per-site-build` step → `recorded-build`;
control `anonymizer-network-config.json` deleted (no recorded
anonymizer bytes existed under `sites/`); negative-suite `afterStep`
re-pointed; `legacyPaths` → `skillPaths`; fixture README rewritten.

U6 (`c7dafc226`): blueprint test keeps only v2 validators;
`validateCheckpointBehavior` rewritten (approve refuses 0.3.0, reject
halts site-1); lifecycle isolation → `expectedPhasesV2`; row-4 probe
status-header only; registry rows 4/9 updated; v1 handoff JSON deleted.

U7 (`8fd01946d`): wrapper test lost 13 v1 cases; handoff-schema test
lost anonymize-dom rows + content legacy rows + 5 D6-subroutine rows;
`v2-resume.test.ts` rewritten to three negatives (phase unresolved,
blueprint-unknown byte-identical, resume SKILL clean).

U8 (`ddbd6702f`): v1 manifest dropped from section-shape `BLUEPRINTS` +
test rows; seo smoke dropped from impeccable fixtures; atomic-ledger
allowlist line dropped; `legacy` → `frozen030` in update-cycle test.

U10/U11 (`d46f6c81d`, `9a3691ada`): wording-only rewords in renderer,
status-report, anatomy, decommission, reject, discard files;
`legacyLedger` → `frozenLedger`. No behavior change.

U12 (`3da394f92`, repair): selftest fallout repointed at v2
(checkpoint-cadence inventory, named-blueprint population,
phase-split enumeration, handoff satellite deploy inputs →
`satellite-network`, effort pins 88→87 / medium 72→71, resolve-gate
fixtures → v2 gate index 11).

B-owned: `6922a82d8` (coverage regen: 1 line; surgical checksums: 1
delete + 7 refreshes), `92a059652` (6 checksum refreshes for U12),
`dee5dd964` (runbook frozen-network sentence precision).

## Criterion-2 caller audits

Kept-skill callers confirmed present: `dev-build-astro` in
`landing-pages/blueprints/advertising-landing-page.md` and
`website/blueprints/{ecommerce-website,local-business-website,national-brand-website,technical-seo-fix}.md`;
`write-network-link-plan` schemas read at
`arch-plan-satellite-network/scripts/link-allocator.ts:115`;
`design-bootstrap-image-slots` imported at
`dev-render-satellite/scripts/site-dist.ts:19`.
Deletion-candidate audits: `halt-handler.ts` kept (generic 04-content
failure helper, not a route contract); `refusals-explained-renderer.ts`
kept (unreferenced before and after; not legacy-route); `SEMANTIC_*`
constants kept (v2 users); `verification-gates.json`
`per-site-design-system` phase left dormant (plan D13 open limitation);
kept `per-site-*` fixture step labels left (not search terms, not route
offerings).

## Criterion-3 classification

Command (D10 exclusion stated):

```bash
grep -rln "dev-anonymize-dom|blueprints/satellite-network.md|per-site-dom-anonymize|per-site-build|anonymizer-summary|anonymizer-report|legacy-anonymizer" .claude package.json
grep -rln "legacy|anonymiz" .claude/workspaces/seo .claude/skills/*satellite* | grep -v "dev-render-satellite/renderers/1.0.0/render.js"
```

Output and classes:

- `workflow/scripts/test-satellite-network-blueprint.ts`
  (`dev-anonymize-dom`, `per-site-dom-anonymize`, `per-site-build`):
  `V2_ABSENT_TOKENS` negative list. Allowed (negative test).
- `workspaces/seo/satellite-network/test/v2-resume.test.ts`
  (`per-site-build`, `legacy`): negative suite inputs + header.
  Allowed (negative test).
- `write-satellite-content/test/batch-admission.test.ts` (`legacy`):
  refusal inputs (`legacyHandoff`, `LEGACY_INPUTS`). Allowed
  (negative test).
- `_shared/libraries/build-record.ts` (`per-site-dom-anonymize` in
  `LEGACY_BUILD_PHASE`, `legacy-anonymizer` branch): keep-set C4.
- `dev-cf-pages-deploy/scripts/libraries/ledger.ts`
  (`per-site-dom-anonymize` via `LEGACY_BUILD_PHASE`): keep-set C4.
- `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
  (`per-site-dom-anonymize`): keep-set C4.
- `dev-cf-pages-deploy/scripts/libraries/paths.ts`
  (`anonymizer-summary`, `anonymizer-report`): keep-set C4.
- `satellite-ledger.ts` + `ledger.schema.json` (`0.3.0`): ledger
  type/schema. Allowed.
- `shutdown-proof/network-0-3-0/.../anonymizer-report.json` (×2):
  checked-in 0.3.0 fixture. Keep-set C4.
- Excluded: `dev-render-satellite/renderers/1.0.0/render.js:723,1625`
  only (`this.legacy = options["legacy"]`, `state.checkLineBreaks =
  state.legacy`) — vendored js-yaml bytes in the frozen bundle,
  preserved by regeneration. Verified no other hit in that file.

## Commands run with results

- `bun run hooks:parity && bun run contracts:verify`: 17/17,
  `contracts: ok` (pre-existing backlink warnings only).
- `bun run hooks:verify:core`: green (typecheck, selftest 1877/0,
  parity, verify-libraries, mojibake, image-prop-wiring).
- Satellite suites green: satellite-network-blueprint (16/16),
  satellite-network-paths, satellite-fixture-network (18 steps,
  determinism clean, 5 phase modules incl. 7 negatives),
  content-prep-live-plan, satellite-ledger-write-paths,
  satellite-ledger-instructions, satellite-ledger-concurrency,
  render-satellite (23), renderer-colour, cast-satellite-status-report,
  audit-satellite-network (114/0), satellite-update-discard,
  audit-design-impeccable (32), factory-update, schema-version-bumps,
  cf-workers-deploy, satellite-tokens, satellite-network-decommission,
  satellite-shutdown-proof (artifact below).
- `skills:scan`: 86 compliant, 0 failures. `sections:scan`:
  violations=0. `skills:typecheck`: clean.
- Deploy skill dir: 96 tests, 0 fail, 1 skip. Drip run-fixture:
  `drip fixture smoke: ok`.
- Content skill dir: batch-admission + 9 files pass in isolation;
  5 files fail identically at base (see limitations).
- C4.1 keep-set zero-diff: confirmed unchanged for build-record.ts,
  preflight/index.ts, deploy libraries/{ledger,paths,contracts}.ts,
  satellite-ledger.ts, ledger.schema.json, shutdown-proof fixtures.
- C4.2 shutdown artifact:
  `/tmp/tmp.dfV6wFTY7H/shutdown-proof-remove-legacy-route.log`
  (`SHUTDOWN_PROOF PASS`).

## Known limitations

- Pre-existing failures reproduced byte-identically on a clean base
  worktree, unrelated to this leaf: `test:satellite-vocabulary-enums`
  (`ENUM_UNMAPPED purchase_approval mode`), `test:renderer-expectations`
  (frozen-expectation hash mismatch), 5 content-test files in
  isolation (unhandled error in content-weaver-contract, CLI stdout in
  banned-word-fragment, review-page-contracts, content-batch-schemas,
  phase-close effort-pin hook blocks). None is in the akrogon checks;
  the content files have no package runner.
- Plan D13 dormant wiring stays: `verification-gates.json`
  `per-site-design-system` phase + 2 test pins; kept `per-site-*`
  fixture step labels (except renamed `recorded-build`).
- Review note R1 (criterion-4 mechanism): the shutdown path verifies
  the frozen dist against the deploy receipt
  (`_deployed_dist_tree_hash` in `shutdown-core.ts`), not the
  anonymizer baseline; no shutdown script or test references
  `assertBuildFresh`, `readRecordedOutputHash`, `ledgerBuildContract`,
  or the summary/report paths (grep-verified). Criterion 4's
  "expected to be" keep-list is therefore kept exactly as written
  (brief + design agree on the list; fixtures pass unchanged), and
  the keep-set remains live tested code via `deploy-core.test.ts`
  0.3.0 cases — but the "that the shutdown operation calls" mechanism
  story does not hold at this base. Locked decision D3 stands;
  recorded here for review judgment.

## Unverified criteria

None. Every done-criterion is verified above except the two
pre-existing environment failures, which fail identically at base.
