# Rebuttal B: satellite-sourced-names map-merged

Tiers: [ran] = command run this session, [read] = read on main, [inferred].
Paths are under `.claude/` unless they start with `issues/`.

## F2 excerpt names: I withdraw O3, and the O1/O2 safety argument is overstated

- B1 [inferred from ran] I drop `runEntries(excerpt)` alone. It adds only runs of two or more tokens, so a single-name brand never becomes an entry and "Both Juvederm" still flags. My own probe showed the same shape: "The American Academy" flagged from a sentence-initial word plus a name. Single tokens are needed. That leaves O1 (C) and O2 (A).
- B2 [inferred, read `skills/write-satellite-content/scripts/content-weaver-contract.ts` `unknownProperNouns`] The merge's line "'Invented Health Group' and 'Falls Clinic' fail" suggests O1 keeps the check tight. It does not. The scan erases each entry and flags what is left only if two capitalized tokens remain. Under O1 and O2 alike, any excerpt token plus one invented word passes: "Juvederm Institute", "Restylane Clinic". "Falls Clinic" fails under O1 only because "Falls" opened a sentence. The proof list should add one such case and state it passes, so the leaf does not claim a guard it lacks.
- B3 [inferred] So the sentence-initial skip buys no safety. Its only value is keeping the client-voice-spine briefs byte-identical (C's claim, Summit excerpt "Falls are ..."). I confirmed that excerpt sits in a recorded brief: `hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/walking-back-after-a-knee-injury.json` [ran grep]. I did not verify the byte-identity claim.
- B4 The skip has a cost the merge omits: a brand that opens an excerpt sentence ("Juvederm is a filler ...") is skipped as a plain Title-case sentence-initial word, so "Both Juvederm" flags again for that page. Internal-cap and marked tokens survive; plain ones do not.
- B5 Pick: O1 (C) if the leaf states its reason as "no re-record" and carries B2's and B4's cases in its tests. If the door prefers fewer rules over one avoided re-record, O2 (A) is the simpler code. Not O3.
- B6 Mark strip: O1 strips `®™℠` from excerpt entries only. A writer who copies "Juvederm®" from the excerpt then writes a token the stripped entry "Juvederm" still erases (the regex lookahead allows `®` after it), so entry-side stripping is enough. I withdraw my scan-side strip (M1).

## F3 schema enum: fact I dropped, C is right

- B7 [ran] `skills/arch-discover-providers/schemas/topic-facts.schema.json:88-95` holds a second copy of the kind list as a `page_kind` enum. My map said the constant plus two prose lines. The freeze would halt `TOPIC_FACTS_INVALID` on a comparison page without the enum edit. One home: the leaf should say whether the enum stays as a second copy or becomes `"type": "string"` with the constant as the one list. I pick dropping the enum, since `buildTopicFactsFile` already rejects any page outside the drawn topic pages (`skills/arch-discover-providers/scripts/topic-facts.ts:420`).

## #635 evidence: count

- B8 [ran] The merge says the fixture `citations.json` has "0/219" publishers. It has 0 of 260; `pool-observations.json` beside it has 219 of 219. C's point holds (`skills/arch-discover-providers/test/topic-facts.test.ts:93` copies the stale file). The count matters for the fixture repair: the file is not a build of those observations, so "regenerate" changes its length too, and with it `citations_sha256` for every test bound to it. Dropping the overwrite may be the smaller repair. Plan checks which.

## quickref clause: withdrawn

- B9 [read `skills/write-satellite-content/kit/quickref.md:35`] The line already names `proper_noun_allowlist` as an allowed source, and prep bakes excerpt names into that field, so the line stays true without an edit. Recordings under `hooks/tests/fixtures/context-delivery/recordings/` carry quickref text [ran grep], so an edit has a cost and no need. Agree with C.

## Template line (F3): still conditional

- B10 [read `skills/write-satellite-content/subroutines/targeted/page-kind-comparison.md`] I keep "change only if the proof page ignores facts", with one correction to my own reason. The merge records C's claim that no recording replays that file. I could not confirm it: the same `context-delivery` recordings matched a grep for `quickref\|page-kind-comparison` and I did not separate the two patterns. If C's claim holds the edit is free and I do not object to it. The duty line must not make topic facts mandatory in the table, because the template still requires a `ranking.order` provider table.
