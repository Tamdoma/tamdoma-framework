# Position

The brief is correct that the runtime fix is localized: `networkRoot()` is the single chokepoint every ledger, deploy-readiness, and config accessor composes from, so removing the divergent `deliverables/seo` segment is one function's change once a canonical resolver exists (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`). The real planning decisions are the two open forks: where the resolver lives, and how the regression assertion is expressed. Both should be settled by host-codebase fit, and the codebase gives clear answers for each.

Three placement facts drive fork 1:

- `hooks/infrastructure/paths.ts` is deliberately domain-agnostic — it knows `.spec`, workspaces generically, and the repo root, but carries no satellite-network or `seo`-domain layout knowledge anywhere (`.claude/hooks/infrastructure/paths.ts`). Teaching it the satellite-network layout would leak one workspace package's domain into framework-wide infrastructure.
- The workspace package already has a shared-helper home: `.claude/workspaces/seo/satellite-network/lib/` holds `origin.ts` and `satellite-tokens.mjs` — helpers consumed across the package without being ledger IO (`.claude/workspaces/seo/satellite-network/lib/`).
- `satellite-ledger.ts` is a consumer of the layout, not its owner: fixtures that need only path construction would have to import a module whose exports are ledger read/write IO plus `hash-canonical` if the resolver lived there (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`).

Two harness facts drive fork 2:

- The three satellite hooks tests are already registered in the `hooks:selftest` chain, and `hooks:verify` runs `hooks:selftest` via `hooks:verify:core` — so any hooks test file added to that chain is automatically part of framework verification (`package.json`, `hooks:selftest` / `hooks:verify:core`).
- `createTempProjectRoot` overrides both `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT`, so a resolver composed from `rootSpecDir()` and `resolveInRepo()` resolves both the control root and the artifact root inside the sandbox with no new test plumbing (`.claude/hooks/tests/harness/temp-project-root.ts`).

# Recommended Direction

**Fork 1 — resolver home: a new `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`.**

Export two functions composed from existing `paths.ts` primitives:

- `networkControlRoot(networkId)` → `join(rootSpecDir(), 'workspaces', 'seo', 'satellite-network', networkId)`
- `networkArtifactRoot(networkId)` → `resolveInRepo('seo', 'satellite-network', networkId)`

Rationale, in order of weight:

1. `lib/` is the package's established shared-helper location (`origin.ts`, `satellite-tokens.mjs` precedent), so this adds no new placement convention (`.claude/workspaces/seo/satellite-network/lib/`).
2. Path-only consumers — all four fixtures — import path construction without dragging in ledger IO; `satellite-ledger.ts` becomes just another consumer, which is exactly the seed's "single canonical source consumed by everyone" contract.
3. `paths.ts` stays domain-agnostic; no absence-of-primitive problem arises because the resolver composes the primitives `paths.ts` already exports (`rootSpecDir`, `resolveInRepo`) rather than duplicating root detection (`.claude/hooks/infrastructure/paths.ts`).

Hardcode the `'seo'` workspace segment in the resolver rather than routing through `activeWorkspace()`/`workspaceSpecDir()`: the package physically lives at `.claude/workspaces/seo/` so the segment is intrinsic to the package, and `activeWorkspace()` reads orchestrator `state.md` frontmatter at runtime — making root resolution depend on mutable orchestrator state would let an admin CLI invoked without an active workspace resolve a different root than the README declares (`.claude/hooks/infrastructure/paths.ts`, `activeWorkspace`). The README's declared roots are literal, not workspace-parameterized (`.claude/workspaces/seo/satellite-network/README.md:58-59`).

In `satellite-ledger.ts`, delete `networkRoot()` and re-point per the operator-settled mapping: `ledgerPath` and `readSatelliteConfig` compose from `networkControlRoot`, `readDeployReadiness` from `networkArtifactRoot(networkId)` + `09-network/network-deploy-readiness.json`. All four downstream runtime consumers (approve/reject `resolve-gate.ts`, `force-reset.ts`, `orchestrator-wrapper.ts`) inherit the fix with zero edits because they call the exported accessors, not the path function (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`).

**Fork 2 — regression assertion: a dedicated hooks test registered in the `hooks:selftest` chain.**

