# Design: archetype-copy-rules

## Binding decisions, verbatim

Sources: `issues/chart/archetype-templates/forks/archetype-templates.md` and `issues/chart/archetype-templates/forks/heading-repeats.md`, sections Taken with their corrections (A, autopilot, 2026-10-29, rounds in door pane wA:pMT), quoted verbatim below. Later corrections bind where entries differ: in the first fork, the last correction withdraws Q2 2a, K1 and K3 in favor of the second fork; in the second fork, K5-K7 refine its pick and K9 restates its reason; in the first fork, K8 adds the rank-item rule (C). This leaf owns Q3 with K2, K4 and K8 from the first fork and the whole second fork with K5-K7 and K9. Q1 (client-first ranking kept), Q4 ("Home", no code) and Q5 (thank-you kept) are decisions with no code and belong to no leaf; this leaf changes none of `build-providers.ts`, `content-weaver-contract.ts` geography or link rules, `ranked-list.ts`, `generate-sitemap.ts`, `network-plan.ts` or the renderer.

### Taken, forks/archetype-templates.md

A's pick under autopilot, 2026-10-29 (not operator words): 1a 2a 3a 4a 5a.

- Q1 · 1a: keep strictly-first admission as the product's choice for the review archetype. Recorded decision: a review geography is built only where the client is strictly best under the geography's sourced criterion, and `operator_ranking` is the sanctioned way to choose a different criterion; geographies the client does not win are not built as review sites. No code change. Reason: evidence-sorted selection, not a fabricated order; changing it rewrites six consumers and what the client buys. Rejected: evidence order with the client at its earned position (B; moves the single linked item rather than removing it, no rule for an unrated client), per-site rank rotation or criterion shopping (A,B,C).
- Q2 · 2a: delete the authored-heading half of the exemption ("A markdown heading or") from `write-satellite-content/subroutines/shared/cross-site-copy-rule.md` `## Exempt matches` and from the restated bullet in `subroutines/phases/verify.md` step 2; section-root display titles stay exempt, and the "unique, reader-useful heading about a ranking or review method or the site's sources" bullet stays. The existing judge then reports repeated heading text and recurring heading sequences as `cross_site_copy_review` findings routed to the existing repair. Reason: removes the contradiction that tells the judge to pass repeated headings; no new mechanism. Rejected: loosening "heading plus prose" and the review lane's restore rule (B; every page-kind file plus a second skill, needs per-kind carve-outs, effect unproven), deterministic heading-repeat check (A first view; false flags, misses paraphrases, rejected in #400 work), per-site drawn part order, near-label refusal (A,B,C). The "ranked list" heading suffix stays (`ranked-list.ts` locator).
- Q3 · 3a: remove the page-level citation form in both shapes (`Source: [Name](profile-url), YYYY-MM-DD` and `Source: host, YYYY-MM-DD`) from the citation rule and examples in `page-kind-provider_review.md`, `page-kind-comparison.md` and `page-kind-topn_list.md`; the inline profile-link form and the inline plain-host form stay. `assertClaimBindings` keeps recognizing the line as the recorded-body route, so bodies already written still verify. Reason: stops the framework teaching the format with no migration. Rejected: checker deletion (B first view, withdrawn; recorded networks fail their next verify), per-site lead-ins, varying examples (A,B,C).
- Q4 · 4a: no code. Fresh plans already title home pages with the persona business_name (network-plan.ts, df769aaf2d, tested); recorded "Home" titles stay under the drift lock and existing networks keep them. Rejected: renderer special-case for "Home", generator seed change (A,B,C).
- Q5 · 5a: keep the "Thank You" title, slug `thank-you`, route `<contact>/thank-you` and noindex. Reason: noindex confirmation page excluded from sitemap.xml, full paths already vary by contact slug, changing the slug moves sitemap, form redirect and route check together. Rejected: title-only and slug variation (A,B,C).
- Standing dissent: B on Q1 (evidence order) and Q2 (loosen part presentation and the review lane).

