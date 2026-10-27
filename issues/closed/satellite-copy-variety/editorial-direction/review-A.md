---
kind: review
leaf: editorial-direction
slot: A
base: 9a1a71726e53a89bb27b356143702338fcde0011
reviewed_head: 6cae1769c
verdict: fix
---

# Review A — editorial-direction

Reviewed `git diff 9a1a71726..6cae1769c` (107 files, 2540 insertions) against plan decisions D1–D8, the brief's done-criteria 1–7, the design bindings and exclusions. Targeted suites and the cheap receipt re-read from the implementation logs; no red checks observed (cheap exit 0 at f808b2998, `check-cheap-1793041475884-2069058.log`; post-rebase reruns `check-u8-*-postrebase` all green).

Verified directly:

- Gate mirrors `check-chrome-set.ts` shape, loads via `loadDirection`, checks sitemap-kind coverage and normalized cross-site sequence collisions, prints one `DIRECTION_MISSING`/`DIRECTION_INVALID` line per failure; `verification-gates.json` binds it prep-route blocking with the planned args.
- `DIRECTION` added to `ArtifactPrefix`; `loadJsonArtifact` produces `DIRECTION_MISSING` on absent file.
- `prepare-briefs.ts` loads the direction in `siteInputs` and emits the kind slice plus the four voice fields; `page-brief.schema.json` requires them with strict objects and the three-key `voice_seed` (no signature/banned/sensory keys).
- `verify-network.ts`: `SiteCtx.direction` is `existsSync`-guarded so pre-direction sites still verify; the prep-brief copy path carries the fields by spread; both fallback builders emit direction (omitted for `dilutor_choice`) and voice fields; `part_label_heading` routes to `paragraphs`.
- `findBodyH1s` keeps its `{line,text}` shape for `site-dist.ts`, `verify-network.ts` and `client-voice-spine.test.ts`; `findBodyHeadings` adds `tag`. Fixture bodies' headings were rewritten to reader-facing text so the new refusal does not trip them.
- Identity pool: 20 records, only `site_reason` changed (verified by field-level diff against `origin/main`); no "This site" opener; unique first-three-words.
- Recorded client-voice-spine briefs splice the seed direction's per-kind slice and the seed persona's voice fields verbatim; no transition-pool strings.
- `partLabelsFor` covers all 15 canonical kinds; the agreement test reads the same map.

Doc surfaces: `prep.md` gains the direction step and gate rerun loop; `quickref.md` gains the precedence line; `repair-paragraphs.md` gains the `part_label_heading` resolution; home/about forbid the self-descriptive opening; all 15 kind files drop order prescriptions while keeping coverage tokens. No `AREA.md` entries required — the index does not list per-skill scripts.

## Fixes

### F1 — `write-satellite-content/SKILL.md` states the prep route has "one blocking gate"

`.claude/skills/write-satellite-content/SKILL.md:112` reads: "The `prep` route has one blocking gate, `chrome-copy-complete` in `verification-gates.json`…". False today: `verification-gates.json` now binds two blocking prep gates (`chrome-copy-complete` and `editorial-direction-complete`). Realistic source: SKILL.md is the skill's own front-matter doc — the prep session and any operator auditing the route read it. Consequence today: a prep session hitting `DIRECTION_MISSING`/`DIRECTION_INVALID` output has no doc basis for that gate or its line format, and the documented gate list misleads anyone checking which scripts block prep. Gap hit: documented behavior changed by the leaf but the describing page was not updated (check-issue doc rule). Repair: extend the sentence to name `editorial-direction-complete` with its script and line format, or generalize to "the blocking gates in verification-gates.json" naming both.

### F2 — a pending `new_article` idea for a kind absent from the sitemap emits `section_intents: []`

Chain, all live code:

