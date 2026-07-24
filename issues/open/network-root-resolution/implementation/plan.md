# Implementation Brief

## Inherited Intent Snapshot

- Requested change: single canonical satellite-network root resolver derived from the blueprint's declared two-root layout, consumed identically by runtime and fixtures.
- Execution outcome sought: a declared-layout network is approvable at the `network-human-gate` by framework scripts; CI fails on future root drift under a name that identifies the contract.
- Why this implementation matters now: the blueprint's one human checkpoint currently fails closed on a structurally unreachable path.
- Constraints and exclusions: no artifact relocation; no consumer-local patches; no fallback or migration for state at the divergent root; hook-state desync out of scope; handoff-input-driven consumers untouched.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: planning synthesis approved; execution begins on approval of this brief.

## Implementation Scope

Seven files change, in three lanes.

- **New resolver (1 file):** `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`.
- **Runtime owners (2 files):** `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` and `.claude/skills/admin-satellite-resume/scripts/force-reset.ts`. These are independent path owners — force-reset imports ledger accessors but builds its own roots, so a ledger-only change leaves the divergent path live.
- **Fixtures (4 files):** `.claude/hooks/tests/test-satellite-resume-force-reset.ts`, `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts`, `.claude/hooks/tests/test-satellite-approve-trust-boundary.ts`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.
- **Regression contract (3 edits):** new `.claude/hooks/tests/test-satellite-network-paths.ts`, plus its two coordinated registration edits in `package.json` and `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts`.

## Non-Goals

- No edit to `.claude/hooks/infrastructure/paths.ts`. It stays domain-agnostic; the resolver composes its primitives.
- Scoped edit to `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`: phase inputs named `satellite-network-config.json` and `ledger.json` resolve through canonical helpers because focused tests failed `ENOENT` without it; broader mixed-level input ownership remains deferred.
- No edit to approve/reject `resolve-gate.ts`; both consume exported ledger accessors only.
- No change to handoff-input-driven resolution in `cast-satellite-status-report` or `test-audit-satellite-network` audit-core.
- No behavior change to ledger content, hashing, phase-log semantics, lock protocol, retry/timeout values, or audit-archive naming. Only path resolution moves.
- No fallback read, no migration shim, no dual-write to both roots. Hard cut.
- No opportunistic rename of the wrapper's `siteRoot` parameter, and no "correction" of fixtures that pass a network-level value into it.
- No edit to `BASELINE_TARGETS` in the wiring test.

## Deliverables

1. `lib/network-paths.ts` exporting exactly the seven functions settled in `planning/plan.md` `## Decision`, with `'seo'` hardcoded and no `deliverables` segment.
2. `satellite-ledger.ts` with `networkRoot()` and `ledgerPath()` deleted and every read/write routed through the resolver.
3. `force-reset.ts` with `networkRoot()`, `siteRoot()`, and `lockPath()` deleted and archive/lock paths routed through the resolver.
4. Four fixtures holding explicitly separate control and artifact bindings, all four under a project-root sandbox.
5. `test-satellite-network-paths.ts` registered in the `hooks:selftest` chain at the tail of both pinned lists.

## Judge Synthesis

Both consultants converged on the substance before the forks were weighed: the resolver's home, its composition from `rootSpecDir()`/`resolveInRepo()`, the ownership routing (ledger, config, and lock to control; deploy-readiness and site audit archives to artifact), and the requirement that all four fixtures convert rather than merely verify. Codex asserted the routing; Claude checked it against the settled decision line by line and adopted it without amendment, including the one non-obvious case where `readDeployReadiness` crosses to the artifact root while its sibling reads stay on control. That convergence is adopted whole.

Five real forks remained. Two were conceded inside the rebuttal round and are recorded as settled; three needed a judgement.

