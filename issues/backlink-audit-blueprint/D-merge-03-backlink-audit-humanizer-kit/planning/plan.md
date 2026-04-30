# Planning Plan — 03 backlink-audit-humanizer-kit

## User Intent Snapshot

**Requested change.** Ship the anti-AI-smell contract as a stable, citeable kit at `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/` so the validator subroutine in [13] has something to bind to instead of opinion.

**Outcome sought.** Every rule in the contract embedded in the parent seed (em dash budget, banned-word list, formulaic-sentence patterns, promotional tone, vague attribution, hedging caps, formatting tells, chatbot artifacts, knowledge-cutoff disclaimers, filler-phrase substitutions, voice/rhythm heuristics, two-pass audit procedure, cumulative-signals caveat) lives in a structured form the validator can read at runtime, with a version-pinned bibliography that future maintainers can audit.

**Why this matters now.** The seed is explicit: "Without the kit, validation is just opinion; with the kit, it has a contract." The Buffalo Exterminators run had to be hand-driven through an AI-smell rewrite pass; without this kit, every future run repeats that hand work and produces inconsistent results. [13] cannot land without this kit.

**Constraints and exclusions.**
- The kit must include a copy or fork of `blader/humanizer` SKILL.md (MIT-licensed) as the primary contract reference.
- The kit must include the Wikipedia "Signs of AI writing" essay summary, version-pinned by date.
- The kit must include the cumulative-signals caveat verbatim and reachable from the resolver surface, not only as a standalone prose file.
- The kit must include the standing exception for compound dates (en-dashes inside "March-April 2026" do not count against em dash budget).
- Era-clustered banned-word lists are kept append-only so the contract ages with model drift.
- No SEO-blog folklore. Bibliography sources are admissible only when they are themselves the source-of-record (`blader/humanizer`, Wikipedia essay, parent seed) or commentary that cites primary research; commentary is bibliography context, not rule authority.
- No validator implementation, scripts, generated fixtures, or calibration logic in this issue. Those belong to [13].

**Decision trigger.** Both consultants converged on the schema (frontmatter with `severity`, `binds_to_pass`, `threshold.state`, `failure_output`, `exceptions`), the per-category rule-file model, the three-level severity vocabulary as operational contracts, and the parseable INDEX resolver block. User approves before I-draft.

## Scope

In scope:

- `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` — register `humanizer-contract` as a first-class kit resolver alongside `patent-reference` and `data-studies`.
- `kit/humanizer-contract/SKILL.md` — copy or fork of `blader/humanizer` SKILL.md, with MIT license attribution preserved, commit SHA pinned, retrieval date recorded.
- `kit/humanizer-contract/wikipedia-signs-of-ai-writing.md` — version-pinned summary of the Wikipedia essay, with date stamp and oldid URL.
- `kit/humanizer-contract/rules/em-dash.md` — cap rules per 1,000 words and per paragraph, with the Mignon Fogarty framing.
- `kit/humanizer-contract/rules/banned-words.md` — the high-frequency AI vocabulary list (~30 terms), plus the three era-clustered companion lists (2023→mid-2024, mid-2024→mid-2025, mid-2025→).
- `kit/humanizer-contract/rules/formulaic-sentences.md` — copula avoidance, negative parallelisms, trailing -ing phrases, "Despite X" templates, rule-of-three forced triplets, elegant variation.
- `kit/humanizer-contract/rules/promotional-tone.md` — significance-inflation list ("nestled", "in the heart of", etc.).
- `kit/humanizer-contract/rules/vague-attribution.md` — rule that any "experts argue" / "studies show" claim must resolve into `kit/patent-reference/` or `kit/data-studies/`.
- `kit/humanizer-contract/rules/hedging.md` — density caps for "it is important to note that" etc.
- `kit/humanizer-contract/rules/formatting-tells.md` — title case headings, mechanical bolding, inline-header bullet density, curly quotes, decorative emoji, hyphenated compound modifier density, asterisk emphasis as substitute for sentence structure.
- `kit/humanizer-contract/rules/chatbot-artifacts.md` — hard-fail list ("I hope this helps", "let me know if you'd like", "let's dive in", "have you ever wondered", etc.).
- `kit/humanizer-contract/rules/knowledge-cutoff.md` — hard-fail list for "as of [date]", "to the best of my knowledge", "as of my last update". Severity is `hard-fail` by deliberate decision (see Judge synthesis), not by inheritance from a sample table.
- `kit/humanizer-contract/rules/filler-substitutions.md` — substitution table (suggested rewrite, not block).
- `kit/humanizer-contract/heuristics/voice-and-rhythm.md` — advisory heuristics that the second pass uses, never block by themselves.
- `kit/humanizer-contract/two-pass-audit.md` — procedure for the validator subroutine: pass one mechanical, pass two self-prompted "what makes this still feel AI generated?", failure semantics, deterministic verdict shape, and the explicit constraint that pass-2 advisory hits supply evidence for the structured note and never gate the deliverable.
- `kit/humanizer-contract/exceptions.md` — compound-date en-dash exception, named `compound-date-range` so the em-dash rule can reference it by exception name.
- `kit/humanizer-contract/caveat.md` — cumulative-signals caveat verbatim from the seed.
- `kit/humanizer-contract/bibliography.md` — version-pinned source list with role markers (`primary-contract`, `source-of-record`, `supporting-commentary`, `parent-seed`) and append-only maintenance note for era-clustered lists.
- `kit/humanizer-contract/INDEX.md` — runtime resolver. Includes both a human-readable table and a fenced YAML block with the same fields, kept in sync by the verification checklist. Severity contract, pass contract, and the cumulative-signals caveat are all surfaced here.

