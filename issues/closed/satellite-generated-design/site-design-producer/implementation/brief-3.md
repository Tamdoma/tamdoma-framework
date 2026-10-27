# Brief 3 — fixture spine stage + design-facts extraction (plan D11, D12, D13 leftover)

## 1. Goal

`chain-network-design-plan` becomes a fixture-mode step replaying the committed hand-written widened directions file, the deleted homepage-design-stage recordings and helpers go away, and `loadDesignFacts` & friends move into their own `design-facts.ts` module. Plan decisions D11, D12 and the `record-homepage-chain.ts` import part of D13.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — green (committed red: expects `fixture` mode, the committed `design-plan/` fixture assertions, and the deleted recordings).
2. `bun test ./.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts` — green.
3. `bun test ./.claude/skills/dev-render-satellite/test/design-render.test.ts` — green (the re-export surface must not break).
4. `bun test ./.claude/workflow/scripts/test/record-homepage-chain.test.ts` — green.
5. `bun run hooks:typecheck` — green (the extraction must type-check cleanly).

A planned test that stays red because its own expectation is wrong is a mismatch: return it, do not edit the test.

## 3. Read-first list

- `~/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — pins the expected step table, fixture assertions and the real 3-arg check invocation
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `execChainDesignPlan` (~line 774), `execChainVarietyReview` (~line 937), `findDesignSource` (~line 738), step table (~line 1109)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/` — `seed/` (sites + control config), `site-packages/`, `design-plan/` (committed hand-written widened directions + HAND-WRITTEN.md), `recordings/` (`s2-network-design-plan/` and `r4-site-2-repair/` to delete)
- `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts` — the extraction source (~lines 530–710 fact-collection block, `DesignRenderHalt` ~line 36, `OPENING` ~line 93)
- `.claude/workflow/scripts/record-homepage-chain.ts` line 65 — the import to repoint
- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — the new 3-arg signature the exec calls: `<directions> <config> <network_root>` where network_root is the dir holding `<site_id>/03-ia/sitemap.json`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION` for the pin exec writes
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — step table + homepage-chain section to update
- `.claude/workspaces/seo/satellite-network/README.md` ~line 127 — the `05-design-system/` note to update

## 4. Change list and needed interfaces

Owned paths:

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s2-network-design-plan/` — delete whole dir
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/r4-site-2-repair/` — delete whole dir
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`
- `.claude/workspaces/seo/satellite-network/README.md`
- `.claude/skills/dev-render-satellite/scripts/design-facts.ts` — new module
- `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts` — extraction + re-exports
- `.claude/workflow/scripts/record-homepage-chain.ts` — import line only

### `run-fixture-network.ts`

- Step `chain-network-design-plan`: `run` becomes `{ mode: 'fixture', paths: [FIXTURE + '/homepage-chain/design-plan'] }`; `reads` lists the committed `design-plan/` dir + the control config (drop the recordings path).
- `execChainDesignPlan`: seed the chain; copy `homepage-chain/design-plan/homepage-directions.json` into `<chainRoot>/00-network/`; write `<chainRoot>/00-network/renderer-upgrade.json` as `{to_version: RENDERER_VERSION, site_ids: <chainConfigSites>}` (the production prep shape — import `RENDERER_VERSION` from `render-sites.ts` if not already reachable); run the real `bun .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts <net00>/homepage-directions.json <chainControl>/satellite-network-config.json <chainRoot>` (3 args — chainRoot is the dir that resolves `<site>/03-ia/sitemap.json`); throw `CHAIN_CHECK_FAILED` on non-zero like the current code. Keep the return string form. Do NOT gate on `chainRecordingsAbsent` for this step — the fixture needs no recordings (remove the skip or keep it only if the step table no longer names recordings paths; simplest: the step no longer depends on recordings, so drop the skip line from this exec).
- `execChainVarietyReview`: keep its skip preconditions byte-for-byte (the `homepage-design/manifest.json` + build-record skips stay — they now skip permanently under the package model, which is intended). Remove the r4 repair copy leg: `const repairStage = chainStage('r4-site-2-repair');`, its existsSync throw, and `copyTree(findDesignSource(repairStage), join(chainRoot(ctx), 'site-2', designRel))` — the accept leg replays over the package sites as they stand. Delete the now-unreferenced `findDesignSource` helper. Update the step's `paths`/`reads` to drop `recordings/r4-site-2-repair` (keep `s5-review-negative` and `s5-review-accept` — both still replayed).
- Do not touch `chain-per-site-site-design`, `chain-per-site-design-check`, `chain-per-site-display-copy` or any non-chain step.