**Fork 1 — does this issue also migrate `orchestrator-wrapper.ts` phase-input resolution? Resolved: no, with Codex's finding recorded as a real defect and a follow-up.** Claude argued the artifact-side loss of `satellite-network-config.json` is safe because both decisions hash the identical path list. Codex argued that only proves two missing-file hashes are equal and does not preserve the production invalidation contract, and proposed threading `networkId` into `phaseInputPaths` to resolve config and ledger through the resolver. Live code settles it against both framings. `phaseInputPaths` joins *every* map entry to one `siteRoot`, and `phase-input-map.json` already mixes three ownership levels: `per-site-authority-links` pairs network-level `satellite-network-config.json` with site-level `03-ia/site-tree.json`; `per-site-audit` pairs site-level `07-build/dist` with network-level `09-network/link-plan.json`; `network-status-and-drip` pairs a control-root file with an artifact-root file. No single value of `siteRoot` satisfies those entries today, before this issue touches anything. Further, `decidePhaseRun` and `decideAndRecordPhaseRun` have zero non-fixture callers in the tree — the only production entry point of the wrapper module is the `image-bootstrap-handoff-inputs` CLI documented at `runbook.md` step 8, which never reads the map. So there is no live invalidation contract to regress, and Codex's proposed fix would special-case two filenames inside the wrapper while leaving the mixed-level entries broken — reintroducing a path-ownership decision outside the resolver, which is the exact failure mode this issue exists to end. Claude's conclusion stands; Claude's *reasoning* does not, and is replaced: the loss is acceptable because the surface is unreached in production and already structurally broken, not because two missing files hash alike. The defect is recorded in `## Doc/Code Tensions` and as a follow-up in `## Rollout Notes`.

**Fork 2 — explicit child-env propagation? Resolved: do not touch the child env.** Codex's slice 3 asked fixtures to pass both `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` to child processes; Codex withdrew this in its own rebuttal after Claude showed the orchestrator-wrapper child env is `{ ...process.env, TAMDOMA_TEST_SPEC_ROOT: rootSpecDir() }` over a `process.env` the harness has already mutated, and the force-reset spawn passes no `env` at all. The explicit key changes nothing and pulls the fixture into the hermeticity suite's child-rebind scan window. Settled by concession; the checklist states the prohibition positively so an executor does not re-add it.

**Fork 3 — blanket late-`require`? Resolved: narrower rule.** Codex asked path-dependent modules to load through the trust-boundary test's late-`require` shape; Codex withdrew this after Claude's probe showed `detectRepoRoot()` populates its cache on first *call*, with nothing resolving at module scope in either relevant import graph. The trust-boundary test's late-`require` sits after a `process.chdir`, a different concern, and the blueprint script chdirs while importing statically and still resolves correctly. The binding rule is: `createTempProjectRoot()` must precede the first resolver *call*. Existing import shapes are left alone.

**Fork 4 — four slices with verification after each, or a two-commit split? Resolved: Codex's commit topology, Claude's verification boundaries.** Codex is right that commit topology is merge mechanics and does not belong in the execution contract; the whole change is acceptance-coupled and no intermediate state is independently shippable. Claude is right that "focused verification after each slice" cannot hold: the moment `satellite-ledger.ts` reads the control root, all four fixtures still write the divergent root and fail with `ENOENT` from `readJson`, which propagates the raw fs error with no path context. The brief therefore keeps four authoring slices but declares three verification gates — after slice 1, after slices 2+3 together, after slice 4 — and says nothing about commits.

**Fork 5 — two variables or three roles in the blueprint fixture? Resolved: three, named explicitly.** Both consultants agreed a single renamed variable preserves the bug. Codex specified "distinct control and artifact variables"; Claude showed that under-specifies the blueprint, where `FixtureRun.networkRoot` is simultaneously a control location, an artifact location, and the value passed as the wrapper's `siteRoot` argument. That third role is not a location — `hashPhaseInputs` folds the path *string* into the recorded `input_hash`, so the argument's value determines the hash and `00-network/persona-seeds.json` must resolve under whatever is passed. A two-variable split leaves it undecided, and choosing wrong silently converts the changed-input assertion at lines 554-555 into a comparison of two missing files. The brief fixes all three roles by line number. Codex's own "fixture variable collapse" risk named this hazard for the wrapper fixture; it is now carried into the blueprint, where the collapse is worst.

Two smaller gaps from Claude's rebuttal are adopted into the checklist: the `node:path` `join` import in `satellite-ledger.ts` becomes unused after migration (and so does `rootSpecDir`, since all four `join(` sites in that file are root compositions), and converting the blueprint introduces a cross-lane import from `.claude/workflow/scripts/` into the workspace package on a file no `hooks:selftest` target covers, so `test:satellite-network-blueprint` must run before the full suites rather than be assumed inside them.

