# Planning Brief

Seed: `issues/open/network-root-resolution.md`

## User Intent Snapshot

- Requested change: make satellite-network root resolution derive from the blueprint's declared two-root layout through one canonical resolver consumed identically by runtime code and test fixtures.
- Outcome sought: a network built to the declared layout is readable — and approvable at the `network-human-gate` — by the framework's own scripts, with no artifact relocation and no framework-code edit.
- Why this matters now: the approval path currently resolves a third root that matches neither declared root, so the blueprint's single human checkpoint fails closed on a structurally unreachable path.
- Constraints and exclusions: do not relocate correctly-placed artifacts to match the buggy path; do not patch individual consumers while fixtures still pin the divergent root; the concurrently-observed checkpoint-gate hook-state desync is out of scope.
- Decision trigger: planning is done when the resolver's shape, home, per-file root mapping, and fixture-binding strategy are settled and both consultants have converged.

## Scope

- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — private `networkRoot()` at line 58 hardcodes `join(rootSpecDir(), 'workspaces', 'seo', 'deliverables', 'seo', 'satellite-network', networkId)`; the private `ledgerPath()`, `readDeployReadiness`, `readSatelliteConfig`, and every ledger writer compose from it.
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` — a **second, independent** copy of the same divergent root at lines 25-27, with `siteRoot()` (line 29) and `lockPath()` (line 33) composed from it. It imports ledger accessors but does not inherit their path resolution.
- Runtime consumers that do inherit resolution through the exported ledger accessors and need no path edits: `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`, `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`, `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`.
- Test fixtures constructing networks at the divergent root: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (lines 331, 437), `.claude/hooks/tests/test-satellite-resume-force-reset.ts` (line 12), `.claude/hooks/tests/test-satellite-approve-trust-boundary.ts` (line 44), `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` (line 13).
- A new canonical two-root resolver plus named per-file helpers, and a dedicated resolver-vs-declared-layout regression test wired into `hooks:selftest`.

## Non-Goals

- No relocation of any consumer network's correctly-placed artifacts.
- No fix to the checkpoint-gate hook-state desync (separate durability concern).
- No remediation of any one consumer network's local helper edit (tracked separately).
- No change to handoff-input-driven path resolution in consumers that already receive `network_root`/`ledger_path` via handoff inputs (`cast-satellite-status-report`, `test-audit-satellite-network` audit-core). Operator-settled: these stay out of scope entirely; inputs and their existing defaults are untouched.
- No fallback reads and no migration code for state at the divergent `deliverables/seo` root. Operator-settled: hard cut — the divergent path simply stops existing in code; any stranded state is manual remediation outside this issue.
- No behavior change to ledger content, hashing, phase-log semantics, lock protocol, or audit-archive naming. Only path resolution moves.

## Deliverables

- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — the canonical resolver: two root functions plus named per-file helpers that encode the settled ownership mapping.
- `satellite-ledger.ts` re-pointed through the resolver with its private `networkRoot()`/`ledgerPath()` deleted.
- `force-reset.ts` re-pointed through the resolver with its private `networkRoot()`/`siteRoot()`/`lockPath()` deleted.
- All four fixture files re-pointed to construct networks through the resolver, holding **separate** control-root and artifact-root values.
- Project-root sandbox conversion for the two fixtures that currently have only a spec-root sandbox.
- `.claude/hooks/tests/test-satellite-network-paths.ts` — a dedicated layout regression test registered in the `hooks:selftest` chain.

## Inputs Reviewed

- Seed report: `issues/open/network-root-resolution.md` (also the lifecycle `seed_path`).
- `.claude/docs/reference-index.md` (partial: rows relevant to satellite-network, paths, and fixtures; unrelated skill rows omitted).
- Both consultant independent positions and both rebuttal addendums in `planning/claude.md` and `planning/codex.md`.
- Live surfaces listed under `## Grounding Anchors`.

## Findings

