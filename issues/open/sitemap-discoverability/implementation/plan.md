# Implementation Brief — sitemap-discoverability

Seed: `issues/open/sitemap-discoverability.md`
Planning brief: `../planning/plan.md`

## Inherited Intent Snapshot

- **Requested change:** Scaffold a single flat `/sitemap.xml` by default, point
  robots.txt at it, and add a blocking sitemap-shape build gate.
- **Execution outcome sought:** Land the four planning decisions (Forks A–D, Deltas
  1–2) as the smallest set of edits across six framework surfaces: the kit Astro
  config template, both robots.txt templates, a new `verify-sitemap.js` gate plus
  fixtures, the gate registry, the gate docs, and root verification wiring.
- **Why this implementation matters now:** The non-discoverable sitemap shape is
  template-default and ungated; every scaffolded site inherits it.
- **Constraints and exclusions:** Reuse the sitemap integration's page collection
  (no hand-rolled route walker); keep the multi-file fallback above the entry limit;
  the affected site's local remediation is out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the
  issue. Reuse, reshape, or remove existing code when safe instead of layering
  parallel paths.
- **Execution trigger:** This brief is synthesized and execution-approved (`I-ready`).
  Step 1 (the out-of-repo scaffold build) ran on 2026-06-29 and its three facts are
  recorded (`## Rollout Notes`); the `noindex` contract conflict it surfaced is
  resolved (ID-4, Option A). Steps 2–6 are unblocked and are the remaining execution
  work.

## Implementation Scope

Six framework surfaces, all under `.claude/skills/dev-build-astro/` except root
`package.json` and the reference index:

1. `kit/pattern-astro-config-template.mjs` — append the inline `astro:build:done`
   merge integration after `sitemap()`. No `sitemap({ filter })` is added (ID-4).
2. `libraries/seo-structured-data.md` — repoint the static (line ~258) and dynamic
   (line ~274) robots.txt `Sitemap:` directives.
3. `scripts/verify-sitemap.js` (new) + `scripts/fixtures/sitemap/` (new) — the gate
   script and its self-test corpus.
4. `verification-gates.json` — register the `sitemap-shape` gate.
5. `subroutines/phases/verification-gates.md` — Gate 3 documentation + report
   template + failure-recovery rows (including the `SITEMAP_NOINDEX_LISTED` row).
6. root `package.json` (`test:sitemap-shape` + `framework:verify` chain membership)
   and `.claude/docs/reference-index.md` (a row for the new script + fixtures).

## Non-Goals

Inherits every planning non-goal (`../planning/plan.md` `## Non-Goals`), plus these
exclusions this synthesis settles:

- **No `site_url` (or other origin) input added to the gate handoff contract.** The
  substitution resolver carries no such key and the planning decision authorized no
  producer (`.claude/hooks/posttool/posttool-skill.ts`). Canonical-host enforcement
  stays at deploy (`verifyDeployedSitemap`), which holds the real oracle.
- **No XML-parser dependency added to any manifest or lockfile.** The gate asserts
  structural sanity with the established scoped-regex idiom; it does not claim deep
  XML schema validation.
- **No combined-chunk route-parity machinery.** Multi-file mode recognizes the
  legitimate shape and passes; it does not parse the index, resolve chunk references,
  and re-derive a combined `<loc>` parity set.
- **No framework-default `sitemap({ filter })`.** The only default-scaffold `noindex`
  page is the 404, which `@astrojs/sitemap` already excludes by route (Step 1 fact c);
  an arbitrary author `noIndex` page has no framework-known path to filter on, so the
  template adds no default filter (ID-4).
- **No automatic dist-HTML `noindex` scanner integration (Option B, rejected).**
  Auto-excluding author `noindex` pages would ship a dist-parsing route-walker into
  every scaffolded config and duplicate the gate's own `noindex` detection — rejected
  on lowest-complexity / no-parallel-path grounds (ID-4).

## Deliverables

- Updated `pattern-astro-config-template.mjs` that emits a single flat
  `dist/sitemap.xml` below the entry limit and preserves multi-file output above it.
