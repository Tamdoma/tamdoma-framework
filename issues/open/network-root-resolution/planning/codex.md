# Position

The issue should establish a package-local, two-root path API and make every runtime or fixture path choose the root that matches the file's ownership. The declared contract is not “one corrected network directory”: control records belong under `.spec/workspaces/seo/satellite-network/<network_id>/`, while generated network artifacts belong under `seo/satellite-network/<network_id>/`. (`.claude/workspaces/seo/satellite-network/README.md` `## Runtime Roots`)

The current planning brief correctly identifies `satellite-ledger.ts` as the shared path for ledger, config, and approval-readiness reads, but it understates the runtime scope. `force-reset.ts` has a second independent copy of the divergent root and uses it for per-site audit archives and the reset lock; it does not inherit its site paths from `satellite-ledger.ts`. (`.claude/skills/admin-satellite-resume/scripts/force-reset.ts` `networkRoot`, `siteRoot`, `lockPath`) That consumer must be migrated directly, with the site audit directory mapped to the artifact root and the coordination lock mapped to the control root.

The fixture migration must also split control and artifact setup rather than mechanically replacing one `networkRoot` variable. The blueprint and hook fixtures currently colocate `ledger.json`, `satellite-network-config.json`, `09-network/network-deploy-readiness.json`, and per-site outputs under the same divergent directory. (`.claude/workflow/scripts/test-satellite-network-blueprint.ts` `validateCheckpointBehavior`, `setUpFixtureRun`; `.claude/hooks/tests/test-satellite-approve-trust-boundary.ts` `writeFixture`; `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` `writeFixture`; `.claude/hooks/tests/test-satellite-resume-force-reset.ts` `writeFixture`)

# Recommended Direction

Add `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`. The package already places cross-consumer satellite-network helpers in `lib/`, while `hooks/infrastructure/paths.ts` owns generic repository and `.spec` primitives rather than domain-specific file placement. (`.claude/workspaces/seo/satellite-network/lib/origin.ts`; `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs`; `.claude/hooks/infrastructure/paths.ts` `rootSpecDir`, `resolveInRepo`)

Keep the API small and explicit:

- `satelliteNetworkControlRoot(networkId)` composed from `rootSpecDir()`.
- `satelliteNetworkArtifactRoot(networkId)` composed from `resolveInRepo()`.
- Named file helpers only where ownership would otherwise be repeated or ambiguous: ledger path, config path, deploy-readiness path, site root, and force-reset lock path.

This makes the settled mapping visible in function names and prevents a generic `networkRoot()` from recreating the original ambiguity. It also preserves hook-test isolation because `rootSpecDir()` honors `TAMDOMA_TEST_SPEC_ROOT`, while `resolveInRepo()` follows the active temporary project root. (`.claude/hooks/infrastructure/paths.ts` `specBaseDir`, `rootSpecDir`, `resolveInRepo`; `.claude/hooks/tests/test-satellite-approve-trust-boundary.ts` temporary-project setup)

Use the existing focused tests as the regression carrier instead of adding a new verification command. Add direct root assertions to a focused satellite fixture and import the same resolver into all four fixture files; those files already run under `hooks:selftest` or `test:satellite-network-blueprint`, and both are already transitively covered by the repository verification scripts. (`package.json` `hooks:selftest`, `hooks:verify:core`, `framework:verify:core`, `test:satellite-network-blueprint`)

Before synthesis, amend the planning brief so the runtime checklist explicitly includes `force-reset.ts` as a direct consumer and records the lock-to-control/site-to-artifact mapping. The current “inherits the corrected resolution with no local path logic” statement is contradicted by live code. (`.claude/skills/admin-satellite-resume/scripts/force-reset.ts` `networkRoot`, `siteRoot`, `lockPath`)

# Risks

- A single replacement variable in fixtures would continue to hide the two-root contract. Tests should hold separate `controlRoot` and `artifactRoot` values and place each file deliberately. (`.claude/workspaces/seo/satellite-network/README.md` `## Runtime Roots`)
- Moving only ledger helpers would leave force-reset operating on the removed path even though approval starts working. (`.claude/skills/admin-satellite-resume/scripts/force-reset.ts` `networkRoot`)
- Mapping the force-reset lock to the artifact root would put orchestration state among shipped outputs; the README classifies orchestration records and run metadata as control state. (`.claude/workspaces/seo/satellite-network/README.md` `## Runtime Roots`)
- The blueprint fixture passes its current `networkRoot` into handoff builders as a site/artifact location, so that variable must become the artifact root while ledger reads move separately to the control root. (`.claude/workflow/scripts/test-satellite-network-blueprint.ts` `FixtureRun`, `validateIdempotencyWithInputChange`; `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` `buildImageBootstrapHandoffInputs`)

# Simpler Alternative

