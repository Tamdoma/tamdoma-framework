# Review A: claims-need-a-record (check.review)

- Base: `5351fc6f3f095b03762fc1a6a092e3b45156797e`
- Reviewed head: `8c4b9cba7c1b56c0eb51020ac6ec7e5ba25d9646` (tree `638596e3`)
- Verdict: **fix**

## Verification evidence

- C1. Recordings by real runs, suite passes.
  - `git log 5351fc6f3f..HEAD -- <folder>` shows each of the six recording folders touched by exactly one recorder commit (wireframes ecommerce `da7891ba9f`, national `d4ad0b2429`, buffalo `92ffb7277a`, seo-planning ecommerce `e2d52c2e53`, national `66f859b11b`, buffalo `3204c8e18a`).
  - Each `meta.json` `source_revision` is that commit's parent. No recorded step exited non-zero (`jq` over the six `meta.json` files).
  - Outside the recordings, the diff changes only the four agent docs.
  - Report proofs: `fresh-stage6` and `fresh-stage7` green, `ia-spine` 184 pass, `page-identity` 37 pass, `akrogon verify` receipt `8573c115` (head tree is the same as `3204c8e18a`, because `8c4b9cba7c` is empty).
  - I reran no check: the head has no code change since those runs.
- C3. Rule homes.
  - `! grep -rn -i -E "first[- ]sentence" .claude/skills/arch-create-wireframe` exits 0 on the head.
  - topic-card step 3, step 5, Card Shape and Validation, pool-stems Step 2 read list, item 2, item 6 and Validation, section-skeleton Output, and contracts §Card with the rerun note all state the rule as the brief and plan D1 to D7 require. C3 holds.
- Paid runs. The record lists 7 launches: 6 green and one cut off (`implementation/cleared-d4ef294f-….md`, with the capture pair kept). The kept `check-wf-rec-*` and `check-seo-rec-*` logs match. No `n`/`m` applies (plan D11: the capture scripts take no session parameter). No unexplained paid activity.
- Docs. No `AREA.md` is in the diff. The changed behavior is documented in the four agent docs the diff edits (`kit/contracts.md` §Card is the contract page). No other documented behavior changed.
- C2. Model-choice reading. I read the cards, sidecars, stem and page briefs and finalize logs of all three cases against each case's records (`<case>/business/**` minus `voc/`, `brand/`, with Buffalo's `inputs/gbp-profiles.yaml`).
  - Waived for a record gap (names the required topic): ecommerce `Organic certification` (`wireframes/ecommerce/run/deliverables/architecture/wireframes/ecommerce/_section-source-map/category.yaml:66-70`, reason: no certification record). National waives 26 claim topics per stem, for example `Customer support from real people`. Buffalo waives `Verified follow-up` and `Follow-up visits after treatment` (`.../buffalo/_section-source-map/service.yaml:222-223, 322-323`).
  - Ecommerce: no hosted text asserts an unbacked fact. Each business fact traces to a record (`facts/trust.yaml:3-7`, `policies/shipping.md:6-7`, `products/sample-products/sencha-100g.md:6-7`). Neutral sencha topics stay hosted.
  - National: section briefs are record-backed (`business/info.md:9,11`, `solutions/*.md`, `facts/trust.yaml`). The log names each hosted claim topic with its record (`wireframes/national/log.md:230-233`). Neutral topics stay hosted.
  - Buffalo: section `resolution_brief` text is record-backed or guarded. Page-brief sub-points are not (F1).
- Unproven, as the brief requires:
  - A claim the model fails to recognise. F1 is a live instance.
  - A record that lists a claim as unverified or conflicting. No fixture holds one.

## Fixes

### F1. Buffalo page briefs carry unbacked business claims as sub-points of hosted topics

- Source: the real Buffalo stage 6 run on `d4ad0b2429` (`implementation/check-wf-rec-buffalo-1795526966355-50685.log`), committed as `92ffb7277a`.
- Defect: that run's own waivers state the record gap, yet the same claim reaches the writer as a `required_topics` item of a hosted topic. Paths are under `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/run/deliverables/architecture/wireframes/buffalo/`.
  - Follow-up visits. `_section-source-map/service.yaml:222-223` and `:322-323` waive `Follow-up visits after treatment` and `Verified follow-up`: "No business record states follow-up visits". The hosted `process-steps` topics still require these sub-points:
    - "Monitoring after treatment" (`wireframes/briefs/service/ants.yaml:215`)
    - "Monitoring and follow-up visits" and "How results are reported" (`service/cockroaches.yaml:215, 219`)
    - "Follow-up check" (`service/bed-bugs.yaml:135`)
    - "Monitoring and follow-up" (`service/fleas.yaml:127`)
    - "Cleanup and confirmation visit" (`service/mice.yaml:220`)
    - "Nest removal and follow-up" (`service/bees.yaml:191`)

    The same sub-points appear on the service-location pages.
  - Re-treatment. `service.yaml:387-388` waives `Satisfaction guarantee and free re-treatment` because there are "no re-treatment terms". `service/mosquitoes.yaml:202` still requires "Re-treatment after heavy rain".
  - Guarantee terms. `service.yaml:343` waives `Satisfaction guarantee` on service stems because its sub-points ask for terms. `facts/trust.yaml:6` holds only "100% service commitment". Home and location host the same topic with the sub-point "What the guarantee covers" (`wireframes/briefs/home/index.yaml:127`, `location/locations/buffalo-ny.yaml:109`). `log.md:543` justifies this as "The brief limits it to the record's words".
