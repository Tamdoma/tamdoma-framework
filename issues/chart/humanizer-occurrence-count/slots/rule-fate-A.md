# Fork notes A: rule-fate

Written by A on 2026-11-11 before reading slots/rule-fate-B.md. Both questions change what blocks, so the picks are recommendations to the operator.

## Q1 pick: 1a, retire the em-dash rule

- Reason. The rule fails the keep test. Outcome it claims to prevent: text that reads machine-written because of dash runs. Valid variation it claims to accept: a few dashes. On short text it accepts none: a 21-word changelog with one em dash is refused today, against its own text "Do not ban em dashes outright". The contract's caveat says no single rule decides on its own, and the script lets this one rule block alone. No block on a real changelog is on record. Signpost: a rule that does not earn its place is deleted with its check and its instruction text.
- Cost. About twelve holders change across four areas (list under Evidence). The backlink audit's instruction file `anti-ai-smell.md` and the contract index are read by a recorded model session, so the recording `pass-two-review-notes` becomes stale by the recorded-output rule and needs one fresh capture (`capture-analysis-validation.ts`, one `claude -p` session on Sonnet at medium effort). No dollar figure is on record for it. It needs a grant inside N1.
- What still catches the defect afterwards: nothing counts dashes. In the audit the advisory second pass and the operator's report review still judge prose. In the changelog nothing does, and that is accepted: a dash count never judged readability.

## Q1 rejected

- 1b keep and repair for this rule only. Small and free: one count in the runner plus a fixture pair at the cap edge. Rejected because it strengthens a rule that fails the keep test, and the repaired rule refuses more valid text. It also needs either a per-rule switch in the runner (a second counting mode) or the shared repair of 1c.
- 1c shared repair for all seven counted rules. One line. Rejected: B's probe shows 35 saved files would newly fail `formatting-tells` on valid bold labels, and substring matching makes every stricter count refuse more valid text.
- 1d leave it for framework-check-review. Free now. Rejected as first choice because both maps are done and the evidence is fresh, and the operator must decide either way. It is the right pick when the operator already means to drop the whole validator there, because it avoids touching the same twelve holders twice.

## Q2 pick: 2a, the other eight rules go to framework-check-review

- Reason. The intake is #595, the em-dash count. Under autopilot work the handed chart does not need is recorded only, and framework-check-review is on the handed list for exactly this question. This chart's evidence travels with it: the shared counting fault, the substring hits, B's 35-file probe, the empty block message.
- Cost. The six other counted rules keep a count known to be wrong until that chart runs. The fault under-counts, so it lets text through. It blocks nothing new.

## Q2 rejected

- 2b decide all of it here. One operator reply would settle the validator. Rejected as A's default because it widens a handed chart beyond its intake, which is the operator's to do. A notes plainly that it is the cheaper total path if the operator wants the validator gone: one leaf and one fresh capture instead of two.

## Evidence

- operator · signposts Taken 2026-11-11 and agent-latitude check-retirement Taken 2026-10-16, read 2026-11-11 · the keep test and the operator's decision on every change to what blocks · made Q1 an operator question.
- better-than-training · `humanizer-validator/scripts/lib/rule-runner.ts` `matchesForParagraph`, `runPatternRule`, read and run 2026-11-11 · one match per pattern present, short text fails on one match · basis for the keep-test finding.
- better-than-training · `humanizer-contract/caveat.md` and `rules/em-dash.md`, read 2026-11-11 · "No single rule in this contract is dispositive on its own" and "Do not ban em dashes outright" · the rule's own sources argue against a lone blocking count.
- better-than-training · fact agent report 2026-11-11, spot-checked by A where a decision rests on it · holders of the id `em-dash`: V `kit/rules/em-dash.yaml`, V `INDEX.md`, V `kit/fixtures/known-pass/em-dash`, `known-fail/em-dash`, the three drift fixtures (they use `em-dash.yaml` by name), V `scripts/verify-rule-consistency.ts` (`blockingRuleIds` and the drift cases), V `scripts/collect-all.test.ts` (uses `em-dash` and `hedging`), C `rules/em-dash.md`, C `INDEX.md`, K `scripts/humanizer-wrapper.ts` (id list), the audit's `subroutines/validation/anti-ai-smell.md` (table row and a note), the audit's `scripts/verify-validation-fixtures.py` (required set, and its own dash detector), the audit fixtures `02-team-em-dash-density` and `03-client-em-dash-density`, C `rules/formatting-tells.md` (names those fixtures).
- better-than-training · `test-audit-backlink-portfolio/kit/fixtures/recordings/pass-two-review-notes/meta.json` and `scripts/capture-analysis-validation.ts` header, read 2026-11-11 · the recorded session reads the validator subroutine docs, model Sonnet at medium effort, no cost recorded · 1a carries one paid capture.
- practitioner · Tricorder (ICSE 2015) and the SRE book (2017), as cited in check-retirement Taken 2.4, not re-read · build-breaking checks need near-zero false blocks, rarely exercised alerts are removed · supports retiring a block with no recorded true catch.
- Searches not run: no outside search for em-dash detection accuracy. The contract's bibliography already holds the sources its authors used, and the question here is the repo's own check.

## Pitfalls and what removes each

- An id left behind after retirement: the leaf's done-criteria name every holder above, and the existing consistency script fails on a mismatch between index, adapter and rule file.
- The drift fixtures and `collect-all.test.ts` lose their example rule: the leaf moves them to a rule that stays.
- A stale recording presented as proof: the leaf re-captures `pass-two-review-notes` under a grant, or the operator narrows 1a to the script side only.
- Paid call without approval: the capture is named to the operator in this round and again at the handoff review.

## Questions A would add

- For 1a, does the retirement reach the backlink audit's instruction text, or only the script that blocks the changelog? The first is the full retirement and costs one paid capture. The second is free and leaves the audit agent counting dashes by hand.
