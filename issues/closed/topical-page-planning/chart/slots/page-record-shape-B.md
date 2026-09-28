# Page record shape · B

This round settles where page meaning becomes a planning input and whether ranked entries are navigation. Recommend Q1-A and Q2-A. Two planning paths and the existing link handoff need attention before this can become a complete leaf.

Read on 2026-09-28. Skill-relative code paths below start at `.claude/skills/`. No other peer slot was read.

## Q1 · Where should the article's subject, title, slug and section become one record?

The current input cannot express their relationship. `arch-discover-providers/scripts/build-pools.ts:39` stores a sourced string with a page kind and route key. At line 374 it freezes only that string into `slugs`. `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:443` draws these strings independently by kind. Line 288 chooses a parent by modulo. Line 479 derives the title from the slug. Replacing only line 288 cannot fix a slug about facials attached to an article about brows.

Research: operator tier · #68 and #75 in `issues/chart/topical-page-planning/INTAKE.md`, read 2026-09-28, require compatible sections and subject-derived routes. Practitioner tier · Page Laubheimer, NN/g information-architecture researcher, [Taxonomy 101](https://www.nngroup.com/articles/taxonomy-101/), 2022-07-03, distinguishes content relationships from navigation and recommends consistent topic metadata. His account of NN/g's own article topics supports recording the relationship before selecting navigation. Primary tier · [Google URL guidance](https://developers.google.com/search/docs/crawling-indexing/url-structure), updated 2025-12-10, recommends logical, readable URLs. It does not prescribe this repository's schema.

- **A, recommended:** Research authors a page record with subject, display title, readable slug and an explicit parent-group reference. Freeze the record and its research provenance together. The planner selects compatible parents and children. The writer receives the selected subject. This removes independent draws that can disagree about what a page is.
- **B:** Keep flat pools and let sitemap generation infer topic matches. This is smaller only if the outcome is limited to changing parents. To fix #75 as well, it must also recover subjects, author titles and slugs, and pass that meaning to the writer. The current pool contains no authoritative subject to recover.

| Option | Change size | What it removes | What remains |
|---|---|---|---|
| A | Changes research instructions, observation and frozen schemas, pool build and count checks, sitemap selection, writer briefs and fixtures | Modulo parenting and separate subject, title and slug choices | Research can still classify a subject badly. The research session judges meaning |
| B | Small for a parent matcher alone. Comparable or larger for the full outcome once semantic authoring and frozen results are added | Modulo parenting where the matcher finds a valid parent | Ambiguous slug interpretation, absent compatible sections and title-from-slug coupling unless separately replaced |

Use the existing bound QA record as a pattern. `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts:30` already binds question, slug and group. `generate-sitemap.ts:291` resolves its group exactly. Do not add a second topic-matching model beside this one.

The record must reach the writer. `write-satellite-content/scripts/prepare-briefs.ts:230` currently copies only slug, kind, URL and title. Its brief at line 672 has no subject or parent-group field. A richer pool that gets flattened here leaves the content mismatch possible.

Pitfalls: A record proves the relationship was chosen, not that it is sensible. Keep semantic judgment in research. Use code for valid references, unique routes and feasible selection. `arch-discover-providers/subroutines/discovery/search-pools-citations.md:29` currently says never invent a slug. Clarify that titles and slugs are editorial wording derived from a sourced subject. They are not quotations that must appear verbatim on the source page. Keep archetype routing as internal selection metadata, not public URL tokens.

## Q2 · Where should ranked entries after the client link?

There are two independent counts today. `generate-sitemap.ts:448` takes a provider prefix for review pages. Line 482 gives every top-N page the entire ranking. `write-satellite-content/subroutines/targeted/page-kind-topn_list.md:15` requests all provider records and line 25 requests the full order. Merely shortening sitemap `providers` will not shorten the writer's list. `prepare-briefs.ts:684` still supplies the whole geography.

