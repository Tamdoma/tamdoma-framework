# Final-shape check brief: lane-contract, autopilot pick 1a 2a 3a (slot B or C)

A picked 1a 2a 3a. Below is the proposed final shape. Lines marked [corr] are corrections against /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-purchase-lane/slots/lane-contract-merged.md. Run one focused check: does any marked line break something, contradict code or Cloudflare docs, or leave an implementer guessing? Return disagreements only, with evidence, or "none".

Reading rule: read process text by named section only, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session; unread, changed or compaction-lost content stays readable, and the full source stays allowed when the source is the subject of the work. Cite sections by name, never line ranges.

## Final shape

Q1 (1a). New scripts/run-renderer-purchase.ts <input-json> in dev-cf-domain-purchase, input {config_path, ledger_path, network_root, log_path}. Loads and validates config and ledger, requires the 0.4.0 contract, resolves tokens with resolveSecret, wires registrarPurchaseDeps, calls runRendererPurchase with a new optional per-site outcome callback. Callback persists at once: registered -> ledger domain.status purchased, purchase log and purchase index; adopted -> configured plus current_state domain_ready (legal transition checked, buildAdoptionPurchaseLog); halted -> purchase log records code, no ledger write. Terminal rule assertNetworkPurchaseComplete; exit non-zero on halt or incomplete.
- [corr] The script writes its own run log to input log_path (DONE or HALT with outcome JSON, legacy shape); the worker never passes the skill's declared outputs.log_path as log_path, and the worker still writes the skill log.
- [corr] Every run's output lists sites with domain.status purchased and current_state not domain_ready (awaiting activation), including sites bought in earlier runs, so the written activation step has one checked-in source of which sites need it.
- Locks, preflight confirmations, zone and activation for new domains stay prose. per-network.md renderer steps, cf-registrar-register.md renderer line and adopt-existing-zone.md point at the script in the same leaf.

Q2 (2a). parseAvailabilityResult reads result.domains[] only; Number() on cost strings; a cost not finite and above zero gives pricing null. registration-status reads result.state only. registrationRequestWithLookupRetry's ambiguous-POST check and the rerun reconcile read registration-status for that domain on that account; lookupExisting is no longer used by either lane. Captured real replies (domain-check registrable, domain-check taken or premium, status succeeded on an owned domain, status no-workflow on an unowned name) replace docs-fixture domain-check.json and sit beside it; the stub loads them; empirical-verification-decisions.json is updated truthfully. Halt context keeps the provider error body.

Q3 (3a).
- [corr] States: succeeded -> success; failed -> CF_REGISTRATION_REJECTED; action_required -> halt at first sight CF_REGISTRATION_ACTION_REQUIRED carrying context.action; in_progress and blocked -> keep polling; exhaustion (10 x 2 s, unchanged) -> CF_REGISTRATION_PENDING carrying the last state. Both new codes join HALT_CODES.
- [corr] Before any POST in a run, a reconcile pass reads registration-status for every pending new-mode site: succeeded -> registered outcome without POST; in_progress or blocked -> poll, then the state rules; action_required or failed -> halt; no-workflow -> purchase pass as today.
- [corr] Before each POST the script writes the site's purchase log with the quoted price and status registering.
- [corr] Caps: the purchase pass seeds its priced selections with every site under the same approval (gate_handoff_id) that is proven bought (ledger purchased or configured, or reconciled succeeded) or still unresolved (reconciled in_progress, blocked or action_required), each priced from its purchase log; proven failed and no-workflow attempts are not counted, and no attempt counts twice. A counted site with no recorded price halts every further billable POST in the run.

Return to exactly one file, editing nothing else:
- slot B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-purchase-lane/slots/lane-contract-final-check-B.md
- slot C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-purchase-lane/slots/lane-contract-final-check-C.md
