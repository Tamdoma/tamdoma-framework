# Client link rule · B

This round replaces mandatory client referrals with editorial choices. My recommendation is zero or one client-domain link per page, no client link in shared chrome, and no density or anchor quotas. The existing content writers make the semantic choice. Scripts check the resulting links. These are proposed decisions, not Taken answers.

Paths below are relative to the framework repo. `skills/` means `.claude/skills/`. All local evidence was read on 2026-09-28. No other slot's round was read.

## Findings

- **F1. The allocator chooses placement, not whether to link.** `skills/arch-plan-satellite-network/scripts/link-allocator.ts:217-250` assigns every page body or footer. The default body count is `round(0.4 × all pages)`, restricted to eligible kinds. Local QA uses `qa_client_cta_density` for question bodies and gives everyone else a footer link. `:259-269` allocates anchor quotas over all pages. `:294-325` emits a mandatory client link per page. `scripts/network-plan.ts:656-661` counts drawn pages as network link slots. Appended pages use a separate allocation.
- **F2. The renderer can add a second referral.** `skills/dev-render-satellite/scripts/site-dist.ts:173-189` takes the first footer-position URL anywhere in the plan, replaces its anchor with the hostname, and supplies it to every page at `:395`. `scripts/render-page.ts:168-184` renders it in both footer variants. A body-linked page can therefore also get the shared footer link. This happens when any footer entry exists, not unconditionally on every possible plan. Removing allocation alone does not remove the authored-footer fallback at `render-page.ts:170`.
- **F3. Placement guidance is ineffective and anchor types are misleading.** `link-allocator.ts:204-207` uses the page title for both partial and exact match. `:305` supplies the same next-steps hint for every body link. `skills/write-satellite-content/scripts/prepare-briefs.ts:241-252` drops `body_link_planning`. `test/prepare-briefs.test.ts:1096-1135` deliberately tests that omission. Actual writing instructions still favor conclusions and verdicts in `subroutines/targeted/page-kind-article.md:23`, `page-kind-blog_post.md:23` and `page-kind-comparison.md:29`.
- **F4. Absence is not yet a first-class outcome.** `prepare-briefs.ts:243-244` invents a footer link when a plan entry is missing. `data/page-brief.schema.json:49-77` requires an object. `scripts/content-weaver-contract.ts:178-199` permits a missing body host only through a refusal. `scripts/finalize-network.ts:193-207` omits refused links, but otherwise rebuilds the manifest from planned values. A valid editorial zero should not be reported as failed placement.
- **F5. Existing verification does not enforce a domain-wide maximum.** `scripts/verify-network.ts:415-419` checks whether each manifest target appears in a set of body targets. It cannot distinguish one occurrence from two. `skills/test-audit-satellite-network/scripts/audit-core.ts:783-804` checks exact planned URLs and whether any matching anchor has the planned position. It does not reject an extra client citation or shared footer link. Its QA check at `:1424-1444` still requires the configured CTA count.
- **F6. Both readability defects remain in the v2 content path.** `content-weaver-contract.ts:205-210` injects `dilutor.title` as the anchor. `assemble-page.ts:472-473` and `finalize-network.ts:201-218` reconstruct anchors from the brief or plan. The three review instructions still request a literal source URL, at `page-kind-provider_review.md:20`, `page-kind-topn_list.md:19` and `page-kind-comparison.md:20`.
- **F7. Citation validation needs repair, not just new prose instructions.** `content-weaver-contract.ts:631-643` removes complete Markdown links before checking sourced numbers. A number outside `[source](url)` can then fail because its source vanished. A number inside the anchor can escape the check because the number vanished too. `:672-679` accepts raw URLs or its narrowly recognized raw-URL footnote. Linked citations must preserve both claim text and source identity during validation.

## Q1 · Who decides which pages link to the client?

The chart destination rules out coverage of every page. Relevance alone does not logically guarantee that. Let P be the site's published content pages and L the pages with a client-domain hyperlink. The literal destination requires `0 ≤ L < P`. It permits a whole site with zero links and gives a one-page site no client link.

Research: **operator** · this chart's destination and intake #80, read 2026-09-28. **better-than-training** · F1, F4 and F5. **practitioner** · Maile Ohye recommends useful outbound references rather than formula-driven linking [S1]. No inspected source establishes a safe client-link percentage.

