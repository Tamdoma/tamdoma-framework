# Leaf review D: installed-site-recovery

Slot D, head `def6a2465a`, read 2026-11-18. Disagreements only. Paths are relative to the framework root.

## redirect-region

- **R1, Open settled.** The verifier reads the markers from the file. `verify-redirect-continuity.ts` imports nothing from `dev-build-redirects`, and the skill description forbids shared generation logic (`dev-build-redirects/SKILL.md:6`). The marker strings become a kept second copy. The agreement test goes in `verify-redirect-continuity-fixtures.ts`, which already imports both sides (`:13,16`).
- **R2, missed whole-file check.** `parseRules` records `Malformed redirect rule` for any line that is not three fields and `source is not canonical` for others (`verify-redirect-continuity.ts:121-129`). Criterion 6 needs both scoped to region lines. The design names tolerant parsing but not these two errors.
- **R3, missed consumer, safe.** `verify-href-gate.js:88-103` reads `dist/_redirects`. It skips `#` lines and splat or placeholder sources, so markers and foreign lines pass. State it under consumers.
- **R4, wording.** `test:redirect-continuity` and `test:redirect-continuity:fixtures` are one runner (`package.json:41-42`).

## redirect-rebuild-route

- **B1, criterion 1 cannot be met as written.** "Only `project_path`" contradicts the skill manifest, which requires `output_path` and `project_name` on every dispatch (`dev-build-astro/SKILL.md:14-22`). The decision text also says `project_path`/`output_path`. This settles the Open: `rebuild.md` should require `output_path` (the skill's key for the project root, as `targeted/apply-change.md:8-11` does) and drop `project_path`, which `build-verify.md` describes as gate-bound.
- **B2, criterion 4 names no checker.** Two exist: `phase-route-unknown` (`validate-handoff-schema.ts:1240`) and `CONSUMER_ROUTE_UNKNOWN` (`validate-producer-consumer-bindings.ts:343`). Name one.
- **B3, pins.** The test pins two rows, not three (`producer-consumer-bindings.test.ts:588-589`). `analytics_config_path` has a table row (`validate-producer-consumer-bindings.ts:538`) and no pin.

## build-origin-recovery

- **O1, Open settled.** No code parses the message. The literal appears only at `verification-gates.ts:313`. The two fixture scripts with similar text write their own strings (`fixtures/gate-route-binding/scripts/prove-live-build.ts:92`, `record-build-verify.ts:118`).
- **O2, criterion 3.** `verification-gates.test.ts` has no build-origin case today. The integration's hook is `astro:build:done` (`pattern-build-origin.cjs:81`), so the temp-directory variant is the one that fits the owned test file.

## walk-rewind

- **W1, "active frame" has no referent.** No hook-state file defines a frame (grep for `frame` in `hook-state*.ts` and `phase-actor.ts` returns nothing). Criterion 3's third refusal cannot be built or tested until the brief names the state field it means.
- **W2, Open settled: reuse the existing pruner.** `deleteBlueprintPhaseRecords` (`hook-state-checkpoint.ts:742`) already removes dispatch records, `triage_problems` (`:802`), `pending_verification_gates` (`:826`) and `gate_runs` (`:832`) per phase. The rewind also has to handle `cohort_tracker` and `checkpoint_gate`, as `reconcileChecked` does (`:1061,1125-1156`).
- **W3, ownership gap.** The checked function belongs beside `advanceFromChecked` (`hook-state-checkpoint.ts:862`) and `enterBlueprintChecked`. That file is not in Owned.
- **W4, false statement.** "The cases that read `phase_reset` are deleted with the readers": no test file names `phase_reset`. The only hits are `validate-phase-sequence.ts` and `rules/phase-sequence.ts:15`. Nothing is deleted on the test side.

## accepted-residue-close

- **A1, printing breaks a consumer.** `record-residue-acceptance.ts:162` writes one JSON object to stdout, and `check-residue-acceptance.test.ts:79,103` parses stdout as JSON. The command must be a field in that object or go to stderr. The design says only "print".
- **A2, "exact command" needs the selector.** `recheck-completion.ts --step <phase>` alone acts on none when several attempts match (header, `recheck-completion.ts:4-14`). The printed command needs `--session --window --opened_at` for the accepted attempt. The design's Owned line shows the bare form.

## shared-pack-recovery

- **S1, the root is wider than the brief implies.** `deriveSharedDeliverableRoots` sets the root to `<category>/<name>` and puts the site slug in `rel` (`shared-promotion.ts:192-194`). For #684 the root is `.spec/shared/deliverables/seo/technical-seo-audit/`, which holds every site's pack. Criterion 2 archives all of them. The brief and the refusal text should say so, since the operator loses discovery of other sites' legacy packs until each is re-promoted.
- **S2, criterion 3 is unbounded.** "Every other shared-root reader" names no list. Readers at head: `technical-seo-fix.md:85`, `test-audit-backlink-portfolio/scripts/promote-deliverable.ts` and its `diff-vs-prior-run.md`, `dev-create-pitch/subroutines/prep/resolve-voice-engine.md`, `test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`. All read under `.spec/shared/deliverables/`. This settles the archive Open: any path outside that prefix that `validate-spec-path.ts` admits.

## main-session-writes

- **M1, Open settled, with an ownership gap.** A window carries no skill name. `DeclaredOutputWindow` holds `handoff_path` and paths only (`hook-state-core.ts:342-352`), and `matchDeclaredOutputWindow` returns a boolean (`hook-state-tracking.ts:2564-2566`). The skill comes from parsing the window's `handoff_path`. That needs a matcher returning the window, in `hook-state-tracking.ts`, which is not in Owned.
- **M2, criterion 3 is wrong.** With no decisions, `propose-map.ts:64` still marks a source equal to a static route `live-route`. Only the rest are `unresolved` (`:66`). Reword to "every source that is not a static route".
- **M3, missed consumer.** `review-and-freeze.ts:34` also calls `materializeMappingDecisions`. After the change an absent authoring file at freeze reads as zero decisions instead of failing. The design should say which behavior freeze keeps.
- **M4, no such tests.** "The dev-build-redirects tests" do not exist as a folder. `propose-map` cases live in `verify-redirect-continuity-fixtures.ts`, which `redirect-region` also edits.
