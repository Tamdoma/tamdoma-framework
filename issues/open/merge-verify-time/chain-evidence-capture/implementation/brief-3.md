# Sub-brief 3 (leaf chain-evidence-capture, unit U3, wave W2)

## 1. Goal

Write `.claude/workflow/scripts/capture-chain-evidence.ts` — the `bun run chain-evidence:capture` command that runs the homepage-chain's two audited passes with live lighthouse+blepsis, collects evidence through U1's collectors, applies the capture-time font gate, and writes `audit-evidence/{v1,v2}/<site>/{lighthouse,contrast,exiftool}.json` + `manifest.json` (plan D5, D6, D8). Also add the `chain-evidence:capture` script entry to `package.json`.

W1 has landed on your HEAD: `collectLighthouseEvidence`/`collectContrastEvidence`/`collectExiftoolEvidence` are exported from `audit-core.ts`; `chain-evidence.ts` exports `chainEvidenceInputs`/`evidenceKeyForSite`/`installedLighthouseVersion`/`ChainEvidenceContext`; `run-fixture-network.ts` exports `withChainRunRoot`, `chainRunBuild`, `chainConfigSites`, `CHAIN_SITE_PACKAGES`, `seedChain`, `chainRoot`, `execChainDisplayCopy`, `execChainDesignPlan`, `execChainSiteDesign`, `execChainDesignCheck`, `Ctx`, `CHAIN_NETWORK_ID`.

## 2. Numbered acceptance criteria

