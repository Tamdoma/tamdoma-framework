Archived: imported into satellite-producer-contracts/style-enforcement-asymmetry on 2026-08-24
# Seeded Issue

## User Intent Snapshot

An operator, backed by their CEO, judged the generated website copy to be "too literal": correct and safe, but flat, over-explanatory, and un-persuasive — prose that states facts rather than moving a reader. The operator asked whether this is a framework defect or an operator-caused one, and if systemic, to record it. The intent is not to loosen medical-advertising safety, but to establish that the writing system can produce expressive, human copy without an operator having to fight the framework to get it.

## Observed Symptom

Authored page copy converges on a single register: short declarative sentences, minimal subordination, no rhetorical build, stripped connective punctuation, and no persuasive warmth. The copy reads as a sequence of true statements rather than as writing with a voice. A reader with editorial judgement (here, the operator and their CEO) names it immediately as "too literal," while every automated content check reports the copy as compliant or improving. The instrument and the human disagree, and the instrument has no rule that can register the human's complaint as a failure.

## Expected Behavior

The writing pipeline should be able to produce copy that varies its rhythm — punchy short sentences interleaved with longer ones that take their time — and that carries a persuasive, human voice, while still enforcing the safety-critical constraints a regulated domain requires (no unqualified outcome claims, no unsourced credentials, no AI-tell leakage). "Compliant with every rule" should not be reachable by prose that a competent editor would reject as flat. A deliverable that is too plain, too monotone, or too literal should be catchable by the same gate machinery that catches prose being too promotional or too long-winded.

## Violated Intent

The writing contract implicitly promises copy that is both *safe* and *good*. It delivers only the first. The framework's own authoring guidance explicitly instructs the writer to "vary your rhythm — short punchy sentences, then longer ones that take their time," but the phase-blocking rules forbid the second half of that instruction. Guidance and enforcement point in opposite directions, and enforcement wins because only enforcement can stop the phase. The result is that following the rules to the letter produces prose the rules' own guidance would reject.

## Why This Is Systemic

- Enforcement is one-directional. Every rule that blocks the phase pushes prose toward *shorter, plainer, less persuasive*: a hard paragraph cap (max words, max sentences, and only one long sentence per paragraph), plus density-capped tone/structure/punctuation rules that strip promotional tone, hedging, em-dashes, and formulaic structures. Nothing that blocks the phase pushes back toward richness.
- The single counter-rule is defanged. The one heuristic that could register "this is too flat / too monotone" is advisory-only, runs in a later pass, and by its own definition "never blocks the deliverable by itself." The upper bound on expressiveness is enforced; the lower bound is a suggestion.
- Severity and direction are set independently, so a stylistic gradient with no floor is a property of the contract, not of any one page. Any corpus written under it drifts to the same flat wall regardless of subject, business, or voice spec.
- The operator cannot correct it from project data. Tone words in the business/voice inputs sit *below* the blocking rules; they cannot lift the length cap or downgrade the tone-stripping rules. The expressiveness ceiling is fixed in the shared writing contract, not in the project.
- It is distinct from matcher false-positives. This is not a gate misreading correct prose; it is the gate correctly enforcing rules whose combined vector produces the defect. The rules fire as designed; the design has no symmetry.

## Broken Systemic Contract

The writing-quality gate enforces an asymmetric style gradient. It caps the maximum of length, promotion, hedging, and structural flourish with phase-blocking rules, but sets no enforced minimum on rhythmic variation, warmth, or persuasive register — delegating the only floor-check to an advisory heuristic that cannot block. A gate that can only ever push copy in one stylistic direction has no fixed point except the flat extreme, so "passes every check" and "reads well" are not the same state, and the gate is structurally unable to detect the difference.

## Scope Of The Problem

The defect lives in the shared writing contract and its blocking validators: the paragraph-rhythm rule and the humanizer-contract rule set, together with the pass/severity wiring that makes the flatness-catching heuristic non-blocking. Every unit writer that composes under that contract inherits the gradient. The project homepage that exposed it is the symptom surface, not the scope; remediating that one page is explicitly out of scope for this issue.

## Recommended Direction

