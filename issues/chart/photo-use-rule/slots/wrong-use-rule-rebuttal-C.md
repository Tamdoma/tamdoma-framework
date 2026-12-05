# Rebuttal, slot C: wrong-use-rule (#1009)

## Q1 · How the rule names wrong use

- **Concede 1c -> 1a**: I drop 1c's parenthetical examples in favor of 1a (B's arm 3 wording). Keeping examples drawn from the three reported props risks Loop L2 and adds words without proven gain.
- **Disagree with treating B's arm 3 measurement as proof on the production judge**: Evidence lines 33–35 show arm 3 was run once per photo on Fable 5.2 only and never on Opus 5.5 medium (the production judge in `check-unit-outcome-proof.test.ts:48`). On Opus 5.5 under 1b, the judge false-failed the accepted needle (`grip`) and misread clip position on both clipboards. Cross-model transfer from a single Fable 5.2 run does not establish recall or false-positive rate on Opus 5.5; 1a is still the right wording over 1b because *"cannot have in the scene shown"* closes the *"still works"* excuse, but its live catch/false-positive rate on Opus 5.5 remains unproven.

## Q2 · What the judge views up close

- **Disagree with 2a (hold 2b)**:
  1. A's own Opus 5.5 capture (Evidence line 33) contradicts `"all three defects are visible in the whole image"` as sufficient for the production judge: Opus 5.5 misread the clipboard clip as `"at the far edge"` on the upside-down photo and `"faces her"` on the accepted photo, and false-failed the accepted needle on grip.
  2. All three #1009 photos happened to place the defective object inside a hand+face frame, so B's arm 3 vs arm 4 on those 3 photos cannot test scenes where a tool/object has no adjacent face or hand — including every `photo-generate.ts:65` photo (`"No visible face"`) and treatment tools on arms, legs, neck or torso. Adding *"each tool or object in use (whole object and where it meets a body or surface)"* to the existing crop sentence costs zero code/schema and closes that blind spot without waiting for another human-gate miss.

## Q3 · Producer side

none

## Q4 · Proof

- **Disagree with 4b (hold 4a)**:
  1. Dropping the expected-value assertion does not make 4b compliant with `standing-design.md` line 11: *"the reviewing seat reads it on a run the leaf makes anyway or a recording it already has, **a choice never buys a paid call by itself**, and the leaf states what stays unproven."* Launching fresh subagents solely to judge the three client photos buys paid calls for a model choice alone.
  2. Giving a fresh subagent only the rule and page titles (outside `rendered-satellite-review` / `photo-gate`, built HTML and sharp-crop mechanics) is a stand-in, which `standing-design.md` line 18 explicitly bars from counting as proof (*"Stand-ins run only in a separate diagnostic run that never counts as proof"*), and binds leaf review to fetching assets by commit/hash from the external client repo `MDConsultingNY/maintenance-bar`.
  3. Under 4a, the chart's evidence note should keep the Opus 5.5 gap explicit (arm 3 measured on Fable 5.2 only) so the leaf does not overclaim catch rate.
