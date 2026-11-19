# Signposts angles, slot D

## 1. Missed signpost questions

M1. Shared field and file ownership. Options: (a) one named leaf owns each shared field definition and each heavily shared file, other leaves that read it start after it lands or use its stated field shape. (b) Every leaf defines what it needs.
Recommendation: (a). `office`, `area`, `tree_parent`, page type and template, and page keyword are each read by several later leaves.
Steers: dispatch order inside all five charts, and whether parallel leaves conflict on `assemble-wireframes.ts`, `ia-plan.ts`, `page-plan.yaml` and `map-unit-types.ts`.

M2. Source truth. Options: (a) Every leaf first checks the report claim against destination source in `.claude/` at current HEAD and stops or adjusts if it is absent or already fixed. (b) Implement from intake line numbers.
Recommendation: (a). Most reports cite installed copies at release 33ddfafc, not this source, and #708 says the destination source was not inspected.
Steers: every leaf plan and done test.

M3. Order of authority when inputs conflict. Options: (a) One stated order: operator override, then business record, then the named per-page field, then sidecar brief, then card brief. Competitor and card text is evidence for sections, never a source for a business claim. (b) Each stage picks as today.
Recommendation: (a).
Steers: #712, #713, #714, #721, #707, and what a writer does with a required topic no record backs.

M4. What may be borrowed. Options: (a) A page may borrow section evidence only. It may never borrow keyword, office, area, source ref, area facts or reviews. (b) Borrowing stays per case.
Recommendation: (a). State what `borrowed_from` may carry and what it must never carry, once.
Steers: #703, #707, #709, #710, #719, #720, and the one allowed share in #704.

M5. Missing or thin per-page data. Options: (a) Missing stays missing. A field is empty by a stated rule, the page runs facts-only, or the phase halts when the missing field is page identity. It is never filled from a sibling, another pest, another office or trivia. (b) Fill the slot with the nearest value, as today.
Recommendation: (a).
Steers: #697 (null volume ends with no region), #703 (no own read), #719 (facts run out, wrong-pest facts), #716 (a service-area office must get no `geo`, not placeholder coordinates), #720.

M6. How different is different enough, and who judges it. Options: (a) Judge the sibling or network set, not one page, on named points: own facts, section set or order, photo subject. Variety is decided in wireframes and photo choice. The writer does not invent variety. (b) Unique inputs per page are enough.
Recommendation: (a). Unique facts fed into one identical brief still give near-identical pages.
Steers: #709, #719, #715, and keeps #721 from becoming the place variety is improvised.

M7. Projects already mid-run. Options: (a) The producing stage writes the new field, the consumer fails with a named rerun step for that stage, and no consumer re-derives the field from prose. (b) Consumers read old and new shapes. (c) New shape only, old projects restart the phase chain.
Recommendation: (a), decided per field and stated in each leaf.
Steers: #694, #696, #707, #710, #711, #703. #710 already notes existing projects must rerun `plan-units.ts` with the effect on finished units unverified.

M8. Worker input size after the writer follows the full spec. Options: (a) Batch size is set from section count and summed word ceilings in the spec set, counted from fixtures, before the first live run. (b) Batching stays as is.
Recommendation: (a). #721 notes one worker could hold 128 to 144 sections and about 14,600 ceiling words, unmeasured. #719 and #720 add more input per unit.
Steers: #721 done test, #719, #720.

## 2. Disagreements with A's draft

C1. Signpost 1a, chart order, is partly wrong. A writer that follows the spec exactly will faithfully write a wrong spec. Today's specs carry competitor claims as required topics (#712), wrong-office sources (#710), briefs identical across siblings (#709), operator fixes that never reach page briefs (#713) and a keyword taken from a borrowed read (#707). Keep #718 first as the halt unblocker. Land #721 after the leaves that fix what a spec contains, or state that no live write-content run uses it until those land. Evidence: writer-follows-spec INTAKE #721 operator decision and Observation, 2026-11-19. place-pages INTAKE #709 and #710 Observations, 2026-11-19.

C2. Signpost 6a, one leaf per report, is too narrow. Joining only on "same rule" misses same file and same field. `assemble-wireframes.ts` is the edit site in #709, #710, #713 and #714. `map-unit-types.ts` is edited by #718 and imported as the single allowed-type source by #703. `page-plan.yaml` strict keys grow in #694 and #711, and its check changes in #703 and #704. These need one owner or a stated serial order, not parallel leaves. Locked scope lines still hold: #714 says #713 is not in its scope, so sequence them, do not merge them. Evidence: #710, #714 and #703 operator decisions, 2026-11-19 and 2026-11-18.

