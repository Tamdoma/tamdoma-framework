# Seeded Framework Issue

**Slug:** `P-draft-seo-backlink-portfolio-blueprint`
**Workspace:** `seo`
**Ownership:** framework-owned
**Suggested blueprint name:** `backlink-portfolio-audit`

## User Intent Snapshot

The user wants the SEO workspace to expose a repeatable, blueprint-driven workflow that:

1. Accepts target backlink data either through the Ahrefs API (default path) or by user-supplied CSV upload (alternative path), with the orchestrator asking at preflight which method to use. The CSV path mirrors how `technical-seo-audit` accepts crawl exports.
2. When the API path is chosen, runs a credential-and-quota dry run first, then proceeds to the live pull immediately on success.
3. Auto-discovers the top three SERP competitors for the top five keyword clusters identified on the target and pulls their anchor and referring-domain data the same way (API or, in CSV mode, by accepting user-supplied competitor CSVs).
4. Classifies the anchors into a fixed five-bucket taxonomy and clusters them by service intent.
5. Audits the resulting profile against Google's anti-spam patents and one large published-methodology data study (Ahrefs n = 384,614), refusing SEO-blog folklore as a primary source.
6. Renders **two** markdown deliverables per run: a team-facing internal report (analyst voice, full tables, regex-grade detail) and a client-facing report (the shape demonstrated for sample audit). Both are validated against the citation kit and the human-voice contract; both block on violation.
7. Includes a run-over-run diff section in both reports, comparing the current canonical pack against the most recent prior canonical pack at the same path. On the first run for a target, both reports render an explicit "baseline run, no prior data" notice.
8. Generates a `disavow.txt` ready for Google Search Console, written into the raw pull folder (`seo/<site-slug>/backlink-pulls/<timestamp>/`) and **not** promoted to the canonical pack. The list of referrers to disavow is grounded in research that the consult-issue phase performs at planning time, weighted toward Ahrefs official guidance, Google Search Central documentation, and the patent kit; other reputable sources are admissible only when they cite case studies or published datasets, not opinion.

The user also asked that the seed enumerate every subroutine and any new skill the blueprint will need, and that the blueprint, phases, skills, and subroutines all be created through the existing meta-skills (`meta-create-blueprint`, `meta-create-skill`, `meta-update-skill-subroutines`) rather than ad hoc.

## Observed Symptom

A real backlink-portfolio audit was just performed for `fixture-service.test` inside the active `seo` workspace. The workflow ran entirely outside the blueprint catalog:

- The Ahrefs anchor export was hand-placed in `.spec/workspaces/seo/deliverables/` rather than fetched through a blueprint phase.
- Classification, keyword clustering, and percentage roll-ups were produced by an ad hoc Python script written under `.spec/workspaces/seo/logs/anchor_analysis.py`.
- The patent-grounded analysis, the Ahrefs n = 384,614 reference, the service-page gap pass, and the AI-smell pass on the final prose were all hand-driven, with no captured contract for re-running them on the next client.
- The unverified blog-sourced "Branded 35-55%, Naked URL 15-25%" benchmark snuck into the first pass and had to be retracted on user challenge, because nothing in the workflow forced primary-source-only citation.

The end deliverable came out well, but every step is ephemeral. The next backlink audit starts from zero.

## Expected Behavior

The `seo` workspace catalog should expose a `backlink-portfolio-audit` blueprint that:

- Runs end to end from "target URL plus Ahrefs API credentials" to "promoted client report" without ad hoc scripts.
- Treats the patent-and-data reference set as a first-class skill kit, so every finding cites a patent number or a named published study.
- Refuses, by validation, to publish a deliverable that contains percentage-target claims unsupported by the cited reference set (no blog folklore).
- Refuses, by validation, to publish a deliverable that fails the AI-smell checklist (em dash count, banned vocabulary, negative parallelism, inline-header bullet density, etc.).
- Promotes its deliverable to the shared deliverables tree on review approval, the way `technical-seo-audit` already does.

## Violated Framework Intent

The `seo` workspace promises a blueprint catalog that covers the common SEO audit shapes. The catalog currently exposes only `technical-seo-audit` (Screaming Frog, on-page). Backlink-portfolio audits are a core SEO audit shape and have no blueprint coverage. The framework's "blueprints carry workflows; ad-hoc scripts do not" promise is not honoured for this audit type.

## Why This Is Framework-Owned

- The blueprint manifest, its phases, its handoff contracts, and its checkpoint rules live in `.claude/workspaces/seo/blueprints/`.
- The new audit skill and every subroutine live in `.claude/skills/`.
- The Ahrefs API client, the patent reference library, and the AI-smell validator are framework components, not consumer-app components.
- All deliverables and planning artifacts route through `.spec/workspaces/seo/`, which is owned by the framework workspace contract.
- No consumer-project file outside `.claude/` and `.spec/` needs to change for this work to land.

## Broken Systemic Contract

Three contracts are simultaneously underfulfilled:

1. **Blueprint coverage contract.** The `seo` workspace should list every supported SEO audit shape in its blueprint manifest. Backlink-portfolio audits are missing.
2. **Primary-source contract for analytical deliverables.** When a workspace produces an analytical claim, it should be possible to bind that claim to a citeable primary source through a framework mechanism. Today there is no such mechanism, so blog-sourced benchmarks can leak into outputs.
3. **Voice-quality contract for client-facing prose.** When a workspace produces prose for an external reader, the workspace should validate the prose against a documented anti-AI-smell checklist before promotion. Today there is no such validator.

