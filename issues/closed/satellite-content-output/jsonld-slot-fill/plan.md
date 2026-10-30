# jsonld-slot-fill — plan.synthesis (slot A)

## Goal

Every `{"$ref":"content-weaver:<slot>"}` marker in a package site's planned JSON-LD is filled or the node removed by the renderer before render; uncovered markers halt the build naming site, slug, property path. Ships as frozen renderer `1.13.2` with that version's renderer-expectations fixture and homepage-chain audit-evidence re-captured. `check-schema-validity` refuses a package site's built page carrying `content-weaver:` at any renderer version, naming the repin; pooled sites are not scanned.

## Decisions

- **D1 — Fill site**: `fillSchemaPayload` inside `site-dist.ts::collectSources`, applied to `schemaEntry.payload` per sitemap page before `PageSource.schemaGraph` reaches `site-package-render.ts`. Reached by `renderSiteDist`, `prepareSiteDist`, `checkPackagePagesRender`; only package sites ever reach it (pooled `runPipeline` halts `SITE_PACKAGE_MISSING`/`SITE_PACKAGE_VERSION_UNSUPPORTED` — Correction 2).
- **D2 — Plain text**: new exported `bodyPlainText(body)` beside `parseBodyBlocks` in `render-page.ts` (design names this surface): strip each block's emitted HTML tags, `decodeHtml` (`.claude/shared/html-entities.ts`), join blocks `\n`.
- **D3 — Slot table** (parent-property keyed, per design Fill rules):
  - `description` markers (`page_description`, `about_body`, `contact_body`, `service_description`, `service_city_description`, `expert_bio`) ← frontmatter `meta_description`.
  - `articleBody` (`article_body`, `blog_post_body`) and `text` (`answer_body`, including nested `acceptedAnswer.text`) ← `bodyPlainText(bodyMarkdown)`.
  - `itemListElement` (`topic_hub_articles`, `topic_question_list`, `geo_question_list`) ← the page's own sitemap children of the member kind in sitemap order; `topn_list_items` ← the page's own `providers` array order (member kinds: `article` for `topic_hub_articles`; `question_detail` for both question lists — `geo_cluster` children of `question_detail` never exist under `parent-child-rules`, so geo lists always empty → node removed). Item shape `{"@type":"ListItem","position":n,"name":display_title|provider name,"url"?}`; `url` = `siteUrl + child.url_path` (or matching `provider_name` review child for topn).
  - `faq_pairs`, `comparison_table` → the enclosing top-level node is removed and every `{"@id": <removed id>}` reference stripped (no current template references them, so this is defensive for hand-written graphs).
  - Any other marker (unknown slot, or a covered slot on an uncovered parent property) → `SiteRenderHalt` `SCHEMA_SLOT_UNRESOLVED` with `siteId`, slug, JSON path (`payload[i].…`).