## Risks

- **Partial-split silence.** A half-converted fixture fails with `ENOENT` from `readJson` and no path context. Mitigation: convert each fixture file completely in one edit, then run that fixture immediately.
- **Live-checkout artifact writes.** If a resolver call ever precedes `createTempProjectRoot()`, `detectRepoRoot()` pins the real checkout permanently for that process and the fixture writes into the working tree's `seo/` tree. Mitigation: temp root at module top in both converted fixtures, plus the containment assertion in the new test, plus the post-run untracked-file check.
- **Blueprint three-role collapse.** Splitting `FixtureRun.networkRoot` into two fields leaves the wrapper argument undecided; lines 554 and 555 must resolve against the same value or the changed-input test asserts nothing. Mitigation: the per-line mapping below.
- **`rmSync` half-cleanup.** Each fixture currently deletes one tree. Missing the second leaves state in the temp root (harmless) or, if the sandbox ever fails, in the checkout (not harmless).
- **Order-exact registration drift.** Appending to `hooks:selftest` without appending at the identical index of `SANCTIONED_ADDITIONS` fails with a full-array diff, not a one-line hint. `expected` is `[...BASELINE_TARGETS, ...SANCTIONED_ADDITIONS]`, so "the same position" has exactly one valid value: the tail of both.
- **Hermeticity false failure.** The new test must spell its expected control root as `path.join(<tempRoot>, '.spec', ...)`. The scan root is `.claude/hooks/tests` only, and its three allowlist entries include no satellite fixture, so the new test must pass unaided. The blueprint's leading `'.spec'` literals sit outside the scanned lane, which is why they have survived; migrating that file earns no allowlist relief and carries no hermeticity risk.
- **Trust-boundary reset asymmetry.** `resetFixture()` deletes `<tempRoot>/.spec` between tests, so the artifact-root file now falls outside the reset scope. `writeFixture()` rewrites all three every test, so behavior holds — but the asymmetry must be deliberate.
- **Stranded divergent state.** Any existing `.spec/workspaces/seo/deliverables/seo/satellite-network/` tree becomes unreferenced after this change. Accepted by the planning hard-cut decision; called out in `## Rollout Notes` so an operator is not left guessing why a network went quiet.

## Ordered Execution Structure

Four authoring slices, three verification gates. Commit topology is left to the executor and is not part of this contract.

### Slice 1 — Resolver (verification gate A)

Create `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`, importing `rootSpecDir` and `resolveInRepo` via `../../../../hooks/infrastructure/paths` — the same specifier depth `scripts/satellite-ledger.ts` already uses, since `lib/` and `scripts/` sit at equal depth. Plain descriptive export names with no package prefix, matching `lib/origin.ts`. Export the seven functions exactly as settled in `planning/plan.md` `## Decision`.

Gate A: `bun run hooks:typecheck` passes.

### Slice 2 — Runtime owners

`satellite-ledger.ts`: delete `networkRoot` (57) and `ledgerPath` (69); route `readNetworkLedger` and every writer to `networkLedgerPath`, `readSatelliteConfig` to `networkConfigPath`, and `readDeployReadiness` to `networkDeployReadinessPath` — the last is the only call that crosses to the artifact root. All four `join(` sites in the file are root compositions, so both `join` and `rootSpecDir` become unused imports and must be dropped.

`force-reset.ts`: delete `networkRoot`/`siteRoot`/`lockPath` (25-35); the archive rename (97-98) takes `siteArtifactRoot(networkId, siteId)`; lock acquire (69) and release (122) take `forceResetLockPath(networkId)`. The lock is per-network, so the helper's single argument is correct. Leave `lockRetryMs`, `lockTimeoutMs`, the ticket queue, and the `mkdir`/`rm` protocol byte-identical.

### Slice 3 — Fixtures (verification gate B covers slices 2 and 3 together)

Each fixture holds distinct `controlRoot` and `artifactRoot` bindings and cleans up both.

