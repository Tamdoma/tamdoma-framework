# Map C: claim-gate-scope (#554, #559), read 2026-11-05

## System (1a)

- Stocks: (S1) dossier number set; (S2) page proper-noun allowlist; (S3) page link-target multiset in the review record.
- S1 built once per check by `dossierNumberSet` (rating, review count, every digit run in every provider fact claim, ranking evidence) and read by `assertNumberCoverage` via `assertClaimBindings` and `assertFieldClaimCoverage` in content-weaver-contract.ts. Fact digits are undifferentiated, so an address digit and a rating enter the same stock.
- S2 built by `buildPageProperNounAllowlist` (site list from `buildReviewProperNounAllowlist` + `extractPageSubjectEntities` title/city/geo_scope + extra topic-fact publishers). Flows: prepare-briefs `briefJson` bakes it and drops dilutor `source`/`verified_at`, keeping `{url,title}`; assemble-page `assemble` re-unions baked list + provider_context runs + topic publishers (reader fix precedent); verify-network `verifyPage` rebuilds it, and two repair-brief paths in verify rebuild again with `dilutors: []`.
- S3 built by check-review-edit `satelliteBody` (sorted `bodyLinks` targets, duplicates kept) and read by `comparePage` as exact JSON equality.
- Broken loop: gates reject honest inline credit and honest names, so writers fall back to page-level `Source:` stacks and vague anchors, the operator rejects that output, and the review lane that would fix it is frozen by S3. Each fallback makes the next gate harder to pass, not easier.
- Duplicate rules to delete: `unknownProperNoun` in assemble-page.ts is a second copy of `assertKnownProperNouns` in content-weaver-contract.ts (same masking and run regex), and heading handling already diverges (assemble downcases heading lines before its scan, verify does not). S2 has four build call sites with different extras. One builder and one scan, read everywhere, removes the class.

## Forks: #554

### F1 What counts as a printed dossier number?
- O1a Keep S1, scan only standalone numbers and mask provider-name spans before scanning. Digits inside an alphanumeric or hyphenated token (`GLP-1`, `57` in a provider name) are not printed claims. Pick. Reason: `dossierNumberSet` and `resolveBinding` already treat fact digits as candidates, so narrowing S1 loses real fact coverage (prices, years). Cost: masking must preserve character offsets, as the existing `Source:` and rank-marker masks do, because coverage compares link `proseStart` to sentence offsets.
- O1b Narrow S1 to rating, count and ranking values only. Rejected: drops a real failure signal for fact numbers (3a).
- Later risk: a provider name that is itself a claim-like number string still passes unbound. Accepted, a name is not a claim. Ordinals (`57th`) sit on the boundary, see Fog.

### F2 Figures in headings (lock: no blanket heading exemption)
- O2a A heading figure is covered when the first prose sentence under that heading carries the inline credit for the same binding. Pick. Reason: the claim stays bound and credited where a link can legally sit, and `claimSentences` already splits on newlines so heading and next sentence are adjacent units. Cost: coverage needs section adjacency, new logic in one place.
- O2b Keep the gate and add a writer rule that headings print no figures. Rejected as the only fix: already-written bodies fail on rerun (7a) and the review lane cannot always rewrite a heading without changing structure.
- Later risk O2a: a heading figure could borrow credit from an unrelated first sentence that links the same provider for a different number. Bind by candidate binding, not by provider alone, to close that.

### F3 Website-form credit and host matching
- F3a `urlHost` in content-weaver-contract.ts returns the raw host, no lowercase, no `www` handling (verify-network has its own lowercasing copy). Pick: normalize once in that one `urlHost` (lowercase, strip leading `www.`). Later risk: `www.x` and `x` can be different hosts in theory. In this dossier they name one provider site, and `PROVIDER_WEBSITE_LINKED` gets stricter, not looser. Pitfall: the printed-host regex in `assertClaimBindings` requires a non-dot boundary before the host, so a writer printing `www.mdlongevity.com` fails a search for the normalized host. The print check must accept an optional `www.` too.
- F3b A third-party host (`ilovetheupperwestside.com`) is not a `www` problem. `assertClaimBindings` calls a binding website-form only when the binding host equals the provider website host or the provider has no profile, so a fact read on a publisher site demands a Google link in every sentence. Pick: credit form follows the binding kind. `google_rating` and `google_review_count` need the inline profile link. A `fact` or `ranking_evidence` binding whose source host is not Google is credited by naming that host in text, which is what page-kind-topn_list.md already tells writers for website facts. Rejected: treating any non-profile source as website-form regardless of kind, because a Google figure could then pass by naming a host anywhere on the page. Cost: `covered` needs the binding kind, which `ResolvedBinding` already carries.

### F4 Review record link targets (S3)
- O4a Compare unique target sets, normalizing both sides inside `comparePage` so a before record written by the old code still passes (7a). Pick. Reason: `satelliteBody` is the only builder, the sentinel count still guards the client link, and duplicate or missing dilutor and profile links are already enforced by `assertPageLinks` at assembly and verify. The multiset is a duplicate rule.
- O4b Exclude only `Source:` line links from S3. Rejected: it still blocks adding a second inline link for a provider printed in two sentences, which F1 to F3 require.
- Later risk O4a: a review edit could delete a repeated inline credit and pass this check, then fail assembly claim coverage. That is the right gate to catch it, with a clearer message.

