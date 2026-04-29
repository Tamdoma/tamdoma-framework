# Planning Plan — 03 backlink-audit-humanizer-kit

## User Intent Snapshot

**Requested change.** Ship the anti-AI-smell contract as a stable, citeable kit at `.claude/skills/test-audit-backlink-portfolio/kit/humanizer-contract/` so the validator subroutine in [13] has something to bind to instead of opinion.

**Outcome sought.** Every rule in the contract embedded in the parent seed (em dash budget, banned-word list, formulaic-sentence patterns, promotional tone, vague attribution, hedging caps, formatting tells, chatbot artifacts, knowledge-cutoff disclaimers, filler-phrase substitutions, voice/rhythm heuristics, two-pass audit procedure, cumulative-signals caveat) lives in a structured form the validator can read at runtime, with a version-pinned bibliography that future maintainers can audit.

**Why this matters now.** The seed is explicit: "Without the kit, validation is just opinion; with the kit, it has a contract." The Buffalo Exterminators run had to be hand-driven through an AI-smell rewrite pass; without this kit, every future run repeats that hand work and produces inconsistent results. [13] cannot land without this kit.

**Constraints and exclusions.**
- The kit must include a copy or fork of `blader/humanizer` SKILL.md (MIT-licensed) as the primary contract reference.
- The kit must include the Wikipedia "Signs of AI writing" essay summary, version-pinned by date.
- The kit must include the cumulative-signals caveat verbatim. No single rule is dispositive.
- The kit must include the standing exception for compound dates (en-dashes inside "March-April 2026" do not count against em dash budget).
- Era-clustered banned-word lists are kept so the contract ages with model drift.
- No SEO-blog folklore. Bibliography sources are admissible only when they are themselves the source-of-record (`blader/humanizer`, Wikipedia essay) or commentary that cites primary research.

**Decision trigger.** Both consultants agree the rule index schema, the rule categories (hard-fail vs density-capped vs advisory), and the two-pass audit recording shape. User approves before I-draft.

## Scope

In scope:

- `kit/humanizer-contract/SKILL.md` — copy or fork of `blader/humanizer` SKILL.md, with MIT license attribution preserved. This is the primary contract reference.
- `kit/humanizer-contract/wikipedia-signs-of-ai-writing.md` — version-pinned summary of the Wikipedia essay, with date stamp.
- `kit/humanizer-contract/rules/em-dash.md` — cap rules per 1,000 words and per paragraph, with the Mignon Fogarty framing.
- `kit/humanizer-contract/rules/banned-words.md` — the high-frequency AI vocabulary list (~30 terms), plus the three era-clustered companion lists (2023→mid-2024, mid-2024→mid-2025, mid-2025→).
- `kit/humanizer-contract/rules/formulaic-sentences.md` — copula avoidance, negative parallelisms, trailing -ing phrases, "Despite X" templates, rule-of-three forced triplets, elegant variation.
- `kit/humanizer-contract/rules/promotional-tone.md` — significance-inflation list ("nestled", "in the heart of", etc.).
- `kit/humanizer-contract/rules/vague-attribution.md` — rule that any "experts argue" / "studies show" claim must resolve into `kit/patent-reference/` or `kit/data-studies/`.
- `kit/humanizer-contract/rules/hedging.md` — density caps for "it is important to note that" etc.
- `kit/humanizer-contract/rules/formatting-tells.md` — title case headings, mechanical bolding, inline-header bullet density, curly quotes, decorative emoji, hyphenated compound modifier density, asterisk emphasis as substitute for sentence structure.
- `kit/humanizer-contract/rules/chatbot-artifacts.md` — hard-fail list ("I hope this helps", "let me know if you'd like", "let's dive in", "have you ever wondered", etc.).
- `kit/humanizer-contract/rules/knowledge-cutoff.md` — flag list for "as of [date]", "to the best of my knowledge".
- `kit/humanizer-contract/rules/filler-substitutions.md` — substitution table (suggested rewrite, not block).
- `kit/humanizer-contract/heuristics/voice-and-rhythm.md` — advisory heuristics that the second pass uses, never block by themselves.
- `kit/humanizer-contract/two-pass-audit.md` — procedure for the validator subroutine: pass one mechanical, pass two self-prompted "what makes this still feel AI generated?", failure semantics.
- `kit/humanizer-contract/exceptions.md` — compound-date en-dash exception, any future allowed exceptions.
- `kit/humanizer-contract/caveat.md` — cumulative-signals caveat verbatim from the seed.
- `kit/humanizer-contract/bibliography.md` — version-pinned source list (`blader/humanizer`, Wikipedia essay, supporting articles).
- `kit/humanizer-contract/INDEX.md` — runtime lookup index that maps rule IDs to file paths and severity (hard-fail / density-capped / advisory).

Out of scope:

- The validator subroutine itself ([13]).
- The patent kit ([02]).
- The disavow-rules kit ([11]).

## Non-goals

- Do not ship rule density thresholds without a defensible derivation. Where the seed gives a number, use it; where it doesn't, write the rule with the threshold as `TBD` and resolve in [13] when fixtures exist.
- Do not turn the contract into a brittle banlist. The cumulative-signals caveat must stay in the kit verbatim.
- Do not edit `blader/humanizer` source. Mirror it; preserve attribution.

## Deliverables

Structured rule index split by category. Each rule file follows a fixed schema:

```yaml
---
rule_id: banned-words
severity: density-capped
threshold: { per_thousand_words: TBD, per_paragraph: TBD }
binds_to_pass: 1
---
```

