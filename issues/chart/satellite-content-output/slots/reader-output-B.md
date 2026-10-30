# Reader-output blind notes, Slot B

2026-10-29. Source checkout HEAD when inspected: `fcea18c2521792f916fe9596ee98c6331b13d7a1`. No other slot's file in this chart was read. Only this return file was written in the repository. Probes used copied sources under a private `/tmp/reader-output-B-*` directory. No implementation tests were run.

Evidence tiers: T1 = executed probe of copied current source, T2 = current source or contract inspection, T3 = supplied report or carried finding. Proposed tests below distinguish existing coverage from extensions needed to prove a changed contract.

## Q1. Part-label headings and methodology

### 1. Pick, reason and cost

**D1:** Keep the existing catalog and assembly refusal. Canonicalize both catalog labels and headings by stripping the leading article after case, punctuation and whitespace normalization. Keep the catalog's agreement with the page-kind coverage lists. Cover the observed `Next step` and home-page `Footer` variants with explicit, kind-specific aliases in the same module, rather than a general stemmer.

Remove the literal `methodology` requirement from `assertMethodologyNote`. Keep the ranking-label requirement for top-N and comparison pages, the existing claim/source checks, and judgment of whether the explanation helps the reader. A label's presence is a mechanical floor, not proof of a useful explanation. Describe the methodology part as coverage to explain, without suggesting that its internal name is the heading.

Assembly owns exact label/alias refusals. Network judgment keeps its distinct job: repeated framing, near-label prose, and reader usefulness. It should not duplicate the exact-label dictionary. Cost: one normalization repair, two observed aliases, removal of a keyword test, and focused regressions.

### 2. Rejected options

- Renaming the catalog alone leaves article-present headings unhandled unless both sides are normalized anyway, and creates needless template churn.
- General singular/plural matching or fuzzy similarity invents a language classifier and risks rejecting specific reader headings.
- Removing methodology coverage entirely loses the reason a comparison ranks providers. A declared part alone proves no reader-visible explanation.
- Keeping a second exact-heading rule in verify creates another authority. Verify already reruns assembly.

### 3. Evidence and proof

T1, 2026-10-29: extracted current `normalizeLabel` returns unequal values for `Short answer` and `the short answer`, equal values for `The short answer` and the catalog label.

T2, same date: `write-satellite-content/scripts/{assemble-page.ts,page-kind-parts.ts,content-weaver-contract.ts}`; `subroutines/targeted/page-kind-{topn_list,comparison}.md`. The review-kind set is only `provider_review`, `topn_list`, `comparison`; the methodology check skips provider reviews. It is **not** imposed on every other page kind globally.

Existing proof surfaces, relative to `.claude/skills/`: `write-satellite-content/test/{assemble-page,content-weaver-contract,ranking-label-contract,verify-network,direction-instructions,reader-focused-copy}.test.ts`. Extend assembly's existing part-label cases across every catalog kind, article/no-article, punctuation, the two aliases, and a specific reader heading that must pass. Extend ranking-label tests with prose containing the label and sourced evidence but no `methodology`, plus missing-label failure. Run the real verify repair path on an already finalized bad heading.

### 4. Pitfalls and what removes them

- Existing finalized pages can newly refuse verification. Repair through the existing paragraphs/review lane, only for affected pages; do not rewrite read-only peers.
- `ranked-list.ts` and the top-N instruction require a heading ending in `ranked list`. Preserve a specific heading such as `Phoenix clinics ranked list`; refuse the bare internal label. Existing `test-audit-satellite-network/test/ranked-list.test.ts` and the assembly/link tests protect that consumer.
- A ranking label hidden only in a heading can still satisfy the remaining substring check. Use body prose for the retained floor and let the existing judgment assess the explanation; do not add another methodology-output artifact.
- Near forms beyond the two observed aliases remain judgment work. Do not claim normalization proves all semantic variants.

### 5. Missing question

Should a methodology explanation be mandatory on both top-N and comparison pages? My pick retains that existing coverage while removing the arbitrary required word.

## Q2. JSON-LD markers

### 1. Pick, reason and cost

**D2:** Compile content-dependent schema once at the renderer's page-input boundary, before either rendering route receives `schemaGraph`. Keep `02-schema/schema.json` as planned input, with one planner writer.

