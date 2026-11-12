# Check reduction: fewer scripts between the model and its output

## Question

Opened by the operator's words of 2026-11-11 (door pane t3k), verbatim: "Something to think about. Do we even need that many scripts and checkers all over the place? They're just blocking everything all the time. I think we need to reduce the overall complexity of the framework because the new models are so good so that we don't constrain them too much by deterministic code that is pointless. What do you think?"

This chart so far gives every rule one owner. It does not ask whether the rule should exist. The fork settles whether and where that question is asked.

Q1. Where does the operator's question land?

- 1a In this chart for the rules it already touches, and in a new chart for the rest. Before a rule gets one owner in P3 to P6, it passes a keep test. A rule that fails is deleted with its checker code, its finding codes and its writer text. A census of the other checkers (the rest of the satellite lane, other lanes, hooks and gates) becomes a new chart on the session's list.
- 1b A new chart only. This chart continues as scoped and gives every existing rule one owner.
- 1c This chart is reshaped. A census of the whole satellite content checker comes first, and P3 to P6 are written after it.
- 1d Recorded only, nothing charted this session.

Q2. What is the keep test for a script check on model output?

- 2a By what the check guards. A script check stays only when it guards something the model cannot see or cannot settle by judgment, and that breaks something outside the page when wrong: a file shape the next script needs, a sourced fact or number, the assigned link plan, sameness across the network's sites. Everything else (wording, counts, style, format preferences) stops being a refusal and becomes guidance.
- 2b By recorded results. A check stays when recorded runs show it caught real defects more often than it refused honest output.
- 2c No general test. Each check is argued case by case with the operator.

Reshaped 2026-11-11 after the exchange. Q2 is not asked: the keep test is already an operator decision (agent-latitude, check retirement, 2026-10-16) and both slots read it the same way, so it is a carry. What the operator must see instead is each proposed change to what blocks, by name, with the earlier decision it changes. The round asks Q1 as above and then:

Q2. `methodology_note_missing`: stop refusing a ranked page whose method explanation does not contain the exact ranking label? 2a retire the refusal, keep the page job, the number bindings and the rank order checks. 2b keep it.

Q3. `rank_item_link_forbidden`: stop refusing a recorded provider profile link or an assigned dilutor link inside a numbered rank item? 3a retire the refusal, keep the client-link placement, target and count checks. 3b keep it. Changes the operator's 2026-09-28 decision in `issues/closed/client-link-footprint/readable-outbound-links/design.md`.

Q4. `raw_url_in_text`: stop refusing a web address written as plain text? 4a retire the refusal, keep every check on real link targets and one renderer case proving a plain address makes no link. 4b keep it. Changes the operator's earlier "raw URLs never appear" rule.

Q5. `unknown_proper_noun`: stop refusing a run of capitalized words that is not on the allowed-names list? 5a move it from a script refusal to the copy review step, only after a proof that the review catches a planted unsupported name on the create and the repair path. If that needs a new permanent review loop, the leaf returns with that cost and the refusal stays. 5b keep it. 5c retire it with no proof. Changes satellite-check-latitude's C17 keep decision (A under autopilot, 2026-10-24).

### Carries

