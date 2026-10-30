# Rerun state

## Question

### Q1 display-copy identity
When a display-copy handoff's log is already DONE and the site again lacks home-display.json, how does design-prep give the new dispatch an id no DONE log holds, while an outstanding handoff keeps its id?

### Q2 renderer-upgrade lifecycle
What decides `00-network/renderer-upgrade.json` site_ids on a prep run, so that a rerun after the repairs are recorded keeps each redesigned site still pinned below the floor, and a site drops out once it is built at the target?

### Q3 split
One leaf or two?

### Carries
- Intake: issues/chart/design-prep-reruns/INTAKE.md (#496, #499).
- Shared map: issues/chart/design-prep-reruns/slots/map-merged.md and both rebuttals.
- Locks: none. Lessons: 2026-10-18 outcome-store attempt idempotency (a surviving DONE log at log_path blocks re-dispatch; suffix the attempt id), learnings/LESSONS.md.
- Operator corrections: none.

## Findings

Merged notes: slots/rerun-state-merged.md (A, B, C independent notes in slots/rerun-state-A.md, -B.md, -C.md). Rebuttals: slots/rerun-state-rebuttal-B.md, -C.md.

- Q1: all slots agree on one shared emitter counting past DONE logs with logIsDone, keeping an outstanding handoff (better-than-training, design-prep.ts displayCopyHandoff/planGeneration/logIsDone, 2026-10-29). Only hardcoded `-1` handoff id in design-satellite-homepage scripts and photo-gate.ts (C grep). B correction: B rejected overwriting DONE logs, not deleting a replaceable handoff file.
- Q2: all slots agree on read-back union retired per site by build record. Target split: retarget (A,C) vs recorded target with mixed-admission refusal (B). C evidence: check-site-design.ts uses the current site-package-render emitter, and design-prep's chrome migration resolves with to_version RENDERER_VERSION, so the current floor is what a package was checked against (better-than-training, 2026-10-29). C: the never-built filter is safe only under retargeting.
- Q3: one leaf (A,B,C), named test groups per report and a two-cycle sequence (B R8, C).

## Taken

A's pick under autopilot, 2026-10-29: `1a 2a 3a`.

- Q1 (1a): one shared `emitDisplayCopyHandoff(siteId)` serves both emit branches. The id is `display-copy-<network>-<site>-<n>`, n counted from 1 past every log at `<design-logs>/<id>.md` that logIsDone reports done (PARTIAL included), counted from the logs even when no handoff file exists. An existing handoff whose own outputs.log_path is not done is kept byte-identical; one whose log is done is replaced. Reason: reuses the rule planGeneration already runs, no new state. Rejected: id from package cycle/revision (copy removal does not move it), fresh suffix per prep (moves an outstanding id), separate generation store, overwriting DONE logs.
- Q2 (2a): a full (not plan-only) prep reads the existing renderer-upgrade.json (absent = empty; unparseable or wrong shape halts naming the path), takes existing site_ids ∪ this run's admitted design sites, intersects with the network's configured sites, and keeps each site whose build record exists and pins below RENDERER_VERSION. to_version is RENDERER_VERSION as today. A site built at or above the target drops out on the next full prep. Every existing member is reconciled, not only this run's affected subset. Plan-only runs leave the file untouched as today. Reason: the file is the only record that survives a zero-unit rerun, and the build record network-build already writes is the completion signal, so nothing else writes the file. Rejected: write only when units were admitted (a partial rerun still drops members), derive from package/build state alone (widens selection to sites never redesigned), network-build clearing the file (second writer), keep the recorded target and refuse mixed admissions (2b). Standing dissent: B holds 2b (a framework update does not prove pending work was admitted for the newer renderer) and would keep a listed member whose build record went missing; under 2a such a site resolves RENDERER_VERSION either way.
- Q3 (3a): one leaf, test groups named per report, plus one two-cycle sequence: cycle 1 completes with display copy, copy removed, prep reruns and the dispatch passes pretool admission; repairs recorded, prep reruns, upgrade list intact; a build at the target recorded, prep reruns, that site dropped; a later admission alongside a pending member keeps both. Rejected: two leaves.

Corrections from the final-shape check (C, slots/rerun-state-final-check-C.md; B: no defects), restatements adding no mechanism, 2026-10-29:
- C D1: "wrong shape" means the consumer rule run-sites.ts and photo-gate.ts apply: an object with `to_version` a string and `site_ids` a string array, extra fields tolerated (the existing test fixture carries a `note` field).
- C D2: the intersection set is the full configured site list (`config.sites`), not loadNetwork's `siteIds`, which is the affected subset on the production path.

Leaf review corrections (slots/leaf-review-B.md, -C.md), 2026-10-29, none adding or removing a mechanism, so no re-check:
- B1: the sequence criterion fails on the base at the completed-log collision and the lost pending member, not at every supporting step.
- B2: chrome migration keeps its designUnits scope and receives the reconciled upgrade object.
- C D1: the affected-subset case cannot be told apart in fixture mode; the criterion proves a listed member not admitted this run stays listed, and the config.sites instruction carries the production case unproven by test.
- C D2: the exclusion cites only the searched scripts.
