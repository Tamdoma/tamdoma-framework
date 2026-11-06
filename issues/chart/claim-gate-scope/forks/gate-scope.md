# Gate scope

## Question

1. Which digits are printed figures? 1a (rec) mask provider-name spans, and do not count a digit run attached on its left to a letter or a letter-hyphen ("GLP-1"); digits that lead a token stay figures ("4.9-star"); fact numbers stay in the set; 1b exempt every hyphen- or letter-attached digit; 1c drop fact numbers.
2. How is a figure in a heading credited? 2a (rec) by an inline credit for the same resolved binding within that heading's section; 2b the first prose sentence under the heading only; 2c the same sentence only (link inside the heading); 2d anywhere on the page.
3. How is a figure read on a non-Google host credited? 3a (rec) by the binding's recorded source: Google-sourced kinds need the inline profile link, other hosts are named in text; hosts compare case- and `www.`-insensitively.
4. What does the review check freeze? 4a (rec) the set of link targets, with old before-records normalized; 4b the multiset.
5. Does page-level `Source:` credit stay? 5a (rec) yes, with no writer instruction to use it; 5b remove it.
6. Which records name a page's dilutor publishers? 6a (rec) name runs from the page's dilutor titles plus the recorded `publisher` of the page's assigned citation URLs; 6b titles only.
7. Which records name its region? 7a (rec) the site's config region and metro areas; 7b also the frozen neighborhood and qa-geo-scope pools.
8. How many allowlist builders and noun scans? 8a (rec) one of each, read by every caller.

### Carries

- Signposts (forks/signposts.md, Taken): 1a, 3a, 4a, 6a, 7a; findings: separate mechanisms (B), no blanket heading exemption (B).
- Intake #554, #559 (INTAKE.md).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, -C.md, -D.md.

- (B A3) Probes on the real gate, 2026-11-05: "Perfect Med Spa 57" fails MISSING 57; "GLP-1" fails MISSING 1; a non-provider source host fails WRONG_PROVIDER; an unbound heading figure fails MISSING; inline GBP passes; a page-level Source line passes.
- (B,C,D) The broken loop: gates reject honest inline credit and names, so writers fall back to Source stacks and vague anchors, which the operator rejects. The exact link multiset then freezes the review lane that would fix it.
- (B,C,D) Duplicates: `unknownProperNoun` (assemble-page.ts) copies `assertKnownProperNouns`, with diverging heading handling. The page allowlist is rebuilt four ways (prepare-briefs, assemble-page, verify-network including repair briefs with `dilutors: []`, home-display).
- (B,C) Dilutor `source` is the provenance value `fresh`, not a publisher. (B,D) `citations.schema.json` records an optional `publisher` per citation URL, and `dilutors.json` drops it.
- (B R2) Coverage picks candidates by equal value only, so equal values from different providers can false-credit. Any widening of credit scope must bind to the resolved binding, not the provider (C).
- (C) Neighborhood and qa-geo-scope pools are network-wide draw stock for a geo key, not the page's or site's recorded geography.

## Taken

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