- `satellite-ledger.ts:57-58` is the runtime chokepoint for ledger, config, and deploy-readiness reads, but it is **not** the only divergent-root site. `force-reset.ts:25-35` carries its own copy, used by the `08-audit` archive rename (`force-reset.ts:97-98`) and the mkdir-based reset lock. A ledger-only fix would leave the divergent path live in runtime code and fail the acceptance criterion.
- The README (`.claude/workspaces/seo/satellite-network/README.md:58-59`) declares exactly two roots: control state under `.spec/workspaces/seo/satellite-network/<network_id>/` (ledgers, approvals, run metadata) and hard artifacts under `seo/satellite-network/<network_id>/<site_id>/`.
- `hooks/infrastructure/paths.ts` provides `rootSpecDir()` (honors the `TAMDOMA_TEST_SPEC_ROOT` override) and `resolveInRepo()` (follows the repo root / `CLAUDE_PROJECT_DIR`), but is deliberately domain-agnostic — it carries no satellite-network or per-workspace deliverable layout. The resolver composes those primitives rather than extending them.
- `.claude/workspaces/seo/satellite-network/lib/` is the package's established shared-helper home (`origin.ts`, `satellite-tokens.mjs`), and its exports use plain descriptive names without a package prefix.
- Sandbox asymmetry is real and load-bearing: `spec-sandbox-preload.ts` sets only `TAMDOMA_TEST_SPEC_ROOT`, while `createTempProjectRoot()` sets both `CLAUDE_PROJECT_DIR` and the spec root. `test-satellite-approve-trust-boundary.ts:12` and `test-satellite-network-blueprint.ts:697` already use the temp project root; `test-satellite-resume-force-reset.ts` and `test-satellite-network-orchestrator-wrapper.ts` do not. Because the artifact root composes from `resolveInRepo()`, re-pointing those two as they stand would write into the live checkout's `seo/` tree.
- `test-satellite-network-orchestrator-wrapper.ts:121-127` spawns `orchestrator-wrapper.ts` as a child process propagating only `TAMDOMA_TEST_SPEC_ROOT`. After conversion the child env must also carry `CLAUDE_PROJECT_DIR`, or the child resolves the artifact root outside the sandbox even when the parent is sandboxed.
- Fixture roots are dual-role today: the orchestrator-wrapper fixture writes `ledger.json` and `satellite-network-config.json` under the same variable it passes to `buildImageBootstrapHandoffInputs`/`buildDevBuildAstroHandoffInputs` as a site/artifact location. A single renamed variable would hide the two-root contract; each fixture needs distinct control and artifact values.
- Adding a hooks test to `hooks:selftest` costs two coordinated edits, not one: `test-hooks-selftest-sandbox-wiring.ts` pins the chain's exact target order against `BASELINE_TARGETS` + `SANCTIONED_ADDITIONS`, so the new file must be appended to `SANCTIONED_ADDITIONS` in the same position it takes in `package.json`. `test-spec-sandbox-paths.ts` and `test-temp-project-root.ts` are existing precedents of exactly this lane.
- `test-hooks-selftest-hermeticity.ts` fails any file under `.claude/hooks/tests/` that constructs a `.spec` path from a leading `'.spec'` literal or from `repoRoot()`/`process.cwd()`, outside a three-file sanctioned allowlist. The new layout test must express its expected control root as `path.join(<tempRoot>, '.spec', ...)`, which no pattern matches, so no allowlist entry is needed.
- `test-verify-script-graph.ts` constrains only the wrapper shapes of `hooks:verify`/`framework:verify` and their cores; it does not pin the inner test list, so `hooks:selftest` membership is free of graph-test churn.
- `test-audit-satellite-network/scripts/audit-core.ts` writes `network-deploy-readiness.json` under a handoff-provided `network_root`, while the approval gate reads it through the hardcoded divergent root — the producer/consumer split that makes the gate structurally unreachable.
- `cast-satellite-status-report` resolves `ledger.json`/`network-config.json` from handoff `network_root` input (`scripts/lib/state-types.ts:137-141`), not from the hardcoded root.

## Judge Synthesis

Both consultants converged on the core design before the forks were even weighed: the resolver belongs in the workspace package's `lib/`, composed from `rootSpecDir()` and `resolveInRepo()`, with `paths.ts` left domain-agnostic, the `seo` segment hardcoded rather than read from mutable orchestrator state, and every fixture consuming the resolver. That convergence is adopted as-is.

Three things changed during the rebuttal round, and all three are adopted:

1. **Codex's correction of the inheritance model wins on evidence.** Claude's independent position claimed `force-reset.ts` needed zero edits; the live file disproves it, and Claude conceded. The brief's own prior checklist carried the same false premise and is corrected here. The ownership mapping Codex proposed is also adopted on the merits: the per-site `08-audit` archive is site evidence and belongs under the artifact root, while `.force-reset.lock` coordinates a state mutation and belongs under the control root, since the README classifies orchestration and run metadata as control state.
2. **Codex's API shape wins over Claude's minimal one.** With only two root functions, every fixture and consumer re-decides which file lives under which root — the exact ambiguity this issue exists to kill. Named per-file helpers make the operator-settled mapping the resolver's contract instead of each caller's discipline. `forceResetLockPath` has one consumer and is therefore convention-keeping rather than deduplication; that cost is accepted so no root-mapping decision lives outside the resolver.
3. **Both consultants independently sharpened the fixture requirement from "verify" to "convert," and that is now a hard contract item.** Verification alone is provably insufficient: the shared preload never sets `CLAUDE_PROJECT_DIR`, so artifact-root writes from the two unsandboxed fixtures would land in the live checkout.