Research: operator tier · `issues/chart/client-link-footprint/forks/client-link-rule.md:34` records the 2026-09-28 correction. Line 36 bans every other rank-item link and gives the root list the single client link. `forks/outbound-anchors.md:24` separately restricts provider links to profiles. Practitioner tier · Kate Moran, NN/g UX researcher, [Better Link Labels](https://www.nngroup.com/articles/better-link-labels/), 2019-03-24, says links should set accurate destination expectations. That makes C's mixed destinations a design cost. It does not establish that every provider name must be clickable.

- **A, recommended:** Keep the full evidence-backed ranking. Only the client's first item on the root top-N page links to its website. Other rank items stay plain text. This follows the latest recorded instruction and creates no review pages solely to supply destinations. It explicitly forecloses #78's earlier demand that every row link somewhere.
- **B:** Keep only providers with review pages. Competitor entries link to those internal pages. This gives those entries one consistent destination type. It changes which providers the published list includes. Preserve their relative dossier order and make the title's count match the resulting list.
- **C:** Keep the full ranking. Use an internal review when present and a recorded profile otherwise. This preserves coverage but adds two destination types and a missing-profile case. Criterion 3 of the handed-off leaf explicitly permits a null profile. C therefore cannot promise a destination for every row without another rule.

### What each choice changes in readable-outbound-links

The contract is `issues/open/client-link-footprint/readable-outbound-links/brief.md`. Criterion 4 is line 16. Criterion 5 is line 17.

| Choice | Criterion 4 | Criterion 5 |
|---|---|---|
| A | Keep the ban on every non-client rank-item link. Keep plain source labels inside rows and linked source notes outside | Keep the rank-item rejection and the single planned root-client exception |
| B | Replace the blanket ban with one planned internal review-navigation link per competitor row. Explicitly narrow QG for this navigation. Keep profile citations and dilutors outside rows | Accept only that provider's planned review URL as the new navigation exception. Keep evidence bindings and reject provider websites. An internal review link is not a source binding |
| C | Make the same internal-navigation exception. For an unreviewed competitor, allow its recorded profile as the destination. State what happens when it is null | Validate the planned destination against the actual review route or that provider's recorded profile. Keep evidence bindings and reject generic search URLs and provider websites |

B and C also require changing criterion 8's negative competitor-link fixture at line 20, the examples and the design's QJ statement. Leaving those unchanged creates contradictory acceptance criteria. Both need an explicit operator amendment to QJ and a navigation exception to QG. No implication from the word “internal” can override the current “any link” ban.

For B or C, derive review destinations from the selected sitemap's `provider_name` and `url_path`. Reviews have top-N parents under `arch-differentiate-satellite-anatomy/data/parent-child-rules.json:16`. Guessing `/provider-slug` is insufficient. Pass the selected list and destinations into the writer brief instead of editing the source dossier ranking.

Pitfalls: A is a policy choice, not a delivery of the present chart destination “every ranked provider links somewhere real”. Amend that destination if A is taken. Do not report #78 fixed by making all competitor rows unlinked. B discards ranking coverage to fit the page inventory. C needs a follow-up choice between obtaining every missing profile, omitting those providers or permitting plain rows. The last choice abandons C's promised coverage. No option creates another client-website link on secondary lists.

## Q3 · Must later article additions use the same subject and parent contract?

`arch-plan-satellite-network/scripts/network-plan.ts:284` creates later-cycle pages independently of the initial generator. Lines 307–312 select their parent by modulo too. Fixing the initial pool and sitemap leaves this second producer intact.

Research: primary tier · that function and its drift check at lines 360–369, inspected 2026-09-28. Existing sitemap entries must remain identical. This makes later additions part of the defect surface while preventing repair by moving published pages.

- **A, recommended:** Cover both producers. Each accepted new article binds its subject, title, slug and an existing compatible parent before plan writes. If no compatible parent exists, report that the idea cannot be placed. Preserve published routes and parents.
- **B:** Fix initial sites only. Record later-cycle parenting as a separate unresolved destination. This is smaller but cannot support a claim that v2 articles always sit under matching sections.

Pitfalls: Do not silently re-parent old articles when research groups change. Do not add new section creation to an article-add operation without a separate decision about that capability.

## Q4 · What happens when no coherent page set can meet the drawn counts?

Binding records alone is insufficient. `generate-sitemap.ts:270` draws counts independently. Lines 449–450 also draw QA questions and groups independently, so even the existing bound QA model can select a question whose group was not selected. Line 296 then fails. #68 expressly says sections must be chosen so the leaves can fill them.

Research: primary tier · these selection functions, read 2026-09-28. Practitioner tier · Laubheimer's source under Q1 recommends organizing known content and avoiding poorly supported categories. The implication here is joint selection by group capacity, not guessing parents after independent draws.

- **A, recommended:** Keep the current drawn counts. Select a coherent set jointly. If none exists, stop before output with the missing group capacities so research can supply appropriate records. This preserves the current page-count policy.
- **B:** Choose any feasible counts within the existing page-mix bands and total minimum. This accepts more researched inventories but changes count selection and its deterministic fixtures.

Pitfalls: A must distinguish an impossible inventory from one unlucky independent sample. Do not fail a feasible inventory because the first shuffled groups were incompatible. Neither option permits unrelated fallback parents. Pool sufficiency needs group capacity, not just array length. `arch-discover-providers/scripts/build-pools.ts:388` already preserves QA group records but its neighboring topic pool is separate at line 402.

## Q5 · Which leaf owns making the required root top-N page real?

This is a handoff ownership gap, not a proposal to reopen the one-client-link policy. `generate-sitemap.ts:431` creates a `home` page at `/` for every site. Lines 523–539 require exactly one `home`. Top-N pages are children of `/` under `parent-child-rules.json:15`. The existing leaf nevertheless requires a root top-N page in `issues/open/client-link-footprint/one-client-link/brief.md:14` and tests its link at line 18.

Research: operator tier · QJ at `client-link-rule.md:36`. Primary tier · the generator and handed-off brief above, inspected 2026-09-28. The required root page is not produced by the current generator.

- **A, recommended:** Make the existing `one-client-link` handoff explicitly own the review-root planning change and its affected schemas, mix and checks. This keeps the prerequisite with the behavior that already requires it.
- **B:** Assign root planning to this chart and record an explicit dependency for the link leaf. This can work, but both contracts must name the boundary before implementation.

Pitfalls: A review site currently has several top-N pages. Only its root list receives the client-website link under every Q2 option. Do not solve the absent root by silently choosing the first nested list or by repeating the client link on every list.

## Challenge check

Q1-A has a larger schema diff than a parent matcher. Its advantage is removing the missing meaning that makes the matcher speculative. Q2-A preserves the latest operator rule but gives readers less direct access from ranked names. [Google's link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), primary tier, updated 2025-12-10, recommends contextual internal links and an incoming internal link for each important page. That is a reason to verify review-page discoverability. It does not require those links inside rank items. If direct row navigation is the desired outcome, choose B and amend the conflicting handoff explicitly.

All outside sources were read on 2026-09-28. Searches for NN/g taxonomy, better link labels and Google URL and internal-link guidance found relevant sources. No empty search is relied on. Code findings are static inspection, not measured build results.

Reply `1-A 2-A 3-A 4-A 5-A`, or give numbered corrections. These are recommendations, not recorded decisions.
