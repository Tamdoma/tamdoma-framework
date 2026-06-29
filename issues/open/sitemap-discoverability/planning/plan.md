# Planning Brief — sitemap-discoverability

Seed: `issues/open/sitemap-discoverability.md`

## User Intent Snapshot

- **Requested change:** Make the framework scaffold a single, flat, directly
  fetchable `/sitemap.xml` containing every indexable page **by default**, with no
  sub-sitemap index indirection for ordinary sites, and add a blocking build gate
  that asserts the sitemap's presence and shape.
- **Outcome sought:** A freshly scaffolded site serves `/sitemap.xml` (HTTP 200)
  listing exactly one URL per indexable route, emits no `sitemap-index.xml` /
  `sitemap-0.xml` for page counts under the entry limit, points `robots.txt` at
  `/sitemap.xml`, and fails the build if the sitemap is missing, needlessly split,
  malformed, or out of parity with the built page set.
- **Why this matters now:** A framework-built site went live with its sitemap
  reachable only behind `/sitemap-index.xml` → `/sitemap-0.xml`; the canonical
  `/sitemap.xml` returned 404, so every page looked missing to anything fetching
  the conventional path. The defect is template-default, so every scaffolded site
  inherits it, and no build gate catches it.
- **Constraints and exclusions:** Do not re-implement route enumeration — build on
  the sitemap integration's existing page collection so the "missing pages" failure
  class is not reintroduced. Keep multi-file output as a fallback for sites that
  truly exceed the sitemap entry limit. The one-off remediation already applied to
  the affected site is out of scope (it is evidence, not work).
- **Decision trigger:** All four planning forks are resolved below (see
  `## Decision`); approve this brief to move to implementation planning.

## Scope

Three framework surfaces own the defect and the fix, all inside
`.claude/skills/dev-build-astro/`:

1. **Default output shape** — the kit Astro config template
   (`kit/pattern-astro-config-template.mjs`) wires `sitemap()` with a bare default
   call, so `@astrojs/sitemap` always emits an index plus chunked children and
   never a flat `/sitemap.xml`. A post-build merge step must collapse the single
   below-limit chunk into one `dist/sitemap.xml` (and remove the index/chunk files)
   for sites under the entry limit.
2. **robots.txt `Sitemap:` directive** — the scaffolded robots.txt guidance
   (`libraries/seo-structured-data.md`, both the static and the dynamic template)
   points at `/sitemap-index.xml` and must point at `/sitemap.xml`.
3. **Verification coverage** — the build skill's gate registry
   (`verification-gates.json` + `subroutines/phases/verification-gates.md`) has no
   sitemap gate. A new blocking gate must assert sitemap presence, single-artifact
   shape, well-formedness, and route parity, and must own all XML/content
   robustness checks.

## Non-Goals

- No change to route enumeration / page collection. The merge step consumes the
  sitemap integration's own emitted output; it does not walk routes itself.
- No removal of the multi-file output path. Sites that legitimately exceed the
  entry limit keep valid multi-file output and must not trip the new gate.
- No change to the affected site's local config or robots.txt (already remediated;
  out of scope).
- No change to the Workers deploy skill's `verifyDeployedSitemap` probe — it
  already fetches only `/sitemap.xml` and is satisfied by this fix (see Findings).
- No change to `dev-index-urls` — it already defaults to the canonical
  `/sitemap.xml`.
- No new sitemap-content features (changefreq/priority/lastmod tuning, image or i18n
  sitemaps).
- No dormant XML parse-and-reserialize merge path carried "in reserve" (see
  `## Decision`, Delta 2).

## Deliverables

- Updated kit config template that produces a single flat `dist/sitemap.xml` by
  default, with multi-file fallback preserved above the entry limit.
- A post-build merge mechanism (inline Astro integration using `astro:build:done`,
  ordered after `sitemap()`) that **renames** the sole below-limit chunk to
  `dist/sitemap.xml` and deletes the index file, and no-ops on the multi-chunk
  over-limit case.