Corrections after the round-1 final-shape check (A under autopilot, 2026-10-29; slots/archetype-templates-final-shape.md, slots/archetype-templates-final-check-{B,C}.md), binding over the entries above where they differ; restatements and scope completions with no new mechanism, so no further check:

- K1 (B F1, C F1): `write-satellite-content/test/reader-focused-copy.test.ts` "the mechanical floor heading exemption stays unchanged" asserts the old bullet verbatim in both files. The leaf updates it to the section-root-only bullet and stops presenting the rule-text exemption as the mechanical-floor exemption; `verify-network.ts` `collectPageCopy` (headings in exemptNorms, headings outside the sentence floor) stays unchanged.
- K2 (B F2): `page-kind-topn_list.md` rank-item rule "Put profile source lines and dilutor links outside rank-item lines, in intro or blurb prose" becomes inline profile citations in explanatory prose, keeping the ban on links inside rank items. Criterion 2 covers every authoring instruction in the three page-kind subroutines and the top-N writer context they inject, not only the citation-rule bullets.
- K3 (B F3): criterion 1 reads: neither rule gives authored body headings a blanket exemption; both keep the section-root display-title exemption, the unique reader-useful method/source heading allowance and the repeated-heading and heading-pattern finding.
- K4 (C F2): in-repo recorded bodies carrying page-level Source lines stay as the recorded-body proof for criterion 3 and are not edited: `test/fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md` (with `readable-outbound-links-e2e.test.ts`), `content-weaver-contract.test.ts` `CLEAN_BODY`, and the `verify-network.test.ts` Source-line link-count case.

Reopened after seed #505 (A under autopilot, 2026-10-29): Q2 and K1, K3 depend on forks/heading-repeats.md and are not binding until that fork is taken; Q1, Q3, Q4, Q5, K2 and K4 stand.

Correction after forks/heading-repeats.md was taken (A under autopilot, 2026-10-29), binding over Q2 and K1, K3 above: Q2 is settled by forks/heading-repeats.md Taken (identical heading text moves to the deterministic floor as `cross_site_heading_repeat`). Round-1 2a is withdrawn: `cross-site-copy-rule.md` and the verify.md step 2 exempt bullet stay unchanged, so K1 (reader-focused-copy.test.ts update) and K3 (criterion 1 wording) no longer apply.

Correction after the leaf review (A under autopilot, 2026-10-29; slots/leaf-review-C.md F1), binding over Q3 and K2: claim coverage is per sentence and each rank item is its own sentence (`content-weaver-contract.ts` `claimSentences`, `assertNumberCoverage`), while `assertPageLinks` forbids profile links in rank items, so without the page-level line a provider number in a rank item has no legal citation. K8: `page-kind-topn_list.md` instructs that rank-item lines print no provider numbers, dates or named credentials; every such value appears in methodology, intro or blurb prose with its inline citation there. The leaf proves a fresh top-N body written that way passes the claim-binding check through assembly.

### Taken, forks/heading-repeats.md

A's pick under autopilot, 2026-10-29 (not operator words): 1a.

