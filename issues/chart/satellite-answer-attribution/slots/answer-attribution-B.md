# Slot B blind fork notes: answer-attribution

Independent position, 2026-10-29. Read intake, Question/Carries, my opening map/rebuttal and the named implementation surfaces. Other slots and current Findings were not read. Recommendations below are inference from the cited evidence, not operator decisions.

## Q1. Answer author, answer URL and about author node

### Pick, reason and cost

**D1:** Omit `Answer.author` and `Answer.url`, and remove the about page's site-scoped `#answer-author` node and references to that removed node. Keep the existing publisher Organization. Publication by an Organization does not establish that it wrote an answer. Current inputs supply client identity, not evidence of answer authorship. Omission removes the false assertion without inventing another author or adding attribution configuration.

Cost: lose optional author information and the recommended direct answer URL. Google explicitly allows omission of unsupported recommended Answer properties. Its URL recommendation favors a direct answer destination, which the client home page is not. This decision does not establish that all remaining QAPage markup qualifies for Google rich results. [Google QAPage documentation](https://developers.google.com/search/docs/appearance/structured-data/qapage#answer).

### Rejected options

- **O1:** Substitute the publisher as author. A site-scoped `@id` solves reference identity but supplies no authorship evidence. The existing publisher node already expresses the site's identity.
- **O2:** Preserve the client expert conditionally. Truthful, visible authorship could support this in principle, as my opening rebuttal B5 said. This code has no per-answer authorship provenance. Do not introduce a new approval flag or authorship subsystem to repair automatic attribution.
- **O3:** Set `Answer.url` to the question page. This is defensible for a single-answer page when it directly reaches the answer, and Google recommends answer URLs. Prefer omission here because there is no established answer permalink/anchor contract. Adding that contract is unnecessary for the requested correction.

### Evidence, tier, source and date

- **E1, operator, 2026-10-29:** Intake #501 reports invisible client-expert attribution across 97 question pages and records a publisher-substitution workaround. The observed absence of visible credit supports omission. The workaround does not prove publisher authorship.
- **E2, better-than-training, inspected 2026-10-29:** `.claude/skills/arch-discover-page-schema/templates/local-qa-question-detail.json:16` binds author name/type and both author and Answer URLs automatically. `templates/local-qa-about.json:14` emits the same client-derived node. Neither template contains authorship evidence.
- **E3, better-than-training, accessed 2026-10-29:** [Google QAPage, Answer properties](https://developers.google.com/search/docs/appearance/structured-data/qapage#answer) makes answer text required, author and URL recommended, and instructs omission of unsupported recommended properties. [General structured-data Content guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies#content) require visible, truthful information and prohibit misrepresented affiliation. These sources support omission, not a blanket client-identity prohibition.

### Pitfalls and what removes them

- **R1:** Replacing one unsupported author with another. D1 removes the author claim instead.
- **R2:** Leaving the client identity on the about page or dangling graph references after fixing answers. Remove the exact site-scoped author node and its references, regardless of whether its legacy type is Person or Organization.
- **R3:** Treating shared client identity itself as false. Check the affected attribution fields, not arbitrary names or host strings elsewhere in JSON-LD. Preserve legitimate client descriptions and citations.

### Question missing from the fork

**Q4:** Is QAPage rich-result eligibility actually an intended outcome? Google's content guidelines generally require users to be able to submit alternative answers. The question template also lacks `answerCount`. Record this limit separately, without widening this attribution repair into a schema-type redesign. [Google QAPage guidelines](https://developers.google.com/search/docs/appearance/structured-data/qapage#guidelines).

## Q2. Rule owner and stored-plan compatibility

### Pick, reason and cost

**D2:** Correct public schema at the existing package renderer's schema-resolution boundary, using the site's existing `siteType` and page kind to limit the transformation to local_qa. Keep planner templates, mapper bindings, config fields and stored schema serialization unchanged. Reuse the existing removed-ID/reference handling rather than add a second graph-cleanup mechanism. Existing networks must repin and rebuild with the release containing the correction.

Retain `client.expert_name` and `expert_title`, including their mapper/config acceptance, for compatibility with recorded plans. They no longer determine public Answer authorship or the expected audit shape. Process step 5 must distinguish its retained plan-serialization binding from published attribution, so it does not continue teaching the old public rule. Removing these inputs now changes deterministic stored output and can trigger the same drift failure as editing templates.

Cost: stored schema remains a legacy input that differs from published schema, as it already does for content-weaver slots. Old frozen renderer builds remain unchanged until repinned. No planner migration or drift exemption is added.

### Rejected options

- **O4:** Change the planner for fresh networks plus renderer for old networks. A global mapper/template change also regenerates existing networks during update replans. Without versioned planning rules it is not future-only. Adding those rules creates another compatibility mechanism for no additional published benefit.
- **O5:** Make a drift exception for these fields. This weakens recorded-plan immutability and introduces a migration route where the established consumer transformation already works.
- **O6:** Delete expert fields and their bindings because rendered output no longer uses them. That changes accepted configs and legacy schema bytes. Their removal is unnecessary for the public-output invariant.

### Evidence, tier, source and date

- **E4, better-than-training, inspected 2026-10-29:** `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:324` compares each stored schema page against newly staged output and halts `PLAN_DRIFT` on differences. `network-plan.ts:616` constructs schema client inputs. `schema-mapper.ts:378` derives author tokens from them. The drift lock in Carries is consistent with this mechanism.
- **E5, better-than-training, inspected 2026-10-29:** `.claude/skills/dev-render-satellite/scripts/site-dist.ts:363` resolves stored schema and collects removed IDs, with reference stripping later in the same function. `collectSources` at line 565 receives `SiteInputs.siteType` and page kinds before passing stored payloads through resolution at line 605. The required context and graph cleanup already exist.
- **E6, better-than-training, measured 2026-10-29, Bun 1.4.4:** `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/schema-mapper.test.ts --test-name-pattern 'local_qa answer author'` produced **3 pass, 0 fail, 22 filtered**. These tests confirm current client Organization/Person serialization. They are baseline evidence, not proof of corrected rendered output or a passing network audit.
- **E7, better-than-training, inspected 2026-10-29:** `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:121` accepts optional expert fields. `site-dist.ts:918` requires a site-design package and enforces the package renderer minimum. Frozen historical renderer versions must not be edited in place.

### Pitfalls and what removes them

- **R4:** A renderer-only helper that never reaches frozen production output. Exercise the released frozen renderer entry, not only an isolated helper, with a legacy stored question/about pair and unchanged schema-file bytes.
- **R5:** A broad recursive deletion damaging unrelated schema. Select local_qa using existing site/page metadata, remove Answer attribution properties and the exact legacy author node, and preserve publisher, binding metadata and unrelated nodes.
- **R6:** Claiming deployed networks are repaired by shipping framework code. The release instructions must identify repin and rebuild as necessary. Verify a rendered artifact after that operation.

### Question missing from the fork

**Q5:** Does acceptance require repairing an identified existing network, or delivering the renderer/audit contract and proving it on fixtures? State that boundary explicitly. Neither a template diff nor the baseline tests above prove deployed output changed.

## Q3. Network audit contract

### Pick, reason and cost

**D3:** Replace the client-derived author-type expectation with the same omission contract for every audited package local_qa site, including pooled entries. Inspect built JSON-LD for Answer author/URL properties and the removed site-scoped `#answer-author` node or its references. Do not exempt old package renderer versions: old output still violates this invariant and needs a repin/rebuild. Preserve existing unrelated QA, JSON parsing, identity-binding and dilutor checks.

Remove the client-derived author-origin obligation too. It lives in the per-site schema audit, separate from `networkQAChecks`. Give each check one owner and use the existing network QA traversal to cover the question and about artifacts rather than add a second whole-document identity scanner. Delete the old global author-type inference, then scope the replacement invariant to package local_qa output. Nonpackage sites are outside this repair contract.

Cost: previously accepted package builds containing automatic attribution fail until rebuilt. An intentionally authored answer cannot opt into attribution under this fixed omission contract. Supporting verified authors later would require an explicit provenance contract, rather than guessing from client config.

### Rejected options

- **O7:** Ban client name, expert name or client host anywhere in JSON-LD. This confuses attribution with legitimate mentions, provider entities and citations. Comparing strings cannot establish authorship.
- **O8:** Require the satellite publisher as author. This enforces an unsupported claim and contradicts D1.
- **O9:** Delete the old author check with no replacement. That stops enforcing the defect but accepts its return. Checking property/node absence proves the chosen contract directly.
- **O10:** Grandfather builds below the new renderer release. Versioning explains how to repair their output, not why unsupported attribution should pass. Apply the check to actual audited package artifacts regardless of pin.

### Evidence, tier, source and date

- **E8, better-than-training, inspected 2026-10-29:** `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1788` selects local_qa payloads, then derives expected author type from `client.expert_name`. `answerAuthorTypes` at line 1805 reads built question-detail pages. An absent author currently contributes no type, so the existing check is not an author-presence guarantee.
- **E9, better-than-training, inspected 2026-10-29:** `audit-core.ts:1726` additionally calls `assertAnswerAuthorOrigin`; at line 1750 that helper requires author `sameAs`/`url`, when present, to match the client origin. Changing only the network author-type check leaves this second client-binding rule behind.
- **E10, operator, 2026-10-29:** Carries names the existing package-only audit precedent. Source inspection shows the present QA author-type collector is not itself package-scoped. Package selection must be deliberate in the replacement, and pooled sites must be evaluated by their own artifacts.

### Pitfalls and what removes them

- **R7:** An `@id`-only author reference bypasses the current type collector. Check whether the Answer property exists, not whether it contains an inline `@type`, and inspect about-node references as well as typed nodes.
- **R8:** Only question pages are scanned. Include the about page in the same invariant. A remaining about author node is part of the reported defect.
- **R9:** A green audit is mistaken for truthful authorship verification. The audit proves this omission contract only. Required implementation evidence is a legacy-input frozen render that passes the audit, plus deliberate reinsertion of Answer author, Answer URL and about author/reference that the audit rejects. A legitimate client mention outside those roles must still pass.

### Question missing from the fork

**Q6:** Can the first implementation delivery prove rendered output and both audit entry points together? Make this the verification boundary so the per-site origin rule and network type rule cannot drift apart again.

## Outside-source research limit

Google Search Central is the primary authority for the rich-result rules cited above. Searches for `site.youtube.com Google Search Central John Mueller structured data author visible content` and `site.developers.google.com search John Mueller structured data author page content visible` found practitioner commentary mostly through secondary reports about older authorship systems. I did not use those reports as technical evidence. The current primary documentation directly answers optionality, direct answer URLs and visible attribution. None of these sources establishes who authored this network's answers.
