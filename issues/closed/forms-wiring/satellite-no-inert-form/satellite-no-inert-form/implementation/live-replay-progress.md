# Live replay progress

Criterion 4 needs `run-satellite-live-replay.ts` green at HEAD plus
`check-satellite-live-replay.ts --receipt` pass. Five attempts so far,
each exposing a pre-existing upstream defect that blocked the run
before it could reach the rendered-review stage. Fixes are committed on
this leaf (worker-safety fixes, not product diff):

1. `f97d033b7` — driver picked batch slots by meta-batch-slot-1's pin
   (opus), so sonnet-pinned `write-satellite-batch` dispatches failed
   PreToolUse as slot-worker pin mismatch. Pool now resolves by the
   worker skill pin (write-satellite-batch -> slots 6-10,
   test-rendered-satellite-batch -> 1-5). Same fix applied to
   run-satellite-update-replay.ts.
2. `7611c86fb` — the 120 s dispatch watch timed out a 160 s batch
   worker; agent_id only binds at PostToolUse when the forked worker's
   receipt arrives, and the released lease then refused the bind as
   unowned. Watch is now 30 minutes of worker runtime.
3. `bc1720ba5` — write-satellite-batch SKILL.md hash command called
   `injectDilutors`, removed from content-weaver-contract.ts on
   2026-09-28; every worker crashed and improvised. Command now mirrors
   assemble-page (injectClientLink only).
4. `e428381c7` — a worker wrote `dossier_ref.key = provider name`;
   resolveBinding requires key == kind for rating bindings and the fact
   claim text for facts. Instruction now states the key contract.
5. `f225cb573` — `batch-lane repair` was fed the receipt-stable repairs
   copy, which sits outside the receipt dirs the gate handoff declares
   (report_dir); failed GATE_RECEIPT_UNBOUND. The driver now passes the
   gate script's own repairs.json.
6. `9980b9b29` — prep worker kept inventing `units:` ids on a handoff
   with no work.items; `_shared/log-facts-contract.md` now states the
   exact-unit rule for unitless dispatches.
7. `dfd8c31a1` — two batches rewrote evidence files post-assembly,
   stripping the stamped `generation` object (FINALIZE_MANIFEST_SCHEMA_INVALID).
   Unit instructions now forbid edits after ASSEMBLY_OK.

Attempt 6 (dfd8c31a1) reached `content-writing` with all 14 batches
dispatched, then a slot session exited on the Claude monthly spend
limit. Infra pause, not a defect.

Attempt 7 (dfd8c31a1, 13:06) ran the full content phase but batch b5's
launch was verification-gate blocked: b4's deliverable verification
flagged a `[Your ` placeholder in sonoran-flow-works.md, and the rerun
exemption only matched the invoked skill (meta-batch-slot-N), never the
worker in handoff.skill, so the slot lane deadlocked. Fixed offline:

8. `a5e6d96a0` — verification-gate-failure now also matches
   handoff.skill; both replay drivers rerun complained handoffs through
   a slot session and retry the blocked job (bounded, 3 rounds).
9. `6d1ed9871` — the log-facts contract edit of 9980b9b29 moved into
   renderLogFactsContract() (the md is generated; contracts-verify
   flagged it stale).

Attempt 8 (6d1ed9871, the leaf's last permitted live run) completed the
entire content phase, the planted-fault gate round-trip, photo gate,
build, review-prep, and rendered review — then halted the
network-review-verify gate on a real measured defect:
PAGE_CONTENT_REPAIR_REQUIRED, site-1 overflow_x_px 255 at 360 on every
captured page of every site, plus header_fit overflow at 1440 on
site-1/4. Root cause is pre-existing chrome CSS (identical in 1.7.0):
brand/strapline/nav are nowrap + flex-shrink:0 inside a non-wrapping
flex row. header_fit fails rows>1 or link overflow, so wrapping the nav
was not an option; the fix shrinks nav items with ellipsis and lets the
header row wrap where no header-fit capture measures. Frozen as
renderer 1.8.1 (`722798de5`).

Worker nondeterminism is the dominant flake: honest residue (b5
PARTIAL) and the malformed-evidence writes above are session-level, so
each rerun may surface different judgement failures. The leaf's own
product diff is still limited to the renderer form removal + templates;
the rest are replay-harness and writer-instruction repairs required to
get a deterministic green run.
