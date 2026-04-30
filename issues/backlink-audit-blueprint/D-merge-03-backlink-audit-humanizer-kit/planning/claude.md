# Position

The humanizer kit is the structural answer to the question "why didn't validation catch the AI-smell rewrite that had to be done by hand on the Buffalo run?" The answer is that there was nothing to validate against. This sub-issue creates that something. The work itself is mostly transcription — the seed embeds the full contract verbatim — but the structuring choices we make here determine whether [13]'s validator can be a real validator or only a glorified linter.

I take three positions:

1. **Severity is three-valued, not two.** Hard-fail / density-capped / advisory. The seed's chatbot-artifacts list ("I hope this helps", "let's dive in", "have you ever wondered") needs hard-fail semantics — one hit blocks the report. The banned-words list needs density-capped — "valuable" appearing once in a 2,000-word report is fine; appearing eight times is not. The voice-and-rhythm heuristics need advisory — they are subjective and should never block, only inform the second pass. Collapsing this to two values (block / warn) loses the distinction between chatbot artifacts and high-frequency vocabulary, which is exactly the distinction the seed leans on.

2. **Pass binding is structural, not implicit.** Every rule declares whether it runs in pass 1 (mechanical) or pass 2 (self-prompted "what makes this still feel AI generated?"). Hard-fail and density-capped rules are pass 1. Advisory rules are pass 2. The two-pass procedure file documents this contract. The validator subroutine in [13] iterates by pass, not by rule_id, so the structural binding has to be in the kit — not in the validator's code.

3. **Thresholds default to TBD when the seed doesn't specify.** The seed says "above a per-thousand-words threshold" without a number. Inventing a number now is folklore the kit is supposed to prevent. Mark them TBD; have [13] calibrate them against the [05] fixtures plus the existing Buffalo Exterminators report (which is, by construction, prose that should pass the validator). This is more conservative than fabricating numbers and consistent with the seed's anti-folklore stance.

The trap on this sub-issue is the volume. There's a lot of text to transcribe and structure, and it's easy to lose precision on the edges (era-clustered lists, the compound-date exception, the cumulative-signals caveat). Treat the verbatim quotes as code, not prose — diffing against the seed text after each rule file is non-negotiable.

# Recommended Direction

**Schema** (per rule file):

```yaml
---
rule_id: em-dash
category: punctuation-density
severity: density-capped
binds_to_pass: 1
threshold:
  per_thousand_words: TBD
  per_paragraph: TBD
exceptions:
  - compound-date  # en-dashes inside "March-April 2026" do not count
---
```

```markdown
## Rule statement
[Verbatim or paraphrased rule from the seed.]

## Why this rule exists
[Mechanism. Why human prose drifts toward this pattern, why AI prose over-uses it.]

## Detection list
- [tokens / patterns / regex]

## Threshold derivation
[Source of the density cap. seed | blader/humanizer | wikipedia | TBD-fixture-derived]

## Failure mode
- pass-1 hit → [hard-fail | density-warning above threshold]
- pass-2 hit → recorded in structured note alongside deliverable
```

**Folder layout:**

```
kit/humanizer-contract/
  INDEX.md
  SKILL.md                              # mirror of blader/humanizer
  wikipedia-signs-of-ai-writing.md      # version-pinned summary
  two-pass-audit.md                     # procedural contract for [13]
  caveat.md                             # cumulative-signals caveat verbatim
  exceptions.md                         # compound-date en-dash exception
  bibliography.md                       # version-pinned sources
  rules/
    em-dash.md
    banned-words.md
    formulaic-sentences.md
    promotional-tone.md
    vague-attribution.md
    hedging.md
    formatting-tells.md
    chatbot-artifacts.md
    knowledge-cutoff.md
    filler-substitutions.md
  heuristics/
    voice-and-rhythm.md
```

**INDEX.md shape:**

