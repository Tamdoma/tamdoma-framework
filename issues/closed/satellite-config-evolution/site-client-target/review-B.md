# Review B: site-client-target

Base: `a8c067be52198be91447528d6144e4a15580ed98`
Reviewed head: `fd6b2c339e9faa65158835be4b920a4e3b191c25`
Phase: `check.review` (initial, blind). Debate is off, so no position or rebuttal artifacts are expected.

## Verdict

`fix` for F1, a missing criterion-2 proof. No product defect found in the reviewed implementation.

## Fixes

### F1. Criterion 2 does not test JSON-LD identity on target-bearing sites

Criterion 2 requires client and author identity to remain exactly `client.primary_site` in both the ten-site target network and the mixed network. In `network-plan.test.ts:606-641`, the ten-site case checks only link plans. The mixed case checks author `url`/`sameAs` only for `site-2`, which explicitly omits `client_target_url`. Neither checks the client identity tokens or author URLs on a site carrying a location target. The e2e runner asserts link URLs, and the existing audit author check compares origins, so neither detects identity switching to a same-origin location path. Existing mapper tests pass a separate client object directly and do not test the planner's per-site identity wiring.

Consequence today: the report claims criterion 2 is fully verified, but routing the targeted sites' JSON-LD identity to their location pages would escape its claimed regression proof. This blocks under the review rule for an explicit done-outcome with no test catching its failure, rather than alleging a current product failure.

Required correction: extend the existing planner cases to assert applicable client and author identity URLs from the emitted schema for target-bearing and omitting sites in both networks, against the config's `client.primary_site`. Include a target-bearing `local_qa` site for author URLs. Run the planned planner suite after the final test change and show a deliberate identity-wiring break turns the new proof red. This needs additional cases/assertions in existing proof machinery, not another runner.

Evidence: `check review-identity-boundary: 0 implementation/check-review-identity-boundary-1792448088494-1893726.log`, `check review-test-rule: 0 implementation/check-review-test-rule-1792448053786-1883755.log`, and `check review-core: 0 implementation/check-review-core-1792448039346-1876435.log`.

## Contract and implementation assessment

The shared readers validate the optional field before returning config. Their shared origin comparison uses `URL.origin`. The planner passes the effective site target only to link allocation, keeping the existing primary-site schema input. The audit compares serialized full URLs after its existing host/count/placement checks. No-field configs gain no default or materialized field, and the existing bound config hash comparison remains in force.

Opened the reference index, satellite README, runbook, planner skill and anchor-allocation contract, and audit skill. The changed runbook and audit descriptions match the implementation. No `AREA.md` changed. No lessons were removed. No outside calls, paid launches, or live fixture grants are needed for these deterministic proofs.

## Test-Change trailers

Checked the installed `src/test-files.ts` path rule. The initial test commit `98369b2c7` lists all six changed test paths:

- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`: new routing, mixed identity, and bound hash cases, grounded in brief criteria 1, 2 and 6.
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts`: target-bearing fixture config and rendered URL negative leg, grounded in criteria 2 and 4.
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`: report assertions for that same proof.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: wrong-target failure and subdomain expectation change, grounded in the design's full planned URL comparison. Added expected/actual fields preserve the prior text and placement assertions while exposing diagnostics required by criterion 4.
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts`: primary-site dossier case, grounded in criterion 2.
- `.claude/workspaces/seo/satellite-network/test/client-target-url.test.ts`: new reader cases, grounded in criteria 1, 3 and 5.

`adb06b20f` additionally names `network-plan.test.ts`: correcting the new bound-config assertion to compare phase-log length matches the recorded real failure, which leaves the prior completed entry untouched. Read the pre-correction log with `akrogon log`; the subsequent filtered run passes all three new planner cases.

`c45260ca3` additionally names `build-providers.test.ts`: compatible two-city observations/config replace the incompatible fixture pairing. The reader acceptance and provider-output paths remain separate, and the final filtered test passes. No prior regression assertion was removed. No runner or planned command configuration changed in the diff.