C3. Signpost 3a needs the already-decided checks named, so charting does not treat them as new gates to refuse. They are: #707 one check in `check-seo-plan.ts`, #703 `ia-plan.ts` refuses a type the writer cannot map, #711 `check-page-plan` confirms `tree_parent` matches the tree, #721 G1 H1 compare in `check-writing-pages.ts`. Add one more allowed form: model judgment over a whole set where the fault only exists across items, as in #715 and #709. No script can make that state impossible at creation. Evidence: #707 operator decision point 6 and #721 gaps G1, 2026-11-19.

C4. Signpost 4a, recorded data only, does not fit three proof kinds. (1) Instruction-only leaves: a fixture proves the checker, not that a writer follows the new rule. #721's own done test needs a page actually written from an 18-section spec. Tonight the honest proof is the rendered worker prompt plus the checker, with the first live batch named as later proof. (2) #705 is a timing race: proof is repeated local test runs, not recordings. (3) #715 needs judgment over photo subjects, and #706's cause is untested from a second host. Name the proof form per leaf class: script logic, prompt text, race, visual set. Evidence: #721 Suspected cause and Done when, #705 and #706 Suspected cause, 2026-11-19.

C5. Signpost 7a should say read-only yes, edit no. Several locked decisions name the Buffalo local patch as the text to land, so a leaf that never reads it can land different wording than the reviewed one. #721 D1 says "the text applied locally". The door message also allows asking the Buffalo agent. Leaves read the named local patch and project files as evidence, change nothing there, and reconciliation still happens at the consumer's next framework update. Evidence: writer-follows-spec INTAKE #721 operator decision D1 and operator door message, 2026-11-19.

C6. Signpost 5a needs one guard in its wording. Shared mechanism, yes. Shared scope values, no. #703 settles that INDUSTRY is valid national, refused local, and a COLLECTION in ecommerce, all read from the one writer mapping. #707 settles different title tag slots per scope. State it as: one mechanism, scope values from the single mapping, no scope gains another scope's types or rules. Evidence: #703 and #707 operator decisions, 2026-11-19.

## 3. Missed needs-sheet rows

N1. Paid keyword data. Any fresh volume measurement is a paid DataForSEO or Google Ads call with consumer-repo credentials: #696, #697, #703 town terms, and a fresh business-info fetch for #716. Recorded answers exist in the Buffalo project. Name whether leaves may spend at all, and the limit.

N2. Client data inside framework fixtures. Signpost 4a copies hand fixtures from Buffalo files. That can put client review text and reviewer names (#720), office coordinates and saved DataForSEO business-info JSON (#716), local facts (#719) and satellite homepage photos (#715) into this repo's history. Needs an operator yes per kind, or a rule: synthetic fixtures only, shaped like the real ones.

N3. Recording recapture. #710 warns committed Buffalo wireframe replays `wf-c1`, `wf-c5a`, `wf-c5b` may need recapture if `route-facts.yaml` changes, and #694 changes the IA recording shape. Recapture can mean rerunning a phase with a model. That is a paid launch hidden in test upkeep. Name who approves it, or leaves must hand-edit fixture outputs to the new contract and say so.

N4. Lens, mutating. #708 proof by fixture is fine. Closing the real annotation is a mutating Lens API call with an account key. It stays an operator step after merge.

N5. Human attestation. #706 needs a human to create the first real attestation and to set its expiry rule. An agent cannot attest for the operator overnight. Also missed: probing the challenged URLs from a second host or network was listed as not inspected, and no second machine is authorized in the sheet.

N6. Outside-repo steps to finish the night. Closing the 21 GitHub reports, shipping a framework release, and installing it in the Buffalo repo are mutating steps outside these leaves. Until the last one happens, the live Buffalo run stays blocked at write-content prep. The sheet should name the owner and the order, plus read access to the Buffalo repo path for leaves under C5.

## 4. Systemic root causes

RC1. Per-page identity facts are not carried as named fields, so later stages re-derive them from prose tree rows, read queries and stem sidecars: #694, #696, #707, #709, #710, #711.

RC2. Pooling by page type writes one value once and copies it to every page in the pool: #709, #710, #713, #719.

RC3. Borrowed evidence silently becomes borrowed identity, keyword, office and area included: #703, #707, #709.

RC4. What a topic came from is lost when it becomes required, so competitor and card text reaches the writer as a fact it must state: #712, #713, #714, #721.

RC5. Gates check form, resolution and traceability inside one item, never fit to the page, the record or the sibling set, so wrong output passes every gate: #703, #710, #712, #715, #721.

RC6. Strict rules written one at a time jointly leave no valid state for a real page family: #703, #704, #706, #708, #714, #718.

RC7. One rule copied into many files drifts, and the old copies stay after the contract moves: #694, #707, #714, #721.

RC8. A field with no slot in the next shape is dropped at the boundary, however far it already travelled: #694, #697, #716, #720.

RC9. Shared process-wide state outlives the work that set it, so one case changes the next case: #705.
