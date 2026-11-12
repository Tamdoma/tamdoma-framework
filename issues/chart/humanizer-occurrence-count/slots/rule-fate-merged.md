# Merged notes: rule-fate

Merged by A on 2026-11-11 from slots/rule-fate-A.md and slots/rule-fate-B.md. Tags name the slots that hold each line. V is `.claude/skills/_shared/libraries/humanizer-validator/`, C is `.claude/skills/_shared/libraries/humanizer-contract/`, K is `.claude/skills/cast-draft-changelog/`, AUD is `.claude/skills/test-audit-backlink-portfolio/`. Both questions change what blocks. Every pick below is a recommendation to the operator.

## Q1 options

- 1a retire the em-dash rule (A,B recommend). Reason: it fails the keep test. A dash count cannot show a defect a reader would notice, the contract's own caveat says no single rule decides, and on short text the block refuses one dash although the rule says dashes are not banned. No block on a real changelog is on record. Cost: eighteen holders change across four areas (B F48 H1 to H18, A's list agrees where it overlaps), and the text a recorded model session reads changes, so one fresh paid capture is needed to claim today's model behavior (A,B).
- 1b keep and repair for this rule only (A,B reject). Small and free. Needs a second counting behavior in the runner: one `em-dash` branch in `matchesForParagraph` (B F53; A agrees). Strengthens a rule that has not earned its block. Proof pair: 300 neutral words with two dashes pass and three fail, so only the paragraph cap decides (B; A's 200-word pair would also trip density and is dropped).
- 1c shared repair for seven rules (A,B reject). 35 saved files would newly fail `formatting-tells` on valid bold labels (B probe). None is validated by this script today.
- 1d leave it for framework-check-review (A,B reject as first choice). Free now. #595 stays open and the wrong count stays. A: it is the cheaper total path if the operator already means to drop the whole validator, since the same holders are not touched twice. B: an honest deferment if the operator declines retirement and the fresh proof.

## Q2 options

- 2a the other eight rules go to framework-check-review as a named candidate with this chart's evidence (A,B recommend). The candidate names the eight rules, the one script caller, the separate audit path, the 35-file probe, the empty block message and what a whole removal would stop catching (assistant phrases in a changelog) (B R10, R11; A).
- 2b decide all of it here (A,B reject as default). Widens a handed chart beyond its intake. A: cheaper in total if the operator wants the validator gone.

## Evidence

- operator · signposts Taken and agent-latitude check-retirement Taken, read 2026-11-11 · the keep test and the operator's decision on each change to what blocks (A,B).
- better-than-training · V `scripts/lib/rule-runner.ts` `matchesForParagraph`, `runPatternRule`, read and run 2026-11-11 · one match per present pattern, short text fails on one match (A,B).
- better-than-training · B F48, local source inspection 2026-11-11 · holders under 1a. Delete: V `kit/rules/em-dash.yaml`, V `kit/fixtures/known-pass/em-dash/` and `known-fail/em-dash/`, C `rules/em-dash.md`, C `exceptions.md`, AUD fixtures `02-team-em-dash-density/` and `03-client-em-dash-density/`. Edit: V `INDEX.md`, V `scripts/verify-rule-consistency.ts` (id list and the drift cases move to a rule that stays), the three V drift fixtures, V `scripts/collect-all.test.ts`, C `INDEX.md`, C `rules/formatting-tells.md` (dead fixture references), K `scripts/humanizer-wrapper.ts` (id list), AUD `subroutines/validation/anti-ai-smell.md`, AUD `scripts/verify-validation-fixtures.py` (required set and its own dash loop), AUD `kit/fixtures/validation/INDEX.md` (B; A's shorter list agrees, A's fact agent confirmed the consistency script and the Python required set).
- better-than-training · B F49, isolated free probe 2026-11-11 · a partial retirement turns the consistency script or the Python checker red, a complete one keeps the retained V fixtures, the consistency script, both collect-all tests and the Python fixtures green (B).
- better-than-training · B F50 and F51, transcript and replay source inspection 2026-11-11 · seven committed sessions read the contract index, the em-dash rule file and `anti-ai-smell.md`. The replay tests compare saved report bytes and saved verdicts and never the instruction bytes, so no test turns red and no test proves today's model behavior (B). A read the capture script header and `meta.json` of `pass-two-review-notes`: one `claude -p` session, Sonnet at medium effort, no cost and no time limit on record (A).
- practitioner · Tricorder (ICSE 2015) and the SRE book (2017) as cited in check-retirement Taken 2.4, not re-read · blocking checks need near-zero false blocks, rarely exercised alerts are removed (A).
- better-than-training · B F54, confirmed by A with `git ls-files --eol` 2026-11-11 · in this checkout the two clean audit reports are CRLF in the working tree and LF in the index, so the completion replay fails here before any change. Not caused by this chart. Recorded only (A,B).

## Pitfalls and what removes each

- An id or a detector left behind: the leaf's done-criteria cover every holder, and the existing consistency script and Python checker fail on a partial removal (B F49) (A,B).
- The drift fixtures and collect-all tests lose their example rule: they move to a rule that stays (A,B).
- A green replay called fresh proof: one bounded capture with `capture-analysis-validation.ts` after the change, approved by the operator under N1. The seven older sessions stay as history and are not edited (B F52, R6; A).
- A paid call without approval: the capture is named in this round and at the handoff review, and the leaf carries its grant (A,B).
- The dash cap coming back as mandatory writer wording: no instruction telling writers to avoid dashes is added (B R8; A).
- Removing more than the one rule by accident: the other eight ids, their checks and the shared utilities stay (B R7; A).

## Where slots differ

1. C `SKILL.md` (a copy of the outside `blader/humanizer` skill). B edits it under 1a: the em-dash part of the description, its section 14 with the before and after example, and the claim in the full example (H12, R8). A leaves it: it is style advice, not a count and not a refusal, it is a mirrored copy with a recorded upstream commit, and the check-reduction carry says useful advice may stay as advice. A's reading: edit it only if a live step loads it as a mandatory instruction, which the coverage file lists as not the case (`humanizer | no_libraries`).
2. Script side only. A asked whether the operator may want a narrower 1a that removes only the script block (V, K) for free and leaves the audit agent's text. B holds that H1 to H18 go together (R4). A agrees for a full retirement and would name the narrow form only as the fallback if the operator declines the paid capture.
3. C `exceptions.md`. B deletes it, since its one section serves only the em-dash budget (H11). A had not listed it and agrees.

## Open questions

- Will the operator approve one bounded fresh capture for the changed audit instructions (B Q8)? No dollar figure is on record for it.
- Who carries the eight-rule candidate into framework-check-review (B Q9)? A: the door writes it into this chart's Off route and the autopilot record, as earlier charts of this session did, and the handover entry names it.
