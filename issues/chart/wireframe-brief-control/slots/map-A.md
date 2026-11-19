# Map A: wireframe-brief-control (2026-11-19, framework 1b553644e)

## Root cause (systemic)

Page-brief section text has three writers: the sidecar section `resolution_brief` (pool-stems model, stem-wide, sees route facts), each read's card `resolution_brief` and `required_topics` (topic-card model, sees only competitor digests, "Read nothing else", `arch-create-wireframe/subroutines/patterns/topic-card.md` Process), and operator overrides. Assembly copies card text verbatim into page briefs and lets the first live card's brief beat the sidecar's (`scripts/assemble-wireframes.ts` `pageSection`: `resolution_brief: liveCards[0]?.resolution_brief ?? section.resolution_brief`). So (1) competitor assertions reach the writer as required text (#712), written as "the first-sentence answer the page should give" (topic-card step 5, U4), and (2) a sidecar edit is dead wherever a live card exists (#713). The one stage that could check a claim against records (pool-stems) is not told to, and the stage that creates the text cannot see records.

Existing machinery that already fits: the lock rule (host an offered lock, or waive a not-offered one with `source_tier: client_fact` + `ref`, `kit/contracts.md` §Locks), the `client_fact` source kind whose ref the gate resolves (`<path under business>[#key]`: file exists, key non-empty, contracts §Source Tiers table; `verify-section-traceability.ts` `resolve`), the `service` tag plus `not_offered` ban (`wireframe-evidence.ts` `countTopics`, `offeredMatcher`), and `omission_waivers`. Buffalo's operator already used the waiver by hand: `_section-source-map/home.yaml` waives "Local family-owned Buffalo pest control" with "No client record backs this claim" (read 2026-11-19).

## Forks

Q1 (#712) Who decides a topic asserts a business fact, and how is "backed" recorded?
- 1a (pick) Claims follow the lock rule. topic-card marks a topic `claim: true` when its text asserts a fact about the business (ownership, years, pricing policy, discounts, a treatment or service it does); a card sub-point never asserts one (such a subject is its own topic). pool-stems reads the business records and either hosts a claim topic with its record (`claim_records: [{topic, ref}]` in the sidecar, ref = `<path under business>[#key]`) or waives it with a reason. Assembly writes a hosted claim topic's source as `{kind: client_fact, ref}` and halts `CLAIM_UNBACKED` on a hosted claim topic with no ref (same shape as `LOCK_UNHOSTED`). The existing `resolve` checks the ref. Who judges: topic-card model (is it a claim), pool-stems model (does this record back it), both recorded in files the stage already writes. Cost: one optional card key, one sidecar key, one assembly refusal.
- 1b pool-stems alone waives unbacked claim topics by instruction, no new key. Cheapest, but nothing marks a claim, a hosted claim keeps a competitor source, and claim sub-points inside a hosted topic still reach the writer.
- 1c a script matches claim words against records. Refused: a text match standing in for a model choice (standing-design model-choice line).
Signposts: 2a (fact written once where it is known), 3a (no new gate; the refusal sits where the brief is created).

Q2 (#713) How do sidecar and card briefs combine on a page brief?
- 2a (pick) The sidecar section brief is the page section's `resolution_brief` on every page; card briefs stay evidence for pool-stems and never reach page briefs; card `required_topics` still reach pages per read. Removes the precedence question, lands every targeted sidecar edit, closes the card-brief claim channel (U4) and makes U3 moot. Cost: per-read nuance of the brief is lost; per-page variety stays in required topics and in place-pages #709's own fix.
- 2b sidecar brief then every hosted card brief, concatenated. Keeps nuance; a stale card sentence (the `/ants` termite example) still reaches the writer beside the fix.
- 2c sidecar per-topic brief replacements. A second override channel, more files to keep in step.
`heading_directive` keeps its first-live-card pick (not in the report). apply-change stays sidecar-only.

Q3 (#714) none. Buildable as written: three callers already hold `pages` and `sidecars` (`assemble-wireframes.ts`, `check-prep.ts` via `readSidecars`, `verify-section-traceability.ts` `runGate`).

Q4 U1-U5. U1 recorded only (writer-follows-spec forks/claim-rule.md point 5). U2 (per-topic tier) is #710's R4, not needed here: recorded only. U3 moot under 2a. U4 lands in the #712 leaf (topic-card step 5: the brief names what the searcher needs answered, never an assertion about the business). U5 (host zero-page-1 topics) recorded only.

## Practitioner questions

- Does a record that marks a fact unverified (`business/info.md` family-owned) back it? Model's call under writer-brief § 5 (#722 leaf), recorded; no script reads verification words.
- Split stems: a sidecar per split stem, so 2a reaches "every page brief of that stem" per sidecar.

## Pitfalls

- P1 old cards without `claim`: optional key, absent means not a claim; recordings re-recorded per signposts 4a.
- P2 2a changes page-brief text for every recorded project: the stage 6 spine output is regenerated by running assembly; no writer recording chains from it (`hooks/tests/fixtures/ia-spine/stages.json` stage 9: "no model stage reruns").
- P3 #712 changes topic-card and pool-stems instructions, model-facing inputs of stage 6 recordings (`stages.json` stage 6, `scripts/capture-wireframes.ts`): a re-record is a paid launch, which this host's classifier denied for other captures tonight. The #712 leaf likely waits on that allowance; #713 and #714 are script-only.
- P4 place-pages #709/#710 edit the same `pageSection`: file overlap only, resolved at rebase.

## Proof

- #714: hand override sets at the three callers, red-first (`hooks/tests/ia-spine.test.ts` stage 6 override cases).
- #713: hand set, one sidecar brief and a live card topic: every page brief section carries the sidecar brief; a targeted sidecar change shows on every page brief.
- #712: hand cards and sidecar: a hosted claim with a ref gets a client_fact source the gate resolves; without one assembly halts `CLAIM_UNBACKED`; waived claim absent. The model's flags are read on the stage 6 re-record by the reviewing seat.

## Leaves

- override-keys-name-sidecar-sections (#714)
- page-briefs-take-the-stem-brief (#713)
- claims-need-a-record (#712), blocked-by page-briefs-take-the-stem-brief (relies on card briefs no longer reaching page briefs)
