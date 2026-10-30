# Fork notes merged: archetype-templates (A from archetype-templates-A.md, B from -B.md, C from -C.md)

## Q1 client-first ranking
- Keep strictly-first admission, record it as the product choice, `operator_ranking` the sanctioned criterion route (A,C). Reason: evidence-sorted under a named criterion, a selection rule not a fabricated order; five consumers read `order[0]` as the client. Cost: shared first position stays; geographies where the client does not win are not built as review sites (C), which the record states.
- Evidence order with the client at its earned position, rank link on the client's actual item, all providers listed (B). Reason: removes the position dependency. Cost: provider admission, content-weaver geography check, topn writer rule, `assertPageLinks` item-1 rule, `link-payload-core.ts` `evaluateClientLinkPlan`/`ranked-list.ts` `firstRankedListItem` change together; a product policy change.
- Rejected by all: per-site rank rotation or criterion shopping; per-site ranking objects.
- Evidence: build-providers.ts rankGeography/rankWithOverride/validateProviders, content-weaver-contract.ts validateGeography, page-kind-topn_list.md, page-kind-provider_review.md, link-payload-core.ts, ranked-list.ts (A,B,C, code 2026-10-29). Google reviews guidance asks for evidence-backed best picks, not rotation (B,C, outside, 2025-12-10). Spam policy: link purpose, not rank position, decides link spam (C, outside, 2026-08-28).
- Pitfalls: a keep without the admission consequence hides why geographies halt (C); removed by one decision line naming both halves.
- Open: is the product an evidence-led comparison or a publication of places the client wins (B Q1a); how often does `CLIENT_NOT_RANKABLE` halt and is `operator_ranking` routine (C, no repo answer).

## Q2 heading text and sequences
- Remove the authored-heading half of the exemption in `cross-site-copy-rule.md` `## Exempt matches` and in the restated bullet in `subroutines/phases/verify.md` step 2, keeping section-root display titles exempt (B,C; A on the rule edit). The judge already receives ordered `headings` per page (B,C).
- Also turn part labels into coverage duties that may be combined or reordered, not one mandatory heading per part: page-kind "(heading plus prose)" wording and `write-review-copy/subroutines/lanes/satellite.md` Input ("restore a missing `required_sections` entry as its own section") change together (B). Closed `satellite-copy-variety/editorial-direction` already intended to remove prescribed part order (B).
- Deterministic cross-site heading-repeat finding via `repeatFindings` (A). Rejected by B,C: false flags on short conventional headings, the #400 work rejected it, exact match misses the paraphrase class. A's `collectPageCopy` exemptNorms edit is moot: headings never reach the sentence floor (`rawPageSentences` reads paragraphs only) (B,C).
- Rejected by all: per-site drawn part order; near-label refusal at assembly (one site cannot see a cross-site repeat, C).
- Keep the "ranked list" heading suffix: `ranked-list.ts` `isRankedListHeading` locates the client item for link checks (A noticed, B keeps until its locator consumers change together).
- Evidence: page-kind-parts.ts, page-kind-*.md "heading plus prose", assemble-page.ts normalizeLabel, verify-network.ts collectPageCopy/collectCopyEvidence, verify.md step 2, cross-site-copy-rule.md (A,B,C, code). No test or recorded verdict shows the judge flagging or passing a repeated heading; routing tests use hand-written verdicts; closed network-copy-review left real heading detection unproven (B,C).
- Pitfalls: editing only the rule leaves the contradiction in verify.md, the text the judge reads (C), removed by editing both under the existing parity tests (`cross-site-copy-rule.test.ts`); judge variance on generic headings (C), held by the surviving "unique, reader-useful heading" bullet; judgment quality stays unproven without a paid model run (B).
- Open: reject any identical authored heading or only a repeated editorial pattern (B Q2a); `heading_sequence` holds depths only, does any pass use it (C).

## Q3 page-level Source line
- Remove the page-level form, both shapes (linked `Source: [Name](url), date` and plain-host `Source: host, date`), from the citation rule in page-kind-provider_review.md, page-kind-comparison.md and page-kind-topn_list.md; inline profile link and inline host forms stay (A,B,C).
- Parser: keep `assertClaimBindings` recognition so recorded bodies still verify, since verify-network reruns it on finalized pages (C); remove the branch and scope to fresh writes with no silent fallback (B); A first leaned to removal with an open question.
- Rejected by all: per-site lead-ins; varying examples only.
- Evidence: assertClaimBindings is the only reader of the format; renderer and audit render or count it as ordinary text and links (B,C). `check-review-edit.ts` refuses changes to a body's link-target list, so converting a recorded line into inline links in a review edit fails (B).
- Pitfalls: parser removal breaks recorded networks on their next verify (C); link multiplicity in review edits (B); leaving the plain-host shape keeps half the format (C).
- Open: must recorded Source-line bodies be rewritten (B Q3a).

## Q4 "Home"
- No code: fresh plans already titled with the persona business_name (network-plan.ts df769aaf2d, tested), recorded titles kept by the drift lock, residue stated (A,B,C).
- Rejected by all: renderer override (magic string, page disagrees with its JSON-LD and front matter, reaches only upgraded sites); generator seed change (duplicate).
- Open: is there any sanctioned route that rewrites a recorded display_title (C); the reporter's plan date is unverifiable here (A,C).

## Q5 thank-you
- Keep route, slug, noindex and the "Thank You" title (A,B,C). No consumer reads the title text (B,C); full paths already differ by contact slug (C); sitemap.xml excludes noindex pages (`site-package-render.ts` urls filter, A checked).
- Rejected by all: title-only variation, slug variation.

## Where slots differ
1. Q1: keep (A,C) vs evidence order (B).
2. Q2: also loosen "heading plus prose" and the review lane's restore-as-section rule (B) vs rule text only (C); deterministic check (A, now withdrawn by A after B,C evidence).
3. Q3 parser: keep recognition (C) vs remove branch (B).