### `design-facts.ts` extraction (mechanical move, no behavior change)

Move from `homepage-design-render.ts` into the new module, exporting each: `DesignRenderHalt` (class — `instanceof` identity must stay, so define it here once and import it back), `DesignSiteFacts`, `DesignSitemapPage`, `loadDesignFacts`, `loadDisplaySidecar` (or keep private — export only if needed), `homePageBody`, `loadJson`, `FM_RE`, `SLUG_RE`, and `OPENING` if the resolver side also uses it (define once in design-facts and import into homepage-design-render). Move the imports they need (`parseBodyBlocks`, `listPhotoTargets`, `sectionRoots`, `SiteType`, `DisplaySidecar` interface, fs/path bits) — drop what stays unused in each file. `homepage-design-render.ts` re-exports `loadDesignFacts`, `DesignSiteFacts`, `DesignRenderHalt`, `DesignSitemapPage` so `render-sites.ts`, `site-dist.ts` and `design-render.test.ts` keep importing them from it unchanged.

`record-homepage-chain.ts` line ~65: `import { loadDesignFacts } from '../../skills/dev-render-satellite/scripts/design-facts'` (the only change there — its `homepage-design/manifest.json` reads stay untouched, they belong to the recorder's own scope).

### Docs

- `fixture-network/README.md`: `chain-network-design-plan` row → `model | fixture`; homepage-chain section — `design-plan/` is the committed hand-written widened directions file (labelled by its `HAND-WRITTEN.md`), `site-packages/` already documented, `recordings/` now lists only `s1-display-copy`, `s5-review-negative`, `s5-review-accept`, `spend.json` (s2 + r4 deleted; mention the deletion or drop the names silently per the file's own style — match what it says about stage lists).
- `satellite-network/README.md` ~line 127: the `05-design-system/` note names `site-design/` (the whole-site package: manifest.json + declared templates/chrome/site.css/logo.svg/mark.svg/fonts) as the design artifact alongside the existing `homepage-design/` legacy note.

## 5. Do-not, reasons and exceptions

- Do not edit test files — a red or wrong planned test returns a mismatch with evidence.
- Do not change `execChainVarietyReview`'s skip preconditions or the planted-pair negative leg: they encode the review replay; the exception is the r4 copy leg and helper, which the plan explicitly deletes.
- Do not move `BINDING_RULE`, the resolver (`resolveHomepageDesign`), `readDesignManifest`, `DESIGN_MIN_RENDERER`, the font/stylesheet helpers or the `bindHomepage` functions: extraction covers only the fact-collection block; the exception is `OPENING`/`DesignRenderHalt` if sharing requires it.
- Do not add recordings-deletion "cleanup" elsewhere: the step table and exec are the whole fix.
- Do not run `akrogon verify` or anything outside section 7.

Restating: scope is the spine stage, the two deleted recording dirs, the one-module extraction and two doc lines; everything else returns a mismatch.

## 6. Ordered steps

1. Step table + `execChainDesignPlan` rewrite → homepage-chain-spine fixture assertions (criterion 1,2).
2. Delete `recordings/s2-network-design-plan/` and `recordings/r4-site-2-repair/`; r4 leg + `findDesignSource` removal; step paths/reads update (criterion 1).
3. `design-facts.ts` extraction + `record-homepage-chain.ts` import → design-render + record-homepage-chain tests + typecheck (criteria 3,4,5).
4. README updates.

Advisory size: ~7 files (2 deletions), under 35 turns.

## 7. Commands

```bash
bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts
bun test ./.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts
bun test ./.claude/skills/dev-render-satellite/test/design-render.test.ts
bun test ./.claude/workflow/scripts/test/record-homepage-chain.test.ts
bun run hooks:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads it back.

## 8. Done-when, evidence and report

All five commands green, committed as one or few commits on your worktree HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