- Updated robots.txt static and dynamic templates pointing at `/sitemap.xml`.
- A new blocking gate script `scripts/verify-sitemap.js` with a fixture corpus
  under `scripts/fixtures/sitemap/` and a `--self-test` mode. The gate owns all
  XML well-formedness, duplicate/relative/wrong-host `<loc>`, parity, and
  fail-closed-on-missing-artifact checks.
- Gate registration in `verification-gates.json`, gate documentation in
  `subroutines/phases/verification-gates.md` (Gate 3 post-build section + report
  template + failure-recovery row), a `test:sitemap-shape` script in root
  `package.json`, and a `reference-index.md` row for the new script.

## Inputs Reviewed

- Seed report: `issues/open/sitemap-discoverability.md` (resolved seed path).
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/scripts/verify-404.js` (gate-script pattern)
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` (noindex
  exclusion + fail-closed idiom)
- `.claude/skills/_shared/libraries/meta-slice/index.js` (dist-walk parity primitive)
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` (sitemap +
  robots.txt scaffolding)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`verifyDeployedSitemap`)
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `package.json` (framework `test:*` gate self-test wiring)
- `.claude/docs/reference-index.md`

## Findings

1. **The shape is template-default, not site-local.** The kit config template wires
   `integrations: [svelte(), sitemap()]` with a bare `sitemap()` call
   (`pattern-astro-config-template.mjs:46-52`). `@astrojs/sitemap` has no single-file
   option; it always emits `sitemap-index.xml` + chunked `sitemap-0.xml`, regardless
   of page count. Every scaffolded site inherits the non-discoverable shape.
2. **There is no sitemap gate.** `verification-gates.json` registers nine blocking
   gates (`default-404`, `composition-coverage`, `data-granularity`,
   `architecture-compliance`, `markdown-leak-dist`, `h1-meta-content`,
   `consent-lifecycle`, `analytics-id-presence`, `schema-conformance`) and none
   asserts sitemap presence or shape. So the non-conformant sitemap clears every
   build gate.
3. **The "ships silently" framing is build-time only.** The Workers deploy skill's
   `verifyDeployedSitemap` (`deploy-core.ts:303-343`) fetches **only** `/sitemap.xml`
   and HALTs with `SITEMAP_HOST_MISMATCH` on any non-200. Under the current default
   (where `/sitemap.xml` 404s) an unremediated site would hard-fail at go-live, not
   ship silently end-to-end. The silence is real but scoped to the build skill's own
   gate set; the affected site only reached production because it was remediated
   locally first. This fix closes the build-time blind spot **and** removes the
   go-live HALT.
4. **Downstream consumers already require the flat file.** Both
   `verifyDeployedSitemap` (`deploy-core.ts:304`, fetches `/sitemap.xml`) and
   `dev-index-urls`' `index-from-sitemap` (defaults `sitemap_url` to
   `https://<canonical_domain>/sitemap.xml`, then extracts `<loc>` page entries)
   already assume a flat, canonical `/sitemap.xml`. Making it the build default
   brings the build into alignment with two existing surfaces; no downstream code
   change is needed beyond the robots.txt directive.
5. **There is no existing "build-done hook" to reuse.** The config template wires
   only `svelte()` and `sitemap()` — no custom integration and no `astro:build:done`
   hook exist today (`pattern-astro-config-template.mjs:46-52`). The seed's "reuse
   the build-done hook" therefore means **authoring a new inline integration** with
   an `astro:build:done` hook, placed after `sitemap()` in the integrations array so
   its hook runs after the sitemap integration writes its files. (Integration hook
   order follows array order.)
6. **There are two robots.txt templates, not one.** `seo-structured-data.md` ships a
   static template (`public/robots.txt`, line 258) and a dynamic template
   (`src/pages/robots.txt.ts`, line 274); both reference `/sitemap-index.xml`. Both
   must change.
7. **The gate-script pattern is well-established.** Each gate is a CommonJS Node
   script under `scripts/` that takes `${project_path}`, returns exit 0/1, ships a
   `--self-test` mode driven by fixtures under `scripts/fixtures/<gate-id>/`, is
   registered in `verification-gates.json` (`"phases": ["development"]`,
   `"blocking": true`), is documented in `verification-gates.md` Gate 3, is wired as
   a `test:*` script in root `package.json`, and gets a `reference-index.md` row. The
   new sitemap gate must follow this pattern exactly.
