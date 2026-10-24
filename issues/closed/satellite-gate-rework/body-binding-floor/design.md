# Design: body-binding-floor

## Binding decisions, verbatim



- Q1 (1a): rework is entry from the gate: the operator types `/admin-select-blueprint satellite-network-v2` with `--at <phase>` (or `enter-blueprint.ts --bind network_id=<id> --at <phase>`); entry clears the gate and dispatch records and writes the walk receipt as today. `/satellite-reject` is not part of rework. When the gate was already stopped, the runbook order is `RESUME` then entry, so no stopped gate is cleared without `RESUME`. No new command, no gate back-edge, no new refusal in `enterBlueprintChecked`. Reason: the mechanism exists and replay C4 proves it; fewest moving parts. Rejected: 1b reject-first (extra step, records a cycle `gate_intent` the rebuild makes stale); 1c new command or back-edge (duplicate path; shared checkpoint change). Standing dissent: C prefers reject (no sites) before entry so a stopped gate blocks Skills until the deliberate entry; B accepts direct entry from an awaiting gate and requires `RESUME` for a stopped one (met by the runbook order).
- Q2 (2a): `entry_phases: [content-review, network-photo-gate, network-build, review-prep]`. Binding avoidance: (i) an entered `content-review` gets its predecessor handoff from `network_id` and the network's files, not from a completed predecessor dispatch; (ii) a re-run photo gate offers a reply that keeps every existing placement and re-records `_content_hashes` from current bodies, so the operator need not re-place photos and `skip` is never the only way through; (iii) the runbook names the existing renderer-upgrade step for renderer rework, since `resolveRendererVersion` keeps the recorded version; (iv) `test-satellite-network-blueprint.ts` pins the new list. Rejected: 2b every phase (regenerates reviewed copy, model cost no gate defect needs); content-review only (renderer fixes pay for copy review).
- Q3 (3a): operator picks the phase. One shared check refuses when a site page body's hash differs from the hash its assembled page was bound to, naming the site, page and `content-review` as the entry that fixes it; called by `network-build` and by approve's `assertReviewedBuilds`. A build refused by that check leaves the walk enterable at `content-review` without marking unfinished work successful. Who edits bodies: the operator at the gate before entry or the reviewer inside content-review; both pass through content-review, which reviews and rebinds. Cost: an edit hand-reassembled without review is indistinguishable from reviewed copy; this is the operator trust boundary. Rejected: 3b copy-review receipt (self-written, proves what the binding proves, new schema); 3c script-computed phase (blind to renderer code fixes and to edits not yet made). Standing dissent: B holds that binding does not prove review happened.
- Q4 (4a): keep later evidence; hash checks judge it; STATUS regenerates at verify; approve never reads STATUS. Rejected: 4b delete or archive (loses baselines, forces re-review of identical rebuilds). Standing dissent: B wanted envelope and STATUS invalidated at entry.
- Lock reading: "nothing is rebuilt after the human gate" (satellite-network-simplify Q33) means after approval; rework returns before approval and passes the same single gate again.

Correction appended 2026-10-21 (A's, under autopilot, after leaf review slots/leaf-review-B.md and slots/leaf-review-C.md): Q2 (iv) becomes a behavioral check: each declared entry resolves through `resolveBlueprintEntryIndex` and an undeclared phase is refused, with no hand-copied list (C). Q3: the body-binding check recomputes each page's final body from `bodies/<slug>.body.md` through `assemble-page.ts`'s exported transform and compares it with `generation.body_sha256`, because content-verify hashes the assembled page and never reads the body file (B,C); it runs inside `assertReviewedBuilds`, so reject's kept-set check refuses too (B,C). Photo-gate `keep` revalidates existing entries as `done` does, and a site without placements gets the empty document `skip` writes (C).

Exclusions: Q1 and Q2 (entry phases, entered content-review handoff, photo-gate `keep`, runbook Rework section) belong to leaf `rework-entry-phases` (same issue); this leaf does not depend on them, and criterion 5 uses the already-declared `review-prep` entry. Q4 needs no code here.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: writer and checker share one rule definition, so assembly and the check call one exported transform and no copy of it remains (B,C,A). Each criterion is proven at the script boundary on the existing checked-in satellite fixture network or the fixtures `verify-network`, `render-sites` and the approve script already use; editing a body inside the test is fixture setup. Each new refusal shows its test red before the call site exists; one deliberate break (comparing against the manifest only, or skipping one call site) turns a test red. Existing assemble-page tests plus a before/after byte comparison prove criterion 4. No live replay or model run is required.

## Leaf architecture

Owned surfaces:

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`: export the pure source-to-final-body transform (`injectClientLink`, sentinel removal, normalization that form `finalBody`) and use it in `assemble`; `body-binding-floor` and `rework-entry-phases` both touch this file without a dependency (B,C,A).
- The shared check (location chosen by the plan: `.claude/skills/_shared/libraries/` or `.claude/workspaces/seo/satellite-network/lib/`): input network id and site ids; output site, page and stale binding (evidence, manifest) (C,A).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`renderSites`) or the build entry the `network-build` route runs: one call over the target sites before any site renders.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` `assertReviewedBuilds`: one call over its `onlySiteIds` scope (B,C,A).
- Halt-code registration wherever the satellite halt codes are listed (plan locates it).

Changed state and its consumers:

- Build halts earlier on a stale body. Consumers: the `network-build` route in `dev-render-satellite/SKILL.md`, and dispatch completion: `.claude/hooks/posttool/skill-completion.ts` `finalizeDispatchRecord` finalizes a HALT result with outcome `blocked` and `completed_at`, which `enterBlueprintChecked` treats as finished; no hook change is planned, criterion 5 proves it (C,A). The unfinished-record refusal in `enterBlueprintChecked` does not depend on the entry phase, so the `review-prep` entry proves what a `content-review` entry needs once `rework-entry-phases` declares it (A).
- `assertReviewedBuilds` refuses earlier. Consumers: plain approve, `approveSatelliteGateFromIntent`, and `admin-satellite-reject/scripts/resolve-gate.ts` `rejectSatelliteGate` for kept sites, which now refuses before recording `gate_intent` (B,C,A). `admin-satellite-approve/SKILL.md` and `admin-satellite-reject/SKILL.md` name the new refusal.
- Update-cycle networks: `assemble-page.ts` `SOURCE_CHANGED` and `finalize-network.ts` bound hashes stay as they are; the check reads the same `generation.body_sha256` those flows write. Open for the plan: confirm a cycle network whose open-cycle pages were reassembled passes the check.
- content-verify (`verify-network.ts` `checkPage`) is unchanged and keeps its assembled-page check (B,A).

Exclusions: no copy-review receipt and no STATUS change (Q3, Q4). `enterBlueprintChecked` and `skill-completion.ts` are unchanged. Entry phases, the photo gate and the runbook are owned by `rework-entry-phases`.