One real fork remained: whether the layout assertion gets a dedicated test file (Claude) or folds into an existing satellite test (Codex). **The dedicated file is adopted, with Codex's cost objection accepted as fact and priced in.** Claude's "one `package.json` line" estimate was wrong — the wiring test pins exact chain order, so registration is two coordinated edits. But that lane is explicitly sanctioned and has two direct precedents for exactly this kind of contract test, and the codebase's own convention is to give path-layout contracts their own named test (`test-workspace-paths.ts`, `test-spec-sandbox-paths.ts`, `test-workspace-pathing-migration.ts`). Folding the assertion into a behavioral satellite test would bury this issue's entire subject inside unrelated failure output. `hooks:selftest` membership is chosen over a standalone `framework:verify:core` entry because it earns coverage in both the hooks and framework lanes at no extra wiring.

Two implementation traps neither consultant surfaced are recorded in the checklist: the hermeticity classifier's constraint on how the new test may spell its expected control root, and the child-process env propagation in the orchestrator-wrapper fixture.

## Decision

Introduce `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` as the single source of satellite-network path truth, exporting:

- `networkControlRoot(networkId)` → `join(rootSpecDir(), 'workspaces', 'seo', 'satellite-network', networkId)`
- `networkArtifactRoot(networkId)` → `resolveInRepo('seo', 'satellite-network', networkId)`
- `networkLedgerPath(networkId)` → control root + `ledger.json`
- `networkConfigPath(networkId)` → control root + `satellite-network-config.json`
- `networkDeployReadinessPath(networkId)` → artifact root + `09-network/network-deploy-readiness.json`
- `siteArtifactRoot(networkId, siteId)` → artifact root + `<siteId>`
- `forceResetLockPath(networkId)` → control root + `.force-reset.lock`

The `'seo'` workspace segment is hardcoded, not read from `activeWorkspace()`: the package physically lives at `.claude/workspaces/seo/`, the README's declared roots are literal rather than workspace-parameterized, and routing through mutable orchestrator state would let an admin CLI invoked without an active workspace resolve a different root than the declaration.

Both divergent-root copies (`satellite-ledger.ts`, `force-reset.ts`) are deleted and replaced with resolver calls. All four fixtures consume the resolver with separate control and artifact values. The two spec-root-only fixtures are converted to `createTempProjectRoot()`. A dedicated `test-satellite-network-paths.ts` pins both resolved roots and the absence of any `deliverables` segment, registered at the end of the `hooks:selftest` chain.

## Detailed Checklist

- Resolver
  - [ ] Create `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` importing `rootSpecDir` and `resolveInRepo` from `.claude/hooks/infrastructure/paths.ts`; add no domain knowledge to `paths.ts` itself.
  - [ ] Export `networkControlRoot` and `networkArtifactRoot` exactly as specified in `## Decision`, with the `'seo'` segment hardcoded.
  - [ ] Export the five named file helpers (`networkLedgerPath`, `networkConfigPath`, `networkDeployReadinessPath`, `siteArtifactRoot`, `forceResetLockPath`), each composed from a root function so no caller re-decides ownership.
  - [ ] Confirm no `deliverables` segment appears anywhere in the new module.
- Runtime: `satellite-ledger.ts`
  - [ ] Delete the private `networkRoot()` (line 57) and private `ledgerPath()` (line 69).
  - [ ] Re-point `readNetworkLedger` and every writer (`writeGateOpenedAt`, `writeNetworkState`, `writeHaltReason`, `writeHaltReasons`, `writeHandoffState`, `appendPhaseLog`, `readLatestLedgerPhaseHash`, `readLedgerPhaseHashes`) through `networkLedgerPath`.
  - [ ] Re-point `readSatelliteConfig` through `networkConfigPath` and `readDeployReadiness` through `networkDeployReadinessPath`.
  - [ ] Leave ledger content, hashing, and phase-log semantics untouched.
- Runtime: `force-reset.ts`
  - [ ] Delete the private `networkRoot()`, `siteRoot()`, and `lockPath()` (lines 25-35).
  - [ ] Re-point the `08-audit` → `08-audit.failed.event-<N>` rename (lines 97-98) through `siteArtifactRoot(networkId, siteId)`.
  - [ ] Re-point lock acquire/release through `forceResetLockPath(networkId)` (control root), preserving the existing mkdir-based lock protocol, retry interval, and timeout exactly.
  - [ ] Keep ledger reads and phase-log writes flowing through the exported `satellite-ledger.ts` accessors.