- Both robots.txt templates pointing at `/sitemap.xml`.
- `scripts/verify-sitemap.js` (CommonJS, `--self-test`) owning presence,
  single-artifact, structural-sanity, parity (indexable-only, `noindex`-aware),
  duplicate-`<loc>`, relative-`<loc>`, and mixed-host-`<loc>` checks, plus multi-file
  recognize-and-pass.
- `scripts/fixtures/sitemap/` corpus driving the self-test.
- `verification-gates.json` registration, `verification-gates.md` Gate 3 docs +
  failure-recovery rows (incl. `SITEMAP_NOINDEX_LISTED`), `test:sitemap-shape` wired
  into `package.json` and the `framework:verify` chain, and a `reference-index.md` row.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or
remove existing code when safe instead of layering parallel paths. Hold the new gate
and merge hook at the same complexity tier as `verify-404.js`.

## Implementation Synthesis

Both consultants converge on the whole execution shape: synthesize this brief before
executing, front-load the scaffold-build confirmation as Step 1, inline the
`astro:build:done` integration after `sitemap()`, keep the hook a chunk-count rename
with no hardcoded limit and no swallowed I/O, repoint both robots.txt templates,
build the gate by reusing `extractMetaSlice()` + a gate-level `noindex` filter with
`.html` route normalization, and register the gate last (including the
`framework:verify` chain, which Codex flagged and Claude carried). That shared
envelope is settled; the rebuttals isolated four execution-design points, each
resolved below on host-codebase evidence. The fourth (the `noindex` contract conflict)
was decided by Step 1's empirical result and one operator product call. No user-choice
fork remains.

- **Wrong-host coverage (Codex: add `--site-url ${site_url}`; Claude: pathname parity
  only).** Resolved toward Claude. A build-time origin check is tautological: every
  `<loc>` host is derived by `@astrojs/sitemap` from the Astro `site` value, and
  `site` resolves from `SITE`/`CF_PAGES_URL`
  (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:40`), so a
  gate re-reading that same origin compares `site` to itself with no independent
  oracle. Adding `${site_url}` also expands the handoff contract — `resolveTemplateValue`
  only substitutes keys the handoff already carries plus a fixed special-case set
  (`.claude/hooks/posttool/posttool-skill.ts`), and no producer supplies one. The
  uniform-wrong-host defect is already enforced where a real oracle exists: at
  go-live, `verifyDeployedSitemap` fetches `/sitemap.xml`, extracts every `<loc>`,
  and HALTs `SITEMAP_HOST_MISMATCH` on any non-absolute entry or any
  `url.host !== canonicalHost` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:303-335`).
  The build gate therefore enforces only what is decidable from the `<loc>` set alone
  — relative-`<loc>` rejection (no scheme) and mixed-host rejection (more than one
  distinct host in the set) — and compares parity on **pathname**, not on a
  reconstructed absolute origin URL.
- **XML validity (Codex: prove a strict parser or add an XML dependency; Claude:
  scoped regex + narrow the claim).** Resolved toward Claude, honoring Codex's
  no-overclaim requirement. There is no in-repo XML validator; `node-html-parser` and
  `parse5` are permissive HTML parsers (`package.json:82-83`). Rather than widen
  dependencies for a machine-generated artifact (YAGNI), the gate asserts **structural
  sanity** — a single non-empty `<urlset>` root and a scoped-regex `<loc>` extraction,
  the same idiom the existing gates and even the deploy probe's own
  `sitemapLocPattern` use (`.claude/skills/dev-build-astro/scripts/verify-404.js`;
  `deploy-core.ts:301`). The documented claim is narrowed from "well-formed XML" to
  "structural sanity," and the `malformed` fixture pins exactly what is caught.
- **Multi-file mode (Codex: combined-chunk parity; Claude: recognize-and-pass).**
  Resolved toward Claude. The non-goal is "legitimate over-limit output must not
  false-fail," not "fully validate over-limit output." Flat mode (the scaffold
  default, the only path Step 1 calibrates — a single chunk, Delta 2) gets the full
  checks; multi-file mode recognizes the legitimate shape (a `sitemap-index.xml` plus
  ≥2 non-empty `<urlset>` chunk files and no flat `dist/sitemap.xml`) and passes. Full
  index-parse + chunk-resolution + combined parity would ship uncalibrated against any
  observed emission for a branch the target scaffold never walks
  (`../planning/plan.md` Finding 1).
