# Fork notes, slot C: archetype-templates

Evidence tiers: `[code]` = inspected in this repo at HEAD `bee577fdb5`, 2026-10-29. `[closed]` = closed chart or leaf record in this repo, read 2026-10-29. `[outside]` = fetched source named inline with its date. `[report]` = #504 intake, unverified, reporter artifacts not in this checkout.

## Checked and reported (brief items)

- K1. Cross-site copy review and repeated headings: no test and no recorded verdict in this repo shows the judge flagging or passing a repeated heading. The only verdict-routing test (`verify-network.test.ts` "copy verdict routing") uses a prose finding ("same opening framing"); no fixture `copy-verdict.json` exists in the repo (it is a session artifact under the artifact root). The closest test proves the opposite layer: "cross-site repeat: emphasis splits, headings, code and footer are never sentences" puts the identical heading `## Gather the pieces.` on two sites and expects only the prose sentences flagged, so headings never reach the mechanical floor at all. `[code]`
- K2. What the judge receives for headings: `collectCopyEvidence` serializes per page `slug`, `kind`, `body_sha256`, `headings` (heading texts in order), `opening_paragraph`, `client_mentions`, `heading_sequence` (heading depths only, e.g. `[2,3]`, not texts), and `exempt_sentences`. The judge subroutine is `subroutines/phases/verify.md` step 2, which reads `00-network/copy-evidence.json` plus `cross-site-copy-rule.md` and restates both the finding bullet and the exemption bullet. A text heading sequence is derivable only from `headings` order; `heading_sequence` alone cannot show one. `collectPageCopy` adds headings to `exemptNorms`, which only stops the mechanical `repeatFindings` from flagging a heading repeated as a sentence; it does not hide `headings` from the judge. `[code]`
- K3. Consumers of the page-level `Source:` line besides `assertClaimBindings`: none found. Grep for `Source:` over `write-satellite-content/scripts/`, `dev-render-satellite/scripts/` and `test-audit-satellite-network/scripts/` returns only `content-weaver-contract.ts` (the shared-provider regex and the sentence-scan mask, both inside `assertClaimBindings`). The renderer renders the line as ordinary markdown with no special handling, the audit never parses it, and no review rubric reads its format (`verify.md` only allows source attribution generally). One indirect touch: a `verify-network.test.ts` case puts a client URL inside a `Source:` line to prove generic authored-link counting counts it; that counts any link, not the format. `[code]`
- K4. What a rank-placed client link needs from `order[0]`: the client must be the first numbered item of the ranked list on the planned top-N page, and no other rank item may carry a link. `page-kind-topn_list.md` puts `[[BODY_LINK_HOST]]` in item 1 in place of the client's name and states the client is `order[0]`; link-allocator's rank context hint is "Place on the client item in the ranked list only"; the audit (`link-payload-core.ts`) checks the anchor is inside `firstRankedListItem` (first `<ol>` item after the heading ending "ranked list", `_shared/libraries/ranked-list.ts`). If the client sits at position 3, the rank placement has nowhere legal to go: linking item 3 breaks the item-1-only rule in the writer instruction and the audit, and leaving the link out fails the expected-count check. `[code]`
- K5. Dependence on the thank-you title text: none. The only producer is `generate-sitemap.ts` `titleize('thank-you')`. `site-dist.ts` checks the route (`<contact>/thank-you`), parent and page kind, never the title. No audit or content check reads it, and tests already run with other titles (`Thanks`, `Thank you <site>`, `Thank You Extra`). `[code]`

## Q1. Client ranked first in every ranked hub

Pick: keep client-first and record it as the product choice for the review archetype, with `operator_ranking` as the sanctioned way to pick a different criterion. Reason: the ranking is evidence-sorted under a named criterion and a geography is only admitted when the client wins that criterion strictly; that is a selection rule, not a fabricated order. Two independent sites rating the same city by Google rating would produce the same order, so shared order within one city is what the evidence itself gives. Cost: zero code; the recorded decision must also state the consequence, that geographies where the client does not win are not built as review sites.