## Scope Of The Framework Problem

In scope for the framework work this seed will eventually produce:

- A new blueprint registered in `.claude/workspaces/seo/blueprints/` and added to the `seo` workspace manifest.
- A new audit skill that hosts the workflow phases.
- A reusable patent reference library available as a skill kit.
- A reusable Ahrefs API access subroutine pair (anchors and referring domains).
- A reusable AI-smell validator subroutine.
- A reusable primary-source-citation validator subroutine.
- A render subroutine that produces the markdown deliverable shape demonstrated in `fixture-service.test-backlink-portfolio-report_2026-04-28.md`.

Out of scope for the framework work:

- The sample audit consumer project itself. The fact that the workflow was first performed there is evidence only.
- Live Ahrefs API spend during planning. Implementation must run against either fixture data or an explicitly approved live target.
- Re-crawl / re-pull verification after remediation. That belongs in a follow-on run of the same blueprint, the way `technical-seo-audit` defers re-crawl to a later run.
- Any percentage-target prescription in the deliverable. The output is pattern-risk findings, not "you should be at X% branded."

## Recommended Direction

### Blueprint shape

Register a new blueprint, name `backlink-portfolio-audit`, in `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, with a manifest entry on the `seo` workspace.

Phases (mirrors the four-phase shape of `technical-seo-audit`, checkpoints on preflight and review only):

1. `backlink-preflight` — checkpoint: true, scope: setup
2. `backlink-pull` — checkpoint: false, scope: ingest
3. `backlink-analysis` — checkpoint: false, scope: validation
4. `backlink-review` — checkpoint: true, actor: user, scope: review

Preflight runs an input-source selection step that asks the user whether to pull through the Ahrefs API or to ingest a user-supplied CSV. API is the default. When API is chosen, preflight performs a credential-and-quota dry run before clearing the phase. When CSV is chosen, preflight verifies that the expected CSV files have been dropped into the raw folder for this run.

Handoffs:

- Preflight to Pull: input source recorded; in API mode, credentials valid and quota sufficient; in CSV mode, expected CSVs present at `seo/<site-slug>/backlink-pulls/<timestamp>/raw/`. Target URL resolved either way.
- Pull to Analysis: `manifest.json`, `raw/anchors.csv`, `raw/referring-domains.csv` exist under `seo/<site-slug>/backlink-pulls/<timestamp>/`. When competitors are auto-discovered (API mode) or user-supplied (CSV mode), `raw/competitors/<competitor-slug>/anchors.csv` and `raw/competitors/<competitor-slug>/referring-domains.csv` exist for each. `disavow.txt` will be generated during analysis but lives alongside the raw artifacts in this same folder, not in the canonical pack.
- Analysis to Review: `findings.json`, `report-team.md`, `report-client.md`, citation tables validated, AI-smell scan passed on both reports. Diff section populated in both reports against the most recent prior canonical pack at the same path; on first run, both reports include the explicit "baseline run, no prior data" notice.
- Review to Promote: user-approved `report-team.md` and `report-client.md` become the canonical deliverable at `.spec/workspaces/seo/deliverables/seo/backlink-portfolio-audit/<site-slug>/`. `disavow.txt` stays in the raw folder and is not promoted.

### New skill

Create one new audit skill, suggested name `test-audit-backlink-portfolio`, mirroring the structure of `test-audit-technical-seo` (`SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/`). The skill is the host for every subroutine listed below, plus the patent reference kit.

### New skill kit

Inside the new audit skill, ship a `kit/patent-reference/` folder that contains, at minimum, the canonical citation strings, summary mechanism, and detection-pattern hooks for:

- US 6,285,999 B1 — Method for node ranking in a linked database (PageRank).
- US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system.
- US 8,407,231 B2 — Document scoring based on link-based criteria.
- US 8,577,893 — Ranking based on reference contexts (Patterson, Haahr).
- US 10,235,423 B2 — Ranking search results.

Plus a `kit/data-studies/` entry for the Ahrefs n = 384,614 anchor study (April 3, 2020) with its Spearman correlation table verbatim.

The kit is the only reference the analysis and validation subroutines may cite. Any future addition must add a kit entry first, including patent number or named study with sample size.

### New skill kit: human-voice contract

Inside the same audit skill, ship a `kit/humanizer-contract/` folder that captures the anti-AI-smell rules in a stable, citeable form. The `validation/anti-ai-smell` subroutine binds to this kit. Without the kit, validation is just opinion; with the kit, it has a contract.

The kit must include:

- A copy or fork of `blader/humanizer` SKILL.md (MIT-licensed) used as the primary contract reference. This skill itself derives from the Wikipedia *Signs of AI writing* essay.
- The Wikipedia *Signs of AI writing* essay summary, version-pinned by date.
- A short rule index that the validator subroutine reads at runtime.

The full contract embedded into this seed for portability:

**Em dash rule.** LLM output uses em dashes more often than non-professional human-written text of the same genre, and uses them where humans would use commas, parentheses, colons, or hyphens. The validator caps em dash density per 1,000 words and per paragraph; it does not ban em dashes outright. Mignon Fogarty's framing applies: "One em dash is like shining a spotlight on something. Five em dashes are like a nighttime sale at a car dealership."

**Banned-word list (high-frequency AI vocabulary).** Validator-blocked at any density above a per-thousand-words threshold:

```
actually, additionally, align with, bolstered, boasts, comprehensive, crucial,
delve, emphasizing, enduring, enhance, fostering, garner, highlight, highlighting,
interplay, intricate, intricacies, key (as filler adjective), landscape (as
abstraction), leverage, meticulous, meticulously, optimise/optimize, pivotal,
robust, showcase, showcasing, tapestry, testament, underscore, valuable, vibrant,
vital
```

Era-clustered companion lists are kept in the kit so the list ages with model drift:

- 2023 to mid 2024 (GPT-4): delve, tapestry, boasts, pivotal, meticulous.
- Mid 2024 to mid 2025 (GPT-4o): align with, fostering, showcasing, enhance.
- Mid 2025 onward: highlighting, emphasizing, showcasing.

**Formulaic sentence structures.** Validator flags:

- Copula avoidance: "serves as", "stands as", "marks the", "represents", "functions as", "embodies". Replace with plain "is" or "are".
- Negative parallelisms: "not only X, but also Y", "not X, but Y", "not just X, it's Y", "no X, no Y, just Z".
- Superficial trailing -ing phrases bolted on for fake depth: "...highlighting their significance", "...reflecting its continued relevance", "...contributing to the broader landscape".
- "Despite X, faces challenges" / "Despite challenges, continues to thrive" templates.
- Rule-of-three triplets used as default rhythm regardless of content. Three real items is fine; three forced items is the tell.
- Elegant variation that cycles synonyms for one entity (protagonist, key player, eponymous character). Pick one term and reuse it.

**Promotional / significance-inflation tone.** Validator flags:

```
nestled, in the heart of, rich cultural heritage, natural beauty, groundbreaking,
renowned, diverse array, profound, must-visit, evolving landscape, indelible mark,
turning point, setting the stage for, stands as a testament
```

**Vague attribution.** Validator requires named source with date for any claim formatted as "experts argue", "industry observers", "studies show", "many sources note", "a recent survey found". For this blueprint specifically, the claim must resolve into either `kit/patent-reference/` or `kit/data-studies/`.

**Hedging / cautious-language pile-up.** Validator caps density of: "it is important to note that", "generally speaking", "to some extent", "from a broader perspective", "could potentially possibly", and the suite of corporate hedges.

**Formatting tells.** Validator flags:

- Title-case headings on internal headings ("Impact Of Technology And Digitalization"). Sentence case only.
- Mechanical bolding inside paragraphs that does not mark genuine label-detail pairs.
- Inline-header bullet lists (`**Bold:** description`) over a density cap. The five labelled findings in the demonstrated report are at the allowed density; an executive summary built from the same shape is over.
- Curly quotes ("..."), curly apostrophes ('). Straight quotes only.
- Decorative emoji in headings, bullets, or section dividers.
- Hyphenated compound modifiers in normal prose ("data-driven", "client-facing", "real-time", "end-to-end") above a density threshold.
- Markdown asterisk emphasis used as a substitute for sentence structure.

**Chatbot artifacts and signposting.** Validator hard-fails on:

```
I hope this helps, let me know if you'd like, of course, certainly, here is a,
great question, you're absolutely right, that's an excellent point, let's dive in,
without further ado, here's what you need to know, in today's fast-paced, in the
dynamic world of, what if I told you, have you ever wondered, are you struggling
with, but here's the truth, but here's what nobody's saying, at its core, the real
question is, what really matters, fundamentally
```

**Knowledge-cutoff disclaimers.** Validator flags "as of [date]", "based on available information", "while specific details are limited", "to the best of my knowledge". These are model-instinct, not analyst voice.

**Filler-phrase substitutions** (validator emits a suggested rewrite rather than blocking):

| Remove | Use instead |
|---|---|
| "in order to achieve this goal" | "to achieve this" |
| "due to the fact that" | "because" |
| "at this point in time" | "now" |
| "in the event that" | "if" |
| "has the ability to" | "can" |
| "it is important to note that" | (delete; state the fact) |

**Voice and rhythm heuristics.** The validator reports, but does not block, on these because they are subjective. The two-pass audit process is mandatory; the heuristics inform the second pass:

- Vary sentence length deliberately. Short punchy sentences. Then a longer one that takes time getting there. AI defaults to a metronomic 20-to-30-word average.
- React to facts rather than neutrally listing them. Opinionated lines like "the trade is bad either way" or "any practitioner who quotes a hard percentage is quoting a guess" are voice signals.
- Use first person where honest. "I keep coming back to..." signals a real thinker.
- Acknowledge complexity with specificity. "Impressive but also unsettling" beats neutrality. Say what exactly feels off, not "concerning".
- Use contractions where natural. AI default output avoids them; humans use them in B2B prose.

**The two-pass audit.** The `validation/anti-ai-smell` subroutine must run twice and record both passes:

1. First pass: mechanical rule check against the lists above. Output a per-rule diff and a fail/pass verdict.
2. Second pass: a self-prompt on the rendered report asking *"What makes this still feel AI generated"* The answer is recorded as a structured note alongside the deliverable. If the second pass returns any tells, the subroutine fails the phase.

**Standing exception for compound dates.** En-dashes inside compound dates like "March-April 2026" are allowed and should not count against the em dash budget.

**Caveat that ships with the kit.** No single rule in this contract is dispositive on its own. Em dashes alone are not proof of AI. Banned vocabulary alone is not proof. The contract works on cumulative signals, which is why thresholds are density-based rather than binary. The kit must store this caveat verbatim so future maintainers do not turn a probabilistic checklist into a brittle banlist.

The kit also stores the source bibliography, version-pinned, so the contract is auditable:

- `blader/humanizer` SKILL.md — MIT licensed: https://github.com/blader/humanizer/blob/main/SKILL.md
- Wikipedia, *Signs of AI writing*: https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
- Sean Goedecke, *Why do AI models use so many em-dashes*: https://www.seangoedecke.com/em-dashes/
- Plagiarism Today, *Em Dashes, Hyphens and Spotting AI Writing* (2025-06-26): https://www.plagiarismtoday.com/2025/06/26/em-dashes-hyphens-and-spotting-ai-writing/
- The Augmented Educator, *Ten Telltale Signs of AI-Generated Text*: https://www.theaugmentededucator.com/p/the-ten-telltale-signs-of-ai-generated
- Tom's Guide, *How to spot AI writing - 5 telltale signs to look for*: https://www.tomsguide.com/ai/how-to-spot-ai-writing-5-telltale-signs-to-look-for
- The Ringer, *Stop AI-Shaming Our Precious, Kindly Em Dashes* (2025-08-20): https://www.theringer.com/2025/08/20/pop-culture/em-dash-use-ai-artificial-intelligence-chatgpt-google-gemini

### Subroutines (all to be registered under the new skill via `meta-update-skill-subroutines`)

`prep/`

- `prep/input-source-select` — orchestrator step that asks the user, at the very start of preflight, whether the run uses the Ahrefs API or a user-supplied CSV. Records the decision in `manifest.json`. API is the default. The recorded value drives every downstream dispatch.
- `prep/ahrefs-credentials-doctor` — API mode only. Performs the credential-and-quota dry run: validates the API key, reads remaining quota against a cheap endpoint, blocks the phase on insufficient quota. On success, the next subroutine proceeds straight to the live pull.
- `prep/csv-ingest-doctor` — CSV mode only. Verifies that the user has placed `raw/anchors.csv`, `raw/referring-domains.csv`, and any `raw/competitors/<competitor-slug>/...` files into `seo/<site-slug>/backlink-pulls/<timestamp>/`. Validates header shape against the canonical Ahrefs export schema.
- `prep/target-resolution` — collects and normalises the target URL or domain. Mirrors `seo-spider-preflight`.

`data/`

- `data/ahrefs-anchors-pull` — API mode. Calls the Ahrefs anchors-by-subdomain endpoint, writes a CSV equivalent to the existing Ahrefs export shape, plus the run `manifest.json` that records timestamp, target, and quota cost.
- `data/ahrefs-referring-domains-pull` — API mode. Companion pull for source-quality and brand-share analyses.
- `data/ahrefs-competitor-pull` — API mode. Iterates over the discovered competitors (see `analysis/competitor-discovery` below) and pulls anchors plus referring domains for each. Writes to `raw/competitors/<competitor-slug>/`.
- `data/csv-normalise` — CSV mode. Validates and normalises the user-supplied CSVs into the same in-memory shape the API path produces, so every downstream subroutine is source-agnostic.

`analysis/`

- `analysis/anchor-classification` — applies the five-bucket taxonomy (Exact Match, Branded, Naked URL, Generic, Other/Spam) with the same rule set documented in the sample audit report. Spam is always broken out, never folded into the four legitimate buckets. Runs on the target and on every competitor.
- `analysis/anchor-cluster-keywords` — clusters Exact Match anchors by service intent (core service, service provider, repair, installation service, inspection, maintenance/maintenance, follow-up, support, assessment, scheduling, consulting, planning, plus per-domain extension hooks). Output drives competitor discovery.
- `analysis/competitor-discovery` — API mode. Reads the top five clusters from the target's classification output, queries Ahrefs (or equivalent SERP endpoint) for the top three SERP competitors per cluster, deduplicates, and produces the competitor list consumed by `data/ahrefs-competitor-pull`. CSV mode skips this subroutine and reads competitor identities from whichever competitor folders the user dropped under `raw/competitors/`.
- `analysis/patent-surge-detection` — implements the temporal-clustering check tied to US 8,577,893 and US 8,407,231 (sudden inbound count surge inside a narrow first-seen date window).
- `analysis/patent-context-fingerprint` — implements the rare-word context collapse described in US 8,577,893; reports near-clone permutation clusters.
- `analysis/patent-source-topicality` — implements the body-vs-anchor topicality check from US 7,603,345 and the source-quality discount from US 10,235,423; flags off-topic anchors and low-quality source-domain blurbs.
- `analysis/patent-branded-share` — computes the branded-share ratio under US 6,285,999 and the editorial-citation gap relative to URL and exact-match shares.
- `analysis/service-page-coverage` — cross-references the discovered service pages on the target with the cluster keyword set and reports zero-coverage and one-coverage clusters.
- `analysis/competitor-benchmark` — compares the target's bucket distribution and cluster shape against each pulled competitor; produces a benchmark table consumed by both reports.
- `analysis/diff-vs-prior-run` — locates the most recent prior canonical pack at `.spec/workspaces/seo/deliverables/seo/backlink-portfolio-audit/<site-slug>/` (using existing framework deliverable-promotion conventions, no new construct), produces a structured diff against the current run for buckets, clusters, surge clusters, brand share, toxic tail, and service-page coverage. On the first run for the target, emits a structured "baseline" sentinel that the renderer turns into the explicit baseline notice.
- `analysis/disavow-tail-build` — builds the `disavow.txt` candidate list from the toxic tail flagged by `analysis/patent-source-topicality`. Implementation rules are pinned by the disavow research kit (see below). Writes the file to the raw folder, not to the canonical pack.

`report/`

- `report/render-team-report` — renders the team-facing markdown deliverable. Analyst voice, full tables (including the per-anchor classification table, the surge cluster, the context-fingerprint cluster, the topicality flags, the competitor benchmark table, the diff table, and the disavow candidate list with rationale per row).
- `report/render-client-report` — renders the client-facing markdown deliverable in the section shape demonstrated for sample audit (Executive summary, Current anchor distribution, Reference frame, Findings 1 to 5, Competitor benchmark, Diff vs prior run, Recommended actions, What we are not promising, Sources, Companion files). Every claim emits with an inline citation key resolved by the patent reference kit.

`validation/`

- `validation/source-citation-check` — runs against both `report-team.md` and `report-client.md`. Fails the phase if any analytical claim cannot be resolved against `kit/patent-reference/` or `kit/data-studies/`. Specifically refuses the strings "Branded 35-55%", "Naked URL 15-25%", "Generic 5-15%", "Exact Match 5-15%", and any other percentage-target benchmark not bound to a kit entry.
- `validation/anti-ai-smell` — runs against both reports, in two passes, against `kit/humanizer-contract/`. Pass one is the mechanical rule check; pass two is the self-prompted "what makes this still feel AI generated" review. Fails the phase on either pass returning tells. Both reports must clear independently.
- `validation/temporal-distribution-sanity` — sanity check that the analysis pass actually ran the patent-surge detector against first-seen dates, not against ref-domain counts only. Catches the failure mode where a mis-ordered subroutine produces a report that looks fine but skipped the surge check.

`finalize/`

- `finalize/promote-deliverable` — promotes `report-team.md`, `report-client.md`, `findings.json`, the classification CSV, the cluster CSV, the competitor benchmark CSV, and the diff JSON from the workspace deliverables folder to the shared deliverables tree, mirroring how `seo-analysis` promotes the technical audit pack. Explicitly does **not** promote `disavow.txt`; the disavow file stays at `seo/<site-slug>/backlink-pulls/<timestamp>/disavow.txt`.

### Meta-skills used during creation

The implementation phase must drive the creation of every artifact above through the existing meta-skills, not by hand:

- `meta-create-blueprint` — scaffolds the new blueprint manifest entry, the blueprint markdown file, the phase list, the handoff contracts, and the constraints block. Registers it on the `seo` workspace manifest.
- `meta-create-skill` — scaffolds `test-audit-backlink-portfolio` with the standard skill folder shape (`SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/`).
- `meta-update-skill-subroutines` — registers every subroutine listed above under the new skill. This is the single mechanism that wires `prep/`, `data/`, `analysis/`, `report/`, `validation/`, and `finalize/` into the skill, and the only mechanism the blueprint phases will reference.

Any deviation from these meta-skills during implementation is itself a violation of framework intent and must be reported back as a separate seed.

## Recommended Implementation Decomposition

The work in this seed is too large for a single consult-issue to plan cleanly. It should be split into a series of dependent sub-issues. The recommended pattern follows the user-requested layout: one parent folder under `issues/` containing numbered sub-issue folders, each with a two-word slug suffix after the `backlink-audit-` prefix.

**Parent folder:** `issues/backlink-audit-blueprint/`

**Sub-issues (in dependency order):**

```
issues/backlink-audit-blueprint/
  [01]-backlink-audit-blueprint-scaffold/
  [02]-backlink-audit-patent-kit/
  [03]-backlink-audit-humanizer-kit/
  [04]-backlink-audit-input-prep/
  [05]-backlink-audit-data-pulls/
  [06]-backlink-audit-classification/
  [07]-backlink-audit-competitor-pass/
  [08]-backlink-audit-patent-detectors/
  [09]-backlink-audit-coverage-checks/
  [10]-backlink-audit-diff-pass/
  [11]-backlink-audit-disavow-build/
  [12]-backlink-audit-report-render/
  [13]-backlink-audit-validators/
  [14]-backlink-audit-promotion/