Out of scope:

- The validator subroutine itself ([13]).
- The patent kit ([02]).
- The disavow-rules kit ([11]).
- Threshold calibration, fixture generation, or test-corpus authoring. [03] ships `requires-calibration` placeholders; [13] resolves them.

## Non-goals

- Do not ship rule density thresholds without a defensible derivation. Where the seed gives a number, encode it with `threshold.state: seeded`. Where blader/humanizer or the Wikipedia essay gives a number, encode it with `threshold.state: external-source`. Where neither does, encode `threshold.state: requires-calibration` with the numeric fields as `TBD`. Where the rule has no threshold by design (hard-fail strings), encode `threshold.state: not_applicable` and omit the numeric fields.
- Do not turn the contract into a brittle banlist. The cumulative-signals caveat must stay verbatim and reachable from INDEX and failure messaging.
- Do not edit `blader/humanizer` source. Mirror it; preserve attribution; pin the commit SHA.
- Do not require verbatim quote excerpts for source-of-record items in the bibliography. Local mirror plus commit SHA or revision URL is sufficient. Optional verbatim excerpts are allowed only for supporting commentary, marked as context preservation rather than authority basis.

## Deliverables

Structured rule index split by category. Each rule file follows a fixed schema:

```yaml
---
rule_id: em-dash
category: punctuation-density
severity: density-capped
binds_to_pass: 1
threshold:
  state: requires-calibration
  per_thousand_words: TBD
  per_paragraph: TBD
exceptions:
  - compound-date-range
failure_output:
  blocks_phase: true
  emits_suggested_rewrite: false
  references_caveat: true
---
```

Body sections (required):

- `## Rule statement` — what the rule says, verbatim or paraphrased from the seed with attribution.
- `## Why this rule exists` — mechanism: why human prose drifts toward this pattern, why AI prose over-uses it.
- `## Detection list` — the specific tokens, patterns, or regexes the validator binds to.
- `## Threshold derivation` — the source of the density cap (`seed | blader/humanizer | wikipedia | requires-calibration`); for `requires-calibration`, name [13] as the calibrating issue and the fixture corpus as the basis.
- `## Failure mode` — human-readable description of what the validator emits on a hit. The binding contract lives in frontmatter; body prose is for maintainers.

Severity vocabulary as operational contracts (not labels):

- `hard-fail`: any match blocks the phase. `threshold.state: not_applicable`. `failure_output.blocks_phase: true`. No threshold fields.
- `density-capped`: matches block only when the resolved threshold is exceeded. `threshold.state` is one of `seeded | external-source | requires-calibration`. `failure_output.blocks_phase: true`. `failure_output.references_caveat: true` so the validator's emitted message can include the cumulative-signals caveat.
- `advisory`: never blocks pass 1. Surfaces as evidence in the pass-2 structured note. `binds_to_pass: 2`. `failure_output.blocks_phase: false`.

