# Sameness Contracts — Blind Fork Notes (Seat D)

Date: `2026-11-02`
Consultant: Seat D

---

## Code Facts Established First (per `notes-brief-D.md`)

1. **Code (beyond template prose) that depends on fixed part names (`required_sections`, `optional_sections`, `PART_LABELS`) and `body_link_host` / `[[BODY_LINK_HOST]]`**:
   - `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts:5-118`: defines `PART_LABELS: Record<CanonicalPageKind, PageKindParts>` and `partLabelsFor(kind)`, hardcoding the `required` and `optional` section label arrays for all 15 canonical page kinds.
   - `.claude/skills/write-satellite-content/scripts/assemble-page.ts:247-255,399-407`: `normalizeLabel(text)` and the heading loop call `partLabelsFor(brief.page_kind)` and emit `ASSEMBLY_FINDING paragraphs <slug> paragraph-0 part_label_heading: <heading.text> at body line <heading.line>` when any `##`–`######` heading in the body matches a normalized label in `[...partLabels.required, ...partLabels.optional]`. **No code in `assemble-page.ts` or `verify-network.ts` checks that the required sections are present in the body; `PART_LABELS` is used at runtime solely as a blocklist of forbidden placeholder headings.**
   - `.claude/skills/write-satellite-content/test/direction-instructions.test.ts:10-35,97-106`:
     - `REQUIRED_TOKENS = ['required_sections', 'dilutor_link_count', '[[BODY_LINK_HOST]]']` (line 34) asserts that every `subroutines/targeted/page-kind-<kind>.md` file contains the literal substring `'required_sections'` and `'[[BODY_LINK_HOST]]'`.
     - Test `'the part-label list the docs read is the one assembly enforces'` (lines 97–106) asserts that for every `kind` in `PART_LABELS`, `page-kind-<kind>.md` contains the literal backticked token `` `<label>` `` for every label in `[...labels.required, ...labels.optional]`.
   - `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts:108-110,135-174,183-218` and `.claude/skills/write-satellite-content/test/fixtures/page-kind-anatomies.example.json`: the test fixture stores `required_sections`, `optional_sections`, and `body_link_host` per page kind; the test asserts `contact` and `thank_you` section lists and checks `if (anatomy.page_kinds[kind].body_link_host !== null) assert.equal(subroutine.includes("[[BODY_LINK_HOST]]"), true, kind)`.
   - `.claude/skills/write-review-copy/subroutines/lanes/satellite.md:11`: instructs the post-render copy-review agent: `"Page job: .claude/skills/write-satellite-content/subroutines/targeted/page-kind-<page_kind>.md, with page_kind from the page brief. A required_sections entry the body lacks is a brief miss: restore it as its own section."`
   - `.claude/hooks/tests/client-voice-spine.test.ts:1630-1655` (`test('(e-untouched) the untouched capture now refuses part-label headings at real assembly')`): runs `assemble-page.ts` on the untouched 2026-10-23 capture (`original/bodies/{about,home}.body.md`, which carry `## Who writes it`, `## What it covers`, `## How it researches`, `## What it stands for`, `## The community connection`) and asserts exit code `1` with `part_label_heading`.
   - **`body_link_host` vs `[[BODY_LINK_HOST]]`**: Neither `.claude/skills/write-satellite-content/data/page-brief.schema.json` nor `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` puts `required_sections`, `optional_sections`, or `body_link_host` into page briefs. At runtime, `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:9,163-193` (`BODY_LINK_SENTINEL`, `injectClientLink`) and `assemble-page.ts:508-539` check only the sentinel `[[BODY_LINK_HOST]]` (at most 1 occurrence; replaced with `[anchor](url)` when `brief.client_link?.position === 'body'`), **never** which section (`who writes it` vs `the community connection` vs `the conclusion`) hosts it — **except** on `topn_list` when `slug === brief.planned_topn_slug`, where `assemble-page.ts:529-539` (`ranked_list_section_missing`, `ranked_list_first_item_not_client`) and `content-weaver-contract.ts:1057-1075` (`assertPageLinks` -> `CLIENT_LINK_MISPLACED`) require the client link to sit in rank item 1 under a `## ... ranked list` heading.

2. **Why `cross_site_heading_repeat` did not fire on the `dr-v-wellness` network (`521ffe4af255d660e1ca9433c5cdc40d8f7f15d6`)**:
   - Commit `0c971d4f987447ff52d708cb8fc741f7cf96682c` (`feat(archetype-copy-rules): deterministic cross-site heading floor`, `2026-10-29 20:48:06 +0100`, released in `083f4c5a`, which is an ancestor of `521ffe4af255d660e1ca9433c5cdc40d8f7f15d6`) added `headingRepeatFindings` (`cross_site_heading_repeat`, `MIN_HEADING_REPEAT_WORDS = 1`) to `.claude/skills/write-satellite-content/scripts/verify-network.ts:986-1028,2431`.
   - `headingRepeatFindings` runs unconditionally on every `verify-network.ts` invocation across all `affectedSites` (`verify-network.ts:1312-1320,2431`), and `normalizeProse("Pages in this hub")` is `"pages in this hub"` (4 words >= 1), which `headingRepeatFindings` flags whenever 2+ sites carry it (`siteMap.size >= 2`).
   - However, in `.claude/workspaces/seo/blueprints/satellite-network-v2.md:49-89`, `verify-network.ts` runs **only** in the `content-verify` phase. Later phases (`network-photo-gate -> network-homepage-design -> network-build -> review-prep -> network-rendered-review -> network-review-verify -> network-human-gate`) never invoke `verify-network.ts`; `network-review-verify` invokes `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`.
   - On `dr-v-wellness-2026-q4` (planned `2026-10-19`), `content-verify` (including repair rounds r10/r11) completed **before** the consumer repo updated to `083f4c5a`/`521ffe4a` (under the pre-`0c971d4f98` code where `collectPageCopy` at `verify-network.ts:1291` placed `...headings` into `exemptNorms` and had no `headingRepeatFindings`). When the consumer repo later updated to `521ffe4a`, the network had already passed `content-verify` and only ran `network-review-verify`. Furthermore, `write-review-copy` runs during `network-rendered-review` (after `content-verify`) and edits `04-content/pages/*.md` without `verify-network.ts` ever running again.

3. **Whether any committed writer recording or test pins the page-kind template text so a template edit needs a paid re-recording**:
   - **No test pins `transcript.jsonl` to the full text of `page-kind-*.md`.** In `.claude/hooks/tests/client-voice-spine.test.ts:1603-1624` (`test('(f) injected page-kind subroutines match unit types and recorded bodies carry no h1')`), the test asserts only `expect(transcriptText, 'unit_type ' + unitType).toContain('## Subroutine: targeted/page-kind-' + unitType)` — checking the subroutine header line, not the body of `page-kind-*.md`.
   - In `.claude/hooks/tests/client-voice-spine.test.ts:1663-1701` (`test('(e-compat) assemble-page and verify-network pass on the recorded bodies with no findings')`), `assemble-page.ts` and `verify-network.ts` run against the recorded `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/{about,home}.body.md`. As long as we **remove** template mandates from `page-kind-*.md` (while keeping `PART_LABELS` in `page-kind-parts.ts` as the heading blocklist for `(e-untouched)` at lines 1630–1655) rather than adding a new deterministic refusal that rejects `recording/bodies/home.body.md`, all spine tests pass with **zero** re-recordings.
   - Under the locks in `issues/chart/satellite-page-structure/forks/writer-recordings.md` (`Taken`) and `issues/chart/fixture-clock/forks/split.md` (`Taken`), recorded model outputs in `recording/` are never hand-edited; a paid re-recording is needed **only** if we either add a deterministic body check that fails on `recording/bodies/home.body.md` (which contains `## Who writes this site` and places `[[BODY_LINK_HOST]]` in the author self-bio paragraph) or want the committed stage-4 recording fixture refreshed to showcase the new `home`/`about` template behavior.