```

Each sub-issue is a normal `consult-issue` target and goes through its own P-draft / P-synth / I-draft / I-synth / I-ready / C-ready / C-fix / D-merge lifecycle. Numbering is dependency-ordered, not arbitrary, so a planner can walk the list in order without hitting an unmet prerequisite.

### [01] backlink-audit-blueprint-scaffold

**Goal.** Stand up the empty blueprint and skill so later sub-issues have a destination.
**Produces.**
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` (manifest header, four-phase shape with checkpoints on preflight and review only, handoff stubs).
- `seo` workspace manifest entry registering the new blueprint alongside `technical-seo-audit`.
- `.claude/skills/test-audit-backlink-portfolio/` skeleton with `SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/`.
**Meta-skills used.** `meta-create-blueprint`, `meta-create-skill`.
**Dependencies.** None.

### [02] backlink-audit-patent-kit

**Goal.** Ship the citeable primary-source kit so analysis and validation have a contract.
**Produces.**
- `kit/patent-reference/` populated with US 6,285,999, US 7,603,345, US 8,407,231, US 8,577,893, US 10,235,423 (citation strings, mechanism summary, detection-pattern hooks).
- `kit/data-studies/` with the Ahrefs n = 384,614 study (April 3, 2020) and the verbatim Spearman correlation table.
- `kit/INDEX.md` for runtime validator lookup.
**Meta-skills used.** None directly.
**Dependencies.** [01].

