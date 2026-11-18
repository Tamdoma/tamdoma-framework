# Slot A notes: four forks (2026-11-15)

## wireframe-unit

Q1 pick (c) two layers. Design compositions and Astro templates are per template (`arch-create-ia/SKILL.md` Step 3.5, `design-create-compositions`), the writer writes per page, and S17 gives one read per page. The template section list (public `wireframes/<stem>.md`, ordered ids) is built from the pooled reads of that template's read pages; each read page gets a brief keyed by those ids. A page with a `serp` object whose template has one page (homepage, a CUSTOM page with a query) gets its own list. Per-page variation is content only (directive, brief, UI, depth, banned topics), never structure, so design and build stay per template. Cost: a page whose own read argues for a section its template lacks can only carry it inside an existing section's brief. Rejected (a): one structure per page breaks per-template compositions and multiplies design work. Rejected (b): one pooled brief loses the per-service evidence the writer needs (bed bugs vs mice differ).

Q2 pick: public markdown unchanged (numbered ids only; the section-contract hook parses any numbered line as a section, so fields cannot go there). Per-page brief YAML `_page-briefs/<route-key>.yaml` beside the existing `_section-source-map/<stem>.yaml`, which keeps source tiers per template. Fields kept: `heading_directive`, `resolution_brief` (first sentence answers), `ui_elements` (structural blocks only: table, accordion, numbered_list, bullet_list, image_slot, video_slot, decided by the model from what the section must resolve), `depth_word_range` (script median of words under matching competitor headings, non-outlier winners; fills write-content's producer-less `word_count_targets`), page-level `banned_topics`. Dropped: media counts (P-W1: no source). Rejected: enrich the public file (breaks the hook and every list parser).

## evidence

Q1 pick: parse every organic result 1-20 of each read (cheap: $0.003 per page read, P28 $0.00015/page); the digest carries IA's competitor mark per URL. Consensus denominator = IA-marked real competitor pages in 1-10; unmarked pages in 1-10 (forums, small sites) feed information-gain triggers; 11-20 feeds S1 and banned topics. One classification, done once by IA. Needs the marks file shape ia-skill-revamp lands ("Open for the plan" there), so the wireframe leaf is blocked-by ia-skill-revamp and its design names that file as an `Open for the plan:` read. Rejected: a second model classification (two answers to one question).

Q2 pick: digest per page = position, mark, headings (level, text), words per heading, table present, first ~200 characters under each heading, capped per page and per read by settings. UI blocks are the model's call from section purpose, with tables backed by competitor `table_content` or by ≥3 options × ≥2 criteria named in the text (S5 default). Rejected `instant_pages` (page-level image count maps to no section), `raw_html` (extra call type plus HTML parsing for counts the writer cannot use), extending the Haiku reader (changes a handed-off skill for low value).

Q3 pick: the model tags each digest page with the topics it covers (lock topics plus its candidate clusters); a script counts and applies named defaults: winners = top 5 real-competitor pages; "consistent on page 2" = present on ≥3 of the parsed 11-20 pages; punished = consistent on page 2 and on 0 winners. The script returns drops; the model records each lock drop in the sidecar's `omission_waivers` under a new tier `gbp_lock` with the counts, and banned topics in the brief with the same counts. Settings: one wireframe settings file in the wireframe skill with each number and its source; nothing duplicated from the keyword settings file.

Q4 pick: leave SERP features out. S8 removed DataForSEO SERP; FAQ rich results are gone; extending the reader is a new leaf on a handed-off skill. Record in Off route.

## stops-locks-trust

Q1 pick: per-unit status in the existing manifest (`complete`, `stopped`, `skipped_captcha`), merge refuses `stopped`, the phase halts at the end listing stopped pages with reason; the operator supplies a query or waiver and reruns them through the `targeted` route. CAPTCHA-skipped pages build from the pattern library like fixed pages and are listed. No new checkpoint (S19). "Thin" = fewer than 3 parsed real-competitor pages in 1-10 (settings).

Q2 lean: the brief marks the section carrying each lock (`lock: <key>`); the up-link fragment is resolved after writing from that section's written heading slug, since `check-candidate-bindings.js` resolves fragments against writer heading slugs. Owner: write-content, which writes the links. Needs a check that no existing step already sets explicit heading ids. Dropped lock: link to the parent page, no fragment (ia-revamp 3a).

Q3 pick: homepage wireframed whenever the page plan gives it a `serp` object (S2), as its own one-page template. SEO planning owns Title and H1 per page (intake 1:1 to the query); the writer takes H1 from SEO planning's meta mapping; `write-content` Hero H1 canonical sources change.

Q4 pick: one create-only record `facts/trust.yaml` (licences, insurance, guarantees, certifications, pricing stance, disclosures), each entry with source `client` or `old_website_confirmed`; written in info-gathering by the same lane as gbp-profiles. An old-website claim counts only when the operator confirmed it there. A compliance disclosure is placed whatever competitors do (S1: compliance wins). Missing facts: wireframing lists gaps in its run report; the operator adds them through `admin-add-business-records`; no mid-run prompt. Fixed layouts key on pageType (the tree already has it), so `trust_credentials_page` and `footer_support_hub` leave the role enum once no reader uses them.

## readers-seo

Q1 pick: one shared script (framework `scripts/` pattern) that parses a page's brief into the fields; write-content prep, compositions and SEO planning call it. Changes: write-content prep and unit specs (fields, word targets), writer instructions (directive, first sentence, banned topics), compositions (ui_elements to component choice), architecture audit rules, IA Page Summary / per-page sections / Page Details removal and `business-type` move. Every other grep hit is checked and listed as not needing change. Pick a done-criterion: no live instruction file reads IA "Sections:" or `ia-sections.yaml`.

Q2 pick: SEO planning reads the page plan and briefs: Title and H1 per page, meta, schema per page (no FAQPage for rich results), media SEO for image slots. Never writes sections or slugs. Internal link map stays IA's navigation plus up-links; SEO planning adds none.

Q3 pick: leaves: (1) wireframe evidence scripts (digest, counts, settings) from recorded content-parsing; (2) wireframe skill revamp (routes, two layers, briefs, stops, locks, homepage, old pieces removed, spine wireframing stage), blocked-by (1), ia-skill-revamp; (3) trust record, blocked-by business-facts-records; (4) readers, blocked-by (2); (5) SEO planning, blocked-by (2); (6) end-to-end on Buffalo plus both synthetic fixtures with one page added through IA `targeted/apply-change`, blocked-by all.

## Questions the forks miss

- Recorded-run count and DataForSEO bound for these leaves (N11 for this chart).
- The landing wireframe skill (`arch-design-landing-wireframe`): in or out.
