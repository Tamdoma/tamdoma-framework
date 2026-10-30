# Merged notes: reader-output (A, B, C)

HEAD fcea18c252, 2026-10-29. Sources: reader-output-A.md, -B.md, -C.md. Tags name the slots that wrote the point.

## Q1 part-label headings (#477)

- Options:
  - Drop a leading article inside `normalizeLabel`, both sides, `PART_LABELS` and kind files unchanged (A,B,C). One function, every article-led label. Cost: in-flight bodies refuse at next assembly and go to the existing paragraphs repair (A,B,C).
  - Near forms: none (A); two explicit kind-specific aliases for `Next step` and home `Footer` (B); fold a trailing `s` per word on both sides (C). C: `Footer` is no part label, a judgment finding. B: general plural matching invents a classifier.
  - `assertMethodologyNote` drops the `/methodology/i` word and keeps `ranking.label` in the body (A,B,C); evidence value and source are already enforced by `assertClaimBindings` in the same list (C); keep the refusal name `methodology_note_missing`, routed by `verify-network.ts` (C).
  - Remove "(heading plus prose)" beside part labels in `page-kind-topn_list.md`/`page-kind-comparison.md` and other kind files, so writers are not told to write the label as a heading (C, unasked).
  - Rejected (A,B,C): labels stored without the article (template churn, `direction-instructions.test.ts` pins agreement); a second heading rule in verify-network (it routes assembly's finding, C; B).
- Evidence: `assemble-page.ts` `normalizeLabel` and part_label_heading loop; `page-kind-parts.ts`; `content-weaver-contract.ts` `assertMethodologyNote`, run for review-kind pages only (`provider_review` skipped, so topn_list and comparison) (B,C); probe: all 17 #477 headings pass today and refuse with article drop (C).
- Pitfalls: `ranked-list.ts` needs a heading ending "ranked list"; a specific heading like "Phoenix clinics ranked list" passes, the bare label refuses (B). Plural fold refuses "Benefits", which is the service part (C). Existing networks are repaired only by re-assembly (A,B,C).
- Proof suites: `write-satellite-content/test/{assemble-page,ranking-label-contract,verify-network,direction-instructions,reader-focused-copy,review-page-contracts}.test.ts`; `.claude/hooks/tests/client-voice-spine.test.ts` captured bodies (C). `bun run test:satellite-content`.

## Q2 JSON-LD slots (#487)

- Inventory correction (B,C): 43 `$ref` uses in 23 of 27 templates, 15 distinct slots, parent fields `description` 31, `itemListElement` 8, `articleBody` 2, `mainEntity` 1, nested answer `text` 1; `slots.md` and `schema.schema.json` declare 19. A's count of 9 missed local-QA and nested markers.
- Owner: the renderer fills at the page-input boundary in `site-dist.ts` collectSources, where `meta_description`, body and `schemaGraph` meet, for both pooled and package routes; any marker left halts the build naming site, slug and path; `schema.json` keeps one writer, network-plan (A,B,C). New freeze after 1.13.1 (A,B,C).
- Fill values: `description` from `meta_description` for every description slot (A,B,C); `articleBody` and QA answer `text` from the readable body text via the renderer's own expansion (B,C).
- Lists differ: `itemListElement` filled from sitemap data the renderer already loads (hub children, topn `providers` order) (C); compile lists at plan (A); remove ItemList and FAQ additions as unproduced (B). `comparison_table` and `faq_pairs` deleted from templates (B,C).
- Existing stored schemas differ: retire the enumerated legacy marker-backed nodes during compile so a repinned site rebuilds without replan (B); refuse them and replan (C, "a silent drop is a hidden second vocabulary").
- Delete the 4 slots no template uses from `slots.md` and the schema enum (C; A); correct `process.md` Downstream Contracts 1 (C).
- Audit backstop: `audit-core.ts` already reads every dist HTML file; one scan for `content-weaver:` refuses marked pages on every renderer version, landing in the same leaf as the fill (B,C; A open). Shares marker recognition, not a second resolver (B).
- Rejected (A,B,C): content finalize writes into schema.json (second writer, stale after repair); audit scan alone (no producer); renderer fill alone (old pins pass audit with markers).
- Evidence: `schema-mapper.ts` passes markers; `site-dist.ts` payload; `render-page.ts` `jsonLdBlock`; `site-package-render.ts` emits it (C); frozen 1.13.1 `render.js` has no `content-weaver` (C); `identityBindingHash` does not cover payloads (C).
- Pitfalls: sites below the new freeze ship markers until repinned; the audit scan makes that a named failure with the repin route (B,C). Less structured data where no producer exists; no rich-result claim (B). Freeze sequencing after 1.13.1 (B,C).
- Proof suites: `arch-plan-satellite-network/test/schema-mapper.test.ts`, `write-satellite-content/test/review-page-contracts.test.ts` (slots.md, enum and templates agree; amend if review templates lose slots) (C), `dev-render-satellite/test/{render-page,site-dist-frontmatter,site-package-render,package-freeze,renderer-pair-release}.test.ts`, `test:audit-satellite-network`, `test:satellite-fixture-network` (fixture dist carries markers today) (B,C).

## Q3 slug titles (#478)

- Contact and thank_you titles come from the page kind, not the slug (A,B,C): "Contact" (C) or "Contact Us" (B); thank_you "Thank You" (B,C).
- `network-plan.ts` snapshot title preservation (`snapTitles`) re-imports the recorded "Contactus" by slug on every update replan; it must skip contact and thank_you, else the fix never reaches the reported network (C).
- Other slug-pool kinds: keep `titleize`; measured 51 of 1310 fixture pool slugs hyphenless, all single real words titled correctly; residual risk named (C). Pools carry a sourced title beside the slug, migrate saved pools (B). Rejected (A,B,C): pool build refusing hyphenless slugs; a "title is words" check; writer-supplied titles (`display_title` is consumed at plan and by chrome prep, C).
- Evidence: `generate-sitemap.ts` fallback chain, `titleize`, `input.contact_slug`; `site-draws.ts` recorded slug; `network-plan.ts` snapshot preservation (C); `prepare-briefs.ts` title from `display_title`.
- Pitfalls: existing networks repaired only by replan (B,C); home already titled by persona (C).
- Proof suites: `arch-plan-satellite-network/test/{site-draws-preview,network-plan}.test.ts`, `arch-differentiate-satellite-anatomy/test/{acceptance,page-records-e2e}.test.ts`; `test:satellite-anatomy`, `test:satellite-network-plan` (B,C). Frozen renderers read the planned string, no freeze (B,C).

## Q4 vendor line (#474)

- No declared framework input carries the vendor name (A,B,C). Candidate channels: ambient `04-content/contact-form.json` and `.spec/shared/business/integrations/formspark.yaml` in client repos (C; B T3); a replay channel: `write-satellite-batch` review/repair reads the previous page, so a contaminated body re-teaches the name (B); the fixed `contact_form_fact` sentence invites an explanation of form handling a model fills from its prior (C).
- Rule (A,B,C): `page-kind-contact.md` says the body names no form service or provider and describes no data collection, storage or privacy handling; removes the privacy line as a class.
- Enforcement differs: deterministic contact-only backstop refusing an unallowlisted single capitalized mid-sentence word, since the proper-noun check needs two capitalized words and "Formspark" is one (C; probe: the #474 sentence passes today); no new check, existing exact repeat and cross-site copy review plus a traced real write (B). Rejected (A,B,C): a vendor word list; reading `contact-form.json` to ban its provider (no framework producer or consumer).
- Trace (A,B,C): reproduce one contact write from a current brief; B: required to name the original channel, may be unrecoverable; C: picks hold under either result.
- Pitfalls: false refusals on business-details contact pages (C: one fixture case); repair of contaminated bodies through the normal assembly path (B).
- Proof suites: `write-satellite-content/test/{contact-no-reply,prepare-briefs,assemble-page,cross-site-copy-rule,verify-network}.test.ts`.

## Q5 short chrome labels (#475)

- Labels must differ across sites at any word count (A,B,C).
- Scope differs: label fields only (`nav_labels:*`, `menu_label`, `not_found.return_link`), prose fields keep the 4-word floor (C); every authored chrome string (B).
- Two filters exist: `dedupe-chrome.ts` `isRepeatable` and `chrome-repeat.ts` `compareChromeStrings` `MIN_REPEAT_WORDS`; both must change, one rule (B).
- Prep performs no cross-site pass today: `check-chrome-set.ts` parses shape only (B). The audit `checkChromeRepeat` skips package sites, which "author their own chrome strings" (B; A read `chrome-repeat.ts`).
- Package footer "About": compare rendered package footer labels with the existing HTML parser and comparator (B); verify the footer's source at 1.13.1 first (C).
- Rejected (A,B,C): a repeat cap; judgment only (5 of 5 "About", fixture 4 of 4 "Menu").
- Pitfalls: label invention strains at 10+ sites, keep the meaning rule (B,C); same-named section roots (C); fixture network `menu_label: "Menu"` x4 must be reworded (C); pins below 1.13.1 print a hardcoded Menu (B,C).
- Proof suites: `write-satellite-content/test/{dedupe-chrome,verify-network,chrome-gate}.test.ts` (two current expectations pin the exemption and flip), `test-audit-satellite-network/test/chrome-repeat.test.ts`, `test:satellite-fixture-network`.

## Q6 split

- Five leaves, one per report (A,B); three leaves by owning skill: write-satellite-content #477+#474+#475, planning titles #478, schema/render #487 (C, because #477 and #474 both edit `assemble-page.ts`).
- Dependency: #487's freeze follows 1.13.1, already at HEAD (B,C). No other dependency (A,B,C).
- All leaves change future output; none promises retroactive repair of built networks (B,C).

## Points where slots differ

D1 near forms (Q1); D2 lists and stored legacy nodes (Q2); D3 other slug-pool titles (Q3); D4 deterministic backstop vs none (Q4); D5 field scope and package footers (Q5); D6 leaf count (Q6).
