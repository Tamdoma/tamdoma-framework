# Fact use: blind notes, Slot B

2026-10-23. No Slot A notes or merged notes read for this fork. The source fork's Taken is accepted. Proposals below are design judgments, not implemented behavior. Live code remains unchanged.

## Q1. How does a page credit a supplied fact?

### Pick, reason and cost

**D1. Name the publisher in the prose without adding a source link.** Associate the credit clearly with the supported sentence or passage, without prescribing exact wording. Keep the exact source URL, excerpt and capture provenance available through the brief and evidence binding. This supplies visible attribution while preserving the existing link plan and the source fork's separation between fact sources and frozen citations [E1, E2, E3]. Cost: readers cannot directly open the exact supporting source from that credit. This is a deliberate usability tradeoff, not a claim that publisher naming provides the same access as a link.

Do not limit usable facts to allocated dilutors. A targeted-search source can supply an answer even though it is not an allocated link. Nor should a dilutor swap change a fact's publisher or bound excerpt: a replacement URL is chosen for page fit, not for supporting the same statement [E1, E4].

### Rejected option and reason

**O1. Add each fact's source URL in addition to dilutors.** Better reader access to evidence, but expands this fix into the outbound-link contract and all consumers of placement evidence. `assertPageLinks` currently rejects unplanned source URLs and requires each allocated dilutor exactly once. If a fact source equals a dilutor, adding it again fails duplicate detection. Supporting this option needs explicit deduplication and source-link handling rather than simply allowing more targets [E2]. I prefer the smaller change for the requested fact path. No evidence inspected establishes that extra source links are forbidden by an operator policy.

### Evidence: tier, source and date

All evidence below was inspected locally on 2026-10-23. No outside subject-matter claims or consumer-network coverage claims are made.

- **E1, operator-placed decision:** `issues/chart/satellite-topic-facts/forks/topic-fact-source.md`, Taken. Six topic page kinds receive excerpt-only records with ids and provenance. Targeted-search sources remain outside `citations.json`.
- **E2, primary code:** `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, `assertPageLinks` (line 1024), enforces dilutor presence/exact-once and outbound allowed targets. `assertClaimBindings` calls it. `assertKnownProperNouns` and `buildPageProperNounAllowlist` (line 1185) establish the name-checking path.
- **E3, primary code:** `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`, `briefJson` (line 824), emits page dilutors, fact context and the page proper-noun allowlist. `scripts/verify-network.ts`, `checkPage` (line 448), independently rebuilds that allowlist and rechecks evidence/body hashes and link shapes.
- **E4, primary code:** `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`, `main` (line 51), opens dilutor-refresh ideas using the intersection of citing pages' eligible replacement URLs. It does not establish that a replacement supports a bound fact.

### Pitfalls and what removes them

- **R1. Legitimate publisher names trigger unknown-proper-noun findings.** Add names sourced from the page's accepted evidence to the common allowlist construction used by prep, assembly and verify. Preserve existing proper-noun checks rather than disabling them. Inspect both construction sites because verify reconstructs the list [E2, E3].
- **R2. A swapped dilutor silently becomes credit for an unrelated fact.** Bind facts to source ids and provenance independently of dilutor allocation. A publisher credit continues to refer to the captured source [E1, E4].
- **R3. A publisher name appears somewhere but does not identify which statement it supports.** The writer and review lane judge attribution in the supported passage. Do not invent a required phrase or treat name presence anywhere on the page as proof of clear attribution [E5].

### Question missing from the fork

None needed to choose between these two attribution options. The reader-access cost of publisher-only credit should be explicit in the decision.

## Q2. How is a stated topic fact checked?

### Pick, reason and cost

**D2. Require page-scoped fact bindings checked by assembly and verify, plus semantic checking in the existing content-review lane.** Each use identifies the accepted excerpt id and the actual supported sentence or short passage. Resolve ids only against that page's supplied evidence. Mechanical checks establish that the reference exists and that the bound passage is present in the body. They do not establish semantic support. The reviewer checks every factual assertion, including assertions the writer failed to bind, against its excerpt and applicable qualifications [E1, E5, E6]. Cost: evidence/schema wiring and reviewer attention, but no additional model-review stage.

Keep provider bindings and their resolver unchanged. A separate topic-binding collection avoids pretending a topic source is a provider or giving topic facts a fictitious dossier key. `page-evidence.schema.json` currently requires provider-specific fields and forbids additional properties, so merely instructing writers to add ids cannot work [E6]. Briefs must carry the complete accepted excerpt records, and review must read them before reviewing prose [E1, E5].

Assembly and verify should share the topic-binding check, following their existing shared provider-check pattern. Existing body-generation hashes already detect stale bodies, so reuse that mechanism instead of adding another body hash. The check must cover numberless statements too. `assertNumberCoverage` only scans digits already present in the provider dossier and cannot establish topic-claim coverage [E6, E7]. Do not replace semantic review with lexical overlap, a number whitelist, or a required quote format.

### Rejected options and reasons

- **O2. Mechanical bindings alone.** A valid id attached to an unsupported paraphrase still resolves. The source fork intentionally supplies excerpts rather than vetted restated claims, so passage-to-claim judgment belongs here [E1, E6].
- **O3. Review alone without bindings.** The reviewer would have to reconstruct which excerpt supports each passage, and assembly could accept references outside a page's supplied evidence. Bindings provide inspectable identity and locate evidence without claiming to prove meaning [E5, E6].

### Evidence: tier, source and date

- **E5, primary review contracts, read 2026-10-23:** `.claude/skills/write-review-copy/SKILL.md`, Step 2 and Step 4, requires reading fact sources before copy and removing or narrowing unsupported claims. `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`, Input and Process, maps briefs/evidence into review, updates evidence on edits, reassembles bodies and refinalizes. Topic excerpts and bindings need to join this mapping.
- **E6, primary schema/code, read 2026-10-23:** `.claude/skills/write-satellite-content/data/page-evidence.schema.json`, `$defs.claim_binding`, requires `provider`, `dossier_ref`, `claim`, URL and date. `scripts/content-weaver-contract.ts`, `resolveBinding`, checks provider identity and source/date parity, not entailment. `assertNumberCoverage` checks only printed numbers belonging to the dossier's number set.
- **E7, primary code, read 2026-10-23:** `.claude/skills/write-satellite-content/scripts/assemble-page.ts`, `assemble` (line 300), checks bindings/link shapes and stamps generation data. `scripts/verify-network.ts`, `checkPage`, rechecks generation hashes and shared claim/link checks. Its `repairBrief` (line 1201) copies an existing prep brief but also has a reconstruction branch without one.

### Pitfalls and what removes them

- **R4. Wrong-page or stale ids pass because they exist somewhere in the network.** Resolve against the page-scoped accepted evidence and its current upstream binding. The source fork owns input/capture staleness. Do not create a separate competing freshness mechanism [E1].
- **R5. A review edit changes a factual sentence while its binding still points to old wording.** Update topic bindings with the edit, reassemble and refinalize through the existing lane. Mechanical passage-presence checks detect obsolete mapped text. Review still judges changed meaning [E5, E7].
- **R6. Repair reconstruction drops evidence or produces new unsupported prose after content-review.** Preserve or reload the same page evidence when building repair briefs. Do not fabricate an empty fact set for a topic page. The repair agent must judge any changed factual passage against its bound excerpt; verify can check integrity, not meaning [E5, E7].

### Question missing from the fork

**Q4. Who owns semantic approval when content-verify repairs change facts after content-review?** The blueprint's Workflow puts content-review before content-verify. Recommend the existing repair agent explicitly performs the same excerpt-support judgment for changed factual passages and updates their bindings, keeping unchanged passages' prior review. If independent content-review approval of every final sentence is required, the return route needs a decision. Assembly success alone cannot provide that approval [E5, E7; `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, Workflow, inspected 2026-10-23].

