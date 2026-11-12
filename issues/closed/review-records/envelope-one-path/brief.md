# Brief: envelope-one-path

## What

Give the rendered-review envelope one path. `reviewEnvelopePath(networkRoot)` moves to `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` and is exported. `verify-rendered-review.ts` removes and writes the envelope there, takes the network id only from the gate handoff's `inputs.network_id`, and stops calling `gateRunDir`. `gate-repairs.ts` `gateReceiptDirs` puts that envelope's directory first for the `network-review-verify` gate, so `advance-phase.ts` finds it whatever the handoff's outputs hold. Every other reader of the path derives it from the same function. The gate log stamp's `repairs` count becomes the envelope's `repairs.length`, which includes design repairs.

## Why

Tamdoma/tamdoma-framework#589: the writer follows handoff output fallbacks (`gateRunDir`) while approval, STATUS, discard and the design acceptance record read a fixed `<network_root>/08-review/repairs.json`. A blueprint-shaped gate handoff, which carries no `report_dir` or `run_dir`, sends the write to `<deliverable_dir>/_variant-review`; the phase close finds it there by `gate_handoff_id`, while approval halts `SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID` and STATUS shows no review, because they read the fixed path. (A,B,D) Tamdoma/tamdoma-framework#610: the stamp counts only the non-design repairs, so the log under-reports what the envelope holds.

## Done-criteria

1. A blueprint-shaped gate handoff (phase `network-review-verify`, `inputs.network_id` set, no `report_dir` or `run_dir`, `deliverable_dir` not `08-review`) run through the verify writer on a fixture network writes `<network_root>/08-review/repairs.json`, `advance-phase.ts` closes the phase from that file bound by `gate_handoff_id`, and `/satellite-approve`'s gate resolution accepts it. Before the change the same handoff writes under `_variant-review` and approval refuses. (A,B,C,D)
2. After an accepted verify round, a rerun that halts before its envelope write leaves no file at the envelope path, and `/satellite-approve`'s gate resolution refuses instead of approving the older envelope.
3. On the fixture network, STATUS, the discard step and the design acceptance `review_record` all reach the envelope the writer wrote, and `satellite-trial-ledger.ts` resolves the same directory inside a captured consumer root.
4. The gate log stamp's `repairs` count equals the final envelope's `repairs.length`, with and without design repairs. (A,B,C,D)
5. A gate handoff without a non-empty string `inputs.network_id` is refused by the writer with `INVALID_GATE_HANDOFF` and no CLI fallback, (A,D) `gateReceiptDirs` adds no candidate for it and does not throw, and other gates' receipt directories are unchanged.
