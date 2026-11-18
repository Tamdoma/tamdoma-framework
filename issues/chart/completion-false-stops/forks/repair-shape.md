# Repair shape: what a passed gate stays bound to, and where a phase close finds its evidence

## Question

This round settles the two choices the five maps left open. Two other repairs were already agreed by every slot: one stop rule for crashed children (#685), and dropping synthetic transcript entries from model evidence (#688). Each open choice decides what a leaf deletes and what still catches the failure it guarded.

### 1 · When a satellite site's display-copy gate passes, which files should still be able to cancel that pass before the dispatch finishes?

Today the `home-display-complete` gate is passed the whole network folder as an input. The framework hashes every file in that folder and cancels the pass if any of those bytes change, including a write by completion itself (`00-network/unit-outcomes.json`) or another site saving its own copy. So 10 of 10 dispatches stopped as "gate unrun" even though the gate passed (`verification-gates.ts:494-515`, `residue-triage.ts:458-495`, `skill-completion.ts:280,355`).

Research: better-than-training · framework HEAD fbc38bcc00, read 2026-11-18 · a probe (`scratchpad/c1/gate-tree.ts`) shows the run current right after the gate, and not current after one write to `00-network/unit-outcomes.json` · this made the options about what to hash, not about phase names.

- **1a (recommended)** Stop hashing folders passed as gate arguments. Keep hashing file arguments, the gate script, its config and each gate's own declared deliverable. For this gate that is the site's `home-display.json`, and the same goes for arch-create-analytics-config's outputs. A stale-but-passed run reports which input changed instead of "unrun". Wins because it removes the cause for every gate that takes a folder (3 in write-satellite-content, 1 in design-satellite-homepage). Cost: a later edit to a file the gate only reached through the folder no longer cancels the pass. The next lane step (`check-site-design.ts --network`) and phase close re-read those files.
- **1b** Hash only files that existed when the gate ran, so new files don't cancel it but edits do. Cost: completion edits `unit-outcomes.json`, which already exists after the first dispatch, so every later dispatch still stops.
- **1c** Each gate lists every file its script reads. Cost: a hand copy of each script's reads for 50 gate bindings that drifts, plus glob syntax for network-wide gates.

```text
1a                              1b / today
gate run binds:                 gate run binds:
  script, config, file args       whole network folder
  own deliverable                   (any write cancels)
sibling write -> still passed   sibling write -> "unrun"
```

How to choose: 1a is the safe pick unless a gate must re-judge files it reaches only through a folder. No slot found one.

Pitfalls avoided: edit-after-gate is removed by declaring each gate's own deliverable as an artifact, with a failing case where an edit to that file cancels the pass. The silent "unrun" for a stale run is removed by naming the changed input.

### 2 · After a normal homepage-design run, what should the phase close read to prove every site was designed?

design-prep deletes old handoff files on every rerun (so a folder-scanning replay never relaunches finished work), and rewrites the phase manifest to only the current round's units. On the final rerun the manifest is `units: []` and no handoff is left. advance-phase finds a dispatch record only by re-reading its handoff file, so it refuses ("matches no admitted record"). Restoring a record alone would pass while checking no site (`design-prep.ts:231-235,834-843`, `advance-phase.ts:150-170,478-505`).

Research: better-than-training · framework HEAD, read 2026-11-18; probes by slots B and E (`/tmp/completion-false-stops-e/repro702.ts` refusal reproduced again at fbc38bcc00) · B showed a completed plan record plus `units: []` allows the close with no site checked · this added the manifest half to every option.

- **2a (recommended)** Two parts. Each dispatch record stores the admission facts the close reads (mode, blueprint, phase, `manifest_path`, unit ids) when it is admitted, and advance-phase reads those, falling back to the file with a named recovery for older records. And the manifest lists the phase's full unit set (the plan plus every site), while the current round's list stays in `homepage-design-prep.json`. Wins because the record owns its identity and the close checks real sites. Cost: one stored field group, read only by the close path in this leaf.
- **2b** Stop deleting dispatched handoffs, or give them revisioned names. Cost: `run-satellite-live-replay.ts` scans that folder and would relaunch paid workers, about 15 exact-path test readers break, and the empty manifest stays.
- **2c** A new durable phase inventory beside the records. Cost: a third store that can drift from the records.

```text
2a                                   today
record: {phase, manifest, units}     record -> handoff file (deleted)
manifest: plan + all sites           manifest: units: []
close: every site checked            close: refused, or vacuous
```

How to choose: 2a, unless a reader outside advance-phase needs the stamp now. That is recorded as outside work.

Pitfalls avoided: relaunch of finished units stays removed, because prune is kept. A vacuous close is removed by a failing case where one unfinished site makes the close refuse and name that site.

Reply `1a 2a`, or a numbered free-text answer.

Challenge check: B holds 1c for this gate, because with 1a a persona or sitemap edit after the gate no longer cancels it. A's answer: no slot showed such an edit happening between the gate and the dispatch end, and the next step re-reads every site. C would also drop `manifest_path` from the display-copy handoff. D and A: once folders are not hashed, completion's write no longer matters, so that change is recorded only. B picked 2b's revisioned form together with an inventory. C's evidence that the replay runner scans the folder decided against keeping the files.

### Carries

- Signposts 2a, 3a, 4a, 5a, 6a, 7a (forks/signposts.md).
- Settled in the merged map and rebuttals (slots/map-merged.md, slots/rebuttal-*.md):
  - K1 #685: one absent-child judge shared by live and recheck. It runs in `subagentstop-skill.ts` and `posttool-skill.ts` once the worker's handback and shell obligations are met, not inside `recordAgentStop` (C's correction). It covers both orders, stop before receipt and receipt before stop (B). It passes `recovered_children` to completion. A stop that still ends suspended queues one notice through the existing notice surface, naming the conditions and `replayCommand`.
  - K2 #688: skip `<synthetic>` entries inside `collectObserved`, the one collector both paths call (E). Only a complete interval with zero real requests reads `no-model-request` (B). `<synthetic>` entries stay visible to crashed-child detection (C). No reclassification of stored mismatches (E: stored arrays cannot be realigned). A blocked attempt keeps the named rerun.
  - K3b: delete the word-stripping regex in `formatCompletionNotice` (C,D). It goes in leaf gate-input-scope, because it produced #691's truncated notice. B recorded it as outside work.

## Findings

- Maps: slots/map-{A,B,C,D,E}.md. Merged: slots/map-merged.md. Rebuttals: slots/rebuttal-{B,C,D,E}.md.
- Picks after rebuttal: Q1 1a (C,D,E, A), 1c (B). Q2 2a (C,D, E with unit inventory from stamped ids, A), B 2c with revisioned 2b.
- Charting observations (proofs):
  - P-685 `bun test --isolate -t 'ended-c1|shell-c3' ./.claude/hooks/tests/pruned-child-replay.test.ts` at fbc38bcc00, 2026-11-18, door A t1xr: 2 pass, 0 fail. This shows recheck's existing proof accepts a harness-ended child and refuses a child with an open Agent launch. Limits: it does not run the live stop path.
  - P-688 `bun /tmp/completion-false-stops-d/synth.ts` at fbc38bcc00, 2026-11-18, door A: all-real `verified`, one synthetic `mismatch`. The synthetic entry shape (`model "<synthetic>"`, no `effort`, zero usage) was observed in 10 entries of this host's `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/*.jsonl`. Limits: the classifier only, not the dispatch veto.
  - P-691 `bun /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/0acc0699-0d3c-4d10-8ed9-ad6b833576fc/scratchpad/c1/gate-tree.ts` at fbc38bcc00, 2026-11-18, door A: `true` after the gate run, `false` after one write to `00-network/unit-outcomes.json`. Cleanup: temp folder removed. Limits: it calls `gateInputsCurrent` directly, not the full completion. B and C ran the full completion order on a synthetic site at e5f8edf389 (slots/map-B.md F3, slots/map-C.md #691).
  - P-702 `bun /tmp/completion-false-stops-e/repro702.ts` at fbc38bcc00, 2026-11-18, door A: refused `matches no admitted record's inputs.manifest_path for phase network-homepage-design`. Limits: the zero-record state is built by the probe. B's probe showed the vacuous allow with a plan record and `units: []` (slots/map-B.md F4).

## Taken

A's picks under full autopilot, not operator words: `1a 2a`.

- 1a: decided by signpost 2a. A folder hash cannot prove any claim of this gate, and what still catches a stale pass is the attempt triple, file args, the declared deliverable artifact, the next step's `check-site-design.ts` and phase close. Rejected 1b, which still stops every dispatch after the first (C,D,E evidence), and 1c, a hand copy of each script's reads that drifts (C,D,E). Standing dissent: B (1c for this gate).
  - Binding: `gateInputs` hashes no directory argument. File args, `evidence.path` and declared `gate.artifacts` stay bound.
  - Binding: `home-display-complete` declares its deliverable `${network_root}/${site_id}/04-content/home-display.json` (or the scalar the plan finds). Every other gate whose deliverable was only covered by a folder hash declares its file artifacts, including arch-create-analytics-config (`gate-runs-outside-hooks.test.ts` case F1). The plan lists every gate that passes a folder argument and settles each one.
  - Binding: a passed run for the attempt that is no longer current reports which binding changed, not "unrun". Missing, failed and wrong-attempt runs stay blocking.
  - Binding: delete the word-stripping regex in `formatCompletionNotice`, and rewrite its pinning test to the property.
  - Not taken: dropping `manifest_path` from the display-copy handoff (C). Recorded only.
- 2a: decided by signpost 5a (named recovery, never a dead end or a silent pass) and removing over adding. The record owns its identity, and the existing manifest becomes the phase inventory, so no new store is added. Rejected 2b, which brings back relaunch through `run-satellite-live-replay.ts` and keeps the empty manifest (C,D,E), and 2c, a new store that can drift (D,E). Standing dissent: B (2c with revisioned 2b).
  - Binding: admission stores mode, blueprint, phase, route, `inputs.manifest_path` and unit ids on the dispatch record. `blueprintPhaseRecords` and `checkManifestRule` read the stored facts. A record without them falls back to the handoff file, and when that file is gone, the refusal names the record and the recovery command.
  - Binding: `homepage-design-manifest.yaml` lists the phase's full unit set (plan and every site the phase designs), kept across repair and zero-unit reruns, so the request identity stays stable. `homepage-design-prep.json` keeps the current dispatch list. `pruneHandoffs` stays.
  - Binding: the other handoff re-readers (`walk-receipt.ts`, `hook-state-checkpoint.ts`, `recheck-completion.ts`) are out of this leaf, recorded in CHART.md Off route.
- K1, K2 and K3b as listed under Carries, with no dissent beyond what is noted there.
- Leaf split (signpost 7a), four standalone issues of one leaf each, no blocked-by, so each report closes when its own fix lands: crashed-child-stop (#685), synthetic-turn-evidence (#688), gate-input-scope (#691), design-close-evidence (#702).

### Corrections after the final-shape check

Checks: slots/check-{B,C,D,E}.md, 2026-11-18. A folded them into the leaves under full autopilot.

- 1a: the claim that later checks catch a stale pass is withdrawn (B). It is an accepted cost: an edit to a file a gate reached only through a folder, after the pass and before the dispatch end, no longer cancels it. A declared artifact must be a file, and a directory artifact is a config error (D). A directory is judged by stat at run time (D). Every gate passing a directory argument carries an explicit `artifacts` key, `[]` for none, checked over the real configs (E). Stored runs with directory inputs read stale and name the rerun (D, E). The triage location key is unchanged (C). The directory walk is deleted when no caller remains (D).
- 2a: the stored facts extend the existing `WorkIdentity` and cover every advance-phase handoff reader, including the handoff id, worker skill, unit-dispatch classification and step outputs (B, C, E). Rebind and replacement carry them (C, D). The manifest set is frozen per phase entry from the first site round, because `requestIdFor` hashes the unit list, and changes go through `transferInventory` (B, C, D, E). The display-copy handoff drops `manifest_path`, so a copy pass cannot stand in for a design (B, C). This reverses the earlier "Not taken". The legacy recovery is the SKILL.md step 7 operator close, since recheck cannot restore a deleted handoff (B, E).
- K1: the notice writer must not finish the dispatch, and `handleTaskNotification` drains it before "Batch complete" (B, C). One notice per attempt per condition set (E). No notice while a child is live (B, D). A child launched after the stop voids the proof (B).
- Kept protections are green before and after, and only reproduced defects are red first (B).
- Sources: one report per leaf (C, D), done by the standalone-issue split above.
