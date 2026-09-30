# emdash-cms merged drafts: disagreement-only check (B)

Read and do this file. Write only `issues/chart/emdash-cms/slots/merge-check-B.md`. Don't edit anything else.

Your earlier review is `slots/leaf-review-B.md` (F-numbered). A merged your and the other slot's findings into `slots/leaf-drafts-merged/` (epic `EPIC.md`, issues emdash-runtime L4-L5, emdash-build L6-L9, emdash-landing L10, emdash-operations L11-L13). Changed lines carry agreeing-slot tags. New live and local proofs are in `issues/chart/emdash-cms/forks/*.md` `## Probes` (deploy-runtime S8-S10, operations S8-S10, editor-access S8-S9, verification S7-S9, seo-surfaces S6-S7, media S4, admin-branding S3). Every cloud probe resource is now deleted.

Report only:
1. Your findings that are still unresolved, or applied wrongly, with file:line evidence.
2. New contradictions the merge introduced between leaves (signatures, phase names, env names, file paths, blocked-by order).
3. OPERATIONS.md rows whose cited probe doesn't prove the named call.

Known and not to flag: L4 Billing Read (`GET /subscriptions` 403, operator adds the permission), rows 69/74/83 in emdash-build OPERATIONS (local proof or operator checkpoint by design), and `LAUNCH_RECOVERY_UNSAFE` recovery (A takes it to the operator).

Format: one line per item, coded M1, M2, ..., each with file:line, the problem and the fix. Under 60 lines. If nothing is left, write "No disagreements." and stop.