1. `UpdateIdea` allows `new_article` with `page_kind: 'blog_post'` (`.claude/workspaces/seo/satellite-network/lib/update-cycle.ts:5`); the cadence proposal type is `page_kind: "article" | "blog_post"` (`write-satellite-publish-cadence/scripts/proposal-inputs.ts:95`), so a cycle can carry a `blog_post` idea for a site whose sitemap has no `blog_post` page.
2. `resolveSiteIdeas` takes `fields.page_kind` from the idea for new pages (`prepare-briefs.ts:453`).
3. `briefJson` emits `section_intents: intentsFor(inputs.direction, fields.page_kind) ?? []` (`prepare-briefs.ts:880`) — `[]` when the direction file lacks the kind.
4. The gate's coverage loop iterates only `sitemap.pages.map(p => p.page_kind)` (`check-editorial-direction.ts`), so a `blog_post` idea introduces a kind the gate never requires.
5. The emitted `[]` passes `page-brief.schema.json` (`section_intents` items only, no `minItems`).

Realistic source: a real update cycle on a real network whose cadence proposals emit a `blog_post` `new_article` for a site with no blog_post sitemap page — a permitted proposal shape. Consequence today: prep writes and emits a schema-valid brief whose `direction.section_intents` is empty, so the blog_post unit's writer receives no ordered intents — the outcome criterion 2 names (the brief carries "its site's section intents for that page kind") and the coverage outcome criterion 1 names (the gate passes only when every affected site's direction covers each page kind it uses; a kind the site is about to write this run is uncovered). The `?? []` masks the uncovered state as an empty contract field instead of refusing or forcing coverage.

The same `?? []` in `verify-network.ts` (`intentsFor(site.direction, kind) ?? []`) inherits the gap for the no-stored-brief repair fallback. No test exercises either path with an idea-introduced kind absent from the sitemap.

Repair direction (seat's choice): extend the covered-kind set the gate checks to include pending `new_article` idea kinds for open-cycle sites (and have prep.md's direction step name idea kinds as coverage inputs), or refuse in `briefJson` when `intentsFor` returns undefined for a non-`dilutor_choice` kind. Either removes the silent `[]`.

## Nits

- N1: `implementation/report.md` Waves table cites pre-rebase SHAs (`f44b7adac`, `b592ffc29`, `37cc75c84`, `936fac1bf`, `f181b61ef`, `50fcf37cd`, `c92db33a9`, `d04d55c81`) that no longer resolve on the rebased branch (landed as `27264cd34`…`a1dbe88d4`). Reproduction: `git show f44b7adac` fails on this branch. Deferred: the report's `refresh` block correctly records prior and new heads, so traceability is preserved through the rebased log; a rebase-aware citation would fix it. Promote if a downstream consumer resolves the cited SHAs.
- N2: `direction-gate.test.ts:333` comment claims "An open site with no pending ideas produces no briefs", which is false under the new `firstBuild` branch (open + no ideas + no `weave-manifest.json` → whole-sitemap units). Comment only, no assertion depends on it. Deferred: correcting the comment has no behavioral value; promote only if a reader treats it as contract.
- N3: `chrome-gate.test.ts` gate-count assertion weakened `toBe(2)` → `toBeGreaterThanOrEqual(2)` where `toBe(3)` would pin the registry. Deferred: the adjacent named-gate assertions (`check-chrome-set.ts`, and the direction gate's own binding case) still fail if either gate is dropped or rebound, so no observable defect escapes today. Promote if a future gate is added or removed without updating the docs-level expectation.

## No other findings

- `firstBuild` addition in `prepare-briefs.ts` (open + no ideas + no manifest → sitemap units): outside D1–D8 but required for criterion 7's real path — a new site arriving via an update cycle with zero pending ideas would otherwise emit no briefs and never be woven. Verified it leaves the idea-driven path untouched (open + ideas → resolution path unchanged).
- `display`/`chrome` repair briefs correctly untouched; `dilutor_choice` omits `direction` by contract and gains voice fields per D4.
- The `section_intents` schema key is `{kind: [ordered strings]}` on the file and a plain `string[]` slice on the brief, matching D1/D3.
- Test-Change trailers: the phase-move guard enforced citation; sampled trailers cite implement-A corrections with reasons, no weakened expectation without a cited source (the chrome count relaxation is N3, not a removed assertion).
- `learnings` claim check: `2026-09-28-seed-fed-blacklist-breaks-replan` — identity ids/pins preserved byte-identical, verified above.
