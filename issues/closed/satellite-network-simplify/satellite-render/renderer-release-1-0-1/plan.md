# Plan: renderer-release-1-0-1

Direct synthesis (debate: no). Source: brief.md + design.md + live tree. Brief and design agree; no conflict note needed.

## Read-first

- `docs/reference-index.md` (grounding index)
- `.claude/skills/AREA.md`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (version selection, RENDERER_VERSION)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (generator contract)
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` (`ownModulesPath`, frozen-table rule)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`, `scripts/render-bundle-entry.ts` (frozen surface)
- `.claude/skills/dev-render-satellite/test/record-expectations.ts`, `test/render-fixture-run.ts`, `test/run-render-sites.test.ts`, `test/variant-assignment.test.ts`, `test/render-page.test.ts`
- `learnings/LESSONS.md` (rebase-regen, doc-grep, leaf-artifact location)

## Concrete scenario

Live run 13: site with no recorded version resolved to frozen `1.0.0/render.js`, emitted `<li><p>`, failed the audit. After this leaf: `RENDERER_VERSION` is `1.0.1`, fresh site (no `build-record.json`) resolves via `resolveRendererVersion` to `1.0.1`, `versionDirFor` loads `renderers/1.0.1/render.js`, whose bundled `markdownBodyToHtml` hides `<p>` on tight-list tokens (`tokens[idx].hidden`), so dist has no `<p` inside `<li>` and balanced counts. A site recorded at `1.0.0` still resolves to `1.0.0` and renders byte-identical bytes unless an upgrade pin moves it.

## Decisions