Pass binding as a structural field on every rule:

- Pass 1: mechanical rule application. All hard-fail and density-capped rules run here.
- Pass 2: self-prompted "what makes this still feel AI generated?" review. Advisory rules surface here. The pass-2 note is recorded alongside the deliverable and never gates it.

`INDEX.md` shape:

- Human-readable markdown table with `rule_id | category | severity | pass | file` for documentation.
- Fenced YAML block with the same fields plus `threshold.state` and `failure_output.blocks_phase` for runtime resolution by [13]'s validator.
- `## Severity contract` and `## Pass contract` sections defining the operational semantics.
- `## Cumulative-signals caveat` section with the caveat verbatim, also held in `caveat.md`.
- Verification checklist requires the table and the YAML block to stay in sync.

Top-level kit registration:

- `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` lists `humanizer-contract` alongside `patent-reference` and `data-studies` so [13] resolves the kit root by routing, not by hardcoded path.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed, embeds the full contract).
- `blader/humanizer` SKILL.md (MIT licensed): https://github.com/blader/humanizer/blob/main/SKILL.md
- Wikipedia *Signs of AI writing*: https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
- Sean Goedecke, *Why do AI models use so many em-dashes?*
- Plagiarism Today, *Em Dashes, Hyphens and Spotting AI Writing* (2025-06-26).
- Other supporting articles enumerated in the seed.
- `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` — confirms the existing `patent-reference` and `data-studies` kit resolver pattern that `humanizer-contract` must register against.
- `planning/claude.md` — Claude's independent planning position and rebuttal addendum.
- `planning/codex.md` — Codex's independent planning position and rebuttal addendum.

## Findings

- The seed embeds the full contract verbatim, so the kit's content is largely a structuring exercise: take the embedded text and split it into rule files with the schema above. This makes the kit a structured-transcription task; transcription drift is the largest content-level risk.
- The seed leaves several thresholds qualitative ("density above a per-thousand-words threshold"). A bare `TBD` is ambiguous between forgotten, intentionally deferred, and not-applicable. A `threshold.state` machine resolves this so [13] can safely calibrate only `requires-calibration` entries.
- The cumulative-signals caveat is the most important non-rule in the kit. It must be preserved verbatim, surfaced in the INDEX resolver, and referenced from each density-capped rule's failure output so future maintainers cannot accidentally turn the contract into a brittle banlist.
- The current top-level `kit/INDEX.md` already routes `patent-reference` and `data-studies`. Without registering `humanizer-contract` there, [13]'s validator has to guess the kit root, which recreates the "validation is opinion" failure mode in routing instead of rules.
- A markdown-table-only INDEX is fragile to whitespace and prose edits. A fenced YAML block alongside the human table gives the validator a stable, parseable surface without removing readability.
- `knowledge-cutoff` severity needs deliberate assignment. Phrases like "as of [date]" or "to the best of my knowledge" are pure chatbot leakage in audit prose — there is no analyst voice in which they are legitimate. Assign `hard-fail`, document the reasoning in the rule file, and do not let the severity be inherited from a sample table.

## Judge synthesis

The two consultant positions converged on every major decision: per-category rule files, three severity levels as operational contracts, structural pass binding, caveat preserved verbatim, exceptions wired into the em-dash rule by name, no validator implementation in [03]. The disagreements that remained after rebuttals were narrow and resolvable on evidence.

Six refinements moved from Codex's brief into the merged plan because they sharpen the validator handoff without contradicting Claude's structuring discipline:

1. `threshold.state` machine replaces bare `TBD`. The four-state machine (`seeded | external-source | requires-calibration | not_applicable`) lets [13] calibrate only what is calibration-owned and prevents hard-fail rules from acquiring accidental thresholds.
2. Top-level kit INDEX registration. The existing routing pattern is the contract; registering `humanizer-contract` there is mandatory, not optional.
3. `failure_output` lives in frontmatter, not body prose. Validators iterate structured fields; humans read body prose; both are needed.
4. Parseable YAML resolver block in `INDEX.md` alongside the human table. Same fields, kept in sync by checklist.
5. Bibliography source-role markers (`primary-contract | source-of-record | supporting-commentary | parent-seed`). Replaces vibe-based admissibility with schema.
6. Caveat reachable from INDEX and from each density-capped rule's failure output, not only present as a standalone file.