Use the existing page `meta_description` for descriptions and the page's rendered readable body text for `articleBody` and QAPage answer `text`. Reuse the renderer's Markdown expansion and text extraction rather than inventing regex conversion. Do not put Markdown or HTML into those text values. Preserve QAPage author, question and client bindings.

Remove the unproduced FAQ and ItemList additions from new templates and their obsolete slot declarations. For existing schemas, explicitly retire those known marker-backed auxiliary nodes during the same compilation. Remove whole empty FAQPage/ItemList nodes and any references to them, not merely their content property. Keep nodes that already contain real values. Description aliases, including the misleading `expert_bio` description on an AboutPage, become the page summary rather than an invented biography. Unknown markers halt with site, slug and property path.

Add the marker refusal to the existing emitted-JSON-LD audit too. This is necessary because frozen renderers bypass the new compiler. Share marker recognition, not a second resolver. Cost: a compiler over existing data, template/slot contraction, one renderer release, and an output refusal. No new writer evidence schema or content-phase writer of planning artifacts.

### 2. Rejected options

- Content finalize mutating planning schema introduces a second artifact owner and freshness work. The renderer already has the current page content.
- Implementing all declared slots requires new FAQ/list/bio producers and output contracts merely to honor unused promises. Remove those unsupported promises.
- An audit scan alone catches the failure but provides no producer that can clear it.
- Deleting every content field loses useful answer text, and deleting `acceptedAnswer.text` would undermine the existing QAPage contract.
- A resolver-only renderer change leaves old pinned bundles able to emit markers without refusal.

### 3. Evidence and proof

T1, 2026-10-29: copied `jsonLdBlock` emits an unresolved `content-weaver:contact_body` value. Recursive inspection of copied templates found **43 occurrences, 15 distinct slots, in 23 templates**: 31 descriptions, two article bodies, eight ItemList properties, one FAQ `mainEntity`, and one nested answer `text`. The Question's nine-used-slot inventory misses local-QA markers. `slots.md` lists 19 slots.

T2, same date: `arch-plan-satellite-network/scripts/schema-mapper.ts` preserves `$ref`; `dev-render-satellite/scripts/site-dist.ts` already loads body and `meta_description` and passes the planned payload onward. `render-page.ts` serializes it. `arch-discover-page-schema/process.md`, Downstream Contracts, assigns an unimplemented resolution step. Both pooled and package routes need the same compiled graph.

Existing proof surfaces: `arch-plan-satellite-network/test/{schema-mapper,network-plan,artifact-contracts}.test.ts`; `dev-render-satellite/test/{render-page,site-dist-frontmatter,site-package-render,render-pinned-runtime,renderer-pair-release,record-expectations}.test.ts`; `test-audit-satellite-network/test/run-fixtures.ts` schema-validity cases. None currently proves complete marker resolution. Extend these with every actual marker, correct scalar types, nested answer text, real list preservation, retired auxiliary-node/reference removal, and an unknown-marker halt. Add emitted-marker rejection cases to the existing audit fixture runner, including old pinned output. Prove both rendering routes through the new frozen bundle. Run `test:renderer-expectations`, not only source tests.

### 4. Pitfalls and what removes them

- Existing pins, including reported `1.11.2` and `1.12.1`, and frozen `1.13.1`, do not change when source changes. Leave their bytes intact. Freeze a version after `1.13.1`, and use the existing explicit upgrade path for affected sites. A new audit refusal on an old pin must identify this route.
- Already built distributions are unchanged until rebuilt. Existing-network acceptance must include a saved legacy schema rebuilt after upgrade, without replanning, route changes or hand-editing hundreds of payloads.
- Silent generic pruning could conceal future mistakes. Retire only the enumerated legacy optional structures; unknown markers fail. Preserve identity hashes, node ids, top entities, type purity and resolved fields.
- This deliberately reduces advertised structured data until a real producer exists. It does not claim FAQ/list rich-result coverage. The operator must see that tradeoff in the final shape.

### 5. Missing question

Is FAQ/ItemList structured data a required product outcome today? No supplied requirement establishes it. If it is, fund a typed producer explicitly instead of pretending Markdown inference supplies one.

## Q3. Reader titles

### 1. Pick, reason and cost