- Runtime: inheriting consumers
  - [ ] Confirm approve/reject `resolve-gate.ts` and `orchestrator-wrapper.ts` need no path edits because they consume exported ledger accessors only — this claim now holds for these three files and no longer for `force-reset.ts`.
- Fixtures
  - [ ] `test-satellite-resume-force-reset.ts`: convert to `createTempProjectRoot()` before any resolver import, replace the line-12 divergent root with distinct control/artifact values from the resolver, and place ledger, config, site audit dirs, and the lock according to the settled mapping.
  - [ ] `test-satellite-network-orchestrator-wrapper.ts`: convert to `createTempProjectRoot()`; split the line-13 root so ledger/config write to the control root while the value passed to `buildImageBootstrapHandoffInputs`/`buildDevBuildAstroHandoffInputs` comes from the artifact side; add `CLAUDE_PROJECT_DIR` to the spawned child's env at line 127 alongside `TAMDOMA_TEST_SPEC_ROOT`.
  - [ ] `test-satellite-approve-trust-boundary.ts`: keep the existing temp-project harness; replace the line-44 divergent root with resolver calls, preserving the late-`require` ordering so `paths.ts` caches the sandboxed repo root.
  - [ ] `test-satellite-network-blueprint.ts`: replace the lines 331/437 literals with resolver calls — not with corrected literals — inside the existing `createTempProjectRoot` scope at line 697.
  - [ ] Re-check each fixture for import-order sensitivity: `paths.ts` caches the repo root, so both env variables must be set before the first import of any module that touches it.
- Regression test
  - [ ] Add `.claude/hooks/tests/test-satellite-network-paths.ts` using `createTempProjectRoot`, asserting `networkControlRoot(id)` equals `path.join(<tempRoot>, '.spec', 'workspaces', 'seo', 'satellite-network', id)`, `networkArtifactRoot(id)` equals `path.join(<tempRoot>, 'seo', 'satellite-network', id)`, each named file helper resolves to its settled root, and no resolved path contains a `deliverables` segment.
  - [ ] Spell the expected control root as `path.join(<tempRoot>, '.spec', ...)` — never a leading `'.spec'` literal, `repoRoot()`, or `process.cwd()` — so `test-hooks-selftest-hermeticity.ts` passes without an allowlist entry.
  - [ ] Append the new test to the `hooks:selftest` chain in `package.json` with the standard `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts <file>` shape.
  - [ ] Append the same path to `SANCTIONED_ADDITIONS` in `test-hooks-selftest-sandbox-wiring.ts` at the identical position; the wiring test compares the full ordered list.
- Verification
  - [ ] `bun run hooks:typecheck` passes.
  - [ ] `bun run hooks:verify` passes, including `hooks:selftest`, the sandbox-wiring test, and the hermeticity test.
  - [ ] `bun run test:satellite-network-blueprint` passes against canonical roots.
  - [ ] Repo-wide grep for `deliverables/seo/satellite-network` returns only the seed and issue artifacts — no runtime, fixture, or resolver occurrence.
  - [ ] Confirm the working tree has no new untracked files under the live checkout's `seo/` tree after the full test run (proves no fixture escaped its sandbox).
- Preservation
  - [ ] No behavior change to ledger content, hashing, phase-log semantics, lock protocol, or audit-archive naming — only path resolution moves.
  - [ ] Handoff-input-driven consumers keep their input-driven resolution, untouched.
  - [ ] `paths.ts` gains no satellite-network or deliverable-layout knowledge.

## Acceptance Criteria

- Ledger, deploy-readiness, and config reads used by human-gate approval resolve to the declared roots for a real network, with no artifact relocation: ledger and config from the control root, deploy-readiness from the artifact root's `09-network/`.
- `force-reset.ts` archives site audit output under the artifact root and takes its reset lock under the control root, with no local path construction remaining.
- No occurrence of a `deliverables/seo/satellite-network` network root remains in runtime code or test fixtures.
- A network built to the declared layout is approvable at the human gate without editing framework code or moving artifacts.
- All four fixtures construct networks at canonical roots through the shared resolver, holding separate control and artifact values, and every fixture that writes artifact-root files runs under a project-root sandbox.
- `test-satellite-network-paths.ts` pins both resolved roots and every named file helper to the README-declared layout and runs in `hooks:selftest`, so a runtime regression to a divergent root fails CI under a name that identifies the contract.

## Done Means

