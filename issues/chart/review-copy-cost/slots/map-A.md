# Map A: review-copy-cost (#729)

Written blind before B and C returned, 2026-11-19.

## Live state on main (7556d9d9b)

- Review pin is Opus 5.5 medium: write-review-copy/SKILL.md:7-8; oracle basis `operator-2026-10-07` / `writer-model Q2-2a` at contracts-verify.ts:463, and :496.
- The pin's operator rule is client-voice-writing/forks/writer-model.md:25 (Q2-2a): the pin is the cheapest that catches planted defects (unsupported claim, source-context error, repeated sibling passage, approved-text conflict) without damaging clean or approved text, picked from one planted-error test across Opus medium, Opus high and Sonnet medium; packet discarded, never a repo test.
- Review hunts cross-page repeats by reading siblings in batches of 8 with carry-forward: SKILL.md Step 4 (lines 119-129); website lane steps 1-5 (subroutines/lanes/website.md). One Edit per message is not stated; nothing says to batch edits per page.
- No repeat check in writing verify: check-writing-pages.ts has no `repeat` match.
- writer-brief §4 is two lines; §7 has no link-table rule (writer-brief.md:23-48).
- package.json: `framework:verify:fast` and the three un-isolated scripts are absent on main; that consumer hunk is stale.
- agent-ledger.test.ts:101 factNames unsorted; recorded only in design-lane-runs Off route (tmpfs readdir order).
- validateV2SkillPins (test-satellite-network-blueprint.ts:467) hard-codes write-review-copy `claude-opus-5-5|medium` (:463); skill-effort-pins.test.ts:103 "live pins match the effort oracle"; website-rewrite.test.ts:139 and client-voice-spine.test.ts:1875 check recorded review sessions against the live pin.
- Recorded write-review-copy runs exist: client-voice-spine.test.ts:1859 (per lane, planted stage-4 copy) and website-rewrite.test.ts. A change to SKILL.md Step 4 or the website lane changes the review's model-facing input (signpost 4a: re-record under a grant).

## Related owners

- writer-follows-spec (waiting on paid proof): leaf draft writers-write-full-unique-pages owns writer-brief §4 town-page rule, §5, §7 names rule, and website review lane claim lines; its criterion 3 makes town-page uniqueness the reviewing seat's verdict with a shared-sentence count as evidence only.
- fable-design-pins (#734, handed): owns contracts-verify.ts ExpectedModel/EFFORT_ORACLE edits, skill-effort-pins.test.ts slot count, recorded-pin pattern in declared-surfaces and media-intake-spine tests.

## Outcomes (one leaf each, signpost 5a)

1. Review spends no reading on cross-page repeats: a script lists repeated-passage candidates; the website review gets the list as evidence and decides each, without reading siblings. Model-facing (SKILL.md Step 4, website lane) plus deterministic script.
2. Review edits a page once: review the whole page, send all its fixes in one message. Model-facing (SKILL.md Step 4). Same stage as 1; merge with 1 unless separately checkable.
3. Review edits do not void writer outcomes after a rewind (obs 1). Deterministic. Location pending lookup.
4. Review leaves no orphaned background work (obs 2). Possibly owned elsewhere. Pending lookup.
5. Pin moves to the cheapest passing model by the Q2-2a planted-error test, run on the new process. Paid; waits on grant N1; blocked by 1-2.
6. Link-table rows do not repeat one line per link (obs 4). writer-brief §7, owned by writers-write-full-unique-pages' surfaces.
7. Re-record the recorded website review run after 1-2 change its input. Paid; N1.

## Forks

F1 Who decides a cross-page repeat once the review stops reading siblings?
- a (A pick) script computes candidates (12+ words, 5-word-run overlap) as evidence; the review model decides each and fixes per page; no gate. Reason: standing-design script line and signpost 3a; obs 5 shows the gate failure (reworded credential lines re-flagged). Cost: the review still spends edits on repeats, but no sibling reading.
- b consumer M1 gate in content-writing-verify driving write-batch repair. Rejected: a similarity threshold decides with no operator words for this outcome (the seed line is the reporter's account of the consumer operator's run choices, no decision section); obs 5 loop.
- c evidence to the write-batch repair writer. Rejected: nothing triggers repair without a gate.

F2 Pin: a (A pick) keep Opus medium now, separate paid leaf runs Q2-2a test on the new process and pins the cheapest passing; b switch to Sonnet high now on the consumer run (contradicts Q2-2a's rule; reviewed pre-cleaned pages, per seed caveat); c keep Opus, no test.

F3 Pin-test removals (signpost 7a): the pin leaf edits only what its pin change breaks, deleting a test only when it names the test that still catches the bug (contracts:verify collectEffortOracleFindings); blocked by fable-design-pins (shared files). Recorded-pin tests follow #734's pattern.

F4 Obs 4 and the §4 credential-line rule: hand to writers-write-full-unique-pages (same surfaces, same verdict model) vs own leaf here. A leans: record as covered by that chart's leaf; not needed for this chart's handoff, so no wait.

## Pitfalls

- Re-record cost: 1-2 change model input; split the re-record from the text change (4a) so a refused grant parks only it.
- Two leaves editing SKILL.md Step 4 → merge 1 and 2.
- Candidate thresholds become a hidden gate if any script fails on them: the script exits 0 and only writes evidence.
- Recorded review fixtures check the live pin; any pin change breaks them unless they move to the recorded-pin pattern (#734).

## Off route candidates

#688 (closed upstream); package.json drift (stale on main); agent-ledger sort (recorded only elsewhere); consultant points not applied (abbreviation splitting, 3-word runs, heading repeats) unless F1 needs them.