**D3:** Remove slug-derived title authority. Functional pages get explicit page-kind titles at planning: Home, About, Contact Us and Thank You. Their routes stay independent, including recorded `/contactus`. Preserve existing record, question, topic, provider, city and geo title authorities.

For the remaining content kinds that still draw bare slug pools, notably service and blog_post, reuse the existing page-record pattern with a sourced reader title beside the slug. Do not create a second title producer in content writing. Existing pools need explicit titles at that boundary; do not guess how a hyphenless slug splits. Cost: a small functional-title mapping and extension of the existing record path for the remaining content pools, with a stated migration for saved pools.

### 2. Rejected options

- Rejecting every hyphenless slug rejects valid single words and brands and cannot distinguish `contactus` from a legitimate word. It also misses recorded routes.
- Teaching `titleize` word segmentation adds permanent guessing.
- Letting the writer rename the page makes sitemap, schema and body disagree until another synchronization step is added.
- A late “title is words” check has no reliable dictionary and catches the defect after its owning phase.
- Fixing only new contact plans leaves the exact reported update path live.

### 3. Evidence and proof

T1, 2026-10-29: copied current `titleize('contactus')` returns `Contactus`.

T2, same date: `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` `RECORD_KINDS`, slug selection and `display_title`; `_shared/scripts/site-draws.ts` preserves the recorded contact slug. Record kinds currently cover article, topic_hub, topn_list and comparison, not every content kind. `arch-discover-providers/scripts/build-pools.ts` is the existing pool producer to extend.

Existing proof surfaces: `arch-differentiate-satellite-anatomy/test/{acceptance,page-records-e2e,question-records}.test.ts`; `arch-plan-satellite-network/test/{site-draws-preview,network-plan,appended-page-records-e2e,schema-mapper}.test.ts`; `arch-discover-providers/test/{build-pools,pool-parity}.test.ts`; `write-satellite-content/test/{prepare-briefs,prepare-briefs-live-plan}.test.ts`; `dev-render-satellite/test/{render-frozen-titles,site-dist-frontmatter}.test.ts`. Extend the existing plan-to-brief chain with a recorded `contactus` route and an unrelated hyphenless content slug with an explicit title. Assert the same title reaches sitemap, schema, brief, page front matter, rendered h1 and title. Preserve deterministic record selection and peer exclusion.

### 4. Pitfalls and what removes them

- Saved pool shapes and exact planning hash baselines will change. Migrate the remaining recordless content pools once, retaining their slugs, then rerun the existing baseline and determinism cases. Do not invent a title for an old compound slug.
- Existing finalized pages and schema files do not repair themselves on a code update. Use the owning planning/content route on affected networks and rebuild. Include an actual saved-network update in acceptance.
- Frozen renderers already consume planned title strings. Data-only title fixes need no new renderer release, but the frozen-title test must prove this. Do not move pins for this leaf.

### 5. Missing question

Which remaining content pool kinds can legally lack a sourced title? My pick is none; functional pages are the only kind-derived titles.

## Q4. Vendor name and repeated privacy copy

### 1. Pick, reason and cost

**D4:** Trace the current writer input before claiming the first-write cause. State the contact output rule once in the contact subroutine: omit form-provider names and unsupported data-handling/process explanations. Keep `contact_form_fact` as a constraint against false delivery claims, not text every site must print. Reuse the existing exact-repeat floor and reader-focus/framing judgment for repeated privacy copy. Do not add a vendor blacklist or a new sidecar dependency to assembly.

There is a confirmed **replay channel**: `write-satellite-batch/SKILL.md`, Work, reads `work.items[].path` for review and repair. A previously contaminated `<network>/site-N/04-content/pages/<contact-slug>.md` therefore gives the vendor name back to the writer. The source body named by the report is `<network>/site-N/04-content/bodies/<contact-slug>.body.md`. Repair must remove the contaminated sentence, not retain it as supplied fact.

Cost: one contact guidance correction plus a captured real or reproduced writer-input trace and output review. No new provider registry.

### 2. Rejected options

- Reading the vendor from `contact-form.json` just to blacklist it makes the writer/assembler depend on a legacy file the current code does not otherwise consume.
- A hardcoded `Formspark` ban treats one spelling as the problem and misses another vendor or a paraphrased privacy claim.
- A contact-sentence-specific repeat checker duplicates existing exact and semantic comparison paths.
- Declaring the current upstream cause fixed or confirmed from the old five bodies is unsupported.

