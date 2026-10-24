# Topic fact source: blind notes, Slot B

Date: 2026-10-23. Independent position. No Slot A notes or merged file read. Recommendations below are design judgments grounded in the evidence named here, not descriptions of implemented behavior. No live code changed or consumer network inspected.

## Q1. Where are topic facts gathered, and how is each fact proven to be in its source before any writer sees it?

### Pick, reason and cost

**D1. Gather a shared network fact pool after network-plan fixes page subjects and before content-prep emits writer briefs.** Make research an explicit prerequisite to `prepare-briefs.ts`, not work performed by batch writers or by that deterministic script. Fetch and read source bodies once per source, extract facts for the planned subjects, then freeze the accepted evidence for brief preparation. The blueprint already puts network-plan before content-prep, while prep currently creates briefs and dispatch handoffs in one script call [E3, E4]. This placement gives research the actual questions and preserves the writer's restricted tools [E5]. Cost: an additional research operation, its declared tools and inputs, and storage for evidence. `write-satellite-content` currently has no WebSearch tool, so this cannot be achieved by adding prose to prep instructions alone [E4].

For each accepted fact, retain a reference, the bounded claim including qualifications, source URL and resolved URL, observation date, supporting verbatim passage, and the saved source text from which that passage was taken. Bind the record to that saved text with a content hash. Fetching code supplies the text and provenance. A deterministic check establishes that the passage occurs in the saved text. A thinking agent judges whether that passage actually supports the claim, including population, geography, time, uncertainty and conditions. Only accepted facts reach briefs. These are proposed responsibilities because today's probe discards the body, today's frozen citations have no passage or claim, and today's binding checks resolve dossier references rather than source meaning [E1, E2, E6].

This proves an auditable support relationship to an observed source, not that the publisher is infallible or that the statement remains current forever. A hash proves identity, passage matching proves presence, and semantic judgment establishes support. None substitutes for the others. R21's unsupported “oceanfront” wording demonstrates why the agent must check the proposed claim against the passage, rather than accept a URL in a log [E8]. Cost: source capture, semantic checking and explicit refresh/invalidation behavior. Reuse one source capture across facts and pages instead of repeating research per batch [E5, E8].

### Rejected options and reasons

- **O1. Treat existing citation probes or dilutor eligibility as fact verification.** Neither reads meaning: the probe reports HTTP/title metadata, and eligibility explicitly judges title and URL. This would turn topic relevance into false evidence of claim support [E1, E7].
- **O2. Gather all facts during the existing broad citation search only.** That search uses industry/city templates, not final page questions. Its preflight can skip research entirely for an existing valid pool. Making it the sole producer risks missing subjects and leaves resumed networks without facts [E2, E3]. It could collect useful candidates, but prep still needs subject coverage checked before dispatch.
- **O3. Let each writer research.** Violates the carried writer lock and duplicates work across batches. R21 shows the opposite failure too: restricting writers without supplying evidence produces generic pages [E5, E8].
- **O4. Save only `{claim, source_url, observed_at}` and trust existing claim bindings.** That existing provider pattern supplies provenance, but `resolveBinding` checks identity and source/date equality, not whether the source says the claim. It cannot catch a fabricated paraphrase such as R21's example [E6, E8]. Reuse the reference-binding concept, not its insufficiency as a source-support check.

### Evidence: tier, source and date

All sources below were inspected locally on 2026-10-23. Paths beginning `.claude/` are live code or process contracts. No outside subject-matter claims are made.

- **E1, primary code:** `.claude/skills/arch-discover-providers/scripts/probe-source.ts`, `main` (line 16), fetches HTML but prints only URL, status, final URL, title and date. `scripts/build-pools.ts`, `citationRejection` (line 152), rejects status/title failures, not unsupported claims.
- **E2, primary code and contract:** `.claude/skills/arch-discover-providers/schemas/citations.schema.json`, `$defs.citation`, has URL, title, optional publisher and provenance, with additional properties forbidden. `scripts/build-pools.ts`, `buildFiles` citation output (line 583), freezes those fields without probe body or claim. `subroutines/discovery/search-pools-citations.md`, Procedure, uses industry/city citation queries and per-candidate probes.
- **E3, primary process contracts:** `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, Workflow and phase declarations (`content-prep` at line 25), orders research, plan, prep and writing. `.claude/skills/arch-discover-providers/SKILL.md`, Process, permits a valid preflight to complete with no session or writes.
- **E4, primary code and contract:** `.claude/skills/write-satellite-content/subroutines/phases/prep.md`, Procedure (line 34), runs `prepare-briefs.ts` to emit briefs and batch handoffs. `scripts/prepare-briefs.ts`, `briefJson` (line 824), supplies dilutors, provider context and identity facts without topic evidence. `SKILL.md`, tool declarations (lines 10, 14), omits WebSearch.
- **E5, primary writer contract:** `.claude/skills/write-satellite-batch/SKILL.md`, Work (line 66), permits reading named work-item paths and restricts Bash to assembly/hashing. `.claude/skills/write-satellite-content/kit/quickref.md`, Writing brief, limits fact sources and redirects unsupported general claims into checks or questions.
- **E6, primary code:** `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, `resolveBinding` (line 833), resolves provider facts/measurements and source/date equality. `assertClaimBindings` (line 886), checks page links and dossier-number coverage. Neither fetches source text or judges entailment.
- **E7, primary process contract:** `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md`, The fit rule, judges citation relevance only from title and URL. Purpose and Procedure bind eligibility to config, drawn pages and frozen citations, and reject URLs outside that citation set.
- **E8, operator-placed history:** `issues/chart/client-voice-writing/INTAKE.md`, R13 and R21. R13 distinguishes permission to research from permission to invent. R21 records generic repetition with no supplied research and the unsupported “oceanfront” addition despite a logged source. This is carried history from another writing lane, not a reproduced satellite failure.

