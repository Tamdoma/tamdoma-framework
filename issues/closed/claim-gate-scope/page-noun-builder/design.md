# Design: page-noun-builder

## Binding decisions, verbatim

From issues/chart/claim-gate-scope/forks/gate-scope.md, Taken:

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. Digit scanning masks provider-name spans (offset-preserving, as the existing masks do) and does not count a digit run whose left neighbour is a letter, or a hyphen preceded by a letter. Digits that begin a token stay figures, so "4.9-star" and "190-review" still need bindings. Fact numbers stay in the dossier set. The same scanner serves bodies and display fields. Reason: 3a (a real figure keeps failing); this synthesizes C's attached-digit rule with B D5's objection. Rejected 1b (B: exempts "4.9-star") and 1c (drops real fact figures).
- 2a. A heading's figure still needs a resolved binding, and its credit is met by an inline credit for that same binding anywhere in the heading's section (up to the next heading of equal or higher level). Reason: signpost finding "no blanket heading exemption" plus 3a (credit tied to the binding, not the provider, closes B R2's borrowing); D: multi-provider headings credit each provider in a later sentence. Rejected 2b (false-fails comparison headings, D), 2c (keeps forcing links into headings, which the report names as the blocker), 2d (borrows unrelated credit, C). Standing dissent (B D1): keep the same-sentence rule.
- 3a. Credit form follows the resolved binding's kind and source: `google_rating` and `google_review_count`, or any binding whose source is a Google profile, need the inline profile link in the claim sentence; a `fact` or `ranking_evidence` binding read on another host is credited by naming that host in the sentence. One `urlHost` lowercases and strips a leading `www.`, and the printed-host match accepts an optional `www.`. Reason: the page-kind templates already instruct this; C: the kind decides, so a Google figure cannot pass by naming a host.
- 4a. `check-review-edit.ts` compares the set of distinct link targets plus the sentinel count, normalizing records already on disk at compare time; losing a target's last occurrence still fails. Placement and counts stay with `assertPageLinks`. Reason: 1a (the multiset duplicates `assertPageLinks`).
- 5a. `sharedProviders` page-level Source credit stays for this fix, and no writer instruction offers it. Reason: 7a (28 shipped bodies keep passing while review inlines them). B and D conceded. Its removal is recorded off route for after known networks are inlined.
- 6a. A page's dilutor publisher names come from name runs (`runEntries`) in its assigned dilutor titles, and from the `publisher` recorded in the network's citations for those exact URLs when present. No name is guessed from a domain. Reason: 3a (both are records); B D3, D. Rejected 6b: titles often omit the brand. Standing dissent (C): citations add a second input lane.
- 7a. Region names come from the site's effective config geography: the region and its metro areas. Page city and geo scope already enter through `extractPageSubjectEntities`. Reason: 3a, page- and site-scoped records. Rejected 7b (C): pools would admit any pooled place on every page. Standing dissent (D, B): pools scoped to the site's geo key. Accepted cost: a place recorded only in pools stays rejected.
- 8a. One exported page allowlist builder in content-weaver-contract.ts takes the site list, title, page geography, topic publishers, dilutor names (6a) and region names (7a). prepare-briefs, assemble-page, verify-network (including its repair briefs) and home-display call it on records that already exist, so written briefs pass on rerun with no re-prep. `unknownProperNoun` is deleted and assemble-page calls `assertKnownProperNouns`, with heading handling decided once. Reason: 1a.
- Split (6a signpost): leaf inline-claim-credit (1a-5a, #554) and leaf page-noun-builder (6a-8a, #559), parallel, with no dependency.

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md), A's, 2026-11-05, restating 2a, 3a, 7a and 8a with no new mechanism:
- 2a precise form (C D1, B F1): a heading's figure still needs a resolved binding. Its credit is met when a non-heading sentence in the same section (up to the next heading of equal or higher level) prints a number of that same resolved binding (same provider, `dossier_ref`, `source_url` and `observed_at`) and meets that binding's credit form within that sentence, or when page-level Source credit covers the provider. Because the crediting sentence prints the figure, its link is consumed as today, and D's digit-less link case does not arise.
- 3a precise form (B F2, C D2, D3): a binding is Google-form when its kind is `google_rating` or `google_review_count`, or its `source_url` equals the provider's `google_business_profile`, and that provider has a profile. Google-form needs the inline profile link in the claim sentence. Every other binding, including Google kinds for a provider with no profile, is credited by naming its source host within that sentence's own text, with an optional `www.`.
- 7a records (B F3, C D4, D 2): config holds no metro-area field. Region names come from the site's effective region and the network config's `geography.service_area` entries, read through the config types and `pool-paths.ts`, which gain `service_area`. Page city and geo scope continue through `extractPageSubjectEntities`.
- 8a scan and inputs (C D5, B F4, D 3, C L3, B F7, F8, F11, C L4, L5, L6): content-weaver-contract.ts exports one text-level noun scan that returns the first unknown run or null and does not judge heading lines, which keeps assembly's policy. `assertKnownProperNouns` wraps it for whole documents. Assembly (per paragraph), verification, and the home display check (`homeDisplayFieldErrors`) call it, and `unknownProperNoun` is deleted with its test imports moved. The builder inputs come from records each caller already locates:
  - prepare-briefs: config, `dilutors.json` and `00-network/citations.json`;
  - assemble-page: the brief's dilutors plus citations and config located from the brief's site ancestor (an absent file contributes nothing);
  - verify-network: its loaded config, the page's dilutors and citations;
  - home-display: its config argument, the home page's dilutors and citations.
  `readPlanCitations` and `FrozenCitation` carry the optional `publisher` additively. `repairBrief` overwrites `proper_noun_allowlist` with the builder's output after base selection, on copied-prep and synthesized briefs alike.
- Leaf independence (C L8, D Part 2 3): no exported signature in content-weaver-contract.ts changes except by additive optional inputs. inline-claim-credit edits only the number, claim and link functions, and page-noun-builder only the proper-noun functions.

Signposts carried (issues/chart/claim-gate-scope/forks/signposts.md, Taken): 1a one builder and one rule, delete the duplicate; 3a records decide, never widen past the real claim; 4a framework code and fixtures only, no client `.spec`; 7a written briefs and bodies pass on rerun.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: each false failure is shown failing on the base first (B's probes); proofs run the real gates on framework fixtures; real-claim negatives stay failing; no external operation.

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`buildPageProperNounAllowlist` as the one builder with dilutor and region inputs, `runEntries` reuse, `assertKnownProperNouns` as the one scan);
- `prepare-briefs.ts` (`siteInputs`, `briefJson`), `assemble-page.ts` (`assemble`; `unknownProperNoun` deleted), `verify-network.ts` (`loadInputs`/`loadSite` loading dilutors and citations, `checkPage`, `repairBrief`), `home-display.ts` (`loadDisplayCheckCtx`, `homeDisplayFieldErrors`);
- `_shared/scripts/site-draws.ts` `readPlanCitations` and `arch-plan-satellite-network/scripts/link-allocator.ts` `FrozenCitation` (additive optional `publisher`); `scripts/satellite-ledger.ts` `SatelliteNetworkConfig.geography` and `lib/pool-paths.ts` (`siteRegion`, `effectiveSiteGeography`) for `service_area`;
- tests that import `unknownProperNoun` (prepare-briefs and assembly tests);
- the existing assembly, verify and display tests where proof cases land, chosen by the plan.

Consumers of the changed state: every writer batch (briefs carry the larger allowlist); write-review-copy satellite lane; display-copy unit.

Exclusions: claim and number gates (inline-claim-credit); geo pools; schema changes to dilutors.json or briefs unless the plan proves a reader cannot reach a record otherwise; client networks.

Shared-file rule: no exported signature in content-weaver-contract.ts changes except by additive optional inputs; this leaf edits only the proper-noun functions (`runEntries` through `assertKnownProperNouns`, `buildPageProperNounAllowlist`).
