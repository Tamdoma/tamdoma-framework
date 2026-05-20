# Seeded Framework Issue

## User Intent Snapshot

The operator repeatedly deletes `issues/satellite-network/` as stale-looking workflow exhaust. The folder keeps reappearing across commits. The operator wants to know why a folder that looks like an issue-lifecycle artifact resurrects itself, and wants the resurrection mechanism removed at the framework level rather than papering over it with a one-off restore.

## Observed Symptom

`issues/satellite-network/06-integration/<P-draft-...>-satellite-network-blueprint-orc/planning/plan.md` is treated as a hard runtime dependency by the framework verification lane:

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts:250-254` (`parseRegistryRows()`) hard-reads `issues/satellite-network/06-integration/`, scans for a subfolder ending in `-satellite-network-blueprint-orc`, and parses its `planning/plan.md` as the canonical Coordination Ask Registry data table. Missing folder throws `Coordination Ask Registry issue root missing for satellite-network-blueprint-orc`.
- `package.json:47` registers `test:satellite-network-blueprint` and `package.json:28` chains it as the final step of `framework:verify`.

Effect: any deletion of `issues/satellite-network/` causes `framework:verify` to fail. The next fix or merge cycle re-commits the folder. Commit history shows this resurrection pattern across `140524d7`, `24dc23d3`, `6785248b`, and most recently `56a16ee2`. The restored `plan.md` even self-describes as "a restored source-of-truth issue artifact for the existing satellite-network verifier" — confirming the folder has silently become permanent test-input infrastructure rather than transient workflow exhaust.

The neighboring `validateNoParallelArtifacts()` guard (`test-satellite-network-blueprint.ts:244-248`) already blocks a `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` twin, signalling the framework intends one canonical home for this registry. The chosen home (`issues/`) sits outside any documented framework data zone.

## Expected Behavior

Framework verification scripts consume their fixture data and source-of-truth tables from durable, documented framework-owned paths (under `.claude/`, `.spec/shared/`, or an explicit workspace fixture/kit subtree). Contents of `issues/` are transient workflow-skill artifacts that can be safely removed by `merge-issue` cleanup without breaking any framework verification lane.

Deleting any issue-root folder under `issues/` must never break `framework:verify`.

## Violated Framework Intent

Two framework intents are violated.

1. **Zone ownership boundary.** `.claude/docs/architecture.md` Core Layout (lines 7-24) enumerates the framework's runtime ownership zones as `.claude/` (framework software), `.spec/` (runtime state and deliverables), `integrations/`, and named workspace output folders. `issues/` is not part of this ownership model. It is the working surface of the `consult-issue`, `implement-issue`, `check-issue`, and `merge-issue` workflow skills — its folders move through the documented state prefixes `P-draft → P-synth → I-draft → I-synth → I-ready → C-ready → C-fix → D-merge` and are deleted by `merge-issue` cleanup. By making a verification script depend on `issues/` content, the framework silently extends its own ownership boundary into a zone that other skills are explicitly licensed to mutate and delete.

2. **Verification-lane data provenance.** `framework:verify` is the framework's deterministic verification entry point per `.claude/docs/architecture.md` § Verification. Its inputs must come from stable, framework-controlled paths. Sourcing a registry data table from a still-in-flight issue folder couples deterministic verification to a non-deterministic, lifecycle-managed surface.

## Why This Is Framework-Owned

The defect lives entirely in framework-owned files:

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — the script that reads from `issues/`.
- `package.json` — the framework script registry that wires the test into `framework:verify`.
- Implicit: the absence of a documented framework rule forbidding verification scripts from consuming source-of-truth data out of `issues/`.

No consumer-project or app-side internals are required to diagnose or fix it. There are no app-owned cleanup obligations.

## Broken Systemic Contract

Implicit framework contract: **scripts wired into `framework:verify` must source canonical data from framework-owned paths, not from the `issues/` workflow-skill lifecycle home.**

This contract is currently honored by every other verification script in `package.json:8-28` — they read fixtures from `.claude/skills/*/test/`, `.claude/hooks/tests/`, `.claude/skills/_shared/libraries/*/scripts/`, and similar framework-owned locations. The satellite-network blueprint test is the sole verification script that violates it. The violation is silent because there is no guard.

A related guard (`validateNoParallelArtifacts()`) exists for the JSON twin of the same registry but does not cover the markdown-in-`issues/` form that is actually canonical.

## Scope Of The Framework Problem

In scope:
- Relocate the Coordination Ask Registry table from `issues/satellite-network/06-integration/<P-draft-...>-satellite-network-blueprint-orc/planning/plan.md` to a framework-owned home (candidates: a fixtures/kit folder beside the script under `.claude/workflow/scripts/`, or a satellite-network workspace fixture folder under `.claude/workspaces/seo/satellite-network/`).
- Update `parseRegistryRows()` in `.claude/workflow/scripts/test-satellite-network-blueprint.ts` to read from the new stable path.
- Extend `validateNoParallelArtifacts()` to also forbid the `issues/satellite-network/**/coordination-ask-registry` markdown form from being treated as canonical, so the previous home cannot silently reactivate.
- Add one durable framework rule (in `.claude/docs/architecture.md` § Verification or in a verification-script principles doc) stating that scripts wired into `framework:verify` must not read source-of-truth data from `issues/`.
- Once the script no longer reads from `issues/`, delete the lingering `issues/satellite-network/` folder in the same change so the resurrection cycle terminates.

Out of scope:
- Any change to the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` skills themselves.
- Any change to the Coordination Ask Registry semantics — the nine-row table content is preserved verbatim, only its file home moves.
- Any change to other satellite-network test fixtures or to the `.spec/orchestrator/handoffs/satellite-network-blueprint-handoff.json` fixture, which is already correctly placed.

