# Intake: satellite-sourced-names

## Scope

Satellite writers can name publishers and brands their own sourced facts name, and comparison pages have facts for what they compare.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#921
- GitHub: Tamdoma/tamdoma-framework#922
- GitHub: Tamdoma/tamdoma-framework#925
- Operator: door message 2026-11-28 (switch-on, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#921

# Satellite writers still print bare hostnames ("aad.org", "my.clevelandclinic.org") as sources after #635: all 450 citations omit the optional publisher, so every topic fact falls back to the URL host with no check

Source: Tamdoma/tamdoma-framework#921
URL: https://github.com/Tamdoma/tamdoma-framework/issues/921

Origin repo: MDConsultingNY/lily-oak-wellness-spa

Unverified intake.

## Observation

On satellite-network-v2 network `lily-oak-haverford-pa-2026-11`, researched and written on release a1fa171e27288d9d672cfb16114a0d35421dc4e6 on 2026-11-24 (after #635 closed on 2026-11-17), writers still could not name source publishers. They used bare hostnames in body prose instead.

- `00-network/citations.json` has 450 citations, and 0 of them carry `publisher`. Example entry: `{"title": "Chin Augmentation | Facial Plastic and Reconstructive Surgery | Stanford Medicine", "url": "https://med.stanford.edu/...", ...}` with no publisher field.
- Across all 10 sites' `04-content/briefs/*.json`, 223 of 223 `topic_facts[].publisher` values are hostnames, for example `www.aad.org` and `my.clevelandclinic.org`.
- The briefs' `proper_noun_allowlist` lacks the natural names. `site-10/04-content/briefs/should-i-apply-self-tanner-in-sections.json` has 33 entries and none of them is "American Academy of Dermatology".
- Shipped prose, links stripped: 201 page bodies carry 319 bare-domain mentions. The most common are `aad.org` (64), `clevelandclinic.org` (53), `my.clevelandclinic.org` (40), `www.aad.org` (24) and `www.healthline.com` (18). Examples: "guidance on aad.org reads: ..." (site-10 `should-i-apply-self-tanner-in-sections`), "According to my.clevelandclinic.org, there are many different brands of lip fillers." (site-7 `which-lip-filler-brands-are-commonly-used`).
- The content-review handoff had to call this out across the network: "writers replaced publisher names the proper-noun check rejected with bare domains (for example aad.org, my.clevelandclinic.org)". Review could only reword within the same allowlist, so the hostnames stayed. The pages are live.

## Location

satellite-network-v2 `network-research` → `content-prep` → `content-writing`.

- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts:469`: `publisher: citation?.publisher ?? capture.publisher ?? new URL(capture.final_url).hostname`
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md:36`: citations are `{url, title, source_url, observed_at, probe}` "plus optional `publisher`"
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts:654`: publisher is copied only when present
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `buildPageProperNounAllowlist`: the comment says "No name is ever derived from a URL host"

## Reproduction

Run `network-research` for a new network. The research agent writes citations without `publisher`, which is allowed. Then run content-prep and content-writing. Every topic fact's publisher is the URL host, and writers either cannot name the publisher or print the host. Frequency: every citation on this network.

## Expected behavior

Not provided by the reporter. #635's expectation was that writers can name publishers like "Cleveland Clinic" and "American Academy of Dermatology" in prose.

## Urgency

Medium. Live satellite pages read as machine-made: "according to my.clevelandclinic.org" appears on most pages of a 10-site network, and the same pattern repeats across sites. No workaround inside the walk. Fixing it after the fact needs research-level edits to citations and a content rerun.

## Suspected cause

Agent's view. #635's fix made the natural name depend on an optional field, `citation.publisher` or a capture `--publisher`. Nothing requires the research agent to fill it, and nothing reports when it is missing. When the field is absent, `topic-facts.ts:469` falls back to the hostname without telling anyone. Contributing: no check in `build-pools.ts`, `topic-facts.ts` or verify flags hostname-only publishers. The capture titles, for example "... | Stanford Medicine", carry the name but are not used for topic-fact publishers.

Files read: the four locations above. These are the consumer's vendored copy from release c0a508e25, and the same lines were in use on a1fa171 when the network ran. I did not diff the two releases for these lines.

Not inspected: whether the research subroutine prose tells the agent to fill `publisher` anywhere other than line 36. The research run's own log was not read.

Related reports: Tamdoma/tamdoma-framework#635, closed 2026-11-17 and delivered, which is the same symptom and this is a recurrence after its fix. Tamdoma/tamdoma-framework#559, closed, which covers dilutor publishers. Tamdoma/tamdoma-framework#876, open, about place names in required_facts and a different allowlist gap. Searched `citation publisher`, `hostname publisher`, `buildPageProperNounAllowlist`, `proper-noun publisher`, state all, limit 4-6.

## Source: Tamdoma/tamdoma-framework#922

# Satellite page proper-noun allowlist omits names inside the page's own topic-fact excerpts, so "which lip filler brands" cannot name Juvederm or Restylane its only fact cites

Source: Tamdoma/tamdoma-framework#922
URL: https://github.com/Tamdoma/tamdoma-framework/issues/922

Origin repo: MDConsultingNY/lily-oak-wellness-spa

Unverified intake.

## Observation

On satellite-network-v2 network `lily-oak-haverford-pa-2026-11` (release a1fa171e27288d9d672cfb16114a0d35421dc4e6, 2026-11-24), site-7's page `which-lip-filler-brands-are-commonly-used` ships without naming a single brand.

- The brief (`site-7/04-content/briefs/which-lip-filler-brands-are-commonly-used.json`) has one topic fact. Its excerpt is: "There are many different brands of lip fillers, including Juvederm®, Restylane® and Perlane®."
- The brief's `proper_noun_allowlist` contains no entry for Juvederm, Restylane or Perlane.
- The writer reported that assembly rejected Juvederm and Restylane as unknown proper nouns. The live body now says only: "According to my.clevelandclinic.org, there are many different brands of lip fillers." The page title asks a question that the sourced fact answers, and the page cannot repeat that answer.
- The content-review handoff flagged it: "names no brands because assembly rejected Juvederm and Restylane, so the page does not answer its own question". Review could only narrow the page. It could not restore the names.

## Location

`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `buildPageProperNounAllowlist`. Its inputs are the site list, title subject entities, `extra` (topic-fact publishers), dilutor title runs, dilutor citation publishers and regions. It is called from `.claude/skills/write-satellite-content/scripts/assemble-page.ts:330` and `.claude/skills/write-satellite-content/scripts/verify-network.ts:635`.

## Reproduction

Any satellite page whose topic-fact excerpt names a product, brand, device or organization that is not in the site allowlist or a dilutor title. Write a sentence repeating that name, then run `assemble-page.ts`. It flags the name as an unknown proper noun. Frequency: seen on this page. I did not survey other pages.

## Expected behavior

Not provided by the reporter. A name that appears verbatim in a page's own captured, sourced excerpt is a sourced fact, so a writer should be able to repeat it.

## Urgency

Low to medium. Question pages about brands, devices or products (for example filler brands, laser devices or FDA-cleared products) can't give their sourced answer and end up thin. Workaround: none in the walk. The page ships narrowed.

## Suspected cause

Agent's view. `buildPageProperNounAllowlist` never draws names from the page's `topic_facts[].excerpt` text, though those excerpts are verified against captures in `topic-facts.ts` (`TOPIC_FACTS_EXCERPT_ABSENT`). Contributing: `unknownProperNoun` strips markdown link text before scanning, so a name passes only inside a link anchor and fails in plain prose.

Files read: `content-weaver-contract.ts` (`buildPageProperNounAllowlist`, `unknownProperNoun`), `assemble-page.ts:322-330`, `verify-network.ts:635`, `arch-discover-providers/scripts/topic-facts.ts:455-475`. These are the consumer's vendored copy from release c0a508e25.

Not inspected: whether the brand symbols (®) in the excerpt would also need normalizing for a match. I did not count how many other pages on the network lost excerpt names.

Related reports: Tamdoma/tamdoma-framework#921, open, filed alongside this one. Publisher names fall back to hostnames: a different allowlist input but the same allowlist builder. Tamdoma/tamdoma-framework#876, open. Place names in required_facts are missing from allowlists, a different source of names. Tamdoma/tamdoma-framework#635, closed, about publisher names. Searched `proper_noun_allowlist excerpt`, `proper noun excerpt`, `Juvederm`, `brand names allowlist`, `buildPageProperNounAllowlist`, state all, limit 4-6.

## Source: Tamdoma/tamdoma-framework#925

# Satellite comparison pages get product-comparison titles ("Juvederm, Restylane and Radiesse compared") but receive no topic facts, so they compare provider listing wording only

Source: Tamdoma/tamdoma-framework#925
URL: https://github.com/Tamdoma/tamdoma-framework/issues/925

Origin repo: MDConsultingNY/medspa-810

Unverified intake.

## Observation

Live network `medspa810-sudbury-ma-2026-11` (project MedSpa 810), release `c0a508e251b3ebf560b1192cdd4d9c2acead81ab`, site-4 (review site). Two `comparison` pages carry product-comparison titles:

- `/laser-hair-removal-near-framingham/ndyag-or-ruby-on-darker-skin`, titled "Nd:YAG or ruby laser on darker skin". Brief `subject`: "Nd:YAG compared with ruby laser on darker skin".
- `/filler-providers-sudbury-wayland/juvederm-restylane-radiesse`, titled "Juvederm, Restylane and Radiesse compared". Brief `subject`: "Filler brands offered at cosmetic practices".

Both briefs (`seo/satellite-network/medspa810-sudbury-ma-2026-11/site-4/04-content/briefs/<slug>.json`) have `page_kind: "comparison"` and `topic_facts` with 0 entries.

The 2026-11-24 content review (`.spec/workspaces/seo/logs/writing/write-review-copy/2026-11-24-content-review-medspa810-sudbury-ma-2026-11.md`, Open item b) says the pages "carry no product facts on Nd:YAG, ruby, Juvederm, Restylane or Radiesse. They compare providers' listing wording only, because no topic_facts were supplied."

Burlington (`medspa810-burlington-ma-2026-11`) showed the same pattern on site-4 comparison pages: `ipl-vs-laser-resurfacing`, `diode-vs-nd-yag`, `med-spa-vs-day-spa`.

A citation or topic-facts refresh cannot fix these pages, and renaming them changes live URLs.

## Location

- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts:36` (`TOPIC_PAGE_KINDS`) and `:314` (filter building `topic_pages`)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md` (comparison writer inputs)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts:169,475` (comparison page records)
- Blueprint `satellite-network-v2`, phases provider discovery (topic facts), content-prep, content-writing

## Reproduction

1. Run a satellite network with a `review_or_comparison` site whose page records include `comparison` pages with product or treatment subjects.
2. Inspect the comparison briefs: `topic_facts` is empty.
3. Read the written pages: they compare providers' listing wording, not the named products.

Frequency: every comparison page with a product subject seen so far (2 in Sudbury, 3 in Burlington).

## Expected behavior

Either comparison page records draw only provider-comparison subjects and titles, or comparison pages with a product subject get topic facts and the comparison writer uses them.

## Urgency

Thin pages that promise product comparisons ship on every review site. Known workaround: none. A facts refresh does not reach comparison pages, and a rename changes live URLs.

## Suspected cause

Supported hypothesis. Main condition: `topic-facts.ts:36` sets `TOPIC_PAGE_KINDS = ['blog_post', 'article', 'topic_hub', 'question_detail', 'topic_cluster', 'geo_cluster']`, and `boundFactsInput` (`:314`) filters `topic_pages` to those kinds, so no facts are ever judged for `comparison` pages. Contributing condition: `page-kind-comparison.md` splices only `provider_records`, `ranking`, `subject`, `proper_noun_allowlist` and dilutors, so even a filled `topic_facts` would not reach the writer through this template. The pattern that allowed it: `build-pools.ts` accepts `comparison` page records (`RECORD_PAGE_KINDS`, `:169`) with checks only on slug and title uniqueness and grouping (`:475`), so a product-subject title is admitted for a page kind whose inputs can only compare providers.

Whose view: reporter (topic-facts and template cause) and agent (confirmed by reading the files and the two briefs, added the build-pools admission point).

Files read: `topic-facts.ts` (lines 20-60, 300-325), `page-kind-comparison.md`, `build-pools.ts` (lines 169, 465-490), the two site-4 briefs (`page_kind`, `subject`, `topic_facts` length), the review log Open item. These are the consumer's installed framework copy at the stated release, not the destination source.

Not inspected: where comparison titles and subjects are produced (the pool observation or record writer upstream of `build-pools.ts`), and whether `prepare-briefs.ts` would pass `topic_facts` to comparison units if they existed. A comparison writer path that already reads `topic_facts` elsewhere would weaken the contributing condition. The Burlington briefs were not opened.

Related reports:
- Tamdoma/tamdoma-framework#380 (closed): same symptom for `info_or_blog` and `local_qa` pages, whose fix added topic facts for other page kinds but not `comparison`.
- Tamdoma/tamdoma-framework#923 (open): no command adds refresh ideas for thin live pages. Different defect, same affected networks.
- Tamdoma/tamdoma-framework#922 (open): proper-noun allowlist omits brand names in topic-fact excerpts. Would also block Juvederm/Restylane once facts reach comparison pages.

Searched Tamdoma/tamdoma-framework, states all: author @me created since 2026-11-23 (limit 50), "comparison topic facts" (limit 10), "TOPIC_PAGE_KINDS" (limit 10), "comparison page-kind-comparison" (limit 10).

## Source: operator door message 2026-11-28 (switch-on)

I just pulled a bunch of issues, seventy-two. You need to categorize them, consolidate them. Do it with the help of two helper consultant slots.Slot B will be Claude Fable 5.2 medium effort. Slot C will be AGY, Neon High Effort. Full Autopilot Mode. Lifecycle route. Think about all the issues from the systems perspective and consult with consultants. Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance. After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent.

## Agent findings

Split of the 2026-11-28 pull (56 new reports, #883-#940) by A at the signposts; see issues/chart/local-landing-services/forks/signposts.md (Taken 2b). 16 pulled reports already owned by earlier charts were skipped (#650 #677 #682 #723 #787 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858).
