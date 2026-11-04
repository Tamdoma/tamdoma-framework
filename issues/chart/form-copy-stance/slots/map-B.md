# Territory map B: form-copy-stance

Independent map. Read date for every evidence item: 2026-11-04. No other seat's map read.
Paths below are repository-relative. WSC = `.claude/skills/write-satellite-content`; DSH = `.claude/skills/design-satellite-homepage`.

## Material forks

1. D1: What replaces the delivery fact? O1 remove `contact_form_fact` from new briefs and writer inputs, retain only that the rendered page has a form and forbid claims about sending, storage, delivery or replies in either direction. O2 shorten the field to “a form exists.” O3 retain non-delivery as hidden guidance.
   Pick O1. Reader copy needs no transport fact. Cost: producer and instruction tests change. O2 keeps an unnecessary shared input and can become stock copy. O3 preserves the demonstrated prompt leak. O1 can regress #440 if the no-form prohibition disappears, so keep it explicit.
2. D2: Which authored surfaces? O1 contact and thank-you bodies, headings and meta descriptions, plus design template text in create and repair. O2 writer-only. O3 add a review judge or phrase scanner.
   Pick O1 under signpost 3a. Cost: align both page-kind instructions and both design paths. O2 leaves independently authored template disclaimers. O3 adds cost, can reject useful topic text and misses paraphrases. O1 must avoid prescribing replacement headings or openings, which would create another network-wide pattern.
3. D3: Does neutral copy authorize delivery work? O1 preserve the exact existing form/profile/no-action contract. O2 connect an endpoint or remove/disable the form.
   Pick O1. Cost: the accepted unconnected-form limitation remains. O2 changes the operator's contract, introduces delivery/configuration work, and exceeds #549. Neutral copy must never imply receipt or an expected response.
4. D4: What happens to older inputs? O1 stop consumption of the obsolete field in instructions and new production, while preserving historical schema acceptance where frozen replays require it. O2 delete its schema property and rewrite recorded briefs. O3 migrate client networks.
   Pick O1, subject to tracing validators. Cost: an optional legacy property may remain accepted. O2 can break frozen provenance and violates 5a if recordings change. O3 violates the client `.spec` boundary. Existing repair briefs can copy old fields, so generation-only tests are insufficient.
5. D5: What constitutes proof? O1 exercise actual prepared briefs and injected create/repair contexts, preserve form-gate proofs, then assess available generated artifacts. O2 assert exact new instruction sentences. O3 launch paid generation immediately.
   Pick O1. Cost: locate reusable recordings and separate contract evidence from output evidence. O2 freezes prose without proving behavior. O3 spends money before testing reusable evidence and requires the bounded grant in 5a. A replay of old output proves plumbing, not how a model will respond to changed guidance.

## Practitioner questions and pitfalls

- Q1: Does the instruction reach meta generation as well as the body? `write-satellite-batch` writes `meta_description` into the evidence draft separately. State the scope explicitly rather than saying only “the body.”
- Q2: Can repair restore the fact? `verify-network.ts::repairBrief` spreads an existing prep brief. Exercise a historical brief carrying the field without rewriting that historical file. Decide whether instruction non-consumption suffices or the repair projection must omit it.
- Q3: Does design repair preserve an existing disclaimer because `repair.reasons` does not mention it? Cover create and a repair explicitly targeting this defect, while preserving fields, order, required states, links and no-action behavior.
- Q4: Can an ordinary acknowledgment imply success? Judge meaning in context, including headings and metadata. Avoid a stock replacement such as a mandatory “end of the contact path” opening.
- Q5: Do tests enforce the retired contract? `prepare-briefs`, `contact-no-reply`, `direction-instructions` and `reader-focused-copy` tests currently require the field or wording. Change only assertions affected by this contract. Do not weaken vendor/privacy, links, no-form or false-receipt protections.
- Q6: Why did reviews pass? Content verify emphasizes repeated framing and drafting narration. Rendered P1 emphasizes function and measured defects. Passing either is not evidence that delivery semantics were judged. Fix producers first, as locked, without inventing a new lane.
- A1: External operations required by the recommended fix: none. Local prep, injection, assembly and tests suffice for contract proof. No endpoint call, email, deploy or client network edit is part of this map. Any later external operation needs its actual proof call before handoff.