- **`noindex` contract conflict (Step 1 fact b) → resolved (ID-4, Option A).** The
  prerequisite build confirmed (a) the below-limit one-chunk shape — merge premise
  holds, no algorithm change; (c) `/404` is already absent from the sitemap
  (`@astrojs/sitemap` drops it by route); and (b) a `noIndex` page **is** listed. The
  product contract is indexable-routes-only (Fork C), so (b) is a real conflict — but
  `@astrojs/sitemap` builds from the route list and never reads page meta, so it cannot
  auto-exclude a `noindex` page, and the framework has no known path to filter on:
  `noIndex` is an arbitrary per-page author prop defaulting to `false`
  (`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:44,63`), and the
  only default-scaffold `noindex` page — the 404 — is already excluded
  (`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:78,91`).
  Excluding `noindex` from a sitemap is genuine SEO best practice (Google flags a
  noindexed URL submitted in a sitemap as a conflict), so the contract stands. The
  resolution (operator-approved Option A): the framework adds **no** default filter and
  **no** dist-scanner; the gate keeps its indexable-only expected set (`noindex`
  filtered via `extractMetaSlice().robots_content`, mirroring
  `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js:24`) and fails a
  `noindex`-listed sitemap with a specific `SITEMAP_NOINDEX_LISTED` code; the documented
  recovery is the author excluding the path via `sitemap({ filter })` (the author knows
  their own `noindex` paths) or dropping `noIndex`. The default scaffold passes unchanged.

## Implementation Decisions

- **ID-1 (origin):** Build gate enforces relative-`<loc>` and mixed-host-`<loc>`
  rejection + pathname parity; no origin input. Uniform-canonical-host is enforced at
  deploy by `verifyDeployedSitemap`. Reconciles Fork C "absolute origin URL"
  normalization to pathname comparison.
- **ID-2 (XML):** Structural-sanity check (non-empty `<urlset>` + scoped-regex
  `<loc>`); no XML dependency; documented claim narrowed; `malformed` fixture pins it.
- **ID-3 (multi-file):** Flat mode full checks; multi-file mode recognize-and-pass;
  no combined-chunk parity.
- **ID-4 (`noindex` policy, resolved — Option A):** The gate enforces the
  indexable-only contract; a `noIndex`/robots-`noindex` page listed in the sitemap
  fails with `SITEMAP_NOINDEX_LISTED`, recovered by an author-side `sitemap({ filter })`
  exclusion (documented). No framework-default `filter`, no automatic dist-HTML
  `noindex` scanner (Option B rejected on lowest-complexity / no-parallel-path grounds).
  `@astrojs/sitemap` drops `/404` by route (Step 1 fact c) but has no meta awareness for
  an arbitrary `noindex` page (Step 1 fact b). Default scaffold passes; merge premise
  (fact a) holds, so no algorithm change.

## Risks

Severity-ordered; each with the smallest safe fix and its verification.

1. **Parity-filter calibration against the real emission set (highest).** The gate's
   expected route set must equal what `@astrojs/sitemap` actually emits minus the
   indexable-only exclusions. Step 1 fixed the polarity: the integration emits every
   built route except `/404`, and **does** list `noIndex` pages. **Fix:** the gate's
   expected set excludes `noindex` (via `extractMetaSlice().robots_content`, mirroring
   `verify-h1-meta-content.js:24`) and the known status stubs (`/404`); a `noindex`
   `<loc>` is a `SITEMAP_NOINDEX_LISTED` failure, not silently accepted (ID-4).
   **Verify:** the `pass` fixture reproduces Step 1's route↔loc set — a built `/404` and
   a built `noindex` page both correctly absent from the sitemap and the expected set;
   the `noindex-listed` fixture fails with `SITEMAP_NOINDEX_LISTED`.
