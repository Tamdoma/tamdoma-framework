# Design: rework-entry-phases

## Binding decisions, verbatim

From [rework-route](issues/chart/satellite-gate-rework/forks/rework-route.md) `## Taken`, A's pick under autopilot (2026-10-21), not operator words:

- Q1 (1a): rework is entry from the gate: the operator types `/admin-select-blueprint satellite-network-v2` with `--at <phase>` (or `enter-blueprint.ts --bind network_id=<id> --at <phase>`); entry clears the gate and dispatch records and writes the walk receipt as today. `/satellite-reject` is not part of rework. When the gate was already stopped, the runbook order is `RESUME` then entry, so no stopped gate is cleared without `RESUME`. No new command, no gate back-edge, no new refusal in `enterBlueprintChecked`. Reason: the mechanism exists and replay C4 proves it; fewest moving parts. Rejected: 1b reject-first (extra step, records a cycle `gate_intent` the rebuild makes stale); 1c new command or back-edge (duplicate path; shared checkpoint change). Standing dissent: C prefers reject (no sites) before entry so a stopped gate blocks Skills until the deliberate entry; B accepts direct entry from an awaiting gate and requires `RESUME` for a stopped one (met by the runbook order).
- Q2 (2a): `entry_phases: [content-review, network-photo-gate, network-build, review-prep]`. Binding avoidance: (i) an entered `content-review` gets its predecessor handoff from `network_id` and the network's files, not from a completed predecessor dispatch; (ii) a re-run photo gate offers a reply that keeps every existing placement and re-records `_content_hashes` from current bodies, so the operator need not re-place photos and `skip` is never the only way through; (iii) the runbook names the existing renderer-upgrade step for renderer rework, since `resolveRendererVersion` keeps the recorded version; (iv) `test-satellite-network-blueprint.ts` pins the new list. Rejected: 2b every phase (regenerates reviewed copy, model cost no gate defect needs); content-review only (renderer fixes pay for copy review).
- Q3 (3a): operator picks the phase. One shared check refuses when a site page body's hash differs from the hash its assembled page was bound to, naming the site, page and `content-review` as the entry that fixes it; called by `network-build` and by approve's `assertReviewedBuilds`. A build refused by that check leaves the walk enterable at `content-review` without marking unfinished work successful. Who edits bodies: the operator at the gate before entry or the reviewer inside content-review; both pass through content-review, which reviews and rebinds. Cost: an edit hand-reassembled without review is indistinguishable from reviewed copy; this is the operator trust boundary. Rejected: 3b copy-review receipt (self-written, proves what the binding proves, new schema); 3c script-computed phase (blind to renderer code fixes and to edits not yet made). Standing dissent: B holds that binding does not prove review happened.
- Q4 (4a): keep later evidence; hash checks judge it; STATUS regenerates at verify; approve never reads STATUS. Rejected: 4b delete or archive (loses baselines, forces re-review of identical rebuilds). Standing dissent: B wanted envelope and STATUS invalidated at entry.
- Lock reading: "nothing is rebuilt after the human gate" (satellite-network-simplify Q33) means after approval; rework returns before approval and passes the same single gate again.

