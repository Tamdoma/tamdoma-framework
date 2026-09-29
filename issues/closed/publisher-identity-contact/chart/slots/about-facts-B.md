# About facts · B

This round settles what can be generated and what must describe a real publisher. #82 asks for distinct identities and grounded disclaimers, not merely different founder names. Read on 2026-09-28. Skill paths below start at `.claude/skills/`.

## Q1 · Should generation create editorial identities, real biographies or fictional characters?

The cause is a missing input plus a compulsory story. `arch-define-entity/scripts/generate-persona.ts:104` has branding and voice but no author facts. `write-satellite-content/subroutines/targeted/page-kind-about.md:11,20,22` nevertheless requires a founding story and team snippet. Prohibiting unverifiable credentials at line 33 does not supply those facts.
Research: operator tier · #82 and this chart's truthful-publisher destination, read 2026-09-28. Primary code · config `schemas/satellite-network-config.schema.json:998` under `.claude/workspaces/seo/satellite-network/` specifically protects real partner-business identity. Generated publication names already exist at `generate-persona.ts:485`. That does not establish permission to invent a person's history.

- **O1, recommended:** Generate each site's editorial profile from its actual subject coverage and purpose. Combine it with supplied publisher and author facts where available. Good: removes hand-written site stories without inventing biographies. Bad: cannot promise ten different real backgrounds when the publisher has only one.
- **O2:** The operator supplies a complete identity record per site, including narrator form, background and origin. The writer only phrases it. Good: supports real first-person stories. Bad: preserves much of today's manual work and still needs repetition review.
- **O3:** Generate a fictional editorial character and explicitly identify it as fictional, with the real publisher identified separately. Good: supports varied names and stories. Bad: supplies a character rather than a real author biography and changes the current About goal.

Pitfalls: “Solo”, “pair” and “team” imply actual staffing when presented as biography. A non-medical job is also a factual claim. Under O1, use supplied backgrounds or omit them and describe editorial scope. Replace mandatory founding-story and team sections with purpose, method and accountable publisher when no biography exists. This narrows #82's uniqueness demand to editorial profiles rather than inventing distinct human histories.

## Q2 · Must every field differ, or must each site's overall editorial profile be distinct?

Research: operator tier · #82 lists four narrator forms for a ten-site example. Primary code · `generate-persona.ts:450` excludes archetype and temperament pairs only. Neither this blacklist nor the hashed persona ID at line 340 compares origin stories.

- **O1, recommended:** Distinct overall profiles, with repeated narrator forms and shared true publisher facts allowed. Good: scales without forcing false facts. Bad: semantic distinctness needs an agent's judgment, not just unequal strings.
- **O2:** Every narrator form, origin and background differs independently. Good: strongest literal variety. Bad: four narrator forms cannot fill ten sites, and unique wording cannot make shared facts different.

Pitfalls: Record this interpretation before handoff. An identity ID or a different name must not count as a different story. Shared ownership and accurate limitations should not be rewritten merely to conceal a relationship.

## Mechanism

- **M1:** Add a frozen per-site identity record containing narrator form, editorial purpose, source and review method, supplied biographical facts, and applicable limitations. Generate editorial choices once in the existing agent research stage. Keep `generatePersona` deterministic and have it project the chosen record at `arch-define-entity/scripts/generate-persona.ts:384`. Preserve supplied facts as supplied facts, not generated copy.
- **M2:** Allocate identities across the whole network before persona generation. Reserve retained identities, including read-only peers, before choosing new ones. The current planner handles only persona cells in config order at `arch-plan-satellite-network/scripts/network-plan.ts:531`. Store the assignment so reruns and updates keep the same publisher story. Code rejects record reuse, and the research agent reviews distinct purposes and biographies across the network.
- **M3:** Carry that identity into every initial and update page brief at `write-satellite-content/scripts/prepare-briefs.ts:672`. Add supplied author names to the proper-noun input, whose current builder only adds provider names, credentials and affiliations at `content-weaver-contract.ts:689`. About prose and any self-description elsewhere use the same record. Do not infer “not a clinician” or “unaffiliated” from an empty credentials field.
- **M4:** Compare self-description and disclaimer sentences across every site's final content, with site and route evidence. Normalize case, spacing and punctuation for exact repeats, including short sentences such as “One person.” Have the content-review agent judge paraphrases and whether a repeated limitation is justified. Bind selected passages to the final body so the check is auditable. Report repeated stories for repair without automatically failing legitimate shared facts or required wording.
- **M5:** Keep this check distinct from general overlap. `test-audit-satellite-network/scripts/audit-core.ts:744` uses five-word shingles and line 750 removes site-wide invariant shingles. Whole-page containment at line 1485 cannot reliably identify the reported short repeated self-description. Include About pages and disclaimers on other page kinds, not just a network sample.
- **M6:** Align visible attribution and structured data. `arch-plan-satellite-network/scripts/schema-mapper.ts:332` currently chooses a local-QA author from the client expert or client name. A new narrator must not silently replace an actual accountable author or contradict that attribution. Name the intended author and publisher roles in the identity contract.

## Outside evidence and pitfalls

- **S1, practitioner:** Anna Kaley and Jakob Nielsen, [About Us research](https://www.nngroup.com/articles/about-us-information-on-websites/), 2019-05-26, accessed 2026-09-28. Their three research rounds covered over 70 users. Clear, authentic company explanations mattered, and users checked outside sources. This supports a concrete purpose and accountable publisher rather than an elaborate unsupported biography.
- **S2, primary:** Danny Sullivan and Chris Nelson for Google's Search Quality team, [AI content guidance](https://developers.google.com/search/blog/2023/02/google-search-and-ai-content), 2023-02-08, accessed 2026-09-28. Google recommends accurate bylines where expected and explaining automation where useful. It does not promise a ranking benefit from distinct invented identities. I found no basis here for treating a repeated disclaimer as an automatic search penalty.
- **S3, practitioner and primary research:** B. J. Fogg, [Stanford Web Credibility Guidelines](https://credibility.stanford.edu/guidelines/index.html), May 2002, updated June 2002, accessed 2026-09-28. The research supports verifiable information, real people and accessible contact details. It is historical evidence about credibility, not a current ranking rule.

## Contact-route consequences

- **C1:** Bind the contact recipient to the real publisher, independently of the editorial narrator. O3 still needs a real recipient. A generated name cannot supply an inbox or someone who answers it.
- **C2:** Replace the business-only contact anatomy for editorial sites. `write-satellite-content/subroutines/targeted/page-kind-contact.md:11` requires NAP, hours and a map, although lines 19–22 forbid invented details. Use publisher contact and corrections instructions when no public premises or hours exist. Preserve the supplied business details for partner-business sites.
- **C3:** Forms versus email remains a separate delivery choice. If a form is chosen, the renderer must own it because `dev-render-satellite/scripts/render-page.ts:70` rejects raw HTML. Labels and destination must match the publisher record. Varying fields must preserve a usable message and reply path, rather than manufacturing different staffing claims.

## Challenge check

O1 does not deliver fabricated personal backstories as real facts. It generates distinct editorial framing and uses real background only when supplied. O2 is preferable when actual author histories are central to the site. The outside sources support accuracy and useful explanation, not mandatory uniqueness of biographies.
Local search: `rg -n -i 'disclaim|clinici|medical advice|not a doctor|not.*affiliat'` found no matching instruction in the inspected writer, anatomy and renderer source outside tests and frozen renderers. The intake documents generated output, so changing one disclaimer template would not resolve it. Outside searches found the sources above.
Reply `1-O1 2-O1`, or give numbered corrections. These are recommendations, not recorded decisions.