### 3. Evidence and proof

T2, 2026-10-29: `write-satellite-content/scripts/prepare-briefs.ts` supplies only “The page renders a contact form whose messages are not delivered.” `subroutines/targeted/page-kind-contact.md` carries that constraint. Current satellite writer/planner/renderer source searches found no `contact-form.json` consumer or Formspark injection. The batch's permitted review/repair input path is a verified contract, not proof that the original run used that mode.

T3, supplied #474: `seo/satellite-network/sbb-scarsdale-ny-2026-q4/site-N/04-content/contact-form.json` contains `provider: formspark`. This **can** expose the name to an agent that reads it, but I did not obtain that consumer file or a tool trace proving such a read. No verified first-write vendor input was found. Do not upgrade this candidate to a root-cause finding.

Existing proof surfaces: `write-satellite-content/test/{prepare-briefs,contact-no-reply,reader-focused-copy,cross-site-copy-rule,verify-network}.test.ts`, plus `writer-handoff-no-layout-key.test.ts` for the existing bounded handoff pattern. Existing contact tests prove constraints/context shape, not generated vendor-free prose. Acceptance needs the actual permitted input list and injected context, a fresh contact write, and a review/repair seeded with the reported vendor sentence. Judge the resulting saved body for vendor disclosure, unsupported privacy claims and paraphrased repetition. Exercise the existing repeat/repair path with two affected sites and a read-only peer.

### 4. Pitfalls and what removes them

- If an actual injected input carries the vendor, remove that transport detail at its writer-facing projection. Keep deployment configuration available to its real consumer. The trace determines that edit.
- Existing page text is itself an input on updates. Explicitly test repair of contaminated content and the resulting hashes through the normal assembly path.
- A fact constraint can become repeated prose. Require omission of irrelevant form-operation narration rather than synonyms of the same sentence.
- Current form behavior differs from the old report's delivery claim. Preserve the present no-delivery constraint; this leaf does not change form behavior or renderer pins.

### 5. Missing question

Can the originating contact brief, injected context and writer read trace be recovered? That is required to identify the original channel. The guidance/output repair can proceed without pretending it has been recovered.

## Q5. Short chrome labels

### 1. Pick, reason and cost

**D5:** Honor the operator's explicit variety requirement. Compare authored chrome strings regardless of word count, using the existing normalized comparator. Delete both four-word filters: the one in writer `dedupe-chrome.ts` and the one inside audit `compareChromeStrings`. Keep same-site reuse legal. No arbitrary repeat cap or new label catalog.

Include about/contact nav labels, `menu_label`, and authored footer navigation labels. Renderer-owned Skip/Close controls stay outside this authored-copy contract. Reuse nav labels in generated navigation; for independently authored package footer links, compare actual rendered labels using the existing HTML parser and the same comparator. The audit must stop skipping package sites for this outcome. Do not add a second footer-label JSON schema.

Use the same collision function at prep and verify, with unaffected ledger peers read-only. Cost: deletion of duplicate exemptions, wiring the existing check into prep, and closing the package-output gap. Readability and truthful destination meaning remain judgment requirements.

### 2. Rejected options

- Judgment alone retains the current deliberate exemption and does not implement the stated requirement. My earlier opening-map preference for judgment does not settle this explicit product choice.
- A repeat cap needs an arbitrary number and still accepts the reported convergence.
- Removing only the writer filter leaves the audit comparator's filter intact, so nothing changes.
- Checking only chrome.json can pass while a saved package still prints `About` in its footer or an older renderer still prints `Menu`.
- A synonym allocator or finite catalog adds state and capacity rules the writer does not need.

### 3. Evidence and proof

T2, 2026-10-29: `write-satellite-content/scripts/dedupe-chrome.ts` filters before importing `compareChromeStrings` from `test-audit-satellite-network/scripts/chrome-repeat.ts`; that comparator independently filters again. `check-chrome-set.ts` only parses per-site shape and nav contracts: contrary to the Question's implication, prep currently performs no cross-site collision pass. `chrome-repeat.ts` skips sites with packages. `site-package-render.ts` uses chrome nav labels/menu text but expands the authored chrome document verbatim, so footer labels can be separate text.