- `test-satellite-resume-force-reset.ts`: `createTempProjectRoot('satellite-resume-force-reset-')` at module top, replacing the line-12 composition; `ledger.json` through `networkLedgerPath`; `writeAudit` under `siteArtifactRoot(networkId, siteId)`; both `rmSync` sites (33, 128) cover both roots; `project.cleanup()` at exit. No env change to `runForceResetCli`.
- `test-satellite-network-orchestrator-wrapper.ts`: `createTempProjectRoot` at module top; `satellite-network-config.json` and `ledger.json` to the control root; `00-network/persona-seeds.json` and every value passed to the wrapper and its CLI to `networkArtifactRoot(networkId)`; the line-150 `existsSync(join(networkRoot, 'ledger.json'))` assertion moves to the control path; both `rmSync` sites (21, 151) cover both roots. Leave the child `env` spread exactly as it is.
- `test-satellite-approve-trust-boundary.ts`: keep the existing harness, the late-`require` block, and the `process.chdir` ordering untouched; replace the line-44 literal — config and ledger to control, `09-network/network-deploy-readiness.json` to artifact.
- `test-satellite-network-blueprint.ts`: `validateCheckpointBehavior` (331-368) splits config/ledger to control and `09-network` to artifact. `FixtureRun.networkRoot` becomes three explicit bindings:
  - **control** — config write (443), ledger write (451), ledger reads (502, 515, 529, 548, 573, 575).
  - **artifact** — `00-network/persona-seeds.json` (450), per-site `08-audit/deploy-readiness.json` (458), `09-network/network-deploy-readiness.json` (476).
  - **wrapper argument** — the `decideAndRecordPhaseRun` calls (535, 547, 555) receive the artifact value, preserving today's network-level semantics. Line 554 mutates `00-network/persona-seeds.json` under that same artifact value, so the changed-input assertion continues to compare a real file against itself.

Gate B: the three hook fixtures pass individually under `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts <file>`, then `bun run test:satellite-network-blueprint` passes, then `bun run hooks:typecheck` passes.

### Slice 4 — Regression contract (verification gate C)

Add `.claude/hooks/tests/test-satellite-network-paths.ts` using `createTempProjectRoot` and the shared `test`/`finish`/`assert` harness. Append it to the `hooks:selftest` chain in `package.json` and to `SANCTIONED_ADDITIONS` at the identical tail position.

Gate C: `bun run hooks:verify` passes, including the sandbox-wiring and hermeticity tests, and `git status --porcelain` shows no untracked files under `seo/`.

### Quality Self-Check

The diff-bounded inventory is twelve files: the new resolver and focused test; the ledger, force-reset, wrapper, and blueprint TypeScript surfaces; three converted hook fixtures; the selftest wiring test; `package.json`; and the reference index. Manual TypeScript-band measurement found the seven new resolver functions at cyclomatic complexity 1, nesting 0, three physical lines, and one parameter except `siteArtifactRoot` with two. The changed `phaseInputPaths` measures cyclomatic complexity 3 from two conditional expressions, nesting 0, eight physical lines, and three parameters. Changed fixture setup/write/read helpers remain cyclomatic complexity 1 except `setUpFixtureRun`, which measures 2 from one loop, nesting 1, 34 physical lines, and zero parameters; modified validation functions add no new decisions and remain below complexity 10, nesting 4, size 50, and parameter 3 bands. Force-reset and ledger edits replace path expressions without adding decisions, nesting, parameters, or function length. Cognitive complexity was not measured because no compatible Sonar analyzer is installed; maintainability index was not measured because Halstead inputs were not computed. Duplicate-line density was not numerically measured because no clone analyzer is installed; manual review found no qualifying 100-token/10-line clone family. Reference searches show every new export is consumed and no dead export, dependency, or representable state was added. Churn is proportional, naming and placement match package-local `lib` precedent, and the malformed initial reference-index insertion was repaired during QA. The simple-design scan found explicit intent, one ownership source, no speculative abstraction, and no information-free comments. Execution speed has no declared timing budget, so it was not benchmarked; qualitative review found constant-time path composition and no new hot loop. AQ-SPEED-01 records the absent timing budget only; no measured advisory threshold was exceeded.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-24
- Checked by agent: Codex
- Checker LLM: Codex API session
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: not yet merge-ready
- Summary: Functionally clean after repairing the malformed reference-index row. Focused tests, blueprint tests, and typecheck pass; full verification is accepted with a baseline disposition: the worktree snapshot fails an unrelated SubagentStart runbook parity test while the same focused test passes in the current control root.

