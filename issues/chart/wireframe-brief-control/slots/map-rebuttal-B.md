# Map rebuttal, wireframe-brief-control, slot B

Read 2026-11-19: slots/map-merged.md, and live source at framework HEAD 1b553644e. Paths under `.claude/skills/arch-create-wireframe/` unless stated.

## Picks

- F1: no disagreement.
- F4: no disagreement.
- F5: no disagreement.
- F6: no disagreement.

## D1. F3: the citation check proves a file exists, not that the claim is backed

- Fact: for a `client_fact` ref outside `facts/trust.yaml`, `resolve` checks only `existsSync(<business>/<file>)`. The `#key` branch reads the file as YAML and tests a top-level key (`scripts/verify-section-traceability.ts`, `resolve`, final `else` branch, read 2026-11-19). A prose record has no keys, so `business/info.md` resolves for any claim.
- Fact: the misjudgment in RC6 cited exactly that file. The 2026-11-18 run kept "15+ years of experience" as backed by `info.md`, which lists years claims as unverified and conflicting (`info.md:25,29`, Buffalo QA log line 261, read 2026-11-19).
- Consequence if built as proposed: the same wrong call now passes the gate and reaches the writer as `{kind: client_fact, ref: business/info.md}`. That is stronger than today's `consensus` tag. The writer and the review lane read it as record-backed, so the false claim is more likely to be written, not less.
- Removal, smallest first:
  - a. The leaf states in `kit/contracts.md` §Source Tiers that a prose ref proves the file only, and the #712 proof has the reviewing seat open each cited prose record against its claim. Costs nothing, guards nothing after the proof run.
  - b. A `claim_records` ref must carry `#key` and name a YAML record. Prose-only facts are then not hostable by pool-stems, and the operator hosts them with `required_topics`. This is my typed check moved to the sidecar, with no card key and no `other` bucket.
- My pick: b. Reason: the lock says the writer never receives a required topic that forces an unsourced claim. A true fact that is not required costs nothing, because the writer may still state any record-backed fact under #722 T2.

## D2. F3: without the card flag, nothing checks the case that failed

- Fact: A's pick drops the card `claim` flag and `CLAIM_UNBACKED`. Assembly then halts only when a topic listed in `claim_records` is not hosted. A claim topic the finalize model does not recognise is in no list, so it is hosted as `consensus` or `rare` exactly as today (`scripts/assemble-wireframes.ts` `pageSection`, read 2026-11-19).
- Fact: the finalize model reads every card of the site in one session. Buffalo has 495 topic rows over 33 reads (`E/counts.yaml`, read 2026-11-19). The original defect was that this model hosted claim topics on 18 briefs (INTAKE #712).
- Consequence if built as proposed: the script enforces the rule only where the model already followed it. A missed claim topic reproduces #712 with the gate passing.
- Removal: keep the card flag as an optional key (`claim: true`, absent means no). Assembly refuses a live `claim` topic that has no `claim_records` entry. Optional means existing cards still parse and no project is forced to re-card, which my required key did force.
- Cost: one optional key through `_shared/libraries/wireframe/wireframe.ts` `CARD` and the hand-case helper in `hooks/tests/ia-spine.test.ts`. The card model must classify, which it does per read with the headings in view.

## D3. F3 merged line misstates my cost

- Merged text: "a true prose-recorded fact is never hosted until a typed key exists".
- My position (slots/map-B.md F4): it is not required by evidence and it is not banned. The writer may state it from the record, and the operator may require it through `required_topics`. A's rejection reason rests on the stronger wording.

## D4. F2: sidecar-only keeps the silent loss the report is about

- Fact: A records RC7 and accepts it. A finalize rerun is an ordinary step, not a rare one. The recorded Buffalo case runs one after pages are added (`hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` header, step `finalize-rerun`, read 2026-11-19).
- Fact: the lock says "so the targeted route can actually apply operator fixes" (forks/seed-decision-713.md).
- Consequence if built as proposed: a targeted fix reaches every page brief, then disappears at the next rerun with the gate passing and no line printed. That is the #713 failure moved one step later.
- I accept A's reason against a model writing `overrides.yaml`. Removal that keeps overrides operator-only: one sentence in `subroutines/finalize/pool-stems.md` Step 2 and one printed line.
  - Step 2: on a rerun, read each existing sidecar first and keep its `resolution_brief` texts and waivers unless the evidence for that section changed.
  - `assemble-wireframes.ts` already prints `CHANGED <route>` per page brief. The #713 leaf adds to `subroutines/targeted/apply-change.md` that the log names each edited brief, so a later `CHANGED` line on that route is traceable.
- Cost: pool-stems wording is a model instruction, so it rides the #712 re-record. It is a model rule, so it lowers the loss and does not remove it. A should record that residual as fog rather than as closed.

## D5. Leaves: #712 needs #713 in its tree for its proof

- Fact: until #713 lands, the first live card's brief is copied to the page brief. Claim sentences sit in briefs of non-claim topics, for example "price the job up front" inside "Why choose this company for cockroach control" (`E/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml:40`, read 2026-11-19).
- Consequence with no edge: the reviewing seat for #712 reads briefs for unbacked claims. On a tree without #713 it finds them in card briefs and fails a correct leaf, or the criterion is narrowed to topics and the lock's "writer never receives" is not proven.
- A's reason (recorded briefs regenerate by script) covers the committed fixtures, not the order of the proof.
- Removal: blocked-by #713 on the #712 leaf. It costs no time, since #712 waits for the paid re-record anyway (merged P1).

## Most important

D1 and D2 together. As proposed, F3 leaves both halves of the decision with the model that already got it wrong, and adds a citation that makes a wrong call look verified. Requiring a typed ref (D1 b) and keeping the optional card flag (D2) puts one deterministic check on each half.
