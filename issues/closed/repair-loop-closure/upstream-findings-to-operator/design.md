# Design: upstream-findings-to-operator

## Binding decisions, verbatim

Chart: issues/chart/repair-loop-closure.

### Seed decision #779: Render-verify emits write-batch repairs that the phase guard refuses (skill-not-allowed-in-phase), s (forks/decision-779.md)

#### Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed).

- D1. Keep the phase guard strict. `phaseAdmitsSkill` (`.claude/hooks/infrastructure/phase-actor.ts`) admits only the phase skill and its `repairs_with`. Admitting producers named in `repairs.json` is rejected: a `write-batch` or `design-compose-batch` repair writes `.spec` deliverables, and the built page reads them only through extraction, approval and assembly, so the gate would fail the same way forever and skip the content gates.
- D2. In `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`, a `design-compose-batch` or `write-batch` finding resolves its unit as before, then gets `producer: operator`. Its evidence names the original producer, the resolved `unit_id` and `path`, and the phase that admits that producer. It reaches the operator as an `OPERATOR_DISPOSITION` line, the same path finalize-owned status pages already use.
- D3. The operator reruns the page through the selected-page rewrite lane (`.claude/workflow/orchestrator/parallel.md`, Selected-page rewrite: write-batch, review, extraction, finalize, approved save, build) or sanctions the finding.

Verification: render-verify handoff 9733ff29 routed the `/contact` `write-batch` finding to `operator_dispositions`, and emit wrote 0 batch units, so nothing unadmitted was dispatched. The operator chose to delete the duplicate list, applied through direct-mode apply-change on the writer page (write-content, ec136c28) and on the approved page data (dev-build-astro, baa0b6ec). `hooks:verify` exit 0 (5499 pass, 0 fail).

Not in scope: an automatic scoped rewind or replay mode (both consultants: no such rule exists, and it needs per-unit invalidation across content gates, composition, extraction, approval and assembly). Also not in scope: judging copy-shape findings at content review, where `write-batch` is admitted, which Fable proposed as prevention.

Done when: render-verify never emits a `repairs[]` entry whose producer the phase cannot dispatch.

seed decision from Tamdoma/tamdoma-framework#779, taken at import on 2026-11-20, not asked, decided by ivanjuras

### Corrections to #778 and #779 (forks/lock-corrections.md)

A's picks under full autopilot, 2026-11-20, not operator words; dated corrections to the locks under the operator's door words (signposts 2a):

