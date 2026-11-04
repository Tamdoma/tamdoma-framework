# Leaf review: copy-decision-replay (slot C)

## F1. "Open for the plan" offers `verdictSha256` as a stand-in for the replay equality test — it cannot work

design.md: "whether `verdictSha256` already computed in the run can stand in for it."

- `verdictSha256` at verify-network.ts:2482 is `sha256(JSON.stringify(copyVerdict))`: the rerun's own hash. Nothing in `verdict_snapshot` stores a whole-verdict hash (schema at :1672-1677 stores only `bound_evidence_sha256` + `findings`), so there is nothing to compare it to. `verdict_sha256` exists only on `consumed` entries (:1580, :1984, :1995), which are empty in the bug case (the decision was never consumable) — a replay detection that compares rerun-vs-consumed hashes returns "changed" exactly when replay must match.
- Storing a new verdict hash would alter the state schema `required` list (:1661) and add an invalidate-migration or optional-field wrinkle the leaf's "State altered: none stored" claims away.
- The fork's Q1 defines equality as `findings` + `bound_evidence_sha256` only. A whole-document hash also binds `verdict`, `_schema_version` and `provenance` (:1493+, loadCopyVerdict :1509-1533), so a verdict differing only in those fields is contractually a replay but would re-run the new-finding rules. Canonical findings JSON + `bound_evidence_sha256` is the right and cheaper test; the `verdictSha256` branch of the option should be struck.

## F2. Criterion 1's `repair_again` clause reads as covering all three halt shapes — only the bound halt can ever satisfy it

brief.md criterion 1: "the same holds after a COPY_RESIDUAL halt and after an unanswered-residual halt; a repair_again decision routes that finding's repair once."

- A residual finding routes to no affected member by definition (routeCopyVerdict comment :2015, `residual: routedAffected.length === 0` :2077). `applyCopyDecisions` refuses `repair_again` when `!entry.pages.some((page) => affectedIds.has(page.site_id))` (:1991), throwing `COPY_DECISION_INVALID`. The leaf owns `copyFindingReferences`, not `applyCopyDecisions`, so a pure-residual `repair_again` can never be made lawful within the leaf.
- This is also the documented contract: verify.md §5 "repair_again ... lawful only while it still routes to an affected page."
- Read as written (the same holds, then repair_again routes that finding), the criterion cannot pass for the RESIDUAL and unanswered-RESIDUAL arms. If the intent is "repair_again for the bound halt," the clause needs the split stated, or a test writer will assert a case that must halt.

No disagreement on criteria 2, 3, 4: mixed/new binding, changed-verdict handling and the supersede sequence match the fork and verify-network.ts:2034-2077, 2474-2533; advance-phase.ts:236-256 recordSuperseded already provides the failed-attempt path.