### [03] backlink-audit-humanizer-kit

**Goal.** Ship the anti-AI-smell contract the human-voice validator binds to.
**Produces.**
- `kit/humanizer-contract/` with the full rule set documented in this seed: em dash budget, banned-word list (plus era-clustered lists), formulaic-sentence patterns, promotional-tone list, vague-attribution rule, hedging caps, formatting tells, chatbot-artifact hard-fails, knowledge-cutoff disclaimers, filler-phrase substitution table, voice-and-rhythm heuristics, two-pass audit procedure, and the cumulative-signals caveat.
- Version-pinned source bibliography (`blader/humanizer`, Wikipedia *Signs of AI writing*, supporting articles).
**Meta-skills used.** None directly.
**Dependencies.** [01]. Can run in parallel with [02].

### [04] backlink-audit-input-prep

**Goal.** Wire the orchestrator's input-source selection and the source-specific preflight doctors.
**Produces.**
- `subroutines/prep/input-source-select` (orchestrator question, default API, records the choice in `manifest.json`).
- `subroutines/prep/ahrefs-credentials-doctor` (API mode credential and quota dry run; on success, downstream pulls go straight to live data).
- `subroutines/prep/csv-ingest-doctor` (CSV mode shape and presence check).
- `subroutines/prep/target-resolution` (collects and normalises the target URL or domain).
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [01].

