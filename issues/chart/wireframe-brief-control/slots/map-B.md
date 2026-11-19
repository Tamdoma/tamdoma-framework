# Opening map, wireframe-brief-control, slot B

Read 2026-11-19 at framework HEAD 1b553644e. Paths under `.claude/skills/` unless they start with `E/`, `W/` or `business/`, which are Buffalo files under `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/` (E = evidence dir, W = wireframes dir, business = `shared/business/`), read 2026-11-19 by a Haiku agent, cited lines spot-checked from its excerpts only.

## Root causes

- RC1. Card text is the only competitor-written text that reaches the writer, and it travels by script with no owner in between. Assembly copies each live card topic, its `required_topics` sub-points and the first card's `resolution_brief` straight into the page brief (`arch-create-wireframe/scripts/assemble-wireframes.ts:144,152`). The finalize model can only host or waive a whole card topic (`subroutines/finalize/pool-stems.md:60`).
- RC2. Claims sit mostly below the level any control reaches. Buffalo: "years in business", "upfront pricing", "local ownership" are sub-points or brief text, not topic names (`E/cards/niagara-falls-new-york-united-states--pest-control.yaml:27-30`, `E/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml:37-41`). The hand fix waived the whole topic and lost "licensing and insurance" and "response time" with it (`W/_section-source-map/service-location.yaml:265-269`).
- RC3. The card contract asks for claims. `subroutines/patterns/topic-card.md` step 5 says the brief "opens with the first-sentence answer the page should give" (U4). Result: "Clients pick us for long hours, discreet service and verified follow-up" (`W/wireframes/briefs/service-location/rats.yaml:261`, copied from the rat card).
- RC4. A section has two brief authors and no rule between them. The sidecar brief is stem-wide and is the only text the targeted route may edit (`subroutines/targeted/apply-change.md` Domain Notes). The card brief wins wherever a card topic is live (`assemble-wireframes.ts:152`). 57 of 172 Buffalo sidecar sections host 2+ topics, and only the first card's brief lands (`W/wireframes/briefs/service-location/wasps.yaml:44-102`: 3 card topics, 1 brief).
- RC5. Record backing is judged by a model over prose. The 2026-11-18 run kept "15+ years of experience" as backed while `business/business/info.md:25,29` lists years claims as unverified and conflicting (`logs/architecture/arch-create-wireframe/2026-11-18-buffalo-wireframing-qa-fixes.md:261`). The only typed claim records are `facts/trust.yaml` keys `licences`, `insurance`, `guarantees`, `pricing_stance` (`admin-add-business-records/scripts/business-facts.ts:26-31`).
- RC6. The existing script check for "not offered" cannot fire for these topics. `not_offered` is true only when the card's `service` names no offering (`scripts/wireframe-evidence.ts:323`), and the card sets `service` to the page's own service. Buffalo: 0 of 495 rows `not_offered`, including "Bed bug heat treatment" (`E/counts.yaml:118-125`).
- RC7. Sidecars are rewritten by the finalize model on a rerun (`pool-stems.md` Step 2: "for every stem in route facts"), so any operator fix stored in a sidecar is lost at the next re-pool. Only `W/overrides.yaml` survives ("Do not copy operator overrides into sidecars", `pool-stems.md:76`).

## 1. Open forks

### F1 (#713). Who owns a section's `resolution_brief` on a page brief

