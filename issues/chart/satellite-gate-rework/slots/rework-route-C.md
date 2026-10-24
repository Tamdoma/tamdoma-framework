# Seat C blind notes: rework-route

Evidence tiers: T1 = live code/scripts at origin/main `042d4644d`, read 2026-10-21. T2 = skill/blueprint text at same rev, 2026-10-21.

## Q1. Route back from the gate

**Pick: (a) existing two steps** — `/satellite-reject` (no sites) resolves `stop`, then `enter-blueprint.ts --at <phase>` with more `entry_phases` declared. Reason: the sequence already exists and is replay-proven for `review-prep`; no new command surface. Cost: two operator acts, and raw `enter` has no gate-state guard (pitfall below).

Rejected: (b) one new command duplicates a proven sequence to save one operator act; its only real value, an early too-late refusal, is better placed at the consuming scripts (Q3), where it also protects the normal flow. (c) gate back-edge changes generic checkpoint progression (`resolveGateTransition` only advances to the next slot) for one blueprint; largest blast radius.

Evidence (T1): `enterBlueprintChecked` deletes `checkpoint_gate` unconditionally, refuses only on binding mismatch, undeclared entry phase, or unfinished dispatch records; the checkpoint-gate and user-phase-gate rules apply to Skill spawns only, so the Bash entry script is never blocked. `stop` keeps the gate record with status `stopped`; `RESUME` deletes it without moving the phase (forward-continue, a different intent). Replay AC7 runs reject → `enterBlueprint(ctx,'review-prep')` with no RESUME. On the 0.3.0/no-cycle path reject prints `DONE`, returns void, records no intent; the cycle path returns `reenter:'review-prep'|null`.

Pitfalls: `enter --at` also works mechanically from an `awaiting_user` gate (no stop record) or after approval (money may be spent). Removal: sanction only the stop-first order in the runbook; stronger removal is a refusal in `enterBlueprintChecked` when a live same-blueprint gate is not `stopped`. A stop without the enter leaves Skills blocked until RESUME or enter; that state is explicit, no removal needed.

Extra question: should `enter-blueprint` refuse re-entry while the same blueprint's gate is `awaiting_user`, for every blueprint or only this one?

## Q2. Which phases become entry points

**Pick: `content-review` and `network-build` beside `review-prep`**, and add `network-photo-gate` at the same list cost for photo-only defects. One entry per evidence layer: copy (#343), build output (#346, #344 design via renderer/assignment), rendered evidence (existing). Cost: three phases must be proven rerunnable on a built network (mostly true, below).

Rejected: every phase after `foundation-init` reopens research/plan/prep/writing, regenerates briefs and bodies, destroys reviewed content, and pays agent cost no gate defect needs. `content-review` only forces a renderer fix through copy review, verify, and a new photo-gate operator reply.

Evidence (T1/T2): verify, photo-gate, build, and review-prep take `network_id` (verify also its own gate handoff) and derive paths from it; review-prep reruns are designed (next free round, fingerprint resume). The review lane itself runs `assemble-page.ts` and `finalize-network.ts`, so no `content-finalize` entry is needed. Build reruns overwrite dist and build-record and append ledger entries; no existing-output refusal found. `test-satellite-network-blueprint.ts` pins `entry_phases === ['review-prep']` and must change.

Pitfalls: `content-review` is the one predecessor-shaped phase: `write-review-copy` requires `previous_phase_handoff_path` and its satellite lane takes `network_root` "from the previous phase handoff," which an entered walk lacks. Removal: synthesize the entry handoff from `network_id` (the blueprint already claims every phase derives paths from bindings) and prove it against handoff contract PCC-SAT2-006. The content route re-runs photo-gate: operator must reply again, `skip` clears existing placements, `done` must re-cover every placed site or halt. Removal: feed existing `photos.json` entries back as placements, or a keep-existing reply that only re-records `_content_hashes`. Built sites rebuild on the recorded `renderer_version`, so a renderer fix needs the upgrade pin file, not just build entry.

Extra question: is a photo-placement-only defect in scope, and does rework apply to 0.4.0 update-cycle networks at the gate (Q4)?

## Q3. Who picks, and the too-late guard

**Pick: operator picks; a script floor refuses when an earlier layer is stale.** Put the floor in `run-sites` and `prepare-rendered-review`, not generic `enter-blueprint`: compare bodies against weave-manifest generation/anchor hashes, and current inputs against the build record (`staleBuildInputs` exists). Reason: consumption-side refusal covers every route, including a body edit mid-walk in normal flow. Cost: one shared check, two call sites.

Rejected: operator-only with downstream hashes, because those hashes do not catch the named case (below). Script-computes-the-pick fails twice: at entry the intended edit may not exist yet (the sanctioned flow edits inside `content-review`), and a renderer-code fix changes no recorded artifact, so the script sees "nothing changed."

Evidence (T1): build input hashes cover `04-content/pages` and the weave manifest, never `bodies/`; a body-only edit entered at `network-build` renders the old assembled page and every downstream hash (dist, review freshness, approve's `SATELLITE_APPROVAL_*` checks) can stay fresh. Only `content-verify` compares bodies to evidence/manifest (`body_hash_mismatch`, `anchor_judgment_body_mismatch`), and build entry skips it. Nothing proves copy-review judgment from artifacts: the reviewer rebinds hashes and writes their own `session_id`, so hashes prove consistency, not review. Review proof is routing through the phase and its dispatch record.

Pitfalls: hand-rebound unreviewed copy is artifact-indistinguishable from reviewed copy; no hash removes this, the floor catches un-rebound edits and the rest is the operator trust boundary. A halted build dispatch may leave an unfinished record that blocks earlier re-entry (`enterBlueprintChecked` refuses those). Removal: replay case proving halt-at-build → enter `content-review`; if blocked, move the floor before dispatch opens.

Extra question: who edits bodies in the sanctioned flow, the operator at the gate before entry (as in the intake) or the review skill after entry? The runbook must name one.

## Q4. Fate of later evidence

**Pick: keep it; hash checks judge it.** Reason: the kept records are the baselines every freshness check compares against, and keeping them lets an unchanged dist skip re-capture and re-review. Cost: stale-looking files on disk between re-entry and rerun; they cannot certify anything (below).

Rejected: delete/archive at entry destroys comparison baselines (build record for `staleBuildInputs`, envelope for freshness, cycle `gate_intent` pins), forces full re-review even when a rebuild is byte-identical, needs per-phase deletion lists, and risks deleting inputs that are also evidence (evidence drafts, `photos.json`).

Evidence (T1/T2, carries): rendered-review freshness is hash-only and verify halts `SITE_REVIEW_STALE`/`PEER_REVIEW_STALE`; review-prep resumes by `requirements_fingerprint` and redispatches only unfinished units; approve re-asserts dist, build inputs, and review freshness and never reads STATUS; reject and review-verify regenerate STATUS; `enter` writes the leaving walk receipt before deleting dispatch records, so history survives re-entry.

Pitfalls: a lost body-only edit leaves all kept evidence fresh; removal is the Q3 floor (deletion would not catch it either: re-reviewing the old dist passes again). On the cycle path a rebuild invalidates `gate_intent` build/dist pins, so `--from-recorded-intent` approval halts; correct behavior, operator approves normally at the new gate.

Extra question: on a cycle network, `assemble-page` (`SOURCE_CHANGED` on `bound_body_sha256`) and verify's cycle-idea checks may reject a rework body edit outside the open cycle's ideas. Prove the cycle case in replay or scope the first cut to no-cycle networks like the intake?