- Cause, as I read the record: finalize treated a guard sentence in the section `resolution_brief` as enough to host a topic, instead of waiving it whole as pool-stems item 2 requires. It did not treat process sub-points as claims at all. Card authors also nested claim subjects inside other topics against topic-card step 3. Examples: `evidence/buffalo/cards/buffalo-new-york-united-states--cockroach-exterminator.yaml:114`, `…--rodent-exterminator.yaml:166`, `…--mosquito-control-near-me.yaml:67`.
- Consequence today: the recorded page briefs tell the writer to cover follow-up visits, re-treatment and guarantee coverage that no Buffalo record states, next to a guard sentence that says the opposite. This recording is the stage 6 reference that stage 7, the stage 8 carry and the stage 9 joined run feed into write-content unit specs. It hands the writer exactly the invented claims the leaf exists to stop.
- Criterion: brief done-criterion 2, "no hosted topic, card sub-point on a page brief, or section `resolution_brief` asserts a fact about the business that the case's records do not state". The facts the run contradicts are its own waiver reasons and `facts/trust.yaml:6`.
- Route: a recorded model choice, so A takes it in check.fix. A changes the writer instructions with this harm as evidence. Pool-stems item 2 should say that a guard sentence in a brief does not host a claim sub-point. Topic-card should treat process, policy and follow-up steps as claims when they state what this business does. Then A re-records under grant 0. Any prose change in `.claude/skills/arch-create-wireframe` makes `fresh-stage6` stale for all three cases, so all six recordings are redone, not only Buffalo.

## Nits

- N1. National `Payroll coverage across states` hosts the sub-point "Employees working in more than one state" (`wireframes/national/.../briefs/home/index.yaml:77`). The records state NY/NJ/PA service and state tax filing for those states (`national/business/business/info.md:11`, `solutions/payroll-tax-filing.md:6`), and the section brief limits the writer to them. This is a different reading of a recorded choice, so it is not a Fix. It is not written as a lesson.
- N2. National hero sub-points "What a payroll service handles end to end" and "Time saved for the owner" (`.../briefs/home/index.yaml:24, 32`) sit under a brief that says "in general terms" and "claims no speed, automation or scope the business records do not state". This is a different reading, so no repair.
- N3. Possible over-waiving of neutral subjects:
  - Ecommerce `Organic certification` and `Loose leaf or tea bags` (`category.yaml:66-80`): their cards teach general comparisons.
  - National `Payroll and HR learning resources` (`national/.../_section-source-map/home.yaml:175-179`).

  This is a different reading, and neutral points are lost but no claim leaks. No repair.
- N4. The ecommerce waivers at `category.yaml:81` and `:86` name `section_id`s (`about-story`, `product-reviews`) that are not in the sidecar's sections. A grep of `.claude/skills` and `.claude/workflow` finds no consumer of a waiver's `section_id` besides the notes line format (`finalize/wireframe-merge.md:63`). It is deferred because nothing breaks today. It becomes a Fix if a consumer resolves the id.
- N5. Buffalo drops the termite lock as `not_offered` because `services/` holds no termite record, while `wireframes/buffalo/inputs/gbp-profiles.yaml:8` lists "Termite control service". The lock outcome comes from the prep and assembly scripts (`LOCK_NOT_OFFERED`, `wireframes/buffalo/log.md:173`), which predate this leaf and are outside its scope. It becomes a Fix if a brief says GBP categories are offering records.
- N6. Several Buffalo card briefs take a fact for granted ("What experience and track record the provider brings…", `…--mosquito-control-near-me.yaml:154`). Every such topic is waived, so none reaches a page brief. It becomes a Fix if one reaches a page brief after the F1 re-record.
- N7. The fixture README stage 6 provenance line still says "under the wireframe-skill-revamp grant" (`.claude/hooks/tests/fixtures/ia-spine/README.md:152`). Plan D10 keeps the README unchanged, and nothing runs this text. It is deferred as provenance wording only. It becomes a Fix if a tool or seat reads the grant name from it.

## Operator actions

None.
