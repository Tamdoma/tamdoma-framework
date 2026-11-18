# Rebuttal D: completion-false-stops

Evidence read at HEAD e5f8edf389, 2026-11-18T18:16Z. `H:` = `.claude/hooks/`.

## Corrections to my map

- C1 F-a O1 is tagged (C,D) as "never tree-hash a directory arg". My map said narrower: no tree hash for an arg whose `path_class` is an artifact root (map-D K3 O1). I now take the wider wording, see F-a.
- C2 F-b O1 is tagged to me with "unit ids" on the stamp. My map listed mode, blueprint, phase, route and `inputs.manifest_path` only (map-D K4 O1). Unit ids are C's addition.
- C3 #685 line cites `hook-state-tracking.ts:1984,1993` and `posttool-skill.ts:207-216` under (A,D,E) inspection. I did not read those lines. My evidence was `:1935`, `:1942-1944` and `subagentstop-skill.ts:117-131`.

## F-a #691

Pick: O1, wide form, plus one declared artifact on this gate and the "stale: <input>" outcome.

- E1 The serial cause B and C name is real. `evaluateAttempt` runs at `H:posttool/skill-completion.ts:280`, before `consumeVerificationGates` at `:355`, and its store is `unit-outcomes.json` in the manifest directory (`H:infrastructure/verification-gates.ts:83`). The display-copy handoff sets `manifest_path` under `00-network` (`design-prep.ts:400-405` area, `manifest_path: manifestRel`), which is inside `network_root`.
- O2 (E) rejected. It voids on an edit to a file present at run time. `unit-outcomes.json` exists from the plan dispatch onward and completion edits it before consume (E1). So O2 still stops every display-copy dispatch after the first, in serial. It also keeps a tree walk whose result depends on what unrelated writers did.
- O3 (B) rejected as a rule for every gate. A hand-kept read set per gate is a copy of what the script reads. `check-home-display.ts` reads the sidecar (`:49-55`) and the config (`:90`); the list B gives (dossier, persona, sitemap, dilutors, citations) is already wider than that. With 50 blocking bindings this adds 50 lists that drift, which is the "one contract, many hand copies" loop in the signposts findings.
- What O1 keeps: file args are still hashed, so the config, `providers.json`, the script, `verification-gates.json` and the handoff still void the run (`verification-gates.ts:504-507`). For P3, this gate declares one artifact, its own deliverable `<site>/04-content/home-display.json`. The failing case is an edit to that file after the gate run. No other path is listed.
- What still catches a stale pass on an undeclared file: the next lane step, `check-site-design.ts --network`, re-reads every site (intake #702 step 3).
- C's extra (drop `manifest_path` from the display-copy handoff): not needed once the tree hash is gone. Leave it out.

## F-b #702

Pick changed: O1 and the smallest form of O3, in one leaf with two done-criteria. O1 alone is not enough.

- E2 B is right that O1 alone passes vacuously. `coverageMissingUnits` checks only the units the manifest lists (`advance-phase.ts:295-313`), and prep rewrites the manifest from the current run's units at `design-prep.ts:837`, so it ends `units: []`.
- O1 scope: stamp what `blueprintPhaseRecords` and `checkManifestRule` read (mode, blueprint, phase, `manifest_path`, and whether it is a unit dispatch). Convert `advance-phase.ts:156-167` only. The other re-read sites stay recorded under X4.
- O3 smallest form: prep writes the manifest as the phase's full unit list (plan plus every site), not the list to dispatch now. The dispatch list already has its own file, `homepage-design-prep.json` (`design-prep.ts:483`). No new store.
- O2 (E, part C) rejected. Keeping or revisioning handoff files leaves the file as the record's identity, so the next lane that deletes or rewrites a handoff fails the same way. It needs a new relaunch guard to replace the prune (`design-prep.ts:227-230`). It does not fix `units: []`.
- O3 alone rejected. The close still fails first on "matches no admitted record" (`advance-phase.ts:488-490`), because the records are gone.
- Failing cases: a full run with pruned handoffs closes; a run with one site unfinished refuses naming that site.

## Settled shapes

- K1: none.
- K2: one limit on B's addition. Reclassifying retained evidence for an already-blocked attempt should run through the existing `H:scripts/effort-evidence-reconcile.ts`, with no new path. Low confidence, I did not read that script's rules.
- K3b: none.