- O1 (pick). One owner per section: page brief and stem brief take the operator's brief when `overrides.yaml` has one, else the sidecar brief. Card briefs are never copied to a brief. They stay in the card as input to the finalize model. Line 152 becomes `operator ?? section.resolution_brief`.
- O2. Sidecar brief first, plus every live card topic's brief carried on its subject (U3). Needs a new key on `SectionEntry` or on the first `required_topics` entry of each subject, through `_shared/libraries/wireframe/wireframe.ts:137-144`, `write-content/scripts/carry-wireframe-briefs.ts`, `write-content/subroutines/prep/extract-unit-specs.md:445` and the unit files.
- O3. Concatenate sidecar and card briefs into the one string. No shape change.
- Reason for O1: it removes the precedence rule instead of defining one, and it removes U3 and the delivery path of U4 with the same line. Under O2 and O3 an operator fix reaches the page but the conflicting card text stays beside it (W4: the `/ants` card brief "such as whether termites are treated too", INTAKE #713). 
- Cost of O1: the writer loses the read-specific resolve sentence. Read-specific coverage stays in the topic names and sub-points (13 on the wasps section). A stem that pools many pests in one section gets a generic brief. U3 is dropped, not built.

### F2 (#713). Where an operator-requested brief change is stored, and what the targeted route may edit

- O1 (pick). New `overrides.yaml` field `resolution_briefs: {<section id>: <text>}`, applied by assembly to every page brief and the stem brief of the stem and its split stems. `targeted/apply-change` writes this field for a change to what a section resolves, and keeps sidecar edits for structure (sections, order, hosting, waivers). It never writes `required_topics`, `prohibited_topics` or the section lists, which stay operator-hand-only.
- O2. Sidecar only, as today. Works after F1 O1 until the next finalize rerun, then the fix is gone (RC7) with no line printed.
- O3. Per-route override keys. Not needed for the decision ("every page brief of that stem") and it invites per-page hand tuning that place-pages solves by fields.
- Reason: the fix must survive a re-pool, and the file that survives already exists. Limiting the route to `resolution_briefs` matters because #722 T2 makes an operator topic count as a record (`issues/chart/writer-follows-spec/forks/seed-decision-722.md` T2). A model allowed to write `required_topics` could give invented text record status. A brief is never a record under T2, so the route cannot do that.
- Cost: `kit/contracts.md` §Overrides ("written by the operator by hand"), `apply-change.md` and `pool-stems.md:76` change wording. The new key needs the #714 `existing` check, so this leaf consumes #714's function.
- Consequence to record: facts in an operator brief are not records for the writer. A client fact goes into a business record or an operator `required_topics` entry, as Buffalo already does (`W/overrides.yaml:20-24`, "(services/bed-bugs.md)").

### F3 (#712). Which stage decides "this asserts a business fact" and "a record backs it"

- O1 (pick). Split the two decisions the way `service`/`not_offered` and locks/`lockOffered` already split them. The card model classifies. A script checks the record.
  - Card: new required key per topic, `business_facts: [{text, fact}]`, `fact` one of `licences | insurance | guarantees | pricing_stance | other`. Rule in `topic-card.md`: anything about the business itself (ownership, years, hours, prices, offers, guarantees, licences, which treatments it sells) goes only in `business_facts`, never in `topic`, `required_topics`, `heading_directive` or `resolution_brief`. Same edit removes "first-sentence answer" from step 5, the card shape and the validation line, and from `pool-stems.md` step 6 (U4).
  - Assembly: for a live topic, each `business_facts` item whose key is non-empty in `facts/trust.yaml` becomes `{topic: text, source: {kind: client_fact, ref: facts/trust.yaml#<key>}}`. Every other item is not emitted and prints `FACT_NO_RECORD <read> <topic> <fact> <text>`. The gate already resolves `client_fact` refs and fails a missing trust key (`scripts/verify-section-traceability.ts:128-130`).
- O2. Same card key as a boolean list with no kinds, never emitted. Cheaper by one mapping. Backed claims (Buffalo: 170 licence/insurance/guarantee entries on 89 briefs) stop being required, which contradicts "hosted only when a business record backs it".
- O3. The finalize model reads the records and waives. One sentence in `pool-stems.md`. It keeps RC2 (whole-topic waivers cannot remove a sub-point) and RC5 (model judgment over prose), which is the run that already produced the defect.
- O4. Writer only. Already landing as #722 T2. It does not meet "the writer never receives".
- Reason for O1: it puts the classification where the text is created and at the granularity where claims sit, and it makes the record check deterministic. No new gate (signpost 3a): the wrong state cannot be assembled.
- Cost: card shape change. Every existing card fails `WIREFRAME_INVALID ... rerun wireframing` (signpost 7a, no fallback). Buffalo re-cards 33 reads. The three recorded cases re-record (see PR3).

### F4 (#712). What "waived or prohibited" means in the files

- Pick: three states, each with one writer.
  - Not emitted (script): a `business_facts` item with no typed record. Trace is the `FACT_NO_RECORD` line in the log. No `prohibited_topics` entry.
  - Waived (finalize model): sidecar `omission_waivers`, whole card topic, unchanged.
  - Prohibited (script or operator): `prohibited_topics` with `not_offered`, `punished` or `operator`, unchanged. The operator bans a method the client does not sell (heat treatment) with `prohibited_topics`.
- Reason for no ban on a missing record: typed records are open-world. `info.md:18` records "Locally Owned and Managed" in prose. A ban on "local ownership" would stop the writer stating a fact a record backs. The writer rule is "Write nothing on `prohibited_topics`" (`write-content/subroutines/units/core-homepage.md:124`).
- Option rejected: new reason `no_record` in `prohibited_topics`. It bans true facts and adds a fourth enum value through `wireframe.ts:70,182`.

### F5 (#712). Scope of the `fact` list

- Pick: the four `trust.yaml` keys plus `other`, from one mapping shared by assembly and the gate (the gate's own `TRUST_KEYS` at `verify-section-traceability.ts:60` moves to `wireframe-scripts.ts`). Ownership, years, hours and discounts are `other` until a record has a typed key for them.
- Option: add typed keys (`ownership`, `established`, `hours`, `offers`) to `facts/trust.yaml` through `admin-add-business-records/scripts/build-trust-facts.ts` in this chart. Wider than the destination and it changes a record contract other skills read. Record it as fog and seed it if the `FACT_NO_RECORD` list shows operators adding the same overrides repeatedly.

### F6. U1-U5 from #722

- U1 (`word_ceiling`): recorded only. T1's approved text names the field (`seed-decision-722.md` T1). Nothing here changes it.
- U2 (stem tier stamped on each topic, `assemble-wireframes.ts:138`): recorded only. No consumer branches on `consensus` vs `rare` (grep 2026-11-19 over `write-content`, `write-review-copy`, `design-create-compositions`, `dev-build-astro`, `_shared`: shape mentions only). place-pages #710 lists it as not in scope too (`issues/chart/place-pages/forks/seed-decision-710.md:41`).
- U3 (carry every card brief): removed by F1 O1. If A takes F1 O2 instead, U3 lands in that leaf.
- U4 (first-sentence answer): lands in the #712 leaf (F3), both producers.
- U5 (hosting zero-winner topics): off route, seed it. Buffalo: 132 of 495 rows have `winners_with: 0`, about 125 hosted, and 455 of 495 rows are `inconclusive` (`E/counts.yaml`). That is an evidence-strength question (the floor in `data/wireframe-defaults.json`, the definition of `rare` in `kit/contracts.md` §Source Tiers), not a claim or operator-control question, and `wf-p1` fixed that counts ban nothing by themselves (`hooks/tests/ia-spine.test.ts:4213`).

### F7 (#714). Buildable as written

No finding against the lock. Line refs match HEAD (`assemble-wireframes.ts:79`, `check-prep.ts:16-17`, `verify-section-traceability.ts:237-238`, `kit/contracts.md:35,292`). One build fact: the prep-gate half of "at all three callers" is provable only with sidecars present at prep (a rerun), since a first run has none (INTAKE #714 Risk).

## 2. Practitioner questions

- Q1. Is `business_facts` required (`[]` when none) or optional? Optional lets old cards keep their claims silently. I assume required per 7a.
- Q2. Does a changed spec value count as "model-facing input" for the write-content recordings, or only changed instruction files and shapes? F1 changes brief text in every spec, with no shape change.
- Q3. Does the operator brief apply to the stem brief too? It must: pages with no page brief (about, contact) read only the stem brief (`wireframe.ts:364`, `kit/contracts.md` §Route Facts).
- Q4. Split-stem inheritance for `resolution_briefs`: base then own, own wins, same as `stemOverrides` (`wireframe-scripts.ts:158-175`)?
- Q5. Should operator `prohibited_topics` also remove a matching card sub-point? Today it matches top-level topic keys only (`assemble-wireframes.ts:136,144`), so one bad sub-point costs the whole topic (RC2).
- Q6. The `ia-spine` hand cases build cards through one helper (`hooks/tests/ia-spine.test.ts:3748`). One helper change covers the new key.
- Q7. The paid capture launch was denied by the host permission classifier earlier tonight (CHART.md mode record 2026-11-19T01:54:16Z). Does the #712 re-record wait for the operator like the #721 and #722 leaves?
- Q8. `FACT_NO_RECORD` per card item or per page? Per card item keeps Buffalo near 100 lines instead of several per page over 116 briefs.

## 3. Pitfalls and what removes each

- P1. The card model still writes a claim into `topic` or a sub-point. Free text cannot be script-checked. Removed by: the writer rule #722 T2 (other chart), and reading the re-recorded Buffalo cards for the claim words as the leaf's model-stage proof.
- P2. An operator fix disappears at the next finalize rerun. Removed by F2 O1 (stored in `overrides.yaml`).
- P3. A model gives its own text record status through an operator source. Removed by F2 O1's limit to `resolution_briefs`.
- P4. A typo'd or unlanded `resolution_briefs` key passes silently. Removed by checking it against #714's `existing`. The unlanded-key gap #714 leaves open applies to the new field in the same way and stays recorded.
- P5. A ban on an unbacked fact blocks a true statement. Removed by F4 (not emitted, never banned).
- P6. Records gain a typed key and the wireframe side does not know. Removed by the single mapping (F5): one line per key.
- P7. place-pages #709 and #710 edit the same `pageSection` (`seed-decision-710.md:24`). If #709 names the page's area in a brief, it must compose with `operator ?? sidecar`, by script from the page's own fields, and must not bring a card brief back. Cross-chart note for A, resolved at rebase.
- P8. In-flight projects must re-card (paid). Known cost of 7a. The refusal message already names the rerun (`wireframe.ts:13`).
- P9. Stem-wide briefs read generic on stems that pool many subjects. If that shows in writing quality, the fix is F1 O2 or a stem split, not card precedence.

## 4. Proof per leaf

- PR1 (#714, script only). Extend hand case `wf-c11` (`ia-spine.test.ts:4162`): `required_topics` and `prohibited_sections` keys naming a sidecar-only id apply on base and split stems. A typo, a section the stem lacks and a non-library `required_sections` id each halt `OVERRIDE_STALE` at `check-prep.ts` (sidecars present), `assemble-wireframes.ts` and the gate. An unknown stem reports the stem alone. No model run.
- PR2 (#713, script plus instruction text). Hand case: a section with 2 live card topics on a base and a split stem. Without an operator brief, every page brief carries the sidecar brief and no card brief text. With `resolution_briefs`, every page brief and the stem brief carry the operator text. A stale key halts. No recording of the wireframe targeted route exists (`hooks/tests/fixtures/apply-change-routes/` holds compositions and writing only), so nothing is re-recorded. Committed recorded briefs regenerate by running `assemble-wireframes.ts` (4a).
- PR3 (#712, script plus model). Script: hand case with `business_facts` of `guarantees`, `pricing_stance` and `other` against a business folder holding only `guarantees`. The page brief carries one `client_fact` topic, two `FACT_NO_RECORD` lines print, and an old-shape card is refused. Model: `topic-card.md` and `pool-stems.md` change, so the buffalo, national and ecommerce cases re-record through `hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` (N1, paid). The #712 lock names no done-test that needs a real run. The re-record is required by 4a, and it is the only proof that the card model follows the new rule.

## 5. Proposed leaves

- L1 `override-section-ids` (#714). The five locked points and their done-when, exact. Blocked by: none.
- L2 `section-brief-owner` (#713, removes U3). Assembly brief is `operator ?? sidecar` on page and stem briefs. `overrides.yaml` gains `resolution_briefs`. `apply-change.md`, `kit/contracts.md` §Overrides and §Briefs, `pool-stems.md:76` updated. Blocked by: L1 (its key check uses L1's `existing`).
- L3 `card-business-facts` (#712, with U4). Card key, `topic-card.md` and `pool-stems.md` wording, assembly emission and `FACT_NO_RECORD`, shared trust mapping, `kit/contracts.md` §Card, re-record of three cases. Blocked by: L2 (its "writer never receives" criterion needs card briefs off the page brief). If A takes F1 O2, L3 is unblocked and adds the brief rule itself.
- Recorded, no leaf: U1, U2. Off route, seed: U5, typed record keys for ownership, years, hours, offers (F5), sub-point bans (Q5).

## Most important

F1 O1 and F3 O1 are the two decisions that matter. One brief owner per section removes the precedence problem, U3 and U4's path in one line. A typed `business_facts` list on the card, checked by script against `facts/trust.yaml`, is the only option here that controls claims at the level where Buffalo's claims actually sit (sub-points), without a model judging records.
