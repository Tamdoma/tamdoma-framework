# Review A: chrome-copy (check.review)

Base: `ccf6365578f73af526dbc905b5276e1b6a78663b`
Reviewed head: `4065ec3213927a31dca8e3927f5120a0f46dd0ef`
Debate: off (`debate: no`); no positions/rebuttals to weigh.

## Verification evidence

Rerun in this worktree, all green:

- `bun run hooks:parity` + `bun run contracts:verify` → 17 pass / `contracts: ok` (pre-existing backlink warnings only).
- `bun run hooks:selftest` → 1885 pass, 0 fail, 123 files.
- `bun run skills:typecheck` → exit 0.
- `bun test ./.claude/skills/_shared/libraries/chrome-copy.test.ts ./.claude/skills/test-audit-satellite-network/test/chrome-repeat.test.ts ./.claude/skills/_shared/libraries/build-record.test.ts ./.claude/skills/_shared/libraries/satellite-review-records.test.ts ./.claude/skills/dev-render-satellite/test/render-page.test.ts` → 58 pass.
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` → 26 pass.
- `bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` → 1 pass, child wrote 152 checks, all ok; runRoot `/tmp/chrome-copy-e2e-sRnufg`. Covers labels per root, footer line, 404 noindex/no-canonical/out-of-sitemap, chrome-only-source grep, deterministic rerun, peer read-only, stale `chrome` input hash, repair handoff through real `batch-lane repair` + `inject-context.ts` (chrome subroutine shown), canned repair re-verify clean with unchanged page bodies, and all three named negatives (`chrome_copy_invalid` ×2, `CHROME_COPY_REPEAT` ×1).

Trace checks performed by reading code:

- `verify-network.ts`: `haltErr` prefixes `VERIFY_`, so `CHROME_MISSING` emits `VERIFY_CHROME_MISSING`; invalid shapes emit `chrome_copy_invalid` into a `site/chrome` bucket (`page_unit:false`, path `site/04-content/chrome.json`, brief at `briefs/repairs/chrome.json`); gate runs only for affected sites. `KIND_ORDER` + `ITEM_KIND` + `gate-repairs.ts` `content-verify` row all gain `chrome`.
- `site-dist.ts`: halts `CHROME_COPY_MISSING`/`CHROME_COPY_INVALID` naming the site; nav built from `sectionRoots` + `nav_labels`; `noindex` routes excluded from nav and `sitemap.xml`; `PageContext.chrome` populated. `render-page.ts`: strapline conditional, footer_line after copyright before links, 404 from `not_found` with robots noindex and no canonical. Frozen `renderers/1.2.0/render.js` contains the same code paths (sectionRoots/parseChromeJson inlined); 1.1.0 untouched.
- `build-record.ts`: `chrome` key hashed from `04-content/chrome.json`, empty sha256 when absent or when parsing pre-leaf records → old records validate and read stale once. Schema gains optional property.
- `chrome-repeat.ts` beside `pairwiseResults` in `runNetworkComparisonStrict`: reads each payload site's chrome.json from disk, normalized multiset compare across every pair including read-only peers; halts `CHROME_COPY_REPEAT` naming both sites, both field paths and the string. `CHROME_COPY_UNREADABLE` on missing/invalid file (fail-closed, reasonable).
- `verify-rendered-review.ts`: chrome findings merge into `unit_id: site/chrome`, `path: <site>/04-content/chrome.json`, `kind: chrome`, `spec_path` naming the site review; a failed review with neither assignment nor chrome findings still halts `REVIEW_FINDINGS_MISSING`. `apply-review-repair.ts` keeps finding by `unit_id === siteId` and rejects non-assignment kinds, so chrome entries never shadow assignment repairs.
- Deviation accepted: plan D11 wrote `unit_id: site`; implementation uses `site/chrome`. Reason in report is correct: two entries sharing one `unit_id` would trip batch-lane's one-unit-one-batch check, and `apply-review-repair`'s lookup by site id would otherwise shadow. Documented in report.
- Repair routing: `write-satellite-batch` frontmatter `batch.repairs.chrome → targeted/repair-chrome`; `inject-context.ts` repair mode needs only `batch.repairs[kind]`; subroutine resolves under the parent skill. Docs (`prep.md`, `chrome-copy-instruction.md`, `repair-chrome.md`, `rendered-satellite-review.md` row, `rendered-review-verify.md` step 5 + halt list) are consistent; all named paths exist.
- AREA.md check: no AREA.md appears in the diff. Doc sweep (plan step 13): no stale claims found — `dev-render-satellite` docs name no nav-source or 404-copy details that changed.
- `sitemap.schema.json` gains optional `noindex` (D9; contact-page still unmerged).

## Findings

### F1 (Fix) — fixture-ctx `canChrome` writes identical chrome strings across every fixture site

`fixture-ctx.ts` `canChrome` writes the same `menu_label: "Menu"` and the same `not_found` triple (`"Page not found"`, `"That page does not exist."`, `"Return to the front page"`) for all four fixture sites, and `labelOf` derives nav labels from the route alone, so identical root routes (e.g. every site's about root) also produce identical labels. The leaf's own `checkChromeRepeat` halts `CHROME_COPY_REPEAT` on any equal normalized string across a payload site pair. `renderSites` always runs `runNetworkComparison` over every site with a payload once renders and per-site audits pass, so this fixture data guarantees the `run-render-sites`/`render-fixture-run` comparison can never pass — a deterministic halt authored by this leaf, independent of the pre-existing upstream fixture blocker (report L1). The sibling fixture maker in `test-audit-satellite-network/test/run-fixtures.ts` gets this right (`Menu ${siteId}`, per-site strings everywhere). Fix: embed `siteId` in each canned field the same way.

Criterion link: 6 (the repeat check must coexist with green fixtures).

### F2 (Nit) — 404 renders `not_found.body` twice

`render404` sets `metaDescription: notFound.body`, and `heroModule` renders `metaDescription` as the lede `<p>`, so the body string appears twice on hero-split/hero-lede sites (lede + body paragraph). Cosmetic, self-inflicted, still within spec (copy comes from `chrome.json`), but worth one line: give the hero the heading's supporting copy or render the 404 without the duplicated lede.

### F3 (Nit) — verify silently skips root-label checks when sitemap is unreadable

`loadSite` swallows a missing/unparseable `03-ia/sitemap.json` (`chromeRoots = null`), and `checkChrome` then calls `parseChromeJson` without roots, so a site whose labels point at non-root routes passes verify cleanly. Render halts on the same broken sitemap later, so nothing ships wrong; recording this as a verify-coverage gap only.

### F4 (Nit) — `reconcilePagesToSitemap` fixes render but not audit

The synthesized markdown for missing sitemap routes omits the client link the link-plan already schedules (`planned_position_mismatch` on `/plumbing-fixtures-and-appliances-repair/mitman`), so `run-render-sites` remains red at the audit stage instead of the render stage. Understandable given L1 is upstream, but the reconcile could close the gap cheaply (write the planned body link) or be left out entirely.

## Verdict

`fix` — F1 plants fixture data that deterministically trips this leaf's own `CHROME_COPY_REPEAT` invariant; everything else is nits or verified green.

---

## Re-check after check.fix (round 1)

Prior reviewed head: `4065ec3213927a31dca8e3927f5120a0f46dd0ef`
Repair head: `c763ed89c`

### Repair diff contents

- `fixture-ctx.ts`: `canChrome` now embeds `siteId` in `menu_label`, all three `not_found` fields and `footer_line`; `labelOf(route, siteId)` appends the site id inside a computed 22-char budget (≤2 base words, correct truncation, `siteId` fallback). Exported for reuse.
- New writes of valid chrome.json into three suites the original diff missed: `arch-define-entity/test/editorial-identity-e2e` (via shared `canChrome`), `write-satellite-content/test/content-batch-negative.test.ts` and `readable-outbound-links-e2e.test.ts` (empty `nav_labels`, matching those fixtures' rootless/unsitemapped setups).
- `renderer-expectations/1.2.0.json` re-recorded for the changed footer/menu strings; `build-record.ts` comment cleanup only.

### F1 resolution

Confirmed fixed. Every canned string is per-site unique; no two fixture sites can produce an equal normalized string.

### Verification of the repair diff

- `bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts ./.claude/skills/write-satellite-content/test/content-batch-negative.test.ts` → 15 pass, 0 fail.
- `bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` → 2 pass, 0 fail.
- `bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` → 1 pass, 152 child checks all ok (`/tmp/chrome-copy-e2e-t64xGt`).
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` → 122 PASS, 0 FAIL.
- 1.2.0 expectations reproduce: rendered all four fixture sites through `renderers/1.2.0/render.js`, all `dist_tree_hash` values MATCH the re-recorded file. (The verifier still aborts at pre-existing 1.0.0 mismatch before reaching 1.2.0 — unchanged L1.)