### [05] backlink-audit-data-pulls

**Goal.** Implement the source-agnostic data ingest layer so every downstream subroutine reads one canonical shape.
**Produces.**
- `subroutines/data/ahrefs-anchors-pull` (API mode, anchors-by-subdomain endpoint).
- `subroutines/data/ahrefs-referring-domains-pull` (API mode, companion pull).
- `subroutines/data/csv-normalise` (CSV mode, normalises user-supplied CSVs into the same in-memory shape the API path produces).
- A fixture set under `kit/fixtures/` containing one canonical synthetic anchor pull plus one referring-domains pull, used by every later sub-issue for offline planning and validator tests.
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [01], [04].

### [06] backlink-audit-classification

**Goal.** Encode the five-bucket taxonomy and the service-intent clustering as framework subroutines.
**Produces.**
- `subroutines/analysis/anchor-classification` (Exact Match, Branded, Naked URL, Generic, Other/Spam, with Spam always broken out).
- `subroutines/analysis/anchor-cluster-keywords` (core service, service provider, repair, installation service, inspection, maintenance/maintenance, follow-up, support, assessment, scheduling, consulting, planning, plus per-domain extension hooks).
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [01], [05].

### [07] backlink-audit-competitor-pass

**Goal.** Add the competitor benchmark, working in both API mode (auto-discovery) and CSV mode (user-supplied competitor folders).
**Produces.**
- `subroutines/analysis/competitor-discovery` (API mode, top three SERP competitors per top five clusters, deduplicated).
- `subroutines/data/ahrefs-competitor-pull` (API mode, one anchors-plus-referring-domains pull per discovered competitor; writes to `raw/competitors/<competitor-slug>/`).
- CSV-mode dispatch in `prep/csv-ingest-doctor` and `data/csv-normalise` to recognise and normalise user-supplied competitor CSVs at `raw/competitors/<competitor-slug>/`.
- `subroutines/analysis/competitor-benchmark` (target-vs-competitors bucket distribution and cluster shape; produces the benchmark table both reports consume).
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [02], [05], [06].

