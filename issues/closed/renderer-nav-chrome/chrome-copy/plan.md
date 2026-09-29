# Plan: chrome-copy (synthesis, debate off)

Direct synthesis from brief + locked design. No positions or rebuttals exist
(`debate: no`). Design wins on conflict; none found.

Dependency `editorial-identity` is merged. `persona.editorial_identity` is
live in this checkout (`prepare-briefs.ts`, page-brief schema). No wait.

## Read-first list

- `.claude/skills/_shared/libraries/chrome-copy.ts` (new, D1) once written
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (nav build ~396,
  sitemap.xml write)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (header, footer,
  404)
- `.claude/skills/dev-render-satellite/templates/context.ts` (PageContext)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
  (ITEM_KIND ~84, buckets, repair briefs)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (ROUTE_KINDS)
- `.claude/skills/_shared/scripts/batch-lane.ts` (repair mapping ~335)
- `.claude/skills/_shared/scripts/inject-context.ts` (repair-kind gating ~163)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
  (`pairwiseResults`, `inferSiteRootFromPayloadPath`, `networkQAChecks`)
- `.claude/skills/_shared/libraries/build-record.ts` + schema
- `.claude/skills/_shared/libraries/satellite-review-records.ts`
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
  (merge ~D13)
- `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts`
  (entry lookup ~143)
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` and
  `write-satellite-content/test/readable-outbound-links-e2e.test.ts`
  (e2e fixture patterns to reuse)
- `learnings/LESSONS.md` 2026-09-13 bun-test `./` prefix, 2026-09-27
  grep-absence self-match

## Decisions

- D1: one new pure module owns all chrome logic:
  `_shared/libraries/chrome-copy.ts`, zero infra imports (bundle-safe; the
  frozen bundle already inlines `_shared/tree-hash`). Holds the `ChromeJson`
  type, `parseChromeJson`, `normalizeChromeString`, `SECTION_KINDS`,
  `sectionRoots`, `chromeStrings`. Both content-phase scripts and the
  renderer import it. site-nav reuses `sectionRoots` later (its criterion 1).
- D2: `sectionRoots(pages, siteType)` returns
  `Array<{route, kind}>`: pages whose kind is in the site-type set AND whose
  `parent_url_path` is `/` AND not `noindex`, in sitemap order, with the
  about page (same conditions) last as the utility entry. Sets:
  partner_business `[service]`, review_or_comparison `[topn_list]`,
  info_or_blog `[topic_hub]`, local_qa `[topic_cluster, geo_cluster]`.
  Home (brand links `/`), contact (footer link), blog posts, child kinds
  and noindex routes are never roots. Ground: `parent-child-rules.json`
  parents `/` per type; design merge note (B) requires kind+parent, not
  parent alone.
- D3: `chrome.json` shape (file `04-content/chrome.json`):
  `{_schema_version:"1.0.0", site_id, nav_labels:{route:label},
  menu_label, not_found:{heading,body,return_link}, footer_line,
  strapline?}`. Contract doc is new
  `write-satellite-content/data/chrome.schema.json`; enforcement is D1
  `parseChromeJson`. Label rule: trimmed non-blank, `string.length <= 22`.
  Word count (1-3) and meaning are writing-instruction only, not verified.
- D4: production writing is a prep-phase agent step, not a batch lane: after
  `prepare-briefs.ts`, the prep agent writes one `chrome.json` per site from
  `01-persona/persona.json` editorial identity plus sitemap section-root
  display titles, following new `shared/chrome-copy-instruction`
  (1-3 words, <=22 chars, keep meaning, strapline absent unless the
  identity supports it, nothing invented). The e2e cams this step with
  checked-in fixtures.
- D5: verify-network chrome gate, affected sites only: missing file halts
  (`VERIFY_CHROME_MISSING`, the only halt); unparseable or shape-wrong
  file, a nav root with no label, a label for a non-root, a label over
  22 chars, or a blank required field (blank strapline counts when the
  key is present) each emit item code `chrome_copy_invalid` with
  site+route+field in the detail. `ITEM_KIND` and `KIND_ORDER` gain
  `chrome`. Chrome bucket: unit `site/chrome`, unit_type `chrome`,
  path `site/04-content/chrome.json`, spec a minimal chrome repair brief
  (`briefs/repairs/chrome.json`: site_id, editorial_identity,
  section_roots with display titles, constraints), evidence_path = path
  (output is the file itself, like dilutor_choice).
- D6: repair routing: `gate-repairs.ts` `content-verify` kinds gain
  `chrome`; `write-satellite-batch/SKILL.md` `batch.repairs` gains
  `chrome: targeted/repair-chrome`; new subroutine
  `write-satellite-content/subroutines/targeted/repair-chrome.md` rewrites
  only the named site's `chrome.json`, runs no assembly, writes no page.
  Repair-mode units need only `batch.repairs[kind]`
  (`inject-context.ts:163`), so no `batch.units` entry is needed.
- D7: renderer: `site-dist.ts` loads `chrome.json` (halts
  `CHROME_COPY_MISSING` / `CHROME_COPY_INVALID` naming the site), builds
  nav from D2 with labels, filters noindex entries from nav and
  `sitemap.xml`, and populates `PageContext.chrome`. `render-page.ts`
  renders labels, strapline as brand tagline when present (no element
  when absent), footer_line after copyright before links, and the 404
  from `not_found`. No truncation anywhere. Fixed strings stay hardcoded:
  `Skip to content`, breadcrumb `Home`. `menu_label` is carried in
  context and validated; the button itself belongs to site-nav
  (design Excluded decisions: menus). Variants keep current structure.
- D8: 404: `<meta name="robots" content="noindex">`, no canonical, stays
  out of `sitemap.xml` (already the case: sitemap is built from sitemap
  pages only). Sitemap entries with `noindex:true` keep canonical, gain
  the robots meta, and are excluded from `sitemap.xml` and nav.
- D9: shared noindex change with contact-page criterion 3
  (`sitemap.schema.json` gains optional `noindex`, plus D8 handling):
  implement here; contact-page is still in plan.synthesis, so if it
  merges first, drop that hunk at rebase and reuse. Never depends on
  `thank_you`, which does not exist yet.
- D10: build freshness: `input_hashes` gains `chrome` (sha256 of
  `04-content/chrome.json` bytes, empty-hash when absent).
  `parseBuildRecord` defaults a missing `chrome` key to the empty hash so
  existing recorded builds still validate (and then read stale on
  chrome, forcing one rebuild). Schema gains the optional property.
- D11: rendered-review chrome finding: `ReviewFinding` gains
  `{kind:"chrome", field, failure}` naming the chrome.json field;
  envelope repairs widen to `kind:"assignment"|"chrome"`.
  `verify-rendered-review.ts` merges chrome findings into
  `{unit_id:site, path:site/04-content/chrome.json, kind:"chrome",
  items, spec_path:site review}`. `apply-review-repair.ts` looks up
  `kind:"assignment"` only. `rendered-satellite-review.md` findings map
  gains the chrome row; P2 keeps judging near-repeats (no P2 change).
- D12: audit repeat check beside `pairwiseResults` in `audit-core.ts`:
  read each payload site's `chrome.json` from disk via
  `inferSiteRootFromPayloadPath` (precedent: `networkQAChecks`), flatten
  with D1 `chromeStrings`, normalize with D1 `normalizeChromeString`
  (lowercase, strip punctuation, collapse spacing). Any equal normalized
  string across a site pair halts `CHROME_COPY_REPEAT` naming both
  sites, the field path(s), and the string. Runs over all payload sites
  including read-only peers. No `Payload` schema change.
- D13: ship in a new frozen renderer version: bump `RENDERER_VERSION`
  (next minor at implement time; no number is promised, later leaves
  rebase per issue), run `freeze-renderer.ts`, keep released versions
  and recorded build versions untouched.
- D14: e2e at
  `.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts`
  follows the `readable-outbound-links-e2e` pattern (checked-in fixtures
  stand in for agent writing; real assemble, verify, render through the
  frozen D13 bundle, per-site audit, network comparison). Fixture
  network: one site per type plus a read-only peer (ledger cycle leaves
  the peer out of the affected set; peer ships fixed chrome + content).
  Minimal pages per site: home, about, >=1 page per section kind.
  Asserts: labels on every nav root; dist chrome text equals chrome.json
  strings with no other English chrome source (absence grep excludes the
  test scope per 2026-09-27 lesson); 404 noindex without canonical and
  absent from sitemap; identical rerun (dist hashes); stale build after
  only chrome.json changes; verify-emitted chrome repairs handoff runs
  through the real `inject-context.ts` for write-satellite-batch and
  shows the chrome subroutine, then a canned chrome.json fix reruns
  verify clean with page-body hashes unchanged. Negatives, each with its
  named error: missing label, 23-char label (`chrome_copy_invalid`),
  footer equal to the peer's (`CHROME_COPY_REPEAT`). Output under
  `os.tmpdir()` via `mkdtempSync` (2026-09-22 lesson).

Open limitation: rendered-review `chrome` repair entries have no
automated applier; remediation is the D6 lane plus re-render and
re-review.

Credentials: none named by brief or design. No env check.

## Needed interfaces

- `ChromeJson`, `ChromeCopyHalt(code, siteId, route, field, message)`,
  `parseChromeJson(value: unknown, siteId: string): ChromeJson`,
  `normalizeChromeString(s: string): string`,
  `sectionRoots(pages: {url_path,page_kind,parent_url_path,noindex?}[],
  siteType): {route,kind}[]`,
  `chromeStrings(c: ChromeJson): {field,value}[]`
  (fields: `nav_labels:<route>`, `menu_label`, `not_found.heading`,
  `not_found.body`, `not_found.return_link`, `footer_line`, `strapline?`)
- `PageContext.chrome = {menuLabel, footerLine, strapline|null,
  notFound:{heading,body,returnLink}}`; nav titles are the labels
- Verify: item `chrome_copy_invalid`, kind `chrome`,
  halt `VERIFY_CHROME_MISSING`
- Renderer halts: `CHROME_COPY_MISSING`, `CHROME_COPY_INVALID`
- Audit halt: `CHROME_COPY_REPEAT`
- Review: finding `{kind:"chrome", field, failure}`, envelope repair
  `kind:"chrome"`
- `BuildInputHashes` gains `chrome: string`

## Ordered checklist

1. D1 new `_shared/libraries/chrome-copy.ts` + unit test beside it
   (criteria 1, 2, 6).
2. D3 new `write-satellite-content/data/chrome.schema.json` (criterion 1).
3. D4 prep chrome step: `write-satellite-content/subroutines/phases/prep.md`,
   new `subroutines/shared/chrome-copy-instruction.md`,
   `write-satellite-content/SKILL.md` subroutine row + outputs
   (criteria 1, 3).
4. D5 `write-satellite-content/scripts/verify-network.ts` chrome gate +
   repair brief; extend `verify-network.test.ts` (criterion 4C).
5. D6 `gate-repairs.ts` route kinds; `write-satellite-batch/SKILL.md`
   repairs + Work rule; new `targeted/repair-chrome.md` (criterion 4C).
6. D9 `sitemap.schema.json` optional `noindex` (criterion 5C; skip hunk
   if contact-page merged it).
7. D2+D7+D8 renderer: `templates/context.ts`,
   `scripts/site-dist.ts`, `scripts/render-page.ts`; update every
   `PageContext` constructor found by grep (tests, fixtures)
   (criteria 2, 5).
8. D10 `build-record.ts` + `build-record.schema.json` + test: old
   record without `chrome` validates, then reads stale (criterion 5B).
9. D11 `satellite-review-records.ts` + test, `verify-rendered-review.ts`,
   `apply-review-repair.ts` kind filter (criterion 4B).
10. D12 `audit-core.ts` repeat check + test (criterion 6).
11. D13 bump `RENDERER_VERSION`, run `freeze-renderer.ts`
    (criterion 7). Must precede step 12.
12. D14 e2e test + fixtures (criterion 8).
13. Grep human and agent docs for stale chrome/nav/footer/404 claims
    (`docs/`, `.claude/README.md`, skill SKILL.md files) and fix each
    hit; grep renderer for remaining hardcoded chrome strings.
14. Criterion 9 checks.

Docs affected, one line each:

- `write-satellite-content/SKILL.md`: add chrome subroutine row and
  `04-content/chrome.json` output.
- `write-satellite-content/subroutines/phases/prep.md`: chrome writing
  step after briefs.
- `write-satellite-content/subroutines/shared/chrome-copy-instruction.md`
  (new): label/strapline authoring constraints.
- `write-satellite-content/subroutines/targeted/repair-chrome.md`
  (new): chrome-only repair procedure.
- `write-satellite-batch/SKILL.md`: `batch.repairs.chrome` and
  chrome-only Write rule.
- `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`:
  chrome finding row in Step 4 map.
- `test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`:
  chrome merge handling in step 5 plus halt list.
- Human docs under `docs/`: fix only lines the step-13 grep proves
  stale; no proactive rewrite.

## Concrete verification

From the repo root, in order:

```bash
bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/_shared/libraries/chrome-copy.test.ts
bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts
bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts
bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts
```

Note the `./` prefix: bare `bun test <path>` matches nothing and exits
green (2026-09-13 lesson). Criterion 8 names the path without `./`;
run it with `./` and record the exact command, exit result and temp
path in the implementation report.

E2e pass contract: all D14 asserts green; the three negatives fail
with `chrome_copy_invalid` (missing label, 23-char label) and
`CHROME_COPY_REPEAT` (peer-equal footer); rerun byte-identical dists;
chrome-only edit yields `staleBuildInputs` containing `chrome`; canned
repair reruns verify clean with unchanged page-body hashes.