#### Fix Checklist
- [x] Baseline disposition: `hooks:verify` reaches an unrelated `test-subagentstart-libraries` parity failure in the worktree snapshot; the same focused test passes in the current control root, so the failure is not caused by this issue.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SPEED-01 — low — Execution speed — no timing budget is declared, so no wall-time threshold was measured; qualitative review found no new hot loop or repeated expensive computation.


## Regression Checklist

- Pre-flight
  - [ ] `git status --porcelain` confirms no untracked files under `seo/` before starting.
  - [ ] `bun run hooks:verify` and `bun run test:satellite-network-blueprint` pass on the unmodified tree.
- Slice 1: resolver
  - [x] Create `lib/network-paths.ts` with the seven exports from `planning/plan.md` `## Decision`, importing `rootSpecDir`/`resolveInRepo` via `../../../../hooks/infrastructure/paths`.
  - [x] Hardcode `'seo'`; do not import `activeWorkspace`.
  - [x] Confirm no `deliverables` segment and no re-export of `paths.ts` internals.
  - [x] Gate A: `bun run hooks:typecheck` passes.
- Slice 2: runtime
  - [x] `satellite-ledger.ts`: delete `networkRoot` (57) and `ledgerPath` (69); route `readNetworkLedger`, `writeGateOpenedAt`, `writeNetworkState`, `writeHaltReason`, `writeHaltReasons`, `writeHandoffState`, `appendPhaseLog`, `readLatestLedgerPhaseHash`, `readLedgerPhaseHashes` through `networkLedgerPath`.
  - [x] `satellite-ledger.ts`: `readSatelliteConfig` → `networkConfigPath`; `readDeployReadiness` → `networkDeployReadinessPath`.
  - [x] `satellite-ledger.ts`: drop the now-unused `join` and `rootSpecDir` imports.
  - [x] `force-reset.ts`: delete `networkRoot`/`siteRoot`/`lockPath` (25-35); archive rename (97-98) → `siteArtifactRoot`; lock acquire (69) and release (122) → `forceResetLockPath`.
  - [x] `force-reset.ts`: confirm `lockRetryMs`, `lockTimeoutMs`, the ticket queue, and the `mkdir`/`rm` calls are byte-identical to the pre-change file.
  - [x] Confirm approve/reject `resolve-gate.ts` need no edits; wrapper scope is limited to canonical config/ledger phase-input resolution required by live tests.
- Slice 3: fixtures
  - [x] `test-satellite-resume-force-reset.ts`: temp project root at module top; ledger on control; `writeAudit` on `siteArtifactRoot`; both `rmSync` sites cover both roots; `project.cleanup()` at exit; `runForceResetCli` env untouched.
  - [x] `test-satellite-network-orchestrator-wrapper.ts`: temp project root at module top; config + ledger on control; `00-network/persona-seeds.json` and every wrapper/CLI root argument on `networkArtifactRoot`; line-150 assertion on the control path; both `rmSync` sites cover both roots.
  - [x] `test-satellite-network-orchestrator-wrapper.ts`: leave the child `env` spread unchanged — do not add an explicit `CLAUDE_PROJECT_DIR` key.
  - [x] `test-satellite-approve-trust-boundary.ts`: replace the line-44 literal; config + ledger on control, `09-network` on artifact; keep the late-`require` block and `process.chdir` ordering untouched.
  - [x] `test-satellite-network-blueprint.ts`: split `validateCheckpointBehavior`'s root and `FixtureRun.networkRoot` per the three-role mapping; keep 554 and 555 on the same artifact value.
  - [x] In every converted fixture, confirm `createTempProjectRoot()` precedes the first resolver *call*.
  - [x] Repo-wide grep confirms zero `deliverables', 'seo', 'satellite-network` and `deliverables/seo/satellite-network` occurrences outside `issues/`.
  - [x] Gate B: the three hook fixtures pass individually under the preload; `bun run test:satellite-network-blueprint` passes; `bun run hooks:typecheck` passes.
