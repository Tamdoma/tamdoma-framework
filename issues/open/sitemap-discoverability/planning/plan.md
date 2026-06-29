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
- **Decision trigger:** Approve this planning brief to move to implementation
  planning; the open forks below (merge mechanism, gate parity source, fallback
  detection) must be resolved first.

## Scope

Three framework surfaces own the defect and the fix, all inside
`.claude/skills/dev-build-astro/`:

1. **Default output shape** — the kit Astro config template
   (`kit/pattern-astro-config-template.mjs`) wires `sitemap()` with a bare default
   call, so `@astrojs/sitemap` always emits an index plus chunked children and
   never a flat `/sitemap.xml`. A post-build merge step must collapse the chunk(s)
   into one `dist/sitemap.xml` (and remove the index/chunk files) for sites under
   the entry limit.
2. **robots.txt `Sitemap:` directive** — the scaffolded robots.txt guidance
   (`libraries/seo-structured-data.md`, both the static and the dynamic template)
   points at `/sitemap-index.xml` and must point at `/sitemap.xml`.
3. **Verification coverage** — the build skill's gate registry
   (`verification-gates.json` + `subroutines/phases/verification-gates.md`) has no
   sitemap gate. A new blocking gate must assert sitemap presence, single-artifact
   shape, well-formedness, and route parity.

## Non-Goals

- No change to route enumeration / page collection. The merge step consumes the
  sitemap integration's own emitted output; it does not walk routes itself.
- No removal of the multi-file output path. Sites that legitimately exceed the
  entry limit keep valid multi-file output and must not trip the new gate.
- No change to the affected site's local config or robots.txt (already remediated;
  out of scope).
- No change to the Workers deploy skill's `verifyDeployedSitemap` probe — it
  already fetches only `/sitemap.xml` and is satisfied by this fix (see Findings).
- No new sitemap-content features (changefreq/priority/lastmod tuning, image or i18n
  sitemaps).

## Deliverables

- Updated kit config template that produces a single flat `dist/sitemap.xml` by
  default, with multi-file fallback preserved above the entry limit.
- A post-build merge mechanism (inline Astro integration using `astro:build:done`,
  ordered after `sitemap()`) that merges chunk `<url>` entries into one
  `dist/sitemap.xml` and deletes the index + chunk files when the total entry count
  is at or below the entry limit.
- Updated robots.txt static and dynamic templates pointing at `/sitemap.xml`.
- A new blocking gate script `scripts/verify-sitemap.js` with a fixture corpus
  under `scripts/fixtures/sitemap/` and a `--self-test` mode.
- Gate registration in `verification-gates.json`, gate documentation in
  `subroutines/phases/verification-gates.md` (Gate 3 post-build section + report
  template), a `test:sitemap-shape` (or equivalent) script in root `package.json`,
  and a `reference-index.md` row for the new script.

## Inputs Reviewed

