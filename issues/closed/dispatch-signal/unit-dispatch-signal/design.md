# Design: unit-dispatch-signal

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

- 4a: decided by `handoffUnitItems` reading only `work.items`. The predicate also needs `manifest_path`. Its users are `skill-completion.ts`, the store lookups in `verification-gates.ts`, and `manifestDirForRecords` and `checkManifestRule` in `advance-phase.ts`. Rejected 4b: it fixes one skill only. E withdrew its shape gate. No dissent.

Leaf split: five independent leaves in one issue, with no blocked-by. The shared `unit-outcomes.ts` file is a merge-order matter only.

Excluded here: the other picks belong to their own leaves.

Split correction 2026-11-18 (A, autopilot): four standalone issues of one leaf each, and each leaf's sources name only its own seed. 3a (family-route-unit, #649) is parked off route on late need N7. Source: issues/chart/state-field-bugs/forks/state-field-fixes.md, Taken.

### This leaf's final shape (issues/chart/state-field-bugs/slots/state-field-fixes-final-shape-r3.md, Q4)

· #652 (leaf unit-dispatch-signal)

- [corrected, B,D,E; r2, B] One exported predicate: the handoff's `work.items` is a non-empty array and `inputs.manifest_path` is a string. The outcome-spine `stage-7/worker-handoff.json` (items, no manifest) stays the no-manifest control.
- [r2, D] Users: `skill-completion.ts`, the evaluator reads in `verification-gates.ts`, and `manifestDirForRecords` in `advance-phase.ts`, which today picks any record's `manifest_path` as the evaluator directory at phase close. [r3, B] Also `checkManifestRule` in `advance-phase.ts`: a review record carrying `inputs.unit_ids` and a domain manifest is not compared as a unit manifest, and stays in the unfinished and failed-dispatch checks. Proof: a completed review with a domain manifest does not block a covered batch, and a second genuine batch naming a different manifest still does.
- [r2, B] In `problemRecordContext` the predicate gates only the outcome-store lookup; the manifest fingerprint stays for every record, and the non-batch test tells the two apart.
- [corrected, B] Delete the `parallel.md` warning sentence only with a test where a review handoff carrying `inputs.unit_ids` and a manifest writes and reads no store, beside a real single-item attempt that still records.
- Proof includes non-batch completion beside an existing store.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by its own fixture test at the script or hook boundary, which is the cheapest test that catches the failure. A bug-fix criterion shows its test red before and green after. No model or outside stage is under test, so there are no recordings, paid calls or live runs. A test that pins a literal the change removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only, and every proof runs on framework fixtures.

## Leaf architecture

Owned: `unit-outcomes.ts` (new exported predicate); `skill-completion.ts` (the `isHandoffSkill && typeof handoff?.inputs?.manifest_path === 'string'` condition); `verification-gates.ts` `unitArtifactPaths` and the store lookup in `problemRecordContext`; `advance-phase.ts` `manifestDirForRecords` and `checkManifestRule`; `.claude/workflow/orchestrator/parallel.md` (the warning sentence).

Consumers of the changed state:
- `evaluateUnits` already reads its units only from `handoffUnitItems` (`work.items`), so the predicate matches what the evaluator records.
- `batch-size-fit.ts` `batchHandoffJson` emits `work.items` on create, rewrite and repair (C), which keeps criterion 3.
- `bindingsFor` persists the manifest fingerprint independently of the evaluator bindings (B), which keeps that fingerprint for every record.
- `manifest-enforcement.ts` reads the key only together with `inputs.unit_id` and is unchanged (D).

Excluded: keying on SKILL.md `batch:` frontmatter (that breaks `test-uo-worker`); renaming the spider input or the batch key (4b, O4); cleanup of stores already in client folders (client repos are read-only).
