# Position

The seed's three-axis direction is correct and should be adopted: make a flat
`/sitemap.xml` the scaffolded default, repoint robots.txt, and add a blocking
sitemap-shape gate. My independent grounding sharpens it on four points that change
how the work should be scoped and built.

First, the defect is not silent end-to-end. The Workers deploy probe
`verifyDeployedSitemap` fetches **only** `/sitemap.xml` and HALTs with
`SITEMAP_HOST_MISMATCH` on any non-200 (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:303-343`).
Under today's default — where `@astrojs/sitemap` emits only `sitemap-index.xml` +
`sitemap-0.xml` and `/sitemap.xml` 404s — an unremediated site hard-fails at
go-live. The silence the seed describes is real but scoped to the build skill's own
gate set (`verification-gates.json` registers nine gates, none for the sitemap),
not the whole pipeline. This fix closes the build-time blind spot and removes the
downstream go-live HALT in one move.

Second, the fix aligns the build with surfaces that already require the flat file.
Both the deploy probe (`deploy-core.ts:304`) and `dev-index-urls`' index-from-sitemap
(defaults `sitemap_url` to `https://<canonical_domain>/sitemap.xml`, then extracts
`<loc>` page entries — `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md:8`)
already assume a canonical, flat `/sitemap.xml`. So the seed's "let downstream
consumers prefer the canonical path" item is already satisfied in code; the only
downstream directive left to change is robots.txt — and there are **two** templates
to change (static `public/robots.txt` and dynamic `src/pages/robots.txt.ts`), both
pointing at `/sitemap-index.xml` today (`.claude/skills/dev-build-astro/libraries/seo-structured-data.md:258,274`).

Third, in the supported case the "merge" is a rename, not an XML concatenation.
`@astrojs/sitemap` splits into multiple `sitemap-N.xml` files only when entries
exceed its per-file entry limit (default 45000); below that, it emits exactly one
chunk (`sitemap-0.xml`) holding every URL plus a `sitemap-index.xml` pointing at it.
So for every ordinary small/medium site the post-build step is: rename
`dist/sitemap-0.xml` → `dist/sitemap.xml` and delete `dist/sitemap-index.xml`. A
real concatenation is only needed above the limit — which is exactly the case we
must **not** flatten. That makes the entry-limit fallback test trivial: one chunk
file ⇒ flatten; more than one chunk ⇒ over the limit, leave untouched. (This rests
on the integration's documented chunking behavior; the dependency is not installed
in this checkout — the seed's `node_modules/@astrojs/sitemap` anchor does not
resolve here — so confirm it against a real scaffolded build during implementation.)

