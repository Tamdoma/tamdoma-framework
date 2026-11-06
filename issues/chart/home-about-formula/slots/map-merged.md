# Merged map: home-about-formula (#542, #536 item 3)

Sources: A's own reading, slots/map-B.md, slots/map-C.md. Read 2026-11-04.

## Where the formula lives (A,B,C)

- `page-kind-home.md` Duties are an ordered move list (local opening on what the reader came for, summarize the core service set, who writes, local proof, a direct but modest next step, closing line). With 2-4 hubs this is the worry opening, area inventory and open-this-first close. (C) the 4-site fixture homes already carry it as headings; the shape predates #526.
- (B,C) `page-kind-about.md` Duties are the same kind of list (site_reason opening, topic_focus scope, research_method, values, geography, calm next step); "How each guide is made" is research_method rendered as a list.
- (B,C) `prep.md` writes every `reader_purpose` and `section_intents` in one session with no spread rule; `check-editorial-direction.ts` refuses only an equal normalized intent sequence. (C) fixture intents restate the duties.
- (B,C) `display-copy.md` reads the home body and identity, never `reader_purpose`; it prescribes no worry/topic/next-step move.
- (B,C) `network-plan.md` rule 4 requires ideas distinct as text only; (B, E6) `validateHomepageDirections` accepts paraphrases of the same about composition.
- (C) `cross-site-copy-rule.md` judge already names recurring opening framing and passed 10 of 10; under 3a it is not changed.
- (B,C) recordings replay byte copies; instruction text changes move no recording. (C) `client-voice-spine.test.ts` (a) needs `prepare-briefs.ts` on the frozen Summit seed to reproduce recorded briefs byte for byte; `page-brief.schema.json` `direction` is `additionalProperties: false`.

## Q1. What leaves the writer contract? (agree)

- O1a (A,B,C pick) delete the move duties from home and about; keep fidelity duties (identity only from `editorial_identity`, no self-describing opening, proper nouns, dilutor and client-link rules, disclaimer pointer); the section plan comes from `direction.section_intents`. O1b prose bans or "vary the wording" (rejected by B,C: paraphrase survives).
- (B Q2) the home who-writes paragraph (#526) is a product duty; keep or drop is part of this fork.
- (B Q3) `direction-instructions.test.ts` asserts the universal no-self-description opening ban.

## Q2. Where is variety decided once the duties go? (differ)

- O2a (C pick) a declared per-kind `shapes: {<kind>: {opens, closes}}` from short enumerated sets in `editorial-direction.json`, with the rule-6 spread (3+ sites: two values at least, none over two thirds) checked in `check-editorial-direction.ts`, spliced into the brief only when present so the frozen Summit seed reproduces. Cost: schema in two places, prep repair for existing 3+ networks; declared shape unverified in the body (C R2); a five-value set forces repeats (C R1).
- O2b (B pick) keep the schema; change `prep.md` guidance so `reader_purpose` states the publication's purpose without the "<Town> readers who want ... before they pay" sentence and intents are site-specific editorial moves, not the duties restated. Cost: no mechanical check on paraphrase (B); examples can become a new formula.
- O2c (C rejects) one prep session per site.

## Q3. #536 item 3 about idea formula (differ)

- O3a (C pick) per-kind idea becomes `{idea, arrangement}` with arrangement from a small set (one-column, two-column, grid, stepped, split) under the same spread rule, checked in `check-homepage-directions.ts`, passed by `design-prep.ts` as a declared spec key (not `layout:`, FORBIDDEN_TOKENS); no package check (same accepted limit as rule 5 nav). Precedent: network-spread lockup and pinning axes. Cost: rule text regeneration, hand-written chain directions fixture widened, every existing network repairs directions at next prep.
- O3b (B pick) network-plan guidance asks sibling `kinds.about` ideas to differ in composition derived from each site's coverage and material, plus the Q1 about duty removal; no enums, quotas or judge. (B) designers bind the whole body as `{{{body}}}`, so a repeated method-list body cannot be repaired by layout alone; body and layout both need freedom.
- (C) "one large sentence, single column" is a design move with no body cause.

## Q4. reader_purpose and display copy (agree on schema)

- (B,C) leave `reader_purpose` schema alone. (C) with Q1 the opening no longer derives from it. (B) prep guidance changes its wording.
- (B) display-copy unchanged; body change alone cannot prove the display outcome.

## Q5. Proof and existing networks (B; C agrees on no launch)

- O5a (B pick, C: no external operation) deliverable is the producer contract change proved by deterministic tests and unchanged replays; no rewrite of existing networks or frozen fixtures. O5b fresh generation under a grant to show variety (B: one run proves no future network).

## Where slots differ

- Q2 and Q3: C adds declared enumerated axes with a spread gate; B removes duties and changes guidance only.
