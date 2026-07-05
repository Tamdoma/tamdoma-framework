# Implementation Plan

Status: Implementation complete with QA pass (2026-07-05); all workstream and regression checks verified.

## Inherited Intent Snapshot

- Requested change: create `/admin-activate-partner`, a prompt-native admin skill that records the install's unique partner identity (the Lens partner id) in `.spec/shared/infrastructure/partner.yaml`, plus its two command-docs rows.
- Execution outcome sought: a three-file diff — one new SKILL.md and two single-row table edits — that is fully inert until an operator runs the command; the YAML is created at operator runtime by the skill, never by this implementation.
- Why this implementation matters now: leaf 04 (`dev-lens-connector`) and every later Lens phase HALT on this identity; its consumer contract must exist and be citable before leaf 04 planning consumes it.
- Constraints and exclusions: see `planning/plan.md` `## Constraints And Exclusions` — YAML carries the unique name only, never secrets or env-var values; one partner per install; no Lens API calls at activation; no templates, scripts, subroutines, hooks changes, or `.spec-template/` entries.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: no new abstractions of any kind — the entire behavior is one SKILL.md shaped by the `admin-activate-workspace` and `deploy-accounts.yaml` precedents.
- Execution trigger: operator approves this synthesized plan and the leaf advances to I-ready.

## Implementation Scope

Exactly three files change; nothing else:

1. `.claude/skills/admin-activate-partner/SKILL.md` — new; the only behavioral surface.
2. `.claude/docs/commands.md` — one Command Overview row.
3. `.claude/workflow/orchestrator.md` — one Commands-table row.

No `.spec/` write happens during implementation. `.spec/shared/infrastructure/partner.yaml` is documented contract only; the skill creates it at operator runtime.

## Non-Goals

