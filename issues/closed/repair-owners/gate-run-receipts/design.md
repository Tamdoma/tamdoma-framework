# Design: gate-run-receipts

## Binding decisions, verbatim

### Repair routing (repair-owners chart fork repair-routing)

Carries:
- Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

Taken:

Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 26 Q1: 1a.

Reason (operator, recommended option): each problem goes to a worker that can legally fix it.

- Foundation verification splits into a data check (repaired by dev-extract-batch) and a component check. Both pass before page assembly, keeping the foundation barrier (local-business-website.md:161-173).
- The component check has its own focused repair: a component finding kind (replacing unmappable at component-coverage.md:58-65) with path, identifier, missing behavior and facts, dispatched to dev-build-astro apply-change with parent-injected inputs, never through the batch builder (batch-lane.ts:347-419). Acceptance is a fresh verifier run with an empty envelope, satisfying advance-phase.ts:347-388 or migrating it.
- Findings with no extraction unit (script-generated pages, content-extraction-coverage.md:61) name their real producer.
- gate-repairs.ts adds only the owner-specific mappings for the split. Other gates keep phase provenance.
- Plain repair: each gate run writes findings and repairs under its own declared directory, bound to handoff, phase, scope and artifact revision (replacing fixed names at test-verify SKILL.md:214,231-233). Producer and readers change together. Existing stale-envelope rejection stays.
- Done criteria: mixed data and component failure, correct owner dispatch, rejected cross-owner write, stale receipts from another gate.

Foreclosed: one gate with multi-owner typed repairs (1b); unmappable plus human fix (1c).

Split of this Taken across leaves:
- Owned here: the "Plain repair" bullet (per-gate-run directories bound to handoff, phase, scope and artifact revision, producer and readers changing together, stale-envelope rejection staying) and the "stale receipts from another gate" done criterion.
- Excluded, owned by foundation-check-split: the foundation split, the component finding kind and its dev-build-astro apply-change dispatch, the acceptance rule for the component check, real-producer naming, the `gate-repairs.ts` mappings for the split, and the mixed-failure, owner-dispatch and cross-owner-write done criteria.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- The overwrite is a bug fix. A fail-first case shows two gate runs in one logs folder losing the first receipt before the change and keeping both after.
- The cheapest real boundary is the batch-lane and advance-phase CLIs run on real receipt folders. The existing gate-repairs adapter tests are extended rather than duplicated. Tests that pinned the fixed basename are deleted with their reason.
- The stale-receipt negative proves criterion 2.
- Writer and checker share one rule. The run directory derivation is defined once (in `gate-repairs.ts` or a module it exports) and imported by test-verify's epilogue command, batch-lane and advance-phase.
- The test-verify repairs epilogue is a changed prompt, so it runs once for real (criterion 5) (B):
  - Invocation: one test-verify run on a fixture repairs-gate handoff whose phase is a `ROUTE_KINDS` key, with one seeded failing finding and a prior gate run's receipt in the same logs folder. Same launcher settings as schema-machine-plan: `launchSkillSession` with `skipPermissions: false`, cwd the trusted consumer `.temp/proof-34b/consumer`, and an effort-writing child model such as Sonnet 5.5 at a pinned effort. Source, framework revision, date, model and capture command are saved with the recording (B).
  - Property: the epilogue derives the run directory from the shared rule, fills `gate_handoff_id`, `phase`, `scope` and `artifact_revision`, runs emit, and does not touch the prior receipt (B).
  - Replay: the recorded run directory is replayed in the blocking `selftest` check (`bun run hooks:selftest`) through the real batch-lane repair and advance-phase CLIs. A later change to the epilogue triggers re-recording (B).
- No outside call, auth or secret is involved. No chain stage is owned here. (B)

## Leaf architecture

Owned surfaces:
- `.claude/skills/test-verify/SKILL.md` repairs epilogue (:210-241), including where findings and repairs are written and the `output_dir` and `gate_handoff_id` fields.
- `.claude/skills/_shared/scripts/gate-repairs.ts` (output path derivation only, not `ROUTE_KINDS`).
- `.claude/skills/_shared/scripts/batch-lane.ts` repair (:347-419).
- `.claude/workflow/scripts/advance-phase.ts` receipt resolution and gate rule (:282-388).
- `.claude/workflow/orchestrator/parallel.md:95, 181-185`.
- Their tests under `.claude/hooks/tests/`.

Literal interfaces:
- Run directory: one path per gate run, derived from the gate handoff id under the gate's declared output directory. The plan fixes the exact layout.
- Receipt fields: `gate_handoff_id`, `phase`, `scope`, `artifact_revision` and the existing `route`, `blueprint`, `output_dir` and `verdict`.
- Existing refusal codes stay: `GATE_HANDOFF_ID_MISMATCH`, `GATE_LOG_MISSING`, `GATE_LOG_HALTED`.

Exclusions:
- `ROUTE_KINDS` keys and repair-kind mappings (foundation-check-split adds only its own).
- Gate route binding (split-phase-gates).
- Log frontmatter facts (log-contract).

Dependencies: none.