2. **`extractMetaSlice` returns every `dist/**/*.html`, including `404.html` and
   `noindex` pages.** It applies no filtering (`.claude/skills/_shared/libraries/meta-slice/index.js:50-70`),
   so a naive parity compare flags `404`/`noindex` as missing sitemap routes. **Fix:**
   the gate's expected set excludes the known non-indexable stubs (`/404`) and `noindex`
   pages the same way the H1 gate scopes its checks. **Verify:** the `pass` fixture
   includes a `404.html` and a `noindex` page both correctly absent from the sitemap and
   the expected set (no `SITEMAP_MISSING_ROUTE` raised for either).
3. **Structural-sanity scope must not overclaim.** A scoped `<loc>` regex plus a
   non-empty `<urlset>` assertion does not prove deep XML well-formedness. **Fix:**
   document the gate's claim as structural sanity (ID-2), not "well-formed XML." 
   **Verify:** the `malformed` fixture (truncated/broken `<urlset>`) returns nonzero
   and the gate docs state the narrowed claim.
4. **Step 1 cannot run in CI here.** `@astrojs/sitemap` is absent from this repo
   (`../planning/plan.md` `## Doc/Code Tensions`), so Step 1 was a manual, out-of-repo
   confirmation. **Fix:** the three observed facts are recorded in `## Rollout Notes`
   so the gate's calibration is traceable to evidence. **Verify:** the recorded facts
   and the fixture polarities agree.
5. **Hook overreach / swallowed I/O.** A throwing or catch-and-log `astro:build:done`
   hook would ship a second enforcement path into every scaffolded site and duplicate
   the gate (Delta 1). **Fix:** keep the hook a pure chunk-count transform; a failed
   `renameSync`/`rmSync` propagates. **Verify:** code review confirms no `try/catch`
   around the rename/delete and no hardcoded entry-limit constant.
6. **`framework:verify` membership is easy to miss.** Wiring `test:sitemap-shape` into
   `package.json` without adding it to the `framework:verify` chain leaves the gate
   unrun by framework verification (`package.json:52`). **Fix:** add it to the chain
   alongside `test:analytics-id-gate` / `test:schema-conformance`. **Verify:**
   `bun run framework:verify` exercises the new self-test.

## Ordered Execution Structure

Step 1 is complete; its recorded facts (`## Rollout Notes`) calibrate Steps 2–6.

**Step 1 — Prerequisite scaffold build (COMPLETE, 2026-06-29; contract check).** A
throwaway Astro site outside this repo with `@astrojs/sitemap`, real pages plus one
`<meta name="robots" content="noindex">` page and a 404, built below the limit,
recorded three facts: (a) below-limit emission shape — exactly one standalone
`sitemap-0.xml` (a complete `<urlset>`) plus a `sitemap-index.xml` pointer
(`../planning/plan.md` Fork B, Delta 2) — **confirmed**, so the merge algorithm is
unchanged; (b) the `noindex` page **is** in the sitemap; (c) `404.html` is **not**.
Per ID-4, fact (b) is resolved by Option A (gate-enforced indexable-only contract +
documented author `filter` recovery; no framework auto-exclusion), and fact (c) is
already satisfied (the integration drops `/404`). No algorithm revision; no template
`filter`. The three facts are recorded in `## Rollout Notes`.

**Step 2 — Merge integration in the kit config template.** In
`pattern-astro-config-template.mjs`, the integrations array is `[svelte(), sitemap()]`
(lines 46–52). Append an inline integration object after `sitemap()` so its
`astro:build:done` hook runs after the sitemap integration writes files (hook order
follows array order, `../planning/plan.md` Finding 5). The hook receives `{ dir }` (a
`URL`); resolve with `node:url` `fileURLToPath`, then with `node:fs` sync calls read
the output dir and count files matching `sitemap-<N>.xml` (excluding
`sitemap-index.xml`): exactly one ⇒ `renameSync` it to `sitemap.xml` and `rmSync`
`sitemap-index.xml`; two or more ⇒ return untouched. Pure transform — no `try/catch`
around the rename/delete, no hardcoded entry limit. Add only the two `node:` imports;
leave `site`, `trailingSlash: 'never'`, `build.format: 'file'`, `compressHTML`, and the
bare `sitemap()` call untouched. Do **not** add a `sitemap({ filter })` (ID-4): there is
no framework-known `noindex` path to filter, and the 404 is already excluded.