Restore symmetry to the gradient rather than removing the safety rules. Candidate levers, to be weighed in planning (not settled here):

- Promote flatness detection to a blocking-capable rule with a seeded threshold, so monotone/over-literal prose can fail the phase the way over-promotional prose already does — the most direct fix, because it adds the missing floor without touching the existing ceilings.
- Rebalance the paragraph cap so rhythmic variation is permitted: allow a bounded share of longer sentences/paragraphs rather than forbidding all but one long sentence per paragraph, so the enforced rule stops contradicting the "vary your rhythm" guidance.
- Add a reconciliation carve-out (parallel to the existing SEO/humanizer reconciliation) that resolves the conflict between voice/rhythm richness and the tone-density rules explicitly, instead of letting the blocking side always win by default.

The end state: a writer can produce expressive, safe copy that passes the gate, and copy that is too literal can fail it.

## Acceptance Criteria

- The gate can fail a deliverable for being too flat / too monotone / too literal, using the same blocking machinery that governs the other tone rules.
- The enforced paragraph and tone rules no longer categorically forbid the rhythmic variation the framework's own authoring guidance prescribes; guidance and enforcement agree in direction.
- Safety-critical constraints (unqualified-outcome, unsourced-credential, chatbot-artifact, knowledge-cutoff) remain fully enforced and unchanged in severity.
- An operator can obtain expressive copy through normal voice/business inputs without editing shared framework rule files.
- The change is contract-level and inherited by every unit writer, not a per-page patch.

## Constraints And Exclusions

- Do not weaken or remove the safety and de-AI-ification rules that exist for regulated content; the goal is symmetry, not deregulation.
- Do not fix the exposing homepage (or any single page) as part of this issue; local content remediation is out of scope.
- This issue is separate from the matcher-precision defect (correct prose reported as violations); do not merge the two, since the root causes differ (asymmetric-but-correct enforcement here versus false matches there).
- Do not introduce a subjective "quality score" that blocks on taste; any new floor must be a defined, seeded, reproducible check consistent with the existing rule model.

## Sanitized Evidence Summary

During authored-content generation, every phase-blocking writing rule constrained prose in the same direction — shorter, plainer, less persuasive, less punctuated — while the only check capable of registering the opposite failure (flat, monotone, over-literal voice) was wired as an advisory, non-blocking heuristic in a later pass. The framework's own authoring guidance instructed the writer to vary rhythm with longer sentences, yet the blocking paragraph rule permitted at most one long sentence per paragraph, so compliant output could not satisfy the guidance. A human editor flagged the resulting copy as too literal; the gate reported it as clean. The disagreement is structural: the contract has a ceiling on expressiveness and no enforced floor.

## Grounding Anchors

- issues/config.yaml
- .claude/hooks/validation/validate-paragraph-rhythm.ts
- .claude/skills/_shared/libraries/humanizer-contract/INDEX.md
- .claude/skills/_shared/libraries/humanizer-contract/heuristics/voice-and-rhythm.md
- .claude/skills/_shared/libraries/humanizer-contract/rules/promotional-tone.md
- .claude/skills/_shared/libraries/humanizer-contract/rules/formulaic-sentences.md
- .claude/skills/_shared/libraries/humanizer-contract/SKILL.md
- .claude/skills/write-content/SKILL.md

## Doc/Code Tensions

- The humanizer-contract authoring guidance (`humanizer-contract/SKILL.md`) instructs writers to "vary your rhythm — short punchy sentences, then longer ones that take their time," but the enforced paragraph-rhythm validator (`validate-paragraph-rhythm.ts`, THRESHOLDS: 45 words / 3 sentences / max one 21+-word sentence per paragraph) forbids the longer-sentence half of that guidance. Guidance and blocking enforcement diverge; enforcement is authoritative because it blocks the phase.
- The humanizer-contract INDEX classifies `voice-and-rhythm` — the only rule addressing voice flatness — as `advisory / pass 2`, while `promotional-tone`, `hedging`, `formulaic-sentences`, and `em-dash` are `density-capped` with `blocks_phase: true`. The contract names a voice-quality concern but denies it any blocking authority, so the stated concern cannot be enforced against too-flat output.