Rejected:
- Rank by evidence with the client wherever it lands. It breaks four places that assume `order[0]` is the client (`build-providers` admission, `validateProviders`, `content-weaver-contract` geography check, writer and audit rank-item rules per K4), and the rank link placement then needs a new home, which changes link-allocator placement capacity. It also changes what a review site is for, which is a product change priced as a template fix.
- Vary position or criterion per site inside one city. Rankings live per geography in `providers.json`, so this needs a new per-site ranking layer, and two sites ranking the same providers differently under differently invented labels reads less credible than one shared criterion. Criterion-shopping per site is itself a pattern.

Evidence:
- `[code]` `rankGeography` sorts by `google_rating` desc with review-count tiebreak and halts `CLIENT_NOT_RANKABLE` unless the client is strictly first (a tie at the top also halts); `rankWithOverride` does the same under the operator criterion and label; `validateProviders` re-checks `order[0]`.
- `[code]` Rank link dependence on item 1: K4 above.
- `[outside]` Google's product-review guidance (Search Central, "Write high quality product reviews", last updated 2025-12-10): explain ranking with quantitative measurements and evidence. Our methodology note already names `ranking.label`, the client's evidence value and its source.
- `[outside]` Google spam policies (last updated 2026-08-28): link spam is defined by links made primarily to manipulate rankings. Moving the client to position 3 does not change that question; position variation is not what makes the link acceptable or not.
- `[report]` Client first on 3/3 review sites; the "15 categories" scale has no framework source (intake records the search). A shared scale most plausibly comes from one network-wide `operator_ranking` label, which is operator input, not a template.

Pitfalls:
- Recording "keep" without the admission consequence hides why some geographies halt. Removed by recording both halves in one decision line.
- A future reader re-files client-first as a bug. Removed by the recorded decision being the thing the chart destination asks for ("kept or changed by an explicit recorded decision").

Unasked: how often does `CLIENT_NOT_RANKABLE` actually halt a real network build, and is `operator_ranking` already the routine route around it? If the override is routine, the criterion is operator-chosen in practice and the evidence story in the methodology note should say so. Nothing in the repo answers this.

## Q2. Shared heading text and heading sequences