8. **The parity primitive does not filter `noindex`; the gate does.**
   `extractMetaSlice(distPath)` walks `dist/**/*.html` and returns
   `{route, …, robots_content}` with no exclusion applied
   (`_shared/libraries/meta-slice/index.js:50-70`). The `noindex` exclusion lives in
   gate code: `verify-h1-meta-content.js:24` does
   `if (record.robots_content…includes('noindex')) continue`. So the sitemap gate
   must call `extractMetaSlice()` and apply its own `noindex` filter, mirroring the
   H1 gate — not assume the library excludes pages.
9. **The framework's fail-closed idiom is the gate returning nonzero.**
   `walkHtmlFiles` throws typed `MISSING_DIST` / `EMPTY_DIST` errors when built
   output is absent (`meta-slice/index.js:24-37`), and the H1 gate catches
   `MetaSliceDistError` and returns 1 (`verify-h1-meta-content.js:12-20`). "Required
   build output absent → gate exits nonzero" is the existing fail-closed pattern; a
   sitemap gate reusing `extractMetaSlice` inherits it.
10. **Route keys carry `.html` under the file build format.** The template sets
    `build.format: 'file'` and `trailingSlash: 'never'`
    (`pattern-astro-config-template.mjs:67,78`), and `routeFromFile` maps
    `index.html`→`/`, `dir/index.html`→`/dir/`, and a file-format page →
    `/about.html` (`meta-slice/index.js:43-48`). The gate must strip the trailing
    `.html` (keeping the `index.html`→`/` rule) and resolve each route against the
    site origin before comparing to the absolute `<loc>`.

## Judge Synthesis

Both consultants ran independent positions, one rebuttal each, and an
operator-requested deeper round. They converge on the whole shape of the fix and
on all four original forks; synthesis confirms those and resolves the two residual
deltas the deeper round surfaced. No user-choice fork remains.

**The four forks (converged):**

- **Fork A — merge mechanism:** inline Astro `astro:build:done` integration ordered
  after `sitemap()` in the template's integrations array. It cannot be skipped the
  way a separate npm step can, stays attached to the config surface that creates the
  defect, and produces the artifact both the deploy probe and the new gate check.
- **Fork B — fallback detection:** count emitted chunk files. Exactly one
  `sitemap-N.xml` ⇒ the integration's own below-limit decision ⇒ rename it to
  `dist/sitemap.xml` and delete `dist/sitemap-index.xml`; two or more chunks ⇒ the
  integration's own over-limit decision ⇒ leave the multi-file output untouched.
  This reads the integration's real split decision instead of re-deriving it, so it
  needs no hardcoded `45000` entry-limit constant (which is unverifiable in this
  checkout — see `## Doc/Code Tensions`), and it makes the over-limit fixture two
  stub chunk files rather than a generated 45k corpus.
