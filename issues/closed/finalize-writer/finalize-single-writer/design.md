# Design: finalize-single-writer

## Binding decisions, verbatim

### Signposts (issues/chart/state-field-bugs/forks/signposts.md, Taken)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### State field fixes (issues/chart/state-field-bugs/forks/state-field-fixes.md, Taken)

- 2a: decided by one writer per recorded file and signpost 5a (named recovery, no dead end). Finalize stops assembling pages and halts before any write on an unstamped keep-set page, naming the recovery for each group of pages. Manifest units are re-dispatched with `batch-lane.ts rewrite` after re-entry at content-writing, which joins `entry_phases`. Retained pages get `assemble-page.ts` when their drafts exist, or restore or update-cycle when they do not. The completion-side stamp check and the post-sync `unfinishedUnits` refusal were cut over rounds 2 to 4. Both added machinery, and existing code already catches each failure: `verify-network.ts` catches a stale stamp, and `coverageMissingUnits` catches pending units at phase advance. Rejected 2b: finalize would become a second recorder. Standing dissent: E keeps 2b.

Leaf split: five independent leaves in one issue, with no blocked-by. The shared `unit-outcomes.ts` file is a merge-order matter only.

Excluded here: the other picks belong to their own leaves.

Split correction 2026-11-18 (A, autopilot): four standalone issues of one leaf each, and each leaf's sources name only its own seed. 3a (family-route-unit, #649) is parked off route on late need N7. Source: issues/chart/state-field-bugs/forks/state-field-fixes.md, Taken.

### This leaf's final shape (issues/chart/state-field-bugs/slots/state-field-fixes-final-shape-adopted.md)

# Adopted final shape: state-field-fixes

Q1, Q3, Q4, Q5: slots/state-field-fixes-final-shape-r3.md. Q2: slots/state-field-fixes-final-shape-r4.md with these round-4 corrections, adopted without a further check because each removes a mechanism or restates the replaced loop's existing behavior:

- [r4 adopted, C; D earlier] The `unfinishedUnits` refusal after sync is dropped. `advance-phase.ts` `coverageMissingUnits` already calls `unfinishedUnits` before content-finalize starts (D r4), and the pending flip in #634 came from finalize's own assembly, which the leaf removes. content-review's re-run of finalize after page edits (`lanes/satellite.md`, `rework-content-review.test.ts` Case 2) keeps working unchanged, and `sync` stays as it is. The fixture proof "a page edited after its unit closed halts on `unfinishedUnits`" is dropped with it, and so is seeding `unit-outcomes.json` into the finalize fixtures.
- [r4 adopted, B,D,E] The retained group (keep-set slugs outside the manifest) splits by whether both `briefs/<slug>.json` and `bodies/<slug>.body.md` exist, the same `existsSync` test the removed loop ran. With both present, the halt prints the `assemble-page.ts <spec> <body>` command. With either missing, the halt names the missing files and the route: restore those drafts, or include the page in the next update cycle so content-prep writes them. The proof covers one case of each.
- [r4 adopted, B] Unstamped drafts are identified by evidence file name, as in the removed loop, never by the `slug` inside the draft. Proof: a draft named `page-01.json` that claims `other-page` halts naming `site-1/page-01`.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by its own fixture test at the script or hook boundary, which is the cheapest test that catches the failure. A bug-fix criterion shows its test red before and green after. No model or outside stage is under test, so there are no recordings, paid calls or live runs. A test that pins a literal the change removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only, and every proof runs on framework fixtures.

## Leaf architecture

Owned: `finalize-network.ts` `main` (recovery block replaced by the collect-and-halt preflight, before the existing `loadSite` pass and before `sync`); `satellite-network-v2.md` frontmatter `entry_phases` and the prose paragraph restating it; `v2-entry-phases.test.ts` (its `toEqual(EXPECTED_ENTRIES)` list pin is deleted as a hand-copied list; the file still exercises every declared entry and rejects an undeclared one); `.claude/skills/write-satellite-content/test/finalize-network.test.ts`; the `write-satellite-batch/SKILL.md` sentence naming `FINALIZE_MANIFEST_SCHEMA_INVALID`; the satellite rewrite-recovery dispatch text.

Consumers of the changed state:
- `batch-lane.ts` `rewrite` / `selectUnits` accepts manifest unit ids, including units sync set to pending, and refuses unknown, empty or duplicate ids (D r4, read). Reusable as is.
- `advance-phase.ts` `coverageMissingUnits` calls `unfinishedUnits` before content-finalize starts. It stays the pending-unit check, and finalize adds none.
- `verify-network.ts` already reports `generation_missing` and compares `generation.body_sha256` with the body hash. It stays the stale-stamp check, and this leaf does not edit it, because the open leaf `satellite-spread-copy` owns it.
- `phase-actor.ts` `resolveBlueprintEntryIndex` resolves any declared entry.
- `finalize-network.ts` `loadSite` and the weave manifest builder now only ever see stamped keep-set evidence, so the `MANIFEST_SCHEMA_INVALID` crash on an undefined `generation` cannot occur.

Kept unchanged: `batchLaneMain(['sync', manifestPath])` and its exit-code check. content-review's finalize re-run (`write-review-copy/subroutines/lanes/satellite.md`) depends on it.

Open for the plan: which satellite subroutine holds the rewrite-recovery dispatch text (today only `write-content/subroutines/prep/init-manifest.md` and `parallel.md` describe a rewrite dispatch, D), and where each of the nine `batch-lane.ts rewrite` positional arguments is read from (manifest, `_batch-assignments.yaml`, handoff and log dirs, phase, skill) so the halt prints them resolved.

Open for the plan: whether re-entry at content-writing needs any prep state beyond the existing manifest and briefs for `rewrite` to dispatch. The first proof runs the route end to end on the fixture.

Excluded (cut in rounds 2 to 4): a completion-side stamp check; changes to `unit-outcomes.ts` `kindFor` / `domainCheck` / `manifestUnitIndex` or `artifact_revision` paths; changes to `gate-repairs.ts`; a shared body-hash helper move; a post-sync `unfinishedUnits` refusal; seeding `unit-outcomes.json` into the finalize fixtures. Off `verify-network.ts`, `write-satellite-content/SKILL.md`, `kit/quickref.md` and `context-build.ts`, which the open `satellite-spread-copy` leaf owns.