**Step 3 — robots.txt directives (two edits, one file).** In
`libraries/seo-structured-data.md`, change the static template
`Sitemap: https://acme.com/sitemap-index.xml` (line ~258) and the dynamic template
`Sitemap: ${import.meta.env.SITE}/sitemap-index.xml` (line ~274) to `/sitemap.xml`.
Confirm no other `/sitemap-index.xml` reference remains (`../planning/plan.md`
Finding 6).

**Step 4 — Gate script `scripts/verify-sitemap.js`.** Mirror the canonical gate shape
of `verify-404.js`: CommonJS, `verifyDist(projectPath)` returning 0/1, a `selfTest()`
over a fixed fixture-case array, a `--self-test` flag, `process.exit`,
`module.exports`. Reuse the dist-walk and fail-closed idiom from the H1 gate:
`require('../../_shared/libraries/meta-slice')`, call `extractMetaSlice(distPath)`
inside a `try/catch` that returns 1 only on `MetaSliceDistError` and rethrows anything
else (`.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js:12-20`).
Checks:
- **Mode detection:** flat mode iff `dist/sitemap.xml` exists; multi-file mode iff
  `dist/sitemap-index.xml` + ≥2 `dist/sitemap-N.xml` exist and no flat file.
- **Expected indexable set:** `extractMetaSlice(distPath)` minus pages whose
  `robots_content` includes `noindex` (mirror `verify-h1-meta-content.js:24`) minus the
  known status stubs (`/404`). Normalize route keys (strip trailing `.html`, keep
  `index.html`→`/`) to pathnames.
- **Flat mode:** presence + non-empty `dist/sitemap.xml`; single-artifact (no stray
  `dist/sitemap-index.xml` or `dist/sitemap-*.xml`); structural sanity (one non-empty
  `<urlset>`, scoped-regex `<loc>` extraction); pathname parity against the expected
  indexable set — an expected route absent from the sitemap ⇒ `SITEMAP_MISSING_ROUTE`;
  a sitemap `<loc>` whose pathname is not in the expected set ⇒ `SITEMAP_NOINDEX_LISTED`
  when that pathname maps to a built `noindex` page, else `SITEMAP_EXTRA_ROUTE`;
  duplicate `<loc>`; relative `<loc>` (no scheme); mixed-host `<loc>` (>1 distinct host).
- **Multi-file mode:** assert the legitimate shape (index + ≥2 non-empty `<urlset>`
  chunk files) and pass; no combined parity (ID-3).
- **Fail closed:** zero artifacts ⇒ fail; one chunk but no flattened `dist/sitemap.xml`
  ⇒ merge didn't run ⇒ fail (`../planning/plan.md` Delta 1).
Emit one specific uppercase `CODE:detail` failure per finding, matching the existing
gate convention.

**Step 5 — Fixtures + self-test cases.** Author hand-built `dist` trees under
`scripts/fixtures/sitemap/`, each with real `*.html` files (so `extractMetaSlice`
walks them) plus the relevant artifacts: `pass` (includes a `404.html` and a `noindex`
page, both correctly absent from the sitemap and the expected set), `missing`, `empty`,
`unnecessarily-split`, `malformed`, `missing-route`, `duplicate-loc`, `relative-loc`,
`mixed-host-loc`, `over-limit-multifile-pass` (index + two non-empty stub chunks, no
flat file ⇒ passes), and `noindex-listed` (a `noindex` page whose `<loc>` **is** in the
sitemap ⇒ fails with `SITEMAP_NOINDEX_LISTED`). Uniform-wrong-host is deliberately
**not** a build-gate fixture — that coverage is the deploy probe's (ID-1). Wire the
`selfTest()` case array.