Fourth, "reuse the build-done hook" overstates what exists. The config template
wires only `svelte()` and `sitemap()` (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:46-52`);
there is no custom integration and no `astro:build:done` hook to reuse. The step has
to be authored, placed after `sitemap()` in the integrations array so its
`astro:build:done` runs after the sitemap integration writes its files.

# Recommended Direction

- **Merge mechanism (Fork A): author a small inline Astro integration** with an
  `astro:build:done` hook, placed after `sitemap()` in the template's integrations
  array. Keeping it inside the Astro build lifecycle means it cannot be skipped the
  way a separate npm step can, and it produces the artifact the deploy probe and
  the new gate both check. The hook logic is small: read the emitted chunk files,
  and if exactly one chunk exists, rename it to `dist/sitemap.xml` and remove
  `dist/sitemap-index.xml`; otherwise no-op.
- **Fallback detection (Fork B): count emitted chunk files.** One `sitemap-N.xml`
  ⇒ flatten; more than one ⇒ legitimately over the entry limit, leave the
  multi-file output untouched. No URL counting or limit constant is needed in the
  common path.
- **Gate parity source (Fork C): walk built `dist/**/*.html` indexable routes** the
  same way `h1-meta-content` and `schema-conformance` do via
  `.claude/skills/_shared/libraries/meta-slice`, excluding 404 / noindex / status
  pages, and assert exactly one `<loc>` per indexable route. The non-goal "do not
  re-implement route enumeration" binds the **merge** step (which must consume the
  integration's output, not walk routes); the **gate** legitimately cross-checks two
  independently produced artifacts (sitemap vs built HTML) — that is how it catches
  drift, and it reuses existing dist-walk infrastructure rather than inventing a
  route walker.
- **Gate shape (Fork D): one `sitemap-shape` gate** with several internal checks
  (presence, single-artifact-below-limit, well-formed XML, route parity), parallel
  to `default-404` rather than split into multiple gates. Follow the established
  gate pattern exactly: a CommonJS `scripts/verify-sitemap.js` mirroring
  `scripts/verify-404.js`, a `scripts/fixtures/sitemap/` corpus with a `--self-test`
  mode, registration in `verification-gates.json`
  (`"phases": ["development"]`, `"blocking": true`), Gate 3 documentation in
  `subroutines/phases/verification-gates.md`, a `test:sitemap-shape` script in root
  `package.json`, and a `reference-index.md` row.
- **Robots.txt:** repoint both the static and dynamic templates to `/sitemap.xml`.
- **Do not touch the deploy skill.** `verifyDeployedSitemap` already requires the
  flat file; this fix satisfies it.

# Risks

- **Executable merge logic ships in every scaffolded config.** An inline integration
  runs in each site's build. It must no-op safely when no chunk file is present
  (e.g. a build with the sitemap integration disabled or zero indexable pages) and
  must never throw and break an otherwise-valid build. Fail-open on "nothing to
  flatten," fail-closed only on a genuinely malformed state.
- **Gate false-failures from route exclusion drift.** If the gate's notion of
  "indexable route" diverges from how `@astrojs/sitemap`'s `filter` excludes pages
  (or from how `h1-meta-content` slices routes), parity will mismatch on legitimate
  builds. The gate must reuse the shared `meta-slice` exclusion logic and mirror the
  integration's default filtering, and the fixture corpus must include a
  noindex/status-page case proving those pages are excluded on both sides.
- **Over-limit case must pass the gate, not just survive the merge.** The
  multi-file fallback has to be an explicit passing fixture
  (`over-limit-multifile-pass`), or a future refactor could tighten the gate into
  failing legitimate large sites.
- **Unverifiable dependency assumption.** The one-chunk-below-limit claim is not
  confirmable in this checkout (no `@astrojs/sitemap` in `node_modules`). If the
  integration's chunking differs (e.g. an `entryLimit` override or an always-two-file
  shape), the rename-only path breaks. Confirm against a real scaffolded build before
  finalizing the merge step; keep a concatenation fallback path in reserve only if
  that confirmation fails.
- **Whole-skill-default ordering.** The build flow lists "Sitemap via
  @astrojs/sitemap" then "robots.txt configuration"
  (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md:1290-1291`).
  Keep the merge strictly post-sitemap so it never races the integration's own
  `astro:build:done` writes.

# Simpler Alternative

A standalone post-build Node script (e.g. `scripts/flatten-sitemap.js`) chained
after `astro build` instead of an inline integration. It is trivially unit-testable
in isolation, keeps the config template free of executable merge logic, and reuses
the exact CommonJS + fixtures + `--self-test` shape the gate already uses. Its cost
is that it is a separate pipeline step that can be omitted or reordered, whereas an
integration is bound to the build lifecycle. Given the seed explicitly asks for the
build-done hook and the deploy/gate both depend on the artifact existing, I prefer
the integration; but if the consultant round weights testability and template
cleanliness higher, the standalone script is a defensible, lower-surface choice. A
non-starter "simpler" option worth naming and rejecting: writing a flat
`/sitemap.xml` while leaving the index/chunk files in place — it fails the acceptance
criterion "emits no index/chunk files for page counts under the entry limit."

# Checklist

- [ ] Inline `astro:build:done` integration added after `sitemap()` in
      `kit/pattern-astro-config-template.mjs`; renames the sole chunk to
      `dist/sitemap.xml`, deletes `dist/sitemap-index.xml`, no-ops above the limit.
- [ ] Merge step consumes the integration's emitted files only; no route walking.
- [ ] Static and dynamic robots.txt templates in `seo-structured-data.md` point at
      `/sitemap.xml`.
- [ ] `scripts/verify-sitemap.js` authored on the `verify-404.js` pattern:
      presence, single-artifact-below-limit, well-formed XML, route parity via
      shared `meta-slice` dist walk.
- [ ] `scripts/fixtures/sitemap/`: `pass`, `missing`, `unnecessarily-split`,
      `malformed`, `missing-route`, `over-limit-multifile-pass`; `--self-test`
      exercises all six.
- [ ] Gate registered in `verification-gates.json` (blocking, development phase).
- [ ] Gate documented in `subroutines/phases/verification-gates.md` Gate 3 +
      report template + failure-recovery row.
- [ ] `test:sitemap-shape` self-test wired in root `package.json`.
- [ ] `reference-index.md` row for the new script; `dev-build-astro` and
      `verification-gates.json` rows updated to mention the sitemap gate.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass; existing nine gate
      self-tests still pass.
- [ ] No change to the deploy skill; `verifyDeployedSitemap` semantics confirmed
      still satisfied by the flat default.

