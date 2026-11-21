# Final shape: repair-loop-closure (A's picks 2026-11-20)

Corrections marked [C]. Locks otherwise land as written (#777, #778, #779 prose hunks; #792 adapted to `HandoffView`). Fork records: forks/lock-corrections.md, gate-exits.md, supersede-cases.md, rerecord-placement.md, leaf-split.md.

## Leaves (one issue `repair-loop-closure`, all five identities in each leaf's sources)

1. `gate-rerun-supersede` (#792). `repairAcceptedByGateRerun` called from `recordSuperseded` (via `viewOf`, `view.repairs_envelope`, scope from the parsed handoff, null handoff never matches); `boundGateRepairs` extracted from `checkGateRule`; `finalizeDispatch` stamp kept on same outcome or omitted outcome, restamped on outcome change. Cases: Buffalo's three supersede cases and the restamp case; [C] T1 split file and T2 unsplit overwritten `repairs.json` in one shared run folder both close; an unresolved hard break still blocks; a candidate with a null parsed handoff never supersedes.
2. `page-unit-from-page-map` (#777). The six prose hunks only (no #793 hunks).
3. `shared-cause-repair-rule` (#778 D1). `failing-checks.md` paragraph; [C] same paragraph in `rendered-review.md`; [C] remedy split: project file under `src/` → `dev-build-astro apply-change` (kind `component`); checker cause → the checker exit; data cause → reported for the operator as an upstream finding.
4. `upstream-findings-to-operator` (#779 D2). `finished-site-review.md` Step 4 paragraph with [C] lane per producer: `write-batch` → Selected-page rewrite; `design-compose-batch` → `design-create-compositions` route `apply-change`, then the affected units' extraction, finalize, approved save, page assembly and build before the gate rerun; [C] an unbound route's disposition cites the file that renders it (finalize-generated status page or project override); [C] when the gate rule passes, `advance-phase.ts` prints one line per `operator_dispositions` entry of the bound envelope and still advances. No emit check.
5. `repair-gate-exits` (#772, #778 D2/D3 parent side), blocked by `gate-rerun-supersede`. One `parallel.md` Repair Lane paragraph: exits by cause (page file → batch; shared project file → unit failed, parent `apply-change` reverting workarounds, rebuild, rerun, clean rerun supersedes; upstream producer or data → operator disposition, pointer to `finished-site-review.md` Step 4; checker mismatch → `/seed-issue`, framework fix, rerun, sanction only as an explicit operator decision scoped to the cited artifact and removed after the fix; no close-time acceptance); [C] mixed kinds on one unit: `failing_checks` first, rebuild, rerun, `rendered_review` only if still reported; `checkGateRule` "lists N repair unit(s)" refusal gains a suffix naming that section.

## Carried out of this chart

- browser-gate-cost owns one re-record leaf for `fixtures/finished-site-review/recordings/`, blocked by leaves 2 and 4 and its #793 leaf: `capture.ts` `fabricateProducerTree` sources fix, the `finished-site-review.test.ts` expectation flip, recorded-run proof of #777 and #779 Done when; operator grant N1.
- Recorded only: `REPAIR_OWNERS.composition` (other seed); `custom/<slug>.json` spec fallback; page-map bindings without a `src/pages/` source; Korvat shapes (N8).

## Proof

No paid, live or outside call. `bun run hooks:verify`, `bun run hooks:typecheck`; leaf 1 positive case fails without the fix; leaf 4 a synthetic writer-origin finding carried as `producer: operator` gives `repairs: []` and one disposition, and the close prints it; leaves 2, 3 and the prose of 4 and 5 are instruction text reviewed in the leaf, behavior unproven until the re-record (2, 4) or a live round (3).