```markdown
# Humanizer Contract Index

| rule_id | category | severity | pass | file |
|---|---|---|---|---|
| em-dash | punctuation-density | density-capped | 1 | rules/em-dash.md |
| banned-words | vocabulary-density | density-capped | 1 | rules/banned-words.md |
| chatbot-artifacts | hard-fail-strings | hard-fail | 1 | rules/chatbot-artifacts.md |
| knowledge-cutoff | hard-fail-strings | hard-fail | 1 | rules/knowledge-cutoff.md |
| voice-and-rhythm | advisory | advisory | 2 | heuristics/voice-and-rhythm.md |
| ... | ... | ... | ... | ... |

## Severity contract
- hard-fail: any hit blocks the deliverable.
- density-capped: hits beyond threshold block; under threshold pass.
- advisory: surfaced in the second-pass structured note; never block.

## Pass contract
- Pass 1: mechanical rule application. All hard-fail and density-capped rules run here.
- Pass 2: self-prompted "what makes this still feel AI generated?" review. Advisory rules surface here. The pass-2 note is recorded alongside the deliverable.

## Cumulative-signals caveat
[Verbatim from caveat.md]
```

**Authoring sequence:**

1. Pull `blader/humanizer` SKILL.md and the Wikipedia essay first. Pin versions before transcribing rules.
2. Transcribe the cumulative-signals caveat verbatim into `caveat.md` first. This is the integrity layer; do it before any individual rule so the framing is set.
3. Transcribe the compound-date exception into `exceptions.md` second. The em-dash rule reads from here.
4. Transcribe rules one file at a time. Diff against the seed text after each.
5. Write the two-pass-audit procedure last. It depends on every rule's pass binding being settled.
6. Write INDEX.md last.

# Risks

- **Volume-induced transcription drift.** The seed's contract is dense. Era-clustered banned-word lists, the chatbot artifacts list, the formulaic-sentence patterns — all small lists, all easy to drop a comma. Mitigation: diff each rule file's detection list against the corresponding seed text after authoring.

- **Cumulative-signals caveat softening.** It is tempting to summarise the caveat instead of preserving it verbatim. Don't. Future maintainers will use whatever is in the kit; if the caveat is summarised away, the contract becomes brittle. Mitigation: caveat.md is verbatim, no edits, no formatting changes beyond markdown wrapping.

- **Threshold fabrication.** Picking a number now ("3 em dashes per 1,000 words") feels concrete but is folklore. The seed deliberately leaves these qualitative; we defer to [13]. Mitigation: TBD with explicit reference to fixture calibration.

- **Compound-date exception not wired.** If the em-dash rule does not read from `exceptions.md`, the validator will count the en-dash in "March-April 2026" against the budget and produce false positives on legitimate prose. Mitigation: the em-dash rule's frontmatter explicitly lists `exceptions: [compound-date]` and the rule body documents how the validator must apply it.

- **Era-clustered lists going stale.** The mid-2025 list is by definition incomplete. The kit needs a maintenance note that future seeds extend the era buckets rather than rewriting them. Mitigation: bibliography.md includes a maintenance section noting that era-clustered lists are append-only.

- **Bibliography link rot.** External URLs decay. Mitigation: bibliography.md includes both URL and a short verbatim quote from the source so the citation survives the link going dead.

- **`blader/humanizer` license drift.** If upstream changes license, our mirror is in trouble. Mitigation: capture the upstream commit SHA and the license file at mirror time. If upstream relicenses later, our pinned version retains MIT.

# Simpler Alternative

Single `humanizer-contract.md` file. Rejected for the same reasons as [02]'s simpler alternative: runtime resolution by rule_id is harder against a single file, and the validator iterates pass and severity, not headings. Adding a new rule means appending to one big file, which produces messier diffs than adding a new rule file.

A second simpler alternative is to ship the kit without rule files at all and let the validator hardcode the contract. Rejected harder: that recreates exactly the "validation is opinion" problem the kit exists to solve. Without a citeable, structured kit, [13]'s validator becomes a black box that maintainers cannot audit.

# Checklist

**Source acquisition (version pinning)**
- [ ] Pull `blader/humanizer` SKILL.md. Capture commit SHA. Confirm MIT license at that SHA.
- [ ] Pull Wikipedia *Signs of AI writing* essay. Capture revision date and oldid URL.
- [ ] Pull Sean Goedecke article, Plagiarism Today article, Augmented Educator article, Tom's Guide article, Ringer article. Capture publication dates.