### [08] backlink-audit-patent-detectors

**Goal.** Encode the four patent-bound detection passes as framework subroutines.
**Produces.**
- `subroutines/analysis/patent-surge-detection` (US 8,577,893 + US 8,407,231).
- `subroutines/analysis/patent-context-fingerprint` (US 8,577,893 rare-word collapse).
- `subroutines/analysis/patent-source-topicality` (US 7,603,345 + US 10,235,423).
- `subroutines/analysis/patent-branded-share` (US 6,285,999).
Each subroutine resolves its citation strings through `kit/patent-reference/`.
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [02], [05], [06].

### [09] backlink-audit-coverage-checks

**Goal.** Round out the analysis pass with coverage and sanity subroutines.
**Produces.**
- `subroutines/analysis/service-page-coverage` (zero-coverage and one-coverage cluster reporting).
- `subroutines/validation/temporal-distribution-sanity` (catches the failure mode where the patent-surge detector was skipped).
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [05], [06]. Can run in parallel with [08].

### [10] backlink-audit-diff-pass

**Goal.** Compare the current canonical pack against the most recent prior pack at the same path, using only existing framework constructs (workspace deliverables tree plus shared promotion conventions, no new mental model).
**Produces.**
- `subroutines/analysis/diff-vs-prior-run` (locates the prior pack via the existing deliverables-promotion path; produces a structured diff for buckets, clusters, surge clusters, brand share, toxic tail, and service-page coverage; emits a "baseline" sentinel on first run).
- A short note in `kit/INDEX.md` describing how the diff resolves the prior run, so future maintainers do not introduce a parallel construct.
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [05], [06], [08].

