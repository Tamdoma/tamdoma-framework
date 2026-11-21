# Design: shared-cause-repair-rule

## Binding decisions, verbatim

Chart: issues/chart/repair-loop-closure.

### Seed decision #778: Render-verify repair batches work around shared-file causes with per-route page branches, so the def (forks/decision-778.md)

#### Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed).

- D1. A `failing_checks` repair never works around a cause outside its page file. `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md` now says: when a flagged check's cause sits in a shared component, util or layout under `src/`, in approved data, or in the checker, change nothing for that check and report the unit `failed`, naming the file, the line and the missing behavior. A route- or unit-specific branch, prop override or layout swap is not a repair.
- D2. The parent repairs that file once through the existing direct lane: `dev-build-astro` route `apply-change`, kind `component` (`REPAIR_OWNERS` in `.claude/skills/_shared/scripts/gate-repairs.ts`). Direct-mode apply-change already dispatches inside a gate phase. Then rebuild and rerun the gate. No new guard admission or `repairs_with` list is needed.
- D3. Revert the workarounds a repair round already made, in the same apply-change that fixes the shared file.

Verification: one `dev-build-astro` apply-change (handoff 0da32ab4) fixed `remainingBlocks`/`blockMarkdown` (a block keeps a heading not yet shown, and prints only what is not shown) and `joinLead` (no separator before a body starting with punctuation), and restored the six page files (three equal commit 5cbadc068, three equal HEAD). The next render-verify (handoff 9733ff29, 134 routes) matched 13981 paragraphs with 0 missing, and emit wrote 0 batch units. `hooks:verify` exit 0 (5499 pass, 0 fail). Not yet exercised: a repair round under the new D1 rule.

Not in scope: moving the site's typed-or-blocks picker (`section-content.ts` lines past the 93-line kit copy) into the kit with fixtures. Fable flagged it as the larger fix, since every project now writes its own.

Done when: a render-verify repair round whose cause is a shared file ends with the unit failed and the cause named, never a per-route branch in a page file.

seed decision from Tamdoma/tamdoma-framework#778, taken at import on 2026-11-20, not asked, decided by ivanjuras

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
- Instruction text read by a model worker; no script check, no recording, no paid or live call.
- Whether a cause is outside the page file is the worker's choice on the evidence it holds; its record is the existing `failed` unit report in its log. No test holds an expected value for that choice.
- Each targeted subroutine is injected into the worker alone, so the rule sits in both files.

## Held disagreements

Not a decision, the decision stands as corrected: against lock #778 as written, D1 covers `failing_checks` only while `rendered-review.md` has the same gap, and D1/D2 send checker and `_approved` data causes to `dev-build-astro apply-change`, which cannot fix them (`targeted/apply-change.md` edits the Astro project; `approved-page-data.js save` overwrites `_approved`). Evidence: map D M1, M2; map B F2; better-than-training, framework main, 2026-11-20. Consequence: review repairs keep their workarounds and two of three causes get a no-op fix. Raised by B and D. State: fixed by A's dated corrections under the operator's door words 2026-11-20 (forks/lock-corrections.md Q1, Q2); unanswered by the operator.

## Leaf architecture

Owned surfaces (framework main):
- `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md`: one paragraph after step 3.
- `.claude/skills/dev-build-astro/subroutines/targeted/rendered-review.md`: the same paragraph next to its "Change nothing else" step.

Consumers that rely on the changed text:
- `dev-assemble-batch/SKILL.md` maps `failing_checks` and `rendered_review` to these subroutines; its Read stage permits only paths in the work items, which is why the line may be unknown to the worker.
- The parent acts on the `failed` report per `repair-gate-exits` (`parallel.md` Repair Lane).

Exclusions:
- The parent's remedy (lock D2/D3: direct `apply-change`, workaround reversion, rebuild, rerun) and the checker and data exits: `repair-gate-exits`.
- The lock's "(kind `component`)" wording: corrected away (forks/lock-corrections.md, second-check correction), not stated in the worker files.
- Moving the site's typed-or-blocks picker into the kit (lock Not in scope).
- `REPAIR_OWNERS` in `gate-repairs.ts`: unchanged.

Verification: `bun run hooks:verify`.
