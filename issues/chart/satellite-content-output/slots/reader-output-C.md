# Fork notes, slot C: reader-output

Blind notes, written without reading any other slot's file for this fork. All source paths are under `.claude/skills/` unless full. HEAD `fcea18c252`, 2026-10-29.

Evidence tiers used below: `source` = HEAD source read 2026-10-29. `probe` = scratch measurement in `/tmp/reader-output-C` 2026-10-29 (no repo file changed). `fixture` = files under `.claude/workspaces/seo/satellite-network/test/fixture-network/` read 2026-10-29. `intake` = INTAKE.md report text, unverified origin-repo observation.

## Q1. Part-label headings and the methodology word (#477)

### Pick

1. Drop a leading `the ` inside `normalizeLabel` (`write-satellite-content/scripts/assemble-page.ts:246`), and fold a trailing `s` per word on both sides. Both the label set and every heading already pass through this one function (`assemble-page.ts:394,396`), so one change fixes both sides. `PART_LABELS` (`page-kind-parts.ts:12`) and the 15 `page-kind-*.md` files stay byte-identical. Cost is one function and new test cases.
2. Remove the literal word requirement from `assertMethodologyNote` (`content-weaver-contract.ts:1221-1225`). Keep only `body.includes(ranking.label)`. The word never proved a method was explained. The evidence value and its source are already enforced by `assertClaimBindings` in the same check list (`content-weaver-contract.ts:1308`). Keep the refusal name `methodology_note_missing` because `verify-network.ts:132` routes it and repair subroutines name it.