Existing proof surfaces: `write-satellite-content/test/{dedupe-chrome,chrome-gate,verify-network}.test.ts`; `test-audit-satellite-network/test/{chrome-repeat,package-audit,verify-rendered-review}.test.ts` and `test/run-fixtures.ts`; `dev-render-satellite/test/{package-menu,menu-photo-release,render-frozen-nav,site-package-render}.test.ts`. Replace the existing short-repeat-pass expectations with refusals. Prove case/punctuation normalization, cross-field matches, same-site reuse, affected-versus-read-only attribution, prep refusal, and distinct valid labels passing. Add a package fixture whose JSON is distinct but whose rendered footer repeats. The current tests do not prove that output case.

### 4. Pitfalls and what removes them

- Existing saved networks can fail at their next prep/verify/audit. Repair affected authored labels against all peers; do not mutate peers or silently exempt old data. Prove a readable set for the network's actual site count before handing off the leaf.
- Frozen package renderers before `1.13.1` can still hardcode Menu even with distinct JSON. Use the existing explicit upgrade path to at least `1.13.1`; never patch frozen bundles. This policy/audit change itself need not create another renderer version.
- Distinct short labels can still be poor navigation. Keep the 22-character and destination-meaning constraints and review the rendered result. Uniqueness is a floor, not a synonym contest.
- If a package lacks chrome.json, derive its rendered authored labels rather than inventing a required JSON file or retaining the current audit skip.

### 5. Missing question

Does the operator permit any repeated authored navigation label, such as Home? No exemption is supplied, so the leaf should not invent one.

## Q6. Leaves

### 1. Pick, reason and cost

**D6:** Five behavior-focused leaves: L1 headings/method coverage (#477), L2 schema compilation and emitted-marker refusal (#487), L3 title authority (#478), L4 contact input trace and output contract (#474), L5 chrome variation (#475). Keep all five intake sources available as shared context, but give each leaf its own relevant source and acceptance outcome. #434 stays recorded only and is absent from leaf sources.

The fixes have different owners, compatibility effects and proof. One leaf per report is justified here by those boundaries, not by a general rule about report count. Cost: five reviews, with smaller independent diffs. L4 must not claim the original vendor channel is identified without evidence.

### 2. Rejected options

- Grouping #474/#475/#477 merely because they touch one skill combines an input investigation, network policy and local assembly invariant without sharing a fix.
- One broad output leaf makes unrelated saved-network migrations and one frozen release block every result.
- Making every leaf depend on the renderer freeze adds false dependencies. Only L2 changes renderer schema behavior. L5's old-pin output proof relies on the already delivered menu behavior.

### 3. Evidence and proof

T2/T3, 2026-10-29: the owned surfaces and existing tests are listed under Q1–Q5; carried `satellite-package-seams/menu-photo-release` explicitly excludes label variety and freezes `1.13.1`. L2 must land after that freeze and preserve it byte-for-byte. If another unlanded renderer change exists, coordinate one subsequent freeze rather than creating competing versions.

There is no existing test that proves a chart's leaf count. Each leaf must run the tests named for its changed behavior, extended with the missing reproduction. Use `test:satellite-content`, `test:satellite-anatomy`, `test:satellite-network-plan`, `test:provider-discovery`, `test:render-satellite` and `test:audit-satellite-network` only where its diff requires them. L2 additionally needs `test:renderer-expectations`. The carried `cheap` route supplies none of this proof by itself.

### 4. Pitfalls and what removes them

- L1 and L4 can touch the contact instruction; L2 and L5 can touch audit files. Assign ownership by changed function and rebase small diffs, not by merging the leaves into one.
- L3 changes planning fixtures that L2 may also exercise. Preserve separate outcome tests and rerun shared planning fixtures after both land.
- Framework delivery does not upgrade consumer pins or regenerate saved artifacts. Each applicable leaf names the owning rerun/upgrade route and proves one saved-input case; do not claim existing deployed networks changed.

### 5. Missing question

Is an originating consumer repository available for L4's input trace and L2/L3's saved-network acceptance? If unavailable, label a faithful fixture as reproduced evidence and keep the original first-write cause unverified.