**Step 6 — Registration + docs + verification wiring.** Add a `sitemap-shape` gate
object to `verification-gates.json` (`"phases": ["development"]`, `"blocking": true`,
`"script": "scripts/verify-sitemap.js"`, `"args": ["${project_path}"]`, a description,
`"timeout_ms": 15000`), matching the nine existing entries. Document it as Gate 3
post-build with a report template and failure-recovery rows in `verification-gates.md`,
including a `SITEMAP_NOINDEX_LISTED` row whose recovery is: "a page marked `noIndex`
(or robots `noindex`) is listed in the sitemap; `@astrojs/sitemap` cannot exclude it
automatically — add the path to `sitemap({ filter: (page) => !page.endsWith('/your-path') })`
in `astro.config.mjs`, or remove `noIndex` if the page should be indexed." Add
`"test:sitemap-shape": "node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test"`
to root `package.json` **and** append it to the `framework:verify` chain. Add a
`reference-index.md` row for the new script + fixtures.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-29
- Checked by agent: Codex QA reviewer
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: ready for independent check
- Summary: QA initially found the worktree plan copy lacked the Step 1 rollout
  evidence. The worktree plan has been synchronized to the control-root contract with
  the recorded Step 1 facts and Option A resolution. No code-level contract findings
  remain.

### Review - Claude

- Last review date: 2026-06-29
- Checked by agent: Claude (consult-issue independent check)
- Addendum authored by: Claude
- Issue state at check: C-ready (verified fresh; supersedes the `I-ready` recorded in
  the Codex entry above)
- Merge readiness: Approved — checking complete, advancing to `D-merge`
- Verification performed (run, not taken from self-report):
  - Ran `verify-sitemap.js --self-test` in the worktree → exit 0; every fixture emits
    its asserted result (`pass` / `over-limit-multifile-pass` → ok; `missing` / `empty`
    → `MISSING_DIST` / `EMPTY_DIST` via `MetaSliceDistError`; `unnecessarily-split`,
    `malformed`, `missing-route`, `duplicate-loc`, `relative-loc`, `mixed-host-loc`,
    `noindex-listed` → their specific codes).
  - `bun run skills:scan` (compliant=66, failures=0) and `bun run docs:audit-drift` (ok)
    in the worktree → the additive `reference-index.md` / `verification-gates.json`
    edits do not trip framework drift detection.
- Contract conformance (all six surfaces read against `## Ordered Execution Structure`):
  - ID-1 — pathname parity + relative-`<loc>` and mixed-host rejection, no origin
    input; uniform-wrong-host left to the deploy probe. ✓
  - ID-2 — structural sanity (single non-empty `<urlset>` + scoped `<loc>` regex), no
    XML dependency. ✓
  - ID-3 — flat-mode full checks; multi-file mode recognize-and-pass, no combined
    parity. ✓
  - ID-4 — expected set excludes `noindex` (via `extractMetaSlice().robots_content`) and
    `/404`; a listed `noindex` `<loc>` fails `SITEMAP_NOINDEX_LISTED`; the config adds
    no `sitemap({ filter })`. ✓
  - Merge hook — pure `node:fs` transform after `sitemap()`, single-chunk rename only,
    no `try/catch`, no hardcoded entry limit, only `node:` imports added; rest of the
    config untouched. ✓
  - robots.txt — both static and dynamic directives repointed to `/sitemap.xml`. ✓
  - Registration + docs + `package.json` — gate registered with the nine-gate shape,
    `SITEMAP_NOINDEX_LISTED` recovery row present, `test:sitemap-shape` in the
    `framework:verify` chain, reference-index rows added. ✓
- Non-blocking observations (no fix required for merge):
  1. The `missing` self-test case is the absence of `fixtures/sitemap/missing/dist`
     rather than an explicit fixture tree; the case is exercised via
     `MetaSliceDistError`. Works as intended, just implicit on disk.
  2. Duplicate detection keys on the full `<loc>` string, so trailing-slash variants of
     one route would not raise `SITEMAP_DUPLICATE_LOC` (they still collapse at the
     pathname-parity layer). Unreachable from deterministic `@astrojs/sitemap`
     `trailingSlash: 'never'` output; left as-is.
- Summary: The executed implementation is faithful to the synthesized contract, the new
  gate's self-test passes under independent execution, and the framework consistency
  scans show no regression from the registry/doc edits. No blocking findings; the issue
  is merge-ready.

