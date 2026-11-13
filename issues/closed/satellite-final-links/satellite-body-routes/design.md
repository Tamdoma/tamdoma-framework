# Design: satellite-body-routes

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

Exclusion for this leaf: the website lines (built HTML pages via `fileUrl`, 200 rules, base and encoding, twin host) belong to website-final-hrefs (issue website-final-links).

### forks/satellite-body-links.md, Taken (A's pick under full autopilot, with corrections)

A's pick, 2026-11-12, under full autopilot (not operator words): Q1 1a, Q2 2a.

- Q1: the page brief lists the site's routes (slug, title, `url_path` from `03-ia/sitemap.json`). Assembly refuses a relative body link target whose pathname, resolved against the page's own `url_path`, is not exactly a listed `url_path`; query and fragment are kept and not compared; a fragment-only target resolves to the page itself; the finding names the target and, when a listed route differs only by a trailing slash, `/index.html` or case, names that route. The refusal runs inside the existing assembly findings loop, so the batch writer repairs in-session before anchor judgments are final. Absolute targets keep today's rules (`OUTBOUND_LINK_UNPLANNED` already refuses an unplanned own-domain absolute link). Non-page files (`/sitemap.xml`, assets) are not valid body targets.
- Q2: the satellite audit's `normalizedRoutePath` stops stripping a trailing slash from link targets; the dist-file-to-route projection for `htmlByRoute` keys stays. Same leaf as Q1, because the removal is safe only once assembly refuses non-route links.
- Reason: signpost 4a (producer first; copies the homepage `route.<slug>` binding pattern), 3a (one check in an existing function, no new part), 7a (sitemap `url_path` is the record). The refusal also catches links to pages that do not exist, which no satellite check catches today.
- Rejected Q1 1b (assembly rewrites slash variants and their judgments, C): adds a rewrite step and lets a typo path through. Rejected Q1 c (renderer rewrites, B's first pick): evidence and dist disagree and each network needs a frozen renderer pin bump; B withdrew it (rebuttal-B R2). Rejected Q2 separate leaf (C): an extra leaf for a three-line removal that is unsafe alone.
- Binding: both changes are changes to what blocks, consumed from needs row N4 (link-final-url item, with the 2026-11-12 clarification appended to the signposts original).
- Standing dissent: C prefers rewrite over refusal (rebuttal-C R4).

Corrections after the final-shape check (A, 2026-11-12; slots/final-check-B.md, final-check-C.md, final-check-D.md), binding over the lines above where they differ:
- The refusal set is read from the site's `03-ia/sitemap.json` directly, excluding the `not_found` page; the brief's route list (written by `write-satellite-content/scripts/prepare-briefs.ts` into the `page-brief.schema.json` shape) is writer guidance only (C F3, D F4).
- The membership check is one function in `content-weaver-contract.ts`, called by assembly and by `write-satellite-content/scripts/verify-network.ts` beside the hub-child check (outside the stale-generation gate), so bodies assembled before the fix are caught at the network verify pass, not at url-smoke (D F3).
- Targets are resolved against the page's normalized own `url_path` (C F4). In scope: every target without a URL scheme. A protocol-relative `//host/...` target is refused. Targets with a non-http scheme (`mailto:`, `tel:`) are not internal links and pass as today. Absolute `http(s)` targets keep today's rules (D F2).

Corrections after the leaf review (A, 2026-11-12; slots/leaf-review-B.md, leaf-review-C.md, leaf-review-D.md), binding over the lines above where they differ:
- The sitemap schema has no `not_found` page kind; `/404` is generated by the renderer and is not a sitemap route, so a body link to it is refused with no filter (B F12).
- The route list in the brief is optional in `page-brief.schema.json`, so briefs written before the fix still validate; the membership check never depends on the brief. Repair briefs are built by the same `page-brief.ts` construction and carry the route list (D S3, B F11).

### forks/website-links.md

Excluded: owned by website-final-hrefs.

### Session signposts (issues/chart/form-delivery/forks/signposts.md, Taken, A's picks)

- 4a: fix the producer first. The new refusal and the removed mask are changes to what blocks, consumed from needs row N4 (the link-final-url item and its 2026-11-12 clarification, parts (1) and (2)).
- 6a: fix forward, and migrate no live network. The path to a built network is `framework:update` plus the network verify pass (criterion 4). Old briefs keep validating (criterion 3).

### Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each criterion is proven by the cheapest own test at the script boundary, which is the assembly, verify and brief functions on fixture site folders. No browser and no outside call are used. Criteria 1, 4 and 6 are bug fixes: their tests fail on the base before the change. Criteria 2, 3 and 5 are new behavior, each shown by one deliberate break. Criterion 7 is the writer side of one rule definition: the writer's instructions state the checker's rule. Tests read the fixture `sitemap.json` and never hand-copy its routes. No machinery is built.

## Leaf architecture

- Owned surfaces: (A,B,C,D)
  - `write-satellite-content/scripts/content-weaver-contract.ts`: the new membership function, and the existing outbound-link validation, whose comment today says "relative targets are internal links and keep existing behavior".
  - `write-satellite-content/scripts/assemble-page.ts`: the call site inside the findings loop, before anchor judgments are final.
  - `write-satellite-content/scripts/verify-network.ts`: the call site beside the hub-child check, outside the stale-generation gate.
  - `write-satellite-content/scripts/finding-records.ts`: the new finding code's record (kind, remedy), from which `RepairableCode` and `EmittedCode` derive.
  - `write-satellite-content/scripts/page-brief.ts`: the one brief construction used by prep and repair. `write-satellite-content/scripts/prepare-briefs.ts` is a caller only.
  - `write-satellite-content/data/page-brief.schema.json`: an optional route-list field.
  - Writer and repair subroutines: `write-satellite-content/subroutines/` body-link guidance, `subroutines/targeted/repair-links.md` and `subroutines/shared/repair-page-procedure.md`.
  - `test-audit-satellite-network/scripts/link-payload-core.ts` `normalizedRoutePath`, on the link-target side only.
  - Tests in `write-satellite-content/test/` and `test-audit-satellite-network/test/`.
- Interface: the membership function takes the page's normalized own `url_path`, the site's route set from `03-ia/sitemap.json` and the body. It returns one finding per refused target. Each finding holds the target, plus the suggested route when exactly one route matches after folding trailing slash, `/index.html` and case. The fold only names the suggestion and never decides validity.
- State this changes: the finding registry gets a new code. Consumers: the batch writer's in-session repair loop (`write-satellite-batch`), the links repair unit, and the verify bucket output that finalize and verify read. Open for the plan: the code's name and its verify bucket.
- Reachability: the dist-file-to-route projection for `htmlByRoute` keys stays (`contact/index.html` maps to `/contact`). Only link targets stop being folded. Open for the plan: whether the existing audit and fixture-network fixtures (`test:satellite-fixture-network`) still pass unchanged. A fixture that encodes a slashed body link is a fixture defect under signposts 3a.
- Exclusions: url-smoke and deploy (`dev-cf-pages-deploy`) are unchanged. The renderer (`dev-render-satellite`) and its frozen versions are unchanged. Absolute `http(s)` target rules are unchanged. `html_handling` is unchanged. Anything under `issues/` is excluded.
- Dependencies: none.
