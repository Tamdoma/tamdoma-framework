# Brief: rework-entry-phases

## What

A satellite-network-v2 network waiting at `network-human-gate` gets a sanctioned way back to the earliest step a gate-found defect touches, and walks forward to the same gate again.

1. `.claude/workspaces/seo/blueprints/satellite-network-v2.md` declares `entry_phases: [content-review, network-photo-gate, network-build, review-prep]`, and its `## Entry` prose names them. `.claude/workflow/scripts/test-satellite-network-blueprint.ts` replaces its string equality on `entry_phases` with a behavioral check: each declared entry resolves through `resolveBlueprintEntryIndex` and an undeclared phase is refused (C,A).
2. A `content-review` phase entered through `enter-blueprint.ts --at content-review` has a predecessor handoff for the `write-review-copy` satellite lane without a completed `content-finalize` dispatch in the new walk, and the lane's deterministic scripts (`assemble-page.ts`, `finalize-network.ts`, `check-review-edit.ts`) accept an edited, already-built network (B,A).
3. `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` accepts a third reply, `keep`, that runs every existing placement through the same validation a `done` reply gets and re-records `_content_hashes` from the current page bodies; a site with no existing placements gets the empty document `skip` writes (C,A).
4. `.claude/workspaces/seo/satellite-network/runbook.md` gains a Rework section: rework is entry from the gate; which entry fits which defect; the `RESUME`-then-entry order for an already stopped gate; the existing renderer-upgrade step for renderer fixes; the walk passes the same single gate again.

## Why

Tamdoma/tamdoma-framework#347: a network at the human gate whose operator finds copy, renderer or design defects has no sanctioned way back. `entry_phases` declares `review-prep` only, so a body edit cannot reach copy review, and the operator had to stop the network.

## Done-criteria

1. With the fixture network's walk at `network-human-gate` and its gate awaiting the operator, `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at <phase>` exits 0 for each of `content-review`, `network-photo-gate`, `network-build` and `review-prep`, leaving workflow state at that phase with no checkpoint gate; `--at content-finalize` still exits 1 with `ENTRY_PHASE_NOT_DECLARED`.
2. Right after entry at `content-review` on a network that already reached the gate, a `write-review-copy` dispatch with the inputs the runbook prescribes is accepted by the Skill pretool's handoff validation, and its `previous_phase_handoff_path` names a handoff from which the satellite lane resolves that network's `network_root`.
3. On that built network with one `bodies/<slug>.body.md` edited, the satellite lane's script sequence (`assemble-page.ts` to `ASSEMBLY_OK`, `finalize-network.ts`, `check-review-edit.ts check satellite`) exits successfully and leaves the page's evidence draft and weave manifest entry carrying the edited body's `generation.body_sha256`; a following `content-verify` reports no `body_hash_mismatch` for that page (B,A).
4. On a network whose placed page bodies changed after photo placement, `photo-gate.ts --network <id> --reply keep` writes each placed site's `photos.json` with the same entries and `_content_hashes` equal to the current body hashes, and a following `network-build` does not halt `PHOTO_PLACEMENT_STALE`; a site without placements gets the same document `skip` writes. When a placement's page or section target no longer exists, `keep` halts with the code `done` uses for that case, naming site and page, and writes no `photos.json` (C,A).
5. The runbook Rework section states each item of What 4 (C,A: reject skill text dropped from this criterion, it never claims to be the way back).
