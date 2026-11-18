# Design: design-close-evidence

## Binding decisions, verbatim

From issues/chart/completion-false-stops/forks/repair-shape.md, Taken (A under full autopilot, 2026-11-18), question 2, pick 2a. Reason: "decided by signpost 5a (named recovery, never a dead end or a silent pass) and removing over adding. The record owns its identity, and the existing manifest becomes the phase inventory, so no new store is added." Rejected: 2b (stop deleting dispatched handoffs or revision their names, which brings back relaunch through `run-satellite-live-replay.ts`, breaks exact-path readers and keeps the empty manifest) and 2c (a new durable phase inventory, a store that can drift). Standing dissent: slot B holds 2c with revisioned 2b.

Corrections from the final-shape check (slots/check-{B,C,D,E}.md), bound here:
- The stored facts extend the existing `WorkIdentity` (`hook-state-core.ts`, built in `declared-output-window.ts` `workIdentityFor`), not a second struct (C). They include the handoff id, worker skill, unit-dispatch classification and step outputs, because advance-phase readers beyond `blueprintPhaseRecords` and `checkManifestRule` parse the handoff (superseded-record, repair-record, unit-dispatch and step-output checks) (B, C, E). advance-phase uses one handoff view built from the identity in all of them (E).
- The replacement and rebind paths in `hook-state-tracking.ts` carry the identity over (C, D).
- The manifest set is frozen per phase entry from the first site round, because `requestIdFor` hashes the unit list. A plan-plus-sites list would change the plan's request id (B, C, D, E). Changes go through the existing `transferInventory` transition (C).
- The display-copy handoff drops `manifest_path`, so a copy completion cannot stand in for a site's design (B F4, C). This reverses "Not taken" in the first record of the Taken.
- The legacy recovery is the operator close in SKILL.md step 7, because recheck reads the same missing handoff and cannot restore it (B, E). Only records opened after the phase entry with a gone handoff file are named (E). Unattributable records do not block (B).

Signposts 4a and 5a apply.

Exclusions: K1, K2 and 1a belong to crashed-child-stop, synthetic-turn-evidence and gate-input-scope. The other handoff re-readers (`walk-receipt.ts`, `hook-state-checkpoint.ts`, `recheck-completion.ts`) are outside this leaf, recorded in CHART.md Off route.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: criteria 1 to 4 are reproduced defects or new behavior, red before and green after. Criterion 5 is a kept protection, green before and after, stated as the folder property `run-satellite-live-replay.ts` relies on, so no paid replay runs. The proof runs the real `design-prep.ts` and `advance-phase.ts` on a synthetic network fixture with scrubbed domains, with each dispatch admitted through the real admission hook and a real hook-state file, never by seeding stored identities. Site design outputs are fixture files, and no model is called.

## Leaf architecture

- Owned: `WorkIdentity` in `.claude/hooks/infrastructure/hook-state-core.ts`, `workIdentityFor` in `.claude/hooks/pretool/declared-output-window.ts`, the record writers that carry `work_identity` in `.claude/hooks/infrastructure/hook-state-tracking.ts` (admission, rebind, replacement), `.claude/workflow/scripts/advance-phase.ts` (every handoff reader), `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (manifest set, display-copy handoff), `.claude/skills/design-satellite-homepage/SKILL.md` step 7 if its close text changes, and their tests.
- Consumers of the changed state: `coverageMissingUnits` and the outcome store (`unit-outcomes.ts` `requestIdFor`, `liveRequestIds`, `unfinishedUnits`) read the manifest's unit list. Retry predecessor transfer compares `WorkIdentity` field by field. Open for the plan: whether the new fields join that equality or stay outside it, so a retry still transfers.
- Open for the plan: which sites "this phase entry designs" (the `needs_display_copy` deferral can move a site between rounds; such a move goes through `transferInventory`), and confirming nothing in write-satellite-content reads `manifest_path` from the display-copy handoff (none found by grep at fbc38bcc00).
- Unchanged: `pruneHandoffs` and the replay runner's folder scan. `unit-outcomes.ts` stays unchanged unless the plan shows the frozen set cannot be written through `transferInventory`.
