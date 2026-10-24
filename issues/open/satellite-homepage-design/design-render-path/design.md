# Design: design-render-path

## Binding decisions, verbatim

### Design form (`issues/chart/satellite-homepage-design/forks/design-form.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: it is the only option where the model's freedom matches the operator's words and the 2026-09-23 lock, and it gives the model the whole page body to design. The renderer still owns what must be correct on every site (head, schema, links, menu mechanics), and the contrast, Lighthouse and link checks run on the rendered page as they do now, so correctness is checked on output rather than enforced by limiting the vocabulary.

Rejected: O2 and O3 cap composition at what code can print, which drifts back into a catalog (B's R1), and O2 puts identical block markup on every site. O4 cannot reproduce a design because model output varies.

- D1. Each site's saved design is homepage body HTML plus local CSS plus a versioned manifest, stored with the site's own files and read on every render. The renderer makes no model call.
- D2. Text, links and photos enter the design only through bindings to existing ids (home copy sections, nav and route entries, photo slots, the real contact slug). The renderer resolves and escapes them. A missing or stale binding halts the build naming the binding.
- D3. The renderer keeps ownership of the document head, metadata, schema payloads, menu mechanics, client links and skip links. The design styles header, nav and footer but does not rebuild their behaviour.
- D4. Design HTML uses the semantic surface and text role classes on every text element, so the existing contrast check applies unchanged.
- D5. The design artifact and every file it references join build input freshness through a compatible build-record version.
- D6. Design HTML carries no script. Interactive behaviour stays with the renderer's chrome.

Consultant dissent: none. B's map D3 holds the same recommendation, and B's rebuttal disputed no line of K2.

### Model scope (`issues/chart/satellite-homepage-design/forks/model-scope.md`)

A's pick (autopilot, 2026-10-23): O1, O3, O5.

Reason: O1 keeps one writer and one verification path for all copy, so a headline cannot carry an unchecked claim. O3 gives the model the palette #366 asks for while keeping the one schema that tokens-css and the contrast check already read. O5 gives 14 families plus system stacks, enough for clear difference between ten sites, with no new licence or delivery machinery.

Rejected: O2 duplicates copy verification. O4 leaves the colour unchosen, against the operator's direction. O6 adds licence and delivery work no current need asks for.

Operator correction 2026-10-23: fonts take O6 over O5 (D9). The O5 reason and the O6 rejection above no longer bind; the operator's words make font choice part of the unconstrained design.

- D7. Headline and short display lines are written by a new content-lane route, run at the start of the design phase for each site entering design, into a sidecar file beside the home body (not front matter, so `subroutines/targeted/page-kind-home.md:5` and `:14` stay as they are). It is verified with the content lane's existing proper-noun and claim checks. The h1 binds to the headline, never to the page title. Sites that do not enter design never need the file. (B rebuttal B1)
- D8. The design's palette is written in the satellite tokens schema. For a site with a saved design the build reads it instead of calling the hash generator. Sites without a design keep the hash palette.
- D9. Reopened by the operator correction 2026-10-23 ("they should not have any con constrictions or constraints when it comes to the actual design"): the design may choose any openly licensed font family (for example from Google Fonts or Fontsource). The design step fetches the woff2 files and licence once, saves them with the site's design, and records their source, so render stays offline and reproducible. The 14-family manifest stays for sites without a design. (O6 taken over O5)

Consultant rebuttal: B1 (`../slots/forks-rebuttal-B.md`) showed legacy sites have no way to get a headline without rewriting the home body. A accepted and D7 now runs a bounded display-copy route inside the design phase.
Consultant dissent: none. B allowed either headline owner under copy verification (map D2) and accepted no specific font rule (rebuttal B1 left it open).

### Design step (`issues/chart/satellite-homepage-design/forks/design-step.md`)

Operator answer 2026-10-23 removed the supplied-pick options (O6, O7) and separated satellite work from the client-website design skills. A's pick under autopilot after that correction: O1, O5.

Reason: O1 is the first point where verified copy and the site's photos both exist, and nothing after it re-runs the model. O5 follows the operator's split between satellite work and the client-website blueprints: a satellite design skill has its own loose instructions, changes to the client mockup skill never reach satellites, and satellites never inherit the client site's design process. A's earlier O4 rested on picks sharing the mockup skill's form, and that reason is gone.

Rejected: O4 ties satellites to a client-website skill the operator separated from them.

- D13. A site that already has a saved design skips its unit on re-entry unless the operator names it, a review repair names it (variety-gate D16), or a binding-repair request names it. A build that halts on a broken binding writes that request with the site, the binding and the failed evidence. The design phase's prep reads the requests and, when the missing input is copy or a photo, sends the site to the display-copy route or the photo gate before the design unit. The existing `assignment` repair never edits a saved design. (B rebuttal B3)
- D13a. Acceptance is the existing `network-review-verify` gate passing for the build that rendered the design, recorded in the design manifest with the design's hash. There is no separate candidate state: the saved design renders on build, and publication is already held by the review lanes and `network-human-gate` before any deploy, so an unreviewed design never ships. A site still blocked after its repair bound (cost-budget D24) stays before the human gate, where the operator's existing reject and discard actions apply, and the published site is untouched. (B rebuttal B2)

Excluded here: D10, D11, D12 (owners named in split D26).

Consultant rebuttal: B1, B2, B3 (`../slots/forks-rebuttal-B.md`) accepted into D13 and D13a. B4 lapsed with D12.
Consultant dissent: none. B's map D1 holds the same placement and left the skill choice open.

### Upgrade path (`issues/chart/satellite-homepage-design/forks/upgrade-path.md`)

A's pick (autopilot, 2026-10-23): O1 with O4.

Reason: it keeps the pin meaning intact, adds the design path only where a design exists, and needs no new revision policy, since binding validity is checked by the build and look is checked by the review that already runs.

Rejected: O2 and O3 as recorded at map.

- D18. The design path ships in a fresh renderer version frozen after satellite-renderer-1-10-3 lands. Earlier versions are untouched.
- D19. A site without a saved design renders exactly as on its pinned version. A site enters the design path through `renderer_upgrade` in the same run that first renders its saved design, and acceptance follows design-step D13a.
- D20. Renderer upgrades keep the saved design and palette. A manifest version the renderer cannot read halts before any output is replaced.
- D21. Content changes follow O4: valid bindings re-render, broken bindings halt and write a binding-repair request (design-step D13).
- D22. Proof covers one untouched historical site against its recorded expectation, one migrated site, a mixed-version network, repeat render byte equality for a saved design, and a broken binding halting.

Consultant dissent: none. B's map D5 holds the same recommendation, and rebuttal B3 is applied in O4.

### Cost budget (`issues/chart/satellite-homepage-design/forks/cost-budget.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: cost lands only on first design and on named repairs, and a single repair round bounds spend while a site that still fails goes to a person instead of looping. O3 triples spend and adds a human step the operator did not ask for.

Rejected: O2 has no spend bound. O3 as above.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B7 and B8 in `../slots/leaves-review-B.md`): the run stays on two sites with the approved launches. Site-1 is designed by the model, site-2 first carries a planted look-alike (site-1's design bound to site-2's content, hand-written negative input, no launch), the review should name the pair, site-2 gets the one repair as the second design, and the re-review covers both. This gives one known-unacceptable and one known-acceptable case at size two. The review's judgement at the 10-site target size stays unproven and is reported, narrowed here because the operator allowed one paid test. The run moves to a fifth leaf, `homepage-chain-recording` (split D26 note).

