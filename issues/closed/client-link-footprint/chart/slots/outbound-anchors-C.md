# Outbound anchors: C

Read 2026-09-28, framework main. Paths are under `.claude/skills/` unless stated.

## 1. #76 dilutor anchor text

Where the text comes from today. Research copies the fetched page title into `citations.json` (`arch-discover-providers/scripts/build-pools.ts:434-451`). The planner copies `citation.title` into each dilutor entry (`arch-plan-satellite-network/scripts/link-allocator.ts:286-289`). Assembly replaces `[[DILUTOR_PLACEHOLDER_N]]` with `[title](url)` (`write-satellite-content/scripts/content-weaver-contract.ts:205-212`). The manifest records `anchor_text: dilutor.title` (`assemble-page.ts:471-473`, `finalize-network.ts:213-218`). A refresh swap picks only a replacement URL (`subroutines/units/dilutor-choice.md`). So the title is the anchor at four stages and no stage lets anyone rephrase it.

What rejects unusable sources today. Nothing. `network-plan.ts:153-174` `assertCitations` checks only a valid URI and a nonempty title. `build-pools.ts:434-451` does no fetch status or title check. The citations schema (`arch-discover-providers/schemas/citations.schema.json`) requires url, title, source_url, observed_at. A "Just a moment..." or "Access denied" title passes every gate and lands in the page as anchor text.

Answer. The writer phrases the anchor at weave time. The dilutor entry keeps `url` and `title` as metadata and the brief tells the writer what the page is. The writer writes `[phrase](url)` in place, and `anchor-text-probe.md:9-16` already judges every body link including dilutors, so the judgment covers the new phrase with no new check. Google's Link best practices (updated 2025-12-10) ask for anchor text that is "descriptive, reasonably concise, and relevant to the page that it's on and to the page it links to". A fetched title is not written for the sentence it lands in, and a planning-time display name is still one fixed string reused on every page that cites the source. Only the writer sees the sentence.

Rejection lives in research, at `build-pools.ts` when it writes `citations.json`. Two rules. Drop a citation whose fetch did not return 200 with an HTML body. Drop a citation whose title matches a small deny list (Cloudflare "Just a moment", "Attention Required", "Access denied", "403", "404", "Page not found", "Enable JavaScript"). Record each drop in the pool log. The planner gate `assertCitations` keeps its URI check and adds the same deny list as a second line of defense, since the pool file is editable. Rejection cannot live at weave time. The URL is frozen in the brief by then and a refusal there costs a page.

## 2. #77 citation form

Today's rule. The three review page kinds say a number, date, or credential about a provider appears only with its `source_url` in the same sentence or a footnote line `Source: <url>, <observed_at>` (`page-kind-provider_review.md:20`, `page-kind-topn_list.md:19`, `page-kind-comparison.md:20`). The renderer runs markdown-it with `html: false, linkify: false` and no footnote plugin (`dev-render-satellite/scripts/render-page.ts:80`). So a raw URL in a sentence renders as plain text and a footnote line renders as a paragraph starting with "Source:". Neither is a link.

Answer. Linked phrase, with the source note kept for the reader only when the URL is not linkable in prose. `[4.9 stars on 216 reviews](https://maps.google.com/...)` is a citation and a readable anchor at once. This is the form Google recommends in the same best-practices page, which asks writers to link to other sites to cite sources. Both forms stay valid in the rule so a sentence with three sourced numbers does not need three links.

How validation must change. `assertSourcedNumbers` (`content-weaver-contract.ts:639-681`) calls `stripMarkdownLinks` (`:631-633`) first, which deletes `[text](url)` whole. Two failures follow. A number inside the anchor vanishes before the check, so an unsourced number hidden in link text passes. A number outside the anchor loses its URL and throws `UNSOURCED_NUMBER` even though the sentence links the source. The fix is one change. Replace the strip with a rewrite that turns `[text](url)` into `text url`, then run the existing per-sentence URL collection unchanged. The raw URL branch at `:665-681` then sees the linked URL as a sentence URL. `assertKnownProperNouns` (`:684-700`) uses the same strip and needs the same rewrite so a provider name inside an anchor stays checked. The footnote regex at `:646` stays as is.

Client domain. With QF-O1 no review page links the client website. The validator today accepts any `source_url` from the dossier as a citation host. It needs one more rule. A markdown link whose host equals the client host throws on review pages. The plain URL form and the footnote form for a client-site source become plain text with no link, so the fact still shows its source but the page carries no client link. Q3-O1 counts citations as client links, so this is what keeps review pages at zero.

JSON-LD and build data. In v2 the page JSON-LD comes from `02-schema/schema.json` written at plan time by `schema-mapper.ts` and embedded verbatim (`render-page.ts:187-190,216-217`, `site-dist.ts:258`). The mapper carries `provider.website` and `client.primary_site` as tokens (`schema-mapper.ts:326-330`). It never reads review prose, so a linked citation changes nothing in JSON-LD. The strings that carry URLs are the dossier `source_url` fields and the manifest `target_url`. Neither changes shape. The manifest gains one entry per citation link so verify can count client-domain links in one place. The content-weaver slot test (`test/review-page-contracts.test.ts:87`) shows schema graphs hold slots for review content, so the leaf must confirm no slot copies a body sentence with a link into a schema string. If one does, the slot text must be the sentence with links reduced to plain text.

