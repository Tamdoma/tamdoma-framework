# Design: website-final-hrefs

## Binding decisions, verbatim

### forks/final-url-rule.md, Taken (A's pick under full autopilot, with corrections)

A's pick, 2026-11-12, under full autopilot (not operator words): 1a.

- Rule: on each lane an internal href is valid only when it equals, byte for byte, an entry in the lane's existing record. Satellite: the site's sitemap `url_path` (pathname compared; query and fragment kept). Website: the pathname `_shared/libraries/file-route` `fileUrl(rel, policy)` gives for a built page under `dist/.build-origin.json`, or the exact path of a real dist file; absolute self-links compare scheme and host too. No slash, `.html` or case rule is written anywhere.
- Reason: signpost 7a (one named record wins; canonicals and sitemap locs already use these records) and 3a (fewer parts; the website gate already builds its set with `fileUrl` in `builtRouteKeys`, so the change is to stop folding it through `routeKey`). O1 shows the kit shape (`never`+`file`) is served exactly at the `fileUrl` form.
- Rejected 1b (shared URL-policy leaf first): adds a leaf and a dependency; B withdrew it (slots/rebuttal-B.md R1). Rejected: the host's html_handling table as the website record (A's first draft): a slash rule in code and a second record (C R2-R3, D R1-R2); O3 shows live websites on more than one host type (308 is not a Workers reply).
- Binding: a host that serves a form other than the record (e.g. `directory`+`never` under Workers default) is not resolved by the gate; it is recorded under Off route.
- Standing dissent: none. D would derive website `html_handling` from the build record as a follow-up (recorded only, Off route).

Corrections after the final-shape check (A, 2026-11-12; slots/final-check-B.md, final-check-C.md, final-check-D.md), binding over the lines above where they differ:
- Validity is exact membership; no fold decides validity. One fold per lane (trailing slash, `/index.html` or `.html`, case) exists only to name a suggested route in a finding (D F1).
- Website: built HTML pages enter the accepted set only through their `fileUrl` pathname; "a real dist file" means a non-HTML file (B F1; O1 `/about.html` 307). A source of a `_redirects` rule with status 200 whose target resolves to an accepted page or file is accepted as an explicit exception; a 200 rule with a missing target fails as missing (B F2, F3).
- Comparison happens after the gate's existing base handling and percent-decoding (`stripBase`, `decodeURIComponent` in `findTarget`); a malformed encoding stays `invalid-pathname` (C F2).
- An absolute self-link must equal `policy.site`'s scheme and host; an href on the www/apex twin of the policy host is checked as same-site and fails naming the `policy.site` URL (C F1).

Corrections after the leaf review (A, 2026-11-12; slots/leaf-review-B.md, leaf-review-C.md, leaf-review-D.md), binding over the lines above where they differ:
- Website encoding: the built-page set is compared encoded on both sides (`fileUrl` and the parsed href pathname are both percent-encoded); the non-HTML file set is compared after one decode, as today (C W2).
- Website base: an href must carry the recorded base; the comparison is on full pathnames including the base, so `/about` fails where `/docs/about` passes under base `/docs`, and the home page under a base is `fileUrl`'s `/docs/` (B F14, D W4).

Exclusion for this leaf: the satellite lines (sitemap `url_path`) belong to satellite-body-routes (issue satellite-final-links).

### forks/website-links.md, Taken (A's pick under full autopilot, with corrections)

A's pick, 2026-11-12, under full autopilot (not operator words): Q1 1a, Q2 2a.

- Q1: website producer contracts state the route exactly as the IA record lists it, and the IA record writes the final form under the kit's URL policy (`never`+`file`: no trailing slash; root `/`). Touched: `write-content/kit/contracts.md` frontmatter `route`, the IA route examples and contract, unit-spec, composition and nav prepass examples that show slashed routes. Ships in the same leaf as Q2.
- Q2: href-gate accepts a same-site href only when its pathname is exactly a `fileUrl` pathname of a built page or the exact path of a real dist file. Fail, each naming the final URL where one exists: trailing-slash, `.html` and case variants of a built route; any href matching a literal `_redirects` source whose status is not 200, whether the chain ends at a built page or another host (the finding names the chain's final URL); a redirect source that is also a built file (redirects win, O1); an absolute self-link whose scheme or host differs from `policy.site`, counting the www/apex twin of the policy host as same-site. A source of a `200` rule is final. Splat and placeholder sources are a stated limit in the gate text. Server-route patterns stay `unproven` as today. Findings are also printed grouped by unique href with its final URL and count, and `post-build-gate.md` names the repair: replace each href in the site's source data at its origin.
- Reason: signpost 4a (producer fix plus removal of the two masks), 7a (one record), 1a (the defect is live at scale: O2, O3). Grouped findings give existing sites a way forward without a new tool (3a).
- Rejected Q1 1b (gate only): the gate would fail what the contracts still produce (D). Rejected Q2 2b (warn): keeps the escape. Rejected: passing a same-site source that redirects to another host (A's first pick, C's leave-as-today): it is a redirect hop on an own link (B R4, D; O1 `/go` 302). Rejected: a scripted rewriter for existing sites (D R3): hrefs live in content JSON, nav JSON, components and markdown, so one rewriter is fragile; the grouped list makes the repair one replace per unique href. Rejected: matching splat sources: an extra matcher for a case no report shows (B R5 accepts either recognition or a stated limit).
- Binding: removing redirect acceptance and form folding is a change to what blocks, consumed from N4. redirect-continuity's `redirect-rebuild` runs this gate and is expected to fail a migration build that still links old URLs (#600's ask).
- Standing dissent: D would ship a deterministic rewrite step for slash-form findings (rebuttal-D R3).

