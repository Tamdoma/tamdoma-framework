# Design: gate-input-scope

## Binding decisions, verbatim

From issues/chart/completion-false-stops/forks/repair-shape.md, Taken (A under full autopilot, 2026-11-18), question 1, pick 1a: "Stop hashing folders passed as gate arguments. Keep hashing file arguments, the gate script, its config and each gate's own declared deliverable." Reason: signpost 2a, a folder hash cannot prove any claim of these gates. Rejected: 1b (per-file revisions of files present at run time, which still stops every dispatch after the first, because completion edits the existing `unit-outcomes.json`) and 1c (each gate lists every file its script reads, a hand copy that drifts across 50 gate bindings). Standing dissent: slot B holds 1c for this gate.

Accepted cost, stated in the Taken (B): an edit to a file a gate reached only through a folder (for home-display, the site's persona, sitemap, dilutors or citations) after the gate passed and before the dispatch ends no longer cancels the pass. No slot observed such an edit in that window.

Bindings:
- "`gateInputs` hashes no directory argument. File args, `evidence.path` and declared `gate.artifacts` stay bound." A directory is judged by stat at gate run time (D). A declared artifact must be a file, and a directory artifact is a config error (D).
- "`home-display-complete` declares its deliverable `${network_root}/${site_id}/04-content/home-display.json` (or the scalar the plan finds). Every other gate whose deliverable was only covered by a folder hash declares its file artifacts, including arch-create-analytics-config." A gate passing a directory argument carries an explicit `artifacts` key, `[]` meaning none needed, so the check over the gate configs has one right answer (E).
- "A passed run for the attempt that is no longer current reports which binding changed, not 'unrun'. Missing, failed and wrong-attempt runs stay blocking." The report covers run artifacts, inputs and build (C). The triage problem location stays `unknown:${skill}:${gateId}:${phase}`, so the recheck clear in `hook-state-tracking.ts` keeps matching; only detail and notice wording change (C).
- Stored runs with a directory input are not migrated. They read stale and name the gate rerun command. Runs are attempt-bound, so only in-flight attempts are affected (D, E).
- Delete the directory walk in `gateInputRevision` and `generated_artifacts` when no other caller remains (D, signpost 2a).
- K3b: "delete the word-stripping regex in `formatCompletionNotice`, and rewrite its pinning test to the property."
- Not taken: dropping `manifest_path` from the display-copy handoff. That belongs to design-close-evidence.

Signposts 2a, 3a and 4a apply. Tests pinning literal GATE_UNRUN text or the stripped notice are rewritten to the property.

Exclusions: K1, K2 and 2a belong to crashed-child-stop, synthetic-turn-evidence and design-close-evidence.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: criteria 1, 5, 6 and 7 are reproduced defects or new behavior, red before and green after (6 by removing one `artifacts` key). Criteria 2, 3 and 4 are kept protections, green before and after. They run at the completion boundary (a real `run-verification-gates.ts` run and `completeDispatch` on a synthetic network fixture with scrubbed domains, as slots B and C reproduced it), never by mocking `gateRunCurrent`. Criterion 6 reads the real config files and holds no hand-copied gate list.

## Leaf architecture

- Owned: `.claude/hooks/infrastructure/verification-gates.ts` (`gateInputs`, config parse of `artifacts`), `.claude/hooks/infrastructure/residue-triage.ts` (currency detail for the stale report, directory-walk removal), `.claude/hooks/posttool/skill-completion.ts` (`consumeVerificationGates` report, `formatCompletionNotice`), the `verification-gates.json` files whose gates gain `artifacts`, and their tests.
- Known directory-argument gates: `write-satellite-content` `home-display-complete`, `chrome-copy-complete`, `editorial-direction-complete`; `design-satellite-homepage` `homepage-directions-valid`; `arch-create-analytics-config` (`${deliverable_dir}`). Open for the plan: the full list from every `verification-gates.json`, and the artifacts or `[]` for each network-wide gate that has no scalar site id.
- Consumers of the changed state: `gateRunCurrent` (`residue-triage.ts`) checks run artifacts first, then inputs. `resolveGateArg` substitutes scalar `${key}` values in artifacts (slot C). The plan checks that against `site_id` for display-copy handoffs.