4. **Every consumer that assumes the client is `ranking.order[0]` (or rank item 1)**:
   - `.claude/skills/arch-discover-providers/scripts/build-providers.ts`:
     - `validateProviders` (lines 232–234, 261–264): throws `PROVIDERS_SCHEMA_INVALID` if `order[0] !== file.client.name` or `sorted[0]?.provider !== file.client.name || sorted[1]?.value === clientEntry.value`.
     - `rankGeography` (lines 342–348): throws `CLIENT_NOT_RANKABLE` if `sorted[0]?.name !== clientName || sorted[1]?.google_rating?.value === clientRating.value`.
     - `rankWithOverride` (lines 401–407): throws `CLIENT_NOT_RANKABLE` if `sorted[0]?.provider !== clientName || sorted[1]?.value === clientEntry.value`.
   - `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`:
     - `loadProviderOrder` (lines 1011–1013, 1031–1034): throws `PROVIDERS_SCHEMA_INVALID` if `order[0] !== clientName` or `sorted[0]?.provider !== clientName || sorted[1]?.value === clientEntry.value`.
     - `buildPages` (lines 1185, 1241): selects `provider_review` subjects via `providerOrder.slice(0, count)` (which implicitly relied on `providerOrder[0] === clientName` to guarantee the client always gets a `provider_review` page when `count < providerOrder.length`) and sets `providers: providerOrder` on every `topn_list` page.
   - `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`:
     - `validateDossierGeography` (lines 570–572, 588–591): throws `PROVIDERS_SCHEMA_INVALID` if `order[0] !== clientName` or `orderedValues[0]` is not strictly best.
     - `assertPageLinks` (lines 1057–1075): on `plannedTopnPage`, allows `link.target === opts.clientUrl` only when `item === 1`, throwing `CLIENT_LINK_MISPLACED: rank item ${item}` for any `item !== 1`.
   - `.claude/skills/_shared/libraries/ranked-list.ts:16-28` (`firstRankedListItem`), `.claude/skills/write-satellite-content/scripts/assemble-page.ts:529-539`, `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts:135` (`evaluateClientLinkPlan`), and `.claude/skills/_shared/scripts/check-site-design.ts:242` (`SITE_PACKAGE_CLIENT_LINK` calling `evaluateClientLinkPlan`):
     - `firstRankedListItem(root)` returns only the first `<li>` (`items[0]`) of the `<ol>` under the `h2` matching `isRankedListHeading`.
     - `assemble-page.ts:530-538` emits `ranked_list_first_item_not_client` unless the client anchor is inside `firstRankedListItem`.
     - `link-payload-core.ts:135` emits `position_mismatch` on a `rank` site's `rank_topn_slug` route unless the client anchor is a descendant of `firstRankedListItem(root)`.
   - Subroutine instructions & tests:
     - `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md:36,40,56` (`"the client is order[0] ... emit [[BODY_LINK_HOST]] as the first numbered entry"`, `"item 1 links only to the planned client URL"`).
     - `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-provider_review.md:235` (`"For the client page, state ranking.label, its direction, and the client's evidence value as the reason for first place."`).
     - `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md:26` (`rank_item_link_forbidden`, `client_link_misplaced`, `ranked_list_first_item_not_client`).
     - `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md:38` (`"inside the first <li> of the numbered ranked-list section"`).

5. **Whether `chrome.json` `footer_line` is bound or audited anywhere**:
   - **Audited and schema-required in the content lane**: `.claude/skills/write-satellite-content/data/chrome.schema.json:13,67` and `.claude/skills/_shared/libraries/chrome-copy.ts:20,218,240` require `footer_line` to be a non-blank string; `.claude/skills/write-satellite-content/scripts/verify-network.ts:814-860` (`checkChrome`, `chromeRepeatFindings`) and `dedupe-chrome.ts` audit `footer_line` across sites for 4-word repeats (`chrome_copy_invalid`, `chrome_copy_repeat`).
   - **Bound in legacy pooled renderers (`<= 1.11.0`), NEVER bound in the site-design package renderer (`>= 1.12.0`)**:
     - Legacy pooled renderers (`.claude/skills/dev-render-satellite/renderers/1.8.1` through `1.11.0`) rendered `ctx.chrome.footerLine` (`loaded.chrome.footer_line`) into `<footer>`.
     - In `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:200-233,474-511,537-561,706-710` (used by all package-rendered sites `>= 1.12.0`, including `1.13.5` on `dr-v-wellness`), `loaded.chrome` is read **only** for `not_found`, `nav_routes` + `nav_labels`, and `menu_label`. `loaded.chrome.footer_line` is completely ignored, and `.claude/skills/_shared/libraries/site-design.ts:64` (`PAGE_KIND_BINDINGS.chrome`) defines no `{{footer_line}}` binding (`text: ['site.name', 'page.title']`, `html: ['body', 'logo', 'nav', 'nav_links', 'client_link']`). Instead, `design-satellite-homepage` authors static footer HTML directly into `05-design-system/site-design/chrome.html`.

---

## Fork 1: `writer-skeleton` (#526, #528, #530)

### Question 1 — `page-kind-*.md` section contract

1. **Pick ( with reason and cost )**:
   - **Pick**: **(b)** Delete `required_sections`, `optional_sections`, and the fixed `"Cover these parts"` bullet lists from all 15 `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md` files so `direction.section_intents` is the sole section plan, while keeping only genuine structural invariants per page kind (`topn_list` numbered `<ol>` under a `## ... ranked list` heading + methodology note; `comparison` Markdown table + methodology note; `topic_hub`/`topic_cluster` linking each `children[]` entry once; `contact`/`thank_you` prose-only/no-delivery-claim rules). Keep `PART_LABELS` in `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts` solely as the banned placeholder-heading blocklist in `assemble-page.ts:399-407`, decouple `.claude/skills/write-satellite-content/test/direction-instructions.test.ts:34,97-106` from requiring `page-kind-*.md` to print `required_sections` or every `PART_LABELS` string, and delete the sentence in `.claude/skills/write-review-copy/subroutines/lanes/satellite.md:11` (`"A required_sections entry the body lacks is a brief miss: restore it as its own section."`).
   - **Reason**: The sameness across all 6 sites in #526, #528, and #530 is caused by two contradictory section-planning systems in the same prompt: `direction.section_intents` (drawn per site in `editorial-direction.ts` to vary structure) vs `required_sections` + `"Cover these parts"` (which hardcodes the exact same 4–6 parts on every site, e.g. `who writes it`, `what it covers`, `how it researches`, `what it stands for`, `the community connection`). Worse, `write-review-copy/subroutines/lanes/satellite.md:11` explicitly commands the post-render copy reviewer to re-insert any `required_sections` part the writer omitted! Deleting `required_sections` / `optional_sections` / `"Cover these parts"` from `page-kind-*.md` and `satellite.md` removes the redundant mandate instead of layering patches on top of it.
   - **Cost**: Updating 15 `page-kind-*.md` templates, 1 line in `write-review-copy/subroutines/lanes/satellite.md`, and 2 test files (`direction-instructions.test.ts`, `content-weaver-contract.test.ts`).

2. **Rejected options**:
   - **Reject (a)** (*Keep `required_sections` as coverage duties; forbid turning them into a section-by-section skeleton*): `page-kind-*.md` **already** contains that exact sentence (`"direction.section_intents steers the section plan; part labels name coverage duties, never headings. When inputs disagree, direction wins over editorial_identity"`, added in `archetype-templates`), and it failed in production on all 6 `dr-v-wellness` sites because enumerating 5 named required parts with per-part instructions (`"(heading plus prose): ..."`) and enforcing them in `write-review-copy/subroutines/lanes/satellite.md:11` still steers the LLM into a 1:1 section skeleton.
   - **Reject (c)** (*Move section structure into `editorial-direction.ts` per site and page kind*): `editorial-direction.ts:31,148-159` and `subroutines/phases/prep.md:49-85` **already** generate per-site, per-page-kind `direction.section_intents: Record<PageKind, string[]>` and splice them into every page brief (`prepare-briefs.ts:435-445`). Building a second mechanism in `editorial-direction.ts` duplicates what already exists; `direction.section_intents` only needs `required_sections` out of its way.