Export two root functions directly from `satellite-ledger.ts` and import them from fixtures and force-reset. This avoids one new file, but it makes a ledger persistence module the owner of unrelated artifact and lock paths. Because the same root contract is consumed by ledger code, force-reset, and tests, the existing package-local `lib/` extension point is the simpler long-term ownership boundary. (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`; `.claude/skills/admin-satellite-resume/scripts/force-reset.ts`; `.claude/workspaces/seo/satellite-network/lib/origin.ts`)

# Checklist

- [ ] Correct `planning/plan.md` to identify `force-reset.ts` as an independent divergent-root consumer, not an inheriting consumer.
- [ ] Settle `lib/network-paths.ts` as the resolver home.
- [ ] Define explicit control-root and artifact-root functions using `rootSpecDir()` and `resolveInRepo()` respectively.
- [ ] Define unambiguous helpers for ledger, config, network deploy-readiness, site artifact root, and force-reset lock.
- [ ] Rewire `satellite-ledger.ts`: ledger/config to control; deploy-readiness to artifact.
- [ ] Rewire `force-reset.ts`: ledger through the existing ledger API, site audit archive under artifact root, lock under control root.
- [ ] Split each fixture into control and artifact roots and import the shared resolver rather than spelling either layout locally.
- [ ] Add direct assertions for both roots and the settled named-file mappings in existing focused verification.
- [ ] Run the four affected fixture/test paths, `bun run hooks:typecheck`, and `bun run hooks:verify`.
- [ ] Confirm no runtime or fixture construction of `deliverables/seo/satellite-network` remains.

## Rebuttal Addendum

Claude and I agree on the central design: place a two-root resolver in `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`, compose it from `rootSpecDir()` and `resolveInRepo()`, keep domain knowledge out of generic path infrastructure, hard-code the package's `seo` identity rather than consult mutable workspace state, and make fixtures consume the resolver. That convergence is well supported by the package's existing `lib/` helpers and the generic responsibilities of `paths.ts`. (`.claude/workspaces/seo/satellite-network/lib/origin.ts`; `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs`; `.claude/hooks/infrastructure/paths.ts` `rootSpecDir`, `resolveInRepo`, `activeWorkspace`)

One material correction is required before synthesis: Claude says `force-reset.ts` inherits the fix with zero edits because it uses exported ledger accessors. It only inherits ledger reads and phase-log writes. Its audit archive and lock still compose from a private hardcoded `networkRoot()`, so zero edits would leave the divergent path in runtime code and violate acceptance. (`.claude/skills/admin-satellite-resume/scripts/force-reset.ts` `networkRoot`, `siteRoot`, `lockPath`, `forceResetSiteInner`) The merged plan must require direct edits: `siteRoot` uses the artifact root, while `.force-reset.lock` uses the control root because it coordinates a state mutation rather than representing a shipped site artifact. (`.claude/workspaces/seo/satellite-network/README.md` `## Runtime Roots`)

Claude correctly identifies artifact-root sandbox escape as a risk, but the current checklist is too weak when it says only to “verify” each test runs under an override. `test-satellite-resume-force-reset.ts` and `test-satellite-network-orchestrator-wrapper.ts` run under the shared preload, which overrides only `TAMDOMA_TEST_SPEC_ROOT`; neither creates a temporary project nor sets `CLAUDE_PROJECT_DIR`. (`.claude/hooks/tests/harness/spec-sandbox-preload.ts`; `.claude/hooks/tests/test-satellite-resume-force-reset.ts`; `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts`) Because `resolveInRepo()` follows the repository root independently of the spec-root override, simply switching those fixtures to `networkArtifactRoot()` would write under the live checkout's `seo/` tree. (`.claude/hooks/infrastructure/paths.ts` `detectRepoRoot`, `resolveInRepo`, `specBaseDir`) The implementation contract must explicitly convert those two fixtures to `createTempProjectRoot()` or provide an equivalent project-root sandbox before resolver imports, not merely inspect their present setup. The existing trust-boundary and blueprint tests already establish the correct harness pattern. (`.claude/hooks/tests/harness/temp-project-root.ts` `createTempProjectRoot`; `.claude/hooks/tests/test-satellite-approve-trust-boundary.ts`; `.claude/workflow/scripts/test-satellite-network-blueprint.ts`)

On regression-test shape, Claude prefers a new `test-satellite-network-paths.ts`; I prefer adding direct resolver assertions to an existing focused satellite test. Both would be valid and transitively verified, but a new test plus another entry in the very large `hooks:selftest` chain adds wiring without improving the contract if all four fixtures already import the resolver and one asserts exact control/artifact results. (`package.json` `hooks:selftest`, `hooks:verify:core`, `test:satellite-network-blueprint`) I therefore retain the existing-test recommendation as the lower-complexity default. If synthesis selects a dedicated test for clearer failure naming, it should still include the two fixture harness conversions and the direct `force-reset.ts` migration; the dedicated test cannot substitute for either runtime coverage gap.

## Addendum Log

- Scaffold created at portable seed import.
- Independent planning position added from grounded live-code review; identified the direct `force-reset.ts` root copy omitted by the brief's inheritance model.
- Rebuttal round 1: converged on the package-local two-root resolver; corrected the peer's zero-edit force-reset claim and made project-root sandbox conversion explicit for two hook fixtures.