### Pitfalls and what removes them

- **R1. A real excerpt supports a narrower claim than the writer receives.** Remove the unsupported expansion during pre-writer semantic review. Keep conditions in the accepted claim and excerpt. Do not mistake passage matching for semantic verification [E6, E8].
- **R2. A source changes, or a new page question reuses stale evidence.** Bind frozen evidence to the source capture and relevant page subjects. A changed source capture or subject requires checking affected facts before dispatch. Existing dilutor bindings demonstrate input invalidation, but do not cover topic evidence [E7]. The refresh trigger still needs an explicit contract.
- **R3. Existing citation pools cause research to be skipped on resume.** Give topic evidence its own prerequisite at prep. The current research preflight's success says nothing about that evidence [E2, E3].

### Question missing from the fork

**Q1a. What invalidates accepted evidence on resume: changed page subject, changed captured source, or an explicit refresh requirement, and who performs that refresh?** The existing citation date and fit bindings do not settle fact currency [E2, E7]. The downstream fact-use fork owns page attribution and checking the writer's final wording, not this producer lifecycle.

## Q2. Which sources may topic facts come from?

### Pick, reason and cost

**D2. Permit both existing frozen citations and new sources found for planned page subjects.** Both must pass the same source-body capture and claim-support process from D1. A citation's existing reachability check provides no privileged support status [E1, E2]. The existing citation queries and fit rule establish useful candidates, not evidence that every title can be answered from that closed set [E2, E7].

Keep new fact-source records in the fact pool rather than modifying the frozen dilutor pool. Changing `citations.json` invalidates existing fit bindings, and the downstream fork has not decided whether fact sources become page links [E7; related `fact-use.md`, Q1]. Source eligibility and allocated links are separate decisions. Cost: subject searches and more source records to verify. Reuse captures and search by distinct subject to limit repeated work [E2, E5].

### Rejected options and reasons

- **O5. Only frozen citations.** Simpler scope and no extra search, but creates an artificial ceiling on which questions can be answered. Nothing in citation discovery or title-based fit guarantees source-body coverage of each question [E2, E7]. It risks preserving the intake's unanswered-title outcome even after adding a fact field [intake Scope and Expected behavior].
- **O6. New search results or snippets qualify without reading their sources.** Recreates the existing metadata-to-fact gap. D1's captured passage and support judgment apply regardless of how a URL was found [E1, E2, E8].
- **O7. Insert every new fact source into `citations.json` automatically.** Couples evidence gathering to link eligibility and plan invalidation before the dependent fork chooses attribution. Preserve the existing frozen allocation contract [E7; related fork Q1].

### Evidence: tier, source and date

E1, E2 and E7 are primary code/contracts inspected 2026-10-23. E8 and this chart's `INTAKE.md`, Scope and Expected behavior, are operator-placed history/intake inspected the same date. `forks/fact-use.md`, Question Q1, explicitly leaves allocated-source attribution versus other sources/new links open. No claim is made that the consumer's reported 40 URLs have insufficient coverage, because those source bodies were not inspected.

### Pitfalls and what removes them

- **R4. “Authoritative” becomes a label copied from a search query.** Require the research judgment to establish why the publisher is qualified for the particular claim and applicable context. Existing metadata permits an optional publisher and does not establish this [E2]. Record that reasoning with acceptance, without inventing a universal domain allowlist.
- **R5. Evidence research unexpectedly changes link counts or allocations.** Freeze new sources separately. Leave whether and how a source is linked to fact-use Q1 [E7; related fork Q1].
- **R6. Wider search becomes repeated work for every writer.** Gather and deduplicate by source and subject in the shared pass. Brief preparation supplies accepted evidence, and batch writers retain their current no-browsing boundary [E4, E5].

### Question missing from the fork

**Q2a. Who owns source suitability and conflicting sources before a fact is accepted?** Recommend the same research judgment that checks support, with unresolved conflicts withheld from accepted facts. A working URL and relevant title cannot decide applicability or disagreement [E1, E7]. The dependent fact-use fork should decide what happens to a page left without an answer, rather than silently accepting weaker evidence here.