3. **Evidence**:
   - `[T1]` `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md:8-31` and `page-kind-about.md:8-34` (`2026-11-02`): both already state `"direction.section_intents steers the section plan; part labels name coverage duties, never headings"` right below `"Cover these parts: ... who writes it (heading plus prose) ... what it covers (heading plus prose) ... how it researches (heading plus prose) ... what it stands for (heading plus prose)"`, proving option (a) is already the status quo that produced #526 and #528.
   - `[T1]` `.claude/skills/write-review-copy/subroutines/lanes/satellite.md:11` (`2026-11-02`): `"A required_sections entry the body lacks is a brief miss: restore it as its own section."` — directly forces 1:1 sections for every `required_sections` entry during `network-rendered-review`.
   - `[T1]` `.claude/skills/write-satellite-content/scripts/assemble-page.ts:399-407` and `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts:20-118` (`2026-11-02`): `partLabelsFor(brief.page_kind)` is used at runtime only to reject headings matching `PART_LABELS` (`part_label_heading`), never to verify section presence.
   - `[T1]` `.claude/skills/write-satellite-content/test/direction-instructions.test.ts:34,97-106` (`2026-11-02`): pins `'required_sections'` and backticked `PART_LABELS` tokens inside `page-kind-*.md`.

4. **Pitfalls and what removes each**:
   - **Pitfall 1**: Deleting `PART_LABELS` from `page-kind-parts.ts` would break `.claude/hooks/tests/client-voice-spine.test.ts:1630-1655` (`(e-untouched)`) and allow lazy writers to emit `## Who writes it` or `## The verdict`.
     - *What removes it*: Keep `PART_LABELS` in `page-kind-parts.ts` as the blocklist of forbidden template-label headings in `assemble-page.ts`, and only remove the test assertion in `direction-instructions.test.ts:97-106` that forces `page-kind-*.md` to print every blocklisted phrase.
   - **Pitfall 2**: Leaving `write-review-copy/subroutines/lanes/satellite.md:11` untouched would leave copy-review looking for `required_sections` in `page-kind-*.md`.
     - *What removes it*: Replace `required_sections` in `satellite.md:11` with `direction.section_intents` from the page brief.

5. **Questions the fork does not ask**:
   - Does `write-review-copy/subroutines/lanes/satellite.md:11` re-enforce `required_sections` during `network-rendered-review` even if the initial writer varied the sections? (Yes — `satellite.md:11` explicitly instructs the copy reviewer to restore any missing `required_sections` entry as its own section.)

---

### Question 2 — `home` and `about` editorial-identity use