- **A (recommended). Existing writers choose useful links.** The plan supplies permitted destinations and page eligibility, not promised referrals. Preserve the existing default exclusions for home, about and contact. Local QA cluster pages remain without client links. Each eligible writer chooses zero or one link while writing. Finalization records actual links. Verify enforces the page maximum and `L < P`. This removes random link allocation and uses the session already judging the prose.
- **B. A planning session selects a relevant proper subset first.** Freeze selected slugs and destinations after the sitemap exists. Writers can still decline a poor fit. This offers earlier review, but adds a semantic decision between today's deterministic planning outputs and allocation. Merely saying “the planner chooses relevant pages” is insufficient. Today's planner hashes slugs and has no relevance judgment.
- **C. Set a per-site rate or range.** A ceiling can constrain coverage, but a floor forces links and a seeded rate invents demand. A percentage and its rounding still need an operator choice. I have no evidence for recommending a number.

Pitfalls: A changes `link-plan.json` from mandatory placements to allowed choices. That contract change must be explicit. If every page really needs a client-domain source, the stated destination conflicts with the content. Report that conflict. Do not silently delete evidence to achieve a percentage. No required difference between sibling sites' rates follows from relevance.

## Q2 · Should any site keep a client link in its footer?

Research: **operator** · #72 and #81. **better-than-training** · F2 and Google's current spam policy [S2]. The policy names distributed footer links. It does not establish a safe minority of sites.

- **A (recommended). Remove client links from shared chrome on every new-rule site.** Retain the ordinary footer and its renderer ownership. Remove both the site-wide plan promotion and authored client-footer re-emission.
- **B. Keep them on selected sites.** This needs a separate editorial reason and still links every page on each selected site. It contradicts the current destination and cannot be treated as a small variation of A.

Pitfalls: A new closing paragraph on every page recreates #81 without a footer tag. Footer removal must be verified against rendered HTML, including body-linked pages and old authored-footer input.

## Q3 · Who chooses the anchor and its place in the article?

Research: **better-than-training** · F3. **practitioner** · Kate Moran's link-label guidance [S3] and Ohye [S1] favor clear destination descriptions. Current Google documentation favors descriptive anchors with surrounding context [S4].

- **A (recommended). The writer chooses a descriptive anchor where the reference helps the sentence.** Remove mandatory anchor-type proportions and the shared next-steps hint. A brand name is acceptable when that is the clearest description. Do not require naked URLs, exact-match keywords, a final paragraph, or different wording on each site. Keep in-session anchor judgments, already defined in `skills/write-satellite-content/subroutines/validation/anchor-text-probe.md:5-16`.
- **B. Keep anchor-type quotas over selected links.** Recalculate against actual selected links, including zero totals and appended pages. Pass meaningful placement guidance into briefs. This preserves allocation machinery and can still force an unnatural anchor.

Pitfalls: A reverses the quota sentence in plan-script criterion 6 as well as its every-page sentence. Remove the unused `body_link_planning` contract rather than claiming it controls writers. Record actual anchor text in manifests. Per-site variation should follow different content, not a new uniqueness quota.

## Q4 · Does a client-domain source citation use the same allowance?

Research: **operator** · #77 explicitly says citations must not exceed the client-link budget. **better-than-training** · F5 and F7 expose the current gaps.

- **A (recommended). Count every rendered hyperlink to the client domain in the same zero-or-one allowance.** A factual citation can be the page's one link. It replaces an additional CTA. Count occurrences, not distinct URLs. Include client subdomains and `www`, using a parsed hostname comparison with domain boundaries. Google Maps is not the client domain just because it describes the client. A plain business name or a URL in structured source data is not a rendered hyperlink.
- **B. Permit several necessary client citations, with no extra CTA.** This accommodates facts that need different client URLs. It explicitly relaxes the shared allowance and requires a separate citation rule. It must not enter through a “source” label that hides referrals from counting.

Pitfalls: One linked source can support several claims only when it actually contains them. Repeated internal references can point to one source note. Two distinct required client sources cannot always fit A. Report that conflict before publication. Never replace a linked source with an unreadable raw URL, remove a required claim silently, or claim an unrelated source supports it. Known alternate client domains need explicit source identity. Do not infer them from name substrings.

## Q5 · How should #76 choose authority-link anchors?

This is now sharp enough for its own fork. Its anchor choice does not depend on a client-link percentage.

Research: **operator** · #76 names copied titles and challenge pages. **better-than-training** · F6. `skills/arch-plan-satellite-network/scripts/network-plan.ts:156-172` accepts a valid URI and nonempty title, which does not establish that the source is useful. **practitioner** · Moran [S3].

- **A (recommended). Writers author contextual anchor text against the frozen authority URLs.** Keep fetched titles as source metadata. Assembly preserves the chosen anchor and checks the planned URL. Finalization records the actual anchor. Existing judgments assess its meaning.
- **B. Research stores one cleaned display name per URL.** This is simpler to inject but can still read badly in a sentence and will repeat across sites.

