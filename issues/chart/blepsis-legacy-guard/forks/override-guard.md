# Override guard

## Question

Q1. When `BLEPSIS_RUNTIME_DIR` points at a runtime dir that does not exist yet, which destinations still get the legacy `~/.tamdoma/browser-core/runtime` profile/render check?

Options under study:
- a. Skip the legacy scan when the resolved destination differs from the default `~/.blepsis/runtime`; the default destination (including an override equal to it) keeps the check; every destination keeps its own `.migrating` check.
- b. Skip the legacy scan whenever `BLEPSIS_RUNTIME_DIR` is set.
- c. Remove the legacy scan entirely.
- d. Framework only: pre-create the spine test dir; blepsis unchanged.

### Carries

- Prior lock, operator 2026-10-04 (blepsis `issues/chart/linux-op-failures/forks/repair-contracts.md` Q4 `4a`): residue never blocks; profile or render entries block a missing destination; `.migrating` refusal first. Foreclosed then: "4b override bypass", migrate deleting residue.
- Prior lock (blepsis `issues/closed/blepsis-v1/runtime-migrate/design.md:66`): legacy path is always `~/.tamdoma/browser-core/runtime`; `BLEPSIS_RUNTIME_DIR` sets the destination only.
- Intake #299: "A test or caller that sets its own `BLEPSIS_RUNTIME_DIR` is not blocked by a legacy folder it never uses." The operator expected nothing to use browser-core.

## Findings

Merged notes: [override-guard-merged](../slots/override-guard-merged.md) (A,B pick 1a; rejected 1b, 1c, 1d). B rebuttal: no disagreement ([override-guard-rebuttal-B](../slots/override-guard-rebuttal-B.md)).

- better-than-training · blepsis bab86d5 `scripts/cdp-core.mjs` `resolveRuntimeDir`, `assertRuntimeSettled`, `ensureRuntimeDir`, read 2026-10-19 (A,B).
- better-than-training · `scripts/migrate.mjs` `runMigrate` uses the selected runtime dir as destination and stages under `<dest>.migrating` (A,B).
- better-than-training · current guard tests pass (24, B run 2026-10-19); none covers a fresh custom destination with legacy blockers present (B).
- operator · #299 intake and the 2026-10-04 Q4 lock (A,B).
- model-knowledge · no outside source applies to this repo-internal guard; no search run (A).
- Differ: B would also prove a successful custom migration and a failed final rename; A keeps only the guard-side custom `.migrating` case because `migrate.mjs` is unchanged.

## Taken

A's pick under autopilot, 2026-10-19: **1a**. The legacy profile/render scan runs only when the resolved destination equals the default `~/.blepsis/runtime` (an explicit, empty, whitespace or differently spelled override that resolves there included). The `.migrating` refusal stays first for every destination. A custom missing destination starts its own profile while the legacy dir stays untouched, and README and SKILL.md say so.

Reason: the guard should follow which runtime is used, not whether a variable is set. A custom dir never adopts the legacy profile, so blocking it protects nothing and failed a leaf overnight (#299). The default destination keeps the 2026-10-04 protection.

Binding avoidance mechanisms: compare resolved paths; `.migrating` first; tests start from a missing destination; real-CLI cases for launch, render and `--port`; legacy contents unchanged.

Rejected: 1b (presence is not identity), 1c (abandons a default-runtime legacy profile), 1d (hides the defect in one caller).

Against a prior lock: this narrows the operator's 2026-10-04 foreclosure of "4b override bypass" to custom destinations only.

Consultant dissent: none (B rebuttal: no disagreement). B's extra migrate-success proof is not adopted, because migrate is unchanged.
