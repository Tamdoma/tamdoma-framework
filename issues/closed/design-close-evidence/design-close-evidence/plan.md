# Plan: design-close-evidence

Slot A plan.synthesis, 2026-11-18. Sources: `brief.md`, `design.md` (locked), standing-design at `/home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md`.

## Read first

- `.claude/hooks/pretool/declared-output-window.ts` — `workIdentityFor` builds `WorkIdentity` at admission (sole new-field writer).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `WorkIdentity`, `SkillDispatch`, `AttemptRecord` shapes.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `openDeclaredOutputWindow` (stores `dispatch.work_identity` verbatim), `bindDispatchAgentInState` replacement literal (~L756), `preserveAttemptRecord` (copies `work_identity` into `AttemptRecord`).
- `.claude/workflow/scripts/advance-phase.ts` — every handoff re-reader: `blueprintPhaseRecords`, `isRepairRecord`, `recordManifest`, `recordSuperseded`, `recordSupersededByRerun`, `unitsProvenComplete`/`recordExcusedByProof`/`supersededWindows`/`manifestDirForRecords` (`handoffUnitIds`, `isUnitDispatch`, `inputs.manifest_path`), `originUnitIds` + `triageRefusals` (record lookup then `parseHandoffFile`), `handoffPhase` (deferred_progressions own file), `checkGateRule` (gate-only fields, gate files are never pruned), `decide` close path, `commitStepOutputs` (`resolveStepOutputs(entry.handoff)`).
- `.claude/hooks/infrastructure/step-commit.ts` — `sameIdentity` (canonicalJson whole-struct equality, retry predecessor transfer).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `renderManifest` (rewrites manifest every site round), `emitPlanOnly`, `designUnits`, `needs_display_copy`/`needs_photo_gate` deferrals, `displayCopyHandoff` (carries `manifest_path`), `pruneHandoffs`.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `requestIdFor` (hashes `inventory_generation` when present), `transferInventory`, `unfinishedUnits`, `evaluateAttempt`, `isUnitDispatch`.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — `fixtureNetwork`, `run`, `seatPretoolFixture`, `seatWorkspaceState`, `admitPretool` (real `pretool-skill.ts` admission), `seedDoneLog`.
- `.claude/workspaces/seo/satellite-network/test/chain-design-close.test.ts` — sandbox repo layout (artifact root under `<sandbox>/seo/satellite-network/<id>` so repo-relative paths resolve) + spawned real `advance-phase.ts --from … --manifest …` with `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`.
- `.claude/hooks/infrastructure/handoff.ts`, `.claude/hooks/types.ts` — `ParsedHandoff` shape.
- `.claude/workflow/orchestrator/parallel.md` L125 — close doc line (unchanged wording still accurate).
- `learnings/LESSONS.md` — no line covers this leaf's mechanism.

## Decisions