## Verification

Read back with `akrogon log` the implementation's red reader proof, corrected planner failure and subsequent green planner proof, green provider proof, green e2e proof, and configured cheap check log.

- Recorded `akrogon verify` on the reviewed head passed: `check cheap: 0 implementation/check-cheap-1792447979863-1852312.log`.
- Current filtered planner proof: 3 pass, 35 filtered out, 0 fail, `implementation/check-client-target-plan-1792447870744-1811851.log`.
- Current filtered provider proof: 1 pass, 28 filtered out, 0 fail, `implementation/check-client-target-providers-1792447896889-1829315.log`.
- Current e2e proof: 1 pass, 0 fail, `implementation/check-client-target-e2e-1792447920717-1839290.log`.

The implementation report omitted current full planned-suite evidence and the planned fixture-network command. B closed that run-evidence gap on the reviewed head with the exact planned commands, after the configured locked setup:

`bun test ./.claude/workspaces/seo/satellite-network/test/ && bun test ./.claude/skills/arch-plan-satellite-network/test/ && bun test ./.claude/skills/arch-discover-providers/test/ && bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts && bun run test:satellite-fixture-network`

`check review-planned-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-config-evolution/site-client-target/implementation/check-review-planned-proofs-1792448183735-1882999.log`

Read the kept log with `akrogon log`: config suite 85 pass / 0 fail, planner suite 177 pass / 0 fail (including the e2e), provider suite 71 pass / 0 fail, audit fixtures all PASS, and fixture network pass including its second-run determinism comparison. This confirms current tests pass, but does not add the missing F1 assertions. No red current checks or retries remain. No source or test files were edited during review.

## Operator actions

None.

## check.repair — 2026-10-20

Head remains `fd6b2c339e9faa65158835be4b920a4e3b191c25`. Read both reviews: A has no Fixes, and B has only F1. No product repair or operator action remains for B. No code, tests, brief, design, or plan changed in this pass. Existing green proof and verify evidence remains applicable to this unchanged head, so no checks were repeated.

Evidence: `check repair-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-config-evolution/site-client-target/implementation/check-repair-context-1792448226983-2063423.log`.

### Handed to A

- F1 — criterion 2 lacks client/author identity assertions on target-bearing sites in the ten-site and mixed planned networks. Existing tool: `network-plan.test.ts` and its `setupNetwork`, `runPlan`, and emitted schema readers, run through `bun test ./.claude/skills/arch-plan-satellite-network/test/`. Add the missing cases/assertions, including a target-bearing local-QA site, and record deliberate-break red evidence plus a current green planned suite. Exception: the check.repair rule assigns a criterion proof missing only a case in existing machinery to A.

## check.review re-check — 2026-10-20

Verdict: `ready`. F1 is resolved. No new blocking findings, held Nits, or operator actions.

Base remains `a8c067be52198be91447528d6144e4a15580ed98`. Prior reviewed head: `fd6b2c339e9faa65158835be4b920a4e3b191c25`. Reviewed repair head: `cb05e3cd917e2dfe43f6e54e5e89d96b39422d33`. The repair is one commit changing only `network-plan.test.ts`; no branch refresh or product-code change occurred, so the repair scope is the direct diff between those heads.

The ten-site case now checks every emitted schema for leaked location-target paths and explicitly checks the target-bearing local-QA site's author `url` and `sameAs` against `config.client.primary_site`. The mixed case now puts a target on the local-QA site, checks its author URLs, checks all three schemas, and preserves the omitted-target link fallback on site-3. The documented behavior is unchanged. No AREA, doc, runner, fixture helper, or configuration changes were introduced by repair.

The repair commit's `Test-Change:` trailer names `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` and cites F1 plus the deliberate identity-break output. Changing which mixed-fixture site omits the field preserves the fallback assertion and directly exercises the previously untested targeted author. Existing assertions were retained through helper extraction or the equivalent fixture expectation. The helper rejects location paths in the emitted schema, which catches the actual target values used by these cases, while author assertions additionally require exact primary-site equality.