- Signposts (forks/signposts.md `## Taken`): 1a remove a whole class of repeat failures first, then run time, then tokens. 3a a fragile part may be replaced by a simpler one when its existing proofs still pass. 4a a guard goes with the part it guarded, and the leaf names what still catches the failure. 6 a network still being built must be able to receive fixes and a live network stays as it is. 7b every win found is charted. This repo only.
- Scope Taken (forks/scope.md): one owner per rule, no rule table, P1 to P6, the chart does not promise every checker decision is right. Transport Taken (forks/transport.md): by-kind delivery, one typed record per finding code with its remedy.
- Earlier locks named in scope: the 22-character label cap stays because measured header offsets depend on it (satellite-check-latitude). A bound copy verdict and its acceptance are not reset (copy-bound-accept). No second schema or lifecycle overhaul here, that lives in agent-latitude. Repair routes and receipts keep their owners (repair-owners). Earlier charts on the same theme to read for decisions that bind or that this fork would change: satellite-check-latitude, agent-latitude, check-accuracy, checker-false-reports, verifier-boundaries.
- Map facts: of the six delivered issues the map read, two were a checker wrong about honest output (#554, #566), one a false fact handed to the writer (#549), and the rest two scripts holding one rule or missing context. `ITEM_KIND` in `verify-network.ts` holds 53 finding codes, 36 of them in the links kind. The satellite content checker and its contract are about 6,700 lines.
- Open fork this one reshapes: the intended rule where writer text and checker code differ (label word count, citation credit, draft slug, hub children).
- Operator corrections: none beyond the words above.

## Findings

Full exchange: slots/check-reduction-A.md, slots/check-reduction-B.md, slots/check-reduction-merged.md, slots/check-reduction-rebuttal-B.md. A and B picked 1a independently. A first moved P3 to the new chart and withdrew that after B's grouped disposition of all 53 codes.

Research:

- Tier operator. agent-latitude, check retirement, operator 2026-10-16 "1a | 2a | 3a |" (`issues/chart/agent-latitude/forks/check-retirement.md` Taken, read 2026-11-11): every blocking check states the outcome it prevents and one valid variation it accepts, the operator decides every change to what blocks, outcomes are keep, demote or retire, protection checks are never retired for quiet. satellite-check-latitude carries the operator's words on #389: "only fail when something real breaks ... Do not constrain the LLM so tightly it cannot breathe." What it changed: the keep test is a carry and is not asked again, and each retirement is put to the operator by name.
- Tier better-than-training, inspected 2026-11-11. No recorded false-block or catch rate exists per content finding code (fact agent search of recorded findings files, B F17). The agent-latitude pilot counted form-only rounds: new 11 against old 6 at first, 8 of the 11 from one wrong check (`LOG_FACTS_UNRESOLVED`), new 1 against old 5 after the fix and one measured rerun that cost USD 13.51 (`issues/closed/agent-latitude/new-rules-pilot/implementation/report.md`, B; `agent-latitude/forks/pilot.md`, A). Scripts wrong or disagreeing: #554, #566, #559, #572, #584, and #549 a false fact handed to the writer (map). Scripts catching real defects: nine of ten about pages shared one heading and the exact-repeat floor fixed what the model judge did not (`learnings/history/2026-10-29-cross-site-repeat-fix-layer.md`), `body_hash_mismatch` caught a changed page, and a later batch ran `sed` over sibling evidence files and coverage refused the close (lesson 2026-11-05) (B F17). What it changed: the record supports removing wrong and preference-only refusals, and does not support removing the fact, link, ranking and integrity guards.
- Tier better-than-training, B's grouped disposition of all 53 `ITEM_KIND` codes, checked by a set comparison (B F18): 15 artifact and consumer integrity, 7 provenance, 15 plan and target, 7 ranked plan, 4 network sameness, 2 judgment and update receipts, 3 retirement proposals. The 36 "links" entries are repair routing, not 36 kinds of link defect. A group marked keep is not approval of every predicate in it.
- Tier better-than-training, B's free probes 2026-11-11: `content-weaver-contract.ts` `assertMethodologyNote` refuses an honest method explanation that lacks the exact label. The renderer's `markdownBodyToHtml` uses `linkify: false`, a plain URL renders as text with no anchor and `scanPageLinks` reports zero links. `assertPageLinks` refuses every non-client link in a numbered rank item.
- "The script does the job itself" (A's addition, B rebuttal 1): no whole code disappears by it. The one clear case is the draft slug: `assemble-page.ts` `assemble` can take the slug from the brief, which removes the writer's slug assignment and that draft comparison, while `checkPage` still rejects evidence of another page. Generation and body hash are already stamped by `assemble`. This lands in the intended-rule fork as the slug answer.

Rebuttal (B), four points:

- 1 accepted. "Three retirements and the rest kept" must not read as approval of the other 50 as implemented. No whole G1 code exists only because the model hands in a redundant value. The draft slug assignment is the one clear reduction.
- 2 accepted. The keep test is a carry of the agent-latitude decision and needs no question. The retirements do, by name, since two change explicit operator requirements.
- 3 accepted as a question for the operator. B picks demotion of `unknown_proper_noun` to the truth review, subject to proof that the review receives the affected output on the create and repair paths. Not measured: its false-block rate after #559, escapes of invented names, whether the review runs again after a mechanical repair.
- 4 recorded, not asked. A per-code count of findings in the existing verify log, read by the existing retirement review, removed if nobody uses it. It is a candidate for the wider chart.

Standing disagreements: none.

## Taken

Operator, 2026-11-11 (door pane t3k), verbatim, after the round was shown twice (the second time in simpler words on the operator's "elid"): "1a | 2a | 3a | 4a | 5a"

- Q1: 1a. In this chart every rule a leaf touches first earns its place. A rule that does not is deleted with its checker code, its finding code and remedy, and its mandatory writer text. The rest of the framework gets a new chart on the session's list, framework-check-review (name is A's). Foreclosed: a new chart only, this chart held for a census, record only.
- Q2: 2a. `methodology_note_missing` is retired as a refusal. The page job, the number and source bindings and the rank order checks stay.
- Q3: 3a. `rank_item_link_forbidden` is retired as a refusal. A link already approved for the page (a recorded provider profile, an assigned dilutor) is allowed inside a numbered rank item. The client-link placement, count and target checks stay. This replaces the operator's 2026-09-28 decision in `issues/closed/client-link-footprint/readable-outbound-links/design.md`.
- Q4: 4a. `raw_url_in_text` is retired as a refusal and becomes writing advice. Every check on real link targets stays. This replaces the operator's earlier "raw URLs never appear" rule.
- Q5: 5a. `unknown_proper_noun` moves from a script refusal to the copy review step only after a proof that the review catches a planted unsupported name on the create and the repair path. If the proof fails, or needs a new permanent review loop, the refusal stays and the leaf returns with that cost. This replaces satellite-check-latitude's C17 keep decision (A under autopilot, 2026-10-24).

Carry, not asked: the keep test is the operator's check-retirement decision of 2026-10-16 (agent-latitude). A blocking check names the outcome it prevents and one valid variation it accepts. Outcomes are keep, demote, retire. The operator decides every change to what blocks. Protection checks are never retired for quiet.

Binding avoidance mechanisms of the chosen options, carried into each affected leaf:

- A yes to these four covers these four. Every other predicate a leaf touches is still tested against the keep test when its contract is written, and a further proposed change to what blocks goes to the operator by name.
- A retired refusal goes at every owned call site, with its finding code, its remedy and its mandatory writer and reviewer wording, so the same preference is not enforced by a paid model repair instead. Useful advice may stay as advice.
- Before a predicate is deleted the leaf traces the surviving reader and names what still catches the defect, or states that nothing does and why that is accepted.
- `raw_url_in_text`: one renderer case stays that proves a plain address in a body produces no anchor.
- `rank_item_link_forbidden`: the direct negatives stay for an extra client link, a wrong provider target, an unplanned outbound link and a missing assigned dilutor.
- `unknown_proper_noun`: the proof plants an independently chosen unsupported named claim, shows a legitimate sourced name passes, and covers the create path and the repair path. It is paid, inside the chart's USD 3 cap, with the exact runs named to the operator at the handoff review before any spend.
- No keep-test checker, registry or comment format is added.

Recorded for framework-check-review, not decided: a per-code count of content findings in the existing verify log, read by the existing retirement review and removed if nobody uses it (B rebuttal 4).

Outcome 2026-11-11 for Q5, shown to the operator at the handoff review as C1 and answered "1a | 2a |" (forks/paid-proof.md): the move is not made and `unknown_proper_noun` stays a script refusal. `content-review` runs before `content-verify`, and `content-verify` repairs with `write-satellite-batch`, so a repaired page gets no truth review. Moving the refusal needs a review after every repair, which is the "new permanent review loop" case of 5a. No paid proof runs for it and no leaf is written.