Add `.claude/hooks/tests/test-satellite-network-paths.ts` under `createTempProjectRoot`, asserting three things: `networkControlRoot(id)` equals `<root>/.spec/workspaces/seo/satellite-network/<id>`, `networkArtifactRoot(id)` equals `<root>/seo/satellite-network/<id>`, and neither resolved path contains a `deliverables` segment. Register it in the `hooks:selftest` chain in `package.json`, which makes it part of `hooks:verify` with no separate verify wiring (`package.json`, `hooks:verify:core`). This dissolves the fork's either/or: the assertion is expressed as a fixture-style test, and the existing chain wiring is what puts it in framework verification.

Fixture re-pointing: all three hooks-test fixtures replace their literal `join(..., 'deliverables', 'seo', ...)` roots with resolver calls (the trust-boundary test already sets up the exact env the resolver honors before its `require` calls, so import ordering is preserved) (`.claude/hooks/tests/test-satellite-approve-trust-boundary.ts`). The blueprint test builds paths with literal `join` inside its own temp layout; re-point it through the resolver with the harness env set rather than re-pinning fresh literals (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`).

# Risks

- **Silent literal re-pinning in the blueprint test.** `test-satellite-network-blueprint.ts` constructs its layout with raw `join('.spec', ...)` segments; if the re-point merely swaps the literal string for the *new* literal string instead of calling the resolver, the fixture-coupling defect class survives with a corrected value. Mitigation: the acceptance criterion "fixtures construct networks at canonical roots **through the shared resolver**" must be checked per-file at review, not by grep alone (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`).
- **Artifact-root writes escaping the sandbox.** After the fix, deploy-readiness fixtures write under the project-root artifact root. Any fixture not running under `createTempProjectRoot` (or an equivalent `CLAUDE_PROJECT_DIR` override) would write into the real repo. The trust-boundary test already uses the harness; the resume/force-reset and orchestrator-wrapper fixtures must be verified to run under an override before their deploy-readiness/audit writes are re-pointed (`.claude/hooks/tests/harness/temp-project-root.ts`).
- **Import-order sensitivity.** `paths.ts` caches `repoRoot`; fixtures must keep setting `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` before first import of any module that touches `paths.ts`, as the trust-boundary test does today with its late `require` pattern (`.claude/hooks/infrastructure/paths.ts`, `detectRepoRoot` cache).
- **Hard cut exposure (accepted).** Operator-settled: no fallback reads at the old root. Any real network with state stranded at the divergent path fails reads until manually moved; that is by design and out of this issue's scope.

# Simpler Alternative

Export `networkControlRoot`/`networkArtifactRoot` directly from `satellite-ledger.ts` instead of creating `lib/network-paths.ts` — no new file, same chokepoint. Cost: path-only fixture consumers import a ledger-IO module for path math, and the layout's canonical source lives inside one consumer of it. Acceptable if the reviewer weights file-count minimalism above placement convention; I weight the `lib/` precedent higher because three separate test trees import the resolver.

For fork 2, the simpler alternative is folding the layout assertion into an existing satellite hooks test instead of adding a file plus a `package.json` chain entry. Cost: the layout contract's regression signal is buried inside an unrelated test's failure output.

# Checklist

- [ ] Create `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` exporting `networkControlRoot` and `networkArtifactRoot`, composed from `rootSpecDir()` and `resolveInRepo()`.
- [ ] In `satellite-ledger.ts`: delete `networkRoot()`, re-point `ledgerPath` and `readSatelliteConfig` to the control root and `readDeployReadiness` to the artifact root's `09-network/`.
- [ ] Confirm zero edits needed in approve/reject `resolve-gate.ts`, `force-reset.ts`, `orchestrator-wrapper.ts` (they consume exported accessors only).
- [ ] Re-point `test-satellite-resume-force-reset.ts`, `test-satellite-approve-trust-boundary.ts`, `test-satellite-network-orchestrator-wrapper.ts` fixture roots through the resolver; verify each runs under a `CLAUDE_PROJECT_DIR`/spec-root override before artifact-root writes land.
- [ ] Re-point `test-satellite-network-blueprint.ts` (lines 331, 437) through the resolver, not a corrected literal.
- [ ] Add `test-satellite-network-paths.ts` asserting both resolved roots against the README-declared shapes and absence of any `deliverables` segment; register it in the `hooks:selftest` chain.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] Repo-wide grep for the divergent root returns only the seed file.

## Rebuttal Addendum

