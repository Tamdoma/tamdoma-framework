# Leaf migration archive

Active membership for `satellite-producer-contracts` and `satellite-render-fidelity` moved to the Akrogon control repository in import commit `fa68d237`. Whole-leaf contracts for all ten leaves, including the six recovered candidates, were added in control commit `ceb03b30`. These commits contain the nested `issues/open/<issue>/SERIES.md` indexes, ten `repo: framework` leaves, preserved serial dependencies, explicit phase mapping, and current resume instructions.

The two folders here preserve the original framework planning, implementation, review and run-status files without rewriting them. Recovered candidate code is retained in this repository under the `migration/legacy-*` refs named by the control migration record. No new review or verification is implied by archival.

`reported-completions/` holds the eleven historical state-only entries with their committed broadcast receipts and individual provenance. They are not active leaves and their receipts are not new merge certificates.

Both reconciler loops remain stopped until branch recovery, whole-leaf contracts and deployment are complete. This archive removes duplicate active membership. It does not authorize dropping source requirements or unfinished corrections.