- Slice 4: regression test
  - [x] Add `.claude/hooks/tests/test-satellite-network-paths.ts` using `createTempProjectRoot` and the shared harness.
  - [x] Assert `networkControlRoot(id)` equals `path.join(project.root, '.spec', 'workspaces', 'seo', 'satellite-network', id)` — never a leading `'.spec'` literal, `repoRoot()`, or `process.cwd()`.
  - [x] Assert `networkArtifactRoot(id)` equals `path.join(project.root, 'seo', 'satellite-network', id)` and that it starts with `project.root`.
  - [x] Assert each of the five named file helpers resolves under its settled root with its settled filename.
  - [x] Assert no resolved path contains a `deliverables` segment.
  - [x] `project.cleanup()` before `finish()`.
  - [x] Append the file to the `hooks:selftest` chain in `package.json` with the standard `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts <file>` shape.
  - [x] Append the identical path to the tail of `SANCTIONED_ADDITIONS`; do not edit `BASELINE_TARGETS`.
  - [ ] Gate C: `bun run hooks:verify` passes; `git status --porcelain` shows no untracked files under `seo/`.
- Preservation
  - [x] No change to ledger content, hashing, phase-log semantics, lock protocol, retry/timeout values, or audit-archive naming.
  - [x] `paths.ts` unmodified.
  - [x] `orchestrator-wrapper.ts` changed only for canonical config/ledger phase-input resolution required by live tests; broader mixed-level resolution remains deferred.
  - [x] Handoff-input-driven consumers untouched.
  - [x] No new file under the live `seo/` tree at any point.

## Rollout Notes

- Hard cut, no migration. Any `.spec/workspaces/seo/deliverables/seo/satellite-network/<network_id>/` tree in a live checkout becomes unreferenced the moment this lands. A network whose state lives there will read as absent, not as corrupt. Manual remediation is out of scope for this issue; the operator note is simply that the old tree is now dead and its contents must be moved by hand if any network depended on it.
- Follow-up to open after this issue closes: `phase-input-map.json` declares inputs at three different ownership levels but `phaseInputPaths` joins all of them to one `siteRoot`. `per-site-authority-links`, `per-site-audit`, and `network-status-and-drip` cannot be satisfied by any single root value. This predates the present issue and has no live production caller, so it is out of scope here — but it should not be lost.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` is covered only by `test:satellite-network-blueprint`, not by any `hooks:selftest` target. That script must be run explicitly at gate B; `hooks:verify` will not catch a break there.

## Done Means

The framework's own approval and force-reset paths read a declared-layout network correctly, no fixture can write network artifacts into the live checkout, and `hooks:selftest` fails under a named layout test if root resolution ever drifts from the README declaration again.

## Grounding Anchors

- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` - divergent `networkRoot`/`ledgerPath`, the three read helpers, and the four `join(` root-composition sites that make `join`/`rootSpecDir` unused after migration.
- `.claude/skills/admin-satellite-resume/scripts/force-reset.ts` - second divergent root copy plus archive rename and mkdir lock protocol.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - `phaseInputPaths` single-root join, `decidePhaseRun`, `decideAndRecordPhaseRun`, and the `image-bootstrap-handoff-inputs` CLI entry point.
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` - the three-level input declaration behind fork 1.
- `.claude/hooks/infrastructure/phase-precondition.ts` - `hashPhaseInputs` folding the path string into the hash; `evaluatePhaseInputs`.
- `.claude/hooks/infrastructure/paths.ts` - `rootSpecDir`, `resolveInRepo`, `detectRepoRoot` call-time caching.
- `.claude/workspaces/seo/satellite-network/lib/origin.ts` - naming and placement precedent for package-local helpers.
- `.claude/workspaces/seo/satellite-network/runbook.md` - step 8's wrapper CLI invocation and the phase-precondition description.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - `setUpFixtureRun`, `FixtureRun`, `validateCheckpointBehavior`, `validateIdempotencyWithInputChange`, `validateIdempotencyChangeReruns`.
- `.claude/hooks/tests/test-satellite-resume-force-reset.ts` - `writeAudit`, `writeFixture`, `runForceResetCli`.
- `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` - dual-role root and child spawn env.
- `.claude/hooks/tests/test-satellite-approve-trust-boundary.ts` - `resetFixture`, `writeFixture`, late-`require` block.
- `.claude/hooks/tests/harness/temp-project-root.ts` - `createTempProjectRoot` binding both roots via `process.env` mutation.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` - spec-root-only sandbox.
- `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts` - `BASELINE_TARGETS` + `SANCTIONED_ADDITIONS` order-exact pinning.
- `.claude/hooks/tests/test-hooks-selftest-hermeticity.ts` - `TEST_ROOT` scan scope, `SANCTIONED_CONSTRUCTION_PROOFS`, `FILESYSTEM_SPEC_PATTERNS`.
- `package.json` - `hooks:selftest`, `hooks:verify`, `test:satellite-network-blueprint`.
- `.claude/docs/reference-index.md` - lookup surface for satellite-network, paths, and fixture rows (not consulted during the implementation synthesis pass; inherited from planning).

