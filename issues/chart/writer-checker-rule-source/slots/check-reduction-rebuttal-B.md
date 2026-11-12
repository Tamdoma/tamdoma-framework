# Check-reduction rebuttal B

## 1. Script-owned values and G1

I disagree with “three concrete retirements and the rest kept” if that means
approval of every other predicate as implemented. My G1–G6 classifications
retain the contracts, with mixed predicates and unresolved heuristics named.
They are not a blanket instruction to migrate the other 50 unchanged.

“The script does the job itself”: none as a principle. The check goes only
when its exclusive purpose disappears. An integrity check over a later saved
artifact does not disappear merely because a script originally produced it.

The actual G1 cases are:

| Code | Stamping opportunity and remaining boundary |
| --- | --- |
| evidence_slug_mismatch | `assemble-page.ts` `assemble` can take finalEvidence.slug from the validated brief/unit identity, removing the model's draft-slug assignment and that draft comparison. `verify-network.ts` `checkPage` must still reject evidence belonging to a different finalized page. The whole code cannot simply disappear. |
| generation_missing | `assemble` already stamps generation. The model is not asked to invent it. A missing generation later means unassembled or overwritten evidence. Keep that boundary while finalize consumes it. |
| body_hash_mismatch | `assemble` already computes finalHash and stamps generation/manifest bindings. `checkPage` compares saved bindings with current bytes. Later mutation remains possible, as the sibling-glob incident and C5 show. |
| anchor_judgment_body_mismatch | `finalBodyFor` and `sha256` can compute the hash. Blindly stamping it during assembly would certify old judgments against a changed body. Removing the model's hash-copy step requires a script-owned snapshot at judgment time and a checked join back to that same body. That mechanism is not present merely because hashing is available. |
| anchor_judgments_missing, anchor_judgment_missing, anchor_judgment_unmatched | C `bodyLinks` can supply anchor/target inventory and eliminate retyping those fields. It cannot supply semantic verdicts/rationales. Missing or mismatched judgment coverage still needs rejection unless the judgment feature itself changes. |
| claim_bindings_missing, topic_bindings_missing | These reject malformed arrays. Source selection and passage attribution cannot be inferred safely from a printed number alone. A boundary loader could absorb the type check; it must not invent bindings or silently turn malformed input into an empty array. |
| meta_description_missing_or_invalid | This is authored copy, not a known deterministic value. A title/default description would be a new fallback, not stamping. |
| provider_context_missing | Context is already script-produced in `briefJson`/`repairBrief`. P2 should ensure the required source context arrives. Missing review context is an upstream input failure, not a value the prose model should manufacture. Moving its rejection earlier may remove a repair code, not the need for source context. |
| evidence_missing | `assemble` writes final evidence, but needs the model's source judgments and meta description. It cannot recreate missing semantic inputs from nothing. |
| chrome_copy_invalid, home_display_invalid | Scripts can wrap model-authored values and stamp schema/site identity. Missing labels, headline, verdicts or invalid selections still require a real boundary check. These umbrella codes mix computable scaffolding with authored content. |
| body_h1 | The renderer already owns the title H1. Deleting or rewriting an arbitrary body H1 can discard or change content. Stamping the title does not justify silently editing the body. |

C is content-weaver-contract.ts. Paths are under write-satellite-content/scripts
unless named otherwise. Evidence is the already-inspected `assemble`,
`finalBodyFor`, `checkPage`, `briefJson`, `repairBrief`, `bodyLinks` and the
2026-11-05 lesson/C5 receipt cited in my notes.

I have not demonstrated a whole G1 code whose every use exists only because
the model supplies a redundant value. The clear immediate reduction is the
draft slug assignment. Generation and ordinary body-hash stamping are already
implemented. Do not promise those as new simplifications or remove their
later consistency checks to make the code count fall.

## 2. Carry or new operator question?

Disagreement with treating the reasoning as an agent-latitude carry: none.
Use it as the review lens. That decision already requires the prevented
outcome, a valid variation, keep/demote/retire options and operator control of
changes to blocking behavior.

The sentence is not permission for automatic retirement. If “must” is used to
make every preference nonblocking without an operator decision, that changes
agent-latitude/check-retirement Taken 2a: the operator decides every change to
what blocks. Such a new policy needs a question.

The operator must still see the actual proposed retirements. Rank-item and
raw-URL removal change explicit earlier operator requirements. No question is
needed merely to reapprove the existing retirement process or my explanatory
wording. This keeps the round about changed behavior rather than terminology.

## 3. unknown_proper_noun

Pick: demote the free-prose capitalized-run rejection to the existing truth
review, subject to proving that review actually receives the affected output.
Do not replace it with another growing proper-name heuristic.

Evidence: C `unknownProperNoun` scans capitalized multiword runs after erasing
allowlisted text and skips page headings. It neither establishes that a run is
an entity nor detects every invented name. #559 records rejection of the page's
own supplied publishers/places. That was repaired by widening shared inputs,
but does not make the capitalization proxy a reliable truth boundary.
`write-review-copy/kit/quickref.md` already requires every claim to have a record
and unsupported claims to be removed or narrowed. Keep exact provider/source
reference validation through `resolveBinding` and the real claim/topic guards.

This changes satellite-check-latitude's C17 keep decision, made by A under
autopilot. Name that reopening to the operator.

I have not measured the current heuristic's false-block rate after #559,
non-numeric invention escapes, or whether the truth review is reached again
for mechanically repaired pages. Do not assume a review before the repair loop
covers later edits. Before removing the refusal, prove a legitimate sourced
name passes and an independently planted unsupported named claim is caught at
the nominated review boundary, including the affected repair path. If that
requires a new permanent review loop, return that cost/scope tradeoff rather
than adding it by default. My recommendation is demotion, not an assertion
that its replacement coverage has already been proved.

## 4. Per-code finding counts

Worth one small summary in the existing verify log, with the existing check-retirement review named as its consumer. `verify-network.ts` `main` already has the bucket item codes before grouping and serializing findings, so count those there, bound to the existing run/verdict, without a new file, registry, gate or separate ledger. These are finding occurrences, including repeat rounds and deliberate plants, not false-block rates, unique defects or escaped-defect counts. Review still needs independent cause labels and exposure evidence. Give the summary the existing retirement discipline: if nobody uses it in the named reviews, remove it rather than grow dashboards or a permanent collection subsystem.

No new source reads, probes or paid calls were needed for this rebuttal.
