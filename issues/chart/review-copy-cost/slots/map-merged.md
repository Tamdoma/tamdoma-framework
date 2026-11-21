# Merged map: review-copy-cost (#729)

A's merge of slots/map-A.md, map-B.md, map-C.md, 2026-11-19. Tags name the slots whose own map holds the line. The map returns stand as the blind fork notes for Q1-Q8 (each map gave pick, rejected options, evidence, pitfalls per fork); one rebuttal per peer follows this file.

## Settled facts on main (A,B,C)

- Review pin Opus 5.5 medium, oracle basis operator-2026-10-07 `writer-model Q2-2a` (contracts-verify.ts:463,496). Q2-2a's rule: the pin is the cheapest that catches planted defects without damaging clean or approved text, picked by one planted-error test (issues/chart/client-voice-writing/forks/writer-model.md:25) (A). capture-review.ts already has a `pin-test` case (capture-review.ts:114-118) (C).
- Review hunts cross-page repeats by reading siblings: SKILL.md Step 4, lanes/website.md steps 1-5 (A,B,C).
- No repeat check in check-writing-pages.ts (four checks, :10) (A,B,C). test-verify is a model skill (Opus medium) that turns script findings into repairs (content-writing-coverage.md, repairs mapping; repairs_with write-batch) (B; A checked).
- Obs 1 applies: outcome status rehashes declared artifacts (unit-outcomes.ts:234-245, 649-660, 749-756); advance-phase refuses non-current units; parallel.md:114 documents the stale record as expected (A Explore, B, C).
- Obs 2 applies: no pretool check enforces a skill's `tools:` line against Agent calls; recheck-completion's `shell-running` refusal worked (A Explore, B, C). Consumer transcript: 22 Agent calls, 17 background until-loops; host's blocked-sleep message suggested background until-loops (B, T:95).
- Obs 3 fixed (38d6fe113, effort-evidence.ts:292-297) (B,C).
- package.json hunks stale on main (A,B,C). Consumer lanes/website.md hunks for pest_town_facts, serving_office, county, "length is never a finding" belong to writers-write-full-unique-pages (#722) and place-pages; main's lanes/website.md has the 330a299bf reviews line the consumer base lacks (B,C).
- Pin-test duplicates: skill-effort-pins.test.ts:19-154 re-implements collectEffortOracleFindings and hand-copies lists (:107-143); validateV2SkillPins hand-copies pin lines (:461-465); client-voice-spine.test.ts:1770,1877,2013,2026,2468 and local-area-facts.test.ts:63 compare recordings with the live pin (B,C). contracts-verify.test.ts:232-274 covers the oracle (B,C).
- Recorded review sessions: client-voice-spine review/{website,landing,pitch,satellite}, website/rewrite (review session), local/recording s6-review, all at Opus medium (B). website-rewrite.test.ts r4/r5 (:421-459) assert the --units review removes a cross-page repeat planted from an untouched page (C). The website `repeated_passage` plant is cross-page across two page types (review-plants.ts:115-121) (B).
- agent-ledger factNames unsorted (:101); :210-211 compares two entries in order; flake seen in fable-design-pins readiness.yaml:22 (B,C).

## Q1 Who decides a cross-page repeat once the review stops reading siblings?

- a (B,C; A moves here) script lists candidates as evidence, never findings or exit-code changes; the content-writing-verify model decides each and its repairs send the writer to cut or fold (never reword) through the existing write-batch repair loop. Reason: standing-design script line, signpost 3a, seed Expected behavior ("found by a script and fixed by the writer"), fixes where the repeat is created; obs 5 loop goes because the model can pass a true credential line. Cost: verify re-record (paid, N1).
- b (A's first draft) evidence to the review model, which decides and edits. Reason: one re-record, works for --units rewrites too. Cost: review keeps spending edits on repeats; the writer never learns; more review edits void more outcomes (obs 1).
- c consumer gate (12 words, 5-word runs, half shared) in verify. Rejected (A,B,C): a similarity number decides with no operator words for this outcome (the seed's "Operator decisions" line is the reporter's account of the consumer's run, no decision section); obs 4 and 5 show the harm.
- Sub-question (C pitfall 3): the selected-page rewrite (parallel.md:101-114) runs a --units review and no verify. After a, rewrites lose their cross-page repeat check. Options: a1 the rewrite step runs the evidence script and content-writing-verify scoped to the selected units; a2 the --units review keeps deciding repeats from the same evidence list (two deciders); a3 accept no repeat check on rewrites and say so. A leans a1, open.
- Evidence scope (B P5, C pitfall 2/10): include table rows (catches obs 4), use the installed `sentence-splitter`, break at inline approved spans, guard malformed frontmatter, group candidates by passage. Thresholds are evidence tuning, no source needed.

## Q2 Reviewer pin

- a (A,C) keep Opus medium; a separate paid leaf runs the Q2-2a planted-error test (capture-review.ts pin-test with sonnet-5-5 high added) on the new process and pins the cheapest passing; blocked by the process leaf. Reason: the operator's own pin rule; seed caveat (Sonnet reviewed pre-cleaned pages, only the website lane). Cost: Sonnet saving waits on the grant.
- b (B) move to Sonnet high now with paired_check and pin-record.md. Reason: consumer evidence, $16 vs $33. Cost: overrides Q2-2a's test rule with a non-planted live run; landing, pitch, satellite unproven at Sonnet.
- Differ: B vs A,C.

## Q3 Pin-test duplicates

- a (B,C) delete the oracle-duplicating tests and hand-copied lists; recorded-session tests check each recording against its meta.json pin (the #734 pattern); keep the slot byte-identity test; blocked by fable-design-pins (shared skill-effort-pins.test.ts, signpost 7a). Batch judged under standing design's deletion line, naming contracts:verify as what still catches the bug.
- b (A's first draft) edit only what a pin move breaks. A moves to a: the lists break standing design's hand-copied-list line now, independent of any pin move.
- c (C option) also migrate website-rewrite.test.ts:33 and landing-writer-voice.test.ts:35 constants. Rejected (C): they already use recorded constants.

## Q4 Review edits and writer outcomes (obs 1)

- a (C, B as O1) record each page's pre-review sha256 in check-review-edit.ts `record`; on a passing website review completion, a new unit-outcomes write supersedes the record of each complete unit whose pre-review hash matched, so a rewind keeps reviewed pages complete while any other edit or spec drift still voids. Where: skill-completion.ts (C) vs review exit script (B). C rejects check-review-edit `check` writing (read-only contract, :8; fixture dirs in tests).
- b (B O2) off route, one parallel.md sentence; valid only if probe PR1 shows nothing but an operator rewind reaches the refusal.
- c relax revisionsMatch. Rejected (C): shared evaluator for four batch lanes.
- Pitfall (C 6): website-rewrite.test.ts c2 (:243-263) expects batch-lane create to emit review-edited units on the historical recording; verification-gates.ts:81-106 reads artifact_revision.

## Q5 Fan-out and orphan loops (obs 2)

- a (B,C) pretool refuses an Agent launch from a dispatched skill child whose declared tools do not list Agent. Literal contract, one right answer, all skills. Probe PR2: can pretool tell which skill a child runs; which skills call Agent undeclared today.
- C adds: refuse `run_in_background` Bash in write-review-copy, and a prompt line forbidding fan-out. A leans against both: the loops waited on the agents, so no agents removes them; a per-skill bash ban is a special case.
- b prompt line only. Rejected (B,C): the skill already omitted Agent and it still fanned out.

## Q6 Where the per-page batched-edit line sits, and which recordings re-record

- a (B) lanes/website.md only; re-record review/website; probe PR3 whether website/rewrite and local/recording can re-record one session.
- b (C) SKILL.md Step 4, all lanes; re-record all four lanes.
- The website plant (review-plants.ts:115-121) becomes a within-page repeat before the re-record (B P1).

## Q7 Obs 4 link-table line and the writer-brief §4/§7 lines

- a (B; A agrees) no writer-brief text here: §4/§7 are owned by the waiting writers-write-full-unique-pages leaf; obs 4 is caught by Q1's evidence when table rows are included; the brief-side cause (wireframe asks "one line each") is recorded for wireframe-brief-control.
- b (C) add the link-table rule to writer-brief §7 in the verify leaf. Cost: edits a file the waiting #722 leaf owns; "even when a brief asks" tells the writer to override its spec, against #721 (B).

## Q8 agent-ledger factNames order

- a (C) own one-line leaf here. b (B) hand to test-run-fixes or drop. c (A) recorded only. Differ.

## Proposed leaves (draft)

Deterministic, no paid run: pin-test duplicates (Q3, blocked by fable-design-pins); repeat evidence script (Q1); review keeps writer outcomes (Q4); undeclared Agent refusal (Q5); factNames order if Q8a.
Paid under N1 (wait for grant approval): verify decides repeats + verify re-record (Q1, blocked by evidence script); website review process + review re-record (Q6, blocked by verify leaf); pin planted-error test (Q2, blocked by process leaf and pin-test leaf).

## Points where slots differ

Q1 sub-question (rewrites); Q2 (B vs A,C); Q4 hook location; Q5 C's extra layers; Q6 (B vs C); Q8.
