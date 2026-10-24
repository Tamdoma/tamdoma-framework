# Rework route from the human gate

## Question

Q1. How does a network stopped at `network-human-gate` get back to an earlier phase? Options seen so far: (a) keep the existing two steps, `/satellite-reject` resolving `stop` then `enter-blueprint.ts --at <phase>`, and declare more `entry_phases`; (b) one new operator command that resolves the gate `stop` and enters the chosen phase in one step; (c) a back-edge in the gate itself (the checkpoint resolves to a named earlier phase instead of approve or stop).

Q2. Which phases become sanctioned re-entry points? The defects found at a real gate were copy (body headings, #343), renderer output (404 repeat, #346) and design (#344). Options seen so far: `content-review` and `network-build` added beside `review-prep`; every phase after `foundation-init`; `content-review` only.

Q3. Who picks the re-entry phase, and what stops a pick that is too late (for example entering at `network-build` after a body edit, so the edit is never copy-reviewed)? Options seen so far: the operator picks and existing hash checks downstream catch a too-late pick; a script computes the earliest phase whose recorded input hashes changed and entry uses it; the operator picks and entry refuses when a script finds an earlier changed phase.

Q4. What happens to the evidence written after the re-entry phase (review records, build records, rendered-review envelope, gate STATUS)? Options seen so far: keep it and let the hash checks judge it (review freshness, build input hashes, photo placement hashes); delete or archive it at entry so nothing stale can be read.

### Carries

- Lock (satellite-network-simplify, CHART.md Destination): "one human gate" stays.
- Lock (satellite-network-simplify forks/leaf-shape.md Q33, forks/process-shape.md amendment): the plan fixes each site domain approved with the plan, and "nothing is rebuilt after the human gate".
- review-freshness (handed off and closed on main): rendered-review freshness is hash-only (`fresh | missing | stale`) for passed and failed reviews; `rendered-review-verify` halts `SITE_REVIEW_STALE` / `PEER_REVIEW_STALE` on a hash mismatch.
- #326 (closed): photo gate re-recording content hashes after a post-gate edit.
- `admin-satellite-reject` Must Not: resolve `approve` on the 0.4.0 update-cycle path; clear a stopped gate without the operator typing `RESUME`.
- Related charts: issues/chart/satellite-page-structure (#343 headings), issues/chart/satellite-visual-design (#344), issues/chart/review-freshness.

## Findings

A's facts at origin/main 042d4644d (2026-10-21, better-than-training, inspected code):

- `entry_phases: [review-prep]` is a declaration check only: `resolveBlueprintEntryIndex` (.claude/hooks/infrastructure/phase-actor.ts) returns `undeclared` for any other `--at`, and `enterBlueprintChecked` (.claude/hooks/infrastructure/hook-state-checkpoint.ts) refuses `ENTRY_PHASE_NOT_DECLARED`. Entry refuses while blueprint records are unfinished, writes a walk receipt, deletes blueprint records and `checkpoint_gate`, and sets `current_phase_index` to the entry phase.
- The update-loop replay already proves reject then re-enter: `run-satellite-update-replay.ts` stage C4 runs `resolve-gate.ts` with a site, reads `reenter: "review-prep"`, runs `enter-blueprint --at review-prep`, drives review-prep to the gate, then `admin-satellite-approve --from-recorded-intent`.
- `resolve-gate.ts` returns `reenter: 'review-prep' | null` only on a 0.4.0 ledger with an update cycle; the 0.3.0 path and a renderer ledger with no cycle return void after `stop` (no sites) or `approve` (sites named).
- `user-phase-gate` (.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts) blocks the Skill tool while the current phase's actor is `user`, with no exemption list.
- `network-build` halts `PHOTO_PLACEMENT_STALE` when a page body hash differs from the hash recorded at photo placement (dev-render-satellite/scripts/site-dist.ts). Build records hold 12 input hashes including `content` (_shared/libraries/build-record.ts, `staleBuildInputs`).
- `prepare-rendered-review.ts` marks a unit `review_only` when `site-review.json` exists and resumes a stored request only when its requirements fingerprint matches.

## Taken

A's pick under autopilot (2026-10-21T19:40Z), not operator words: 1a 2a 3a 4a. Merged notes: [slots/rework-route-merged.md](../slots/rework-route-merged.md); rebuttals slots/rework-route-rebuttal-B.md, slots/rework-route-rebuttal-C.md.

- Q1 (1a): rework is entry from the gate: the operator types `/admin-select-blueprint satellite-network-v2` with `--at <phase>` (or `enter-blueprint.ts --bind network_id=<id> --at <phase>`); entry clears the gate and dispatch records and writes the walk receipt as today. `/satellite-reject` is not part of rework. When the gate was already stopped, the runbook order is `RESUME` then entry, so no stopped gate is cleared without `RESUME`. No new command, no gate back-edge, no new refusal in `enterBlueprintChecked`. Reason: the mechanism exists and replay C4 proves it; fewest moving parts. Rejected: 1b reject-first (extra step, records a cycle `gate_intent` the rebuild makes stale); 1c new command or back-edge (duplicate path; shared checkpoint change). Standing dissent: C prefers reject (no sites) before entry so a stopped gate blocks Skills until the deliberate entry; B accepts direct entry from an awaiting gate and requires `RESUME` for a stopped one (met by the runbook order).
- Q2 (2a): `entry_phases: [content-review, network-photo-gate, network-build, review-prep]`. Binding avoidance: (i) an entered `content-review` gets its predecessor handoff from `network_id` and the network's files, not from a completed predecessor dispatch; (ii) a re-run photo gate offers a reply that keeps every existing placement and re-records `_content_hashes` from current bodies, so the operator need not re-place photos and `skip` is never the only way through; (iii) the runbook names the existing renderer-upgrade step for renderer rework, since `resolveRendererVersion` keeps the recorded version; (iv) `test-satellite-network-blueprint.ts` pins the new list. Rejected: 2b every phase (regenerates reviewed copy, model cost no gate defect needs); content-review only (renderer fixes pay for copy review).
- Q3 (3a): operator picks the phase. One shared check refuses when a site page body's hash differs from the hash its assembled page was bound to, naming the site, page and `content-review` as the entry that fixes it; called by `network-build` and by approve's `assertReviewedBuilds`. A build refused by that check leaves the walk enterable at `content-review` without marking unfinished work successful. Who edits bodies: the operator at the gate before entry or the reviewer inside content-review; both pass through content-review, which reviews and rebinds. Cost: an edit hand-reassembled without review is indistinguishable from reviewed copy; this is the operator trust boundary. Rejected: 3b copy-review receipt (self-written, proves what the binding proves, new schema); 3c script-computed phase (blind to renderer code fixes and to edits not yet made). Standing dissent: B holds that binding does not prove review happened.
- Q4 (4a): keep later evidence; hash checks judge it; STATUS regenerates at verify; approve never reads STATUS. Rejected: 4b delete or archive (loses baselines, forces re-review of identical rebuilds). Standing dissent: B wanted envelope and STATUS invalidated at entry.
- Lock reading: "nothing is rebuilt after the human gate" (satellite-network-simplify Q33) means after approval; rework returns before approval and passes the same single gate again.

Correction appended 2026-10-21 (A's, under autopilot, after leaf review slots/leaf-review-B.md and slots/leaf-review-C.md): Q2 (iv) becomes a behavioral check: each declared entry resolves through `resolveBlueprintEntryIndex` and an undeclared phase is refused, with no hand-copied list (C). Q3: the body-binding check recomputes each page's final body from `bodies/<slug>.body.md` through `assemble-page.ts`'s exported transform and compares it with `generation.body_sha256`, because content-verify hashes the assembled page and never reads the body file (B,C); it runs inside `assertReviewedBuilds`, so reject's kept-set check refuses too (B,C). Photo-gate `keep` revalidates existing entries as `done` does, and a site without placements gets the empty document `skip` writes (C).