Pitfalls: Renaming “Attention Required” to an institution name does not make the underlying source usable. Reject or replace unusable sources through the research input process. Do not add arbitrary title word limits or require different labels for the same institution. A challenge-title word list alone cannot establish source quality.

## Q6 · Should #77 use linked phrases or source notes?

This is also sharp enough for its own fork. The remaining choice concerns evidence presentation and repeated claims, after Q4 settles counting.

Research: **operator** · #77 permits linked phrases or readable footnotes. **better-than-training** · F7. **practitioner** · Moran [S3] and Google's external-link examples [S4].

- **A (recommended). Use linked phrases by default and a shared readable source note when several claims cite the same source.** Preserve the exact `source_url` and `observed_at` in evidence. Each claim must resolve to its supporting source. Reader-visible prose and prose-bearing schema fields contain no raw URL code spans.
- **B. Use linked phrases only.** This avoids footnote syntax and renderer support, but repeated citations can consume Q4's allowance. Consolidating the claim text is then required.

Pitfalls: Change the validator with the writing rules. Do not exempt numbers inside links. A source note must render as working HTML and associate with its claims. Do not remove legitimate machine-readable URL fields from JSON-LD while cleaning prose. Existing tests must cover readable citations that pass and unsupported claims that fail.

## Q7 · How does the new rule reach already-built v2 sites?

Research: **operator** · satellite-update-loop Q43, `issues/chart/satellite-update-loop/forks/update-loop.md:18`, requires frozen renderer closures. **better-than-training** · `skills/dev-render-satellite/scripts/render-sites.ts:143-155` keeps the recorded renderer pin unless an upgrade is requested. `skills/arch-plan-satellite-network/scripts/network-plan.ts:766-767` rejects unauthorized snapshot drift.

- **A (recommended). Release the new contract for new v2 networks and use explicit upgrades for existing v2 sites.** Preserve old renderer bytes. Define and test the content-plan transition together with the renderer upgrade before claiming existing sites comply. Legacy networks remain outside this work.
- **B. Limit this delivery to new v2 networks.** Keep existing v2 sites on their recorded policy and state that limit in the leaf. This is smaller but leaves their current footprint intact.

Pitfalls: Editing current renderer source alone does not update pinned builds. Mutating `renderers/1.0.0` would violate Q43. A renderer upgrade alone also cannot rewrite old link plans and authored bodies. The leaf needs an explicit rollout boundary.

## Contract and work map

Proposed replacement for plan-script criterion 6, subject to Q1, Q3 and Q4: “Link allocation writes schema-valid permitted-link and authority-source inputs. A page may publish zero or one client-domain hyperlink where it supports the content. A site may publish zero client links and must not link from every published content page. Shared chrome emits none. No client-link density or anchor-type quota applies. Citations retain frozen-source provenance. Verification checks actual content and rendered links.”

| Surface | Required change and evidence |
| --- | --- |
| **W1. Planning and configuration** | Replace mandatory allocation, page-based quota totals and peer anchor accounting in `link-allocator.ts:259-325` and `network-plan.ts:273,656-730`. Update plan-script `brief.md:33` and the new leaf's supersession text. Remove obsolete required rate and anchor controls from `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:14-17,230-265,1196-1200`. Do not retain controls that have no effect. |
| **W2. Data contracts** | `skills/write-network-link-plan/link-plan.schema.json:52-106` still requires a placed client link. Its location under the retiring skill does not make this live v2 dependency disposable. Update its surviving owner and consumers. Update `write-satellite-content/data/page-brief.schema.json:49-87`, page evidence, refusals and `weave-manifest.schema.json:128-161` as required by authored anchors and resolved links. Zero placement must be explicit and distinct from malformed input. |
| **W3. Content and repair** | Update `prepare-briefs.ts:241-252`, `content-weaver-contract.ts:157-261`, `assemble-page.ts:290-326,467-473` and `finalize-network.ts:193-218`. Remove missing-plan footer invention. Update the literal assembly command in `write-satellite-batch/SKILL.md:62-68`, targeted writer and repair instructions, and `verify-network.ts:576,593` repair-brief footer defaults. The final manifest describes emitted links, including client-domain citations. |
| **W4. Verify and audit** | Replace mandatory presence with actual domain counting and evidence checks in `verify-network.ts:388-419` and `audit-core.ts:783-820`. Replace QA density enforcement at `audit-core.ts:1424-1444` and footer-only positions in `scripts/audit-rules.ts:42-46`. Check page maxima, site coverage and zero client anchors in chrome. Source checks must retain Markdown anchor text and destinations. |
| **W5. Renderer and release** | Remove global client-link transport from `site-dist.ts:173-189,395`, `templates/context.ts:22` and footer injection from `render-page.ts:168-184`. Handle authored footer input explicitly. Release a new frozen closure and retain old-pin expectations. Q7 also owns plan snapshots and config compatibility. `admin-satellite-network-decommission/scripts/teardown-core.ts:687-690` dispatches by link-plan schema version, so schema changes must be coordinated with the retained shutdown consumer. |
| **W6. Source readability** | Change authority-anchor injection and manifest reconstruction identified in F6. Change all three review-kind citation instructions and `assertSourcedNumbers` identified in F7. Inspect rendered prose and prose-bearing schema values, not only Markdown source. |

