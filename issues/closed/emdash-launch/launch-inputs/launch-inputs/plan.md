# Plan: launch-inputs

`debate: no` — direct synthesis from brief.md and design.md. Sources: Tamdoma/tamdoma-framework#234.

## Decisions

- D1 — `buildEmdashProject` gains an optional third parameter `envOverrides: Record<string, string | undefined> = {}` and spawns the build child with `env: { ...process.env, ...envOverrides }`. Bun.spawn drops keys bound to `undefined` (verified on this machine), so `runEmdashBringUp` (deploy-core.ts:2805) calls it with `{ SITE: emdash.site_url }` — the override wins over any inherited `SITE` — and an `undefined` binding is a deterministic unset. An explicit env (not ambient `process.env` in the child) is what makes the deliberate break reproducible: an omitted override leaves the inherited value in place, which is exactly the old defect's mechanism.
- D2 — `buildEmdashProject` is exported from `deploy-core.ts` so the criterion-2 test drives the real spawn instead of a re-implementation. Its return type widens to `Promise<{ stderr: string }>` (empty on success) so the test can record whether `require is not defined` appears; `runEmdashBringUp` ignores the return. On failure the existing `EMDASH_BUILD_FAILED` halt gains `require_is_not_defined: boolean` in its context.
- D3 — Design open question resolved: the conversion-receipt parse moves as one private function `parseConversionReceipt(receiptRaw, projectRoot)` returning `{ writtenPaths, packagePath, removedPaths }` (all guards unchanged, same `LAUNCH_GUARD_FAILED` messages). `runLaunch` calls it plus `assertImportPackageExists(packagePath)` plus `listHeadFilesImpl` before `openGate`; `commitExactFilesImpl` keeps its post-gate position and consumes the same values. One parse function, one caller before the gate — no behavioral fork inside the block, and `listHeadFiles` (git ls-tree, local read) is part of the deterministic check set the design moves whole.
- D4 — `assertImportPackageExists` is exported from `import.ts` and reuses the existing check verbatim (`existsSync(packagePath)` → `IMPORT_FAILED`, "package not found: " + path). `runSiteImport` calls it at its current position (:196); `runLaunch` calls it before the gate. The check is reused, not copied, per the brief.
- D5 — New `runLaunch` order: preflight client setup → `runEmdashPreflight` → `assertEmdashPin` → preflight `launch.json` write → `adminEmail`/`workerTag` resolution (local reads only; `workerTagForLaunch`'s `listWorkerScripts` stays a read, not a mutation) → prep handoff write → `deps.runPrep` → prep `launch.json` write → `parseConversionReceipt` → `assertImportPackageExists` → `listHeadFilesImpl` (trackedRemovals) → `openGate` → `proveGate` + prove guards → gate `launch.json` write → `commitExactFilesImpl` → bring-up → claim → import → close. `launch.json` keys are unchanged: `preflight, gate, prep, bringup, claim, import, gateClose, version`.
- D6 — `EmdashSpawnCall` gains `env: Record<string, string | undefined>` and `installEmdashSpawnStub` records `input.env` — the recording surface the criterion-1 assertions need.

## Read-first

1. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2654-2690` (`buildEmdashProject`, `assertEmdashBundleSize`), `:2773-2810` (`runEmdashBringUp` call site), `:620-628` (`buildCommandParts`)
2. `.claude/skills/dev-build-emdash/scripts/launch-core.ts:301-348` (`LaunchDeps`), `:477-660` (`runLaunch` full body), `:809+` (`recoverGateClose` — unchanged key reader)
3. `.claude/skills/dev-build-emdash/scripts/import.ts:184-243` (`runSiteImport`, existence check at :196)
4. `.claude/skills/dev-build-astro/test/emdash-kit/site/{astro.config.mjs,site-url.cjs,package.json,wrangler.jsonc}` (SITE resolution, `SITE_URL_MISSING`, `bun run build`)
5. `.claude/skills/_shared/libraries/fixture-install/index.mjs` (`createFixtureRoot`, `bun install --backend=copyfile --frozen-lockfile`)
6. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:5611-5790` (`EmdashSpawnCall`, `installEmdashSpawnStub`, `emdashBringUpClient`, `prepareEmdashBringUpFixture`)
7. `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts:1-360` (fixture, stub deps, `calls.order`)

## Needed interfaces

- `buildEmdashProject(projectRoot: string, buildCommand: string, envOverrides?: Record<string, string | undefined>): Promise<{ stderr: string }>` — deploy-core.ts, exported
- `assertImportPackageExists(packagePath: string): void` — import.ts, exported; throws `CodedError("IMPORT_FAILED", ...)`
- `parseConversionReceipt(receiptRaw: string, projectRoot: string): { writtenPaths: string[]; packagePath: string; removedPaths: string[] }` — launch-core.ts, private
- `EmdashSpawnCall.env: Record<string, string | undefined>` — deploy-core.test.ts stub surface

## Checklist

Single serial-solo run: U1 and U2 share the `launch.json`-key contract and the leaf-level cheap check; with only two leaf edits this stays one serial plan rather than two workers (implement-issue serial-solo applies when every wave holds one unit — splitting two orthogonal units into waves adds a barrier for no gain; A implements both in order).

- [ ] **U1** `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — D1, D2. Owns: deploy-core.ts. Tests: `emdash-build-site.test.ts` (new file, criterion 2), extended `deploy-core.test.ts` emdash bring_up (criterion 1). Lands first: nothing.
- [ ] **U2** `.claude/skills/dev-build-emdash/scripts/launch-core.ts`, `.claude/skills/dev-build-emdash/scripts/import.ts` — D3, D4, D5. Owns: launch-core.ts, import.ts. Tests: `launch-sequence.test.ts` (criterion 3, updated order expectations). Lands first: nothing; sequenced after U1 to keep one clean leaf commit chain.
- [ ] Docs: none affected — no agent or human doc names the launch call order or the local-build env (grep over dev-build-emdash SKILL.md/subroutines/kit and dev-cf-workers-deploy SKILL.md/kit found none).
- [ ] Commit trailer: the test commit on this leaf branch carries a `Test-Change:` trailer citing this brief (launch-sequence.test.ts order + new cases; deploy-core.test.ts env recording; emdash-build-site.test.ts kit build).

## Verification

Each criterion maps to the observation that proves it.

| # | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Child spawn for `bun run build` carries `env.SITE` equal to `emdash.site_url` while `process.env.SITE` is a different value; a non-zero build exits `EMDASH_BUILD_FAILED` carrying the build's stderr. | `akrogon run-check --name site-env -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "site url"` | seconds | deploy-core.ts or emdash bring_up tests change |
| 2 | The kit site's real `bun run build` succeeds in a fixture copy with pinned deps and injected `SITE`; the same build without the injection (SITE/CF_PAGES_URL scrubbed, no `.env` in the copy) fails with `SITE_URL_MISSING`. Both record `require_is_not_defined`. | `akrogon run-check --name kit-build -- bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` | minutes (bun install + astro build ×2) | buildEmdashProject or the emdash-kit site changes |
| 3 | `runLaunch` halts on prep refusal, invalid receipt, or missing package with `calls.order` ending before `openGate`: no `openGate`, no `access-gate.json` record, no `gate` key in `launch.json`. | `akrogon run-check --name pre-gate -- bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "pre-gate"` | seconds | launch-core.ts or import.ts changes |
| 4 | Full launch call order is `runEmdashPreflight, runPrep, openGate, proveGate, commitExactFiles, runBringUp, claimSetup, runSiteImport, closeGate` and `launch.json` key set is unchanged. | `akrogon run-check --name launch-sequence -- bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` | seconds | launch-core.ts changes |
| leaf | Whole-file suites stay green plus cheap gate. | `akrogon run-check --name cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify:cheap'"'"''` (the configured `checks.cheap`) | minutes | before implement finish |

Intended-red evidence (recorded before product code; `akrogon log <path>` reads each):

- criterion 1 red: `check site-env: 1 implementation/check-site-env-1792288458640-1184228.log` — `buildCall.env.SITE` is `undefined`, expected `https://fixture-site.tamdoma.workers.dev`. Current spawn passes no env.
- criterion 2 red: `check kit-build: 1 implementation/check-kit-build-1792288460344-1185743.log` — `SyntaxError: Export named 'buildEmdashProject' not found`.
- criterion 3 red: `check pre-gate: 1 implementation/check-pre-gate-1792288455282-1180775.log` — prep-refusal and invalid-receipt cases show `calls.order` `runEmdashPreflight, openGate, proveGate, runPrep`; the missing-package case throws a non-`CodedError` before its assertion (no gate-side existence check exists today).
- criterion 4 red: `check launch-sequence: 1 implementation/check-launch-sequence-1792288462777-1187624.log` — 7 order assertion failures, all expecting `runPrep` before `openGate`; no unexpected failure.

No new proof machinery: `bun test`, `createFixtureRoot`, and the existing stubs all exist at `AKROGON_BASE` b0e66cb65.

## Implementation notes

- 2026-10-18, correction to the criterion-2 deliberate-break expectation. Design says the injection-less kit build "fails with `SITE_URL_MISSING`." Reproduction on this worktree (`/tmp/kit-red1`, kit copy + `bun install --frozen-lockfile --backend=copyfile`) shows the actual stderr is `require is not defined` — the exact #234 symptom the design records as "unreproduced." Mechanism: astro's `loadConfigWithVite` tries `import(configPath)` first, which *does* throw `SITE_URL_MISSING`, but the failure drops into astro's vite module-runner fallback, which inlines relative `.cjs` imports as ESM; `build-origin.cjs`'s `require` then crashes before `site-url.cjs` can throw, and the `require` error is what `EMDASH_BUILD_FAILED` carries. Confirmed under both bun and node, and independent of import order (the runner evals imports before the config body). `site-url.cjs`'s own contract is intact: `createRequire(astroConfig)( './site-url.cjs' )` throws `SITE_URL_MISSING` for a scrubbed env and returns the URL with `SITE` set — verified. Correction adopted: the red run asserts `EMDASH_BUILD_FAILED` carrying `require is not defined` with `context.require_is_not_defined === true` (the real observable the criterion's `SITE_URL_MISSING` intended), plus a direct `createRequire` check on `site-url.cjs` proving the `SITE_URL_MISSING` contract itself still fires for a SITE-less env. The kit `.cjs` files are a byte-pinned template contract (`site-url-check.js`, `fixture-structure.test.ts`); rewriting them to ESM is sibling-owned and out of scope.

## Notes

- `env: []` — no credentials named by the design; `akrogon status launch-inputs` shows no `Missing:` env lines.
- Launch `.env` writes (`CLIENT_ENV_NAME`) happen at claim, after the gate — untouched.
- `recoverGateClose` reads the same `launch.json` keys; unchanged.
- `runSiteImport` keeps its own existence check after D4 — defense in depth for direct callers; `runLaunch` guards pre-gate through the same export.
