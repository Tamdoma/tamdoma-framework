# Planning Brief

Imported seed: `issues/open/schema-version-gating.md`
Issue root: `issues/open/schema-version-gating/`

## User Intent Snapshot

Requested change: Make the schema-update gate in `admin-schema-sync` trustworthy by enforcing that a schema content change moves the schema's declared `version:` field, and by giving the consumer-side gate a way to detect an unbumped content change instead of trusting the declared version alone.

Outcome sought: A schema content change that ships without a version bump can never be silently classified as auto-apply; the operator is gated on evidence the framework verified itself.

Why this matters now: An upstream framework update extended a schema's operation enum while the schema's `version:` stayed at `"1.0.0"`. `admin-schema-sync` auto-applied it because the signal it gates on was never emitted. The instance was harmless; the mechanism defect reproduces for every future unbumped schema change, including a breaking one.

Constraints and exclusions: Keep the patch/minor/major tier model unchanged as the operator-facing contract. Do not prompt on every schema change (gate fatigue). The enum extension that exposed this needs no remediation. No consumer-app remediation.

Decision trigger: The operator has settled the four design forks (escalation tier, check placement, core depth, tier inference — see Decision Framing); planning is decided when both consultants have converged through synthesis within those settled bounds.

## Observed Symptom

An upstream framework update changed `.claude/schemas/browser-pack.schema.yaml`'s content (two new operation enum values) while the schema's declared `version:` field stayed byte-identical at `"1.0.0"` across the merge range. `admin-schema-sync` classified the change as auto-apply and proceeded without prompting — correctly, per its instructions, because the declared version it keys on never moved.

## Expected Behavior

`admin-schema-sync`'s contract is version-aware gating keyed off the declared semantic version: patch auto-updates, minor shows a diff and confirms, major shows a migration guide and requires explicit decisions (`.claude/skills/admin-schema-sync/SKILL.md`). An additive enum extension is semantically a minor change; it should have moved the schema to `1.1.0` and triggered the confirm gate. The framework should both (a) enforce upstream that content changes move the version and (b) let the consumer-side gate detect an unbumped change from the content diff itself.

## Violated Framework Intent

Consumers are supposed to be protected from silently absorbing schema changes they should have reviewed — that is the entire purpose of the minor and major tiers. The gate's trigger is a field nothing enforces: the discipline of hand-bumping the version string upstream is unchecked, so the gate is only as reliable as that discipline.

## Broken Systemic Contract

A gate whose trigger condition is maintained by convention rather than enforcement is not a gate.

1. Nothing enforces the bump: no check in `framework:verify`, the hook test suite, or elsewhere asserts that a schema content change also changes the schema's `version:` field.
2. `admin-schema-sync` has no deterministic core: it is a single prose `SKILL.md`, unique in the update chain — `admin-factory-update` carries `scripts/run-delta-scan.ts` and `admin-apply-framework-update` carries `scripts/run-reconcile.ts`.
3. The deterministic evidence needed already exists one step upstream: `run-delta-scan.ts` computes `schema_changed` from the two-tree merge range (`classifyDelta`, `schema_changed: classified.some(...category === "schema")`) and then hands the decision to a skill that reads a self-declared version string.

Open failure mode: a future breaking schema change shipped without a version bump silently auto-applies, defeating the major-tier migration gate.

## Scope

- Enforcement that a schema content change under `.claude/schemas/` moves that schema's declared `version:` field.
- Content-aware fallback in `admin-schema-sync`: when the body changed across the merge range but the declared version did not, refuse auto-apply and escalate to an operator-facing gate.
- A deterministic core for `admin-schema-sync` sufficient to carry that check, following the sibling pattern (`scripts/` directory beside `SKILL.md`).

## Non-Goals

- No change to the tier model semantics (patch/minor/major meanings stay as documented).
- No prompt-on-every-change behavior; the gate stays proportionate.
- No remediation of the enum extension that exposed the defect.
- No consumer-app remediation.

## Deliverables