Correction appended 2026-10-21 (A's, under autopilot, after leaf review slots/leaf-review-B.md and slots/leaf-review-C.md): Q2 (iv) becomes a behavioral check: each declared entry resolves through `resolveBlueprintEntryIndex` and an undeclared phase is refused, with no hand-copied list (C). Q3: the body-binding check recomputes each page's final body from `bodies/<slug>.body.md` through `assemble-page.ts`'s exported transform and compares it with `generation.body_sha256`, because content-verify hashes the assembled page and never reads the body file (B,C); it runs inside `assertReviewedBuilds`, so reject's kept-set check refuses too (B,C). Photo-gate `keep` revalidates existing entries as `done` does, and a site without placements gets the empty document `skip` writes (C).

Exclusions: Q3's body-binding check at `network-build` and approve belongs to leaf `body-binding-floor` (same issue); this leaf neither adds nor depends on it. Q4 needs no code here: later evidence is kept as today.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: no auth, secrets, outside calls or model runs. Each criterion is proven at the real script or hook boundary on the existing checked-in satellite fixture network (`test:satellite-fixture-network` surface) or the fixtures the touched scripts already use; walk state is set up with the existing hook-state helpers inside the test, which is fixture setup, not machinery. Criterion 1 is proven by entry tests that read the declared list from the blueprint through `parseBlueprintEntryPhases`, with no hand-copied list (C,A). The `keep` reply shows its test red before the reply exists, and one deliberate break (re-recording hashes from stale bodies) turns it red. No live replay (`replay:satellite-update`) is required to merge.

## Leaf architecture

Owned surfaces:

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`: `entry_phases` and `## Entry`.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`: the `entry_phases` assertion.
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`: reply parsing and `runPhotoGate` for `keep`, routing existing entries through `buildPhotosDoc` / `validatePhotoEntries`; `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` (reply inputs, CLI line, procedure) and `.claude/skills/dev-render-satellite/SKILL.md` route text naming the reply (C,A).
- Rerun corrections, only as criterion 3 requires, in `.claude/skills/write-satellite-content/scripts/assemble-page.ts`, `finalize-network.ts` and `.claude/skills/write-review-copy/scripts/check-review-edit.ts`; leaf `body-binding-floor` also exports a pure transform from `assemble-page.ts`, an overlap of files with no dependency (B,A).
- The content-review entry handoff: Open for the plan: whether the runbook prescribes the previous walk's `content-finalize` handoff file still on disk, or a handoff built from `network_id` through `lib/network-paths.ts`; either way criterion 2 holds and no hook-level exemption is added. When the plan builds the handoff from `network_id`, `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` Input text is owned too (C,A).
- `.claude/workspaces/seo/satellite-network/runbook.md`: new Rework section; the `## Entry` and `## Satellite Network v2 Route` lines that say only `review-prep`.

Literal interfaces: `enter-blueprint.ts <blueprint> --bind network_id=<id> --at <phase>` unchanged; `photo-gate.ts --network <id> [--sites a,b] --reply done|skip|keep`.

Changed state and its consumers:

- `entry_phases` is read by `parseBlueprintEntryPhases` / `resolveBlueprintEntryIndex` (`.claude/hooks/infrastructure/phase-actor.ts`) for `enterBlueprintChecked`; no code change there. `.claude/skills/admin-select-blueprint/SKILL.md` already passes `--at` for any declared entry phase.
- `enterBlueprintChecked` refuses while any blueprint-mode record is unfinished. At the gate every phase record is complete, so entry from an awaiting gate passes (criterion 1).
- `photos.json` `_content_hashes` is consumed by `site-dist.ts` placement checks (`PHOTO_PLACEMENT_STALE`, `PHOTO_TARGET_UNRESOLVED`) in `network-build`. `keep` writes the same shape `done` writes. A site without existing placements gets the empty document `skip` writes (C,A).
- An entered `content-review` runs the satellite lane, which reruns `assemble-page.ts` and `finalize-network.ts`; both rewrite evidence and manifests from current bodies. Criterion 3 requires them to accept a network that already holds finalized outputs and build records; any rerun refusal found is corrected in those scripts (B,A).
- Renderer version: `render-sites.ts` `resolveRendererVersion` keeps the recorded version unless the existing upgrade step runs; the runbook names that step and no renderer code changes.

Exclusions: `enterBlueprintChecked`, `resolveCheckpointGate`, `resumeCheckpoint` and the `user-phase-gate` rule are unchanged (Q1). `admin-satellite-reject` behavior and text are unchanged (C,A). Update-cycle networks keep their existing refusals (Off route). The body-binding check is owned by `body-binding-floor`.