### F5 Keep shared `Source:` coverage?
- Pick: keep `sharedProviders` in `assertClaimBindings` so shipped bodies pass on rerun, and give writers no instruction to use it. page-kind-topn_list.md already describes only inline forms. Deleting the lane now breaks 28 written pages before any review edit lands. Cost: two credit forms stay legal until a later chart removes the legacy one.

## Forks: #559

### F6 Dilutor publisher names into S2
- Challenge to the signpost shorthand: carrying dilutor `source` into the brief does not yield a publisher name. In fixtures and in verify-network's placeholder row, `source` is the value `fresh`, a provenance mark. The name a writer wants (`Cleveland Clinic`, `City of Gulf Breeze`) can only come from the dilutor `title` today.
- O6a Derive extra names from the page's dilutor titles with the existing `runEntries` extractor, fed through the one S2 builder at prepare, assemble and verify. Pick. Reason: briefs already carry dilutor titles, so written briefs pass on rerun with no re-prep (7a), and `buildPageProperNounAllowlist` already takes extras. Cost and later risk: article headlines can over-allowlist capitalized phrases that are not publishers, widening the unknown-noun gate for that page only. Bounded to the page's own dilutors.
- O6b Add a real publisher field to dilutors.json at the planning producer and carry it through the brief. Cleaner record, rejected as the sole fix: existing networks have no such field, so nothing repairs on rerun. Viable as a later tightening on top of O6a.
- Verify pitfall: `verifyPage` builds S2 without any dilutor input and its repair briefs set `dilutors: []`. Fixing prepare alone leaves verify rejecting the same name. All S2 call sites must read the same builder inputs (F8).

### F7 Region names into S2
- A region stock exists but never reaches S2: network config `geography.region` plus per-site override via `siteRegion` in pool-paths.ts, already computed in prepare-briefs `siteGeos` for the smell gate only. Pick: pass that region string as a builder extra at prepare, and read the same config value at verify. Rejected: widening sitemap `geo_scope` upstream, since written sitemaps would not repair (7a).
- Later risk: a region string like a state name is one token and never tripped the two-token run check anyway, so the visible gain is only multiword regions. Whether `Florida Panhandle` is recorded anywhere is Fog, not assumed.

### F8 One S2 builder, one noun scan
- Pick: one exported builder in content-weaver-contract.ts taking site list, title, page geography, topic publishers, dilutor titles and region, called by prepare-briefs, assemble-page and verify-network (including its repair briefs). Delete `unknownProperNoun` from assemble-page and call the contract scan, with heading handling decided once. Cost: import and fixture churn across three scripts and their tests. Reason: every divergence found above (heading downcase, missing extras, `dilutors: []`) came from a second derivation, which 1a says to delete.

## Practitioner questions, pitfalls, external operations

- Q1 Do real dilutors.json titles for the dr-v-wellness pages contain the publisher as a capitalized run (`KFF Health News`, `Cleveland Clinic`)? O6a depends on it. Needs one read of that client artifact by someone cleared for it (4a keeps leaves out of client `.spec`, reading for evidence is a door call).
- Q2 Where, if anywhere, is `Florida Panhandle` recorded: config region, persona, or sitemap geo_scope? F7 only fixes names that exist in a record.
- Q3 In shipped bodies with a figure in a heading, does the first sentence under it restate and link that figure? O2a assumes the common case does.
- Q4 Are address facts meant to require a binding when printed as an address, or only when their digits print as a standalone figure? This decides the ordinal edge in F1.
- Pitfalls: masks must preserve offsets; `claimSentences` splits on sentence punctuation and newlines, so list lines and headings are separate units; `assertFieldClaimCoverage` shares `assertNumberCoverage`, so F1 changes display-field behavior too and needs a test there; check-review-edit records already on disk hold multisets, so O4a normalization belongs in compare, not only in record.
- External operations: none. The fix is local code and fixtures. Proof before handoff is the existing suites (assemble-page, readable-outbound-links e2e, check-review-edit tests) plus new cases for each fork pick. No live or paid call is called by this work.

## Evidence

- Operator tier: INTAKE.md and signposts.md Taken (1a, 3a, 4a, 7a; separate forks for #554 and #559; no blanket heading exemption), read 2026-11-05.
- Practitioner tier: the two GitHub reports inside INTAKE.md (#554 apollo-house 23 of 28 pages, #559 dr-v-wellness batches r1-b8/b10/b12), read 2026-11-05. Unverified intake per the reports themselves.
- Better-than-training tier (inspected code, 2026-11-05): content-weaver-contract.ts `assertClaimBindings`, `dossierNumberSet`, `claimSentences`, `assertNumberCoverage`, `assertPageLinks`, `urlHost`, `scanPageLinks`, `runEntries`, `buildPageProperNounAllowlist`, `extractPageSubjectEntities`, `assertKnownProperNouns`; prepare-briefs.ts `siteInputs`, `briefJson`; assemble-page.ts `assemble`, `unknownProperNoun`; verify-network.ts `verifyPage` allowlist build and repair-brief builders; check-review-edit.ts `satelliteBody`, `comparePage`; page-kind-topn_list.md citation rule.
- Model-knowledge tier: none relied on for a pick.

## Fog

- G1 Whether dilutor titles in the field reliably carry publisher runs, or only article headlines (Q1). This can flip F6 to O6b plus a repair route.
- G2 Whether any record holds compound region names like `Florida Panhandle` (Q2). If none does, part of #559 has no reader fix and needs a producer decision.
- G3 Whether the profile page-kind template, not read in this pass, instructs the page-level `Source:` form that topn_list omits. That decides whether F5 needs an instruction edit beyond keeping gate support.