- A fixture-backed test in the `framework:verify` chain that fails when a schema's content changes without its `version:` field changing.
- A minimal deterministic mismatch-detector script for `admin-schema-sync` over the merge range, escalating unbumped changes to the minor confirm gate.
- Updated `admin-schema-sync/SKILL.md` contract prose reflecting the evidence-based tier determination.
- Regression fixture: schema body changed, version unchanged → operator gated, not auto-applied.

## Inputs Reviewed

- Seed report `issues/open/schema-version-gating.md` (this issue's `seed_path`).
- `.claude/docs/reference-index.md` — rows for `admin-schema-sync`, `admin-factory-update`, `run-delta-scan.ts`, `run-reconcile.ts`.
- `.claude/skills/admin-schema-sync/SKILL.md` — full live surface.
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` — full live surface.
- `.claude/schemas/browser-pack.schema.yaml` — schema `version:` field shape.
- `package.json` — `framework:verify` and `hooks:verify` script chains.
- `.claude/docs/validation.md` — deterministic verification doctrine (line 59 region).
- `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` — configured grounding docs.

## Findings

- `admin-schema-sync/SKILL.md` is 27 lines of prose with the three-tier version logic and no scripts directory; siblings in the same composed flow each carry deterministic cores. Confirmed live.
- `run-delta-scan.ts` already computes `schema_changed` deterministically from `git diff <pre> <post> --name-only` and exposes the merge range; it does not diff schema bodies or read `version:` fields. Extending per-schema evidence (which schema files changed, whether each one's `version:` moved) is a natural adjacency.
- Every schema under `.claude/schemas/` declares a top-level `version:` string (verified on `browser-pack.schema.yaml`).
- `framework:verify` (package.json) is the umbrella deterministic check chain and already carries `test:factory-update-delta-scan`; a schema-version-bump fixture test fits this registration pattern. There is no separate CI pipeline surface consulted in this pass.
- `framework-overview.md` contains no schema or update-chain vocabulary; the seed's citation of it is intent-level only.

## Decision Framing

All four forks are operator-settled (grill pass, 2026-07-15); consultants treat them as locked decisions and do not re-open them.

Fork 1 — escalation tier for an unbumped content change: **settled — minor show-diff-and-confirm gate** (seed option b). An unbumped body change refuses auto-apply and escalates to the existing confirm gate; no hard `MANUAL ATTENTION` tier and no special labeling beyond the standard diff presentation.

Fork 2 — upstream enforcement placement: **settled — fixture-backed test registered in the `framework:verify` chain** in `package.json`, matching the `test:factory-update-delta-scan` registration pattern. Ships in this issue, not split out.

Fork 3 — depth of the deterministic core: **settled — minimal mismatch detector.** A script under `admin-schema-sync/scripts/` that diffs schema bodies versus `version:` fields over the merge range and reports per-schema bump status; `SKILL.md` prose continues to drive tier handling for correctly-bumped changes.

Fork 4 — tier inference: **settled — no inference.** The framework detects only the version/content mismatch and escalates; the operator judges severity from the shown diff. No semantic-diff classification engine.

## Detailed Checklist

- [ ] Workstream A — consumer-side content-aware gate
  - [ ] Add a minimal deterministic mismatch-detector script under `.claude/skills/admin-schema-sync/scripts/` that, given the merge range, lists changed schema files and whether each one's declared `version:` moved. No tier classification, no semantic diff inference.
  - [ ] Wire `admin-schema-sync/SKILL.md` to consume that evidence: an unbumped body change can never classify as auto-apply and escalates to the existing minor show-diff-and-confirm gate.
  - [ ] Preserve the documented tier semantics for correctly-bumped changes; the prose contract keeps driving those.
- [ ] Workstream B — upstream bump enforcement
  - [ ] Add a fixture-backed test that fails when a schema's content under `.claude/schemas/` changes without its `version:` changing.
  - [ ] Register it in the `framework:verify` chain in `package.json`, following the `test:factory-update-delta-scan` registration pattern.
- [ ] Workstream C — regression evidence
  - [ ] Fixture: schema body changed, version unchanged → gate fires (not auto-apply).
  - [ ] Fixture: schema body changed, version bumped correctly → existing tier behavior unchanged.
  - [ ] Fixture: no schema change → no gate.
- [ ] Preservation constraints
  - [ ] `.spec/` agent workspace folders are never auto-deleted (existing `admin-schema-sync` protection stays intact).
  - [ ] `admin-factory-update`'s composed flow and `schema_changed` front-gate contract remain compatible.

## Acceptance Criteria

- [ ] A schema content change that does not move the schema's declared `version:` field cannot be silently classified as auto-apply by `admin-schema-sync`.
- [ ] `admin-schema-sync` derives its gate decision from evidence it can verify itself (the content diff over the merge range), not solely from a declared field taken on trust.
- [ ] A check exists in the `framework:verify` chain that fails when a schema's content changes without its `version:` field changing.
- [ ] The behavior is regression-tested with a fixture: schema body changed, version unchanged → the operator is gated, not auto-applied.
- [ ] The documented version tiers (patch/minor/major) remain the operator-facing model; this issue changes how the tier is determined, not what the tiers mean.

## Constraints And Exclusions

- Do not remove or relax the existing version-tier model.
- Do not prompt on every schema change; the gate must remain proportionate.
- The enum extension that exposed this defect is not the bug and needs no remediation.
- No consumer-app remediation belongs in this issue.

## Done Means

An unbumped schema content change arriving through a framework update is deterministically detected and put in front of the operator, and an enforcement check upstream fails any framework change that ships a schema content edit without a version bump.

## Grounding Anchors

- `.claude/docs/reference-index.md` - first lookup surface; rows for the update-chain skills and their deterministic cores (partial read: Skills section and schema/version-matching rows; remaining sections not consulted).
- `.claude/skills/admin-schema-sync/SKILL.md` - the version-aware gate contract; confirmed prose-only, no scripts.
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` - confirmed `schema_changed` deterministic computation and merge-range plumbing.
- `.claude/schemas/browser-pack.schema.yaml` - confirmed top-level `version: "1.0.0"` declared-version shape.
- `package.json` - `framework:verify` / `hooks:verify` chains; registration pattern for deterministic fixture tests.
- `.claude/docs/validation.md` - deterministic verification doctrine.
- `.claude/docs/llm-context.md` - configured vocabulary doc; skill frontmatter version vocabulary.
- `.claude/docs/framework-overview.md` - configured vocabulary doc; no schema/update-chain content found.
- `issues/.scripts/lifecycle.ts` - `createIssueState` used for issue materialization.
- `issues/config.yaml` - grounding configuration.

## Doc/Code Tensions

1. Seed tension confirmed: `admin-schema-sync/SKILL.md` documents three version tiers with distinct operator consequences, and nothing in `framework:verify`, `hooks:verify`, or the hook tests validates the `version:` field those tiers read. Resolved term: gate-trigger integrity defect.
2. Seed tension confirmed: `.claude/docs/validation.md` establishes deterministic verification doctrine and the sibling update-chain skills carry script cores, while `admin-schema-sync` carries none — confirmed by live directory listing (`SKILL.md` only).
3. Seed tension confirmed: `run-delta-scan.ts` computes `schema_changed` deterministically and the composed flow hands the gate decision to prose that reads a self-declared version string; the deterministic evidence is discarded one step before it is needed.
4. New: the seed cites `.claude/docs/framework-overview.md` as an intent anchor, but the live doc contains no schema, version, or update-chain vocabulary; framework intent for this issue is carried by the skill contract and `validation.md` instead.
5. Index drift check: `reference-index.md` row for `admin-schema-sync` ("Applies schema updates with version-aware handling") matches the live surface. No drift observed.

## Addendum Log

- Imported from seed `issues/open/schema-version-gating.md` on 2026-07-15; grounding pass confirmed all three seed tensions against live surfaces.
- Planning grill round 1 (2026-07-15): operator settled all four forks — minor confirm gate, framework:verify placement, minimal mismatch detector, no tier inference.
