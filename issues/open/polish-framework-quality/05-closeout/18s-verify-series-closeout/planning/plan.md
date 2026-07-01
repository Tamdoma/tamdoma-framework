# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `05-closeout`
Issue root: `issues/open/polish-framework-quality/05-closeout/18s-verify-series-closeout/`

## User Intent Snapshot

Full-gate sweep, reference-index drift audit, cross-leaf terminology consistency pass, standards spot-check, closeout report and broadcast.

- Requested change: verify the whole polished framework as one tree, reconcile what seventeen independently merged leaves left inconsistent, and close the series.
- Outcome sought: every gate green on the final tree; index truthful; terminology consistent; deviations documented; series closed with a broadcast.
- Why this matters now: parallel leaves guarantee local parity, not global consistency; this leaf is the only place cross-leaf drift can be seen and fixed.
- Constraints and exclusions: no new polish scope; only reconciliation of what prior leaves left inconsistent.
- Decision trigger: all seventeen prior leaves merged (dependency barrier).

## Observed Symptom

Seventeen independently merged leaves may have drifted stylistically or left stale index rows.

Concretely foreseeable: terminology chosen independently per leaf (one leaf says "gate script," another "verifier"), index rows whose purposes changed after leaf merges, the deliberately-deferred cross-leaf items (the triplicated canonical-lane paragraph across leaves 13/14 surfaces; frozen cross-leaf rename wishes; deferred findings scattered across seventeen plans).

## Expected Behavior

Every gate green on the final tree; index truthful; terminology consistent; deviations documented.

Observable end state: the full verification suite passes on the merged tree; `audit-reference-index-drift` reports clean or repaired; a closeout report aggregates parity evidence, benchmarks, deferred findings, and inline one-line fixes from all leaves; the closeout broadcast is sent.

## Scope Of The Leaf

Read-mostly across the whole repo and global mirrors; writes limited to index repairs, consistency fixes, and the closeout report.

## Non-Goals

- No new polish passes; no scope reopening; no fixing of deferred findings (they remain future issues).
- No consistency "fix" that changes a frozen token or any behavior — consistency edits obey the same Part III protocol as every leaf.

## Deliverables

- Full-suite verification record; reference-index audit result with repairs; terminology-consistency fixes with evidence; standards spot-check results (~10 sampled files per leaf scope); aggregated deferred-findings ledger; series closeout report at the series root; closeout Discord broadcast.

## Inputs Reviewed

Parent seed, quality-standards, all seventeen leaf implementation plans (parity notes, benchmarks, deferred findings), reference-index, broadcast-issue skill contract.

## Findings

- The full gate inventory assembled across leaves: hooks:typecheck, hooks:verify, hooks:selftest, hooks:parity, framework:verify, contracts:verify, skills:scan, sections:scan, docs:audit-drift, docs:classify-merge, docs:check-merge-recipe-coverage, issues:pull-init-payload byte-check, lifecycle --self-test, every test:* fixture runner, browser-core:test(-render), integrations:verify — this leaf runs all of them on the final tree.
- Terminology authority: `llm-context.md`'s vocabulary section plus quality-standards' one-term-per-concept rule; consistency fixes normalize toward the llm-context vocabulary.
- The spot-check is a sample, not a re-audit: ~10 files per leaf scope drawn across file types, reviewed against the standards checklist; findings either get fixed under Part III or logged.

## Recommended Direction

Run all gates and fixture runners; run audit-reference-index-drift plus manual sweep; sample ~10 files per leaf scope against quality-standards.md; write closeout report; broadcast.

Expansion: sequence as (1) full-suite run, (2) index audit + repairs, (3) terminology sweep with evidence-backed normalizations, (4) spot-check sampling, (5) deferred-findings aggregation, (6) closeout report at `issues/open/polish-framework-quality/CLOSEOUT.md`, (7) broadcast via broadcast-issue.

## Decision Framing

- Terminology normalization direction where two leaves' choices are both defensible — llm-context vocabulary wins; genuinely new terms escalate to the operator.
- Whether spot-check failures at scale (many files failing the sample) warrant reopening a leaf — that is an operator decision surfaced in the report, not this leaf's call.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — full verification:
- [ ] Run the complete gate inventory on the merged tree; record every result in the closeout report.
- [ ] Re-verify global-mirror parity (role-swap-normalized diffs) and payload byte-identity.

Workstream B — index and consistency:
- [ ] `docs:audit-drift` run + manual sweep of rows for every leaf-touched surface; repair with evidence.
- [ ] Terminology sweep across leaf-touched prose; normalize to llm-context vocabulary with per-fix evidence; resolve the deferred canonical-lane triplication (reference-instead-of-restatement if verbatim evidence holds).

Workstream C — spot-check and aggregation:
- [ ] Sample ~10 files per leaf scope (~170 files) against the standards checklist; fix-or-log per finding.
- [ ] Aggregate all leaves' deferred findings and inline one-line fixes into one ledger.

Workstream D — closeout:
- [ ] Write `CLOSEOUT.md` (gate record, benchmarks summary, drift/consistency actions, ledger, residual risks).
- [ ] Send the closeout broadcast; confirm per-leaf broadcasts all fired (or note gaps).

## Acceptance Criteria

Full gate suite green, index audit clean or repaired, spot-check findings resolved or logged, closeout report written, closeout broadcast sent.

Individually checkable: (1) every inventoried gate exits 0; (2) drift audit final state clean; (3) sample coverage ≥10 files per leaf scope; (4) CLOSEOUT.md exists with all five sections; (5) broadcast delivered.

## Constraints And Exclusions

No new polish scope; only reconciliation of what prior leaves left inconsistent.

Binding operator-locked decisions: 1, 2, 4, 5, 7, 13 (final audit), 16, 17 (broadcasts), 18 (sequential last) (see seed).

## Done Means

The merged framework passes its entire verification inventory, its index and terminology are consistent, every deviation is documented in CLOSEOUT.md, and the series is announced closed.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/llm-context.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass; this leaf exists to catch the ones seventeen merges create.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-04 round (closeout bar, broadcast cadence) bound this brief (2026-07-01).