Corrections after the final-shape check (A, 2026-11-12; slots/final-check-B.md, final-check-C.md, final-check-D.md), binding over the lines above where they differ:
- Q1: contracts state the route in the form the project's own URL policy serves (the `fileUrl` form; read from the project's build record when one exists), slash-free for the kit default `never`+`file`; the policy value is not written into generic contracts as the only form (C F5, D F5).
- Q2 accepted set and exceptions follow forks/final-url-rule.md corrections (non-HTML dist files only; 200-rule sources with a found target; base and decoding kept; twin host fails naming `policy.site`).
- Output: the existing per-occurrence `HREF_TARGET_MISSING:<page>:<href>:<detail>` lines stay in their form, the detail naming the final URL where one exists; the grouped summary is printed after them (C F6).
- When a redirect source equals a built route (for example a both-slash source emitted by `dev-build-redirects` `emit-map.ts`), the finding says the redirect map shadows the page, a redirect-continuity cause (D F7).
- Repair text names the origin per project kind: source data files and components for Astro projects; CMS content for EmDash pages, whose repair happens in the CMS (D F6).

Corrections after the leaf review (A, 2026-11-12; slots/leaf-review-B.md, leaf-review-C.md, leaf-review-D.md), binding over the lines above where they differ:
- The grouped summary groups by href and resolved final URL, so one relative href that resolves differently on different pages gives one row per destination (B F15).
- The guarantee covers static built targets and literal `_redirects` rules; server-route patterns stay `unproven` and splat and placeholder sources stay a stated limit (B F16).
- Producer text in scope: instruction and example text (not test fixtures) under `arch-create-ia/`, `write-content/`, `design-create-compositions/`, `design-create-components/`, `dev-build-astro/subroutines/`, `dev-build-emdash/` and `test-audit-technical-seo/`; the IA route contract names the project-root `.build-published.json` as where an existing project's URL policy is read (D W1, W3; C W4).

### forks/satellite-body-links.md

Excluded: owned by satellite-body-routes.

### Session signposts (issues/chart/form-delivery/forks/signposts.md, Taken, A's picks)

- 4a: fix the producer and remove the masks. The gate change is a change to what blocks, consumed from needs row N4 (the link-final-url item and its 2026-11-12 clarification, part (3)).
- 6a: fix forward. An existing consumer gets the gate and text changes through `framework:update` (the vendored skills), and its next build lists each failing href with its final URL, grouped for repair. No live site is migrated.

### Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the existing href-gate `--self-test` fixture suite is the boundary test. Criteria 1 to 4 add or change fixture projects under `scripts/fixtures/href-gate/`, and no new runner is built. The fixtures `ok-variations` (which expects `/old-about` and `/products/widget-a/` to pass) and `base-pass` (which expects `/docs/products/widget-a/` to pass) encode the defect. Their expectations are false and change with the fix, while their genuine ok cases are kept. Criteria 1 and 2 are bug fixes and fail on the base before the change. Criteria 3 and 4 are new behavior, each shown by one deliberate break. Criterion 5 is the writer side of one rule definition. It is proven by a reviewer read with the search recorded, not by a text check, because only an agent can judge whether a line is a route example. No browser and no outside call are used.

## Leaf architecture

- Owned surfaces: (A,C,D)
  - `dev-build-astro/scripts/verify-href-gate.js`: `routeKey`, `builtRouteKeys`, `findTarget`, `followRedirect`, `resolveHref`, `hrefTarget` and the output.
  - `dev-build-astro/scripts/fixtures/href-gate/`.
  - `dev-build-astro/subroutines/phases/post-build-gate.md`: the "Href closure" text and the repair text.
  - The href-gate descriptions in `dev-build-astro/verification-gates.json` and `dev-build-emdash/verification-gates.json`.
  - Instruction and example text under `arch-create-ia/`, `write-content/` (including `kit/contracts.md` frontmatter `route` and `subroutines/prep/extract-unit-specs.md`), `design-create-compositions/`, `design-create-components/`, `dev-build-astro/subroutines/` (including `prep/shared-data-prepass.md`), `dev-build-emdash/` and `test-audit-technical-seo/`.
- Interface: the gate builds two sets. (A,B,C)
  - Built-page set: the full `fileUrl` pathname of each built HTML file, base included and percent-encoded. It is compared to the parsed href pathname, which is also encoded.
  - Non-HTML file set: compared after the base is stripped from a base-carrying href and after one decode, as today.

  The `_redirects` lookup runs before the file lookup, because redirects win over assets. A 200 rule's source is accepted when its target resolves to an accepted entry. The finding detail names the final URL: the folded match for a variant, the chain's final URL for a redirect source, and the `policy.site` URL for a scheme or twin-host self-link. Grouping is by href and resolved final URL.
- State this changes: href-gate verdicts. Consumers: the full build's post-build gate, the targeted apply-change route, and redirect-continuity's `redirect-rebuild`, all through `build-verify` (`.claude/extensions/redirect-continuity/extension.yaml`). All of them read the per-occurrence lines, whose form stays the same. Open for the plan: which hook replay or gate-binding tests (for example `.claude/hooks/tests/gate-route-binding-replay.test.ts`) assert href-gate output and need expectation changes.
- `normalizePathname` in `sitemap-slice.js` stays for sitemap comparison, which is a different job. `verify-nav-closure.js` `normalizeRouteHref` stays, because it groups nav identity.
- Exclusions: `_redirects` emission (`dev-build-redirects` `emit-map.ts`), redirect inventory and maps, and the deployed-host checks (#601) belong to redirect-continuity. Splat and placeholder sources are a stated limit. The website deploy's `html_handling` is unchanged (chart Off route). No source rewriter is built. Anything under `issues/` is excluded.
- Dependencies: none.