Body:

- `## Rule statement` — what the rule says.
- `## Why this rule exists` — mechanism: why human prose drifts toward this pattern, why AI prose over-uses it.
- `## Detection list` — the specific tokens, patterns, or regexes the validator binds to.
- `## Threshold derivation` — the source of the density cap (seed, blader/humanizer, Wikipedia essay, fixture-derived).
- `## Failure mode` — what the validator emits on a hit: hard-fail, density warning, suggested rewrite.

The two-pass audit procedure file documents the validator's runtime contract: pass one runs all `binds_to_pass: 1` rules mechanically; pass two runs a self-prompt against the rendered report and records the structured note alongside the deliverable.

INDEX.md maps rule_id to file path, severity, and which validation pass each rule binds to.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed, embeds the full contract).
- `blader/humanizer` SKILL.md (MIT licensed): https://github.com/blader/humanizer/blob/main/SKILL.md
- Wikipedia *Signs of AI writing*: https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
- Sean Goedecke, *Why do AI models use so many em-dashes?*
- Plagiarism Today, *Em Dashes, Hyphens and Spotting AI Writing* (2025-06-26).
- Other supporting articles enumerated in the seed.

## Findings (initial)

- The seed embeds the full contract verbatim, so the kit's content is largely a structuring exercise: take the embedded text and split it into rule files with the schema above.
- The seed leaves several thresholds qualitative ("density above a per-thousand-words threshold"). Concrete numbers should be deferred to [13] where fixtures will let us calibrate.
- The cumulative-signals caveat is the most important non-rule in the kit. It must be preserved verbatim and surfaced in the validator's failure messages so future maintainers do not turn the contract into a brittle banlist.

## Decision framing

Three real decisions:

1. **One rule file per category vs single contract.md.** Recommend per-category, same reasoning as [02]: the validator iterates rule_ids, not headings.

2. **Severity vocabulary.** Recommend three levels: hard-fail (any hit blocks), density-capped (hits beyond threshold block), advisory (the second pass surfaces, never blocks). Three levels is the minimum that lets the validator distinguish chatbot-artifact strings from "valuable" overuse from voice-and-rhythm heuristics.

3. **Threshold defaults.** Recommend `TBD` for any threshold the seed does not specify, with calibration deferred to [13] using the fixtures from [05]. This avoids fabricating numbers that future runs will treat as precise.

## Detailed checklist

**Workstream A — Source acquisition.**
- [ ] Pull `blader/humanizer` SKILL.md from upstream. Confirm MIT license. Capture commit SHA for version pinning.
- [ ] Pull Wikipedia *Signs of AI writing* essay. Capture revision date and URL.
- [ ] Pull each supporting article (Sean Goedecke, Plagiarism Today, etc.). Capture publication dates.

**Workstream B — Mirror the primary references.**
- [ ] `kit/humanizer-contract/SKILL.md` — copy of blader/humanizer with MIT attribution.
- [ ] `kit/humanizer-contract/wikipedia-signs-of-ai-writing.md` — version-pinned summary.

**Workstream C — Author rule files.**
- [ ] `rules/em-dash.md`, `rules/banned-words.md` (with era-clustered companions), `rules/formulaic-sentences.md`, `rules/promotional-tone.md`, `rules/vague-attribution.md`, `rules/hedging.md`, `rules/formatting-tells.md`, `rules/chatbot-artifacts.md`, `rules/knowledge-cutoff.md`, `rules/filler-substitutions.md`.
- [ ] Each rule file follows the schema. Severity assigned. Pass binding assigned.

**Workstream D — Author heuristic and procedural files.**
- [ ] `heuristics/voice-and-rhythm.md` — advisory only, second pass.
- [ ] `two-pass-audit.md` — procedural contract for [13]'s validator.
- [ ] `exceptions.md` — compound-date en-dash exception, structured for the em-dash rule to read.
- [ ] `caveat.md` — cumulative-signals caveat verbatim.

**Workstream E — Bibliography and INDEX.**
- [ ] `bibliography.md` with version-pinned sources.
- [ ] `INDEX.md` mapping rule_ids to file paths, severity, and pass.

**Workstream F — Verification.**
- [ ] Every rule_id is unique.
- [ ] Every rule_id appears in INDEX.md.
- [ ] The cumulative-signals caveat is preserved verbatim.
- [ ] The compound-date exception is structurally available to the em-dash rule.
- [ ] No blog source appears as a primary reference. Bibliography entries are commentary only.

## Acceptance criteria

This sub-issue lands when:

1. `kit/humanizer-contract/` exists with the rule files, heuristic files, procedural files, exceptions file, caveat file, bibliography, and INDEX.
2. `blader/humanizer` SKILL.md is mirrored with MIT attribution and version pin.
3. Wikipedia essay is summarised with version pin.
4. Every rule has a severity (hard-fail / density-capped / advisory) and a pass binding (1 / 2).
5. Thresholds the seed specifies are encoded; thresholds the seed does not specify are marked `TBD` with a note that [13] calibrates them.
6. The kit is consumable by [13] without further structural changes.
7. The cumulative-signals caveat is preserved verbatim.

## Done means

The validator subroutine in [13] can read `INDEX.md`, iterate every rule_id, open the rule file, and apply the detection list against rendered prose. On a hit, the validator emits a finding with the rule_id, severity, and suggested rewrite (where applicable). The two-pass audit procedure file is the validator's runtime contract.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