Three Claude-only items carry forward additively because Codex did not contest them and they protect the kit's integrity:

7. Authoring sequence: caveat first, exceptions second, rules one file at a time with seed-text diff after each, two-pass-audit and INDEX last. The diff-after-each-rule discipline is the only credible mitigation for transcription drift on a contract of this volume.
8. `references_caveat: true` flag in `failure_output` for density-capped rules. Lets the validator's failure-message generator pull the caveat into user-facing output without hardcoding which rules are density-capped.
9. Era-clustered lists are append-only, with the maintenance note in `bibliography.md`.

Two real forks remained after rebuttals; both resolve on evidence without user adjudication.

**Fork A (bibliography quote snapshots).** Claude wanted verbatim quote excerpts attached to every bibliography entry as link-rot insurance. Codex pushed back: source-of-record items already have local mirrors plus commit SHAs, so quoting is redundant; for supporting commentary, quoting blurs the line between context and authority. **Merged outcome:** source-of-record items rely on local mirror plus commit SHA or revision URL only; verbatim quote excerpts are optional and allowed only for supporting commentary, marked as context preservation rather than authority basis. This honors Codex's no-blurring concern for the contract surface while preserving Claude's link-rot mitigation where it actually matters.

**Fork B (knowledge-cutoff severity).** Claude's sample INDEX table marked `knowledge-cutoff` as `hard-fail` while the brief body described the same rule as a "flag list," leaving severity inherited from an example rather than chosen. Codex flagged the inconsistency and demanded deliberate assignment. **Merged outcome:** assign `hard-fail` deliberately, with the reasoning recorded in `rules/knowledge-cutoff.md` — phrases like "as of [date]" and "to the best of my knowledge" are incompatible with the analyst voice the audit projects, and there is no legitimate audit prose in which they appear. This is the same severity Claude had assigned, but now grounded in deliberate analysis rather than table inheritance.

## Decision

[03] ships a versioned, structured `humanizer-contract` kit registered as a first-class kit resolver under `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md`. Each rule lives in its own file with stable frontmatter (`rule_id`, `category`, `severity`, `binds_to_pass`, `threshold`, `exceptions`, `failure_output`). Severity is three-valued and operational. Pass binding is structural. Thresholds use a four-state machine and defer `requires-calibration` entries to [13]. The cumulative-signals caveat is verbatim, reachable from INDEX, and referenced from every density-capped rule's failure output. The bibliography marks source roles. `knowledge-cutoff` is `hard-fail` by deliberate assignment. `blader/humanizer` is mirrored with MIT attribution and commit SHA pin. Verbatim quote excerpts are optional and supporting-commentary-only.

[13] owns turning `requires-calibration` placeholders into concrete numeric values using the [05] fixture corpus plus the existing Buffalo Exterminators report. [13] also owns validator implementation, deterministic verdict shape, and pass-2 self-prompt logic. [03] ships the contract; [13] binds against it.

## Dependencies

- Upstream: parent seed at `issues/P-draft-seo-backlink-portfolio-blueprint.md` is the source of the embedded contract.
- Downstream: [13] consumes this kit. The two-pass-audit procedure file is the validator's runtime contract surface.
- Sibling: [02] patent-reference kit and `data-studies` kit. The top-level kit INDEX must continue to route both alongside the new humanizer-contract entry.

## Detailed checklist

**Workstream A — Source acquisition (version pinning).**
- [ ] Pull `blader/humanizer` SKILL.md from upstream. Capture commit SHA. Confirm MIT license at that SHA. Record retrieval date.
- [ ] Pull Wikipedia *Signs of AI writing* essay. Capture revision date and oldid URL. Record retrieval date.
- [ ] Pull Sean Goedecke article, Plagiarism Today article, Augmented Educator article, Tom's Guide article, Ringer article. Capture publication dates and URLs.

**Workstream B — Mirror primary references.**
- [ ] `kit/humanizer-contract/SKILL.md` — mirror of blader/humanizer with MIT attribution, commit SHA, source URL, retrieval date, license file copy or pointer.
- [ ] `kit/humanizer-contract/wikipedia-signs-of-ai-writing.md` — version-pinned summary with revision date and oldid URL.