- **Fork C — gate parity source:** walk the built `dist/**/*.html` set via
  `extractMetaSlice()`, apply a gate-level `noindex` filter modeled on
  `verify-h1-meta-content.js`, normalize each route key (strip `.html`, keep
  `index.html`→`/`) to an absolute origin URL, and assert one `<loc>` per indexable
  route. The non-goal "do not re-implement route enumeration" binds the **merge**
  step (consume the integration's output); the **gate** legitimately cross-checks
  two independently produced artifacts and reuses the existing dist-walk primitive.
- **Fork D — gate shape:** one blocking `sitemap-shape` gate with several internal
  checks (presence, single-artifact-below-limit, well-formed XML, duplicate/relative/
  wrong-host `<loc>`, route parity), parallel to `default-404`, not a split.

**Delta 1 — where the fail-closed lives (gate-only, resolved on host-fit evidence).**
Codex wanted the merge hook to throw on missing below-limit artifacts *and* the gate
to fail on missing `dist/sitemap.xml`; Claude's deeper round argued enforcement
belongs in the gate alone. Synthesis adopts **gate-only enforcement** because the
framework's own idiom puts "required build output absent → nonzero exit" in the gate
(`meta-slice/index.js:24-37` + `verify-h1-meta-content.js:12-20`, Finding 9). A
throwing `astro:build:done` hook would ship a second, divergent enforcement path into
every scaffolded site's `astro.config.mjs` and crash the build with a raw stack trace,
bypassing the gate's documented failure code and recovery row — while the blocking gate
runs in the same development phase, so the contract is still enforced before the site
proceeds. The gate also makes the call structurally without re-deriving the limit:
`≥2` chunks ⇒ legitimate multi-file pass; exactly one chunk but no flattened
`dist/sitemap.xml` ⇒ merge didn't run, fail; zero artifacts ⇒ fail. Codex's
fail-closed *instinct* is honored — the contract is enforced, just in the gate. The
legitimate kernel of Codex's concern is kept: the merge hook is a pure transform and
must **not** swallow its own I/O errors (a failed rename/delete propagates naturally,
per the no-silent-error constraint); it simply does not add bespoke missing-artifact
enforcement that duplicates the gate and re-derives the entry limit.

**Delta 2 — no dormant XML-rewrite fallback (resolved in Codex's favor on the user
constraint).** Claude's first rebuttal proposed carrying parse-and-reserialize as a
"documented fallback." Codex's deeper round objected that the user constraint is to
avoid fallback behavior unless explicitly requested. Synthesis adopts the **stricter
contract**: chunk-count rename is *the* algorithm; a scaffold-build confirmation step
is a hard prerequisite (confirm a real below-limit build emits exactly one standalone
`sitemap-0.xml` + a `sitemap-index.xml` pointer); if that confirmation fails, the
algorithm is revised **before** implementation rather than shipping a rename path plus
a dormant XML-rewrite path. No fallback is carried in reserve.

## Decision

- **Fork A:** inline `astro:build:done` integration, ordered after `sitemap()`.
- **Fork B:** chunk-count rename — one chunk ⇒ rename to `dist/sitemap.xml` + delete
  `dist/sitemap-index.xml`; `≥2` chunks ⇒ no-op.
- **Fork C:** parity via `extractMetaSlice()` + gate-level `noindex` filter +
  `.html`→origin route normalization, one `<loc>` per indexable route.
- **Fork D:** one blocking `sitemap-shape` gate following the established gate
  pattern exactly.
- **Delta 1:** gate-only fail-closed; merge hook is a pure transform that does not
  swallow its own I/O errors and does not duplicate enforcement.
- **Delta 2:** chunk-count rename only; scaffold-build confirmation is a prerequisite;
  no dormant parse-and-reserialize fallback.

This brief is ready to approve for implementation planning.

## Detailed Checklist

### Workstream 1 — Flat sitemap as the scaffolded default

- [ ] In `kit/pattern-astro-config-template.mjs`, keep `sitemap()` running as-is and
      add the inline `astro:build:done` integration ordered **after** `sitemap()` in
      the integrations array (Fork A).
- [ ] Merge step consumes the sitemap integration's emitted file(s) from `dist/` —
      it must **not** re-derive routes.
- [ ] Chunk-count rename (Fork B): exactly one emitted `sitemap-N.xml` ⇒ rename it to
      `dist/sitemap.xml` and delete `dist/sitemap-index.xml`; two or more chunks ⇒
      no-op (legitimate over-limit multi-file output).
- [ ] The hook is a pure transform: no bespoke missing-artifact throw, no re-derived
      entry-limit constant, and no swallowing try/catch around the rename/delete (a
      genuine I/O failure must surface, not be silently ignored).
- [ ] **Prerequisite (Delta 2):** before implementing the rename, confirm against a
      real scaffolded build that a below-limit build emits exactly one standalone
      `sitemap-0.xml` (a complete `<urlset>`) plus a `sitemap-index.xml` pointer. If
      this is disproven, revise the algorithm before implementation — do not add a
      dormant XML-rewrite fallback.
- [ ] Preserve existing config behavior (site URL resolution, `trailingSlash: 'never'`,
      `build.format: 'file'`, `compressHTML`) — only the integrations array changes.

### Workstream 2 — robots.txt directive

- [ ] Update the static `public/robots.txt` template in `seo-structured-data.md`
      (line ~258) `Sitemap:` directive to `/sitemap.xml`.
- [ ] Update the dynamic `src/pages/robots.txt.ts` template (line ~274)
      `Sitemap: ${import.meta.env.SITE}/sitemap.xml`.
- [ ] Confirm no other scaffolded robots.txt source references
      `/sitemap-index.xml`.

### Workstream 3 — Sitemap verification gate

- [ ] Author `scripts/verify-sitemap.js` (CommonJS, mirrors `verify-404.js` shape):
  - [ ] Assert `dist/sitemap.xml` exists and is non-empty (fail closed on missing,
        reusing the `MetaSliceDistError` → return 1 idiom for absent dist).
  - [ ] Assert it is the single sitemap artifact below the entry limit (no stray
        `dist/sitemap-index.xml` or `dist/sitemap-*.xml` chunk files).
  - [ ] Assert well-formed XML with a parseable, non-empty `urlset` of `<loc>`
        entries.
  - [ ] Assert route parity (Fork C): call `extractMetaSlice(distPath)`, apply a
        gate-level `noindex` filter modeled on `verify-h1-meta-content.js:24`,
        normalize route keys (strip trailing `.html`, keep `index.html`→`/`) to
        absolute origin URLs, and assert exactly one `<loc>` per indexable route.
  - [ ] Emit specific failure codes: missing sitemap, empty/`urlset`-empty, malformed
        XML, unnecessarily split (below-limit index/chunk present), duplicate `<loc>`,
        relative or wrong-host `<loc>`, missing built route, extra sitemap route
        outside the built indexable set.
  - [ ] Pass the legitimate over-limit multi-file case (Fork B / Fork D).
- [ ] Add `--self-test` driven by fixtures under `scripts/fixtures/sitemap/`:
      `pass`, `missing`, `empty`, `unnecessarily-split`, `malformed`, `missing-route`,
      `duplicate-loc`, `relative-loc` (or `wrong-host-loc`), `noindex-excluded`
      (a `noindex` page in dist that is correctly absent from the sitemap),
      `over-limit-multifile-pass` (index + two stub chunks).
- [ ] Register the gate in `verification-gates.json` (`"phases": ["development"]`,
      `"blocking": true`, `script`, `args: ["${project_path}"]`, description,
      `timeout_ms`).
- [ ] Document the gate in `subroutines/phases/verification-gates.md` Gate 3
      (post-execution checks + report template) and the failure-recovery table.
- [ ] Wire a `test:sitemap-shape` self-test script in root `package.json` next to
      the other `test:*` gate self-tests.
- [ ] Add a `reference-index.md` row for `scripts/verify-sitemap.js` and the fixture
      corpus, and update the `dev-build-astro` and `verification-gates.json` rows to
      mention the new gate.

### Workstream 4 — Verification & regression

- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [ ] New gate `--self-test` passes (all fixtures behave as expected).
- [ ] Existing gate self-tests still pass (no regression to the shared dist-walk).
- [ ] Manual: a representative scaffolded build emits exactly one `dist/sitemap.xml`,
      no index/chunk files, parity with built pages.
- [ ] Confirm `verifyDeployedSitemap` semantics remain satisfied (flat `/sitemap.xml`,
      absolute canonical-host `<loc>` entries).

### Preservation constraints (must not regress)

- The sitemap integration's own page collection remains the source of completeness.
- Multi-file output stays valid above the entry limit and passes the gate.
- The nine existing build gates and their fixtures are unchanged.
- Root `package.json` `type` field is unchanged (Prohibition 2).
- The shared `meta-slice` dist-walk is reused, not forked.

## Acceptance Criteria

- A freshly scaffolded site serves `/sitemap.xml` (HTTP 200) listing every indexable
  route, and emits no index/chunk files for page counts under the entry limit.
- The scaffolded `robots.txt` (static and dynamic templates) references
  `/sitemap.xml`.
- A blocking build gate fails when the sitemap is missing, empty, unnecessarily
  split, malformed, carries duplicate/relative/wrong-host `<loc>` entries, or is out
  of parity with the built indexable page set.
- Sitemap parity holds: sitemap `<loc>` count equals the built indexable page count,
  status/error/`noindex` pages excluded.
- Sites exceeding the entry limit still produce valid multi-file output without
  tripping the gate.
- The gate follows the established gate pattern (script + fixtures + `--self-test` +
  `verification-gates.json` + `verification-gates.md` + `package.json` + reference
  index).

## Done Means

A new framework-built site exposes a single, conventional `/sitemap.xml` listing
every page by default, `robots.txt` points at it, and a blocking build gate makes
a missing or malformed sitemap fail the build — so the non-discoverable shape can
never ship again.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/scripts/verify-404.js`
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`
- `.claude/skills/_shared/libraries/meta-slice/index.js`
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `package.json`

## Doc/Code Tensions

- **Seed vs live deploy probe (DIVERGED):** the seed says the Workers deploy skill's
  go-live probe "tries the index path first, then falls back to `/sitemap.xml`." The
  live `verifyDeployedSitemap` (`deploy-core.ts:303-343`) fetches **only**
  `/sitemap.xml` and HALTs on non-200 — there is no index-first fallback. Effect:
  the deploy probe already requires the flat file, so the "let downstream consumers
  prefer the canonical path" recommendation is already satisfied in code; the only
  downstream directive left to change is robots.txt.
- **Seed grounding anchor unresolved in this checkout:** the seed cites
  `node_modules/@astrojs/sitemap/dist/index.js` as evidence of no single-file option.
  That dependency is not installed in the framework repo (it exists only in a
  scaffolded site's `node_modules`), so the anchor does not resolve here. The
  behavioral claim (index + chunked children, no single-file flag, default 45000
  entry limit) stands from the integration's documented behavior but is unverifiable
  against this checkout — which is why Fork B counts emitted chunk files instead of
  hardcoding the limit, and why a scaffold-build confirmation is a prerequisite
  (Delta 2).
- **Seed "the scaffolded robots.txt directive" (singular) vs two templates:** the
  live scaffolding ships both a static and a dynamic robots.txt template, both
  pointing at `/sitemap-index.xml`. Both must change, not one.
- **Seed "reuse the build-done hook" vs no existing hook:** there is no
  `astro:build:done` hook or custom integration in the current config template
  (`pattern-astro-config-template.mjs:46-52`). The merge step requires authoring a
  new inline integration, not reusing one.
- **Parity primitive does not filter `noindex` (CONFIRMED):** both independent
  positions implied `meta-slice` excludes `noindex`. The live library applies no
  filtering (`meta-slice/index.js:50-70`); the exclusion is gate code
  (`verify-h1-meta-content.js:24`). Resolved: the sitemap gate calls
  `extractMetaSlice()` and applies its own `noindex` filter.
- **Route keys carry `.html` under file build format (CONFIRMED):**
  `build.format: 'file'` (`pattern-astro-config-template.mjs:78`) plus
  `routeFromFile` (`meta-slice/index.js:43-48`) yield `/about.html` route keys, so the
  gate must strip `.html` and resolve to the site origin before comparing to absolute
  `<loc>` entries.

## Addendum Log

- Imported from `issues/open/sitemap-discoverability.md`; single-issue path (the
  three surfaces are acceptance-coupled — the gate asserts the shape the template
  produces and robots.txt points at the file the template produces — so a series
  split cannot state independent acceptance). State initialized at `P-draft`.
- Planning synthesis: both consultant positions, rebuttals, and an operator-requested
  deeper round merged into one decision brief. Forks A/B/C/D confirmed; Delta 1
  resolved to gate-only fail-closed (host-fit idiom, `meta-slice` + H1 gate
  confirmed this turn); Delta 2 resolved to chunk-count rename only with a
  scaffold-build confirmation prerequisite and no dormant XML-rewrite fallback. No
  user-choice fork remains.
