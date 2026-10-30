# Design: design-prep-rerun-state

## Binding decisions, verbatim

From issues/chart/design-prep-reruns/forks/rerun-state.md, Taken (A's pick under autopilot, 2026-10-29: `1a 2a 3a`), with the final-shape corrections:

- Q1 (1a): one shared `emitDisplayCopyHandoff(siteId)` serves both emit branches. The id is `display-copy-<network>-<site>-<n>`, n counted from 1 past every log at `<design-logs>/<id>.md` that logIsDone reports done (PARTIAL included), counted from the logs even when no handoff file exists. An existing handoff whose own outputs.log_path is not done is kept byte-identical; one whose log is done is replaced. Reason: reuses the rule planGeneration already runs, no new state. Rejected: id from package cycle/revision (copy removal does not move it), fresh suffix per prep (moves an outstanding id), separate generation store, overwriting DONE logs.
- Q2 (2a): a full (not plan-only) prep reads the existing renderer-upgrade.json (absent = empty; unparseable or wrong shape halts naming the path), takes existing site_ids ∪ this run's admitted design sites, intersects with the network's configured sites, and keeps each site whose build record exists and pins below RENDERER_VERSION. to_version is RENDERER_VERSION as today. A site built at or above the target drops out on the next full prep. Every existing member is reconciled, not only this run's affected subset. Plan-only runs leave the file untouched as today. Reason: the file is the only record that survives a zero-unit rerun, and the build record network-build already writes is the completion signal, so nothing else writes the file. Rejected: write only when units were admitted (a partial rerun still drops members), derive from package/build state alone (widens selection to sites never redesigned), network-build clearing the file (second writer), keep the recorded target and refuse mixed admissions (2b). Standing dissent: B holds 2b (a framework update does not prove pending work was admitted for the newer renderer) and would keep a listed member whose build record went missing; under 2a such a site resolves RENDERER_VERSION either way.
  - Correction C D1: "wrong shape" means the consumer rule run-sites.ts and photo-gate.ts apply: an object with `to_version` a string and `site_ids` a string array, extra fields tolerated (the existing test fixture carries a `note` field).
  - Correction C D2: the intersection set is the full configured site list (`config.sites`), not loadNetwork's `siteIds`, which is the affected subset on the production path.
- Q3 (3a): one leaf, test groups named per report, plus one two-cycle sequence: cycle 1 completes with display copy, copy removed, prep reruns and the dispatch passes pretool admission; repairs recorded, prep reruns, upgrade list intact; a build at the target recorded, prep reruns, that site dropped; a later admission beside a pending member keeps both. Rejected: two leaves.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. For this leaf: each criterion is proven by the existing design-prep.test.ts groups ("design-prep attempt identities", "design-prep renderer upgrade intent") plus one sequence test, run through the real script and the real pretool-skill admission as the existing attempt-identity tests already do. No new runner or fixture factory. Each new test is shown failing on the base before the fix. No model or outside call.

## Leaf architecture

Owned surfaces:
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: `displayCopyHandoff` becomes an id-aware emitter used by both emit branches (binding-repair `missing === 'copy'` and the no-display-copy branch). The renderer-upgrade selection block reads the prior file, reconciles members and writes the result.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`: new cases in the two named groups plus the sequence.
- `.claude/skills/design-satellite-homepage/SKILL.md` step 5 and `.claude/workspaces/seo/satellite-network/runbook.md` homepage-design row: one sentence each, so they state that prep keeps pending members until built at the target.

Interfaces kept literal: the renderer-upgrade.json shape `{to_version: string, site_ids: string[]}`. Handoff id prefix `display-copy-<network>-<site>-`. Log directory `design-logs/`.

Consumers of the changed state:
- `dev-render-satellite/scripts/render-sites.ts` resolveRendererVersion, `run-sites.ts`/`photo-gate.ts` `--upgrade` readers, `write-satellite-content/scripts/check-chrome-set.ts`, `write-satellite-content/scripts/verify-network.ts` (nav_routes expectation) and `workflow/scripts/record-homepage-chain.ts`. They read the same shape and need no change. A longer-lived member list means a member stays listed after its upgrade only until the next full prep, and an at-target site listed in the file resolves to_version, which equals its pinned version, so no reader changes behavior for it.
- `pretool-skill.ts` log-collision guard reads the same DONE fields logIsDone reads. The new ids are checked against it in criterion 1.
- `record-design-step.ts` matches effort evidence by handoff path, which is unchanged.

Chrome migration keeps its scope: the loop after the upgrade write still iterates this run's designUnits and passes the reconciled upgrade object to resolveRendererVersion. A pending member not admitted this run keeps its upgrade selection and gets no new chrome migration. (A,B)

The reconcile reads the file's members and `config.sites`, never loadNetwork's `siteIds`. In fixture (`--root`) mode `siteIds` equals every site, so the tests cannot tell the two apart. The production affected-subset case is held by this instruction and stays unproven by test, and no fixture-only branch is added to design-prep.ts for it. (A,C)

Exclusions: renderer bundles, package contracts and network-build are unchanged. No other hardcoded `-1` handoff id exists in the design-satellite-homepage scripts or photo-gate.ts (C grep, chart slots/rerun-state-C.md); handoff kinds in other skills were not searched. (A,C)