**Workstream C — Caveat and exceptions (do these first to set the integrity layer).**
- [ ] `caveat.md` — cumulative-signals caveat verbatim from the seed. No edits, no formatting changes beyond markdown wrapping.
- [ ] `exceptions.md` — compound-date en-dash exception, named `compound-date-range` so the em-dash rule can reference it by exception name.

**Workstream D — Rule files (one file at a time, diff against seed text after each).**
- [ ] `rules/em-dash.md` — Mignon Fogarty framing preserved. `severity: density-capped`, `binds_to_pass: 1`, `threshold.state: requires-calibration`, `exceptions: [compound-date-range]`, `failure_output.references_caveat: true`.
- [ ] `rules/banned-words.md` — high-frequency list (~30 terms) plus three era-clustered companion lists. `severity: density-capped`, `binds_to_pass: 1`, `threshold.state: requires-calibration`, `failure_output.references_caveat: true`.
- [ ] `rules/formulaic-sentences.md` — copula avoidance, negative parallelisms, trailing -ing, "Despite X", forced rule-of-three, elegant variation. `severity: density-capped`, `binds_to_pass: 1`, `threshold.state: requires-calibration`.
- [ ] `rules/promotional-tone.md` — significance-inflation list. `severity: density-capped`, `binds_to_pass: 1`, `threshold.state: requires-calibration`.
- [ ] `rules/vague-attribution.md` — must resolve into `kit/patent-reference/` or `kit/data-studies/`. `severity: density-capped`, `binds_to_pass: 1`, `threshold.state: requires-calibration`.
- [ ] `rules/hedging.md` — density caps for hedging language. `severity: density-capped`, `binds_to_pass: 1`, `threshold.state: requires-calibration`.
- [ ] `rules/formatting-tells.md` — title case headings, mechanical bolding, inline-header bullet density, curly quotes, decorative emoji, hyphenated compound modifier density, asterisk emphasis. `severity: density-capped`, `binds_to_pass: 1`, `threshold.state: requires-calibration`.
- [ ] `rules/chatbot-artifacts.md` — hard-fail list. `severity: hard-fail`, `binds_to_pass: 1`, `threshold.state: not_applicable`, `failure_output.blocks_phase: true`.
- [ ] `rules/knowledge-cutoff.md` — hard-fail list. `severity: hard-fail` by deliberate decision. Rule body documents the reasoning: "as of [date]" and "to the best of my knowledge" are pure chatbot leakage with no legitimate analyst-voice usage in audit prose.
- [ ] `rules/filler-substitutions.md` — substitution table. `severity: advisory`, `binds_to_pass: 2`, `failure_output.emits_suggested_rewrite: true`.

**Workstream E — Heuristic and procedural files.**
- [ ] `heuristics/voice-and-rhythm.md` — advisory only. `severity: advisory`, `binds_to_pass: 2`, `failure_output.blocks_phase: false`.
- [ ] `two-pass-audit.md` — procedural contract for [13]'s validator. Documents pass ordering, expected artifacts, deterministic verdict shape, failure semantics, and the explicit constraint that pass-2 advisory hits supply evidence for the structured note and never gate the deliverable.

**Workstream F — Bibliography and INDEX.**
- [ ] `bibliography.md` — every entry has a `role` field (`primary-contract | source-of-record | supporting-commentary | parent-seed`) plus URL, retrieval date, version pin (commit SHA / oldid / publication date), license state where relevant. Maintenance section notes that era-clustered banned-word lists are append-only. Optional verbatim quote excerpts allowed only for `supporting-commentary` entries, marked as context preservation.
- [ ] `humanizer-contract/INDEX.md` — human-readable table of every rule_id, severity, pass, file path. Fenced YAML block with the same fields plus `threshold.state` and `failure_output.blocks_phase`. `## Severity contract` and `## Pass contract` sections. `## Cumulative-signals caveat` section verbatim from `caveat.md`.
- [ ] `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` — register `humanizer-contract` as a first-class kit resolver alongside `patent-reference` and `data-studies`.