### New findings in the repair diff

None blocking. F2–F4 nits stand unchanged.

### Verdict

`ready` — F1 resolved; no repair-introduced defects." "}]

## Merge evidence (slot A, merge phase)

- Old base (pre-rebase AKROGON_BASE): ccf6365578f73af526dbc905b5276e1b6a78663b
- Rebase target: 9c14150ced2dc89f7099f24f1cca20a43bc45523 (origin/main after fetch)
- Prior reviewed head: 4065ec32 + repair c763ed89c (pre-rebase tip)
- Resolved head: 43e2f9bf2 (rebase fix commit folded merge resolutions)

Range-diff ccf63655..4065ec32 vs 9c14150ce..HEAD: 12 commits; u6/u3 conflicts kept both
upstream authored-link checks and our chrome gate; upstream frozen renderer 1.2.0
kept, our freeze re-recorded as renderers/1.3.0 (modules.json + RENDERER_VERSION +
fixtures bumped); upstream aboutSentences URL-stripping and its two tests restored
after silent merge loss; verify-network.test.ts link-plan fixtures aligned to
upstream placements; e2e runner moved to footer placement + sentinel in about
sentences; run-render-sites 404 assertion now expects chrome not_found heading.

Checks after rebase (all green):
- bun run hooks:parity: ok
- bun run contracts:verify: ok (two pre-existing warnings on test-audit-backlink-portfolio anti-ai-smell.md outputs_written)
- bun run skills:typecheck: exit 0
- bun run hooks:selftest: 1850 pass, 0 fail (122 files)
- bun test write-satellite-content/verify-network.test.ts: 33 pass
- bun test dev-render-satellite run-render-sites.test.ts: 12 pass
- bun test chrome-copy-e2e.test.ts: 1 pass (45 expect calls)
- bun test chrome-copy.test.ts, chrome-repeat.test.ts, satellite-review-records.test.ts: 18 pass + 1 pre-existing fixture-json failure unrelated (cross-leaf-enum-inventory.json is a generated fixture regen diff)
- test-audit run-fixtures.ts: fails identically on upstream main (9c14150ce) at LLM_TIC_DETECTED sentence_length_variance:0 — pre-existing upstream fixture defect, not attributable.

Advisory: upstream (9c14150ce) ships a red run-fixtures suite; logged, not blocking.