- Floor for identical heading text. In `write-satellite-content/scripts/verify-network.ts`, a body heading (H2-H6, as `collectPageCopy` collects them) whose text normalized by `normalizeSentence` is carried by pages on two or more distinct sites is a deterministic `cross_site_heading_repeat` finding on each affected site's carrying page, with read-only peers contributing occurrences and never receiving items, exactly as `repeatFindings` treats sentences. A heading equal (normalized) to a section-root display title of its own site is exempt. The finding detail names the heading text and the other sites carrying it. The code maps to `paragraphs`, so it travels the existing repair route. `subroutines/targeted/repair-paragraphs.md` gains one resolving line: rewrite the named heading in the site's own voice so it no longer matches the listed sites, and a ranked-list heading keeps its required "ranked list" ending. `subroutines/phases/verify.md` step 2's description of what the floor emits names the new code. `cross-site-copy-rule.md` and the verify.md exempt bullet stay unchanged, so the judge's scope does not grow. Acceptance is deterministic detection and routing; whether repeats stop network-wide and repair cost are unmeasured and belong to #505. Reason: #504's defect is identical text, the floor re-flags only exact current collisions and converged on the #505 network, and the judge is not widened. Rejected: round-1 2a (widens the non-converging judge, A,B,C); deferral to #505 with a narrowed destination (B; leaves #504's clearest defect without an owner while a floor does not depend on the judge); generation-side change alone (no convergence guarantee, B,C); exempting whole ranked-list headings (B R3; only the ending is required).
- This chart hands off without #505's outcome; #505 is recorded only (outside the handed list, partial overlap).
- Standing dissent: B prefers deferral to #505.

Corrections after the final-shape check (A under autopilot, 2026-10-29; slots/heading-repeats-final-shape.md, slots/heading-repeats-final-check-{B,C}.md), binding over the entry above where they differ; data threading and proof restatements with no new mechanism, so no further check:

- K5 (B F1, C F1): `collectPageCopy` keeps each page's normalized section-root display-title set on `CollectedPage`, distinct from the page's own `display_title`, at both call sites (`collectAffectedCopy`, `collectPeerCopy`), reusing the titles they already compute. The floor drops headings in that set before grouping, so an exempt heading is not a carrier, mirroring the sentence floor's skip of exempt occurrences.
- K6 (C F2): the floor groups by normalized text with one item per carrying page (a slug set per norm, as `repeatFindings` does) and skips headings whose normalized text is empty.
- K7 (B F2): "clears on the next run" means on recomputation with the normal verdict-refresh protocol unchanged: the proof produces the heading items, edits one page's heading, sees the old bound verdict go stale, binds a fresh hand-written verdict to the new evidence, and then finds no heading item on either page.

Correction after the leaf review (A under autopilot, 2026-10-29; slots/leaf-review-B.md F1), binding over the pick's reason: K9: the #505 seed reports the existing sentence floor's repair entries falling 49 to 2; the heading floor's convergence and total repair cost are unmeasured. The pick rests on reproducible detection and the existing paragraphs routing.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf:

- Smallest test at the real boundary: criteria 1-3 are proven through `verify-network.ts` `main` over temporary multi-site network roots built the way `test/verify-network.test.ts` already builds them, reading the written repairs envelope; no browser, live run or model call. Criterion 3 uses hand-written bound verdicts (`runVerifyOnce` for the stale exit, then a fresh bound pass), as the existing copy-verdict tests do; this proves routing and recomputation, never judge quality.
- New behavior shows one deliberate break: removing the heading floor turns criterion 1's proof red; removing the section-root drop turns criterion 2's exempt case red.
- No vanity tests and no hand-copied lists: criterion 5's proof reads the three page-kind files themselves; criterion 6 is proven by assembling a fresh top-N body through `assemble-page.ts` the way the existing assembly tests do; criterion 7 is proven by the retained recorded-body tests (K4), unedited.
- Writer and checker share one rule definition: `cross-site-copy-rule.md` already tells writers not to repeat another site's headings; the floor implements the identical-text case of that rule and `repair-paragraphs.md` gets the resolving line. The writer citation rule and `assertClaimBindings` stay one contract: the checker still accepts every form the writer is taught, plus the recorded page-level line.
- Model stages: `repair-paragraphs.md`, `verify.md` and the page-kind files are model-facing instructions. No done-criterion claims model behavior, so no recording is replayed or refreshed and no fresh model call is made. Only agreement tests reference these instruction files; no recording keys on their bytes (chart Findings, 2026-10-29).
- Existing tests that reuse one body across two sites and newly fail because of identical headings are fixed by changing the fixture body, never by exempting the heading.
- No live run, outside call, grant or machinery.