1. The committed font-gate test file `chain-capture-font-gate.test.ts` passes: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`. It imports `assessFontEvidence`, `assertSiteFonts`, `FontFaceEvidence` from this script — signatures per its imports: `assessFontEvidence(fonts: SitePackageFont[], evidence: {faces: FontFaceEvidence[], used: string[]}): string[]` returning violation strings; `assertSiteFonts(input: {siteId: string, packageDir: string, pageUrls: string[]}): Promise<void>` throwing on violations; `FontFaceEvidence = {family: string, weight: number, style: string, status: string}`.
2. `assessFontEvidence` refuses (returns non-empty) when (a) any evidence face has `status !== 'loaded'`, or (b) any declared package font family appears in no `used` family. Passing requires both clean.
3. `assertSiteFonts`: launch blepsis (`quit` first for idempotency), `open_tab`/`navigate` each pageUrl, `eval` `document.fonts`-face + used-family expression, assess, throw `CHAIN_FONT_REFUSED`-style error naming site+page+face/family on violation, `quit` in finally. ALL blepsis spawns async (`Bun.spawn`, never `spawnSync` — a sync spawn freezes Bun's event loop, starves `serveStatic`, and produces `Runtime.enable` `cdp_timeout`; proven at planning). Discover the tab target id by matching the URL column of `blepsis list_tabs` output (`open_tab`'s `Opened new tab:` line is absent when navigation errors). Retry `eval` once after a re-`navigate` when the error contains `cdp_timeout`.
4. The capture flow: `createTempProjectRoot` → ctxFor (same 4-field shape as `chain-evidence-replay.test.ts`) → `seedChain` → `execChainDisplayCopy` → `execChainDesignPlan` → `execChainSiteDesign` → `execChainDesignCheck` → `chainRunBuild` → per-site: `assertSiteFonts` against the built dist, then collect+write `v1` → `cp -r <CHAIN_SITE_PACKAGES>/site-2-repair` over `<chainRoot>/site-2/05-design-system/site-design` → `chainRunBuild` → site-2 collect+write `v2`; site-1 v2 files are byte-identical copies of v1's (flag `reused_from: 'v1'` in manifest) → write manifest → cleanup temp root.
5. Font-gate page URLs per site: `sampledPageFiles(siteRoot, config)` (exported from audit-core) + `serveStatic(<site>/07-build/dist)` + `origin + distRoute(dist, filePath)` — `distRoute` is exported from `workspaces/seo/satellite-network/lib/satellite-vocabulary`. `config` = `readJson` of `<controlRoot>/satellite-network-config.json` (the same file `readConfig` feeds `runPerSite` and `chain.network_config` hashes).
6. Evidence collection wraps in `withChainRunRoot(ctx, ...)` — the lighthouse CLI resolves via the `node_modules/.bin` PATH prepend and env seating it provides; collect AFTER `chainRunBuild` (which seats itself) so the audited pass is complete.
7. Manifest shape (the committed `chain-evidence.test.ts` `capture manifest` describe asserts these exactly): `{capture_command: 'bun run chain-evidence:capture', captured_at: <ISO date>, versions: {renderer: RENDERER_VERSION, lighthouse: installedLighthouseVersion(), blepsis: <discovered>, chrome: <discovered>}, states: {v1: {sites: {<siteId>: {inputs: <chainEvidenceInputs map for that siteId>, evidence_key: <evidenceKeyForSite>}}}, v2: {sites: {site-1: {inputs, evidence_key, reused_from: 'v1'}, site-2: {...}}}}`. ctx for `chainEvidenceInputs`: `{chainRoot: <ctx.artifactRoot>, controlRoot: <ctx.controlRoot>, siteIds, frozenTimeIso: '2026-05-10T12:00:00.000Z'}` — verify the controlRoot path from `chain-evidence-replay.test.ts`'s ctxFor (`.spec/workspaces/seo/satellite-network/<id>` under runRoot).
8. `exiftool.json` = `collectExiftoolEvidence(siteRoot)` output (empty array for these sites). `lighthouse.json`/`contrast.json` = collector returns verbatim.
9. `package.json` gains `"chain-evidence:capture": "bun .claude/workflow/scripts/capture-chain-evidence.ts"`; the script is NOT in any `framework:verify*` list.
10. Restart boundary: if `audit-evidence/<state>/<siteId>/` already holds all three files, skip that state's capture unless `--force` passed (plan's per-state restart rule).

## 3. Read-first list

- The three committed tests under `.claude/workspaces/seo/satellite-network/test/`: `chain-evidence.test.ts` (manifest shape asserts), `chain-evidence-replay.test.ts` (ctxFor shape, evidence dir layout, how recorded replay is consumed), `chain-capture-font-gate.test.ts` (import contract, fixture shapes).
- `.claude/workspaces/seo/satellite-network/test/chain-evidence.ts` — landed U2 module (signatures to call).
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `withChainRunRoot`, `chainRunBuild`, `chainConfigSites`, `CHAIN_SITE_PACKAGES`, `chainRoot`, `Ctx`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — the three collectors, `sampledPageFiles`, `AuditConfig`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `evidencePaths` (~447): replay reads `<dir>/<siteId>/{lighthouse,contrast,exiftool}.json`.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` API.
- `.claude/workflow/scripts/record-homepage-chain.ts` — committed-script precedent (arg parsing, header comment).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read it.

## 4. Change list and needed interfaces

- Owns: `.claude/workflow/scripts/capture-chain-evidence.ts` (new), `package.json` (one script line).
- Must land first: U1+U2 (landed on your HEAD).
- `blepsis --version` — discover how the CLI reports its version (try `--version`; if absent, read its own package.json via its resolved binary path or `blepsis` help output; record what you used in the report).
- You do NOT run the capture itself — that is U4 with A's live-tool verification. Your job is the script + gate passing its committed test.

## 5. Do-not, reasons and exceptions

- Never `spawnSync`/`execSync` for blepsis or the long-running tools — proven `cdp_timeout` cause; async spawn only. `execFileSync` for tiny reads (git) is fine.
- No `framework:verify*` list changes — the script must stay outside the verify lanes.
- Do not write `audit-evidence/` — U4 runs the capture and commits the set.
- Do not edit any test file; a red committed test beyond a real bug is a mismatch back to A.
- Do not implement replay/refusal-at-replay or `tool_checks` — chain-recorded-audit's scope.
- Return a mismatch with evidence instead of scope/interface changes; exception: a revised brief from A.

Restated: async spawns only, no verify-list touch, no evidence-dir writes, no test edits; deviations are a mismatch.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Read the listed files; confirm `createTempProjectRoot` signature, blepsis version discovery, `distRoute`/`sampledPageFiles` exports.
3. Write the script (exported `assessFontEvidence`/`assertSiteFonts`/`FontFaceEvidence` + `main()` capture flow).
4. Add the package.json script entry.
5. `bun run skills:typecheck` (add the script to the typecheck file list ONLY if repo convention adds workflow scripts there — check whether `record-homepage-chain.ts` appears in that list; follow it).
6. `akrogon run-check --name 'u3-font-gate' -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts` — must pass all 7 tests (uses real blepsis on this host).
7. Commit both files in one commit (`feat(...)`), return the commit id.

Advisory: ~2 files, under 20 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `bun run skills:typecheck`
- `akrogon run-check --name 'u3-font-gate' -- bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`

## 8. Done-when, evidence and report

Font-gate test 7/7 green, typecheck clean, commit id returned, blepsis version source recorded. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