Pick: narrow the heading exemption in the rule text so the existing judge can do the job it already has the data for. Delete "A markdown heading or" from the exempt bullet in `cross-site-copy-rule.md` and from the restated bullet in `verify.md` step 2, keeping the exemption for section-root display titles (a different surface, owned by sitemap and chrome, see #475 below). Authored body headings are not conventional interface labels; the same file already calls a repeated heading or sequence a finding, and the last exempt bullet ("a unique, reader-useful heading about a ranking or review method or the site's sources") still protects legitimate method headings. Cost: two text edits plus the tests that lock the bullet wording (`cross-site-copy-rule.test.ts`, `reader-focused-copy.test.ts`). No new mechanism, no new evidence fields (K2).

Rejected:
- A deterministic cross-site heading-repeat finding. It duplicates a judge who already receives every heading, exact matching misses the observed class (paraphrases of one part label, such as "Why this site exists" against "why the site exists"), and exact generic headings ("Pricing", "Next steps") would false-flag.
- Draw part order per site. Parts carry coverage duties in reader order (verdict before pros and cons, short answer before next steps), and per-site sequence variation already has an owner: `direction.section_intents`, checked pairwise by `check-editorial-direction.ts`. Shuffling required parts fights that owner and risks incoherent pages.
- Widen the part-label refusal to near matches. Wrong layer: `assemble-page` sees one site and cannot see a cross-site repeat. A heading far from every label can still be identical on nine sites; a near-match rule only pushes writers to synonyms of the label, which is the current failure one step removed.
- Remove headings from `exemptNorms` in `collectPageCopy` as the fix. That only affects the mechanical sentence floor, which never sees headings anyway (K1). It changes nothing for the judge.

Evidence:
- `[code]` K1 and K2 above: judge has the headings; the contradiction is between the `## Rule` finding bullet and the `## Exempt matches` bullet in one file, restated in the judge's own subroutine.
- `[code]` `assemble-page.ts` `normalizeLabel` drops a leading article and trailing `s`, so "Why this site exists" still passes against the label "why the site exists" (`this` vs `the` mid-phrase). Page kinds keep one fixed ordered part list in `page-kind-parts.ts`, and page-kind subroutines list them as "heading plus prose" in that order.
- `[closed]` History shows each layer was already fixed once and the repeat moved up a layer: #398/#409 (same outlines and heading formulas) produced the editorial-direction leaf (`section_intents`, exact-equality check only); #400 (audit does not flag repeated headings) produced the network-copy-review leaf, which is the judge this pick unblocks; #477 produced part-label-headings (article drop in `normalizeLabel`) and writers now paraphrase past it; #475 is the sitemap and chrome label surface, not body headings, which is why the section-root half of the exemption can stay.

Pitfalls:
- Judge variance: with the exemption gone the judge may flag harmless generic headings and spend repair rounds. Kept in check by the surviving "unique, reader-useful heading" bullet and by the rule's framing (repeated text or recurring sequence, not single common words); the judge already judges openings and framing the same way.
- Editing only the rule file leaves the contradiction alive in `verify.md`, which is what the judge actually reads. Removed by editing both, which the parity tests will enforce.
- The fix is detection after writing spend, not generation-side spread. Accepted: generation-side spread already exists (`section_intents`) and #504 shows it is not enough alone; the judge is the backstop #400 built.

Unasked: why does `heading_sequence` store only depths, a field that reads `[2,2,2,2]` on nearly every page, and does any judge pass use it over `headings` order? If nothing uses it, the field name oversells what the evidence shows.

## Q3. Page-level `Source:` citation line

Pick: remove the page-level form from the writer-facing citation rule in `page-kind-provider_review.md`, `page-kind-comparison.md` and `page-kind-topn_list.md`, in both its shapes (linked `[Name](url), date` and plain-host `Source: host, date`), leaving the two inline forms. Keep `assertClaimBindings` recognition of the line unchanged so recorded bodies that already rely on it still verify. Reason: it is the only option that stops the format being produced, it deletes a third citation form instead of adding variation machinery, and an inline link puts the evidence at the claim it supports. K3 shows nothing else reads the format, so removal is contained. Cost: writers must inline-cite each number sentence, so provider_review pages will repeat the same profile link in several sentences; the parser branch stays as legacy acceptance and should be named as such if touched.

Rejected:
- Keep with a per-site lead-in. Needs a per-site source for the lead-in (no existing field carries one) plus a widened regex, and keeps the identical line shape with a synonym in front. Adding to keep a format is the wrong direction.
- Keep and vary the examples. The strict regex fixes the `Source:` lead word, so examples can only vary the name and date writers already substitute. Cosmetic.
- Keep unchanged and record it as normal practice. Citation consistency inside one site is normal, but the chart destination names citation-line formats as a thing to stop sharing, and this option keeps producing the line dozens of times per site (`[report]` counts 39, 48, 71).

Evidence:
- `[code]` K3 above: single consumer, inside `assertClaimBindings`; renderer, audit and rubrics do not read it.
- `[code]` The three page-kind subroutines carry the identical literal example (`Source: [Sunward Air](...), 2026-09-28`); in-repo fixtures and tests using the form: `readable-outbound-links` fixture bodies, `content-weaver-contract.test.ts`, one `verify-network.test.ts` case (K3). Those are the leaf's update list.
- `[outside]` Google product-review guidance (2025-12-10): provide evidence such as links that support expertise and the claims made, at the point of the claim.
- `[outside]` Practitioner footprint catalog, SEO Domains "PBN Footprints" (vendor page, fetched 2026-10-29, page dated 2026-09-24): lists repeated template and repeated editorial patterns as footprint categories, while noting a shared signal matters when the sites' only common tie is the link purpose. Low tier (the author sells domains); used only for the category, not the remedy.

Pitfalls:
- Removing parser recognition in the same step would make recorded bodies fail `unsourced_number` on their next verify or update cycle, since `verify-network` reruns `assertClaimBindings` on finalized pages. Removed by keeping recognition while removing the instruction.
- Removing only the linked shape leaves the plain-host page-level line producing the same format. Removed by taking both shapes out of the rule in one edit.

Unasked: the fork asks only about the linked line, but the same bullet sanctions the plain-host page-level line. Settling one shape without the other settles half the format.

## Q4. Homepage titled "Home"

Pick: state that fresh plans are already brand-led and existing networks keep their recorded title. No code change in this chart. Reason: the fix already exists at the planner, one test proves it, and the remaining cases are recorded snapshot titles that the drift lock deliberately preserves. Cost: networks recorded before the fix keep emitting "Home" titles until a sanctioned replan rewrites their sitemap; that residue must be stated, not hidden.

Rejected:
- Fix at the renderer (`packageHead` special-cases a home title of "Home"). It needs a new frozen renderer version to reach any site, adds a magic-string branch, and only repairs `<title>` and `og:title`: the JSON-LD WebPage name was bound from `display_title` at planning and the body front matter title still says "Home", so the page would disagree with itself. It also only helps sites that get upgraded, which is the same population a replan reaches.
- Change the `generate-sitemap.ts` seed from `'Home'`. `network-plan` already overwrites it for every non-snapshot home page; a second place setting the same value adds nothing.

Evidence:
- `[code]` `network-plan.ts` title map: snapshot pages keep recorded titles, otherwise the `home` slug takes the persona `business_name`; `generate-sitemap.ts:598` seeds `'Home'` at draw time only.
- `[code]` `network-plan.test.ts` "fresh plan titles home pages with the persona business_name and schema/anchors read it" passes against current code, including distinct titles across sites.
- `[code]` `packageHead` already emits the bare business name as `<title>` when the page title equals it, so fresh plans get a brand-only title with no `| Brand` suffix.
- `[report]` The reporter's 10/10 "Home" observation came from a consumer's vendored framework copy (release `985ab996`) and artifacts not in this checkout, so its plan date against the 2026-10-21 planner fix (commit `df769aaf2d`, per the fork's Carries) cannot be checked from here.

Pitfalls:
- If the reporter's network was planned fresh after the fix, this pick is wrong. Removed by one cheap check before closing Q4: compare one reported network's plan date or vendored release against 2026-10-21. The in-repo test settles current code either way.
- "Already fixed" being read as "no site shows Home". Removed by stating the snapshot residue in the Taken line.

Unasked: is there any sanctioned update route that ever rewrites a recorded `display_title`? If none, the pre-fix residue is permanent by design and the chart should say so rather than imply time will clear it.

## Q5. Thank-you title "Thank You" and route `<contact>/thank-you`

Pick: keep both. Reason: the page is `noindex`, reached only as the form redirect target, and "Thank You" at `/thank-you` is the label and route independent sites use by default, so it reads as web convention rather than network signal. The full path already varies with each site's contact slug (`/schedule-appointment/thank-you`, `/contact-us/thank-you` in the report). Cost: none.

Rejected:
- Vary the title only. Cheap (K5: nothing reads the title text) and buys nothing: a noindex post-submit page title is seen by a reader who just submitted the form, and "Thank You" is the clearest confirmation label for that reader. Recorded titles are drift-locked, so it would only ever reach new networks.
- Vary title and slug together. The renderer builds the form action as `<contact>/thank-you` and frozen renderer versions already shipped do the same, so a new slug must move sitemap generation, the `site-dist` route check and the renderer in one versioned step, with a broken form as the failure mode for any mismatch. Highest cost in this chart for the least visible surface.

Evidence:
- `[code]` K5 above: no consumer of the title text; tests already pass with other titles.
- `[code]` `generate-sitemap.ts` emits the page with `noindex: true`; `site-dist.ts` halts `THANK_YOU_ROUTE_MISSING` unless the route is exactly `<contact>/thank-you`, because the form action is built that way.
- `[report]` Titles and slug are 10/10, but parent contact paths vary, so the full routes already differ across the observed network.

Pitfalls:
- A crawler can still fetch a noindex route if it finds the form. Accepted: the route and title are the generic convention, and the page content parts (`the confirmation`, `the onward reading`) are written per site like every other kind.

Unasked: is the thank_you page linked from anywhere crawlable besides the form action (nav, sitemap XML, footer)? If it appears in `sitemap.xml` or chrome nav on some sites, that listing, not the title, is the visible repeat.