## Leaf architecture

Owned surfaces, all under `.claude/skills/write-satellite-content/`:

- `scripts/verify-network.ts`: `CollectedPage` gains the page's normalized section-root title set; `collectPageCopy` takes section-root titles and the page's own title as separate inputs at both call sites (`collectAffectedCopy`, `collectPeerCopy`) and keeps its current exemptNorms behavior for sentences; a new floor function beside `repeatFindings` emits `cross_site_heading_repeat`; the kind map routes it to `paragraphs`.
- `subroutines/targeted/repair-paragraphs.md`: one resolving line for `cross_site_heading_repeat`.
- `subroutines/phases/verify.md` step 2: the mechanical-floor sentence names the new code.
- `subroutines/targeted/page-kind-provider_review.md`, `page-kind-comparison.md`, `page-kind-topn_list.md`: citation rule bullets and examples (both page-level shapes removed), the top-N rank-item rule sentence (K2), and the top-N rule that rank items print no provider numbers, dates or named credentials (K8, C).
- Tests under `test/` proving criteria 1-6.

Consumer of K8 (C): `content-weaver-contract.ts` `claimSentences` splits on newlines so each rank item is one claim sentence, `assertNumberCoverage` needs a same-sentence citation for a printed dossier number, and `assertPageLinks` forbids profile links in rank items (`RANK_ITEM_LINK_FORBIDDEN`). Decision: unchanged; the writer rule keeps numbers out of rank items, and criterion 6 proves a fresh body written that way assembles.

Consumers of the changed state:

- `verify-network.ts` main runs the floor, then the verdict load (missing, stale, invalid exits) and `routeCopyVerdict`; repair items from the new floor join the same page buckets and the same repairs envelope (`group: bucket.site_id`). Decision: unchanged control flow; the heading floor runs where `repeatFindings` runs.
- `_shared/scripts/batch-lane.ts` repair and `write-satellite-batch` map repairs by kind (`paragraphs`), not by code. Open for the plan: confirm no reader of finding codes (status, logs, audit, batch-lane summaries) enumerates copy codes and needs `cross_site_heading_repeat`.
- `copy-evidence.json` (`collectCopyEvidence` serialization) and its `evidence_sha256`: Open for the plan: whether the new section-root set on `CollectedPage` stays out of the serialized evidence (preferred, so the judge's input and hash are unchanged) or must be added.
- `scripts/content-weaver-contract.ts` `assertClaimBindings` (called by `assemble-page.ts` and `verify-network.ts` through `runReviewPageChecks`) credits a page-level `Source:` line and masks `Source:` lines from sentence scanning. Decision: unchanged, as the recorded-body route.
- `write-review-copy/scripts/check-review-edit.ts` preserves a body's sorted link-target list. Decision: unchanged; this leaf rewrites no recorded body.
- Recorded-body proofs retained unedited (K4): `test/fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md` with `test/readable-outbound-links-e2e.test.ts`, `test/content-weaver-contract.test.ts` `CLEAN_BODY`, and the `test/verify-network.test.ts` Source-line link-count case.
- Instruction agreement tests reading the edited files (`cross-site-copy-rule.test.ts`, `reader-focused-copy.test.ts`, `topic-fact-docs.test.ts`, `verify-network.test.ts`) must still pass.

Open for the plan: whether any other file under `.claude/` (skill checksums, quickref or batch-kit copies of the page-kind or repair text) mirrors the edited instruction text and needs the same edit; a grep at charting found the page-level line only in the three page-kind files.

Exclusions with owners: judge rule text, `cross-site-copy-rule.md`, the "heading plus prose" part wording, `page-kind-parts.ts`, the `write-review-copy` satellite lane and the "ranked list" heading suffix stay as they are (chart Off route); repair-loop convergence, round bounds and cross-site repair coordination belong to #505 (recorded only); no renderer version is cut.