- No `reference-index.md` edit — that row lands via merge-time doc maintenance per planning decision 7.
- No template file, no `.spec-template/` entry, no shared read subroutine, no scripts, no hook changes.
- No changes to `admin-activate-workspace`, workspace state schemas, `ensure-spec-exists.ts`, or `deploy-accounts.yaml`.
- No Lens API validation at activation time (leaf 04's doctor concern).
- No automated test fixtures — the behavior is prompt-native; verification is scanner/suite runs plus a lane read-through.

## Deliverables

- `.claude/skills/admin-activate-partner/SKILL.md` with a verbatim frontmatter clone, the sibling section skeleton plus a dedicated `## Consumer Contract` section, four-lane idempotent Process, and settled validation.
- `commands.md` Command Overview row and orchestrator Commands-table row, each in its host table's column voice.
- This execution plan as the leaf's implementation contract.

## Risks

- **Frontmatter drift breaks verification.** A hand-composed partial envelope is the likeliest way to fail `hooks:verify` on an otherwise-correct diff. Mitigation: copy the sibling's frontmatter verbatim, then edit only `name` and `description`; omit `aliases` (`.claude/skills/admin-activate-workspace/SKILL.md`).
- **HALT wording drifts before leaf 04 cites it.** Whatever final message wording lands in SKILL.md becomes the contract leaf 04 cites verbatim; polish message wording during this implementation, not after leaf 04 planning starts. Codes and fix-command reference are fixed by planning decision 5.
- **Lane-blur between mismatch-HALT and correction.** The two lanes differ only by operator intent. The Process section must carry the guard sentence: a supplied different name alone is never correction intent — correction requires the operator explicitly asking to change or correct the value.
- **Identifier-vocabulary confusion.** If SKILL.md says "partner name" without the Lens mapping, operators can enter display names like `MDConsultingNY` where downstream addressing needs `mdc`. Say "Lens partner id" at the input, validation, schema, and consumer-contract points (`tamdoma-lens/workers/api/src/handlers/partners.ts:18`).
- **Docs-row voice mismatch.** The two tables use different column shapes (`What It Does`/`When to Use` vs `Purpose`); write each row in its host table's voice rather than pasting one string twice.

## Ordered Execution Structure

### Workstream 1 — the skill (the only behavioral surface)

Create `.claude/skills/admin-activate-partner/SKILL.md`:

- [x] Frontmatter: copy the `admin-activate-workspace` envelope verbatim (`name`, `version: "1.0.0"`, `_schema_version: "3.0.0"`, `description`, `model: sonnet`, `tools`, `output-type: log`, `workspace: admin`, `context: fork`, `allowed-tools: [Read, Write, Glob, Grep]`, `disable-model-invocation: true`, `user-invocable: true`), then edit only `name: admin-activate-partner` and a fresh `description`; omit `aliases` (`.claude/skills/admin-activate-workspace/SKILL.md`).
- [x] Sections in sibling order with one addition: Purpose, Ownership, When To Use, Input, Input Validation (BLOCKING), Process, Consumer Contract, Must Not, Output, Acceptance Criteria.
- [x] `## Purpose`: record the install's unique partner identity as minimal global `.spec` state; one partner per install; no Lens API calls.
- [x] `## Ownership`: owns `.spec/shared/infrastructure/partner.yaml` only; must not touch workspace state, `.spec/orchestrator/state.md`, Lens credentials/env vars, Lens APIs, or `deploy-accounts.yaml`.
- [x] `## Input Validation (BLOCKING)`: trim → enforce `/^[a-z0-9][a-z0-9-]{1,39}$/` → reject the reserved identifier `master`; state that the value is the Lens partner `id` (the lowercase-slug tenant identifier used for login and `/v1/partners/{partnerId}` addressing), not the Lens display `name` (`tamdoma-lens/workers/api/src/handlers/partners.ts:18`).
- [x] `## Process` as explicit lanes in check order: (a) YAML absent → interview → validate → write → report path and recorded name; (b) present + same or no supplied name → reuse-and-report, no write; (c) present + different supplied name without explicit correction intent → HALT reporting existing path and recorded value; (d) explicit correction request → warn that the value is a durable identity possibly already consumed by Lens provisioning → require confirmation → rewrite the single field through the same validation. Codex's five-bullet phrasing (splitting lane b into value-matches and no-value-supplied bullets) is acceptable; the guard sentence "a supplied different name alone is never correction intent" is mandatory.
- [x] `## Consumer Contract` (dedicated section — the single stable heading leaf 04 cites by name): canonical path; schema block (`_schema_version: "1.0.0"`, `name`); the `name` ↔ Lens `partners.id` mapping sentence; the read-and-HALT convention with both codes and final message wording per planning decision 5 (`MISSING_PARTNER_IDENTITY: Run /admin-activate-partner to record the partner name before this workflow continues.` / `INVALID_PARTNER_IDENTITY: .spec/shared/infrastructure/partner.yaml must contain _schema_version: "1.0.0" and a single name field.`).
- [x] `## Must Not`: no Lens API calls, no extra YAML fields, no template or `.spec-template/` entry, no writes outside the owned file, no rename without the explicit warn-confirm lane, never store secrets or env-var values.
- [x] `## Output` / `## Acceptance Criteria`: mirror the sibling's log-report style; report written-vs-reused and the recorded name.

### Workstream 2 — docs rows

- [x] `.claude/docs/commands.md`: one Command Overview row directly beside `/admin-activate-workspace` (`.claude/docs/commands.md:10`), in that table's `What It Does`/`When to Use` voice — records the install's unique partner identity (Lens partner id) in global `.spec` state; once per install, before Lens workflows.
- [x] `.claude/workflow/orchestrator.md`: one Commands-table row in the same relative position (`.claude/workflow/orchestrator.md:117`), in that table's `Purpose` voice.

### Workstream 3 — verification

- [x] `bun run hooks:typecheck` passes.
- [x] `bun run skills:scan` passes — the shape scanner is the surface that judges the new skill file (`.claude/hooks/scripts/scan-skill-shape.ts` via `package.json:16`).
- [x] `bun run hooks:verify` passes — mandatory, per planning acceptance criterion 6; not conditional on the implementation window.
- [x] Manually eyeball both docs rows — `docs:audit-drift` as wired runs the drift auditor in `--self-test` mode (`package.json:12`) and does not audit this diff's rows; running it is harmless but substitutes for nothing.
- [x] Four-lane read-through against planning acceptance criteria 1–4 (first-run write; reuse; mismatch-HALT; warn-confirm-rewrite) — prompt-native behavior, so this is a text audit, not a script fixture.
- [x] Diff check: exactly three files changed; nothing under `.spec/`, `.spec-template/`, `.claude/workflow/templates/`, `.claude/hooks/`, or `.claude/skills/admin-activate-workspace/`.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-05
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No findings. The diff matches the contract exactly — the settled SKILL.md (verbatim frontmatter clone, five-lane Process with the mandatory guard sentence, character-exact HALT messages, dedicated `## Consumer Contract`) plus the two host-voice docs rows; all three verification gates independently re-run green; both recorded deviations (deferred reference-index row per planning decision 7; scanner-regenerated coverage row) are correctly resolved in `## Doc/Code Tensions`.

#### Fix Checklist

None — no required fixes. Residual risk is confined to two by-design merge-time follow-ups already recorded in the plan: the `reference-index.md` row lands via merge-time doc maintenance, and the `## Consumer Contract` wording is now the frozen citation surface for leaf 04.

## Regression Checklist

- [x] `admin-activate-workspace/SKILL.md` byte-identical to pre-diff.
- [x] `deploy-accounts.yaml` and its consumer (`.claude/skills/dev-cf-workers-setup/subroutines/phases/doctor.md`) untouched.
- [x] `ensure-spec-exists.ts` and `.spec` bootstrap behavior untouched.
- [x] No new entries under `.spec-template/`, `.claude/workflow/templates/`, or `.claude/skills/_shared/`.
- [x] Both host tables render correctly (no broken markdown table rows).

## Rollout Notes

Rollout risk is effectively zero: the diff adds a command surface that does nothing until invoked, and no `.spec/` state is written at implementation time. Revert is a three-file removal. The one ordering constraint is series-internal: the `## Consumer Contract` wording must be final before leaf 04 planning cites it.

## Done Means

The three-file diff exists, `hooks:typecheck` / `skills:scan` / `hooks:verify` all pass, the four lanes read unambiguously against planning acceptance criteria 1–4, and leaf 04 can cite `## Consumer Contract` by heading without paraphrase.

## Grounding Anchors

- `.claude/skills/admin-activate-workspace/SKILL.md`
- `.claude/workflow/skill-shape-contract.md`
- `.spec/shared/infrastructure/deploy-accounts.yaml`
- `.claude/skills/dev-cf-workers-setup/subroutines/phases/doctor.md`
- `.claude/hooks/infrastructure/ensure-spec-exists.ts`
- `.claude/docs/commands.md`
- `.claude/workflow/orchestrator.md`
- `package.json`
- Sibling repo (`C:/Code/tamdoma-lens`, branch `main`): `workers/api/src/handlers/partners.ts`, `docs/data-model.md`, `workers/api/migrations/0008_partners.sql`

## Doc/Code Tensions

- Codex's verification claim that `docs:audit-drift` checks the command docs diverged on verification: `package.json:12` wires it as `bun issues/.scripts/audit-reference-index-drift.ts --self-test`, which validates the auditor itself, not this diff's docs rows. Resolved in Workstream 3: the rows are eyeballed manually; `hooks:verify` remains the mandatory gate per planning acceptance criterion 6.
- The implement-issue skill's anchor-capture rule mandates a `reference-index.md` row in the same pass a new `.claude/skills/` file lands, but this plan's Non-Goals (per planning decision 7) explicitly defer that row to merge-time doc maintenance. Resolved in favor of the operator-approved plan: no reference-index edit in this diff; the row lands at merge time.
- The "exactly three files changed" diff check collides with `hooks:verify` itself: its context-loading scan regenerates `.claude/hooks/tests/context-loading-coverage.md` and appends the `admin-activate-partner` row. Resolved as a scanner-generated byproduct of the mandatory verification gate, not an authored change; the row is kept so the coverage table matches the scanner.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Implementation synthesis from both independent positions and both rebuttal addendums; no forks required an operator call — merged the verbatim frontmatter clone, the dedicated `## Consumer Contract` section, the correction-intent guard sentence, and the corrected verification set (`skills:scan` added, `hooks:verify` mandatory, `docs:audit-drift` self-test coverage recorded).
- 2026-07-05: check-issue contract review — checked by agent Claude, checker LLM Claude Fable 5 (claude-fable-5), addendum authored by Claude. Verdict clean: verified the four-file diff against the plan (SKILL.md frontmatter/sections/lanes/HALT messages/guard sentence, both docs rows in host-table voice, scanner coverage row), confirmed `reference-index.md` carries no `admin-activate-partner` row per the recorded Non-Goal, independently re-ran `hooks:typecheck` / `skills:scan` (68 compliant, 0 failures) / `hooks:verify` (full suite green) in the worktree, worktree clean at `0dab0205`. Merge-ready, awaiting operator approval; phase held at C-ready with no transition.
- 2026-07-05: QA reviewer pass — verdict pass, no defects. Frontmatter verified field-by-field against the sibling envelope (verbatim clone, `aliases` omitted, only `name`/`description` fresh); section order, validation chain, five-lane Process with the mandatory guard sentence, and both HALT messages verified character-exact against planning decision 5. Docs rows confirmed in host-table voice beside `/admin-activate-workspace`; both tables render with correct column counts. Verification independently re-run: `hooks:typecheck`, `skills:scan` (admin-activate-partner COMPLIANT, 68 compliant / 0 failures), `hooks:verify` (32/32, context-loading scan 73 skills, all fixture suites green). Regression sweep clean: sibling skill, `deploy-accounts.yaml`, `doctor.md`, `ensure-spec-exists.ts` untouched; no new `.spec-template/`, `.claude/workflow/templates/`, or `_shared/` entries; only extra diff surface is the scanner-regenerated `context-loading-coverage.md` row already recorded in Doc/Code Tensions. All Workstream 1/2/3 and Regression Checklist items checked off.
