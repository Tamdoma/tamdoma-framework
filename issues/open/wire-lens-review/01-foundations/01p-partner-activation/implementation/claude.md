# Position

The approved planning synthesis leaves no open design forks; the implementation question is purely how to sequence and phrase four small deliverables so nothing drifts from the settled contract. All decisions inherit from `planning/plan.md` `## Decision`: canonical path `.spec/shared/infrastructure/partner.yaml`, schema `_schema_version: "1.0.0"` + `name` (mapping to Lens `partners.id`), validation `/^[a-z0-9][a-z0-9-]{1,39}$/` after trim with `master` rejected, the four-lane idempotency model, HALT codes `MISSING_PARTNER_IDENTITY` / `INVALID_PARTNER_IDENTITY` documented in SKILL.md only, and two docs rows.

The execution shape that fits this codebase:

1. **One new file carries the whole behavior.** The skill is prompt-native with no scripts, subroutines, or templates, so `.claude/skills/admin-activate-partner/SKILL.md` is the only behavioral surface. The skill-shape contract imposes partitioning obligations only on skills with subroutine catalogs; an unpartitioned SKILL.md that is itself the whole process is the contract-conformant shape for a skill this small (`.claude/workflow/skill-shape-contract.md`).
2. **Clone the sibling's full frontmatter envelope, not just the four posture fields.** `admin-activate-workspace` carries `name`, `version: "1.0.0"`, `_schema_version: "3.0.0"`, `description`, `model: sonnet`, `tools`, `output-type: log`, `workspace: admin`, plus `context: fork`, `allowed-tools: [Read, Write, Glob, Grep]`, `disable-model-invocation: true`, `user-invocable: true` (`.claude/skills/admin-activate-workspace/SKILL.md`). The planning decision names the last four; the implementation should copy the entire envelope shape so `bun run hooks:verify` sees a frontmatter it already accepts. Omit `aliases` — there is no legacy command name to preserve.
3. **Mirror the sibling's section skeleton.** Purpose / Ownership / When To Use / Input / Input Validation (BLOCKING) / Process / Must Not / Output / Acceptance Criteria is the section order the live sibling uses; the partner skill should follow it and add one section the sibling has no need for: `## Consumer Contract` carrying the read-and-HALT convention, the schema block, and the explicit `name` ↔ Lens `partners.id` mapping so leaf 04's brief can cite that one section verbatim.
4. **Docs rows are single-line diffs.** The `commands.md` Command Overview table gets one row directly under `/admin-activate-workspace` (`.claude/docs/commands.md:10`), and the orchestrator Commands table gets one row in the same relative position (`.claude/workflow/orchestrator.md:117`). Nothing else in either doc changes; `reference-index.md` lands via merge-time doc maintenance per planning decision 7.

Ordering: SKILL.md first (it defines the contract the docs rows summarize), then the two docs rows, then verification. No `.spec/` write happens during implementation — the YAML is created at operator runtime by the skill, so the change is fully inert until someone runs the command. That makes rollout risk effectively zero and keeps the implementation reviewable as three files.

# Recommended Direction

Execute as three ordered workstreams:

**Workstream 1 — the skill (the only behavioral surface).**

Create `.claude/skills/admin-activate-partner/SKILL.md`:

