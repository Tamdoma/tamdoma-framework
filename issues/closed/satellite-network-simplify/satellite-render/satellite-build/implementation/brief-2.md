# Brief-2: renderer skill core (pipeline, variants, templates, receipts)

## 1. Goal

Build `dev-render-satellite`: one fork, thin `run` route, one script over all sites that turns spec files into a static MPA at `07-build/dist` plus record and receipt. Plan D4, D6, D7, D8, D15 (select/version plumbing only), D17, D18; brief C3, C4, C5, C6, C8, C10, C11, C12, C24 (render half; comparison dispatch verified in brief-5).

## 2. Numbered acceptance criteria

1. Per site the pipeline runs production sequence 1-6 in order: `generateSatelliteTokens` writes tokens.yaml; slot-plan read; run-bootstrap.mjs builds assets + manifest (rebuild when manifest older than slot plan); render every sitemap route by front-matter `url_path` with JSON-LD from `schema_payload_path`; `treeHash` + `writeBuildRecord` + `site-render` receipt via `updateNetworkLedger` (`output_hash` = dist hash); `runPerSite` audit for the site. Missing schema file halts naming the page; every referenced asset exists in dist; a fresh site with only tokens.yaml builds.
2. Markdown rendered by `markdown-it` with `html: false` (package.json dep); footer client-link block stripped before parsing and emitted as renderer markup; any other raw HTML halts naming the page; renderer injects no link.
3. Variants from `07-build/variant-assignment.json` per design API (`VARIANT_SLOTS` 5 slots, `seededAssignment`, `parseVariantAssignment`, typed halt `VARIANT_ASSIGNMENT_INVALID`); seeded write when absent, fixture `source: 'fixture'` respected; unknown slot/module halts; no off flag. `VARIANT_MODULES` reads `renderers/<RENDERER_VERSION>/modules.json` (brief-3 freezes it; this brief creates the source table + modules.json so the pipeline runs).
4. Pages use literal `bg-surface-*` / `text-role-*` carriers; text over image/gradient inside opaque carrier; no text or ancestor opacity emitted; fixture passes `check-rendered-contrast` with zero unresolved.
5. Per-persona 404 (`404.html` with site persona/tokens/variant chrome); two fixture 404s differ.
6. No Astro, client router, or JS bundle; one HTML file per planned route incl. depth-2 nested paths; `affectedSites` rendered (all sites when no cycle); halt on site k appends failed entry naming site, exits non-zero, reports no completion; two runs on same inputs give same dist hash, records equal except `built_at`.
7. Skill shape valid: `SKILL.md` + run route pass `skills:scan` and `contracts:verify`; fork never calls another skill (runs `render-sites.ts` CLI).

## 3. Read-first list

- Plan D4/D6-D8/D17/D18, design "Leaf architecture", "Variant assignment", "Renderer entry", "Production sequence", "Colour emission" (concept only; checker is brief-3)
- `.claude/skills/_template/SKILL.md` + `subroutines/` (copy skill shape), `.claude/workflow/skill-shape-contract.md` (:59-69 leaf rule)
- Brief-1 output: `_shared/libraries/{tree-hash,build-record,static-http}` (import, do not modify)
- Live: `generateSatelliteTokens`, slot-plan schema, run-bootstrap.mjs (:11-15), `runPerSite` in audit-core.ts, `affectedSites`, `updateNetworkLedger`, page-frontmatter schema, `SEMANTIC_*` in `_shared/schemas/semantic-carrier-contract.ts`
- Ponytail: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `.claude/skills/dev-render-satellite/`: `SKILL.md`, run-route subroutine, `scripts/render-sites.ts` (`RENDERER_VERSION`, `RendererUpgrade`, `renderSites(networkId, siteIds, upgrade)`), `scripts/variant-assignment.ts` (design API), `templates/` + variant modules source + `modules.json`, `renderers/<RENDERER_VERSION>/modules.json` seed (brief-3 owns the frozen bundle; keep this file's table identical to the source table).
- `renderSites` per site: token gen (import `generateSatelliteTokens` from design-create-design-system scripts), slot-plan read, spawn/shell run-bootstrap.mjs, assignment resolve, route render (sitemap `url_path` to nested `index.html`, JSON-LD embed, markdown-it html:false, footer block handling, carrier classes, 404), `treeHash`+record+receipt (site_id set, completed, `output_hash`=dist hash), `runPerSite` via constructed `AuditHandoff` (copy `run-fixtures.ts` handoff construction).
- `package.json`: add `markdown-it` (+ types if needed).
- Fixture sites for tests: extend the existing satellite fixture network minimally (depth-2 route, second persona); tests colocated under the skill (`test/` + `bun:test` files), red then green.
- Site URL from ledger domain (`https://<name>`); never pick a name.

## 5. Do-not, reasons and exceptions

- Do not build the frozen bundle, freeze script, expectations, or Q34 checker: brief-3 owns them. Exception: the `modules.json` seed table only.
- Do not modify shared libraries from brief-1: later units depend on them frozen. Exception: mismatch return with evidence.
- Do not change audit or deploy code: briefs 4-5 own it; call `runPerSite` as-is (legacy contract inputs still required until brief-4 lands; construct handoffs accordingly). Exception: none.
- Do not add a production variance-off flag or a `build_contract` field: forbidden by design. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: no freeze/checker work; brief-1 libs frozen; no audit/deploy edits; no off flag or contract field; mismatch over silent scope change.

## 6. Ordered steps

1. Skill skeleton + variant-assignment (criteria 3, 7): SKILL.md, run route, module; tests red/green; run skills:scan evidence.
2. Render pipeline + receipts (criteria 1, 6, 7): render-sites.ts, record+receipt, runPerSite call, affectedSites loop with failed-entry halt; tests red/green (missing schema halt, stale-manifest rebuild, asset existence, tokens-only site, determinism double-run).
3. Templates/carriers/markdown/404 (criteria 2, 4, 5): templates, markdown-it, footer block, carriers, 404; contrast-zero-unresolved + 404-differ + raw-HTML-halt tests red/green.
4. Affected-site fixture (criterion C24 render half): two-site network with open cycle for site-1; site-2 hash/entry untouched.
5. Run section 7 command; repair within this brief only.

Advisory size: about 14 files and under 56 turns; beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted test output and section 7 green. Name the `RENDERER_VERSION` value and `modules.json` table location for brief-3.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