## Q3. What happens when no accepted excerpt answers a planned topic page?

### Pick, reason and cost

**D3. Halt the facts step naming the affected site, page and title after targeted search is exhausted.** No writer dispatch for an evidence set that cannot meet the selected topic-page contract. Report all known uncovered pages together so the next action is concrete. This trusts the upstream judgment that accepted excerpts answer the title, rather than counting any on-topic excerpt as coverage [E1, E8]. Cost: one unsupported planned page can stop progress through that facts gate. The halt requires resolving the evidence or explicitly revisiting the plan, not inventing an answer or silently changing the title.

### Rejected option and reason

**O4. Write today's check-or-ask page and count it in a report.** This reproduces the reported failure while presenting the pipeline as complete. A count exposes missing answers but does not satisfy the intake's intended behavior. The existing dilutor path already halts when a page cannot meet its link-evidence prerequisite [E8, E9].

### Evidence: tier, source and date

- **E8, operator-placed intake/decision, read 2026-10-23:** this chart's `INTAKE.md`, Scope and Expected behavior, calls for pages that answer their title using backed facts. The source fork's Taken requires excerpts that answer each title and targeted search when frozen citations do not answer it. Consumer observations remain unverified.
- **E9, primary process contract, read 2026-10-23:** `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md`, Procedure, retains the judged subset when coverage is insufficient and identifies `INSUFFICIENT_AUTHORITIES` as the plan's halt naming page, subject, need and candidates. It does not permit judgment changes merely to force coverage.

### Pitfalls and what removes them

- **R7. Any excerpt satisfies a mechanical nonempty test while the title remains unanswered.** The producer judges answer relevance under Taken, and content-review judges the written answer under D2. Array length is an integrity check, not a quality verdict [E1, E5].
- **R8. Failed research becomes an endless search loop.** Honor the source fork's targeted-search contract and surface the unresolved page when that work finishes. Do not keep searching or loosen acceptance just to clear the gate [E1, E9].
- **R9. The rule accidentally blocks contact, legal or provider pages.** Apply this coverage prerequisite only to the six topic page kinds locked in Taken. Keep the provider-fact path unchanged [E1].

### Question missing from the fork

No additional choice is needed for the two stated outcomes. The eventual handoff must say how an uncovered-page halt is repaired through the existing research/plan path. It should not authorize automatic title changes, page deletion or a check-or-ask fallback [E1, E8].
