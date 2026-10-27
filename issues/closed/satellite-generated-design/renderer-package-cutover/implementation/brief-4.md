# Brief 4 — freeze 1.12.0 + recorded expectations package mode (plan D12, wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/renderer-package-cutover-u4

## 1. Goal

Freeze renderer 1.12.0 as `renderers/1.12.0/` carrying no pooled machinery, and teach `record-expectations.ts` a package mode so the frozen bundle verifies and records against the committed site packages. Plan D12 + Implementation notes in the leaf folder are the contract.

## 2. Acceptance criteria

- `freeze-renderer.ts` freezes `1.12.0` to `renderers/1.12.0/` containing `render.js`, `closure.json`, `runtimes.json` and `assets/` only — no `modules.json`, `profiles.json`, `fonts.json`, `header-measurements.json`, `fonts/`, and none of the `ASSET_FILES` entries that serve only pooled/bootstrap paths (`slot-plan.schema.json`, `prompt-components.json`, `background-pattern-weights.json`, `page-kind-slot-rules.json`, `logo-templates/version.json`, `background-patterns/version.json`, favicon-mark catalogs). It still copies `persona.schema.json`, `schema.schema.json`, `photos.schema.json`, `satellite-tokens.schema.json` — the bundle reads them cwd-relative under `assets/`. The pooled copies stay unconditional for `<1.12.0` freezes (a pooled line being re-frozen is a bug, but keep the branch cheap: `versionLt(version,'1.12.0')` or `versionGte` whichever exists — check `render-sites.ts` for `versionLt`; if it must be duplicated, a local 5-line `versionGte` is fine).
- `record-expectations.ts` package mode (versions `>=1.12.0`): seeds the two `homepage-chain` sites (copy `homepage-chain/seed` control+sites like `seedChain` does — reuse or inline the same seeding) and copies committed `homepage-chain/site-packages/<site>` → `<site>/05-design-system/site-design`, then records/verifies `SITE_IDS = ['site-1','site-2']`; `verifyVersion`/`verifySourceDrift`/`importCheck` select package mode on the version check; package mode skips persona/contact-pair staging, `runBootstrap`/photo evidence and favicon catalog staging (the package path does them differently).
- `renderers/1.12.0/render.js` exists, passes `importCheck` (builtins + node: only), and renders site-1 end to end (the committed `package-freeze.test.ts` is authoritative — the bundled render reads the request JSON, writes dist through `site-package-render.ts`, and prints `{renderer_version:'1.12.0'}` JSON on stdout).
- `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` records `renderers/1.12.0/closure.json` + `runtimes.json` with the two package sites' expectations (build record, dist tree, tokens, manifest hash) — run it once for real after freezing and keep the outputs.
- `package-freeze.test.ts` green; `record-expectations.ts`'s own self-verification (`verifyVersion` loop) passes for `1.12.0` and every older frozen version (older ones must be untouched).

## 3. Read-first

- `plan.md` D12 + Implementation notes — leaf folder.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — `Bun.build`, `PROFILE_FILES`, `ASSET_FILES`, `modules.json` copy, `record-expectations.ts --record` spawn.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — `NETWORK_ID`, `SITE_IDS`, `buildFixtureSites`, `verifyVersion`, `verifySourceDrift`, `importCheck`, `--record` flow, expectations file shape.
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `makeRunRoot`, `linkOrSandboxClaude`, `activateRunRoot`, `copyTree`, `readJson`.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `seedChain`, `CHAIN_NETWORK_ID`, `chainRoot`, `CHAIN_SEED` (read the function; you may import it or replicate its ~20 lines — check it seeds `.spec` control + `seo/` artifacts).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/{seed,site-packages}/`.
- `.claude/skills/dev-render-satellite/scripts/render-bundle-entry.ts` — request shape `{site_root, site_id, site_url, seed}` (no `mode` needed for render; check whether `prepare` exists in the request).
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` (unit 1 landed), `render-sites.ts` `versionLt`/`RENDERER_VERSION`, `site-dist.ts` `runPipeline` package gate.
- `.claude/skills/dev-render-satellite/test/package-freeze.test.ts` — authoritative expectations (read every assertion).
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Prerequisite: unit 1 commits on the leaf branch (`RENDERER_VERSION='1.12.0'`, `PACKAGE_MIN_RENDERER`, `site-package-render.ts`, package gate in `runPipeline`, `runFrozenBundle` serving `<1.12.0`). You own:

- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — pooled-copy branch + `modules.json` copy gated `version < 1.12.0`.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — package-mode seeding + site list + verify/record selection. This is test-runner machinery, not a criterion test — editing it is in scope (it is the harness, not a committed expectation file).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — only if a shared helper needs a chain-network variant; prefer importing `seedChain` directly.
- `renderers/1.12.0/` — generated output directory (freeze artifact, committed).
- `package.json` `skills:typecheck` — no change needed unless you add source files.

`freeze` must be re-runnable: wipe `renderers/1.12.0/` before rebuilding (existing `RENDERER_VERSION_FROZEN` guard protects already-frozen dirs — `1.12.0` is new so first freeze proceeds; keep the guard).

Bundle reach: `render-bundle-entry.ts` → `site-dist.ts` → `site-package-render.ts` and whatever else is imported transitively. The bundle must contain zero non-builtin specifiers. `site-dist.ts` still imports `ajv`, `js-yaml`, `markdown-it`, `node-html-parser`, `sharp` transitively (photos/schema validators) — the pooled bundle already bundles npm deps? Check how `importCheck` passed before: it scans `render.js` for bare specifiers; `Bun.build` inlines npm packages, so imports resolve to bundled code, not specifiers — `sharp` is the exception (native module, cannot inline). If `site-package-render.ts` or its transitive deps import `sharp`, the freeze fails — that's a unit-1 defect: return a mismatch naming the import chain. `photo-image.ts`/`site-dist.ts` photo path may import `sharp` — check whether current frozen bundles already tolerate it (they do — `1.11.3` exists, so either sharp is externalized+imported lazily or never reached; replicate whatever exists, invent nothing).

## 5. Do-not, reasons and exceptions

- Do NOT modify existing `renderers/` dirs or their recorded outputs — frozen mirror lesson.
- Do NOT edit `package-freeze.test.ts` or any committed test — the tests are the contract; a red that stays red with correct code returns a mismatch.
- Do NOT edit `site-package-render.ts`/`site-dist.ts`/`render-sites.ts` beyond a one-line import fix — those are unit 1's; a needed structural change returns a mismatch with the evidence.
- Do NOT add persona/contact-pair/bootstrap staging to package mode — the package path doesn't consume them.
- Do NOT run `akrogon verify` or other units' criterion tests.

## 6. Ordered steps

Advisory: ~4 files + generated dirs, ~35 turns.

1. Read `record-expectations.ts` end to end; map where pooled assumptions live (`buildFixtureSites`, `SITE_IDS`, personas staging).
2. `freeze-renderer.ts` gating; run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — expect `renderers/1.12.0/render.js`; check `importCheck` passes.
3. `record-expectations.ts` package mode; run `bun .claude/skills/dev-render-satellite/test/record-expectations.ts --record` then the full verify.
4. `bun test ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts` — green.
5. Re-run the verify command end-to-end once more and paste results.

## 7. Commands

Keep output through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts`
- `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` (verify all frozen versions)
- `bun test ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts` (must stay green — your gating must not break unit 1's surface)
- `./node_modules/.bin/tsc --noEmit -p tsconfig.hooks.json` (run `bun install` first if needed)

## 8. Done-when, evidence and report

`renderers/1.12.0/` frozen with the banned set absent; expectations recorded+verified for 1.12.0 in package mode; older versions' expectations untouched; `package-freeze.test.ts` green. Commit on branch `renderer-package-cutover` including the generated `renderers/1.12.0/` files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