**Primary references**
- [ ] `kit/humanizer-contract/SKILL.md` mirror with MIT attribution and commit SHA.
- [ ] `kit/humanizer-contract/wikipedia-signs-of-ai-writing.md` summary with revision date pin.

**Caveat and exceptions (do these first)**
- [ ] `caveat.md` — cumulative-signals caveat verbatim.
- [ ] `exceptions.md` — compound-date en-dash exception, structured for the em-dash rule to read.

**Rule files**
- [ ] `rules/em-dash.md` — Mignon Fogarty framing preserved. Reads exceptions.
- [ ] `rules/banned-words.md` — high-frequency list (~30 terms) plus three era-clustered companion lists.
- [ ] `rules/formulaic-sentences.md` — copula avoidance, negative parallelisms, trailing -ing, "Despite X", forced rule-of-three, elegant variation.
- [ ] `rules/promotional-tone.md` — significance-inflation list.
- [ ] `rules/vague-attribution.md` — must resolve into patent-reference or data-studies.
- [ ] `rules/hedging.md` — density caps for hedging language.
- [ ] `rules/formatting-tells.md` — title case headings, mechanical bolding, inline-header bullet density, curly quotes, decorative emoji, hyphenated compound modifier density, asterisk emphasis.
- [ ] `rules/chatbot-artifacts.md` — hard-fail list with severity = hard-fail.
- [ ] `rules/knowledge-cutoff.md` — flag list.
- [ ] `rules/filler-substitutions.md` — substitution table.

**Heuristic and procedural files**
- [ ] `heuristics/voice-and-rhythm.md` — advisory only.
- [ ] `two-pass-audit.md` — procedural contract for [13]'s validator.

**Bibliography and INDEX**
- [ ] `bibliography.md` with version pins, maintenance note (era-clustered lists are append-only).
- [ ] `INDEX.md` lists every rule_id, severity, pass, file path. Severity contract documented. Pass contract documented. Cumulative-signals caveat surfaced.

**Verification**
- [ ] Every rule file's detection list diffed against corresponding seed text.
- [ ] Cumulative-signals caveat verbatim. No paraphrase.
- [ ] Compound-date exception readable by em-dash rule.
- [ ] All thresholds the seed does not specify are marked TBD with calibration deferred to [13].
- [ ] No SEO-blog source appears as a primary reference.

**Sign-off prerequisites**
- [ ] Both consultants agree the schema, severity vocabulary, and pass-binding contract.
- [ ] User approves before I-draft.

## Rebuttal Addendum

Codex's independent position is mostly compatible with mine — same kit root, same per-category file model, same three severity levels, same caveat preservation, same TBD-deferred-to-[13] threshold ownership. The disagreements are at the schema layer and at the registration layer, and on three of them Codex is right enough that my brief should adopt the refinement.

**Where Codex wins outright.**

1. **`threshold.state` instead of bare `TBD`.** My schema used `per_thousand_words: TBD` with no state machine. Codex is correct that a bare `TBD` is ambiguous — [13]'s validator cannot tell `forgotten` from `intentionally deferred` from `not applicable to this rule`. Codex's four-value state (`seeded | external-source | requires-calibration | not_applicable`) makes the deferral structural and lets [13] safely replace only `requires-calibration` entries without sweeping past hard-fail rules that should have no threshold at all. Adopt this. My em-dash schema becomes:

   ```yaml
   threshold:
     state: requires-calibration
     per_thousand_words: TBD
     per_paragraph: TBD
   ```

   Hard-fail rules get `threshold.state: not_applicable` and no numeric fields.

2. **Top-level kit INDEX registration.** I missed it. The existing `.claude/skills/test-audit-backlink-portfolio/kit/INDEX.md` already routes `patent-reference` and `data-studies`; `humanizer-contract` must register there as a first-class resolver alongside them. Without that registration, [13] has to guess the kit root or hardcode a path, which recreates the "validation is opinion" failure mode in the routing layer instead of the rules layer. Add a checklist item.

3. **`failure_output` belongs in frontmatter, not body prose.** My schema put failure semantics in a `## Failure mode` markdown section. That is human-readable but forces the validator to parse prose. Codex's structured `failure_output: { blocks_phase: true, emits_suggested_rewrite: false }` block lets [13] iterate by `blocks_phase` and decide pass-1 verdict deterministically. Adopt. The body section can stay as human prose, but the binding contract lives in YAML.