Read back the kept `fix-deliberate-break2` log: substituting the effective target for the schema client's primary site fails both the ten-site and mixed-network cases, identifying site-10 and site-2 respectively. The final committed diff contains no such substitution. Read the green full-file run and final filtered run as supporting evidence, then reran the exact planned full planner-directory command on the committed repair head after the configured locked setup, so the accepted proof is current regardless of earlier test-edit timing.

- Deliberate break: `check fix-deliberate-break2: 1 implementation/check-fix-deliberate-break2-1792448366672-2159950.log` (2 expected identity failures).
- Current planned proof: `check recheck-plan-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-config-evolution/site-client-target/implementation/check-recheck-plan-suite-1792448686871-2462741.log` — `bun test ./.claude/skills/arch-plan-satellite-network/test/`, 177 pass / 0 fail, including the deterministic e2e. Read back with `akrogon log`.
- Current configured check evidence read back: `check cheap: 0 implementation/check-cheap-1792448632011-2428186.log`. The repair's product, config, and other proof inputs are unchanged, so earlier green config/provider/audit/fixture-network evidence remains applicable.

Inspection evidence: `check recheck-repair-diff: 0 implementation/check-recheck-repair-diff-1792448651729-2459348.log` and `check recheck-proof-timing: 0 implementation/check-recheck-proof-timing-1792448660389-2461445.log`.

No source edits or commits were made by B during this re-check.

## merge — 2026-10-20, attempt 5781d9ab-0712-48a9-b2cc-dea9a9a98184

Applied rebase target: `da7b10fd55d7bda680e2c254bc726812ae964cf3`. Prior reviewed base/head: `a8c067be52198be91447528d6144e4a15580ed98` / `cb05e3cd917e2dfe43f6e54e5e89d96b39422d33`. Tested rebased top: `9c54e2d114cb9752d0cf1cb7156292cf9a418339`. Worktree is clean. B did not fetch, rebase, or alter code. B's range-diff confirms all eight leaf commits replayed unchanged: `check merge-red-receipt: 0 implementation/check-merge-red-receipt-1792449481907-2905934.log`.

The command's original verify run `1129f3dc-6c1a-46bd-8582-5040e9b17829` failed. Read its kept log using `akrogon log`: `check verify: 1 implementation/check-verify-1792449462037-2689511.log`.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

The nested `test:audit-design-impeccable` command is `bun .claude/skills/test-audit-design-impeccable/test/run-fixtures.ts && bun test ./.claude/skills/test-audit-design-impeccable/test/`. Its named failure is `runParity is importable, injects one browser, and never launches its own`, at `variant-parity-shared-browser.test.ts:59`. Observed result: expected child status 0, actual status 11, stderr empty. The suite reports 7 pass / 1 fail, and `framework:verify:core` then `framework:verify` exit 1.

Cause judgment: no plausible cause in the leaf diff. The failing test imports the variant-parity implementation and browser-owner helper; neither those files, its plain-CSS fixtures, nor dependency/runner configuration changed in this leaf. Source and changed-path evidence: `check merge-cause: 0 implementation/check-merge-cause-1792449493243-2909245.log`. B started the required single unchanged-head retry with `akrogon verify --attempt 5781d9ab-0712-48a9-b2cc-dea9a9a98184` before any repair.

Retry result: green on unchanged head `9c54e2d114cb9752d0cf1cb7156292cf9a418339`, run `08a472f2-9e9c-436a-94e9-5a8814af33d1`. Receipt: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-config-evolution/site-client-target/implementation/check-verify-1792449781180-2909308.log`. Read the retry log with `akrogon log`, confirming the named variant-parity browser test now passes. Disposition of the original red: `inconsistent`, with the original red and retry green logs retained above. No known-red comparison or repair is needed. The configured full merge verification passed.

Read the completion owner's two leaf briefs (`legacy-config-compat` and `site-client-target`) for completion context. No additional live proof was performed by B.
