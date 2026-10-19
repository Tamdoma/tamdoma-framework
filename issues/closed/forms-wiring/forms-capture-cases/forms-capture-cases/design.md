# Design: forms-capture-cases

## Binding decisions, verbatim

### Proof cases
Verbatim from [proof-cases](../../../../chart/forms-wiring/forks/proof-cases.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/forms-wiring/slots/forks-merged.md) and [B's rebuttal](../../../../chart/forms-wiring/slots/forks-rebuttal-B.md).

1. A prerequisite leaf, forms-capture-cases, adds case selection to the existing wiring proof (`run-formspark-build-wiring-proof.ts`) for the always-write empty case and the first-form status case, with a good and a broken case. Both cases seed a ready receipt and make no provider writes (B, A).
2. shown-prop-coverage and deferred-form-action recapture through the existing composition recorder (`record-composition-spine.ts`) and wiring proof. The recorder's fixed consumer is a named shared resource, so its captures run one after another (B).
3. satellite-no-inert-form uses the full satellite replay, which waits on the same pending Sonnet 5.5 high launch probe as satellite-plan-fit.

## Proofs
- 2026-10-17T21:21Z, A: `claude -p --output-format json --model claude-sonnet-5-5 --effort medium "Reply with the single word READY." --allowedTools Skill` in a fresh scratch git folder. Identity: operator's local Claude Code login. Claude Code 2.1.302. Exit 0, is_error false, result READY, 2568 ms, $0.078. Folder removed. Limits: proves the launch flags of the wiring proof and composition recorder (`run-formspark-build-wiring-proof.ts:73`, `:857`, `record-composition-spine.ts:63`) on this host, not a skill run or output quality.

## Correction 2026-10-17, after [B's leaf review](../../../../chart/forms-wiring/slots/leaf-review-B.md) F1-F3
1. forms-capture-cases also adds a read-only request boundary that refuses provider mutations before sending, proved with a synthetic attempted mutation, because the call-log shim forwards after logging (`lib/fetch-call-log-shim.ts:54-61`) (B).
2. It adds a third case, `real-site-form-marker`, since `real-site-form` always submits (`run-formspark-build-wiring-proof.ts:1532`) and plants the final endpoint (`lib/blueprint-fixture.ts:91-101`). deferred-form-action now depends on it (B).
3. Case names follow the runner's `real-` prefix (`:943-945`). The fresh empty case is `real-landing-noform` (B).

### Other forms-wiring decisions
Excluded: owned by the sibling leaves forms-declaration-scope, shown-prop-coverage, deferred-form-action, project-status-pages, formspark-settings-update, emdash-forms, satellite-no-inert-form.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: one session per new case through the wiring proof's existing launch (Sonnet 5.5 medium, Skill only, proved in readiness).
- Broken cases are labelled synthetic seed changes.
- Formspark access is read-only, enforced by the new boundary. GETs read one retained protected proof form (`issues/chart/formspark-api/proofs.md:34`). The env holder is the framework `.env`, loaded in-process by `bun --env-file`.

## Leaf architecture
Owned surfaces: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` case registration (`:943-945`) and seeds (`seedReceipt` at `:1445`), `.claude/workflow/scripts/lib/fetch-call-log-shim.ts` for the boundary, `lib/blueprint-fixture.ts` for the marker plant, their tests.

Literal interfaces: `--case <name>` (`:2156-2163`), `CaseSpec` (`:302`), the call budgets `zero` and `get-only` (`:177-183`), the forms.yaml path `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`.

States and their consumers: per-case recorded outputs and verdicts. Consumers: forms-declaration-scope, deferred-form-action and project-status-pages.

Exclusions: product changes, browser submission, new proof forms, provider writes.

Dependencies: none.

Open for the plan: whether the two form cases reuse the `real-site-form` blueprint without its submit step or a new blueprint fixture.
