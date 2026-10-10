# Review A — motion-coverage-probes (check.review, blind)

Base: `01f44f41d15b7fbd22e5726208a6c3e16d6678c0`
Reviewed head: `88206dc7451b1c4beeaaa740ea8675ee6a5e53f4` (same head the implement report proves; diff unchanged since)
Verdict: `nits`

## Scope judged

Whole lane diff against plan decisions D1–D9, criteria 1–10, wave change lists, design Taken + exclusions, and the implement report. No AREA.md in the diff. `Test-Change:` trailer audit belongs to B per the skill; not repeated here. No questions posed; no peer review read.

## Verification evidence

Reused implement proofs (all run <2h before this review on this exact head): verify-fixtures 66+9 pass; both entry self-tests pass; test:motion-coverage exit 0; review-variants self-test 19/19; test:motion-probe green (4 playwright + 4 records match); hooks:selftest 2398 pass; parity 23 pass; contracts ok; fail-before on base + 2 deliberate breaks shown red then restored. No rerun: diff unchanged, evidence complete.

Two specific-concern probes run by this seat:
1. Modal branch (untested code path): hand-ran the probe CLI against a realistic dialog fixture (open/focus-in/close/focus-return) in `$TMPDIR/modal-check`. Record: `status visible`, `focus_inside_on_open true`, `focus_returned true`, `closed.visible false`, loads `initial not_visible / reduced_motion visible / js_off not_visible`. Branch works as D5 requires.
2. importmap classification: confirmed `importmap` is NOT in `EXECUTABLE_SCRIPT_TYPES` (skipped as a data block) and that babel rejects importmap JSON (`Missing semicolon. (1:10)`), so corpus case `importmap-skipped` passes precisely because the body is never parsed. README claim "importmap never parsed" is true.

Docs opened against changed behavior: `motion-vocabulary/README.md` (Static Scope claims verified true), `variant-assembler.md` Step 6 (`--record` line accurate; exit codes verified 0/1), `rendered-variant-review.md` Step 1.5 + P1 + summary schema (map/record filenames match `stemOf` behavior for variant names; single-artifact no-map case fails closed via `motion_probe: null`, never vacuous pass), `check-review-summary.ts` (`probe` optional/nullable, consistent with the `evidence` string pattern; no automated consumer of the field exists yet — agent-read, so string validation suffices), `motion-probe-judgment/README.md` (layout matches committed files; recapture command is the recorded driver). Corpus deletions: exactly the 2 inference-only cases the plan named (`generic-same-rule-transition-is-candidate-fail`, `generic-split-rule-transition-boundary-pass`); all else migrated. U3 transcripts carry real agent ids, tool results, and model-stamped replies; `leaf_revision` binds U2's commit. No documented behavior changed beyond what the diff implements; no dead paths found.

## Fixes

None. Every done-criterion has a catching test, checks are green, and both specific-concern probes confirmed correct behavior.

## Nits

- N1 — Modal probe branch has no committed test. `probeControls` modal handling (`focus_inside_on_open`, close selector/Escape, `focus_returned`, `checks.closed`) is covered by no self-test case or spec; only toggle/scrolled/initial paths are. Deferred: no done-criterion names modal behavior (criteria 4–5 name reveal/accordion/drawer/working-vs-disconnected), and this seat verified the branch live on a realistic dialog (evidence above). Promote to Fix if a modal regression appears or a criterion names modals.
- N2 — Plan D1 wording drift (informational, no code change). Plan D1 says `type=importmap` → code, but the implementation, README, corpus, and the binding design Taken ("importmap not parsed") all treat importmap as an unparsed data block. Behavior is correct per the Taken; only the plan sentence drifts. This also corrects the implement report's limitation note, which described the direction backwards. No action: plans are not edited post-implement. Related observation: plan-mandated "absent type + non-empty language → executable" deviates from the HTML spec for non-JS `language` values (spec: data block); no realistic source exists for that input (obsolete attribute), so it stays an observation.