- Q1 1a: the #778 D1 paragraph also goes into `targeted/rendered-review.md`. Correction to #778 D1, 2026-11-20 (A). Rejected 1b: the done-when's failure stays live for review units.
- Q2 2a: correction to #778 D1/D2, 2026-11-20 (A): a cause in a project file under `src/` → `dev-build-astro` `apply-change` (kind `component`); a checker cause → the checker exit in forks/gate-exits.md; a data cause (`_approved` or extraction output) → reported for the operator as an upstream finding, fixed through Selected-page rewrite steps 3 to 5. The worker still reports `failed` naming file, line and missing behavior. Rejected 2b: two of three causes get a no-op fix.
- Q3 3a: correction to #779 D2/D3, 2026-11-20 (A): `write-batch` → Selected-page rewrite; `design-compose-batch` → `design-create-compositions` route `apply-change`, then the affected units' extraction, finalize, approved save, page assembly and build before the gate rerun; an unbound route's disposition cites the file that renders it (finalize-generated status page or project override). Rejected 3b (phase name only): render-verify cannot enter that phase.
- Q4 4a: correction to #779 D2, 2026-11-20 (A): when the gate rule passes, `advance-phase.ts` prints each `operator_dispositions` entry of the bound envelope, one line per entry, and still advances. Standing dissent: B prefers a Repair Lane sentence (4b). Rejected 4b: relies on the parent following prose.
- Q5 5a: no emit check. Rejected 5b (A's own raise): one reviewer slip would stop every admitted repair of the round; the phase guard already refuses loud (signposts 4a). The recorded-run proof of #779's Done when lands with the re-record leaf (forks/rerecord-placement.md).

Corrections 2026-11-20 (A's picks after the final-shape check, slots/final-check-B.md, final-check-D.md):
- Q1/Q2 worker report (B F2): the worker names the outside file, and the line when the supplied evidence shows it, otherwise the import and the missing behavior. The parent locates a line the worker could not read.
- Q2 data cause (B F3, D F1): a `failing_checks` data cause never becomes an operator disposition (`mapFindings` admits only `rendered_review`). The unit comes back `failed` naming the data file. The parent reports it to the operator, who runs Selected-page rewrite steps 3 to 5 for that unit, then the gate reruns and the clean rerun supersedes the failed record.
- Q3 composition tail (B F5, D F2): `design-create-compositions` route `apply-change`, then the composition checks that phase runs (`composition-maps-finalize`, `composition-maps-impeccable-audit`), then Selected-page rewrite steps 3 to 5 for the affected units, rebuild and gate rerun. "Page assembly" is dropped: a page still missing the section returns as an ordinary `dev-assemble-batch` repair.
- Q4 print (D F5): each printed line names the bound receipt path, so the operator can open the finding's evidence.

Corrections 2026-11-20 (A's picks after the second check, slots/final-check-2-B.md, final-check-2-D.md):
- Q2 (D F1): the #778 remedy sentence drops "(kind `component`)": the parent's `apply-change` is the objective-only form (shared source plus named workaround reversions); a structured `repair` is bound to one `repair.path`.
- Q2 data cause (B F2): the operator first establishes which input is wrong. A bad value in the writer artifact starts at that page's writer correction and review (Selected-page rewrite from its start); a bad value only in extraction output starts at step 3. Re-extracting unchanged bad input would approve the same defect again.
- Q3 selector (B F2): Selected-page rewrite step 3 selects rows by changed writer page, and a composition-only edit changes none. The composition tail resolves the affected units' member data paths to their extraction row ids and passes those ids to the rewrite and sync steps.

### Re-record of the finished-site-review recording family (forks/rerecord-placement.md)

A's pick under full autopilot, 2026-11-20, not operator words: 9a. The browser-gate-cost chart owns one re-record leaf for this family, blocked by this chart's `page-unit-from-page-map` and `upstream-findings-to-operator` leaves and its own #793 leaf; it carries the `capture.ts` sources fix, the expectation flip in `finished-site-review.test.ts`, and the recorded-run proof of #777's and #779's Done when; under an operator grant (N1). Carried to browser-gate-cost as a handover instruction. Rejected 9b: two paid runs and a grant wait here.

Correction 2026-11-20 (slots/final-check-B.md F6): the fixture in `capture.ts` gives each route its own static page and a slug-matching unit id, so a sources fix alone does not separate the new join from the old slug guess. The re-record leaf seeds two failing routes with different member ids that share one template source and one assembly unit, and requires one repair entry holding both routes.

Correction 2026-11-20 (slots/final-check-2-D.md F2): the two seeded routes fail `render-coverage`, and the assertion reads that run's `failing_checks` entry (one entry whose `items` name both routes, per #777 D2). Review judgments stay one entry each in `repairs.json`, merged at dispatch.

Correction 2026-11-20 (slots/leaf-review-B.md F3): `checkFinding` checks only a nonempty `unit_id`, so the re-record must observe the exact assembly unit id and `path`, plus both routes in one entry; a successful emit alone does not prove ownership.

### Leaf split (forks/leaf-split.md)

A's pick under full autopilot, 2026-11-20, not operator words: 10a, one issue `repair-loop-closure` with five leaves: `gate-rerun-supersede` (#792, forks/supersede-cases.md), `page-unit-from-page-map` (#777), `shared-cause-repair-rule` (#778 D1, lock-corrections Q1, Q2 worker side), `upstream-findings-to-operator` (#779, lock-corrections Q3, Q4), `repair-gate-exits` (#772, gate-exits Q6, Q7, #778 D2/D3 parent side) blocked by `gate-rerun-supersede` because its text states that leaf's supersession. All five GitHub identities in every leaf's `sources` (one completion owner). Rejected 10b: bundles mix outcomes provable alone. Standing dissent: B (four leaves).

Correction 2026-11-20 (slots/final-check-D.md F4): `repair-gate-exits` is blocked by `gate-rerun-supersede`, `shared-cause-repair-rule` and `upstream-findings-to-operator`.

### Session signposts, applicable lines (forks/signposts.md, A's picks under full autopilot)

- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

/home/ivan/.akrogon/releases/a52d3dad76ee78769b62a18c6798a84030a75a18/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Step 4 is instruction text applied by the review agent; the print is deterministic code with one case and one deliberate break.
- No emit-side producer check (forks/lock-corrections.md Q5): `emitRepairs` writes no file when `mapFindings` throws, so a refusal there would block admitted repairs of the same run; the phase guard `phaseAdmitsSkill` already refuses an unadmitted dispatch.
- The recording family `finished-site-review` loaded Step 4; `finished-site-review.test.ts` still asserts the recorded upstream producers and keeps passing on the old recording. Its flip and the re-record are the browser-gate-cost re-record leaf's (signposts 5a); this leaf makes no model call.
- Criterion 3's emit case uses `mapFindings` as it is on main (a pre-existing key part); the leaf adds no emit code.

## Held disagreements

Not a decision, the decision stands as corrected: against lock #779 D3, Selected-page rewrite never writes a composition map, and on a passing gate no reader prints `operator_dispositions` (`advance-phase.ts` never reads it; the phase is `checkpoint: false`). Evidence: map B F3; map D M4, M5; final checks B F5, D F2; better-than-training, framework main, 2026-11-20. Consequence: a composition finding returns on every rerun, and an upstream-only finding ships with nothing printed. Raised by B and D. State: fixed by A's dated corrections under the operator's door words 2026-11-20 (forks/lock-corrections.md Q3, Q4); unanswered by the operator. B prefers a Repair Lane sentence over the close print (standing dissent on A's pick).

## Leaf architecture

Owned surfaces (framework main):
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`, Step 4 producer paragraph (lock D2 text plus the lane per producer and the unbound-route citation).
- `.claude/workflow/scripts/advance-phase.ts`: on the gate rule's pass for a `--gate-handoff` close, write one stdout line per `operator_dispositions` entry of the bound envelope (`RepairsEnvelope.operator_dispositions` from `repairs-envelope.ts`, which keeps `unit_id` and `judgment`), plus the receipt path. Print only; never a refusal.

Consumers that rely on the changed state:
- `gate-repairs.ts` `mapFindings` routes `producer: operator` plus kind `rendered_review` at `development-render-verify` to `operator_dispositions` (unchanged).
- `batch-lane.ts repair` prints `OPERATOR_DISPOSITION:` inside the repair flow (unchanged).
- `design-create-compositions/SKILL.md` route `apply-change` (`targeted/apply-change`); the ecommerce blueprint's `composition-maps-finalize` and `composition-maps-impeccable-audit` phases. Open for the plan: the exact dispatch wording for those two steps from render-verify, which no test covers. `validatePhaseSequence` (`validate-phase-sequence.ts`) allows a dispatch naming an earlier phase and `skillPhaseDeclarationError` (`phase-sequence.ts`) checks the skill against it, so a handoff naming `composition-maps-finalize` with `design-create-compositions` passes both; the full lane stays unproven (D).
- `parallel.md` Selected-page rewrite step 3 selects rows by changed writer page; the composition lane passes extraction ids instead (`batch-lane.ts` `rewriteItemsFor` validates them against the extraction manifest).

Exclusions:
- Admitting producers in `phaseAdmitsSkill` (lock D1) and a scoped rewind (lock Not in scope).
- `dev-assemble-batch` mapping line in the same file: `page-unit-from-page-map`.
- Buffalo's #793 hunks and its `REPAIR_OWNERS.composition` line.
- The Repair Lane exits paragraph and data-cause route: `repair-gate-exits`.
- The re-record, the `finished-site-review.test.ts` flip and the `capture.ts` sources fix: browser-gate-cost re-record leaf.

Verification: `bun test` on the touched hook test files, then `bun run hooks:verify` and `bun run hooks:typecheck`.
