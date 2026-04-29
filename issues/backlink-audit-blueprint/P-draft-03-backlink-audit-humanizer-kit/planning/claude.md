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

Pending Codex's independent position.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed.
