# Provider marking (local route)

Opened 2026-11-16 by door t1xr from watch t1xw relay; operator words verified in t1xw transcript (ecd93fe8-...jsonl 20:28Z), verbatim:
- "o2, send it back to c-framework, tell it to chart it out on autopilot, and then tell it to send the nudge back to you. We won't stop the competition-read-skill, let it go, it's been too long. I just want to make sure it works."
- "in fact, I want you to change the testing, and redo it. This is not good."
- "But only for local businesses."
- Earlier (20:26Z): "Why is it searching for these things in tests again. Didn't we change what it will do (only search commercial types of queries)?"
O2 as relayed: tighten local provider marking in arch-research-keywords so only terms carrying a hiring word (exterminator, company, service, near me, and similar) count as provider-seeking; Buffalo rats would pick "rat exterminator" (20) over "pest control for rats" (50, Google shows the county health department first).

Mode: autopilot. Door decides with B, C, D (D weighted); operator-only items (paid calls beyond grants, grants) are asked.

## Facts
- Marking is model judgment in `.claude/skills/arch-research-keywords/subroutines/mapping/group-terms.md` (Local route bullet, example marks "ant control"). `check-groups.ts` checks only membership. Head rule `keyword-research.ts:657-658`: provider terms plus city phrase, highest volume first.
- Recorded Buffalo heads (`.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml`): bed bug control, pest and rodent control near me, carpenter ant control, wasp nest disposal, mouse pest control, "mosquito mosquito control", pest control for rats, exterminator and fleas, pest control for ticks in house, best backyard mosquito control, bald faced hornet nest removal, best exterminator for mice, among others. groups.yaml marks broad sets (bed-bugs: 38 terms incl. "bed bug heat treatment", "bed bug removal").
- National and e-commerce mark nothing (unchanged, recorded).
- competition-read-skill (implement, seat t1xv) reads one Google page per head term; its current Buffalo capture finishes on old terms (door decision, operator "let it go"); saved reads are reused when query and place are unchanged.
- keyword-intent-geo merged (main d35f2003ad). A defect in merged work goes in a new leaf.

## Questions
- Q1 Rule: what counts as provider-seeking on the local route, and where does the rule live (group-terms.md text and example only; plus a check; plus a settings word list)? Handle odd heads seen above (duplicated words, "best", "and fleas", "in house").
- Q2 Tests: what re-records (Buffalo keyword run: 1 model run, DataForSEO answers saved so about $0) and what proves the fix (a criterion that every Buffalo head carries a hiring word or is the city phrase? judged how, given function over form)?
- Q3 Leaves: new leaf in issues/open/ia-revamp; competition-read-skill amendment (blocked-by the new leaf for its final Buffalo capture; redo capture and tests on corrected heads); effect on ia-skill-revamp and serp-wireframing fixtures.
- Q4 Grants: model runs and DataForSEO for the re-record; Google loads for competition's redo (grants[1] 1200 loads).

## Maps (B, C, D) and door picks (autopilot, D weighted)
slots/provider-marking-{B,C,D}.md.
- PM1 Rule lives in group-terms.md text and example only; no settings word list and no word check in check-groups.ts (B, D; C wanted a word floor: rejected, a regex fails trade job names like "wasp removal" used in ia-spine.test.ts:905 and is pest-specific). A marked local term passes four model-judged tests (D): T1 names a provider of this trade, or "company", "service", "near me" (a trade's own job name counts with "service" or "near me"); T2 names the whole service, no subtype or wider trade; T3 no extra word (best, cheap, 24 hour, a place in the home or yard); T4 normal words in normal order, none repeated. Failing terms stay in the group with their volume. The example drops "ant control" and shows one rejected term per test, with non-pest examples (B).
- PM2 Tie order: localHeadTerm's last tie-break moves from text order to the model's provider-list order; the model lists provider terms best-first (C, D F2: text order picks "exterminators near me for rats" over "rat exterminator" at 20). Record phrase / no-city tie-breaks stay before it.
- PM3 City phrase fallback (`city_only`) stays as taken; a service with no passing term gets the city phrase (D F4). B's "judge the city phrase too" not taken: it reopens the taken no-service-skipped rule.
- PM4 Tests: re-record the Buffalo keyword run only (saved answers seeded, DataForSEO $0); national and e-commerce untouched, FX/README.md:41 gains the local-only exception (D). Proof is judged, not matched: check slot B records a verdict per Buffalo head against T1-T4, any fail goes back to text; unit case for PM2 tie order; the existing marked-or-city assertion stays (ia-spine.test.ts:846). No exact head list.
- PM5 Leaves: new leaf issues/open/ia-revamp/provider-marking. competition-read-skill: blocked-by provider-marking for its final Buffalo capture; its in-flight capture finishes (operator); the redo reads only heads whose query changed; old-term reads kept as superseded fixture; no grant change (at most 66 loads of 1200). ia-skill-revamp and serp-wireframing: no change (they record later on corrected heads).
- PM6 Grants (operator): provider-marking needs recorded keyword runs (bound 3, about $0.86 each) and a DataForSEO ceiling ($1.00, expected $0). Asked at handoff.
- PM7 (door, after draft findings F1, F2, R1, R2): tie order is volume, then no-city, then provider-list order; all-null fallback unchanged (F1). hubHead uses the same list-order tie-break, since its text-order tie has the same flaw (F2). competition-read-skill's blocked-by provider-marking goes in now: the running seat continues, and akrogon refuses its next dispatch until provider-marking merges, so it cannot finish on old heads (R1). `frozen` is per-leaf state, so no cross-leaf freeze applies (R2).

## Capture 16 findings (t1xv, 2026-11-16; competition-read-skill implementation/report.md 'Capture 16 findings', commit 9432979395)
Door picks (autopilot):
- PM8 F1 fix taken: the page script prints a checksum of its own output and save-page recomputes it, refusing a mismatch (RAW_INVALID names the read). A retyped page cannot be saved as ok. Function check, not a format check.
- PM9 F2 fix taken: wait-next sleeps at most about 100 s per call and prints the wait plus the same command until the pause is done, so no call needs a Bash timeout above the 120 s default. Replaces the 600 s Bash timeout in the office-boundary rule; office_pause_seconds 240 stays.
- PM10 F3 option (a): after provider-marking merges and PM8/PM9 land, the final Buffalo capture re-reads all of Buffalo (66 loads; 929 left in grants[1]; no new grant). PM5's changed-query reuse is dropped. Option (b) not taken: it adds a reuse-match rule and a gap exception, more moving parts than one re-read.