**Workstream G — Verification.**
- [ ] Every rule_id is unique across rules, heuristics, exceptions, and procedure references.
- [ ] Every rule_id appears in `humanizer-contract/INDEX.md` (both human table and YAML block).
- [ ] Human table and YAML block in INDEX agree on `severity`, `binds_to_pass`, `file` for every rule.
- [ ] Every rule file's detection list diffed against the corresponding parent-seed text. No paraphrase on detection-list contents.
- [ ] Cumulative-signals caveat verbatim. No paraphrase. Reachable from INDEX `## Cumulative-signals caveat` section and from density-capped rule failure outputs via `references_caveat: true`.
- [ ] Compound-date exception readable by em-dash rule via `exceptions: [compound-date-range]`.
- [ ] All thresholds the seed does not specify carry `threshold.state: requires-calibration`, not bare `TBD` strings.
- [ ] Hard-fail rules carry `threshold.state: not_applicable` and no numeric threshold fields.
- [ ] Bibliography entries declare a `role`. No `supporting-commentary` source appears as authority basis for a rule. `primary-contract` and `source-of-record` entries do not require verbatim quote excerpts; `supporting-commentary` entries may include them as context preservation.
- [ ] `knowledge-cutoff.md` body explicitly documents why severity is `hard-fail` rather than `density-capped`.
- [ ] Top-level `kit/INDEX.md` registers `humanizer-contract` and the registration includes a stable resolver path.
- [ ] No validator implementation, scripts, fixtures, or calibration logic landed in this issue.

## Acceptance criteria

This sub-issue lands when:

1. `kit/humanizer-contract/` exists with the rule files, heuristic files, procedural files, exceptions file, caveat file, bibliography, and INDEX.
2. `humanizer-contract` is registered in `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` as a first-class kit resolver.
3. `blader/humanizer` SKILL.md is mirrored with MIT attribution, commit SHA, retrieval date.
4. Wikipedia essay is summarised with revision date and oldid URL.
5. Every rule has `severity` (`hard-fail | density-capped | advisory`), `binds_to_pass` (1 | 2), `threshold.state` (`seeded | external-source | requires-calibration | not_applicable`), and `failure_output` (`blocks_phase`, `emits_suggested_rewrite`, `references_caveat`) in frontmatter.
6. Thresholds the seed specifies are encoded with `state: seeded`. Thresholds from blader/humanizer or the Wikipedia essay are encoded with `state: external-source`. Thresholds the seed does not specify are encoded with `state: requires-calibration` and numeric fields as `TBD`. Hard-fail rules use `state: not_applicable` and omit numeric fields.
7. The cumulative-signals caveat is preserved verbatim, embedded in `INDEX.md`, and referenced from every density-capped rule's `failure_output`.
8. The compound-date exception is structurally available to the em-dash rule via `exceptions: [compound-date-range]`.
9. `INDEX.md` includes both a human-readable table and a fenced YAML resolver block, kept in sync.
10. `bibliography.md` marks every source's role. No SEO-blog source appears as authority basis. Verbatim quote excerpts are present only on `supporting-commentary` entries when included at all.
11. `knowledge-cutoff` severity is documented in the rule body, not inherited from a sample table.
12. The kit is consumable by [13] without further structural changes.

## Done means

The validator subroutine in [13] can route to `kit/humanizer-contract/` from the top-level kit INDEX, read `humanizer-contract/INDEX.md`'s YAML resolver block, iterate every `rule_id`, open the rule file, read the frontmatter (`severity`, `binds_to_pass`, `threshold`, `exceptions`, `failure_output`), and apply the detection list against rendered prose. On a hit, the validator emits a finding with the `rule_id`, severity, threshold state, and — for density-capped rules — the cumulative-signals caveat. The two-pass-audit procedure file is the validator's runtime contract for pass ordering, advisory-rule handling, and verdict shape. [13] is the only issue that can resolve `requires-calibration` thresholds into numbers.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-30: Both consultants wrote independent positions and one rebuttal addendum each. Synthesized into one decision brief. Folded in Codex's threshold.state machine, top-level kit INDEX registration, frontmatter failure_output, parseable INDEX resolver block, source-role bibliography, and caveat-through-failure-message wiring. Carried Claude's authoring sequence, references_caveat flag, and append-only era-cluster note. Resolved Fork A (bibliography quotes — supporting-commentary only) and Fork B (knowledge-cutoff severity — hard-fail by deliberate assignment). Issue advanced from P-draft to P-synth pending user approval.
