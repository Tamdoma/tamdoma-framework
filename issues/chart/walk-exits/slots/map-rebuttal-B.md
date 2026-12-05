# Map rebuttal, slot B (2026-12-03)

Read: map-merged.md only, plus the source lines cited below. Paths are relative to `.claude/`.

## Disagreements

**R1 · D3 (#1003): A's allowlist change alone leaves the URL planned.** I checked A's fact and it holds, so my row drop does not work alone: finalize falls back to the brief's dilutors when the page has no row (`skills/write-satellite-content/scripts/finalize-network.ts:237-238`). The same fact cuts against A's design. If only the outbound allowlist treats a withdrawn URL as unplanned, the URL still sits in `dilutors.json` and in the brief's `dilutors[]`. The writer rule says to link each `dilutors[]` URL exactly once (`skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md:24`). The repair brief then asks for the link the finding removes. The ledger's `withdrawn_dilutors` must be subtracted at the one place planned dilutors are read for briefs, manifest and allowlist, not at the allowlist only. With that, I take A's form over mine.

**R2 · D4 (#1004): a precedence line changes nothing observable.** The page-kind rule is already absolute: "never claim receipt" (`page-kind-thank_you.md:22`), and writers on all five sites already followed it. The report's cost is the contradictory stored brief and the review findings spent on it every round. Both remain under A's form, because `prep.md:38` still asks for the intent and `page-brief.ts:157` still copies it into the brief. B and C's form removes the stored contradiction.

**R3 · D5 (#1007): judge-only repeats the reported failure and conflicts with signpost 1a.** The report states that the content-verify judge saw these repeats and left them as "within-site voice". A widened judge rule is the same model veto with new wording. Signpost 1a as taken names #1007 as the one deterministic floor and forbids "a new model veto layer or a growing list of prompt clauses". The cross-site lane already splits the work this way: the floor emits verbatim repeats and the judge handles what the floor misses (`skills/write-satellite-content/subroutines/phases/verify.md:58`). The within-site rule should use the same split, floor first.

**R4 · D5, C's exemption for provider profiles contradicts the report.** The operator flagged site-4's five provider profiles sharing six H2 headings as a defect (INTAKE #1007, Observation). Exempting that page kind keeps a reported case. If a heading is mandated by a page-kind file, exempt that heading, not the kind.

**R5 · #1006 set: the merge misstates my six, and the set should follow a rule, not a count.** My map gave no ids. By the texts in `skills/arch-define-entity/data/editorial-identities.json` my six were the price, fee, complaint and agreement methods, which includes ed-11 and not ed-08. The rule that removes the class is: no method names a source type the frozen citations may lack. Under that rule ed-08 and ed-11 both go in. The "documented outcomes", "documented complex cases" and "documented cases" methods belong too, since site-4's defect was exactly "documented complaints and failure reports" with none cited. Counting six or seven repeats loop L2.

**R6 · External operations: "None (A,B,C)" misstates my map.** I listed a proof for `framework:update` over the consumer local edits. The #1002 closing comment and the #1008 design both assert that the release covers the local edit so the update can overwrite it. Neither is shown by a run. Either prove it with `admin-factory-update --check` on a fixture carrying each diff, or drop that sentence from the #1002 comment.

**R7 · D6 (#1009): rule-only should be decided by the proof, not by preference.** The rule requires crops for hands, feet and faces only (`skills/_shared/libraries/satellite-review-records.ts:40`), and a capped needle is a few pixels wide in a full frame. I keep the crop phrase unless a judge run under the rule-only text fails the three rejected photos. If no such run is made, the chart cannot claim the outcome.

## Position changed

D2 (#1010): I take A's form over mine. The retire rule already exists at `hooks/infrastructure/hook-state-tracking.ts:2600-2605` and deletes the record, where my change at `advance-phase.ts:981` only hid it from one reader. I still reject C's snapshot re-judge.