## Doc/Code Tensions

- **New, exposed during implementation synthesis.** `phase-input-map.json` declares inputs at three ownership levels — control-root files (`satellite-network-config.json`, `ledger.json`), network-artifact files (`00-network/persona-seeds.json`, `09-network/*`), and site-artifact files (`01-persona/*`, `07-build/dist`) — while `orchestrator-wrapper.ts` `phaseInputPaths` joins every one of them to a single `siteRoot`. `per-site-authority-links`, `per-site-audit`, and `network-status-and-drip` therefore cannot all resolve under any single value, independent of this issue's root change. `decidePhaseRun` and `decideAndRecordPhaseRun` have no non-fixture callers, so the map is exercised only by `test-satellite-network-blueprint.ts` and `test-satellite-network-orchestrator-wrapper.ts`. Recorded here and carried to `## Rollout Notes` as a follow-up; explicitly not fixed in this issue.
- **Corrected during implementation synthesis.** `planning/plan.md` `## Detailed Checklist` instructs adding `CLAUDE_PROJECT_DIR` to the orchestrator-wrapper child env at line 127. Live code already propagates it via `{ ...process.env, ... }` over a `process.env` that `createTempProjectRoot()` has mutated. The instruction is superseded by an explicit prohibition in this brief's checklist.
- **Corrected during implementation synthesis.** `planning/plan.md` says both env variables must be set "before the first import of any module that touches" the repo root. `detectRepoRoot()` caches on first *call*, not at import; nothing in `paths.ts` resolves at module scope. The binding rule is call-ordering, not import-ordering, and this brief states it that way.
- **Sharpened during implementation synthesis.** `planning/plan.md` requires "separate control-root and artifact-root values" per fixture. In `test-satellite-network-blueprint.ts` that is insufficient: `FixtureRun.networkRoot` also serves as the wrapper's `siteRoot` argument, whose string value determines the recorded `input_hash`. This brief fixes all three roles by line number.
- Planning-phase tensions (seed filename sanitization, the two additional fixture files, the README's silence on config and lock homes, and the reference-index granularity note) remain recorded in `planning/plan.md` `## Doc/Code Tensions` and are not restated here.

## Addendum Log

- Scaffold created at portable seed import.
- Both consultants wrote independent implementation positions and one rebuttal round each.
- Implementation synthesis: converged design adopted whole; fork 1 resolved against a wrapper edit on the evidence that the phase-input map is already multi-level and has no production caller, with the defect recorded and deferred; forks 2 and 3 settled by Codex's concessions and stated as positive prohibitions; fork 4 split — Codex's commit-topology exclusion adopted, Claude's three-gate verification boundary adopted; fork 5 resolved to a three-role blueprint mapping stated by line number; the unused `join`/`rootSpecDir` imports and the cross-lane blueprint coverage gap folded into the checklist.
- 2026-07-24 review cycle — Checked by agent: Codex; Checker LLM: Codex API session; Addendum authored by: Codex; repaired one malformed reference-index row, found no remaining implementation defect, and recorded one full-verification gap plus one advisory item with cognitive-complexity, MI, duplicate-density, and timing measurement gaps.