**Where Codex wins as a refinement.**

4. **Parseable resolver block in `INDEX.md`.** My INDEX was a markdown table plus prose contract. Codex is right that table parsing is fragile and the validator should read structured fields. Compromise: keep the human table for readability, and add a fenced YAML block in INDEX.md with the same fields (`rule_id`, `severity`, `binds_to_pass`, `threshold.state`, `file`). The validator reads the YAML block; humans read the table; the two are kept in sync by the verification checklist.

5. **Bibliography source-role markers.** Codex's `primary contract | source-of-record | supporting commentary | parent seed` taxonomy is a real upgrade over my unannotated bibliography. The seed forbids SEO-blog folklore as primary reference; without role markers, that prohibition is enforced by reviewer vibes. With markers, it is enforced by schema. Adopt — every bibliography entry declares its role.

6. **Caveat surfaced through INDEX and failure messages.** My approach put `caveat.md` as a standalone file and pointed INDEX at it. Codex is right that this satisfies the letter of "preserve verbatim" without the spirit — a future maintainer reading a density-capped rule's failure output will not see the caveat unless it is wired into the failure surface. Adopt: the INDEX `Severity contract` section embeds the caveat verbatim, and each density-capped rule's `failure_output` body explicitly references `caveat.md` so the validator's emitted message can include "see cumulative-signals caveat" alongside the rule_id.

**Where my brief stays intact (Codex did not contest).**

7. **Authoring sequence.** Caveat first, exceptions second, rules one file at a time with seed-text diff after each, two-pass-audit and INDEX last. Codex did not propose an alternative ordering. The diff-after-each-rule discipline is the only credible mitigation for transcription drift on a contract of this volume; treat the verbatim quotes as code, not prose.

8. **Bibliography link-rot mitigation via verbatim source quotes.** Codex requires URL, commit SHA, retrieval date, and license but not a quote snapshot. Quoting a short verbatim excerpt from each cited source lets the bibliography survive the URL going dead. Keep this as additive — it does not conflict with Codex's pin requirements.

9. **Era-clustered lists are append-only.** Codex's "extend rather than rewrite" maintenance note matches my append-only note in bibliography. Same intent, same wording target. No change needed beyond ensuring the maintenance note is in `bibliography.md` and not buried in INDEX.

**One mild concern with Codex's framing.**

Codex says "[03] should not imply that subjective rhythm notes are pass-1 hard failures." Agreed in substance, but the phrasing risks overcorrecting — voice-and-rhythm heuristics are still part of the contract, just bound to pass 2 with `severity: advisory`. The kit must ship them; the validator must surface them in the pass-2 structured note; what the validator must not do is gate the deliverable on them. My schema already enforces this through `binds_to_pass: 2` plus `severity: advisory`. The clarification belongs in `two-pass-audit.md`, where the procedural contract for [13] is documented, not as an absence in the kit.

**Net effect on the schema.** My recommended rule file frontmatter becomes:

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

`references_caveat: true` is mine — added so the validator's failure message generator can pull the caveat into the user-facing output for density-capped rules without the validator hardcoding which rules are density-capped. Hard-fail and advisory rules can leave it false.

**Synthesis-ready forks.** None require user adjudication. Every disagreement is either resolved in Codex's direction (1, 2, 3, 4, 5, 6) or additive without conflict (7, 8, 9). The synthesis pass should fold the threshold-state machine, top-level INDEX registration, parseable INDEX resolver block, source-role markers, frontmatter `failure_output`, and caveat-through-failure-message wiring into the merged plan. My authoring sequence and link-rot quote-snapshot can be carried forward without contest.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
- 2026-04-30: Rebuttal addendum written against Codex's independent planning position. Conceded threshold.state machine, top-level kit INDEX registration, frontmatter failure_output, parseable INDEX resolver block, bibliography source-role markers, and caveat surfacing through failure messages. Held authoring sequence, link-rot quote snapshot, and append-only era-cluster note as additive. Did not read Codex's rebuttal addendum (placeholder at time of writing).