- D25. Operator 2026-10-23: "how much will these tests cost? just do one test". One paid test in total: a single real run on a throwaway two-site network (display copy, network plan, two designs, build, network review), done in `network-variety-review` after the other leaves land. Every other leaf proves its work with recorded fixtures and no paid launch. Charting adds one short `claude -p --model claude-opus-5-5` call to prove the launch command. Estimate at $4/$20 per million input/output tokens (claude-api skill pricing table, cached 2026-10-06): about $3 to $10 for the run, up to about $15 if a repair round runs, and cents for the charting call. Labelled an estimate; no measured case exists.

Excluded here: D23, D24 (owners named in split D26).

Consultant rebuttal: B5 (`../slots/forks-rebuttal-B.md`) accepted into D24.
Consultant dissent: none. B asked what budget should end repairs (map D6) and gave no number.

### Split (`issues/chart/satellite-homepage-design/forks/split.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: each leaf has one owning skill and an independently checkable outcome, and the order follows real input dependencies, not file overlap.

Rejected: O2 too large to review. O3 splits one destination.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B1 and B9 in `../slots/leaves-review-B.md`): a fifth leaf `homepage-chain-recording`, blocked by `network-variety-review`, owns the capture command (proof machinery, so no product leaf builds it for its own proof), the one paid run (D25) and every homepage stage in the satellite fixture spine. The four product leaves prove their code with their own tests on hand-written inputs and claim no spine stage, because one real recording run can only happen after all product code exists. `network-variety-review` keeps D15 to D17 and the D13a acceptance record.