Codex and I converge on the core design — resolver in `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`, composed from `rootSpecDir()`/`resolveInRepo()`, `paths.ts` untouched, hardcoded `seo` identity, fixtures consuming the resolver. The remaining differences are one factual correction I owe, one API-shape concession, one requirement I sharpen from my own re-verification, and one fork I retain.

**Conceded: `force-reset.ts` is a direct divergent-root consumer, not an inheriting one.** Codex is right and my position's "zero edits" claim is wrong. I re-read the live file: it carries a private `networkRoot()` duplicating the divergent `deliverables/seo` string, with `siteRoot()` and `lockPath()` composed from it; the `08-audit` archive rename and the mkdir-based reset lock both use those private paths, independent of the ledger accessors it also imports (`.claude/skills/admin-satellite-resume/scripts/force-reset.ts`, `networkRoot`/`siteRoot`/`lockPath`/`forceResetSiteInner`). My checklist item "confirm zero edits needed in ... `force-reset.ts`" is superseded: the file needs direct migration. Codex's mapping is also correct on the merits — the site `08-audit` directory is per-site artifact evidence and belongs under the artifact root, while `.force-reset.lock` is mutation-coordination state and belongs under the control root; parking a lock directory among shipped site artifacts would put orchestration residue in deliverable output (`.claude/workspaces/seo/satellite-network/README.md:58-59`). The planning brief's Runtime checklist line ("force-reset.ts ... inherit[s] the corrected resolution with no local path logic") inherits the same false premise; synthesis must amend it, as Codex's checklist proposes.

**Conceded: named file helpers beat my two-function-only API.** I proposed only the two root functions with per-consumer composition. Codex's point that fixtures would then re-encode the per-file mapping is borne out by the live fixtures: the orchestrator-wrapper fixture writes `satellite-network-config.json`, `ledger.json`, and `00-network/` content under a single locally-joined root, so with a two-function API every fixture re-decides which file goes under which root (`.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts`, `writeFixture`). Named helpers (ledger, config, deploy-readiness, site root, lock) make the operator-settled mapping the resolver's contract rather than each caller's discipline. I note `lockPath` has exactly one consumer, so its inclusion is convention-keeping rather than deduplication — acceptable, since it keeps every root-mapping decision in one file.

**Sharpened: two hook fixtures need harness conversion, not inspection.** My checklist said to "verify" each fixture runs under an override. My own re-verification shows verification alone fails: `spec-sandbox-preload.ts` calls only `setTestSpecRoot()` — it never sets `CLAUDE_PROJECT_DIR` (`.claude/hooks/tests/harness/spec-sandbox-preload.ts`). Since the artifact root composes from `resolveInRepo()`, which follows the repo root and not the spec override, re-pointing the resume/force-reset and orchestrator-wrapper fixtures through the resolver as they stand would write artifact-root files into the live checkout's `seo/` tree. The implementation contract must require converting both to `createTempProjectRoot()` (or an equivalent project-root sandbox established before first resolver import), as the trust-boundary test already does (`.claude/hooks/tests/harness/temp-project-root.ts`, `createTempProjectRoot`). This supports Codex's fixture-split direction: fixtures also need distinct control-root and artifact-root values, since the orchestrator-wrapper fixture currently passes its single root into handoff builders as an artifact location while also writing ledger/config under it (`.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts`, `decideAndRecordPhaseRun` call site).

**Retained: a dedicated `test-satellite-network-paths.ts` over folding assertions into an existing test.** Codex prefers asserting the roots inside an existing focused satellite test to avoid a new file plus chain entry. I keep my recommendation: the layout contract is this issue's entire point, and its regression signal should fail under a name that says so, not inside an unrelated behavioral test's output; the chain-entry cost is one `package.json` line in an already-long `&&` chain (`package.json`, `hooks:selftest`). Codex's option is workable and transitively verified either way — this is a genuine but low-stakes fork for synthesis, and neither choice affects the runtime or fixture migration scope.

## Addendum Log

- Scaffold created at portable seed import.
- Initial independent planning position written against the grill-sharpened `planning/plan.md`; both consultant forks resolved (resolver in workspace `lib/`; regression assertion as a `hooks:selftest`-registered test).
- Rebuttal round 1: conceded `force-reset.ts` direct migration and named-helper API to Codex; sharpened the fixture requirement from "verify override" to "convert two fixtures to `createTempProjectRoot`"; retained the dedicated layout test as an open low-stakes fork.