### [11] backlink-audit-disavow-build

**Goal.** Generate `disavow.txt` from the toxic tail, grounded in primary-source research that consult-issue performs at planning time.
**Produces.**
- `subroutines/analysis/disavow-tail-build` (writes `disavow.txt` to the raw folder at `seo/<site-slug>/backlink-pulls/<timestamp>/disavow.txt`; never to the canonical pack).
- A `kit/disavow-rules/` folder containing the rules consult-issue researches and pins. Research scope: weight Ahrefs official guidance, Google Search Central documentation, and the patent kit most heavily; admit other reputable sources only when they cite case studies or published datasets, not opinion. The consult-issue planning step for this sub-issue must record the sources it considered and the rules it adopted.
- A directive in this sub-issue's planning brief that explicitly instructs consult-issue to perform that research before drafting the implementation contract.
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [02], [08].

### [12] backlink-audit-report-render

**Goal.** Render both deliverables: the team-facing internal report and the client-facing report.
**Produces.**
- `subroutines/report/render-team-report` (analyst voice, full tables: per-anchor classification, surge cluster, context-fingerprint cluster, topicality flags, competitor benchmark, diff, disavow candidate list with rationale).
- `subroutines/report/render-client-report` (sections: Executive summary, Current anchor distribution, Reference frame, Findings 1 to 5, Competitor benchmark, Diff vs prior run, Recommended actions, What we are not promising, Sources, Companion files; matches the sample audit shape).
- Both reports include a diff section. On first run for the target, both render the explicit "baseline run, no prior data" notice.
- Inline citation keys that resolve through `kit/patent-reference/` and `kit/data-studies/`.
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [02], [05], [06], [07], [08], [09], [10], [11].

### [13] backlink-audit-validators

**Goal.** Make the two contracts enforceable on both reports.
**Produces.**
- `subroutines/validation/source-citation-check` (runs against `report-team.md` and `report-client.md`; fails on any analytical claim not bound to `kit/patent-reference/` or `kit/data-studies/`; hard-rejects the listed blog-folklore percentage strings; both reports must clear independently).
- `subroutines/validation/anti-ai-smell` (runs both passes against both reports, binds to `kit/humanizer-contract/`; both reports must clear independently).
- `kit/test-corpus/` containing synthetic profiles with seeded patterns: known surge clusters, repetition fingerprints, off-topic anchors, baseline diff state, and a deliberately AI-smelly prose sample. Every validator failure mode must have at least one fixture that triggers it.
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [02], [03], [12].

### [14] backlink-audit-promotion

**Goal.** Wire the blueprint end to end and ship the promotion path.
**Produces.**
- `subroutines/finalize/promote-deliverable` (promotes both reports, `findings.json`, the classification CSV, the cluster CSV, the competitor benchmark CSV, and the diff JSON; explicitly skips `disavow.txt`).
- Completed phase wiring inside `backlink-portfolio-audit.md` (all four phases populated, both checkpoints active).
- An end-to-end smoke run against the [05] fixture set producing both reports plus a `disavow.txt`, with the [13] validators clearing the smoke run and correctly rejecting an injected poison variant.
**Meta-skills used.** `meta-update-skill-subroutines`.
**Dependencies.** [12], [13].

### Decomposition rules

- Each sub-issue ships its own acceptance criteria, lifted from the matching subset of the master acceptance list below.
- Each sub-issue must use the listed meta-skills rather than ad hoc creation.
- Parallelism: [02] and [03] may run in parallel after [01]. [08] and [09] may run in parallel after [05] and [06]. [10] depends on [08] but is independent of [09], so it may run in parallel with [09] once [08] lands. [11] depends on [08] and may run in parallel with [10].
- No sub-issue may merge to `D-merge-...` while a downstream dependency is still in `P-draft-...` or `I-draft-...` state, because the validators and renderer cannot be exercised against a half-finished kit. The framework's merge-issue gate must respect the dependency declarations in each sub-issue folder.
- If a sub-issue grows past one consult-issue's reasonable scope during planning, it splits using the same `[NN]-backlink-audit-[two-words]` pattern, inheriting the parent folder. Numbering is reserved up-front so additions append rather than renumber.
- The `[11] disavow-build` planning brief is unusual and must explicitly instruct consult-issue to research disavow best practices before drafting the implementation contract. The planner records the considered sources and the adopted rules in `kit/disavow-rules/`. Sources are weighted Ahrefs > Google Search Central > Google patents > other case-study-backed publications. Opinion pieces are inadmissible.

## Acceptance Criteria

The eventual implementation lands when all of the following hold:

1. `.claude/workspaces/seo/manifest.yaml` (or an adjacent registry) lists `backlink-portfolio-audit` alongside `technical-seo-audit`.
2. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` exists with the four-phase shape, checkpoints on preflight and review only, handoffs, and constraints listed above, and was produced through `meta-create-blueprint`.
3. `.claude/skills/test-audit-backlink-portfolio/` exists with the standard skill folder layout, was produced through `meta-create-skill`, and ships the patent reference kit, data-study kit, humanizer contract kit, disavow rules kit, and synthetic test corpus described above.
4. Every subroutine listed in this seed exists under `.claude/skills/test-audit-backlink-portfolio/subroutines/` and is registered through `meta-update-skill-subroutines`.
5. The orchestrator asks the user at the start of preflight whether to run the API path or the CSV path. API is the default. The user's choice is recorded in `manifest.json` and dispatched correctly through every downstream phase.
6. In API mode, the credential-and-quota dry run runs first. On success, the live pull proceeds immediately without a second user prompt.
7. In CSV mode, the orchestrator verifies that the user has placed `raw/anchors.csv`, `raw/referring-domains.csv`, and any `raw/competitors/<competitor-slug>/...` files into `seo/<site-slug>/backlink-pulls/<timestamp>/` before the phase clears.
8. The competitor pass auto-discovers the top three SERP competitors for the top five keyword clusters in API mode, and accepts user-supplied competitor folders in CSV mode.
9. Running the blueprint end to end against the synthetic fixture set in [05] produces both `report-team.md` and `report-client.md`, plus `disavow.txt` in the raw folder. The client report's section shape matches `.spec/workspaces/seo/deliverables/fixture-service.test-backlink-portfolio-report_2026-04-28.md`, including the patent citation table, the Ahrefs Spearman table, the five-finding analysis, and the new competitor benchmark and diff sections.
10. On the first run for a target, both reports include the explicit "baseline run, no prior data" notice. On a second run for the same target, both reports include a populated diff section.
11. `disavow.txt` is generated by `analysis/disavow-tail-build` into the raw folder at `seo/<site-slug>/backlink-pulls/<timestamp>/disavow.txt`. It is **not** promoted to the canonical pack or to shared deliverables.
12. `validation/source-citation-check` passes on both rendered reports and fails on a deliberately injected blog-sourced percentage benchmark in either report.
13. `validation/anti-ai-smell` passes on both rendered reports and fails on a deliberately injected paragraph that abuses em dashes and AI vocabulary in either report.
14. The non-disavow deliverables (`report-team.md`, `report-client.md`, `findings.json`, classification CSV, cluster CSV, competitor benchmark CSV, diff JSON) are promoted to `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` after user review approval. The disavow file is excluded from this promotion.
15. The disavow rules kit at `kit/disavow-rules/` records the sources consult-issue considered during the [11] planning step and the rules adopted, with the source-weighting hierarchy enforced.
16. No new dependency on consumer-project files outside `.claude/` and `.spec/` is introduced.

## Constraints And Exclusions

- The blueprint must not embed live Ahrefs API calls during planning. Implementation plans against the [05] synthetic fixture set. The first live API run only happens after [14] lands and the user explicitly opts in for a named target.
- The credential-and-quota dry run is mandatory in API mode. The blueprint may not skip it on grounds of caller convenience.
- The blueprint must not produce percentage-target prescriptions in its deliverables. The output is pattern-risk findings tied to patents and the Ahrefs study.
- The blueprint must not cite SEO blogs as primary sources in either the patent kit, the data-study kit, the disavow rules kit, or the rendered reports. Blogs may be referenced only when they themselves quote a patent or a published study with sample size, and even then only as commentary.
- The blueprint must not fold the spam bucket into the four legitimate buckets. Spam is always broken out separately so legitimate distribution is not distorted.
- The diff mechanism must use only existing framework constructs (workspace deliverables tree plus shared promotion conventions). It must not introduce a new "previous run" registry or a parallel state store.
- The disavow file must never be promoted. It stays in the raw folder. Promotion logic that touches it must be treated as a blueprint regression.
- The team-facing and client-facing reports must both clear both validators independently. Skipping the team report from validation on grounds that it is internal is a regression.
- This seed does not authorise editing the sample audit consumer project further. The existing deliverables stay where they are; they are evidence only.
- This seed does not propose changes to `technical-seo-audit`. The two blueprints coexist.
- Kit refresh cadence is manual review every six months. This seed does not authorise an `admin-refresh-audit-kits` skill; if one is wanted later, it is a separate seed.

## Sanitized Evidence Summary

A backlink-portfolio audit was just performed inside an active `seo` workspace. The workflow ran entirely as ad hoc steps: hand-placed CSV ingest, ad hoc Python classification, hand-written patent-grounded prose, and a hand-driven AI-smell rewrite pass. The end deliverable cited only Google patents (US 6,285,999, US 7,603,345, US 8,407,231, US 8,577,893, US 10,235,423) and the Ahrefs n = 384,614 study, deliberately rejecting blog-sourced percentage benchmarks after a first-pass mistake leaked one into the report. The framework currently offers no blueprint that captures or replays that workflow, no kit that pins primary sources, and no validator that prevents either blog-folklore citations or AI-smell prose from being promoted as workspace deliverables.