- D26. Epic `satellite-homepage-design` with leaves:
  - `home-display-copy` (D7): content-lane route and sidecar schema. No blocker.
  - `design-render-path` (D1 to D6, D8, D9, D13 request write, D13a manifest field, D18 to D22): new frozen renderer version. Blocked by `satellite-renderer-1-10-3/satellite-renderer-1-10-3` and `home-display-copy`.
  - `homepage-design-route` (D9 font fetch, D10, D11, D13, D14, D23, D24): new satellite homepage design skill, network plan, blueprint phase. Blocked by `design-render-path`.
  - `network-variety-review` (D15 to D17, D13a acceptance record, D25 first two-homepage proof): rendered-review network unit. Blocked by `homepage-design-route`.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B1 and B9 in `../slots/leaves-review-B.md`): a fifth leaf `homepage-chain-recording`, blocked by `network-variety-review`, owns the capture command (proof machinery, so no product leaf builds it for its own proof), the one paid run (D25) and every homepage stage in the satellite fixture spine. The four product leaves prove their code with their own tests on hand-written inputs and claim no spine stage, because one real recording run can only happen after all product code exists. `network-variety-review` keeps D15 to D17 and the D13a acceptance record.

Consultant dissent: none recorded.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- D7 here is the consumer side only: the h1 binds to the sidecar headline. D9 here is delivery of saved fonts only. Fetching belongs to homepage-design-route. D13 here is writing the binding-repair request only. D13a here is the hash acceptance is recorded against, and keeping acceptance out of freshness. network-variety-review writes acceptance. (A,B)
- Machinery: the real render runner `dev-render-satellite/test/render-fixture-run.ts` and its flags (`--upgrade`, `--pin-version`, `--rerender`, `--two-version-upgrade`) and `record-expectations.ts` already exist. Criterion 8 extends their cases through that runner, which the criterion itself does not name (B11). If a case needs a new runner mode that orchestrates cases, that is machinery and the plan stops for a prerequisite. (A,B)
- Recorded-output rule: no model stage runs and no spine stage is placed here. The test design and sidecar are hand-written boundary inputs, never labelled as recordings. Broken-binding, script and unreadable-manifest designs are hand-written negative inputs. The real S4 stage runs in homepage-chain-recording. (A,B)
- Historical case (D22): compared to its recorded expectation, never to a fresh render of the old code.
- Repeat byte equality is a property test across two renders of one saved design.

## Chain spine