Test ownership follows those surfaces. Update `arch-plan-satellite-network/test/link-allocator.test.ts` and `network-plan.test.ts`. Update content `prepare-briefs`, `prepare-briefs-live-plan`, `assemble-page`, `finalize-network`, `verify-network`, `review-page-contracts`, `content-weaver-contract` and `content-batch-*` tests. Update renderer `render-page`, `run-render-sites`, fixture contexts and per-version expectations. Extend the audit fixture runner and `CLIENT_LINK_PAYLOAD_MISSING` coverage for zero links, extra links and QA exclusions.

Essential regressions are a site with zero client links, an eligible page with no link, a body link plus accidental footer link, two client-domain URLs on one page, a client citation replacing the CTA, valid linked evidence, unsupported numbers inside anchors, a title that differs from its chosen anchor, appended-page updates and repair reruns that do not restore deleted referrals. Verify old renderer pins retain their expected bytes.

Recommend **three leaves**. **L1** owns the client allowance end to end, including footer removal, counting, contracts and rollout. **L2** owns contextual authority anchors and unusable source handling for #76. **L3** owns readable provider citations and source verification for #77. L2 can proceed independently once its fork is taken. L3 consumes L1's shared client-domain allowance. Shared files alone do not create a dependency.

## Sources and searches

- **S1 · practitioner.** Maile Ohye, Google Developer Programs Tech Lead, [Linking out: Often it is just applying common sense](https://developers.google.com/search/blog/2008/10/linking-out-often-its-just-applying), 2008-10-08. Read 2026-09-28. Supports useful references and descriptive anchors. Its old numerical all-links guidance is not a client-density recommendation and is not adopted here.
- **S2 · better-than-training.** Google Search Central, [Spam policies](https://developers.google.com/search/docs/essentials/spam-policies#link-spam), updated 2026-08-28. Read 2026-09-28. Names distributed footer links and ranking manipulation. Changing placement or percentages does not establish compliance. Advertising links need appropriate qualification when applicable.
- **S3 · practitioner.** Kate Moran, Nielsen Norman Group UX researcher, [Better Link Labels](https://www.nngroup.com/articles/better-link-labels/), 2019-03-24. Read 2026-09-28. Supports concise, specific labels that accurately set destination expectations. This supports contextual anchors, not forced per-site synonyms.
- **S4 · better-than-training.** Google Search Central, [Link best practices](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), updated 2025-12-10. Read 2026-09-28. Supports contextual external citations and readable anchor text. It supplies no client-domain coverage percentage.
- **S5 · operator.** CHART, current fork and complete intake #72, #76, #77, #80 and #81, read 2026-09-28. They establish the requested outcome. The numerical ceiling and writer ownership above remain B's proposals.
- **S6 · better-than-training.** Live files cited in F1-F7 and W1-W6, inspected 2026-09-28. This round did not modify or execute the pipeline.

Searches on 2026-09-28 included `site:developers.google.com/search/blog John Mueller outbound links anchor text`, `site:nngroup.com/articles "Link Text"`, and `"client links" "percentage" "site" "Google" study`. They found useful editorial guidance. No qualifying source found a validated safe client-link percentage, a required per-site range, or evidence for keeping footers on a particular minority of sites. Those numbers would be product choices, not research conclusions.

Reply `1-A 2-A 3-A 4-A 5-A 6-A 7-A`, or give numbered alternatives.

## Challenge check

The largest open tradeoff is semantic ownership. A writer-led rule removes allocation machinery, but requires changing the plan's authority and checking actual outputs. A frozen editorial subset is defensible if pre-writing approval matters enough to justify another decision pass. Neither a random quota nor the current deterministic script proves relevance. The strict one-link cap can conflict with necessary multi-source provider evidence. Q4 must settle that case. Finally, readability and genuine reader value have source support. Making a network appear independent through varied percentages does not.