- **D1 — Stored handoff facts.** `WorkIdentity` gains optional fields, all fixed at admission inside `workIdentityFor`: `handoff_id` (`handoff.id`), `worker_skill` (`handoff.skill`, distinct from the dispatch skill — dispatch name and handoff worker can differ), `mode` (`'blueprint'|'direct'`), `route`, `manifest_path` (`inputs.manifest_path`, string or absent), `unit_dispatch` (bool, computed at admission with the same predicate shape as `unit-outcomes.isUnitDispatch`: non-empty `work.items` plus string `inputs.manifest_path`), `step_outputs` (`resolveStepOutputs(handoff)`). `AttemptRecord.work_identity` inherits them via `preserveAttemptRecord`.
- **D2 — Retry equality unchanged.** New fields stay outside retry predecessor equality: `sameIdentity` in `step-commit.ts` compares only the seven existing ownership fields (skill, handoff_path, blueprint, bindings, phase, phase_entered_at, units). A pre-change attempt record (identity without the new fields) still transfers pages to a post-change retry of an identical handoff, and the identity's job stays pure ownership.
- **D3 — One handoff view.** `advance-phase.ts` builds one view per record/attempt: stored fields from `work_identity` when present in the new shape (the `mode` field is the shape marker), else parsed from the record's handoff file (legacy), else null. All advance-phase readers consume the view: record matching (`skill`/`blueprint`/`phase`), `isRepairRecord`/`recordManifest`/`manifestDirForRecords` (`manifest_path`, `unit_dispatch`), unit sets (`view.units`), supersede checks on live records and `attempt_records`, `resolveStepOutputs` (from `view.step_outputs`). `checkGateRule`'s gate-only fields (`inputs.phase_handoff_path`, `outputs.report_dir`/`run_dir`, `inputs.network_id`) keep the file read — a gate record whose handoff file is gone degrades to refusal naming its handoff id, never a silent pass. `originUnitIds` and `triageRefusals` resolve `origin.dispatch_id`/`problem.dispatch` through `state.skill_dispatches` first (view units), keeping the file read as fallback; `handoffPhase` (deferred_progressions' own file) is unchanged.
- **D4 — Legacy-record recovery.** A record with no usable view is checked for phase attribution before blocking anything: tied when its (old-shape) `work_identity.phase === <from>` && `phase_entered_at === enteredAt`, or `record.skill === <closing phase's skill>` && `record.opened_at > enteredAt`. A tied unresolvable record refuses the close naming the record key and the SKILL.md step-7 operator close (`enter-blueprint.ts <blueprint> --bind <bindings> --at <next phase>`); an untied record is skipped and blocks nothing. The scan runs inside `decide` after `blueprintPhaseRecords` and before the manifest/gate rules so the named refusal is not masked by "matches no admitted record".
- **D5 — Frozen manifest.** The first site round of a phase entry writes `homepage-design-manifest.yaml` with `inventory_generation: 1` and every site that phase entry owes a design: emitted `designUnits` plus sites deferred this round under `needs_display_copy` and `needs_photo_gate` (an owed-but-deferred site must block close, signpost 5a — a deferred site never in the manifest would pass coverage silently). Excluded: `blocked` (D6) sites — their design cannot happen this entry. Once a manifest carrying `inventory_generation` exists, the set is frozen: repair rounds and zero-unit rounds rewrite nothing. A later owed site not yet in the set joins only through `transferInventory` (`inventory_generation` +1, rewriteUnits = the newly added ids); predecessor + successor are both real manifest paths (write the candidate beside the manifest, transfer, rename over) since `transferInventory` refuses a missing predecessor.
- **D6 — Display-copy handoff.** `displayCopyHandoff` drops `inputs.manifest_path` (and its `verified_inputs` entry). Consequence: `isUnitDispatch` is false for the display-copy dispatch, so `skill-completion` never calls `evaluateAttempt` on it and no outcome-store record is written for a copy completion — a completed copy can never stand in for a site's design. Confirmed no consumer reads it: `manifest-enforcement` acts only when both `inputs.manifest_path` and `inputs.unit_id` are set; `write-satellite-content` `display-copy` contract (`SKILL.md` inputs, `subroutines/targeted/display-copy.md`, `scripts/home-display*.ts`, `check-home-display.ts`, `record-design-step.ts`) reads `network_config_path`/`network_root`/`providers_path`/`site_id` only.
- **D7 — Identity carries over.** The rebind path in `bindDispatchAgentInState` mutates the record in place (identity already survives); the non-blueprint replacement literal copies `work_identity` (and `baseline` where the design's carry-over applies — design names the identity; baseline is already preserved via `preserveAttemptRecord`).
- **D8 — Close text.** SKILL.md step 7 wording stays as is (the manifest close remains the normal path; the zero-handoff entry path is unchanged). The new refusal names its command; no doc edit required. `advance-phase.ts`'s header comment is updated in place where it says evidence is "the handoff files admitted records name".

## Interface notes

- `resolveStepOutputs` import into `declared-output-window.ts` (from `infrastructure/step-baseline`, same import `step-commit.ts` already uses — no cycle).
- `workIdentityFor` needs `resolveStepOutputs(handoff)` + the `isUnitDispatch` predicate inline (declared-output-window already imports `unitOutcomes`-independent helpers only; replicating the two-line predicate avoids pulling the skills module into the pretool graph).
- `ParsedHandoff` stays the view's carrier type in `PhaseRecord.handoff` (synthesized object, same shape; gate-specific reads parse the file separately as today).

## Waves

Every unit depends on U1's stored fields (U2 reads `work_identity`, U3's criterion-1/2 proof needs the view to survive pruned handoff files).

- **Wave 1 — U1: work identity + tracking.** `hook-state-core.ts` (WorkIdentity fields), `declared-output-window.ts` (`workIdentityFor`), `hook-state-tracking.ts` (replacement carry).
- **Wave 2 — U2 + U3 (parallel, disjoint paths).**
  - U2: `advance-phase.ts` — view builder, all readers, criterion-4 named refusal.
  - U3: `design-prep.ts` — frozen manifest write + `transferInventory` transitions + display-copy `manifest_path` drop; `advance-phase.ts` header comment (U2 file; fold into U2).

Serial alternative if workers prefer one author per file: U1 → U2 → U3; the shared test resource (the leaf's own test file `design-prep.test.ts`) is written by this seat at plan time, so implementation waves only touch product files.

## Criterion proofs

Proof commands run through `akrogon run-check --name <label> -- <cmd>`; each new case shown red before the test commit with output recorded below. All cases are additions to `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (Test-Change trailer on the test commit), reusing `fixtureNetwork`, `seatPretoolFixture`, `seatWorkspaceState`, `admitPretool`, `seedDoneLog`; the sandbox-repo layout mirrors `chain-design-close.test.ts` (artifact root at `<sandbox>/seo/satellite-network/<id>`, `CLAUDE_PROJECT_DIR=<sandbox>`), and outcome-store writes use a spawned `bun -e "require('<repo>/.claude/skills/_shared/scripts/unit-outcomes.ts').evaluateAttempt(<handoffAbs>, <logAbs>)"` so `repoRoot()`/`resolveDeclaredPath` bind the sandbox (same technique as `record-homepage-chain.ts`).

| Criterion | Observation proving it | Command | Size/rerun |
|---|---|---|---|
| C1 (plan + sites + repair + zero-unit close) | `advance-phase --from network-homepage-design --manifest seo/satellite-network/<id>/00-network/homepage-design-manifest.yaml` exits 0 and prints `network-homepage-design -> network-build`; each dispatch admitted by real `pretool-skill.ts`; the `.spec` handoff copies records name are deleted before the close (the #702 state). Red before: real admission path refuses on a record whose handoff file is gone → `matches no admitted record` (and, with files kept, the zero-unit `units: []` manifest would pass coverage vacuously — the defect under fix). | `bun test .claude/skills/design-satellite-homepage/test/design-prep.test.ts -t '<c1 test name>'` | minutes; rerun on any change to advance-phase/design-prep/identity writers |
| C2 (site-only entry, valid directions reused) | Same command exits 0 with no plan dispatch admitted: first prep emits site units, frozen manifest written on that round. Red before: identical mechanism to C1 (record's handoff gone → `matches no admitted record`). | same file, `-t '<c2 name>'` | minutes |
| C3 (site's design missing/unfinished refuses naming the site; incl. completed display copy) | Close exits 1, stderr contains `missing unit outputs` and `site-1` (a) with site-1's design never run while site-2 completed, (b) with site-1's display copy completed and evaluated. Red before: both legs pass silently — the post-admission prep rewrote the manifest to `units: []`, so coverage had nothing to miss (the silent-pass defect). Deliberate-break evidence: pre-change run output shows the close advancing with site-1 unfinished. | same file, `-t '<c3 name>'` | minutes |
| C4 (pre-change record, handoff file gone) | Seeded old-shape `work_identity` record tied to this entry (phase + `phase_entered_at`, opened after `enteredAt`) whose handoff file never existed → close exits 1, stderr names the record key and `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at network-build`, and does not contain `matches no admitted record`. A second seeded record with `phase_entered_at` outside the entry is skipped (does not block); a third record with no `work_identity` at all ties by `record.skill` + `opened_at` and is also named. Red before: the close *advanced* (exit 0) — the unresolvable tied record was silently invisible, the defect under fix. | same file, `-t '<c4 name>'` | minutes |
| C5 (handoffs folder holds only that round's handoffs) | Folder property `run-satellite-live-replay.ts` relies on; `pruneHandoffs` unchanged. Existing cases in `design-prep.test.ts` (stale-handoff pruning ~L403-411, zero-unit pruning ~L666/L699, repair-round pruning) already cover it; no new case. | existing `bun test .claude/skills/design-satellite-homepage/test/design-prep.test.ts` (no model stage) | minutes |

Checked conditions (decision → criterion-condition trace):

- D3 view-fallback order (stored first, file fallback, null) — every C1/C2/C3 record; red-by-construction cases: tied-file-deleted records (C1 close), gone-file legacy record (C4).
- D4 attribution tie — C4's two seeded records (one tied → named refusal; one untied → skipped). A record admitted pre-change with file still present keeps the file path and counts (file-fallback leg).
- D5 freeze — C1's repair round (manifest unchanged through repair + zero-unit rounds) and C2's deferred-display-copy site staying in the manifest across the copy round; the deliberate break is the pre-change rewrite, which the red runs show.
- D6 copy-can't-stand-in — C3 leg (b): after a copy completion, `unit-outcomes.json` holds no record for the site's unit (assert the store's request has no `site-1` complete-current record) and the close names `site-1`.
- D2/D7 carry-over — exercised transitively by C1 (repair re-emitted on the same window key after the prior dispatch: `bindDispatchAgentInState` replacement + retry identity equality via `sameIdentity`); no separate case needed since no criterion names it and the C1 repair admission already refuses a broken carry.

Done-criteria proof-command notes: the close observation is the real `advance-phase.ts` spawn (one direct product invocation per case); the criterion tests are the leaf's own tests on the repo's configured `bun:test` toolkit. No new proof machinery: helpers reused are `fixtureNetwork`/`admitPretool`/`seatPretoolFixture`/`seatWorkspaceState`/`seedDoneLog` (existing) plus a `bun -e` outcome-evaluation spawn (existing pattern). `merge_checks` unchanged.

## Docs affected

- `.claude/skills/design-satellite-homepage/SKILL.md` — no change: step 7's text stays accurate; the new refusal only names its command.
- `.claude/workflow/scripts/advance-phase.ts` header comment — updated where it names handoff files as the close evidence (code comment, not a separate doc).
- No agent or human doc changes otherwise.

## Risks / open edges recorded for review

- `checkGateRule` keeps the handoff-file read for gate-only fields; a gate record whose file is gone degrades to a refusal naming the handoff id (acceptable: gate handoffs are never pruned in-repo).
- Deferred `needs_photo_gate`/`needs_display_copy` sites enter the frozen set at the first site round (D5); if an owed site never resolves, close names it (intended per C3) and the operator recovers through the entry-path close or `transferInventory`.
- Brief↔design: no disagreement found; D4's "named recovery" refusal covers records no longer resolvable, per design corrections B/E.

## Red-run evidence

All four criterion tests are new cases in `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, committed in `0123c45ed` before any product code. Each run is `akrogon run-check` on the repo's configured `bun:test` toolkit; logs under `implementation/`.

- C1 `check c1-plan-site-repair-close: 1 .../check-c1-plan-site-repair-close-1795030883993-1095019.log` — red at the frozen-manifest assertion after the repair round: `site-2` dropped from the manifest (repair round rewrote inventory).
- C2 `check c2-site-only-close: 1 .../check-c2-site-only-close-1795030887434-1096875.log` — red at the same assertion after the zero-unit round: manifest rewritten to `units: []`.
- C3 `check c3-missing-site-refusal: 1 .../check-c3-missing-site-refusal-1795030889743-1099187.log` — red at the frozen-set assertion: deferred `site-1` absent from the manifest (`["site-2"]` only), which is what makes the close pass silently.
- C4 `check c4-legacy-record-refusal: 1 .../check-c4-legacy-record-refusal-1795030893063-1101096.log` — red on the close exit: `advance-phase: network-homepage-design -> network-build` (exit 0); the tied gone-file record was invisible to the close.

The earlier red runs under `implementation/capture-*` and the `run-check` no-file-match run are setup noise (missing `node_modules` and the missing `./` path prefix), recorded for completeness only.

## Implementation notes

- 2026-11-18 check.repair B: bind the existing site manifest to the active `phase_entered_at` and reconcile its owed set through `transferInventory` on a new entry, as brief item 2 and design's “frozen per phase entry from the first site round” require (review-B F2).