- **D4 — Version**: patch `1.13.2` (convention: feat→minor `1.13.0`, fix→patch `1.12.1`/`1.11.1`; a behavior fix within the package renderer). `RENDERER_VERSION` bump only; `PACKAGE_MIN_RENDERER` stays `1.12.0`. Frozen via `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, which self-spawns `record-expectations.ts --record`.
- **D5 — Audit**: new `jsonld-markers.ts` sibling to `chrome-repeat.ts` (`AuditHalt` pattern, `hasSitePackage` gate from `_shared/libraries/site-design`). `checkJsonLdMarkers(siteRoot, siteId)` scans `07-build/dist/*.html` for `content-weaver:`; halt `JSON_LD_MARKER_UNRESOLVED` naming site, page path, the site's recorded pin and the newest `renderers/<v>` (semver-max under `repoRoot() + .claude/skills/dev-render-satellite/renderers`). Called first in `checkSchemaValidity`, so `runPerSite` and `runNamedCheck` both enforce it, and the marker refusal fires before `identityBindingFor` reads `02-schema/schema.json`.
- **D6 — Enum/docs**: drop `aggregate_rating_value`, `aggregate_rating_count`, `review_body`, `question_text` from `contentWeaverRef.$ref.enum` in `arch-discover-page-schema/schema.schema.json`; rewrite `slots.md` one row per live slot with fill/removal rule, deleted slots named in a trailing note without the `content-weaver:` prefix (the criterion-7 test greps `` `content-weaver:<name>` ``); `process.md` Downstream Contracts names the renderer as marker owner and names the audit refusal; `dev-render-satellite/SKILL.md` `1.13.1`→`1.13.2`.
- **D7 — Existing networks**: repin via `renderer_upgrade` intent + rebuild; no replan (`checkDrift` blocks it anyway). Stored schemas carrying a deleted slot halt `SCHEMA_SLOT_UNRESOLVED` at render, the designed repair path.

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (`SitemapPage`, `loadSiteInputs`, `collectSources`, `runPipeline`, `SiteRenderHalt`)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (`PageSource`, `parseBodyBlocks`, `createMarkdown`)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`RENDERER_VERSION`, `resolveRendererVersion`, `renderSiteRecorded` — dev_source writes no build record)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, `test/record-expectations.ts`, `test/fixture-ctx.ts` (`seedChain`/`buildFixtureSites`/`makeRunRoot`), `test/site-package-render.test.ts`, `test/renderer-pair-release.test.ts` (`runBundle` shape)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`checkSchemaValidity` ~1613, `siteDist`, `htmlFiles`, `identityBindingFor`), `scripts/chrome-repeat.ts`, `test/run-fixtures.ts` (`makeSite`, `perSiteHandoff`, `runNamedCheck`, case list end ~6050)
- `.claude/skills/arch-discover-page-schema/` `schema.schema.json` (`$defs.contentWeaverRef`), `slots.md`, `process.md`, `templates/*.json`, `mapping.json`
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` (`renderSiteSchema`, `SitemapPage` — already has `providers?: string[]`, `provider_name`)
- `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` (criterion-7 owner: template ⊆ slots.md ⊆ enum)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`CHAIN_EVIDENCE_STALE`), `test/chain-evidence.ts`, `.claude/workflow/scripts/capture-chain-evidence.ts`
- `learnings/LESSONS.md` — applied: 2026-10-24 Test-Change trailer single-line; 2026-09-29 new-kind frozen mirror (rerecord all expectations); 2026-09-26 shared-doc drift (`SKILL.md` + `process.md` both name ownership).
- No missing resources; no env vars needed (`akrogon status` shows no `Missing:` lines).

## Interfaces

- `site-dist.ts`: `SitemapPage` gains `providers?: string[]`; `fillSchemaPayload(siteId, slug, payload, sitemap, metaDescription, bodyMarkdown, siteUrl): unknown[]` (internal).
- `render-page.ts`: `export function bodyPlainText(body: string): string`.
- `audit-core.ts`/`jsonld-markers.ts`: `export function checkJsonLdMarkers(siteRoot: string, siteId: string): void`, called first in `checkSchemaValidity`; needs `siteRoot`, `hasSitePackage`, `siteDist`, `htmlFiles`, `repoRoot()`, pinned version from `07-build/build-record.json` when present.
- `render-sites.ts`: `RENDERER_VERSION = "1.13.2"`.

## Units and waves

### U1 — renderer fill + freeze (wave 1)

Owns: `dev-render-satellite/scripts/{site-dist,render-page,render-sites}.ts`, `arch-discover-page-schema/{schema.schema.json,slots.md,process.md}`, `dev-render-satellite/SKILL.md`, `renderers/1.13.2/`, `test/fixtures/renderer-expectations/1.13.2.json`. Shared test resource: none (its own tmp run roots). Tests: `test/jsonld-slot-fill.test.ts` (committed red at `cc7319cbaf`).

### U2 — audit marker refusal (wave 1, parallel — disjoint files, no shared fixture)

Owns: `test-audit-satellite-network/scripts/jsonld-markers.ts`, `scripts/audit-core.ts` (one-line call), `test/run-fixtures.ts` cases (already committed). Shared test resource: none.

### U3 — chain evidence re-capture (wave 2; needs frozen 1.13.2 + audit refusal landed)

Owns: `fixture-network/homepage-chain/audit-evidence/{v1,v2}/`, manifest versions. Command: `bun run chain-evidence:capture`, then `bun run test:satellite-fixture-network` (its `CHAIN_EVIDENCE_STALE` check is the observation). Live lighthouse/Playwright/blepsis — run and report; no stub.

Two parallel wave-1 units + one wave-2 unit; not serial-solo.

## Done-criteria → observations

### C1 — fill correctness per site type

- Boundary: `renderSites(dev_source)` (real `render-sites.ts` route) + `runBundle` on frozen dirs; sites planned by real `schema-mapper.ts` (chain seeds site-1/2; `buildFixtureSites` full chain site-3/4 + `writeMinimalPackage`).
- Before: emitted ld+json carries `{"$ref":"content-weaver:*"}` (observed red: `expect(allHtml).not.toContain("content-weaver")` received marker payload — `check jsonld-fill-red`, `jsonld-fill-red2` under `implementation/`).
- After: no `content-weaver` text; `description` = frontmatter `meta_description`; `articleBody`/`acceptedAnswer.text` = body plain text; `itemListElement` = page's own children/`providers` in order. 1.13.1 same inputs emit markers (PASS already — contrast leg).
- Failure caught: markers shipped to dist (the #487 defect).
- Command: `akrogon run-check --name jsonld-fill -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts`. Size: seconds. Rerun trigger: any edit to `site-dist.ts`/`render-page.ts`/frozen bundle — replay is the suite itself, no recording.
- Condition checks: (a) "every description equals meta_description" — asserted per node (red shown); (b) "plain text no markup" — `articleBody` regex + exact-match to independent `expectedPlain` transform (red shown); (c) "sitemap order" — array equality vs sitemap children and `providers` array (red shown); (d) "1.13.1 emits markers" — bundle leg, already green at base.

### C2 — node removal + reference stripping

- Boundary: same render; parsed `@graph` node sets.
- Before: `FAQPage`/`ItemList` nodes emitted with marker bodies (red in same run).
- After: FAQPage absent and `#faq` gone from serialized graph; comparison `ItemList` + `#comparison` absent; `geo_cluster` + review-home `ItemList` absent (empty member set); other nodes/literals unchanged (`name`, `url`, `about` literals asserted).
- Command: same file/command as C1.
- Condition checks: "no remaining node references their @id" — `JSON.stringify(graph)` substring assertion against `#faq`/`#comparison`; an injected `hasPart:{"@id":"…#faq"}` is covered by D3's strip rule — verified at implement time by extending the C2 tamper case (recorded as open point: reference removal only fires on hand-written graphs; no template emits such references today — design "Open for the plan" answered).

### C3 — uncovered marker halts

- Boundary: `renderSites` with tampered `schema.json` (`payload[0].aggregateRating = {"$ref":"content-weaver:aggregate_rating_value"}`).
- Before: build proceeds, marker emitted — red shown (`halt?.code` undefined, `check jsonld-fill-red2`).
- After: `SiteRenderHalt SCHEMA_SLOT_UNRESOLVED` message contains `site-1`, `home`, `aggregateRating`.
- Command: same file. Condition: halt names site+slug+path — message assertions (red shown).

### C4 — version resolution + frozen byte identity

- Boundary: `resolveRendererVersion` via `renderSites` receipts; `renderers/` git blobs.
- Before/after: pin semantics unchanged (fresh→`RENDERER_VERSION`, record pin survives, upgrade overrides). Both cases PASS at base — they pin the pre-change behavior the criterion keeps.
- Byte-identity: existing `renderer-pair-release.test.ts` "every earlier frozen renderer directory matches its committed bytes" — already proves C4's last clause; bump `NEW_VERSION`/`PREVIOUS_VERSION` to `1.13.2`/`1.13.1` so it covers the new dir (Test-Change required for that file at implement).
- Frozen-bundle legs: `runBundle("1.13.2")` red (`Module not found …/renderers/1.13.2/render.js` — `check jsonld-fill-red2`), `runBundle("1.13.1")` markers green.
- Command: same file.

### C5 — audit refusal

- Boundary: `runNamedCheck('check-schema-validity', perSiteHandoff)` — the real per-site audit entry.
- Before: no halt on marker dist (red: `runNamedCheck did not halt` — `check jsonld-markers-red`, `jsonld-markers-red2`).
- After: `AuditHalt JSON_LD_MARKER_UNRESOLVED` naming site/page/repin version; marker-free package dist passes; pooled dist carrying markers passes (unscanned).
- Command: `akrogon run-check --name jsonld-markers -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only schema-validity`. Size: seconds. Rerun trigger: `audit-core.ts`/`jsonld-markers.ts` edits; runner is the suite.
- Condition checks: "for a dist rendered by 1.13.1" — the injected fixture is the literal ld+json shape C1's 1.13.1 leg proves that version emits; refusal is over the shape, so the conjunction covers it. "naming the repin" — message must match `/1\.\d+\.\d+/` (red shown by the same case). Pooled skip: pass case shown green pre-change and must stay green post-change (it re-parses the planted marker ld+json — valid JSON, no `_identity_binding_hash` planted, `site_type` partner_business so `checkLocalQaSchema` skips).

### C6 — `bun run test:satellite-fixture-network` passes

- Existing `checks.cheap` command; locked. Observation: full homepage-chain v1+v2 replay incl. `CHAIN_EVIDENCE_STALE` manifest check — red until U3 re-captures under 1.13.2, green after. Size: minutes (75s+ timeout suite). Rerun trigger: `RENDERER_VERSION` or audit-evidence change.
- Condition: `manifest.versions.renderer` must equal new version — enforced by the runner's own staleness halt; no new test.

### C7 — slots.md ↔ enum agreement

- Boundary: `review-page-contracts.test.ts` reads `slots.md`, `schema.schema.json` `$defs.contentWeaverRef`, rendered review templates.
- Observation: `bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` (the standing-design named proof; subset-of checks: every template `$ref` ∈ slots.md ∩ enum).
- No new test: the file already parses both sides and the enum; "4 slots no longer listed" is a doc edit verified by enum diff + the test staying green (a leftover `` `content-weaver:review_body` `` in slots.md would fail the subset direction only if a template used it — so the deleted names must leave slots.md entirely; verified by review and enum diff).
- Size: seconds. Rerun trigger: slots.md/enum/template edits.

## File checklist (owned paths)

| File | Unit | Change |
|---|---|---|
| `dev-render-satellite/scripts/site-dist.ts` | U1 | `SitemapPage.providers`, `fillSchemaPayload` in `collectSources` |
| `dev-render-satellite/scripts/render-page.ts` | U1 | export `bodyPlainText` |
| `dev-render-satellite/scripts/render-sites.ts` | U1 | `RENDERER_VERSION 1.13.2` |
| `dev-render-satellite/test/jsonld-slot-fill.test.ts` | U1 | new (committed red) |
| `dev-render-satellite/test/renderer-pair-release.test.ts` | U1 | version constants → 1.13.2/1.13.1 (Test-Change trailer) |
| `dev-render-satellite/renderers/1.13.2/` + `test/fixtures/renderer-expectations/1.13.2.json` | U1 | `freeze-renderer.ts` output |
| `arch-discover-page-schema/schema.schema.json` | U1 | drop 4 enum entries |
| `arch-discover-page-schema/slots.md` | U1 | per-slot fill/removal rows, drop 4 |
| `arch-discover-page-schema/process.md` | U1 | renderer owns fill/removal; audit refuses residue |
| `dev-render-satellite/SKILL.md` | U1 | 1.13.1→1.13.2 + one fill sentence |
| `test-audit-satellite-network/scripts/jsonld-markers.ts` | U2 | new check module |
| `test-audit-satellite-network/scripts/audit-core.ts` | U2 | call at top of `checkSchemaValidity` |
| `test-audit-satellite-network/test/run-fixtures.ts` | U2 | 3 cases (committed) |
| `fixture-network/homepage-chain/audit-evidence/{v1,v2}` + manifest | U3 | re-capture |

## Docs (agent + human)

- `.claude/skills/arch-discover-page-schema/slots.md` — fill/removal rules per slot (D6).
- `.claude/skills/arch-discover-page-schema/process.md` — Downstream Contracts names renderer owner + audit refusal (D6).
- `.claude/skills/arch-discover-page-schema/SKILL.md` — line 74 "content-weaver `$ref` markers for deferred content fields": keep wording (mapper still emits markers) or add "resolved by the renderer" — implementer picks minimal true edit.
- `.claude/skills/dev-render-satellite/SKILL.md` — version line 141 + fill sentence (D6).
- `.claude/skills/test-audit-satellite-network/SKILL.md` — one line on the marker refusal if a check list exists; else none.
- `.claude/skills/write-satellite-content/SKILL.md` — no change (no marker claims found).
- No human-facing docs outside these SKILL/skill files carry the marker story (grounding index + greps checked).

## Verification

- `bun run framework:verify:cheap` (includes `hooks:typecheck`, `test:render-satellite`, `test:audit-satellite-network`, `test:satellite-fixture-network`).
- `bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` (C7).
- `grep -r "content-weaver:"` over a 1.13.2-rendered dist returns nothing; `git status renderers/` shows only the `1.13.2/` tree.

## Risks

- R1: `buildFixtureSites` runs the real network-plan chain per test (~1s observed); acceptable.
- R2: `chain-evidence:capture` needs live lighthouse/Playwright/blepsis; if the host lacks them U3 blocks — run and report, never stub.
- R3: `bodyPlainText` normalization choices change the recorded `1.13.2.json` expectations bytes — whatever the deterministic emit is, it is the record (by design).
- R4: `runBundle` cwd must be `SKILL_DIR` (comment `#494`: siblings chdir into deleted roots); encoded in the committed test.
- R5: criterion-5's pass cases are green at base; they stay green post-change only if the marker scan runs before identity binding and skips `hasSitePackage`-false sites — the D5 call-site order is the guard.

## Implementation notes (2026-10-29, implement A)

- Criterion-4 plan line corrected: `renderer-pair-release.test.ts` `NEW_VERSION`/`PREVIOUS_VERSION` stay `1.11.1`/`1.11.0`. The file is a per-release pair proof for the SEMANTIC_CONTRAST change; its byte-identity test already enumerates every committed `renderers/` dir except `NEW_VERSION`, so `1.13.2` is covered as written. No edit, no Test-Change needed.
- `bodyPlainText` contract pinned by the committed test's `expectedPlain`: per-block inline text (image alt dropped, code inline kept), internal whitespace collapsed to single spaces, blocks joined by a single space, `decodeHtml` applied. A definitional gap between `expectedPlain` and real fixture content is an A-side test correction, not worker scope.
- `SitemapPage.providers` already flows through `loadSiteInputs` (sitemap.json carries it; the type lacked the field).

## Red-run citations (recorded beside criteria)

- `check jsonld-fill-red: 1 .../check-jsonld-fill-red-1793274695495-592797.log` — C1/C2 markers emitted; C3 no halt; C4b fixture-shape fault (fixed).
- `check jsonld-fill-red2: 1 .../check-jsonld-fill-red2-1793274733226-606567.log` — C1/C2/C3 red on fill absence; `1.13.2` bundle `Module not found`; C4 legs green at base; `1.13.1` contrast green.
- `check jsonld-markers-red: 1 .../check-jsonld-markers-red-1793274740560-607358.log` — C5 refusal absent (`runNamedCheck did not halt`).
- `check jsonld-markers-red2: 1 .../check-jsonld-markers-red2-1793274742826-607653.log` — same refusal red; pass/pooled cases green at base.
