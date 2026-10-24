# Slot B disagreement-only rebuttal

Evidence read 2026-10-21. Only the merged map and relevant code were read for this rebuttal. Paths below are relative to `.claude/skills/` unless stated otherwise.

## D1 Reader form

**None** on the recorded B fork positions.

**F1: The agreed-facts wording overstates the contract.** “`ranking.criterion` is a machine key” is true for built-in criteria, not every accepted value. “Every default network prints `google_rating` today” describes what the check demands, not observed output from every network. Counter-position: the producer emits the default key and the checker requires its literal occurrence in applicable page bodies. Existing prose and operator criteria remain permitted, and literal presence does not establish visible printing.

Evidence: **better-than-training**, `arch-discover-providers/scripts/build-providers.ts::rankGeography` emits `google_rating`; `rankWithOverride` preserves operator text; `write-satellite-content/scripts/content-weaver-contract.ts::DossierRanking`, `validateDossierRanking`, `assertMethodologyNote` accept a string and check raw Markdown body inclusion. The broader B tag should be narrowed accordingly.

## D2 Methodology and link text

**F2: “Visible prose only, close the link-text hole (B)” merges two different changes.** My map requires methodology text to be visible, excluding satisfaction through hidden link titles or metadata. Visible link anchor text can contain a valid criterion. I did not recommend closing the general proper-noun bypass in link text. My Q1 explicitly leaves that hardening outside this chart unless separately chosen.

Counter-position: test that the reader phrase appears in rendered text. Do not make this a blanket ban on linked methodology text or a general link-entity validation project. A legacy workaround whose criterion is visible in its anchor text need not fail solely because it is linked.

Evidence: **better-than-training**, `content-weaver-contract.ts::assertMethodologyNote` currently scans raw Markdown, while `assertKnownProperNouns` strips links; `assemble-page.ts::unknownProperNoun` also strips links. `dev-render-satellite/scripts/render-page.ts::createMarkdown` renders anchor text visibly. **Model-knowledge recommendation**, supported by my own `issues/chart/satellite-name-checks/slots/map-B.md`, D2 and Q1.

## D3 Criterion runs

**None.**

## D4 Sourced fact names

**None.**

## D5 Existing briefs

**F3: Assembly acceptance alone does not settle writer adoption.** C's union with `provider_context` can remove the assembly failure for names already present in the frozen geography. It still leaves the writer's baked `proper_noun_allowlist` unchanged. A's reconstruction from live verify inputs has the same writer problem and also changes which source snapshot assembly trusts.

Counter-position: I retain narrow refresh plus repair-brief refresh unless an alternative explicitly proves both writer access and assembly/verify agreement for old briefs. A third script is a proposed means, not an unconditional architectural requirement. An alternative that proves the same outcome can remove that leaf. Do not count a passing old-body assembly test as proof the writer was allowed to write the name.

Evidence: **better-than-training**, `write-satellite-content/scripts/prepare-briefs.ts::briefJson` stores both the allowlist and provider context; `assemble-page.ts::assemble` checks the stored allowlist; `verify-network.ts::loadSite` / `checkPage` rebuild from current inputs; `repairBrief` spreads an existing prep brief without refreshing either field. `write-satellite-content/subroutines/targeted/page-kind-service.md::LLM Template` restricts proper nouns to the allowlist, and `page-kind-provider_review.md::LLM Template` presents that array as the approved-name surface. **Model-knowledge recommendation:** preserve one declared source of authority across writing and checking.

## D6 Writer phrase delivery

**None.** B's original map did not choose between a brief field and A's newly proposed instruction copy. Do not infer B endorsement of either delivery mechanism from silence.

## D7 Duplicate noun rule

**None.**

## Split and order

**F4: “Two leaves … (A,B,C)” misattributes the final split to B.** My proposed split has three independently checkable outcomes: reader methodology, sourced fact names, and existing-brief adoption. The third depends on the first two's final derived contract. It can disappear only if those leaves prove the complete old-brief outcome described in F3.

**F5: Shared-file overlap is not a product dependency.** I explicitly said A1 and A2 have no product dependency. They may run in one serial implementation wave to avoid editing collisions, but neither outcome needs the other to exist. Attribute my position as “no functional ordering between the first two; adoption consumes both,” rather than an unconditional parallel-execution recommendation.

Evidence for F4–F5: **model-knowledge**, dependency analysis in `issues/chart/satellite-name-checks/slots/map-B.md::Leaves and overlap`; **better-than-training**, `content-weaver-contract.ts::buildReviewProperNounAllowlist` is their shared edit surface, while `assertMethodologyNote` and provider-fact allowance are separately testable mechanisms.