- D1: Bump exactly two source lines before freezing: `RENDERER_VERSION` in `scripts/render-sites.ts` and `renderer_version` in `modules.json`, both to `1.0.1`. No other renderer source change. Rationale: the frozen bundle's version comes from `modules.json` via `ownModulesPath`, fresh-build selection comes from `RENDERER_VERSION`; both must move together.
- D2: Skill manifest versions stay `1.0.0` (`SKILL.md`, `subroutines/phases/run.md`). They version the skill contract, not the renderer. Neither file names a `renderer_version` literal (verified by grep), so criterion 5 does not touch them.
- D3: `renderers/1.0.1/` and `test/fixtures/renderer-expectations/1.0.1.json` are written only by `bun scripts/freeze-renderer.ts` (which spawns `record-expectations.ts --record`). Never hand-edit. Complete means: `render.js` + `modules.json` + `closure.json` + `runtimes.json` + 9 `ASSET_FILES` present, `closure.json` file list equals disk, every hash matches, `runtimes.json` includes the running Bun.
- D4: Tight-list proof for 1.0.1 is a new bun test that spawns `renderers/1.0.1/render.js` with a request JSON against a real fixture site carrying a tight list, then asserts on dist HTML: no `<p[\s>]` inside any `<li>...</li>` span and equal `<p[\s>]` / `</p>` counts. Not a source import of `markdownBodyToHtml` (already covered), not a string grep of `render.js` (vanity).
- D5: Current-vs-release triage. Move to `1.0.1` (means current): `render-sites.ts`, `modules.json`, `render-fixture-run.ts` `CURRENT` + `--variant-fixture` file version, `run-render-sites.test.ts` upgrade/record/mismatch assertions about the current target, `variant-assignment.test.ts` fixtures that flow through `resolveVariantAssignment` (it requires file version equals running `1.0.1`), `render-page.test.ts` ctx `rendererVersion`. Stay at `1.0.0` (means the release): `renderers/1.0.0/`, `1.0.0.json`, `record-expectations.ts` scenarios injecting `1.0.0` as old, audit + fixture-network `renderer_version` fixtures (audit inputs, never compared to current), every `_schema_version` / token-generator / skill-version literal.
- D6: Keep one explicit old-pin case at `1.0.0` in `variant-assignment.test.ts` via `parseVariantAssignment` (validates against the file's own frozen table, still ships), plus the existing `0.9.0` unavailable case. Everything asserting the running renderer moves to `1.0.1`.
- D7: Add `renderers/1.0.1/assets/.claude/skills/arch-discover-page-schema/schema.schema.json` to `cross-leaf-enum-inventory.json` with the same location and enum. The audit discovery walk covers `renderers/*` assets (only this file holds all four site types); without the entry the inventory coverage check fails after freeze.
- D8: Prove selection explicitly: fresh render (no prior record) writes `build-record.json` with `renderer_version 1.0.1`; a site recorded at `1.0.0` re-renders with `1.0.0` unless `--upgrade` moves it. Do not rely on implicit green; assert record versions in `run-render-sites.test.ts`.

## Needed interfaces

- `resolveRendererVersion({siteRoot, siteId, upgrade})` in `render-sites.ts`: upgrade pin first, prior record second, `RENDERER_VERSION` for fresh.
- `versionDirFor(version, siteId)` in `render-sites.ts`: asserts bundle + modules + tested Bun, halts `RENDERER_VERSION_UNAVAILABLE` / `RENDERER_RUNTIME_UNTESTED`.
- Frozen bundle CLI `renderers/<v>/render.js <request.json>`: request `{site_root, site_id, site_url, seed}`, stdout `{renderer_version, written}`, stderr `{code, message}`.
- `ownModulesPath()` / `loadVariantModuleTable(v)` / `seededAssignment(id, seed, v)` / `parseVariantAssignment(root)` / `resolveVariantAssignment({siteId, siteRoot, seed})` in `variant-assignment.ts`. Note `ownModulesPath` prefers frozen `renderers/<modules.json version>/` once it exists, and seeded picks hash `site|seed|slot|version`.
- `bun scripts/freeze-renderer.ts`: reads `RENDERER_VERSION`, refuses overwrite, bundles, copies `modules.json` + assets, seals closure, spawns `record-expectations.ts --record <v>`.
- `bun test/record-expectations.ts` (verify all + source-drift vs `modules.json` current), `--scenario old-pin`, `--scenario removed-module`.

## Acceptance criteria

- AC1 (brief 1): `RENDERER_VERSION` is `1.0.1`; `renderers/1.0.1/` generated by the script with `closure.json`, `modules.json`, `runtimes.json`, assets complete per D3.
- AC2 (brief 2): `renderers/1.0.1/render.js` renders a tight list with no `<p` inside `<li>` and balanced counts, proven by the D4 frozen-bundle test.
- AC3 (brief 3): `renderers/1.0.0/` and `1.0.0.json` byte-identical (`git diff --exit-code` on both paths); old-pin scenarios still pass.
- AC4 (brief 4): fresh build records `1.0.1`; recorded `1.0.0` rebuilds with `1.0.0`; upgrade pin moves the site (D8 assertions green).
- AC5 (brief 5): only D5 move-list changed; D5 stay-list untouched (verified by `git diff` review per file).
- AC6 (brief 6): the seven commands below all pass.

## Ordered checklist

1. `scripts/render-sites.ts`: set `RENDERER_VERSION` to `1.0.1`. (AC1, AC4)
2. `modules.json`: set `renderer_version` to `1.0.1`. (AC1, AC4)
3. Run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` from repo root. Generates `renderers/1.0.1/` + `test/fixtures/renderer-expectations/1.0.1.json`. If a rebase lands after this, delete both outputs and re-run freeze last. (AC1)
4. New `test/render-frozen-tight-list.test.ts`: build fixture site via `fixture-ctx`, add a tight-list page (content + sitemap + schema + slot-plan per `extendSite` pattern), spawn `renderers/1.0.1/render.js`, assert D4 on dist HTML. Runs under `bun test ./test/`. (AC2)
5. `test/render-fixture-run.ts`: `CURRENT` to `1.0.1`; `--variant-fixture` file `renderer_version` to `1.0.1`; mismatch assertions `0.9.0` vs `1.0.1`. (AC4, AC5)
6. `test/run-render-sites.test.ts`: upgrade `to_version`/record/mismatch expectations that mean current to `1.0.1`; assert fresh full-render build records carry `1.0.1`. (AC4, AC5)
7. `test/variant-assignment.test.ts`: running-renderer fixtures to `1.0.1`; keep one `1.0.0` `parseVariantAssignment` case and the `0.9.0` halt case. (AC3, AC5)
8. `test/render-page.test.ts`: ctx `rendererVersion` to `1.0.1`. (AC5)
9. `.claude/skills/test-audit-satellite-network/test/fixtures/cross-leaf-enum-inventory.json`: add the D7 `1.0.1` surface entry. (AC6)
10. Prove `git diff --exit-code -- .claude/skills/dev-render-satellite/renderers/1.0.0 .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json` and review the full diff against the D5 stay-list. (AC3, AC5)
11. Run the seven verification commands. (AC6)

Do not touch: `renderers/1.0.0/*`, `1.0.0.json`, `SKILL.md`, `kit/quickref.md`, `subroutines/phases/run.md`, `record-expectations.ts` scenario versions, audit/fixture-network `renderer_version` fixtures, any `_schema_version`, live-replay code.

## Verification

```sh
git diff --exit-code -- .claude/skills/dev-render-satellite/renderers/1.0.0 .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json
bun run test:render-satellite
bun run test:renderer-expectations
bun run test:renderer-colour
bun run test:satellite-fixture-network
bun run skills:typecheck
bun run hooks:typecheck
bun run framework:verify
```

`test:renderer-expectations` verifies both frozen versions plus source-drift and both scenarios. `framework:verify` covers the enum inventory. Record each command's pass plus the new frozen test path in the report.

## Docs

No agent or human doc affected: `SKILL.md`, `kit/quickref.md`, and `subroutines/phases/run.md` carry no `renderer_version` claim (grep-verified; only halt codes and renderer_upgrade shape, unchanged).

## Open limitation

Seeded slot picks hash `rendererVersion`, so fresh `1.0.1` renders legitimately differ from `1.0.0` beyond tight lists. Upgraded sites keep their recorded slots via migration; fresh sites may pick different modules than `1.0.0` would have. Inherent to versioned seeding, not a defect.

## Dependencies and ordering

No open dependencies; satellite-build and render-tight-lists are merged. Internal order only: bump (steps 1-2) before freeze (step 3) before test edits and verification (steps 4-11).

## Credentials

Design names no variable and standing design states no secret exists, so no `.env` check applies.
