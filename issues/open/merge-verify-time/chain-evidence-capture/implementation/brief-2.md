# Sub-brief 2 (leaf chain-evidence-capture, unit U2, wave W1)

## 1. Goal

Two changes in `.claude/workspaces/seo/satellite-network/test/`:

1. New shared module `chain-evidence.ts`: the evidence-input map and per-site evidence key the capture writes into the manifest and chain-recorded-audit later recomputes (plan D2, D3).
2. Refactor `run-fixture-network.ts`: extract `chainRunBuild`'s env/cwd/reset seating into an exported `withChainRunRoot`, and export `chainRunBuild`, `chainConfigSites`, `CHAIN_SITE_PACKAGES` (plan D6) — needed by the committed replay test `chain-evidence-replay.test.ts` (imports `withChainRunRoot`) and the U3 capture script.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts -t 'one-input changes'` passes fully (the `evidence key` describe). Its imports define the contract:
   - `export interface ChainEvidenceContext { chainRoot: string; controlRoot: string; siteIds: string[]; frozenTimeIso: string }`
   - `export async function chainEvidenceInputs(ctx: ChainEvidenceContext): Promise<Record<string, Record<string, string>>>` — outer key siteId, inner map entry-name → sha256 hex (or verbatim value where named).
   - `export async function evidenceKeyForSite(inputs: Record<string, Record<string, string>>, siteId: string): Promise<string>` — sha256 hex of a stable serialization of that site's merged map.
   - `export async function installedLighthouseVersion(): Promise<string>` — read `lighthouse/package.json` via `createRequire`; no spawn.
2. Per-site entry map, exactly these keys (test asserts them on the manifest which copies this map verbatim):
   - `build_input_hashes.<field>` for every field `currentBuildInputHashes(siteRoot)` returns (verbatim, `build_input_hashes.` prefix).
   - `content.chrome_json` — file sha of `<site>/04-content/chrome.json` (or `EMPTY_SHA256` absent — same convention).
   - `content.bodies`, `content.briefs`, `content.evidence` — tree-hash-or-empty over `<site>/04-content/{bodies,briefs,evidence}/` (what `assertBodyBindings` reads — check `../../lib/body-binding.ts` for exact dirs).
   - `design_system.chosen_ds` — tree-hash-or-empty over `<site>/05-design-system/site-design` (the package tree; `chosen_ds` is what the package render consumes — verify against `dev-render-satellite/scripts/site-package-render.ts` which file/dir it reads).
   - `build.variant_assignment` — file sha of `<site>/07-build/variant-assignment.json` or `EMPTY_SHA256` when absent (package sites have none).
   - `chain.network_config` — file sha of `<controlRoot>/satellite-network-config.json`.
   - `chain.ledger_fields` — sha256 of stable JSON `{config_hash, sites: [{site_id, domain, current_state}], update_cycles}` from `<controlRoot>/ledger.json`, where `domain` is `s.domain?.name ?? null` (only the ledger fields the audited render reads; verify `render-sites.ts`/`siteUrlFor`).
   - `chain.renderer_upgrade` — file sha of `<chainRoot>/00-network/renderer-upgrade.json` or `EMPTY_SHA256`.
   - `chain.frozen_time_iso` — `ctx.frozenTimeIso` verbatim (test asserts it equals the ISO string, not a hash).
   - `versions.renderer_version` — `RENDERER_VERSION` imported from `dev-render-satellite/scripts/render-sites`.
   - `versions.lighthouse_version` — `installedLighthouseVersion()`.
3. `withChainRunRoot(ctx: Ctx, fn: () => Promise<T>): Promise<T>` exported from `run-fixture-network.ts`, wrapping exactly the seating `chainRunBuild` performs today: `ensureDilutorLivenessStub()`, `AUDIT_SATELLITE_EXIFTOOL_VERSION='13.10'`, save/restore of `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `PATH`, `AUDIT_SATELLITE_LIGHTHOUSE_VERSION`, `AUDIT_SATELLITE_EXIFTOOL_VERSION`; `PATH` prepend of `REPO/node_modules/.bin`; `delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION`; `process.chdir(ctx.runRoot)`; the `.claude` + `node_modules` symlink seeding; `resetRepoRootCache()` before and in `finally`. `chainRunBuild` becomes `withChainRunRoot(ctx, async () => { ...same body minus seating... })`, exported; behavior identical.
4. Also exported: `chainConfigSites(ctx)` returning `string[]`, `CHAIN_SITE_PACKAGES` (the existing const).
5. `bun run skills:typecheck` clean; no behavior change to existing chain steps (`execChainSiteRender` etc. keep working — they call `chainRunBuild`).

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `chainRunBuild` ~809, `seedChain` ~697, `chainConfigSites` ~708, `CHAIN_SITE_PACKAGES` ~690, `Ctx` ~105.
- `.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` — the committed test (read `synthCtx` to see the tree shape ctx points at).
- `.claude/skills/_shared/libraries/build-record.ts` — `currentBuildInputHashes` ~82, `EMPTY_SHA256`, `treeHashOrEmpty`, `sitePackageHash`.
- `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` — which content dirs the audited pass binds.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites` reads `update_cycles`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION`, `siteUrlFor` ledger/config reads.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read it.

## 4. Change list and needed interfaces

- Owns: `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts` (new), `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (refactor).
- The manifest-carrying tests in `chain-evidence.test.ts` (`capture manifest` describe) fail until a later unit lands `audit-evidence/` — do not run them; your target is the `evidence key` describe only.
- Wave-mate U1 owns `audit-core.ts` — disjoint; nothing must land first.

## 5. Do-not, reasons and exceptions

- Do not hash files that don't exist into fixed literals — use the existing `EMPTY_SHA256`/`treeHashOrEmpty` helpers so the convention matches `currentBuildInputHashes`.
- Do not change `chainRunBuild`'s semantics — pure extraction; the replay test and chain steps depend on identical env seating.
- Do not write or edit the committed test files; red beyond module-missing is a mismatch back to A.
- Do not add exports beyond the four named — the manifest contract is fixed.
- Return a mismatch with evidence instead of scope/interface changes; exception: a revised brief from A.

Restated: exact key names, exact seating preserved, no test edits, no extra exports; deviations are a mismatch.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Read the listed files; confirm the `content.*`/`design_system.chosen_ds`/`build.variant_assignment` path list against `body-binding.ts` and `site-package-render.ts`.
3. Write `chain-evidence.ts`.
4. Refactor `run-fixture-network.ts` (`withChainRunRoot` + exports).
5. `bun run skills:typecheck`; then the targeted test via `akrogon run-check --name 'u2-evidence-key' -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts -t 'one-input changes'` — must pass.
6. Commit both files in one commit (`feat(...)`), return the commit id.

Advisory: ~2 files, under 16 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `bun run skills:typecheck`
- `akrogon run-check --name 'u2-evidence-key' -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts -t 'one-input changes'`

## 8. Done-when, evidence and report

`one-input changes` green (all 5 mutation cases move the right key; rerun identical), typecheck green, commit id returned. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
