# Fourth final-shape check: lane-contract (slot B or C)

Your third check is at /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-purchase-lane/slots/lane-contract-final3-check-<your slot>.md. Check only the [corr4] lines. Disagreements only, with evidence, or "none".

Reading rule: read process text by named section only, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session; unread, changed or compaction-lost content stays readable, and the full source stays allowed when the source is the subject of the work. Cite sections by name, never line ranges.

- [corr4] In-run reservation: when registerDomain returns CF_REGISTRATION_PENDING or CF_REGISTRATION_ACTION_REQUIRED for a site POSTed in this run, runRendererPurchase still pushes that site's selection into this run's selections before recording the halted outcome, so later sites in the same run are capped against it. CF_REGISTRATION_REJECTED and POST-level failures push nothing.
- [corr4] The halted outcome variant gains context (the DomainPurchaseHalt or DeployHalt context record); haltOutcome copies it; the run log records code, message and context.
- [corr4] Recorded gap, corrected: caps reset at the start of every run, so purchases split across runs can exceed max_network_spend or max_account_spend in total at unchanged prices. Recorded for a later door, not built here.

Return to exactly one file, editing nothing else:
- slot B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-purchase-lane/slots/lane-contract-final4-check-B.md
- slot C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-purchase-lane/slots/lane-contract-final4-check-C.md