Tests that prove it, all existing: `write-satellite-content/test/assemble-page.test.ts:1863` (existing `## The Verdict` refusal case; add `## Short answer`, `## Next step`, and a body with the ranking label but no word "methodology" that assembles), `test/direction-instructions.test.ts` (proves unchanged `PART_LABELS` still agree with the kind files' backtick lists), `test/reader-focused-copy.test.ts`, `test/verify-network.test.ts:1867` (methodology item naming the ranking label), `test/ranking-label-contract.test.ts`, `test/review-page-contracts.test.ts`, `.claude/hooks/tests/client-voice-spine.test.ts:1624,1805` (captured bodies refuse with `part_label_heading`). Command: `bun run test:satellite-content`.

Consumers that break: in-flight networks whose stored bodies carry these headings refuse on next assembly or repair. That is the intended refusal, and the repair route already exists (`repair-paragraphs.md:29`). Fixture bodies are one to check: fixture site-1 contact page is headed `## Invitation`, which is the contact part "the invitation" and would refuse if re-assembled. Frozen renderers: none, assembly is live write-side code.

### Rejected

- Store labels without the article. `PART_LABELS` is copied verbatim from the kind files and `direction-instructions.test.ts` pins that agreement, so this means editing 15 writer-facing files plus every test that pins their strings, to get the same result one normalizer line gets.
- Methodology check becomes a declared part in the evidence draft. New field, new schema, new writer duty, to prove presence that direction `section_intents` and the verify judgment already cover.
- Delete `assertMethodologyNote` entirely. The ranking label is a factual disclosure the reader needs; keeping the label half costs one `includes`.
- Add "Footer" to the label set. It is not a page-kind part in `PART_LABELS`. A layout word as heading is a judgment finding, not a part-label equality.
- Give verify-network its own deterministic heading rule. It has none today; it routes assembly's finding (`verify-network.ts:131`) and extracts headings only for cross-site review (`:1290-1293`). A second owner is the loop that caused this.

### Evidence

- `source`: `normalizeLabel` keeps "the" (`assemble-page.ts:243-248`); labels stored as "the …" (`page-kind-parts.ts:12-73`); methodology check needs word plus label (`content-weaver-contract.ts:1221-1225`), run from `runReviewPageChecks` for every non-provider_review page with a review context (`:1302-1310`); topn and comparison templates say "the methodology note (heading plus prose)" and require naming `ranking.label`, evidence value, source (`page-kind-topn_list.md:35`, `page-kind-comparison.md:34`), read 2026-10-29.
- `probe`: copied normalizer, 2026-10-29. All 17 headings named in #477 pass today and refuse with article-drop. `Next step` needs the plural fold. `Footer` matches no label under either rule.
- `intake`: #477, 388 exact-match headings on 173 of 219 pages, and 10 pages that failed `methodology_note_missing` after renaming.

### Pitfalls

- P1: plural fold refuses a legitimate heading like "Benefits". It is the service part "the benefits", so refusal is the existing rule's intent, not a new loss.
- P2: existing assembled pages in origin networks are not repaired by this change. Removed only by re-assembly per network, which the leaf should state, not promise.
- P3: dropping the word lets a body name the ranking label in passing with no method note. Already true today for the word "methodology" in passing. The judgment pass owns quality here.

### Unasked question

Why do the kind templates say "(heading plus prose)" next to a part label at all, when the same files say part labels are never headings? Removing that phrase may stop writers producing the heading before any check runs.

## Q2. JSON-LD `content-weaver:` markers (#487)

### Pick

Three parts, one leaf, in this order:

1. Shrink the slot vocabulary to slots with a typed producer at render. Measured: 43 `$ref` uses in 23 of 27 templates, 15 distinct slots, 5 parent fields. `description` (31 uses, 5 slot names) fills from the page's `meta_description`. `articleBody` (2) and `answer_body` under `text` (1) fill from the stripped body text. `itemListElement` question and article lists fill from sitemap children, which the renderer already loads (`site-dist.ts` `SiteInputs.sitemapPages`); `topn_list_items` fills from the sitemap page's recorded `providers` order (`generate-sitemap.ts:675`). Delete `comparison_table` and `faq_pairs` fields from their templates (no typed source exists anywhere; parsing body markdown for rows is inventing a producer), and delete the 4 slots no template uses (`aggregate_rating_value`, `aggregate_rating_count`, `review_body`, `question_text`) from `slots.md` and the `schema.schema.json` enum. The renderer keys fill behavior on the parent field, so the 5 description slot names collapse into one rule.
2. Fill and refuse in the renderer at `site-dist.ts` collectSources (`:358-376`), where `metaDescription`, `bodyMarkdown` and `schemaGraph` already meet per page. Any `$ref` left after fill halts the build naming site, slug and slot. This needs a new renderer freeze after 1.13.1, because `site-dist.ts` is bundled into `renderers/<version>/render.js` (file header `:1-5`, `render-bundle-entry.ts:33`).
3. Add the audit backstop for pinned sites: `test-audit-satellite-network/scripts/audit-core.ts` already reads every dist HTML file for shingles (`:580-597`), so one scan for `content-weaver:` in those bytes refuses a marked page on every renderer version, including the 1.11.2 and 1.12.1 sites in #487 that a new freeze never reaches until repin. The scan lands in the same leaf as the fill; landing it alone fails every current network.

Also correct `arch-discover-page-schema/process.md` Downstream Contracts item 1, which today assigns resolution to write-satellite-content where no code does it.

Tests that prove it, all existing suites with new cases added inside them: `arch-plan-satellite-network/test/schema-mapper.test.ts:134,201` (rendered refs start with `content-weaver:`; becomes the closed-vocabulary proof after deletions), `write-satellite-content/test/review-page-contracts.test.ts:81` (slots.md, schema enum and templates agree; note it also asserts each review template carries slots, so template field deletions must keep that true or amend it), `dev-render-satellite/test/render-page.test.ts` and `test/site-dist-frontmatter.test.ts` (fill and refusal cases), `dev-render-satellite/test/package-freeze.test.ts` and `test/renderer-pair-release.test.ts` (new freeze renders filled JSON-LD), `test-audit-satellite-network/test/` via `bun run test:audit-satellite-network` (marked dist refused), `bun run test:satellite-fixture-network` (fixture dist carries markers today, so this is the end-to-end proof it stops). `bun run test:renderer-expectations` runs only in merge verify per the carried lock, so the leaf's own render tests must carry the done-criteria.

Consumers that break: every site pinned below the new renderer keeps shipping markers until repinned, and the audit scan makes that visible as a failed audit rather than silent bad JSON-LD. That is a deliberate break with a named repair (repin). Existing networks' stored `schema.json` is not rewritten; the fill happens at render from live page data, so no artifact migration is needed. Sites whose templates lose `comparison_table` or `faq_pairs` fields get smaller JSON-LD on next plan; stored payloads keep the old marker and the new renderer refuses them, so those networks need a replan or the leaf must make the renderer drop those two named slots instead of refusing. I pick refusal plus replan, because a silent drop in the renderer is a hidden second vocabulary.

### Rejected

- write-satellite-content finalize writes values into `02-schema/schema.json`. That file is owned by network-plan; the write skill's halt handling is limited to `04-content/` (`write-satellite-content/SKILL.md:132`). Two writers for one artifact, and fills go stale when a body is repaired after finalize.
- Renderer fill only, no audit scan. Pinned 1.11.2 and 1.12.1 sites (the #487 network) keep passing audit with markers indefinitely.
- Audit scan only, no fill. Every network fails build with no in-workflow repair, the same dead end as #478's title.
- Delete all slot fields from all templates. Throws away `description` and `articleBody` JSON-LD whose data already exists per page at the only consumer.
- Keep all 19 slots and build producers for the 4 unused ones. Paying for vocabulary no template emits.

### Evidence

- `source`: `schema-mapper.ts:269` passes `$ref` markers verbatim; `renderSiteSchemaFromSources` (`:412`) runs at plan time before content exists. `site-dist.ts:358-376` passes `schemaEntry.payload` through as `schemaGraph`; `render-page.ts:288-291` serializes it unchanged; `site-package-render.ts:300` emits it. `finalize-network.ts` has no schema write. `audit-core.ts` has no marker scan. Frozen 1.13.1 `render.js` contains zero `content-weaver` matches. Read 2026-10-29.
- `probe`: template walk, 2026-10-29. 43 refs, 15 slots used, parent fields `description` 31, `itemListElement` 8, `articleBody` 2, `mainEntity` 1, `text` 1. `slots.md` and `schema.schema.json` each declare 19.
- `intake`: #487, 213 of 233 pages marked across 10 sites on renderer 1.11.2 and 1.12.1, audit green.

### Pitfalls

- P1: two freezes collide. Removed by sequencing this freeze after menu-photo-release's 1.13.1 (already at HEAD, `7cddfa8b55`) and taking the next version at leaf start.
- P2: `meta_description` as `description` for `about_body` and `contact_body` slots. The parent field is `description`, so a page summary is the correct type; full body text in a description field would be the wrong value even though the slot name says "body".
- P3: `identityBindingHash` does not cover payloads, so renderer-side fill does not disturb audit hash re-derivation (`audit-core.ts:22` imports it for intake data only).

### Unasked question

Should `schema.json` stored at plan time be allowed to contain values that are not yet true (a marker standing for future content), or should plan-time schema carry only plan-time facts and let the renderer compose the rest? The pick above assumes the second; the fork never asks it directly.

## Q3. Reader title with no record, question or topic (#478)

### Pick

1. Fixed-meaning pages never take a slug-derived title. Contact gets the literal title `Contact` and thank_you gets `Thank You` in `generate-sitemap.ts`, replacing the fallback at `:672` for contact and `titleize('thank-you')` at `:709`. The recorded contact slug from `_shared/scripts/site-draws.ts:801,817` then stays a URL fact only, so a recorded `contactus` titles "Contact" on replan.
2. `arch-plan-satellite-network/scripts/network-plan.ts:907-912` snapshot title preservation must skip contact and thank_you pages. Today `snapTitles` re-imports the recorded title by slug, which would carry an existing "Contactus" forward over the fix on every update replan.
3. Keep `titleize` for the remaining fallback kinds (service, about, blog_post drawn from slug pools). Their observed slugs are hyphenated phrases or single real words, and `titleize` is correct for both.

Cost: two small edits in two planning files. No pool schema change, no writer contract change.

Tests that prove it, existing: `arch-plan-satellite-network/test/site-draws-preview.test.ts:432` (fresh contact title is `Contact`; add a recorded `contactus` update case expecting slug `contactus`, title `Contact`), `arch-differentiate-satellite-anatomy/test/acceptance.test.ts:368,466` (its local `titleized()` mirror pins the old fallback for every kind, so this test must be amended for contact and thank_you and then proves the rest unchanged), `arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts:298` (record titles unaffected), `arch-plan-satellite-network/test/network-plan.test.ts` (snapshot title preservation; add the contact exemption case). Commands: `bun run test:satellite-anatomy`, `bun run test:satellite-network-plan`.

Consumers that break: the acceptance test's byte-level fallback assertion (intended). Existing networks are not repaired until replan; a network already carrying "Contactus" in sitemap, schema, brief and page keeps it until an update cycle replans that site, and the leaf should say so. No renderer change, since renderers read `display_title` from sitemap and page front matter they already receive.

### Rejected

- Pool build refuses hyphenless slugs. Measured wrong: 51 of 1310 fixture pool slugs are hyphenless and all are single real words (`testimonials`, `drains`, `valves`) whose titleized form is correct. Recorded slugs also never pass pool build again.
- Refuse the `titleize` fallback for any hyphenless slug at generate-sitemap. Same measurement kills it; it halts legitimate single-word pages.
- A network-plan check that the title "is words". No mechanical test separates `Contactus` from `Testimonials` without a dictionary, which is form checking that rots.
- Slug pools carry a reader title beside the slug. The general fix, at the highest price: `SlugEntry` (`arch-discover-providers/scripts/build-pools.ts:65`) is value plus source only, pool files validate against a frozen schema (`build-pools.ts:195-207`), 89 fixture pool files plus every origin pool would need the new field, and observations would need to record a title they do not currently capture. Pay this only if a hyphenless compound slug is ever observed outside contact.
- Content writer supplies the title. `display_title` is consumed before any writer exists: schema `name` at plan (`schema-mapper.ts` tokens) and chrome prep sources labels from it (`write-satellite-content/subroutines/phases/prep.md:54`).

### Evidence

- `source`: fallback chain and `titleize` (`generate-sitemap.ts:216-218,666-672`), contact slug from `input.contact_slug ?? 'contact'` (`:651-652`) with the pool removed for new plans (`:491-493`), thank_you titleized (`:704-712`), recorded slug replay (`site-draws.ts:801,817`), snapshot title preservation (`network-plan.ts:901-914`), brief title from `display_title` (`prepare-briefs.ts:275`). Read 2026-10-29.
- `probe`: fixture slug pools, 2026-10-29: 89 files, 1310 slugs, 51 hyphenless, all single real words. `titleize('contactus')` = "Contactus", `titleize('thank-you')` = "Thank You".
- `fixture`: the retired contact pool's 18 slugs are all hyphenated, which is why the class only surfaced through a real-world `/contactus/` observation in an origin pool.
- `intake`: #478, one site, blocked at network-review-verify with no repair route back to network-plan.

### Pitfalls

- P1: fixing generate-sitemap alone changes nothing for the reported network, because snapshot preservation wins on replan. Part 2 of the pick removes that.
- P2: a hyphenless compound slug in a service or about pool still titles badly and nothing mechanical catches it. Accepted residual risk, named here; the pool-carries-title option is the known price if it ever occurs.
- P3: home title already bypasses the fallback at `network-plan.ts:912` (persona business name), so home needs no change; a leaf that "fixes" it again would duplicate the owner.

### Unasked question

Should update replan preserve recorded titles at all for pages whose title was machine-derived rather than operator- or record-supplied? Preservation treats a derived value as a fact, which is how "Contactus" would survive its own fix.

## Q4. Form vendor name and repeated privacy line in contact copy (#474)

### What input can carry the vendor name (asked directly by the brief)

No declared framework input carries it. Traced channels, all `source` tier, 2026-10-29:

- The contact brief cannot: `prepare-briefs.ts:964` sets `contact_form_fact` to one fixed sentence naming no vendor, and the rest of the brief (`:930-972`) carries title, allowlist, facts, `provider_context` (local business providers, not the form backend), direction and voice fields. The fixture contact brief confirms the shape.
- `<site>/04-content/contact-form.json` with `{"provider":"formspark"}` exists in the origin repo per #474, but a framework-wide grep for `contact-form.json` in `.claude/skills` returns zero: no producer and no consumer in this repo. It can reach a writer only as ambient filesystem, since the writer works inside the `04-content` tree (`assemble-page.ts:337-345` walks to the `04-content` ancestor; bodies and briefs live there).
- Network config `supplied_facts` per site passes free strings into every brief (`prepare-briefs.ts:707,969`; shape at `content-weaver-contract.ts:371-375` is `author_name`, `narrator_headcount`, `background`). A `background` string could name a vendor. It is not form-specific and no test fixture does this.
- `.spec/shared/business/integrations/formspark.yaml` is the canonical provision receipt path (`_shared/schemas/forms-config.md:44`) and exists in client repos with real Formspark wiring, where satellite writers run. Also ambient, never spliced.
- The one framework-side constant across all 5 sites is the identical `contact_form_fact` sentence itself, which invites an explanation of how the form handles a message. A model filling that explanation can supply a known vendor name from its own prior.

### Pick

1. Leaf first reproduces one contact write from a current brief with no `contact-form.json` present, to separate ambience from model prior. Cheap, one page.
2. Extend the existing contact rule in `page-kind-contact.md:27,36`: the body names no form service or provider, and describes no data collection, storage or privacy handling. This removes the privacy line as a class rather than policing its repetition.
3. Deterministic backstop in assembly, scoped to contact pages: refuse a capitalized mid-sentence word that is not in the brief's proper-noun allowlist. Reason: the existing proper-noun check can never see this defect, because its pattern requires a run of two or more capitalized words (`assemble-page.ts:235`, duplicated at `content-weaver-contract.ts:1215`), and "Formspark" is one word. Contact pages have few legitimate proper nouns and all of them are allowlisted through the brief. Keep the general check unchanged for other kinds.

Tests that prove it, existing suites with new cases: `write-satellite-content/test/contact-no-reply.test.ts:104-115` (template text assertions, the proven pattern for contact rules), `test/prepare-briefs.test.ts:586-610` (`contact_form_fact` unchanged, so the brief is proven not to be the channel), `test/assemble-page.test.ts` (new contact refusal case; existing proper-noun cases at `test/prepare-briefs.test.ts:682-685` and `test/home-display.test.ts:120-121` must stay green). Command: `bun run test:satellite-content`.

Consumers that break: contact bodies in in-flight networks that name any unallowlisted capitalized service refuse on next assembly and route to the existing paragraphs repair. No frozen renderer impact. Sites with real business details on the contact page are covered only if those names reach the allowlist; entity_intake names flow through `supplied_facts` and fact publishers today, so the leaf must include one business-details fixture case to prove no false refusal.

### Rejected

- No change until the input is found. The framework-side trace is complete: there is no declared channel to remove. Waiting keeps a 5-of-5 fingerprint.
- Assemble-page refusal of the provider name read from `contact-form.json`. The file does not exist in framework-run networks, so the check no-ops exactly where the model-prior channel operates.
- A known-vendor word list (Formspark, Netlify Forms, Formspree, …). Grows forever and misses the next vendor; the allowlist inversion covers all of them with data the brief already carries.
- A new cross-site repeat check for the contact sentence. Verbatim repeat is already `cross_site_sentence_repeat` (`verify-network.ts:1436`) and same-claim-same-structure is already `cross_site_copy_review` under `subroutines/shared/cross-site-copy-rule.md`. Paraphrased sameness is judgment territory; forbidding the topic removes the need.
- Extending the two-word proper-noun pattern to single words for all page kinds. Correct in principle, but it changes refusal behavior for every kind and every captured body; wider than this report. Named as a candidate the leaf may measure, not assume.

### Evidence

- `source`: brief construction and `contact_form_fact` (`prepare-briefs.ts:963-965`), contact rules forbid no-form and delivery claims only (`page-kind-contact.md:27,36`), proper-noun two-word pattern (`assemble-page.ts:230-237`), renderer form action is the site's own thank-you path with no provider (`dev-render-satellite/scripts/site-dist.ts:288`). Grep for `formspark` in write-satellite skills: zero. Read 2026-10-29.
- `probe`: the two-word pattern against the #474 sentence, 2026-10-29: "through the Formspark form service" matches nothing; "the Formspark Form Service" matches. The shipped wording was guaranteed to pass.
- `fixture`: fixture contact brief carries no vendor and no `contact_form_fact` (older fixture), and its page claims "Your submission is read on this site", which current rules forbid, so fixtures neither reproduce nor guard this defect today.
- `intake`: #474, 5 of 5 contact pages, same idea, operator ordered removal everywhere.

### Pitfalls

- P1: reproduction may not trigger the vendor sentence from a clean brief, proving ambience in the origin repo rather than model prior. Parts 2 and 3 still hold under either result, because both operate on output, not input.
- P2: mid-sentence capitalization detection must not fire on sentence starts after periods inside abbreviations or on the pronoun "I". Bounded by scoping to contact pages and testing against the fixture contact body.
- P3: the same two-word gap exists for every page kind (any single invented brand passes). Out of this leaf's scope, recorded here so it is a decision, not an oversight.

### Unasked question

Why does every contact brief carry a form fact the writer must work around at all, instead of the brief simply not mentioning delivery? The fact exists to stop false delivery claims, but it also puts form handling on every writer's mind.

## Q5. Short chrome labels across sites (#475)

### Pick

Yes, they must differ, for label fields only. Change `isRepeatable` in `write-satellite-content/scripts/dedupe-chrome.ts:20-21` to be field-aware: `nav_labels:*`, `menu_label` and `not_found.return_link` are repeat-checked at any word count; prose fields (`not_found.heading`, `not_found.body`, `footer_line`, `strapline`) keep the 4-or-more-words rule. Reuse the existing pairwise `findChromeCollisions` and `chrome_copy_repeat` finding; the change is a deletion of an exemption for named fields, not a new checker. Update the one instruction line (`subroutines/shared/chrome-copy-instruction.md:28`) to say labels never repeat across a network. Field list comes from the single existing enumeration `chromeStrings` (`_shared/libraries/chrome-copy.ts:233-243`), so no new field registry.

Tests that prove it, existing: `write-satellite-content/test/dedupe-chrome.test.ts:69` currently pins the exemption ("ignores repeated strings under four words") and must flip for label fields while keeping prose behavior; `test/dedupe-chrome.test.ts:41,46,77,93,107` for the pairwise mechanics; `test/verify-network.test.ts:2634` currently pins "sites sharing only short labels produce no chrome_copy_repeat items" and must flip; `test/chrome-gate.test.ts`; `test-audit-satellite-network/test/chrome-repeat.test.ts` for the shared `compareChromeStrings` consumer; `bun run test:satellite-fixture-network`. Commands: `bun run test:satellite-content`, `bun run test:audit-satellite-network`.

Consumers that break: the fixture network today has `menu_label: "Menu"` on all 4 sites (`fixture` read, 2026-10-29), so fixture chrome files must be reworded or the fixture run goes red. Every existing network that re-verifies content gets `chrome_copy_repeat` on shared short labels and routes to the existing chrome repair unit; that is token cost per network, once. Renderer versions below 1.13.1 do not read `menu_label` from chrome copy, so variety there is invisible until repin, but nav labels are read under both chrome contracts (`chrome-copy.ts:24-33`), so the main gain lands everywhere. Package footers that repeat "About" per #475 are labeled from nav labels or `display_title` in the renderer; where the footer falls back to `display_title`, this change does not vary it, and the leaf should verify which source the footer uses at 1.13.1 rather than assume.

### Rejected

- Cap at N sites per label. An arbitrary number, a new counting rule instead of the existing pairwise one, and it licenses an exact fingerprint on N sites by design.
- Design judgment only (current state). Measured result is 5 of 5 "About" in #475 and 4 of 4 "Menu" in the fixture network. Judgment without a check converges on the conventional label every time.
- Remove the exemption for all chrome strings. Short prose fragments like a 3-word footer line would collide by chance and force strained rewrites; the fingerprint the operator named is labels.
- Per-route uniqueness only (same route, different sites). Weaker than needed: "About us" on site A's /about and site B's /our-story is the same visible fingerprint, and the existing checker is already cross-field.

### Evidence

- `source`: exemption text (`chrome-copy-instruction.md:28`), `isRepeatable` 4-word floor (`dedupe-chrome.ts:20-21`), gate and verify emit `chrome_copy_repeat` from it (`chrome-copy-instruction.md:49`), labels are 1-3 words and at most 22 characters and must keep the destination's meaning (`chrome-copy-instruction.md:26`), repair constraints already carry `min_words: 1, max_words: 3` (`verify-network.ts:1566`). Read 2026-10-29.
- `fixture`: 4 of 4 sites `menu_label: "Menu"`; nav labels already differ because routes differ, which shows writers vary labels when the destination forces it and converge when it does not.
- `intake`: #475, 5 of 5 "About", operator asked for "About us"-style variety. Carried context: satellite-package-seams assigned menu-label variety to this fork and renderer 1.13.1 now reads `menu_label`.

### Pitfalls

- P1: label invention gets strained at 10 or more sites for one route meaning. Real cost, paid in repair rounds. Mitigated by the meaning rule already in the instruction: the label must still describe the destination, so writers compose from route topic words, not synonyms of "About" only. If a network is large enough that honest labels run out, that is a sizing fact the operator should see, not a reason to exempt.
- P2: exact-match refusal does not stop near-identical labels ("About us" vs "About Us!") beyond normalization. `normalizeChromeString` already case- and punctuation-folds; the rest is judgment.
- P3: two sites in one network can legitimately share a city-name nav label ("Corrales") for the same-named section root. Under the pick that refuses, and the repair must differentiate by topic or omit the route from one site's nav selection (allowed under the routes contract). Named so the leaf tests it.

### Unasked question

The footer "About" in #475 comes from renderer package nav, not from a chrome.json footer field. Does the operator's ask cover every surface that prints an about label, including the `display_title` fallback, or only chrome.json? The fork scopes enforcement to chrome copy.

## Q6. Leaf split

### Pick

Three leaves, grouped by owning skill and shared files:

- L1 write-satellite-content: #477 + #474 + #475. All three edit this skill's scripts and templates, and #477 and #474 both edit `assemble-page.ts`, so parallel leaves would conflict on the same file for no parallelism gain. One test command proves the leaf: `bun run test:satellite-content` (plus `test:audit-satellite-network` for the chrome-repeat consumer).
- L2 planning titles: #478. Edits `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` and `arch-plan-satellite-network/scripts/network-plan.ts` only. Proved by `test:satellite-anatomy` and `test:satellite-network-plan`.
- L3 schema and render: #487. Edits `arch-discover-page-schema` templates, `slots.md`, `schema.schema.json` and `process.md`, renderer fill and refusal in `dev-render-satellite` with a new freeze, and the dist scan in `test-audit-satellite-network`. Proved by its own render and audit tests plus `test:satellite-fixture-network`, since `test:renderer-expectations` runs only at merge verify.

L1 and L2 are independent and can run at the same time. L3 is independent of both in files, with one real dependency: its renderer freeze must follow menu-photo-release's 1.13.1 freeze (at HEAD, `7cddfa8b55`) and take the next version, because two leaves cannot freeze into the same `renderers/` version line at once. Inside L3, the audit scan and the renderer fill must land together; scan-first fails every current network with no repair.

Cost: L1 is the largest leaf but each of its three changes is small and refusal-shaped; the merger cost it avoids is three leaves serializing on `assemble-page.ts` anyway.

### Rejected

- Five leaves, one per report, each carrying all five sources. #477 and #474 collide in `assemble-page.ts` and in the page-kind templates; #475 collides with both in verify. Sequencing five leaves through the same two files costs more process than the parallelism returns.
- One leaf for all five. The renderer freeze in #487 is the riskiest artifact in the chart (new version, expectations only at merge verify); bundling it with content and planning changes makes one unreviewable diff and one failure blocks all five reports.
- Split #487 into a templates leaf and a renderer leaf. Template deletions without the fill still ship the remaining markers; fill without deletions must refuse `comparison_table` and `faq_pairs` with no repair. The vocabulary and its consumer change in one step or not at all.

### Evidence

- `source`: shared-file map from the reads above, 2026-10-29: `assemble-page.ts` touched by Q1 and Q4 picks, `verify-network.ts` by Q1 routing and Q5, `generate-sitemap.ts` and `network-plan.ts` only by Q3, `site-dist.ts` bundled into frozen `render.js` for Q2.
- `source`: freeze state at HEAD `fcea18c252`: `issues/open/satellite-package-seams/menu-photo-release/` exists and 1.13.1 is frozen (`7cddfa8b55`), so L3's freeze is next in line, not concurrent.
- Carried lock (`intake` tier): `cheap` runs no render-satellite tests, so each leaf's own tests must prove its done-criteria; the three-leaf split maps each leaf to suites that exist today (`test:satellite-content`, `test:satellite-anatomy`, `test:satellite-network-plan`, `test:render-satellite`, `test:audit-satellite-network`, `test:satellite-fixture-network`).

### Pitfalls

- P1: L1's three changes all add refusals that existing captured and fixture bodies may trip (Q1 part labels, Q5 "Menu"). Removed inside the leaf by running the capture and fixture suites before review, not after.
- P2: if menu-photo-release has not landed on the branch L3 forks from, L3 freezes over a moving version line. Removed by naming the freeze base version in L3's contract at leaf start.
- P3: L2 alone does not unblock the reported sun-aesthetic network until that network replans. The leaf proves the mechanism; network repair is operator-side and should not be written as a leaf done-criterion.

### Unasked question

None of the five reports asks who repairs already-built networks (hand-renamed headings, "Contactus", shipped markers, vendor sentences). The chart should state once that all leaves change future output only, so no leaf quietly promises retroactive repair.
