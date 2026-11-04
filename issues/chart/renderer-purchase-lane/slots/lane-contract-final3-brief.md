# Third final-shape check: lane-contract (slot B or C)

Your second check is at /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-purchase-lane/slots/lane-contract-final2-check-<your slot>.md. A simplifies instead of extending. Check only the [corr3] lines: does any break something, contradict code or docs, or leave an implementer guessing? Disagreements only, with evidence, or "none".

Reading rule: read process text by named section only, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session; unread, changed or compaction-lost content stays readable, and the full source stays allowed when the source is the subject of the work. Cite sections by name, never line ranges.

- [corr3] Caps across reruns leave this leaf. Caps stay per run, as today. Reason: the approval binds the exact name, mode and account per site (checkPurchaseApproval), the purchase pass buys only that planned name, and the registrar sells a name once, so a rerun cannot buy more names than were approved. The only exposure is a price change between runs on names already approved. That gap is recorded for a later door, not built here. Withdrawn with it: the beforeRegister hook, the pre-POST registering log, gate_handoff_id in the purchase log type and schema, and the caps seed rule.
- [corr3] Reconcile succeeded (no POST this run) yields a new outcome variant reconciled {site_id, domain, terminal_status: 'succeeded'} with no cost. pendingNetworkDomains counts it as success. The outcome callback writes ledger domain.status purchased and a purchase log whose registration_response records succeeded and which carries no approval price, since none is known.
- [corr3] Halted outcomes write no purchase log and no ledger change; the script's run log at input log_path records each halt code with its context. per-network.md renderer step 8 (rename 08-domain on halt) is unchanged.
- [corr3] A persistence error in the outcome callback (any thrown error, including a plain Error from a write) propagates out of runRendererPurchase and stops the run before any later site's POST; the script writes HALT with the error to its run log and exits non-zero. The paid site that was not saved is recovered on rerun by the reconcile read.
- Kept from [corr2]: the awaiting-activation list excludes DOMAIN_READY_STATES; pending, in_progress, blocked and absent or unrecognized states keep polling and exhaustion halts CF_REGISTRATION_PENDING with the last raw state; action_required halts CF_REGISTRATION_ACTION_REQUIRED at first sight; failed halts CF_REGISTRATION_REJECTED; only succeeded is success.

Return to exactly one file, editing nothing else:
- slot B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-purchase-lane/slots/lane-contract-final3-check-B.md
- slot C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-purchase-lane/slots/lane-contract-final3-check-C.md
