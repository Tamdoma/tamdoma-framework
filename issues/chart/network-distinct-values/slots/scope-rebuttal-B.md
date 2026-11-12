Q1's reason is overstated and incorrectly tagged (A,B): "every site draw runs
through one shared preview" is not my finding. The preview owns pool-dependent
content-plan draws. Hosting allocation runs through init.ts runInit and the
hosting ledger. Design constraints use site-design-constraint.ts drawSiteConstraint.
Legacy visual allocation uses variant-assignment.ts ensureNetworkAssignments.
These are separate allocation paths, as map-B V9-V11 records.

Replace that reason with: "Content-plan draws already share a network preview.
Existing exclusive allocations have their own reservations and refusals.
No failing uncovered exclusive-allocation case is known after #564."
Do not imply that one pool-build refusal covers every site value or reuse policy.

Q1's stated cost, "a future draw written outside the shared preview is found only
on a real network," is also too strong. Source review and a production-path test
can catch it. The actual cost is that separate allocation policies remain separate,
and a new producer needs the appropriate reservation and proof.