## Regression Checklist

- [x] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- [x] New gate `--self-test` passes (every fixture behaves as specified).
- [x] `noindex` policy: the `noindex-listed` fixture fails with
      `SITEMAP_NOINDEX_LISTED`; the `pass` fixture's `noindex` and `404` pages are
      correctly absent from the sitemap and the expected set (no `SITEMAP_MISSING_ROUTE`).
- [x] `bun run framework:verify` exercises `test:sitemap-shape` and still passes the
      nine existing gate self-tests.
- [x] Existing gate fixtures and the shared `meta-slice` dist-walk are unchanged
      (reused, not forked).
- [x] Root `package.json` `type` field unchanged.
- [x] `pattern-astro-config-template.mjs` `site` resolution, `trailingSlash`,
      `build.format`, `compressHTML`, and the bare `sitemap()` call unchanged; only the
      integrations array changes (no `sitemap({ filter })`).
- [x] Multi-file `over-limit-multifile-pass` fixture passes (non-goal preserved).
- [x] `verifyDeployedSitemap` semantics remain satisfied (flat `/sitemap.xml`,
      absolute canonical-host `<loc>` entries) — no edit to that probe.

## Rollout Notes

- **Step 1 was out-of-repo and manual** (`@astrojs/sitemap` is not installed here). The
  three observed facts (recorded so the gate's calibration is traceable):
  - Below-limit emission shape: confirmed exactly one standalone `sitemap-0.xml`
    plus `sitemap-index.xml`; no flat `sitemap.xml` before the merge hook.
  - `noindex` page in sitemap? **yes** — `https://example.com/noindex` appeared.
  - `404.html` in sitemap? **no** — `https://example.com/404` did not appear.
- **Resolution (Option A, operator-approved 2026-06-29):** the gate enforces the
  indexable-only contract; an author excludes `noindex` paths via `sitemap({ filter })`
  (documented recovery); the framework adds no default filter and no dist-scanner. The
  merge premise (fact a) holds, so no algorithm revision. `/404` (fact c) is already
  excluded by the integration. Steps 2–6 are cleared.

## Done Means

A new framework-built site exposes a single, conventional `/sitemap.xml` listing every
indexable page by default, `robots.txt` points at it, and a blocking build gate makes
a missing, unnecessarily split, structurally broken, duplicate/relative/mixed-host,
`noindex`-listed, or out-of-parity sitemap fail the build — so the non-discoverable
shape can never ship again.

## Grounding Anchors

- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
- `.claude/skills/dev-build-astro/scripts/verify-404.js`
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`
- `.claude/skills/_shared/libraries/meta-slice/index.js`
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/hooks/posttool/posttool-skill.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `package.json`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- **Fork C "absolute origin URL" wording vs. the gate's real inputs (RECONCILED):**
  the planning brief's Fork C says normalize each route "to an absolute origin URL" and
  compare to the absolute `<loc>`. The gate receives only `${project_path}`
  (`verification-gates.json`) and has no independent host oracle at build time
  (`.claude/hooks/posttool/posttool-skill.ts`;
  `kit/pattern-astro-config-template.mjs:40`). Reconciled: the gate compares on
  **pathname** and enforces relative + mixed-host rejection; uniform-canonical-host is
  enforced at deploy. No change to the Fork C decision's intent (one `<loc>` per
  indexable route); only the comparison key is sharpened.
- **Acceptance criterion "gate fails wrong-host `<loc>`" (RECONCILED across layers):**
  the build gate fails relative and mixed-host `<loc>`; uniform-wrong-host (every
  `<loc>` consistently on one wrong host) is enforced at go-live by
  `verifyDeployedSitemap`, which HALTs on any `url.host !== canonicalHost`
  (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:303-335`) using the
  real deploy-target host as its oracle. The criterion is satisfied; only the
  enforcement layer is named.
- **No in-repo XML validator (CONFIRMED):** dependencies are `node-html-parser` and
  `parse5`, both permissive HTML parsers (`package.json:82-83`). The gate's claim is
  scoped to structural sanity accordingly (ID-2).