- Seed report: `issues/open/sitemap-discoverability.md` (resolved seed path).
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/scripts/verify-404.js` (gate-script pattern)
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
   hook exist today. The seed's "reuse the build-done hook" therefore means
   **authoring a new inline integration** with an `astro:build:done` hook, placed
   after `sitemap()` in the integrations array so its hook runs after the sitemap
   integration writes its files. (Integration hook order follows array order.)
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

## Decision Framing

Open forks for the consultant round and synthesis to resolve:

- **Fork A — merge mechanism:** inline Astro integration (`astro:build:done`,
  ordered after `sitemap()`) **vs** a standalone post-build Node script chained
  after `astro build`. The seed prescribes the integration. The integration keeps
  the merge inside the Astro build lifecycle (single artifact, no extra npm script
  to wire), but adds executable JS to the config template; the standalone script is
  easier to unit-test in isolation but adds a separate build-pipeline step that can
  be skipped. Recommended option space leans toward the integration for lifecycle
  cohesion.
- **Fork B — fallback detection (the entry-limit boundary):** how the merge step
  decides "single file" vs "leave multi-file". Proposed rule: count total `<url>`
  entries across the emitted chunk(s); merge to one `dist/sitemap.xml` and delete
  the index + chunks when the count is at or below the `@astrojs/sitemap` entry
  limit (default 45000), otherwise leave the multi-file output untouched. The gate
  must treat the legitimate multi-file case as a pass.
- **Fork C — gate parity source:** what the gate compares the sitemap against to
  catch "missing routes." Option 1: walk built `dist/**/*.html` indexable routes
  (the approach `h1-meta-content` and `schema-conformance` already use via the
  `_shared/libraries/meta-slice` dist walk), excluding 404/noindex/status pages, and
  assert one `<loc>` per indexable route. Option 2: re-read the sitemap integration's
  emitted entries. Option 1 catches real build-vs-sitemap drift and reuses existing
  dist-walk infrastructure; it is the recommended parity source. The non-goal "do
  not re-implement route enumeration" binds the **merge** step (consume the
  integration's output), not the **gate** (which legitimately cross-checks two
  independently produced artifacts).
- **Fork D — single gate vs split:** one `sitemap-shape` gate covering
  presence + single-artifact + well-formed-XML + route-parity, **vs** separate
  presence and parity gates. The existing per-route gates are single-purpose; a
  single sitemap gate parallels `default-404` (one gate, several internal checks)
  and is the recommended shape.

## Detailed Checklist

### Workstream 1 — Flat sitemap as the scaffolded default

- [ ] In `kit/pattern-astro-config-template.mjs`, keep `sitemap()` running as-is and
      add the post-build merge mechanism (Fork A) ordered **after** `sitemap()`.
- [ ] Merge step consumes the sitemap integration's emitted chunk file(s) from
      `dist/` (e.g. `sitemap-0.xml`, …) — it must **not** re-derive routes.
- [ ] Concatenate all chunk `<url>` entries into one well-formed `urlset` written to
      `dist/sitemap.xml`.
- [ ] When total entry count ≤ entry limit: delete `dist/sitemap-index.xml` and all
      `dist/sitemap-*.xml` chunk files, leaving only `dist/sitemap.xml`.
- [ ] When total entry count > entry limit: leave the multi-file output untouched
      (no flat file forced).
- [ ] Preserve existing config behavior (site URL resolution, trailingSlash, build
      format `file`, compressHTML) — only the integrations array / post-build step
      changes.

### Workstream 2 — robots.txt directive

- [ ] Update the static `public/robots.txt` template in `seo-structured-data.md`
      (line ~258) `Sitemap:` directive to `/sitemap.xml`.
- [ ] Update the dynamic `src/pages/robots.txt.ts` template (line ~274)
      `Sitemap: ${import.meta.env.SITE}/sitemap.xml`.
- [ ] Confirm no other scaffolded robots.txt source references
      `/sitemap-index.xml`.

### Workstream 3 — Sitemap verification gate

- [ ] Author `scripts/verify-sitemap.js` (CommonJS, mirrors `verify-404.js` shape):
  - [ ] Assert `dist/sitemap.xml` exists and is non-empty.
  - [ ] Assert it is the single sitemap artifact below the entry limit (no stray
        `dist/sitemap-index.xml` or `dist/sitemap-*.xml` chunk files).
  - [ ] Assert well-formed XML with a parseable `urlset` of `<loc>` entries.
  - [ ] Assert route parity: exactly one `<loc>` per indexable `dist/**/*.html`
        route, status/error/noindex pages excluded (Fork C parity source).
  - [ ] Pass the legitimate over-limit multi-file case (Fork B / Fork D).
- [ ] Add `--self-test` driven by fixtures under `scripts/fixtures/sitemap/`:
      `pass`, `missing`, `unnecessarily-split`, `malformed`, `missing-route`,
      `over-limit-multifile-pass`.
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
- [ ] New gate `--self-test` passes (all six fixtures behave as expected).
- [ ] Existing gate self-tests still pass (no regression to the shared dist-walk).
- [ ] Manual: a representative scaffolded build emits exactly one `dist/sitemap.xml`,
      no index/chunk files, parity with built pages.
- [ ] Confirm `verifyDeployedSitemap` semantics remain satisfied (flat `/sitemap.xml`,
      absolute canonical-host `<loc>` entries).

### Preservation constraints (must not regress)

- The sitemap integration's own page collection remains the source of completeness.
- Multi-file output stays valid above the entry limit.
- The nine existing build gates and their fixtures are unchanged.
- Root `package.json` `type` field is unchanged (Prohibition 2).

## Acceptance Criteria

- A freshly scaffolded site serves `/sitemap.xml` (HTTP 200) listing every indexable
  route, and emits no index/chunk files for page counts under the entry limit.
- The scaffolded `robots.txt` (static and dynamic templates) references
  `/sitemap.xml`.
- A blocking build gate fails when the sitemap is missing, unnecessarily split,
  malformed, or missing routes that exist in the built output.
- Sitemap parity holds: sitemap `<loc>` count equals the built indexable page count,
  status/error pages excluded.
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
  against this checkout.
- **Seed "the scaffolded robots.txt directive" (singular) vs two templates:** the
  live scaffolding ships both a static and a dynamic robots.txt template, both
  pointing at `/sitemap-index.xml`. Both must change, not one.
- **Seed "reuse the build-done hook" vs no existing hook:** there is no
  `astro:build:done` hook or custom integration in the current config template. The
  merge step requires authoring a new inline integration, not reusing one.

## Addendum Log

- Imported from `issues/open/sitemap-discoverability.md`; single-issue path (the
  three surfaces are acceptance-coupled — the gate asserts the shape the template
  produces and robots.txt points at the file the template produces — so a series
  split cannot state independent acceptance). State initialized at `P-draft`.