1. **Pick ( with reason and cost )**:
   - **Pick**: **(b)** Use `editorial_identity` (`site_reason`, `topic_focus`, `research_method`, `voice`) on `home` as **voice and lens steering** while `home` covers the site's subject/industry for the reader and points into the site's coverage; confine author/site provenance to `about` (written in the site's own structure from `direction.section_intents` without a fixed 4-part creed); and **remove `body_link_host` section-pinning** so `[[BODY_LINK_HOST]]` on `home` (and other non-ranked body-link pages) may sit in whatever body paragraph naturally fits the planned client anchor and topic.
   - **Reason**: Right now `page-kind-home.md:8-30` and `page-kind-about.md:8-33` have the exact same 4 required parts (`who writes it`, `what it covers`, `how it researches`, `what it stands for`) and both splice `editorial_identity` with identical instructions, turning every homepage into a second About page (#526, #528). Worse, `page-kind-home.md:10,27` pins `body_link_host: who writes it` (`"Emit [[BODY_LINK_HOST]] in the author paragraph only when the brief carries client_link"`), which forces the writer to write a self-referential author bio paragraph on the homepage just to host `[[BODY_LINK_HOST]]`! In runtime code (`content-weaver-contract.ts:163-193`, `assemble-page.ts:508-539`), `body_link_host` is not read or enforced anywhere (only `[[BODY_LINK_HOST]]` sentinel count 0/1 is checked, plus rank item `k` on `topn_list`). Dropping `body_link_host` section-pinning lets `home` be 100% reader- and subject-focused while hosting `[[BODY_LINK_HOST]]` naturally in topical prose.
   - **Cost**: Editing `page-kind-home.md`, `page-kind-about.md` (and removing `body_link_host` section-pinning across non-ranked `page-kind-*.md`), plus updating `content-weaver-contract.test.ts:108-110,151-153` and `fixtures/page-kind-anatomies.example.json`.

2. **Rejected options**:
   - **Reject (a)** (*Keep `editorial_identity` on both `home` and `about` as the subject of all four parts, relying on `direction.section_intents` to vary section count*): If `home` is still told to explain `site_reason`, `topic_focus`, and `research_method` as its content subject and to place `[[BODY_LINK_HOST]]` in the author paragraph, every homepage remains an editorial manifesto about itself instead of a homepage about the reader's topic (#528).
   - **Reject (c)** (*Strip `editorial_identity` from `prepare-briefs.ts` on `home` briefs*): `prepare-briefs.ts:429` puts `editorial_identity` on every brief so the writer knows the site's voice (`editorial_identity.voice`) and topical angle (`topic_focus`). Stripping it from the brief removes voice steering; the bug is in `page-kind-home.md` turning `editorial_identity` metadata into self-referential homepage sections.

3. **Evidence**:
   - `[T1]` `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md:8-29` (`2026-11-02`): mandates `required_sections: the hero, who writes it, what it covers, how it researches, what it stands for`, `body_link_host: who writes it`, and `"Emit [[BODY_LINK_HOST]] in the author paragraph"`.
   - `[T1]` `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/home.body.md:9-13` (`2026-11-02`): shows the direct consequence in recorded model output: `"## Who writes this site\n\nMara Ellison writes every page on Peptide Verify... When you start your own list of clinicians to ask, [[BODY_LINK_HOST]] is one name you could look into."`
   - `[T1]` `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:163-193` and `.claude/skills/write-satellite-content/scripts/assemble-page.ts:508-539` (`2026-11-02`): `injectClientLink` replaces `[[BODY_LINK_HOST]]` anywhere in `sessionBody` without checking which section contains it.
   - `[T1]` `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:276,429` and `.claude/skills/write-satellite-content/data/page-brief.schema.json:74-86,184` (`2026-11-02`): page briefs do not carry a `body_link_host` field at all.

4. **Pitfalls and what removes each**:
   - **Pitfall 1**: `subroutines/phases/prep.md:62` currently illustrates `direction.section_intents` with an example `home` intent list that says `"open on a concrete claim, place the author in the work, close on scope"`. If `prep.md` keeps telling the direction generator to "place the author in the work" on `home`, `direction.section_intents.home` will re-introduce self-description on `home`!
     - *What removes it*: Update the example on `.claude/skills/write-satellite-content/subroutines/phases/prep.md:62` (and `prep.md:54-69`) so `home` section intents focus on the reader's topic, problem, and site coverage rather than placing the author/methodology on the homepage.
   - **Pitfall 2**: `content-weaver-contract.test.ts:151-153` checks `anatomy.page_kinds[kind].body_link_host !== null` against `page-kind-anatomies.example.json`.
     - *What removes it*: Replace `body_link_host` in `page-kind-anatomies.example.json` / `content-weaver-contract.test.ts` with a boolean `allows_body_client_link` (true for all kinds except `contact`, `thank_you`, `topic_hub`, `topic_cluster`, `geo_cluster`).

5. **Questions the fork does not ask**:
   - Does `.claude/skills/write-satellite-content/subroutines/phases/prep.md:62` also steer `direction.section_intents.home` toward author self-description (`"place the author in the work"`)? (Yes — `prep.md:62` must be updated alongside `page-kind-home.md` so the direction generator does not re-create the same self-bio section intent on `home`.)

---

### Question 3 — Topic-hub child link placement

1. **Pick ( with reason and cost )**:
   - **Pick**: **(a)** Require each `children[]` entry (`[title](url)`) on `topic_hub` (and `topic_cluster`) to be linked once **woven into body prose** where its subtopic is discussed, deleting `the child list` / `the question list` section requirement from `page-kind-topic_hub.md` and `page-kind-topic_cluster.md`.
   - **Reason**: In `.claude/skills/write-satellite-content/scripts/verify-network.ts:956-979` (`checkTopicHubLinks`), the deterministic check calls `bodyLinks(page.body)` across the entire page body and verifies only that each `child.url` appears with `foldAnchor(link.anchor_text) === foldAnchor(child.title)`. No validator requires a dedicated link-list section! The only reason every `dr-v-wellness` site emitted a `"Pages in this hub"` / `"Articles in this section"` link dump at the bottom of `topic_hub` (#530) is that `page-kind-topic_hub.md:8,24` mandated `required_sections: the hub opening, the child list, the pillars summary` and `"the child list (heading plus prose): list the brief's children[], one [title](url) Markdown link each"`. Weaving the child links into topical sections satisfies `checkTopicHubLinks` without any code change and eliminates the directory-dump section across sites.
   - **Cost**: Editing `page-kind-topic_hub.md` (and `page-kind-topic_cluster.md`) prose only; zero validator changes required.

2. **Rejected options**:
   - **Reject (b)** (*Keep a child-link section, varied by `direction.section_intents`*): A dedicated section whose only job is listing `[title](url)` links for every child page is structurally a sitemap dump regardless of what the heading is named, and across 6+ sites its heading inevitably clusters around `"Pages in this hub"` / `"Articles in this section"` / `"Guides in this hub"` (#530).
   - **Reject (c)** (*Move child links out of Markdown body into the design template's `{{{items}}}` binding*): In `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:449-468`, `packageItemsHtml` does **not** read `sitemap.json` `children[]`; it extracts `<ol>`/`<ul>` elements from the rendered Markdown body when a template binds `{{{items}}}` (and if a `topic_hub` template does not bind `{{{items}}}` or the body has no `<ol>`/`<ul>`, `{{{body}}}` renders the prose links directly). Moving `children[]` out of the Markdown body would break `verify-network.ts:956-979` (`checkTopicHubLinks`, `hub_child_link_missing`) and `assemble-page.ts`'s `repair-links.md` contract (`hub_child_link_missing`).

3. **Evidence**:
   - `[T1]` `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topic_hub.md:8,24,33` (`2026-11-02`): mandates `required_sections: the hub opening, the child list, the pillars summary` and `"Every children[] entry is linked in the child list"`.
   - `[T1]` `.claude/skills/write-satellite-content/scripts/verify-network.ts:956-979` (`checkTopicHubLinks`) (`2026-11-02`): checks `bodyLinks(page.body)` over the full Markdown body (`link.target_url === child.url && foldAnchor(link.anchor_text) === foldAnchor(child.title)`), with zero requirement that links sit in a list or under a dedicated heading.
   - `[T1]` `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:449-468,524-534` (`packageItemsHtml`, `renderPageFromPackage`) (`2026-11-02`): `{{{items}}}` is an optional HTML binding (unlike `{{{body}}}`, `checkPackageRender` at `site-design.ts:709-725` never requires `{{{items}}}` in `templates/topic_hub.html`) and simply extracts `<ul>`/`<ol>` from the Markdown body if present.

4. **Pitfalls and what removes each**:
   - **Pitfall 1**: Writers paraphrasing `child.title` when weaving the link into a sentence would trigger `hub_child_link_missing` in `verify-network.ts:970-976`, because `checkTopicHubLinks` checks `foldAnchor(link.anchor_text) === foldAnchor(child.title)`.
     - *What removes it*: Keep the explicit instruction in `page-kind-topic_hub.md` and `page-kind-topic_cluster.md` that each `children[]` entry's `url` must be linked once in body prose **anchored on its exact `title`** (`[title](url)`), or relax `checkTopicHubLinks` to check `link.target_url === child.url` with a non-empty, non-URL anchor if natural phrasing is preferred. (Even with exact `[title](url)` anchors, weaving each link into the paragraph that introduces that subtopic eliminates the directory-list section and heading.)

5. **Questions the fork does not ask**:
   - Should `checkTopicHubLinks` in `verify-network.ts:970-972` continue to require the anchor text to equal `foldAnchor(child.title)`, or allow natural anchor phrasing as long as every `child.url` is linked once? (Relaxing `foldAnchor(link.anchor_text) === foldAnchor(child.title)` to any non-empty non-URL anchor targeting `child.url` makes prose-woven child links read much more naturally.)

---

### Question 4 — `cross_site_heading_repeat` floor vs `dr-v-wellness` (#530)

1. **Pick ( with reason and cost )**:
   - **Pick**: **(a)** Keep the existing deterministic 1-word normalized `cross_site_heading_repeat` floor in `.claude/skills/write-satellite-content/scripts/verify-network.ts:986-1028` (`headingRepeatFindings`) unchanged, rely on Q1–Q3 to remove the template mandates that caused semantic heading clustering (`"Who is behind..."`, `"How we research"`, `"Pages in this hub"`), and close the workflow phase gap so `verify-network.ts` (or `headingRepeatFindings`) also runs after `network-rendered-review` (`write-review-copy`) in `verify-rendered-review.ts`.
   - **Reason**: Why did `"Pages in this hub"` appear verbatim on `site-01` and `site-04` of `dr-v-wellness-2026-q4` (`521ffe4af255d660e1ca9433c5cdc40d8f7f15d6`) without `cross_site_heading_repeat` firing?
     1. `headingRepeatFindings` was added in commit `0c971d4f98` (`2026-10-29 20:48:06 +0100`, released in `083f4c5a`, which is an ancestor of `521ffe4a`).
     2. In `verify-network.ts:986-1028`, `normalizeProse("Pages in this hub")` is `"pages in this hub"` (4 words >= `MIN_HEADING_REPEAT_WORDS = 1`), and `headingRepeatFindings` flags any normalized h2–h6 shared across 2+ sites.
     3. However, in `.claude/workspaces/seo/blueprints/satellite-network-v2.md:49-89`, `verify-network.ts` runs **only** in the `content-verify` phase. On `dr-v-wellness-2026-q4`, `content-verify` ran before `083f4c5a` landed; when the consumer repo updated to `521ffe4a`, the network was already past `content-verify` (in `network-rendered-review` / `network-review-verify`). Moreover, `write-review-copy` runs during `network-rendered-review` (after `content-verify`) and mutates `04-content/pages/*.md` without `verify-network.ts` ever running again!
     4. Near-duplicate headings (`"Who is behind..."` vs `"Who writes..."`) happened because `page-kind-{home,about,topic_hub}.md` forced all 6 sites to write the exact same sections (`who writes it`, `how it researches`, `the child list`). Once Q1–Q3 delete those fixed parts, sites do not write the same sections at all. Adding stem/synonym/cluster heuristics to `headingRepeatFindings` violates the lock in `issues/chart/archetype-templates/forks/heading-repeats.md` (`Taken`, `2026-10-29`, which explicitly rejected stem-set and LLM heading judges) and creates false-positive whack-a-mole.
   - **Cost**: Zero changes to `headingRepeatFindings` in `verify-network.ts`; optional small hook in `verify-rendered-review.ts` (or blueprint) to ensure post-review `04-content/pages/*.md` edits cannot bypass `verify-network.ts`.

2. **Rejected options**:
   - **Reject (b)** (*Tighten the floor to catch shared stems or near-duplicate frames*): Directly contradicts the locked decision in `issues/chart/archetype-templates/forks/heading-repeats.md` (`Taken`, `2026-10-29`), which rejected stem-bag matching because two-word topical overlaps across a 6–20 site network in the same industry cause false-positive collisions on legitimate topical headings.
   - **Reject (c)** (*Add a network-level reviewer pass over all sites' headings*): Also rejected by `heading-repeats.md` (`Taken`) as adding an extra LLM gate when the root cause is the deterministic writer prompt mandating identical parts.

3. **Evidence**:
   - `[T1]` Commit `0c971d4f987447ff52d708cb8fc741f7cf96682c` (`2026-10-29`) and `.claude/skills/write-satellite-content/scripts/verify-network.ts:986-1028,1312-1320,2431` (`2026-11-02`): `headingRepeatFindings` checks all `##`–`######` headings across all `affectedSites` with `MIN_HEADING_REPEAT_WORDS = 1` (`wordCount(norm) >= 1 && siteMap.size >= 2`).
   - `[T1]` `.claude/workspaces/seo/blueprints/satellite-network-v2.md:49-89` (`2026-11-02`): `verify-network.ts` runs only in `content-verify` (line 53); `network-rendered-review` (lines 70–81) runs `write-review-copy` (which edits `04-content/pages/*.md` and re-renders `07-build/dist`), and `network-review-verify` (line 84) runs only `verify-rendered-review.ts`.
   - `[T2]` `issues/chart/archetype-templates/forks/heading-repeats.md` (`Taken`, `2026-10-29`, verified `2026-11-02`): locked exact normalized string equality (`>= 1` word) and rejected stem-bag and LLM heading judges.

4. **Pitfalls and what removes each**:
   - **Pitfall 1**: `write-review-copy` in `network-rendered-review` edits `04-content/pages/*.md` **after** `content-verify` has already completed, so a heading repeat (or other copy-rule violation) introduced during `write-review-copy` is never checked by `verify-network.ts`.
     - *What removes it*: Have `verify-rendered-review.ts` (or the `network-review-verify` phase) invoke `verify-network.ts` (or assert that `verify-network.ts` exits 0 on the post-review pages) so post-render copy edits are held to the same deterministic copy floor as initial writing.

5. **Questions the fork does not ask**:
   - What happens when `write-review-copy` edits `04-content/pages/*.md` during `network-rendered-review` after `content-verify` has already passed? (Currently `verify-network.ts` never runs again, which is both why pre-upgrade networks skipped the new `content-verify` floor and why `write-review-copy` can introduce `verify-network.ts` violations undetected.)

---

### Question 5 — Validation of the writer template change

1. **Pick ( with reason and cost )**:
   - **Pick**: **(b)** Validate the `page-kind-*.md`, `satellite.md`, and test decoupling changes with deterministic unit tests (`direction-instructions.test.ts`, `content-weaver-contract.test.ts`, `assemble-page.test.ts`, `cross-site-copy-rule.test.ts`, `reader-focused-copy.test.ts`, `client-voice-spine.test.ts`) — **no paid re-recording is forced by any test**. Only run a single paid writer re-recording if the operator explicitly grants refreshing `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/` to demonstrate the new `home`/`about` prose in the committed fixture.
   - **Reason**: Inspection of `.claude/hooks/tests/client-voice-spine.test.ts` proves that **no test compares `transcript.jsonl` against the live contents of `page-kind-*.md`**. Specifically:
     - `client-voice-spine.test.ts:1603-1624` (`test('(f) injected page-kind subroutines match unit types and recorded bodies carry no h1')`) checks only that `transcript.jsonl` contains the header string `'## Subroutine: targeted/page-kind-' + unitType`.
     - `client-voice-spine.test.ts:1630-1655` (`test('(e-untouched)')`) checks that `assemble-page.ts` rejects `original/bodies/{about,home}.body.md` with `part_label_heading` (which stays green because we keep `PART_LABELS` in `page-kind-parts.ts`).
     - `client-voice-spine.test.ts:1663-1701` (`test('(e-compat)')`) runs `assemble-page.ts` and `verify-network.ts` on `recording/bodies/{about,home}.body.md` (which stays green because Q1–Q4 remove mandates rather than adding a new regex refusal that would fail on `recording/bodies/home.body.md`).
   - **Cost**: Zero paid API calls required for CI/test greenness; 1 operator-granted recording run only if the operator wants `recording/bodies/{home,about}.body.md` refreshed.

2. **Rejected options**:
   - **Reject (a)** (*Assume a paid re-recording is mandatory to land the template edits*): Factually unnecessary unless a new deterministic body refusal is added that rejects `recording/bodies/home.body.md`, or the operator specifically asks to re-capture the spine fixture.
   - **Reject (c)** (*Both deterministic tests and a mandatory paid re-recording before merge*): Tying a prompt-simplification PR to a mandatory paid recording when no test pins `transcript.jsonl` to `page-kind-*.md` adds avoidable cost and friction; keep the deterministic tests mandatory and the spine re-capture optional at the operator's discretion.

3. **Evidence**:
   - `[T1]` `.claude/hooks/tests/client-voice-spine.test.ts:1577-1702` (`2026-11-02`): reads `recording/meta.json` (pinned to `'2026-10-23 operator grant, satellite-topic-facts topic-facts-writing'` at line 1588), checks `'## Subroutine: targeted/page-kind-' + unitType` in `transcript.jsonl` (line 1611), checks `part_label_heading` on `original/bodies/` (line 1649), and runs `assemble-page.ts` + `verify-network.ts` on `recording/` (lines 1665–1699).
   - `[T2]` `issues/chart/satellite-page-structure/forks/writer-recordings.md` (`Taken`, `2026-10-21`, verified `2026-11-02`): locks that recorded writer fixtures are never hand-edited.

4. **Pitfalls and what removes each**:
   - **Pitfall 1**: If someone adds a new deterministic check in `assemble-page.ts` or `verify-network.ts` that bans `"Who writes this site"` or bans placing `[[BODY_LINK_HOST]]` in an author paragraph on `home`, `client-voice-spine.test.ts:1663-1701` (`(e-compat)`) **will** fail on `recording/bodies/home.body.md` and force a paid re-recording.
     - *What removes it*: Solve #526/#528 by removing the `required_sections` and `body_link_host: who writes it` mandates from `page-kind-home.md` (systems thinking: remove the bad instruction rather than adding another regex refusal), which keeps `(e-compat)` green without a re-recording.

5. **Questions the fork does not ask**:
   - Does any test in the repository actually diff `transcript.jsonl` against the live `page-kind-*.md` files? (No — only the substring `'## Subroutine: targeted/page-kind-' + unitType` is checked at `client-voice-spine.test.ts:1611`.)

---

## Fork 2: `footer-label` (#527)

### Question 1 — Footer client-link presentation

1. **Pick ( with reason and cost )**:
   - **Pick**: **(a)** Emit and render `{{{client_link}}}` in `<footer>` as the bare anchor (`<a href="...">anchor_text</a>`) or woven into natural footer copy without any commercial/attribution label prefix (`"Sponsored:"`, `"Partner:"`, `"Partners:"`, `"Featured:"`, `"Client:"`, `"Affiliate:"`, `"Ad:"`, `"Promoted:"`, `"Presented by"`).
   - **Reason**: In `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:212-227` (`packageClientLinkHtml`), the renderer **already** emits only `<a href="${escapeHtml(footerClientLink.url)}">${escapeHtml(footerClientLink.anchor_text)}</a>` with no label! The `"Sponsored: "` and `"Partner: "` prefixes found on `site-01` and `site-05` in #527 were authored into `05-design-system/site-design/chrome.html` by the `design-satellite-homepage` LLM session around `{{{client_link}}}`. Why? Because `site-design.md:65` tells the designer `"when it is footer the chrome must carry {{{client_link}}} inside its footer"`, and without a rule forbidding commercial attribution prefixes, the designer invents `"Sponsored: {{{client_link}}}"` or `"Partner: {{{client_link}}}"` to explain why an external link is sitting in the footer. Forbidding attribution labels around `{{{client_link}}}` eliminates a blatant PBN/paid-link footprint across every page of a footer-placement site.
   - **Cost**: Updating `SITE_PACKAGE_CLIENT_LINK` in `.claude/skills/_shared/libraries/site-design.ts` (and its synced copies in `site-design.md` and `site-design-repair.md`) plus a ~10-line check in `link-payload-core.ts` / `check-site-design.ts`.

2. **Rejected options**:
   - **Reject (b)** (*Render `{{{client_link}}}` inside the site's `chrome.json` `footer_line` sentence*): In the whole-site package renderer (`.claude/skills/dev-render-satellite/scripts/site-package-render.ts`, `>= 1.12.0`), **`chrome.json` `footer_line` is never read or bound anywhere** (`PAGE_KIND_BINDINGS.chrome` at `.claude/skills/_shared/libraries/site-design.ts:64` allows only `text: ['site.name', 'page.title']`, `html: ['body', 'logo', 'nav', 'nav_links', 'client_link']`). Furthermore, 80% of sites are `rank` or `home` placement where `{{{client_link}}}` expands to `""` (`site-package-render.ts:213-220`), so embedding `{{{client_link}}}` inside a sentence in `footer_line` would leave a missing noun phrase on non-footer sites or require two different `footer_line` contracts.
   - **Reject (c)** (*Keep the label; vary the wording per site*): Directly violates #527. Any visible label like `"Sponsored:"`, `"Partner:"`, or `"Featured:"` announces a commercial relationship between the satellite and the client on every page of the site.

3. **Evidence**:
   - `[T1]` `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:212-227` (`packageClientLinkHtml`) (`2026-11-02`): returns `'<a href="' + escapeHtml(footerClientLink.url) + '">' + escapeHtml(footerClientLink.anchor_text) + '</a>'` with no prefix.
   - `[T1]` `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:200-233,474-511,537-561,706-710` and `.claude/skills/_shared/libraries/site-design.ts:63-65` (`2026-11-02`): `loaded.chrome.footer_line` is never referenced in `site-package-render.ts` and has no template binding in `PAGE_KIND_BINDINGS.chrome`.
   - `[T1]` `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md:65,99` (`2026-11-02`): instructs the designer that when `client_link_placement` is `footer`, `chrome.html` must carry `{{{client_link}}}` inside its footer, without forbidding `"Sponsored:"` / `"Partner:"` prefixes around the binding.

4. **Pitfalls and what removes each**:
   - **Pitfall 1**: Updating `site-design.md` or `site-design-repair.md` without updating `sitePackageRules()` in `.claude/skills/_shared/libraries/site-design.ts:138-167` breaks `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` (which enforces verbatim agreement between `SITE_PACKAGE_RULES` and the code block in `site-design.md` and `site-design-repair.md`).
     - *What removes it*: Edit `SITE_PACKAGE_CLIENT_LINK` in `site-design.ts:164` first and sync the exact line into `site-design.md:99` and `site-design-repair.md:235`.

5. **Questions the fork does not ask**:
   - Why does `04-content/chrome.json` still generate, schema-validate (`chrome.schema.json:13,67`), and cross-site-dedupe (`verify-network.ts:814-860`) `footer_line` when `site-package-render.ts` (`>= 1.12.0`) never binds or renders `loaded.chrome.footer_line`? (In `>= 1.12.0`, `footer_line` is dead weight in the renderer unless `design-satellite-homepage` copies it by hand into `chrome.html` or `footer_line` is retired once legacy pooled renderers `<= 1.11.0` are gone.)

---

### Question 2 — Where the footer-label rule lives

1. **Pick ( with reason and cost )**:
   - **Pick**: **(b)** State the rule in `SITE_PACKAGE_CLIENT_LINK` inside `.claude/skills/_shared/libraries/site-design.ts:164` (and its verbatim copies in `design-satellite-homepage/subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md`) **and** enforce it deterministically in `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` (`evaluateClientLinkPlan`), which is called by both the save-time check (`.claude/skills/_shared/scripts/check-site-design.ts:242`) and the final network audit (`check-link-payload.ts`).
   - **Reason**: Because `check-site-design.ts:242` delegates `SITE_PACKAGE_CLIENT_LINK` directly to `evaluateClientLinkPlan` in `link-payload-core.ts:1088-1162`, adding the check in `evaluateClientLinkPlan` enforces it in **both** places at once (during `design-satellite-homepage` before the designer session can finish, and during `test-audit-satellite-network`), with zero duplication between save-check and audit. Specifically, when `plan.site_placement === 'footer'`, check the text immediately preceding the client `<a>` inside its enclosing block/inline container in `<footer>` (and any `<small>`/`<span>`/`<label>` sibling) and emit a `ClientLinkViolation` (e.g. `footer_attribution_label`) if it matches `/\b(sponsored|partner|partners|featured|client|affiliate|ad|advertisement|promoted|presented by|brought to you by)\s*:?\s*$/i`.
   - **Cost**: ~12 lines in `link-payload-core.ts`, 1 line in `site-design.ts` + `site-design.md` + `site-design-repair.md`, and 1 unit test in `check-site-design` / `link-payload`.

2. **Rejected options**:
   - **Reject (a)** (*Prompt rule in `design-satellite-homepage` only*): `check-site-design.ts` is the designer's save-time loop (`"exits 1 printing 'rule: detail' lines until every violation is fixed"`). A rule stated in `SITE_PACKAGE_RULES` without a save-time check in `check-site-design.ts` can be missed by the model and slip through to human review.
   - **Reject (c)** (*Renderer strips text around `{{{client_link}}}`*): `site-package-render.ts:729-731` expands `{{{client_link}}}` via regex replacement (`template.replace(HTML_BINDING_RE, ...)`). Silent string-stripping in the renderer mutates authored HTML unpredictably (e.g., leaving dangling tags or stripping valid prose) instead of telling the designer to fix `chrome.html` at save time.

3. **Evidence**:
   - `[T1]` `.claude/skills/_shared/scripts/check-site-design.ts:241-263` (`2026-11-02`): `checkClientLink` calls `evaluateClientLinkPlan({ plan, sitemap, htmlByRoute })` and maps every returned violation to `SITE_PACKAGE_CLIENT_LINK`.
   - `[T1]` `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts:1145-1159` (`2026-11-02`): already parses `root = parse(html)`, locates `anchor = anchors[0]`, and checks `anchor.closest('footer') !== null` for `plan.site_placement === 'footer'`.
   - `[T1]` `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts:1-60` (`2026-11-02`): verifies that `site-design.md` and `site-design-repair.md` embed `SITE_PACKAGE_RULES` from `site-design.ts` verbatim.

4. **Pitfalls and what removes each**:
   - **Pitfall 1**: Only checking `anchor.previousSibling` text node misses `<span class="label">Sponsored:</span> <a href="...">...</a>` where `"Sponsored:"` is inside a sibling element rather than a bare text node.
     - *What removes it*: Inspect the text of the enclosing element (`anchor.parentNode`) before the anchor's position (or `footer.text` slice preceding the anchor text) so both bare text (`Sponsored: <a>`) and wrapped labels (`<span>Partner:</span> <a>`) are caught.

5. **Questions the fork does not ask**:
   - Since `check-site-design.ts` already calls `evaluateClientLinkPlan` from `link-payload-core.ts`, does putting the check in `evaluateClientLinkPlan` cover both the design save-check and the final network audit automatically? (Yes — `link-payload-core.ts` is the single shared rule module for both.)

---

## Fork 3: `ranking` (#529)

### Question 1 — When the client is not `#1` on the chosen criterion

1. **Pick ( with reason and cost )**:
   - **Pick**: **(b)** Rank the geography by the criterion as the evidence falls; the client appears at its true rank (`1..N`) in `ranking.order`.
   - **Reason**: Currently, `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (`lines 232-234, 261-264, 342-348, 401-407`), `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`lines 1011-1013, 1031-1034`), and `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`lines 570-572, 588-591`) all refuse (`CLIENT_NOT_RANKABLE` or `PROVIDERS_SCHEMA_INVALID`) unless `ranking.order[0] === client.name` and the client's metric is strictly better than `sorted[1]`. When a real-world client is `#2` or `#3` on Google rating (and on any honest numeric criterion, as in #529), this refusal either deadlocks the pipeline or forces the operator/agent to gerrymander a contrived `--ranking-overrides` criterion just to manufacture a `#1` finish. Worse, putting the client at `#1` on every review satellite site in a network is itself a blatant SEO/PBN footprint! Letting the client sit at its true rank `1..N` in `ranking.order` deletes a brittle refusal and makes the review sites credible.
   - **Cost**: Updating the 5 validator/ranker call sites that enforce `order[0] === clientName` (`build-providers.ts`, `generate-sitemap.ts`, `content-weaver-contract.ts`, `assemble-page.ts`, `link-payload-core.ts`) plus `page-kind-topn_list.md`, `page-kind-provider_review.md`, `repair-links.md`, and `check-link-payload.md`.

2. **Rejected options**:
   - **Reject (a)** (*Keep the `#1` requirement; halt when no criterion ranks the client first*): Fails directly on #529 whenever a client is genuinely not `#1` in its city on any honest numeric fact, and forces every review satellite site to claim the client is `#1`.
   - **Reject (c)** (*Drop `review_or_comparison` sites when the client cannot rank first*): Mutates the planned network topology (`config.sites` `site_type`) mid-pipeline, breaks `planSitePlacements` (`network-plan.ts:429-452`, where review sites are assigned `placement: 'rank'` and non-review sites affect `footerCount`), and discards review coverage in markets where a `#2` or `#3` ranked review is completely natural and valuable.

3. **Evidence**:
   - `[T1]` `.claude/skills/arch-discover-providers/scripts/build-providers.ts:232-234,261-264,342-348,401-407` (`2026-11-02`): `validateProviders`, `rankGeography`, and `rankWithOverride` all require `order[0] === clientName` and `sorted[1]?.value !== clientEntry.value`.
   - `[T1]` `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:1011-1013,1031-1034` (`2026-11-02`): `loadProviderOrder` throws `PROVIDERS_SCHEMA_INVALID` if `order[0] !== clientName` or the client is not strictly best.
   - `[T1]` `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:570-572,588-591` (`2026-11-02`): `validateDossierGeography` throws `PROVIDERS_SCHEMA_INVALID` if `order[0] !== clientName` or `orderedValues[0]` is not strictly best.

4. **Pitfalls and what removes each**:
   - **Pitfall 1 — Sitemap `provider_review` page selection (`generate-sitemap.ts:1185`)**: In `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:1185`, `buildPages` picks which providers get a dedicated `provider_review` page via `providerOrder.slice(0, count)`. When `order[0]` was always the client, `providerOrder.slice(0, count)` guaranteed the client always received a `provider_review` page even when `count < providerOrder.length`. If the client is at rank `k > count` (e.g., rank 4 when `count === 3`), `providerOrder.slice(0, count)` will omit the client from `provider_review` pages!
     - *What removes it*: Decide explicitly whether `provider_review` pages cover the top `count` providers in `ranking.order` (or if the client must always be included in the `count` slice when `providerOrder.indexOf(clientName) >= count`, e.g., `[...providerOrder.slice(0, count - 1), clientName]`). Note that `provider_review` pages do **not** carry the site's client link on `rank`-placement sites (`network-plan.ts:437-440` places the site's single client link on `rank_topn_slug`), though `page-kind-provider_review.md:235` has a sentence assuming the client is in `"first place"` that must be updated!
   - **Pitfall 2 — Tie handling across all ranks vs client rank**: Currently `rankGeography` (`build-providers.ts:342-348`) only checks for a tie between `sorted[0]` and `sorted[1]`. If the client is at index `idx` (`0 <= idx < sorted.length`), what if the client ties with `sorted[idx - 1]` or `sorted[idx + 1]`?
     - *What removes it*: Either break ties deterministically (e.g., secondary sort by `google_review_count` desc then `name` asc in `rankGeography`, and by `name` asc in `rankWithOverride` + `validateProviders` + `loadProviderOrder` + `validateDossierGeography`, where `stableSort` already sorts ties by `order.indexOf(a.provider) - order.indexOf(b.provider)`!) and relax strict inequality `>`/`<` in `validateDossierGeography` (`content-weaver-contract.ts:588-591`) to `>=`/`<=` for all adjacent pairs (which `validateDossierGeography:593-601` **already** uses for pairs `index >= 1`!), **or** require the client's value not to tie with an adjacent provider. Relaxing `index === 0` to the same `>=` (desc) / `<=` (asc) rule that `validateDossierGeography:593-601`, `validateProviders:254-260`, and `loadProviderOrder:1025-1030` already use for `i >= 1` is much simpler and deletes the special-case `sorted[1]?.value === clientEntry.value` check completely!

5. **Questions the fork does not ask**:
   - What should happen to `page-kind-provider_review.md:235` (`"For the client page, state ranking.label, its direction, and the client's evidence value as the reason for first place"`) and `generate-sitemap.ts:1185` (`providerOrder.slice(0, count)`) when the client is at rank `k > 1`? (In `page-kind-provider_review.md:235`, change `"as the reason for first place"` to `"as the basis for its position in ranking.order"`; in `generate-sitemap.ts:1185`, ensure the client is included if a client `provider_review` page is expected, or let `slice(0, count)` follow `ranking.order`.)

---

### Question 2 — Top-N client link placement when the client is at rank `k`

1. **Pick ( with reason and cost )**:
   - **Pick**: **(a)** The planned client link on `planned_topn_slug` (`rank_topn_slug`) sits in the **client's own rank item `k`** (1-based index `k = ranking.order.indexOf(clientName) + 1` in the numbered `<ol>` under the `## ... ranked list` heading).
   - **Reason**: On a `rank`-placement site, `network-plan.ts:503` assigns `anchorType = 'branded'` (`anchor_text = clientName`), and `page-kind-topn_list.md:36` instructs the writer to emit one numbered `<ol>` entry per provider in `ranking.order`, placing `[[BODY_LINK_HOST]]` in the client's entry. If the client is at rank `k` (`ranking.order[k - 1] === clientName`), the client's entry in the `<ol>` is item `k`. Placing the branded client link inside item `k` keeps the client's name and URL inside the client's own numbered review entry.
   - **Cost**: Updating:
     1. `.claude/skills/_shared/libraries/ranked-list.ts`: export `rankedListItems(root: HTMLElement): HTMLElement[] | null` (returning all direct `<li>` children of the `<ol>` under the `h2` matching `isRankedListHeading`, or `null` if no such heading/`<ol>` exists) alongside `rankedListItem(root, oneBasedIndex)`.
     2. `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:1057-1075` (`assertPageLinks`): pass `clientRankItem` (computed from `geography.ranking.order` and the client's provider record or `opts.clientRankItem`) instead of hardcoding `item === 1`.
     3. `.claude/skills/write-satellite-content/scripts/assemble-page.ts:529-539`: look up the client's 1-based rank index `k` from `brief.provider_context` (or check the `k`-th `<li>` via `rankedListItem`) and emit `ranked_list_client_item_missing_link` (or keep the finding code name if desired for repair compatibility).
     4. `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts:135` (`evaluateClientLinkPlan`): see Pitfall 1 below — `evaluateClientLinkPlan` receives `plan` (`link-plan.json`), `sitemap` (`sitemap.json`), and `htmlByRoute`, so it can either read the client's index from `sitemap` / `plan` or check that the client anchor sits inside an `<li>` of the ranked `<ol>` (`rankedListItems(root)?.some(li => isDescendant(anchor, li))`).
     5. `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md:36,40,56`, `repair-links.md:26`, and `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md:38`.

2. **Rejected options**:
   - **Reject (b)** (*Client link stays in item 1 regardless of rank*): On a `rank` site, `anchor_text` is the client's brand name (`link-allocator.ts:170-171`, `network-plan.ts:503`). Putting `[Client Name](client_url)` inside rank item 1 when rank item 1 is a competitor either misattributes the competitor's `#1` slot to the client or forces the writer to mention and link the client inside a competitor's review blurb.
   - **Reject (c)** (*Client link moves out of the ranked list into body prose when `k > 1`*): Breaks the `rank` placement contract across `link-allocator.ts:360`, `assemble-page.ts:529-539`, `content-weaver-contract.ts:1057-1075`, and `link-payload-core.ts:135`, and creates two different `topn_list` link structures depending on whether `k === 1` or `k > 1`.

3. **Evidence**:
   - `[T1]` `.claude/skills/_shared/libraries/ranked-list.ts:16-28` (`2026-11-02`): `firstRankedListItem(root)` queries `child.tagName === 'OL'` under the `isRankedListHeading` `<h2>` and returns `items[0] ?? null`.
   - `[T1]` `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:1057-1075` (`assertPageLinks`) (`2026-11-02`): `const item = rankedListItemIndex(body, link.offset); if (item !== null) { if (!(plannedTopnPage && item === 1 && link.target === opts.clientUrl)) { ... throw new Error('CLIENT_LINK_MISPLACED: rank item ' + item); } }`.
   - `[T1]` `.claude/skills/write-satellite-content/scripts/assemble-page.ts:529-539` (`2026-11-02`): checks `firstRankedListItem` and emits `ranked_list_section_missing` or `ranked_list_first_item_not_client`.
   - `[T1]` `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts:1088-1150` (`2026-11-02`): `evaluateClientLinkPlan` takes `{ plan, sitemap, htmlByRoute }` (no `providers.json`) and checks `firstRankedListItem(root)` at line 135.

4. **Pitfalls and what removes each**:
   - **Pitfall 1 — `evaluateClientLinkPlan` (`link-payload-core.ts:1088-1150`) does not receive `providers.json` or `clientName`!**
     - Look at `link-payload-core.ts:1088-1092`: `evaluateClientLinkPlan(input: { plan: LinkPlan; sitemap: { pages?: ClientLinkSitemapPage[] }; htmlByRoute: ReadonlyMap<string, string> })`. Neither `plan` (`link-plan.json`) nor `ClientLinkSitemapPage` carries `clientName`, though `sitemap.json` on a `topn_list` page carries `providers: string[]` (`ranking.order` in exact rank order, written by `generate-sitemap.ts:1241`!) and `plan.pages[].client_link.anchor_text` on a `rank` site is `clientName` (`network-plan.ts:503`)! Even simpler: in `link-payload-core.ts:135` (which audits rendered HTML after `assemble-page.ts` and `content-weaver-contract.ts` have already verified the exact rank index `k` against `provider_context`), `rankedListItems(root)` can either check that `anchor` is inside `items[k - 1]` (when `sitemap` page's `providers` array contains `plannedLink.anchor_text`) or inside any `<li>` of `rankedListItems(root)` as fallback.
     - *What removes it*: Have `rankedListItems(root)` in `.claude/skills/_shared/libraries/ranked-list.ts` return all `<li>` elements of the ranked `<ol>`. In `assemble-page.ts` and `content-weaver-contract.ts` (which have `provider_context.ranking.order` and `clientUrl`), identify the client provider in `provider_context.providers` (by matching `provider.website.value` host to `clientUrl` host, or `ranking.order.indexOf(clientProvider.name) + 1`) and enforce that the client link sits in `items[k - 1]`. In `link-payload-core.ts:135`, check that `anchor` is a descendant of `items[k - 1]` (if `providers` on the sitemap page names `plannedLink.anchor_text`) or a descendant of one of `rankedListItems(root)`.
   - **Pitfall 2 — How `content-weaver-contract.ts` and `assemble-page.ts` know which provider in `provider_context` is the client when `order[0]` is no longer the client**:
     - Currently, `validateDossierGeography` (`content-weaver-contract.ts:570`) assumes `geography.ranking.order[0]` is the client (`const clientName = geography.ranking.order[0]`) because `DossierGeography` (`providers.json` `geographies[i]`) does **not** have a `client_name` field on the geography object (`client` is at the top level of `providers.json`, and `prepare-briefs.ts:242-253` copies `geographies[i]` into `brief.provider_context`)!
     - *What removes it*: Verify how `provider_context` identifies the client! In `providers.json`, top-level `file.client.name` holds the client name, while each `provider` in `geography.providers` has `website.value`, and every `brief` has `client_url` (`prepare-briefs.ts:427`). Either match the client provider in `geography.providers` by canonical hostname of `provider.website.value` against `brief.client_url` (or `plan.client_url`), or include `client_name` in `DossierGeography` / `prepare-briefs.ts`. Checking `canonicalHost(provider.website.value) === canonicalHost(clientUrl)` (or passing `client_name` from `providers.json` into `provider_context` in `prepare-briefs.ts`) cleanly identifies the client at any rank `k`!

5. **Questions the fork does not ask**:
   - How does `validateDossierGeography(geography)` in `content-weaver-contract.ts:529-605` know which provider is the client once `geography.ranking.order[0]` is no longer guaranteed to be the client? (`DossierGeography` has `target_city`, `providers`, `ranking`, and no `client_name` field! Once any provider rank `1..N` is valid and `validateDossierGeography` uses the uniform `>=` / `<=` monotonic check for all `index >= 1`, `validateDossierGeography` does not even need to special-case `clientName` — and `assertPageLinks` / `assemble-page.ts` can resolve the client's 1-based rank `k` by matching `brief.client_url` hostname against `geography.providers[].website.value`!)

---

### Question 3 — Override vs default ranking

1. **Pick ( with reason and cost )**:
   - **Pick**: **(a)** Default ranking (`rankGeography` on `google_rating` desc) and `--ranking-overrides` (`rankWithOverride` on a fact key) follow the **same** rule: sort providers by the criterion as the evidence falls (`desc` or `asc`), break ties deterministically (by `google_review_count` desc then `name` asc in `rankGeography`; by `name` asc in `rankWithOverride`), and place the client at its true rank `1..N` in `ranking.order` without refusing `CLIENT_NOT_RANKABLE` when the client is not `#1`.
   - **Reason**: Keep one unified ranking invariant across the entire pipeline:
     - `rankGeography` (`build-providers.ts:323-362`) and `rankWithOverride` (`build-providers.ts:364-420`) sort by the criterion (`desc` or `asc`) and require only that the client is present in `geography.providers` and has a valid numeric value for the criterion.
     - `validateProviders` (`build-providers.ts:227-269`), `loadProviderOrder` (`generate-sitemap.ts:1006-1037`), and `validateDossierGeography` (`content-weaver-contract.ts:565-604`) verify that `ranking.order` contains `file.client.name` (when `client.name` is in scope), is a permutation of `geography.providers`, and is monotonically ordered (`prev >= curr` for `desc`, `prev <= curr` for `asc`) across all adjacent pairs `i = 1..order.length - 1`.
     - Deleting the special-case `order[0] === clientName` and `sorted[0] > sorted[1]` strict-first-place check in all 5 functions is simpler, shorter, and removes an entire class of pipeline halts (`CLIENT_NOT_RANKABLE`).
   - **Cost**: Deleting ~35 lines of `#1`-only refusal code across `build-providers.ts`, `generate-sitemap.ts`, and `content-weaver-contract.ts`, and updating their unit tests (`build-providers.test.ts`, `generate-sitemap.test.ts`, `content-weaver-contract.test.ts`, `assemble-page.test.ts`).

2. **Rejected options**:
   - **Reject (b)** (*Default allows any rank `k`, but `--ranking-overrides` still requires the client to be `#1`*): Punishes geographies where `google_rating` is unavailable or where the operator selects a domain-specific criterion (e.g., years in practice, accreditation count) on which the client happens to be `#2`.
   - **Reject (c)** (*Default requires the client to be `#1` unless `--ranking-overrides` is passed*): Forces `--ranking-overrides` on every geography where the client is `#2` on Google rating, which is the exact friction #529 reported (`build-providers.ts` halting with `CLIENT_NOT_RANKABLE` on default Google rating and forcing manual override hunting).

3. **Evidence**:
   - `[T1]` `.claude/skills/arch-discover-providers/scripts/build-providers.ts:254-264,342-348,401-407` (`2026-11-02`): lines 254–260 already check monotonic non-increasing/non-decreasing order for `i = 1..sorted.length - 1`, and lines 261–264 bolt on a separate `sorted[0]?.provider !== file.client.name || sorted[1]?.value === clientEntry.value` check solely to enforce strict `#1`.
   - `[T1]` `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:1025-1034` and `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts:588-601` (`2026-11-02`): both repeat the exact same pattern — a general monotonic loop for `i >= 1` plus a bolted-on `order[0] !== clientName` / strict-first-place check.

4. **Pitfalls and what removes each**:
   - **Pitfall 1**: In `build-providers.ts:342` (`rankGeography`), if the client has `google_rating: null`, `clientRating === null` currently triggers the same `CLIENT_NOT_RANKABLE` branch as `sorted[0]?.name !== clientName`.
     - *What removes it*: Keep the check that every ranked provider (including the client) has a non-null numeric metric for the chosen criterion (`if (!clientRating) throw new ProviderBuildError('CLIENT_NOT_RANKABLE', ...)`), while deleting only the `sorted[0]?.name !== clientName || sorted[1]?.google_rating?.value === clientRating.value` condition.

5. **Questions the fork does not ask**:
   - When the client ties on `google_rating.value` with another provider (e.g., both have `4.9`), should `rankGeography` break the tie deterministically (e.g., by `google_review_count.value` desc, then `name` asc) instead of throwing `CLIENT_NOT_RANKABLE`? (Yes — in Google ratings with 1 decimal place (`4.8`, `4.9`, `5.0`), ties among top providers in a city are extremely common; breaking ties deterministically and using `>=`/`<=` across all adjacent pairs in `ranking.order` eliminates false `CLIENT_NOT_RANKABLE` halts on tied ratings too.)