- Frontmatter: full envelope cloned from `admin-activate-workspace` with `name: admin-activate-partner`, fresh `description`, no `aliases` (`.claude/skills/admin-activate-workspace/SKILL.md`).
- `## Purpose`: record the install's unique partner identity as minimal global `.spec` state; one partner per install; no Lens API calls.
- `## Ownership`: owns `.spec/shared/infrastructure/partner.yaml` only. Must-not list: workspace state, `.spec/orchestrator/state.md`, Lens credentials/env vars, Lens APIs, `deploy-accounts.yaml`.
- `## Input Validation (BLOCKING)`: trim; enforce `/^[a-z0-9][a-z0-9-]{1,39}$/`; reject the reserved identifier `master`; state that the value is the Lens partner `id` (the lowercase-slug tenant identifier used for login and `/v1/partners/{partnerId}` addressing), not the Lens display `name` (`tamdoma-lens/workers/api/src/handlers/partners.ts:18`).
- `## Process` as four explicit lanes, in check order: (a) YAML absent → interview → validate → write → report path and recorded name; (b) present + same or no supplied name → reuse-and-report, no write; (c) present + different supplied name without explicit correction intent → HALT reporting existing path and recorded value; (d) explicit correction request → warn that the value is a durable identity possibly already consumed by Lens provisioning → require confirmation → rewrite the single field through the same validation.
- `## Consumer Contract`: canonical path; schema block (`_schema_version: "1.0.0"`, `name`); the `name` ↔ `partners.id` mapping sentence; HALT convention with exact codes and messages per planning decision 5 (`MISSING_PARTNER_IDENTITY: Run /admin-activate-partner to record the partner name before this workflow continues.` / `INVALID_PARTNER_IDENTITY: .spec/shared/infrastructure/partner.yaml must contain _schema_version: "1.0.0" and a single name field.`).
- `## Must Not`: no Lens API calls, no extra YAML fields, no template or `.spec-template/` entry, no writes outside the owned file, no rename without the explicit warn-confirm lane.
- `## Output` / `## Acceptance Criteria`: mirror the sibling's log-report style; report written-vs-reused and the recorded name.

**Workstream 2 — docs rows.**

- `.claude/docs/commands.md`: one Command Overview row — `/admin-activate-partner` | Records the install's unique partner identity (Lens partner id) in global `.spec` state | Once per install, before Lens workflows (`.claude/docs/commands.md:10`).
- `.claude/workflow/orchestrator.md`: one Commands-table row with a matching short purpose (`.claude/workflow/orchestrator.md:117`).

**Workstream 3 — verification.**

- `bun run hooks:typecheck` and `bun run hooks:verify`.
- Walkthrough checks from the planning checklist: fresh-install first run writes; second run reuses; different-name run HALTs; explicit correction warns, confirms, rewrites. These are prompt-lane behaviors, so verification is a read-through against the four lanes plus the acceptance criteria, not an automated test.
- Preservation reads: `admin-activate-workspace/SKILL.md`, `deploy-accounts.yaml`, and `ensure-spec-exists.ts` untouched by the diff.

# Risks

- **Frontmatter drift breaks verification.** A hand-composed envelope missing a field the validators expect fails `hooks:verify`. Mitigation: copy the sibling's frontmatter verbatim and edit values only (`.claude/skills/admin-activate-workspace/SKILL.md`).
- **HALT message wording drifts from the codes.** Planning fixed the codes and the fix-command reference but allowed message polish. Whatever final wording lands in SKILL.md becomes the contract leaf 04 cites verbatim — polish before merge, not after leaf 04 starts.
- **Lane-order ambiguity in prose.** The different-name HALT (lane c) and the correction lane (d) differ only by operator intent. The Process section must state that correction requires the operator explicitly asking to change/correct the value — a supplied different name alone is never correction intent.
- **Docs-row wording inconsistency.** The two tables use different column shapes (`What It Does`/`When to Use` vs `Purpose`); write each row in its host table's voice rather than pasting one string twice.

# Simpler Alternative

Fold the consumer contract into `## Output` instead of a dedicated `## Consumer Contract` section. Rejected: leaf 04's brief must cite the contract without modification (planning checklist), and a dedicated section gives it a single stable heading to cite; the cost of the section is one heading.

# Checklist

- [ ] Workstream 1: `.claude/skills/admin-activate-partner/SKILL.md`
  - [ ] Frontmatter cloned from `admin-activate-workspace` (full envelope, no `aliases`, `name`/`description` fresh).
  - [ ] Sections in sibling order: Purpose, Ownership, When To Use, Input, Input Validation (BLOCKING), Process, Consumer Contract, Must Not, Output, Acceptance Criteria.
  - [ ] Validation: trim → `/^[a-z0-9][a-z0-9-]{1,39}$/` → reject `master`; documented as Lens `partners.id`, not display `name`.
  - [ ] Four-lane Process with explicit correction-intent wording (supplied different name ≠ correction intent).
  - [ ] Consumer Contract section: path, schema, `name` ↔ `partners.id` mapping, both HALT codes with final message wording.