## 3. What client facts cite

The dossier already carries a source per value. `google_rating` and `google_review_count` are sourced numbers with `source_url` and `observed_at` (`providers.schema.json` `$defs.sourcedNumber`, `content-weaver-contract.ts:456-469`). Each `facts[]` claim carries its own `source_url` (`:457`). `search-providers.md:13-14` fills these from the Google listing and other observed pages, and the client is one provider record among the rest (`build-providers.ts:156-171`). So the client's rating and review count cite the Google listing URL with no schema change.

The gap is facts whose `source_url` is the client website. A credential or founding year observed on the client's own about page has the client host as its only source. Under QF-O1 that fact renders with no link. The rule for the writer: the sentence keeps the fact, the source note names the host as plain text, and no anchor points at it. The validator rule in section 2 enforces this. No new dossier field is needed. Research does not need to find a second source for every client fact, since QF-O1 allows "carry no link".

One dossier check helps. `validateDossierGeography` (`content-weaver-contract.ts:554`) can warn when every source for the client record is the client host. That network would show a client with no Google-sourced facts and the writer would have nothing to link. That is a research defect, not a weave defect.

## 4. Surfaces, tests, leaves

Surfaces.
- `arch-discover-providers/scripts/build-pools.ts:434-451`: fetch status and title deny list, drop log.
- `arch-plan-satellite-network/scripts/network-plan.ts:153-174`: deny list in `assertCitations`.
- `arch-plan-satellite-network/scripts/link-allocator.ts:286-289`: dilutor entry keeps title as metadata, no anchor field.
- `write-network-link-plan/dilutors.schema.json:39-44` and the brief schema: title documented as metadata.
- `write-satellite-content/scripts/content-weaver-contract.ts:205-212`: `injectDilutors` accepts writer-phrased `[phrase](url)` for each planned URL instead of a placeholder, and throws `DILUTOR_COUNT_MISMATCH` when a planned URL is missing.
- `content-weaver-contract.ts:631-633,639-681,684-700`: link rewrite, client-host rule.
- `assemble-page.ts:303,326,471-473` and `finalize-network.ts:201-218`: manifest anchor read from the body link, not the title.
- `subroutines/targeted/page-kind-provider_review.md:20`, `page-kind-topn_list.md:19`, `page-kind-comparison.md:20`: citation rule text, client-host rule.
- `subroutines/units/dilutor-choice.md`: refresh swap rephrases the anchor for the new URL.
- `verify-network.ts:392-408`: client-domain citation count on review pages.
- Not the renderer. No footnote plugin is needed when the citation is a link, so no new frozen renderer version (update-loop Q43).

Tests.
- `write-satellite-content/test/review-page-contracts.test.ts:246-289`: linked number passes, number inside anchor without source throws, client-host link throws.
- `content-weaver-contract.test.ts`: `injectDilutors` with writer anchors, `DILUTOR_COUNT_MISMATCH` on a missing URL.
- `assemble-page` and `finalize-network` tests: manifest `anchor_text` equals body anchor.
- `link-allocator` test: dilutor entry shape.
- `build-pools` test: challenge title dropped, non-200 dropped.
- `network-plan` test: `PLAN_CITATIONS_INVALID` on a deny-list title.

Two leaves. Leaf one covers #76 on the research and plan side: `build-pools`, `network-plan`, `link-allocator`, dilutor schema. Leaf two covers weave and verify: `injectDilutors`, the validator rewrite, the client-host rule, manifest anchors, page-kind text, `dilutor-choice`. The split follows the pipeline stage. Leaf two depends on leaf one only for the schema note, so it can start first and leaf one can land any time. If the operator wants one leaf, the weave side is the larger half and the research side is one script and one gate.

## 5. Options

O1, recommended. Writer phrases dilutor anchors and citation links at weave time. Research rejects challenge pages. Validator reads link URLs instead of stripping them. Client-host links throw on review pages. Two leaves as in section 4.

O2. Planning-time display name per citation, written by research into `citations.json`. Fewer weave changes. Pitfall: one fixed string per source on every page, which Google's spam policy describes as distributed links with optimized anchor text. It also needs a new schema field and a probe on the display name.

O3. Cleaned title, a script strips site suffixes and challenge text. Pitfall: the cleaner is a regex against unknown titles and fails silently on the next new pattern. Elegance says remove the title from the anchor path, not clean it.

O4. Footnote form only, no links in prose. Pitfall: the renderer prints footnotes as paragraphs (`render-page.ts:80`), so the reader sees a bare URL and Google sees no citation link. A footnote plugin means a new frozen renderer version.

Pitfalls for O1.
- A writer who leaves a planned dilutor out now yields `DILUTOR_COUNT_MISMATCH` at assembly. The brief must list the planned URLs with a one-line purpose each so the writer can place them.
- The link rewrite widens what counts as a sentence URL. A stray link to an unrelated page next to a number would satisfy the check. The check must match the URL to the fact's `source_url`, which it already does through the number map (`content-weaver-contract.ts:655-671`).
- `anchor-text-probe` judgments are self-issued by the writing session. A weak anchor with a YES verdict passes. Audit should sample dilutor anchors after the leaf lands.
- The deny list is finite. A new challenge page title passes until added. The fetch status check catches most of these first.