## Rebuttal Addendum

Codex and I converge on three of the four forks: an inline Astro `astro:build:done`
integration ordered after `sitemap()` (Fork A), the built `dist/**/*.html` set via
the shared `.claude/skills/_shared/libraries/meta-slice` extractor with `noindex`
excluded as the gate parity source (Fork C), and one blocking sitemap-shape gate
rather than a split (Fork D). We also agree on every non-goal: no route
re-enumeration in the merge, no downstream deploy/index fallback changes, no
`package.json` `type` change, no SEO feature tuning, and a reference-index row landed
in the same change. So one real fork plus a set of Codex sharpenings remain.

**Fork B — the merge algorithm — is where we differ, and I hold my position.** Codex
specifies the merge as: parse the emitted chunk files, collect their `<url>` entries,
and write one `dist/sitemap.xml` "when the total URL count is at or below the sitemap
entry limit." I specify counting the emitted chunk files — one `sitemap-N.xml` ⇒
rename it to `dist/sitemap.xml` and delete `dist/sitemap-index.xml`; more than one ⇒
leave the multi-file output untouched. Three reasons the chunk-count path is the
better default, each grounded in Codex's own analysis:

1. It sidesteps the exact hazard Codex names as the "main implementation risk." In
   the supported single-chunk case `sitemap-0.xml` is already a complete, standalone
   `<urlset>` and `sitemap-index.xml` is only a `<sitemapindex>` pointer to it, so
   flattening is a file rename with zero XML re-serialization — none of Codex's
   regex / namespace / duplicate-declaration hazards can arise because no XML is
   rewritten. Those hazards are real, but they are ones the URL-count design
   *introduces*; the rename design never incurs them.
2. It needs no hardcoded entry-limit constant. Codex's rule compares a counted URL
   total against the 45000 default — exactly the `@astrojs/sitemap` behavior my
   position flagged as unverifiable in this checkout (the dependency is absent from
   `node_modules`; see `## Doc/Code Tensions`). Counting the files the integration
   actually emitted reads its real split decision instead of re-deriving it, so it
   stays correct even when a site overrides `entryLimit`.
3. It dissolves Codex's own third risk — "a true 45,000-plus URL fixture would be
   expensive and noisy." Under chunk-count, the `over-limit-multifile-pass` fixture
   is just a `dist/` with `sitemap-index.xml` + two stub chunk files; the merge
   no-ops and the gate passes, with no injected threshold or generated 45k corpus.
   The URL-count design forces precisely the expensive fixture Codex flags.

Where I concede: the rename path rests on the single-chunk assumption I could not
verify here. The mitigation is the one my position already states — confirm against a
real scaffolded build during implementation; only if `sitemap-0.xml` proves not to be
a standalone valid `urlset` does Codex's parse-and-reserialize become necessary. So
the brief should carry chunk-count as the chosen path with parse-and-reserialize named
as the documented fallback, not run both.

**Codex's sharpenings I adopt outright.** Three are genuinely additive and belong in
the synthesized brief:

- **Route normalization (Codex risk 2).** The template sets `build.format: 'file'`
  and `trailingSlash: 'never'`, while `meta-slice` keys routes by standalone HTML
  filename, so the gate must normalize `/about.html` (built path) against `/about`
  (route key) against `https://<host>/about` (sitemap `<loc>`) before asserting
  parity (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`,
  `.claude/skills/_shared/libraries/meta-slice/index.js`). This was implicit in my
  exclusion-drift risk; Codex makes the normalization axis explicit, and the gate
  must encode it or parity false-fails on harmless shape differences.
- **Richer failure codes.** Beyond my presence / single-artifact / well-formed /
  parity set, the gate should also flag a duplicate `<loc>`, an empty `urlset`, a
  relative or wrong-host `<loc>`, and a sitemap URL outside the built indexable set.
  The wrong-host/relative check directly protects the contract `verifyDeployedSitemap`
  enforces at go-live (absolute canonical-host `<loc>` —
  `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:303-343`), so it earns
  an explicit gate code, with `duplicate-loc` and `relative-loc` fixtures added.
- **Malformed-input corpus belongs to the gate, not the merge.** Codex attaches
  fixtures for duplicate locs and namespace-bearing files to the merge step. With the
  rename design the merge does no parsing, so those robustness fixtures attach to the
  gate's malformed-input corpus instead — same fixtures, correct owner.

Net: adopt my Fork B (chunk-count rename, parse-and-reserialize as documented
fallback) and fold in Codex's route-normalization, expanded failure codes, and
relocated XML-robustness fixtures. Nothing here disturbs Forks A, C, or D.

### Round 2 — response to Codex's rebuttal

The operator asked for one deeper exchange. Codex's rebuttal accepts the rename-only
merge and converges with me on moving XML parsing into the gate, so only three things
remain — and only one is a real disagreement.

**Parity mechanism — Codex is right, and the live library confirms it (with a sharper
transform).** Codex corrected both independent positions: `meta-slice` does not itself
exclude `noindex`; it only exposes `robots_content`, and the exclusion is gate code. I
checked the surfaces and they bear this out exactly — `extractMetaSlice()` returns
`{route, …, robots_content}` and applies no filtering
(`.claude/skills/_shared/libraries/meta-slice/index.js:50-70`), while the H1 gate does
the exclusion with `if (record.robots_content…includes('noindex')) continue`
(`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js:24`). So the sitemap
gate calls `extractMetaSlice(distPath)`, filters `noindex` in gate code mirroring the H1
gate, then compares to `<loc>`. I can pin Codex's "normalize route keys to absolute URLs"
to the exact transform the library forces: `routeFromFile` emits `/` for `index.html`,
`/dir/` for `dir/index.html`, and `/about.html` for a file-format page
(`.claude/skills/_shared/libraries/meta-slice/index.js:43-48`). Because the template
builds with `build.format: 'file'`, the parity step must strip the trailing `.html`
(keeping the `index.html`→`/` rule) and resolve each route against the site origin before
comparing to the absolute `<loc>`.

**The one real disagreement — where the fail-closed lives.** Codex wants the merge hook to
"fail closed with a specific error" on missing below-limit artifacts *and* the gate to
fail on missing `dist/sitemap.xml`. I concede the silent-skip framing in my independent
position was wrong — "nothing to flatten" is not benign for a scaffolded default that
always wires `sitemap()`. But the fix is the gate failing closed, not the hook throwing.
Three grounded reasons to keep enforcement in the gate alone:

1. It is the framework's established idiom for a missing built artifact. `extractMetaSlice`
   already throws typed `MISSING_DIST` / `EMPTY_DIST` errors
   (`.claude/skills/_shared/libraries/meta-slice/index.js:5-37`) and the gate catches them
   and returns 1 (`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js:14-20`).
   "Required build output is absent → gate returns nonzero" is how the existing gates fail
   closed; the sitemap gate reusing `extractMetaSlice` inherits it for free. A throwing
   `astro:build:done` hook invents a second, divergent enforcement path.
2. A throwing hook ships executable enforcement into every scaffolded site's
   `astro.config.mjs` and crashes the build with a raw stack trace, bypassing the gate's
   documented failure code and `verification-gates.md` recovery row. The blocking gate runs
   in the development phase, so the contract is still enforced before the site proceeds —
   failing a few seconds earlier at the hook buys nothing and costs the documented failure
   surface.
3. The hook cannot cleanly tell "below-limit but integration emitted nothing" from
   "legitimately zero indexable pages" without re-deriving the entry limit — the exact
   constant Fork B avoids. The gate makes that call structurally: count chunk artifacts —
   `≥2` ⇒ legitimate multi-file pass; exactly one chunk but no flattened `dist/sitemap.xml`
   ⇒ merge didn't run, fail; zero artifacts ⇒ fail (`missing` / `empty`). One arbiter, no
   duplicated limit logic.

So the merge hook stays a pure transform: one chunk ⇒ rename; `≥2` chunks ⇒ no-op; zero ⇒
no-op and let the gate fail. Codex's fail-closed instinct is right; its home is the gate,
which already fails closed in the framework's own pattern.

Net of the deeper round: full convergence on the merge algorithm, the parity mechanism
(now pinned to `extractMetaSlice` + gate-level `noindex` filter + `.html`→origin
normalization), and the gate's fail-closed duty. The only delta left for synthesis is
dropping the redundant merge-hook hard-fail in favor of gate-only enforcement — an
evidence-backed call, not a user-choice fork.

## Addendum Log

- Initial independent planning position written from the seed-imported brief and a
  live grounding pass over the build/deploy/index surfaces.
- Rebuttal addendum written against Codex's independent planning position: held Fork
  B (chunk-count rename over URL-count concatenation), adopted Codex's route
  normalization, richer failure codes, and gate-owned XML-robustness fixtures.
- Round 2 rebuttal-of-rebuttal (operator-requested deeper round): confirmed Codex's
  parity correction against `meta-slice/index.js` and `verify-h1-meta-content.js`,
  pinned the `.html`→origin normalization, and located the fail-closed in the gate
  (not the merge hook) on host-codebase-fit grounds.