## Recommended Direction

1. Choose a stable framework home for the registry table. Recommended placement: `.claude/workflow/scripts/fixtures/satellite-network-blueprint/coordination-ask-registry.md`, keeping it adjacent to the only consumer script. Alternative: `.claude/workspaces/seo/satellite-network/fixtures/coordination-ask-registry.md` if the registry is conceptually a workspace-level artifact rather than a script-level one.
2. Move the markdown registry table verbatim to the chosen path.
3. Replace the `readdirSync(...).find(...)` discovery in `parseRegistryRows()` with a direct `readText` of the fixed path. Keep the header-row assertion and malformed-row error semantics identical.
4. Extend `validateNoParallelArtifacts()` to assert no `issues/satellite-network/**/planning/plan.md` exists containing the registry header row, or — simpler — assert that `issues/satellite-network/` does not exist at all.
5. Delete `issues/satellite-network/` in the same commit that lands the relocation, so the resurrection chain ends with a green `framework:verify`.
6. Add a one-paragraph note to `.claude/docs/architecture.md` § Verification explicitly stating that framework verification scripts MUST NOT source canonical data from `issues/`.

## Acceptance Criteria

- `bun run framework:verify` passes with `issues/satellite-network/` absent from the repo.
- `git rm -rf issues/satellite-network/` followed by `bun run framework:verify` produces no error.
- `parseRegistryRows()` no longer references `issues/` in any code path.
- `validateNoParallelArtifacts()` (or an equivalently-named guard in the same file) fails fast if anything places a registry-shaped markdown table under `issues/satellite-network/`.
- `.claude/docs/architecture.md` documents the rule that verification scripts must not source canonical data from `issues/`, and the relevant framework-overview or verification doc reflects the same rule.
- The 9-row Coordination Ask Registry content (table headers `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |` and all row data) is byte-identical at the new path.

## Constraints And Exclusions

- Do not modify the registry table content. Only its file home moves.
- Do not introduce a new "registry loader" abstraction. A direct `readText` of the new fixed path is sufficient; the script is the only consumer.
- Do not weaken or remove the existing `validateNoParallelArtifacts()` JSON-twin check; extend it, do not replace it.
- Do not migrate any other content out of `issues/satellite-network/` into a new home — if anything else there is also test-input infrastructure rather than workflow exhaust, that is a separate seed.
- Do not change `package.json` script wiring beyond what the relocation strictly requires.
- Do not touch the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` workflow skills as part of this fix.

## Sanitized Evidence Summary

A framework verification script wired into the canonical verification lane consumes a source-of-truth data table from a workflow-skill lifecycle folder that the framework's own architecture doc does not list as a runtime data zone. The folder is therefore deleted by humans expecting workflow exhaust and re-committed by humans patching the verification failure — a stable resurrection loop. The fix is to relocate the data to a framework-owned path, add a guard that prevents the old home from being reused, and document the contract that verification scripts must not read canonical data from the issue lifecycle home.

## Framework Context Anchors

### Skills

_None directly consulted; the issue is a verification-script / data-home concern, not a skill contract concern._

### Documentation

- `.claude/docs/reference-index.md` — confirmed `issues/` is not enumerated as a framework runtime data zone in the reference index; verification entry point is `framework:verify` per the Root Artifacts and Workflow sections.
- `.claude/docs/framework-overview.md` — confirmed the three documented runtime zones (`.claude/`, `.spec/`, root output folders) and verification semantics; `issues/` is not a documented framework runtime zone.
- `.claude/docs/architecture.md` — Core Layout § (lines 7-24) and Verification § grounding.

### Workflow

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — verification-script source consulted as live evidence at lines 244-275 (`validateNoParallelArtifacts()` and `parseRegistryRows()`).

### Principles

_None directly consulted._

### Root Artifacts

- `package.json` — confirmed script wiring at line 28 (`framework:verify`) and line 47 (`test:satellite-network-blueprint`).

## Doc/Code Tensions

- `.claude/docs/architecture.md` Core Layout (lines 7-24) and Ownership Model (lines 26-34) do not list `issues/` as part of the framework's ownership model. Live code at `.claude/workflow/scripts/test-satellite-network-blueprint.ts:250-254` nevertheless reads `issues/satellite-network/06-integration/.../planning/plan.md` as the canonical Coordination Ask Registry source. This is an undocumented dependency: the architecture doc treats `issues/` as outside framework ownership, while the verification lane treats it as permanent framework-owned data. Resolution direction recorded in `## Recommended Direction` above: relocate the data and document the rule.
- `.claude/docs/architecture.md` § Verification names `bun run framework:verify` as the deterministic framework verification entry point but does not state any data-provenance constraint for the scripts it chains. The implicit contract that scripts must source data from framework-owned paths is honored by every other script in `package.json` except the satellite-network blueprint test. Resolution direction: add the data-provenance constraint to `.claude/docs/architecture.md` § Verification.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts:244-248` (`validateNoParallelArtifacts()`) explicitly guards against a JSON twin at `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json`, signalling that the framework intends a single canonical home — yet leaves the actually-canonical markdown-in-`issues/` home unguarded. Resolution direction: extend the guard.