## Evidence and tier

- E1 [operator, reported through intake]: `issues/chart/form-copy-stance/INTAKE.md`, Observation / Expected behavior / Workaround. Reports all ten contact pages, eight thank-you pages and eighteen meta descriptions affected. Built network artifacts were not independently inspected here.
- E2 [operator, recorded decision]: `issues/closed/satellite-design-lane/contact-form-fact/design.md`, B-contact: contact-method. Operator asked for normal forms with no action pending per-build connection. The recorded accepted cost is loss of messages before connection.
- E3 [operator-session signpost, A autopilot interpretation]: `issues/chart/form-copy-stance/forks/signposts.md`, Taken. 3a removes producer formulas and rejects a new judge. 5a excludes client `.spec`, frozen bundles/fixtures and ungranted paid launches. These are not verbatim operator decisions.
- E4 [better-than-training, inspected code]: `WSC/scripts/prepare-briefs.ts::briefJson` emits the non-delivery string only for contact. `WSC/data/page-brief.schema.json::properties.contact_form_fact` accepts an optional nonempty string.
- E5 [better-than-training, inspected instructions]: `WSC/subroutines/targeted/page-kind-contact.md`, LLM Template / Validation, consumes the fact and repeats it. `page-kind-thank_you.md`, Validation, says “claims no delivery,” which can be read as a required denial rather than an omission.
- E6 [better-than-training, inspected instructions]: `DSH/subroutines/units/site-design.md`, The rules / Reading inputs / Output contract, requires the drawn form with no action and reads page bodies. No explicit neutral-copy rule appears there. `DSH/subroutines/repairs/site-design-repair.md`, Repair, follows the create contract but steers edits through repair reasons.
- E7 [better-than-training, inspected code]: `WSC/scripts/verify-network.ts::repairBrief` copies a saved prep brief when present. `checkPage` checks metadata presence, evidence, links and claims, but has no contact transport-neutrality check.
- E8 [better-than-training, inspected instructions]: `WSC/subroutines/phases/verify.md`, 2. Judge, handles reader focus and repeated framing. `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, Step 2, supplies P1 function checks without an explicit transport-copy rule.
- E9 [better-than-training, inspected routing]: `.claude/skills/test-rendered-satellite-batch/SKILL.md`, Work and batch routing, dispatches that rendered review. `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`, Process, checks review freshness and measured-failure coverage rather than independently rejudging prose.
- E10 [better-than-training, inspected history]: commits `14a7956883` and `560e8ebc04` introduced the field/instruction and their tests on 2026-10-27. `issues/closed/satellite-design-lane/contact-form-fact/brief.md`, Why, explicitly ties the fix to #440's no-form contradiction.
- E11 [better-than-training, inspected tests/history]: `WSC/test/prepare-briefs.test.ts`, contact-field test; `contact-no-reply.test.ts`, form-fact rule; `direction-instructions.test.ts`, contact requirements; `reader-focused-copy.test.ts`, thank-you instruction assertion. Commit `5c4ada3af8` also adds the field to `.claude/hooks/tests/client-voice-spine-adaptations.test.ts::TRANSFORMS`, exposing the frozen replay compatibility trap.
- E12 [practitioner/model-knowledge, inference]: removing an irrelevant generation input reduces the opportunity to repeat it. This predicts improvement but does not prove fresh generated pages satisfy the requested stance.

## Fog

- F1: The precise reviewer reasoning behind the reported passes is unavailable. Only the current contracts were inspected, not those review transcripts or the affected site's captures.
- F2: Whether a recorded create-and-repair run can demonstrate every behavioral criterion without a paid launch remains unestablished. No tests or model launches were run for this map.
- F3: The full set of historical brief validators and fixture consumers was not traced. Removing the schema property requires that trace before deciding it is safe under 5a.

Recommendation: remove the transport fact at its producers, enforce omission in both directions across authored surfaces, and preserve the existing form contract without adding a judge.