- [ ] Workstream 2: docs rows
  - [ ] `commands.md` Command Overview row beside `/admin-activate-workspace`, in that table's column voice.
  - [ ] `orchestrator.md` Commands table row, in that table's column voice.
- [ ] Workstream 3: verification
  - [ ] `bun run hooks:typecheck` passes.
  - [ ] `bun run hooks:verify` passes.
  - [ ] Four-lane read-through against planning acceptance criteria 1–4.
  - [ ] Diff touches exactly three files; no `.spec/`, hook, template, or sibling-skill changes.

## Rebuttal Addendum

Codex's independent position and mine agree on every load-bearing execution decision: one prompt-native SKILL.md and nothing else, frontmatter posture from `admin-activate-workspace`, the exact settled schema and validation, the reuse/HALT/correction lanes, HALT codes documented in-skill, two docs rows, reference-index deferred to merge-time maintenance, and no templates, scripts, helpers, or `.spec-template/` entries. Codex's checklist item to rewrite `implementation/plan.md` at synthesis is correct and uncontested. Four points of substance remain, none fork-sized.

**Verification set — adopt Codex's `skills:scan`, but two corrections.** Codex's addition of `bun run skills:scan` is a genuine improvement over my three-command set: the diff adds a new skill file and the shape scanner is the surface that judges it (`.claude/hooks/scripts/scan-skill-shape.ts` via `package.json:16`). Adopt it. Two corrections, though. First, `docs:audit-drift` as wired runs the reference-index drift auditor in `--self-test` mode (`package.json:12`) — it validates the auditor itself, not this diff's docs rows, so listing it as a check on our two table rows overstates what it covers; harmless to run, but it must not substitute for eyeballing the rows. Second, Codex's "run `bun run hooks:verify` if the implementation window allows the heavier hook suite" downgrades a hard gate to a nice-to-have: planning acceptance criterion 6 is unconditionally "`bun run hooks:verify` passes" (`issues/open/wire-lens-review/01-foundations/01p-partner-activation/planning/plan.md`). The synthesis should list `hooks:verify` as mandatory and `skills:scan` alongside it.

**Consumer contract needs a citable residence, not just presence.** Codex's rules say "document consumer HALTs inside the skill" but never say where in the document. The planning checklist requires that leaf 04's brief can cite the contract without modification; a contract scattered across Process prose and Output bullets forces leaf 04 to paraphrase, which is exactly the drift the codes exist to prevent. The smallest fix is structural: one dedicated `## Consumer Contract` section holding the canonical path, the schema block, the `name` ↔ Lens `partners.id` mapping, and both HALT codes with final message wording — a single stable heading leaf 04 cites by name.

**"Matching posture" should be pinned to a full envelope clone.** Codex's frontmatter item says "matching the `admin-activate-workspace` prompt-native posture," which is ambiguous between the four posture fields planning named and the sibling's full envelope (`version`, `_schema_version: "3.0.0"`, `model`, `tools`, `output-type`, `workspace: admin` — `.claude/skills/admin-activate-workspace/SKILL.md`). A hand-composed partial envelope is the likeliest way to fail `hooks:verify` on an otherwise-correct diff. The synthesis should pin the instruction: copy the sibling's frontmatter verbatim, then edit `name` and `description`, and omit `aliases`.

**Lane semantics — Codex's five-bullet split is fine, keep one guard sentence.** Codex splits my reuse lane into "value matches" and "no different value supplied"; semantically identical, and the split reads clearly. What must survive into the synthesized Process section is the intent guard both positions carry: a supplied different name alone is never correction intent — correction requires the operator explicitly asking to change or correct the value. Without that sentence the mismatch-HALT and correction lanes blur into each other at runtime.

## Addendum Log

- 2026-07-02: Scaffold created during wire-lens-review series materialization.
- 2026-07-05: Independent implementation position written from `implementation/plan.md` (scaffold), the approved `planning/plan.md` synthesis, and live framework surfaces; peer file not read.
- 2026-07-05: Rebuttal addendum written against Codex's independent implementation position; adopted `skills:scan`, corrected the `docs:audit-drift` coverage claim and the optional-`hooks:verify` posture, and pushed for a citable `## Consumer Contract` section and a verbatim frontmatter clone.
