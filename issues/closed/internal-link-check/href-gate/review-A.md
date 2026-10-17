# Review A: href-gate

Base `38985e4ad`, reviewed head `8c630fd8f`. Debate off (`debate: no`) — no position artifacts expected. No `AREA.md` files in the diff, so the named-path listing rule is vacuous. Doc claims in `post-build-gate.md` and `validation.md` checked against the implementation — finding formats and accepted-variation claims match. Blueprint `NVC-*` rows still point at `verify-nav-closure.js`, which remains a real gate script — accurate, no dead pointer.

## Verification evidence (run this pass)

- `node verify-href-gate.js` on a fixture variant with `href="/docs/100%-off.pdf"` → uncaught `URIError: URI malformed` at `findTarget` (`verify-href-gate.js:72`), exit 1, no named finding, scan aborted.
- Same with `href="http://["` → uncaught `TypeError: Invalid URL` at `hrefTarget` (`verify-href-gate.js:251`), exit 1.
- `getstaticpaths-family` variant with `// export const prerender = true;` (commented) in `[slug].astro` frontmatter → `HREF_TARGET_MISSING:/products/zz` x2, exit 1; correct output is `HREF_TARGET_UNPROVEN:/products/[slug]`, exit 0.

## Findings

### F1 (Fix) — Malformed href input crashes the whole scan

Actual source: an authored page carrying a href with a literal `%` (`/docs/100%-off.pdf` — a filename or hand-written link that was never encoded) or a malformed absolute URL (`http://[`). Both are authored-content inputs a real build emits; reproduced above on fixture-derived dists.

Consequence today: `decodeURIComponent` (`verify-href-gate.js:72`) and `new URL` (`hrefTarget`, `:251`) throw uncaught. The check is installed blocking in every dev-build-astro route and the EmDash development gate, so one malformed href aborts the scan — no `HREF_TARGET_MISSING` naming page and href, no report of the remaining pages, and an operator-facing Node stack instead of a finding. Hits criteria 1 and 4's contract: named failure for bad input.

The same class exists at `readRedirectRules` `:89` (`new URL(fields[1], policy.site)` on a malformed `_redirects` target column — project-authored input, same crash shape); same repair scope.

Expected: unparseable hrefs yield a named finding or are skipped under the stated non-page skip rule — never an uncaught throw; a bad `_redirects` line gets a named reason, not a stack.

### F2 (Fix) — Commented-out `export const prerender = true` reads as prerendered

Actual source: an author commenting out the prerender export in a dynamic `src/pages/<family>/[slug].astro` during development or when converting a route to SSR. Reproduced above: `// export const prerender = true;` in frontmatter makes `frontmatterPrerendered` return true, so `readServerPatterns` emits no pattern.

Consequence today: a link into the SSR family produces blocking `HREF_TARGET_MISSING:<page>:<href>:no-built-file` instead of `HREF_TARGET_UNPROVEN` — a false build failure on the exact case criterion 3 says must be report-only (`prerender = false` pattern match proves no particular page). Reproduced output: `href-gate: 2 missing, 0 unproven patterns`, exit 1.

Expected: frontmatter comment lines (at least `//`-commented lines, the common form) do not count as `prerender = true`. Note for repair scope: `export const prerender = 'true'` (string literal) is a legal-but-wrong Astro value that also matches today — same narrow repair area, judge by the comment fix's diff.

## Nits

- **N1** — `missing` finding order follows `fs.readdirSync` order, which varies by filesystem. The set is deterministic and consumers match lines by prefix; promotion evidence would be a consumer that diffs raw output ordering.
- **N2** — `x/index.html` under `format: file`/`trailing_slash: never` keys to `/x/index`, diverging from the finalizer's `routeForHtml` (`/x`), so `href=/x` would be reported missing though the file serves. Mirrors `verify-sitemap.js`'s identical `fileUrl` computation and unreachable under Astro's emitted shapes for that config; promotes if a real `x/index.html` file-format build appears.
- **N3** — `spec.unproven` expectations assert named patterns exist but not the exact set, so an extra unproven line still passes a case. Promotion evidence: a defect that emits a spurious extra pattern.

## Verdict

`fix` — F1 and F2 are reachable defects on realistic inputs with blocking consequences today.