Spine: `bun run test:satellite-fixture-network` (`.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, run inside the repo's full verify). New steps follow the fixture README's D17 swap rule (`test/fixture-network/README.md`). One leaf, `homepage-chain-recording`, places every homepage stage, because the one real recording run (cost-budget D25) can only happen after all product code exists. The four product leaves prove their code with their own tests on hand-written inputs and claim no spine stage. Their code is each stage's writer or consumer, and homepage-chain-recording is the stage owner that puts every stage in the spine. (A; B dissents in final check B1: B reads each writer leaf as a stage owner needing its own spine criterion. A holds that one real recording cannot precede the code it records, and no leaf's completion waits on a later leaf.)

| Stage | Step | Kind | Writer code (leaf) | Real consumer code (leaf) | Stage owner, in spine |
| --- | --- | --- | --- | --- | --- |
| S1 | per-site-display-copy | model | display-copy route (home-display-copy) | sidecar verification (home-display-copy), h1 binding (design-render-path) | recorded, homepage-chain-recording |
| S2 | network-design-plan | model | network-plan route (homepage-design-route) | plan validation (homepage-design-route) | recorded, homepage-chain-recording |
| S3 | per-site-homepage-design | model | design unit (homepage-design-route), plus the planted site-2 look-alike (site-1's composition with a distinct palette) as hand-written negative input | design checks and render (design-render-path) | recorded, homepage-chain-recording |
| S4 | per-site-homepage-render | script | renderer 1.11.0 (design-render-path) | capture and review (network-variety-review) | real, homepage-chain-recording |
| S5 | network-variety-review | model | homepage-variety unit (network-variety-review), replayed in order: the negative review over the planted pair, then the re-review over the rebuilt and recaptured repair | network-review-verify (network-variety-review): repair request, then acceptance | recorded, homepage-chain-recording |

Rule owners where writer and checker sit in different leaves:
- The design's functional rules (binding kinds, no script, renderer-owned head and chrome, semantic classes) are owned by design-render-path. homepage-design-route's instructions state them from design-render-path's rule definition, with a drift check.
- The design hash is owned by design-render-path, and network-variety-review imports it.
- The display-copy rule and the look-alike finding schema each sit in one leaf.

## Leaf architecture

Owned surfaces:
- `dev-render-satellite/scripts/render-sites.ts` `RENDERER_VERSION` (now `"1.10.2"`, 1.10.3 after the prerequisite) moves to `"1.11.0"`. `freeze-renderer.ts` freezes `renderers/1.11.0/`. Earlier folders stay byte-identical (D18).
- Saved design folder `sites/<site>/05-design-system/homepage-design/`, holding these files:
  - `manifest.json`: `manifest_version` (1), `revision` (integer from 1), `direction` (string), `palette` in the satellite tokens schema, and `fonts[]`. Each font entry has `family`, `source` ("fontsource"), `version`, `licence`, `licence_path`, and `files[]` of `{path, sha256}`. It also has `repairs_used` (0 or 1 at this revision) and `acceptance` (null or `{design_sha256, review_record, build_id}`). (A,B)
  - `home.html` (body fragment) and `home.css`.
  - `fonts/<family>/*.woff2` and `fonts/<family>/LICENSE`.
  - `binding-repair.json` when a build halts.
  - Open for the plan: the manifest schema module's location. Every consumer imports it, and the manifest is parsed once at the boundary.
- Design hash, one exported function: render-affecting manifest fields (`manifest_version`, `direction`, `palette`, `fonts`), `home.html`, `home.css`, saved font and licence files, and `04-content/home-display.json`. Excluded: `revision`, `repairs_used`, `acceptance`, `binding-repair.json`. It joins `INPUT_HASH_KEYS` in `_shared/libraries/build-record.ts` through a compatible schema version (records without it still read, D5). Freshness compares recorded hashes to current bytes (`build-record.ts:158`) and deploy refuses changed inputs (`dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:64`), so excluding control fields keeps an accepted build fresh. network-variety-review and deploy import this function. (A,B)
- Binding kinds, split by how they render (A,B):
  - Block bindings: `copy.<block-id>` for every home body block, including the unheaded opening, with ids from the existing parser's block grouping (`scripts/render-page.ts:130`, `:139`, `:142`, where pre-h2 blocks have a null section today). Rendered through the existing Markdown renderer, so links and structure stay. The opening is required by `write-satellite-content/subroutines/targeted/page-kind-home.md:20`.
  - Scalar and attribute bindings: `display.headline`, `display.line.<n>`, `nav.<route-id>`, `route.<slug>`, `photo.<slot-id>`, `contact`. Escaped for their context (text, `href`, `src`, `alt`).
  - Open for the plan: the literal placeholder syntax. It is published as the rule definition homepage-design-route's instructions read.
- Render path in `scripts/render-page.ts`: for the home page of a designed site, `renderPage` emits the design body instead of `heroModule` and `contentModule` output, keeping `headerModule`, `footerModule`, `siteMenu`, `jsonLdBlock`, skip links and head (D3). `heroModule` serves every page, so inner pages keep it unchanged.
- Palette in `scripts/site-dist.ts`: where it calls `generateSatelliteTokens` and writes `05-design-system/tokens.yaml`, a designed site writes the manifest palette instead (D8). `tokens-css.ts` contrast halt still runs on it.
- Fonts in `site-dist.ts` font copy (`:795`, `:803`, `:905`): a designed site copies its saved files and licence for the homepage and keeps delivering the profile faces its inner pages use (`templates/styles.ts:128`, `:145`). Homepage font and style overrides are scoped to the homepage (D9). (A,B)
- Checks: binding resolution (D2), no script (D6), unreadable manifest version (D20). All three halt before the dist directory is cleared (`site-dist.ts:882` clears it before writing).
- Profile check in `test-audit-satellite-network/scripts/verify-rendered-review.ts`: `measuredProfileFailures` derives fonts, spacing and radius from the drawn profile (`:300`), visits every default capture (`:329`) and throws `RENDERED_PROFILE_DEFECT` (`:357`), called at `:715`. For a designed homepage the expectation comes from the saved design. Inner pages and historical sites keep the drawn profile. This leaf owns that change so a designed site passes the existing review path once it lands. (A,B)

State changes and consumers:
- `tokens.yaml` source changes for designed sites. Consumers are `tokens-css.ts` (contrast halt, unchanged) and `test-audit-satellite-network/scripts/audit-core.ts`, where `design_system_slug` is the token input hash used by network-design-system-uniqueness. The decision is to keep both unchanged (variety-gate D17).
- Build record gains a key. The consumer `render-sites.ts` `resolveRendererVersion` reads the prior record's version (upgrade intent, prior record, current). The decision: designed sites enter `1.11.0` only through `renderer_upgrade` (D19).
- Variant assignments: `scripts/variant-assignment.ts` halts on version mismatch and assigns a hero variant per site. Open for the plan: how the mismatch halt treats a site moving to `1.11.0`. A designed site still needs its hero assignment, since `heroModule` serves inner pages.

Exclusions:
- Writing designs, fetching fonts, and the blueprint phase belong to homepage-design-route.
- Acceptance writes and the review unit belong to network-variety-review.
- The sidecar route belongs to home-display-copy.
- The spine stage belongs to homepage-chain-recording. (A,B)
- Inner-page design is off route.
