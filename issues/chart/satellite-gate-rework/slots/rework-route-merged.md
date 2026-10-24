# Merged notes: rework-route (A, B, C; origin/main 042d4644d, 2026-10-21)

Sources: slots/rework-route-A.md, slots/rework-route-B.md, slots/rework-route-C.md.

## Q1. Route back from the gate

- (a) existing mechanism, more `entry_phases` (A,B,C). Reason: `enterBlueprintChecked` already clears the gate and dispatch records and writes the walk receipt; replay stage C4 proves reject, `enter --at review-prep`, rerun, approve. Cost: operator steps documented in runbook and skills.
- RESUME before entry (B): B wants RESUME required and `enterBlueprintChecked` to refuse erasing a stopped gate. (A,C) disagree: RESUME is forward-continue without moving the phase (C), replay C4 enters with no RESUME, and the reject skill's Must Not binds that skill, not entry.
- Guard on entry from a live gate (C, optional): refuse entry while the same blueprint's gate is `awaiting_user` unless stopped. (A) no new guard.
- A's refinement after merge: `/satellite-reject` is not needed for rework. Entry deletes the gate whatever its status; reject with sites halts or discards sites, which rework does not want. Typed `/admin-select-blueprint` (argument-kind positional) passes `typed-entry.ts` and `user-phase-gate` only blocks the Skill tool, so the operator can enter from the gate.
- (b) one new command rejected (A,B,C): duplicates a proven sequence. (c) gate back-edge rejected (A,B,C): changes the generic checkpoint for one blueprint.

## Q2. Entry phases

- Add `content-review`, `network-photo-gate`, `network-build` beside `review-prep` (B,C); A had content-review and network-build and accepts photo-gate because the content route already reruns photo-gate, so its rerun is proven by the same case.
- Every phase after foundation-init rejected (A,B,C): reopens research, plan and writing, regenerates reviewed bodies. content-review only rejected (A,B,C).
- No `content-finalize` entry: the review lane runs `assemble-page.ts` and `finalize-network.ts` itself (C).
- Pitfalls and removals:
  - `write-review-copy` needs `previous_phase_handoff_path` and the satellite lane reads `network_root` from it; an entered walk has none (B,C). Removed by building the entry handoff from `network_id` against PCC-SAT2-006, proven in the end-to-end case.
  - Photo-gate rerun: `skip` clears placements, `done` must re-cover every placed site (B,C). Removed by a keep-existing path that re-records content hashes from existing `photos.json`.
  - Renderer fixes rebuild on the recorded `renderer_version` (`resolveRendererVersion`) unless the upgrade pin is set (B,C). Removed by the runbook naming the existing upgrade step for renderer rework.
  - `test-satellite-network-blueprint.ts` pins `entry_phases === ['review-prep']` (C) and must change with the list.

## Q3. Who picks, and the too-late guard

- Operator picks (A,B,C). Script-computed phase rejected (A,B,C): at entry the edit may not exist yet, and a renderer code fix changes no recorded artifact (C).
- Key evidence (B,C): build input hashes cover assembled `04-content/pages` and the weave manifest, never `bodies/`; a body edit entered at `network-build` renders the old assembled page and every downstream hash stays fresh. Only content-verify compares bodies to evidence. A's "existing hashes catch it" is wrong for this case.
- Guard options:
  - (C) one shared check refusing when a body differs from the hash its assembled page was bound to, called by network-build and review-prep. Catches un-rebound edits on every route.
  - (B) a new copy-review receipt bound to reviewed bodies, drafts, briefs and output, required before build, plus a too-late refusal at entry. (C) disagrees: the reviewer writes the hashes and session id itself, so a receipt proves consistency, not review; review proof is routing through the phase.
  - (A) a guard where content is consumed; agrees with C's placement.
- Who edits bodies (C): the intake has the operator editing at the gate; the sanctioned flow edits at the gate or inside content-review, and content-review reviews and rebinds either way.
- Halted build leaving an unfinished dispatch record blocks re-entry (C): removed by a replay case halt-at-build then enter content-review.

## Q4. Later evidence

- Keep and judge by hashes (A,C). Approve re-asserts dist, build inputs and review freshness and never reads STATUS; verify regenerates STATUS; entry writes the walk receipt first (C).
- (B) keep records but invalidate current approval/envelope references and regenerate STATUS to show rework. (A,C) the envelope is checked by hash; STATUS is regenerated at verify.
- Cycle network: a rebuild breaks `gate_intent` pins so `--from-recorded-intent` halts; the operator approves normally (C).

## Open questions

- Cycle networks (B,C): do rework entries cover a network with an open update cycle? C: `assemble-page` `SOURCE_CHANGED` and verify's cycle-idea checks may reject a body edit outside the cycle's ideas.
- Lock reading (B): "nothing is rebuilt after the human gate" means after approval; rework returns before approval.
- Upstream drift (persona, sitemap, schema, domain plan) is out of these entries (B).

## Points where slots differ

1. RESUME and a stopped-gate refusal at entry (B) vs none (A,C).
2. Copy-review receipt (B) vs body-binding floor at build and review-prep (C, A).
3. Invalidate envelope and STATUS at entry (B) vs keep (A,C).