The framework's own approval and force-reset paths read a declared-layout network correctly, no test can write network artifacts into the live checkout, and CI fails under a named layout test if root resolution ever drifts from the declaration again.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for satellite-network, paths, and fixture rows (partial read: relevant rows only).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` - divergent private `networkRoot()`/`ledgerPath()` and the three read helpers.
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` - second divergent root copy (`networkRoot`, `siteRoot`, `lockPath`) plus the audit-archive rename and lock protocol.
- `.claude/workspaces/seo/satellite-network/README.md` - declared two-root layout (lines 58-59).
- `.claude/hooks/infrastructure/paths.ts` - `rootSpecDir`, `resolveInRepo`, `activeWorkspace`, and the cached repo-root detection the resolver composes.
- `.claude/workspaces/seo/satellite-network/lib/origin.ts` - naming and placement precedent for package-local shared helpers.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - fixture divergent roots (lines 331, 437) inside an existing `createTempProjectRoot` scope (line 697).
- `.claude/hooks/tests/test-satellite-resume-force-reset.ts` - fixture divergent root at line 12, no project-root sandbox.
- `.claude/hooks/tests/test-satellite-approve-trust-boundary.ts` - fixture divergent root at line 44, existing temp-project harness at line 12.
- `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` - fixture divergent root at line 13, dual-role root usage, child spawn env at line 127.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` - spec-root-only sandbox.
- `.claude/hooks/tests/harness/temp-project-root.ts` - `createTempProjectRoot` overriding both `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT`.
- `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts` - order-exact `hooks:selftest` target pinning via `BASELINE_TARGETS` + `SANCTIONED_ADDITIONS`.
- `.claude/hooks/tests/test-hooks-selftest-hermeticity.ts` - forbidden `.spec` construction patterns and the three-file sanctioned allowlist.
- `.claude/hooks/tests/test-workspace-paths.ts`, `.claude/hooks/tests/test-spec-sandbox-paths.ts` - precedents for dedicated path-contract tests.
- `.claude/hooks/tests/test-verify-script-graph.ts` - verification-script wrapper constraints (does not pin inner test lists).
- `package.json` - `hooks:selftest`, `hooks:verify:core`, `framework:verify:core`, `test:satellite-network-blueprint`.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` - gate consumer of `readDeployReadiness`/`readSatelliteConfig`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - handoff-input-driven producer of `network-deploy-readiness.json`.
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts` - handoff-input-driven ledger/config resolution (lines 137-141).

## Doc/Code Tensions

- This brief previously claimed `force-reset.ts` "inherits the corrected resolution with no local path logic." Live code diverges: `force-reset.ts:25-35` builds its own divergent root. Corrected in `## Scope`, `## Findings`, and the checklist during synthesis.
- The seed's grounding anchors use sanitized filenames: `scripts/pbn-ledger.ts` resolves to the live `scripts/satellite-ledger.ts`, and `hooks/tests/test-pbn-resume-force-reset.ts` resolves to the live `hooks/tests/test-satellite-resume-force-reset.ts`. Every asserted contract re-verified against the live files and confirmed.
- The seed names two fixture files carrying the divergent root; live grep found four (`test-satellite-approve-trust-boundary.ts:44` and `test-satellite-network-orchestrator-wrapper.ts:13` in addition). The seed's "no occurrence remains" acceptance already covers them; scope updated accordingly.
- The README declares homes for ledger (control state) and `09-network` artifacts (project root) but does not state where `satellite-network-config.json` lives; the runtime reads it from the (divergent) network root. Operator-settled in grill round 1: config is run metadata and lives under the control root.
- The README declares site artifacts under `seo/satellite-network/<network_id>/<site_id>/` but says nothing about coordination locks. Settled during synthesis: `.force-reset.lock` is mutation-coordination state, so it maps to the control root rather than to shipped site output.
- `.claude/docs/reference-index.md` has no row for `scripts/satellite-ledger.ts` itself (the workspace umbrella row at `.claude/workspaces/seo/satellite-network/` covers scripts collectively); noted as index granularity, not drift.

## Addendum Log

- Imported from portable seed `issues/open/network-root-resolution.md`; grounding re-verified against live surfaces; two additional fixture files added to scope.
- Grill round 1: operator settled config→control root, handoff-input consumers out of scope, hard cut for old-root state.
- Planning synthesis: both consultant positions and rebuttals merged; resolver home and hardcoded `seo` segment adopted by convergence; Codex's `force-reset.ts` correction and named-helper API adopted; fixture requirement hardened from verify to convert; dedicated layout test adopted over folding into an existing test with its real two-file wiring cost recorded; hermeticity and child-env traps added.