- **`@astrojs/sitemap` has no `noindex`/meta awareness (CONFIRMED via documented API +
  Step 1 fact b; RESOLVED):** the integration builds from the route list and drops
  `/404` by route (Step 1 fact c) but lists `noIndex` pages (fact b). It cannot
  auto-exclude an arbitrary author `noindex` page, and the framework has no known path
  to filter on — `noIndex` is a per-page author prop defaulting to `false`
  (`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:44,63`), and the
  default 404 (the only scaffold `noindex` page) is already excluded
  (`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:78,91`).
  Resolved (ID-4, Option A): gate-enforced indexable-only contract + documented author
  `filter` recovery; no framework auto-exclusion.
- Inherits the planning brief's `## Doc/Code Tensions` (the unresolved seed anchor for
  `@astrojs/sitemap`, the two-robots.txt-template tension, the no-existing-build-done-hook
  tension, the `noindex`-filter-is-gate-side confirmation, and the `.html` route-key
  confirmation) — see `../planning/plan.md`.

## Addendum Log

- Scaffold created during seed import; awaited planning synthesis before population.
- Implementation synthesis: both consultant independent positions and both rebuttal
  addendums merged into this execution brief. Shared envelope (Forks A–D, Deltas 1–2,
  six-step order, `framework:verify` wiring) carried from planning. Four execution
  points resolved on host evidence — ID-1 (pathname parity, no origin input;
  canonical-host stays at the deploy probe, confirmed full host enforcement at
  `deploy-core.ts:303-335`), ID-2 (structural sanity, no XML dependency, narrowed
  claim), ID-3 (multi-file recognize-and-pass, no combined parity), ID-4 (Step 1 is a
  contract check; `noindex`/`404`-in-sitemap is stop-and-revise). Grounded this pass in
  `deploy-core.ts`, `posttool-skill.ts`, `kit/pattern-astro-config-template.mjs`,
  `verification-gates.json`, and the planning brief.
- Implementation attempt stopped at Step 1: out-of-repo Astro build observed
  `sitemap-0.xml` plus `sitemap-index.xml`, included `/noindex`, and excluded `/404`;
  this triggered ID-4's stop-and-revise path before framework code edits.
- Synthesis refresh (Step 1 evidence + operator decision): merge premise (fact a)
  confirmed ⇒ no algorithm change; `/404` already integration-excluded (fact c);
  `noindex`-listed (fact b) resolved via Option A — the gate enforces the indexable-only
  contract and fails a `noindex`-listed sitemap with `SITEMAP_NOINDEX_LISTED`, recovered
  by an author-side `sitemap({ filter })` exclusion (documented); no framework-default
  filter and no automatic dist-HTML scanner (Option B rejected on
  lowest-complexity / no-parallel-path grounds). `@astrojs/sitemap` has no meta
  awareness (documented API + Step 1 fact b); it drops `/404` by route, not by meta.
  Blocker cleared; Steps 2–6 unblocked; phase stays `I-ready`. Grounded this pass in
  `kit/pattern-layout-template.astro`, `subroutines/finalize/page-assembly-finalize.md`,
  `kit/pattern-astro-config-template.mjs`, and `scripts/verify-h1-meta-content.js`.
- Implementation completed: framework code, gate fixtures, docs, registry, package
  wiring, and injected-prompt snapshot update landed in the managed worktree. QA found
  no code-level contract issue after the worktree plan was synchronized with the
  recorded Step 1 facts. Verification passed: `bun run hooks:typecheck`,
  `bun run hooks:verify`, `bun run test:sitemap-shape`, and `bun run framework:verify`.
- Independent Claude check (C-phase): ran the gate `--self-test` (exit 0) plus
  `skills:scan` (compliant=66) and `docs:audit-drift` (ok) in the worktree, and read all
  six changed surfaces against the execution structure (ID-1..ID-4, the merge hook,
  robots.txt, registration, docs, and `framework:verify` wiring). No blocking findings;
  two non-blocking observations recorded in `## Review Addendum`. Both independent checks
  now pass — approved and transitioned `C-ready` → `D-merge`.
