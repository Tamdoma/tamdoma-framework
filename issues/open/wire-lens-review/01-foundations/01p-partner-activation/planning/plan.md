# Planning Brief

Parent seed: `issues/open/wire-lens-review.md`
Series: `issues/open/wire-lens-review/`
Phase: `01-foundations`
Issue root: `issues/open/wire-lens-review/01-foundations/01p-partner-activation/`

## User Intent Snapshot

Add user-invoked admin-activate-partner that records the install's unique partner name as minimal global .spec state all blueprints and workspaces can read.

- Requested change: a new `/admin-activate-partner` command, modeled on `/admin-activate-workspace`, that writes a minimal global partner YAML.
- Outcome sought: every blueprint and workspace can answer "whose partner is this project" from one durable global surface; the Lens phases HALT instructively when it is absent.
- Why this matters now: the `wire-lens-review` series provisions Lens resources on the partner's account; without a partner identity nothing downstream can address the right Lens partner, and the operator wants this identity reusable "for lots of different things in the future."
- Constraints and exclusions: the YAML stays minimal — a unique partner name only; one partner per install; activation itself makes no Lens API calls.
- Decision trigger: operator-locked in the series grill (round 4); the shape decisions below are now settled by dual-consultant synthesis.

## Observed Symptom

No framework surface records whose partner a project belongs to, so Lens phases have no partner identity to provision against.

Concretely: `.claude/` and `.spec/` carry no partner concept anywhere (a repo-wide search finds "partner" only as an unrelated generic word). The orchestrator's Commands table (`.claude/workflow/orchestrator.md`) lists workspace/project admin commands but nothing partner-scoped. The Lens integration's partner credential (`LENS_PARTNER_API_KEY_PROD`, `integrations/lens/README.md`) names an env var but no identity: an API key is not a name that blueprints, deliverables, or reports can reference.

## Expected Behavior

/admin-activate-partner interviews the operator, validates the name against the verified Lens partner-id contract, writes the minimal partner YAML once per install idempotently, and consumers HALT instructively when it is absent.

Fully expanded:

1. First run: the skill asks the operator for the partner's unique name (the Lens partner id — a lowercase slug like `mdc`), validates it against the verified Lens contract (`/^[a-z0-9][a-z0-9-]{1,39}$/`, not `master`), writes `.spec/shared/infrastructure/partner.yaml`, and reports the written path and recorded name.
2. Re-run with an existing YAML: reuse-and-report by default; a different supplied name without explicit correction intent HALTs with the existing path and recorded value; an explicit correction request runs the warn-and-confirm lane before rewriting.
3. Consumer contract: a documented read-and-HALT convention in the skill's SKILL.md (codes `MISSING_PARTNER_IDENTITY` / `INVALID_PARTNER_IDENTITY`, fix message naming `/admin-activate-partner`) that `dev-lens-connector` (leaf 04) and future consumers apply uniformly.
4. Docs: the command appears in `.claude/docs/commands.md` and the orchestrator Commands table like its `admin-activate-workspace` sibling.

## Scope Of The Leaf

.claude/skills/admin-activate-partner/**, the global partner YAML contract at `.spec/shared/infrastructure/partner.yaml`, and the commands documentation rows.

Named surfaces:

- `.claude/skills/admin-activate-partner/SKILL.md` — the only new skill file; no subroutines, no scripts, no templates.
- `.spec/shared/infrastructure/partner.yaml` — the canonical partner identity residence (settled fork 1).
- `.claude/docs/commands.md` row and `.claude/workflow/orchestrator.md` Commands table row.

## Non-Goals

- No Lens API validation of the partner name at activation time (activation is offline-capable; Lens-side existence/equality is leaf 04's doctor concern).
- No multi-partner registry, no per-workspace partner selection (operator locked one partner per install).
- No extra partner fields (credentials env names, mockup host, colors, emails) — the Lens partner record owns those; the YAML carries the unique name only.
- No derived or secondary fields — the YAML stores the single partner identity value only (settled fork 2, revised after live-Lens regrounding: the value is the Lens partner id and is validated against its verified slug contract).
- No physical template file and no `.spec-template/` entry — the schema documented in SKILL.md is the template; nothing mechanically copies partner state.
- No shared read subroutine — promote only when a second real consumer proves executable reuse is needed.
- No changes to `admin-activate-workspace` or existing workspace state schemas.

## Deliverables

- `admin-activate-partner` skill folder registered per the skill naming convention (`admin` prefix), SKILL.md only.
- Global partner YAML contract: canonical path `.spec/shared/infrastructure/partner.yaml`, schema `_schema_version: "1.0.0"` + `name`, documented in SKILL.md.
- Consumer read-and-HALT contract documented in SKILL.md with exact HALT codes and messages, written so leaf 04's brief can cite it verbatim.
- Docs rows: `commands.md`, orchestrator Commands table.

## Inputs Reviewed

- Parent seed `issues/open/wire-lens-review.md` with all operator-locked decisions.
- Operator grill answers (round 4): minimal name-only YAML, global residence, one partner per install, uniqueness required.
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`): independent positions, one rebuttal round each, plus an operator-invoked second rebuttal round.
- Grounded framework surfaces listed under `## Grounding Anchors`.

## Findings

- `admin-activate-workspace` is the operator-blessed model: user-invoked, creates-or-reuses runtime state before blueprint execution; its frontmatter posture (`context: fork`, `allowed-tools: [Read, Write, Glob, Grep]`, `disable-model-invocation: true`, `user-invocable: true`) is the clone source (`.claude/skills/admin-activate-workspace/SKILL.md`).
- `.spec/shared/infrastructure/deploy-accounts.yaml` is the live precedent for exactly this artifact class: an install-global plain-YAML identity registry with a `_schema_version` envelope and generic keys, read inline by a consumer subroutine with no shared helper (`.claude/skills/dev-cf-workers-setup/subroutines/phases/doctor.md`).
- Every live `.spec/shared/` entry is a category folder (`business/`, `deliverables/`, `infrastructure/`); a flat file there would be a new placement convention.
- `workspace-state-template.md` exists only because `ensure-spec-exists.ts` mechanically copies it (`.claude/hooks/infrastructure/ensure-spec-exists.ts:158`); no copy primitive exists for partner state, so a physical template would be dead schema-drift surface.
- The sibling repo is now available at `C:/Code/tamdoma-lens` (branch `main`), so the Lens-side contract is verified: the unique partner identity is `partners.id` — a lowercase slug validated as `/^[a-z0-9][a-z0-9-]{1,39}$/` with the reserved identifier `master` excluded — which doubles as the login identifier and the API addressing handle (`/v1/partners/{partnerId}`); seeded examples are `tamdoma` and `mdc` (`tamdoma-lens/workers/api/src/handlers/partners.ts:18`; `tamdoma-lens/workers/api/migrations/0008_partners.sql`; `tamdoma-lens/docs/data-model.md`).
- `partners.name` is a non-unique display/branding field (max 200 chars), and `deriveClientSlug` concerns per-project client slugs — neither is the partner identity; the YAML value must match `partners.id`, not `partners.name`.
- The Lens partner credential env (`LENS_PARTNER_API_KEY_PROD`) is documented in `integrations/lens/README.md`; the YAML deliberately does not duplicate env-var names (secret-env conventions keep credentials in `.env`, identity in state).

## Judge Synthesis

Both consultants converged across two rebuttal rounds; every fork closed on evidence, none required an operator call.

- **Residence (fork 1):** Codex's category-folder argument won on host-codebase fit (all live `.spec/shared/` entries are folders; `deploy-accounts.yaml` is the closest precedent), and Claude's un-branding argument won on filename (the partner is a durable identity Lens merely consumes first). Merged: `.spec/shared/infrastructure/partner.yaml`. Both second-round addendums independently landed here.
- **Validation (fork 2, revised post-synthesis):** the original merged decision (free-form storage, minimal hygiene validation) was decided under an unverifiable Lens contract — both consultants' asymmetry reasoning was correct for that state of evidence. After synthesis the operator made the live Lens repo available, which dissolved the uncertainty: the unique partner identity is `partners.id`, guaranteed slug-shaped by Lens's own validator, so a strict local check can no longer reject a true identity. Revised merge: validate the entered value against the verified contract (`/^[a-z0-9][a-z0-9-]{1,39}$/`, not `master`) and document that it must equal the Lens partner `id` — not the display `name` the pre-regrounding brief pointed at.
- **Rename (fork 3):** Claude withdrew the manual-edit escape hatch; Codex withdrew the absolute no-rename HALT. Merged: reuse-and-report is the default; a different supplied name without explicit correction intent HALTs; an explicit correction request triggers a warning that the value is a durable identity possibly already consumed by Lens provisioning, requires confirmation, then rewrites the single field. Every write stays inside the owning skill's validation.
- **HALT contract residence (fork 4):** agreed from the first round — SKILL.md only, no shared subroutine (mirrors the `deploy-accounts.yaml` inline-read precedent). HALT codes de-branded per the residence reasoning: `MISSING_PARTNER_IDENTITY` / `INVALID_PARTNER_IDENTITY`.
- **Key name and template:** Claude conceded `name` over `partner_name` (the path supplies the noun; `deploy-accounts.yaml` uses generic keys the same way); Codex tightened its optional template to none.

## Decision

1. **Canonical path:** `.spec/shared/infrastructure/partner.yaml`.
2. **Schema:**

   ```yaml
   _schema_version: "1.0.0"
   name: <Lens partner id, e.g. mdc>
   ```

   The `name` field holds the install's unique partner identity, which in Lens vocabulary is `partners.id` (the lowercase-slug tenant identifier that doubles as login identifier and API addressing handle). Lens's `partners.name` column is non-unique display branding and stays Lens-side. SKILL.md must state this mapping explicitly so leaf 04's doctor compares against `partners.id`.

3. **Validation:** the verified Lens partner-id contract — `/^[a-z0-9][a-z0-9-]{1,39}$/` and not the reserved identifier `master` (`tamdoma-lens/workers/api/src/handlers/partners.ts:18`), applied after trim. Existence verification against the live Lens API is leaf 04's doctor concern.
4. **Idempotency and correction:** absent → interview, validate, write, report. Present + same or no supplied name → reuse-and-report. Present + different supplied name without explicit correction intent → HALT with existing path and recorded value. Explicit operator request to correct/change → warn (durable identity, may already be consumed by Lens provisioning) + confirm + rewrite the single field.
5. **Consumer contract:** documented in `admin-activate-partner/SKILL.md` only. Missing file → `MISSING_PARTNER_IDENTITY: Run /admin-activate-partner to record the partner name before this workflow continues.` Malformed file → `INVALID_PARTNER_IDENTITY: .spec/shared/infrastructure/partner.yaml must contain _schema_version: "1.0.0" and a single name field.` (Final message wording may be polished at implementation; codes and fix-command reference are fixed.)
6. **Skill shape:** prompt-native SKILL.md cloned from `admin-activate-workspace`'s frontmatter posture; no scripts, no subroutines, no templates, no hooks changes.
7. **Docs:** rows in `.claude/docs/commands.md` (admin table) and `.claude/workflow/orchestrator.md` Commands table; `reference-index.md` row lands via merge-time doc maintenance per that index's charter.

Residual risk (accepted): a mistyped-but-valid slug (e.g. `mdc-old` instead of `mdc`) surfaces only at leaf 04's doctor; the correction lane is the in-command repair path. Before leaf 04 provisions anything, no downstream Lens resources exist to orphan.

## Detailed Checklist

- [ ] Skill scaffold
  - [ ] Create `.claude/skills/admin-activate-partner/SKILL.md` per the skill-shape contract (`.claude/workflow/skill-shape-contract.md`) with frontmatter cloned from `admin-activate-workspace` (`context: fork`, `allowed-tools: [Read, Write, Glob, Grep]`, `disable-model-invocation: true`, `user-invocable: true`, matching envelope fields).
  - [ ] Ownership section: owns `.spec/shared/infrastructure/partner.yaml` only; must not touch workspace state, `.spec/orchestrator/state.md`, Lens credentials, or Lens APIs.
  - [ ] Interview step: prompt operator for the unique partner name.
  - [ ] Validation step: trim, then enforce `/^[a-z0-9][a-z0-9-]{1,39}$/` and reject the reserved identifier `master`; document that the value is the Lens partner `id` (not the Lens display `name`).
  - [ ] Idempotent write: absent → create; present → reuse-and-report; different supplied name → HALT; explicit correction request → warn + confirm + rewrite.
  - [ ] Report step: state written path and recorded name.
- [ ] Partner YAML contract
  - [ ] Document `.spec/shared/infrastructure/partner.yaml` as the single canonical residence.
  - [ ] Document the schema (`_schema_version: "1.0.0"`, `name`) in SKILL.md; no template file, no `.spec-template/` entry.
- [ ] Consumer contract
  - [ ] Document the read-and-HALT convention in SKILL.md with `MISSING_PARTNER_IDENTITY` and `INVALID_PARTNER_IDENTITY` codes and the fix message naming `/admin-activate-partner`.
  - [ ] Confirm leaf 04's brief can cite the contract without modification.
- [ ] Docs and registration
  - [ ] `.claude/docs/commands.md` admin-table row beside `/admin-activate-workspace`.
  - [ ] `.claude/workflow/orchestrator.md` Commands table row.
- [ ] Verification and regression
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
  - [ ] Fresh-install walkthrough: first run writes the YAML; second run reuses and reports.
  - [ ] Different-name walkthrough: HALT without explicit correction intent; warn-confirm-rewrite with it.
  - [ ] Preservation: `admin-activate-workspace`, workspace state schemas, `.spec` bootstrap behavior, and `deploy-accounts.yaml` handling unchanged.

## Acceptance Criteria

Running the command creates the YAML, re-running reuses it without damage, a consumer contract for reading and HALTing exists, and docs list the command.

Individually checkable:

1. First `/admin-activate-partner` run on a clean install writes `.spec/shared/infrastructure/partner.yaml` with `_schema_version: "1.0.0"` and the operator's partner id, accepted only when it passes the Lens partner-id contract (`/^[a-z0-9][a-z0-9-]{1,39}$/`, not `master`).
2. Second run reports the existing partner and changes nothing on disk.
3. A re-run supplying a different name HALTs with the existing path and recorded value; only an explicit, confirmed correction request rewrites the field.
4. The consumer read-and-HALT contract is documented in SKILL.md with the `MISSING_PARTNER_IDENTITY` / `INVALID_PARTNER_IDENTITY` codes and names the command in its fix message.
5. `commands.md` and the orchestrator Commands table list the command.
6. `bun run hooks:verify` passes.

## Constraints And Exclusions

YAML stays minimal (unique partner name only); one partner per install; no Lens API dependency inside activation itself.

Inherited operator-locked bindings: the partner name is a durable global identity future features will reuse — treat its shape as a public contract; partner `mockup_host` and credentials stay Lens-side/env-side respectively and never enter this YAML. The stored value is the Lens partner id, validated locally against Lens's own verified slug contract.

## Done Means

An operator on a fresh install can run `/admin-activate-partner` once and every future consumer can read `.spec/shared/infrastructure/partner.yaml` to learn the install's unique partner name — or HALT with a message telling the operator to run the command.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/workspace-activation.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/skills/admin-activate-workspace/SKILL.md`
- `.spec/shared/infrastructure/deploy-accounts.yaml`
- `.claude/skills/dev-cf-workers-setup/subroutines/phases/doctor.md`
- `.claude/workflow/templates/workspace-state-template.md`
- `.claude/hooks/infrastructure/ensure-spec-exists.ts`
- `integrations/lens/README.md`
- `issues/open/wire-lens-review.md` (parent seed)
- Sibling repo (`C:/Code/tamdoma-lens`, branch `main`): `docs/data-model.md`, `workers/api/src/handlers/partners.ts`, `workers/api/migrations/0008_partners.sql`, `packages/shared/src/slug.ts`

## Doc/Code Tensions

- The brief's inherited anchor claim "partners table: `name`, `mockup_host`" diverged on regrounding: the live `partners` table keys the identity by `id` (unique lowercase slug, login identifier, API addressing handle), while `name` is a non-unique display field. The plan's stored value and leaf 04's equality check target `partners.id`, and the framework key `name:` inside `partner.yaml` maps to Lens `id` — SKILL.md documents this mapping explicitly (`tamdoma-lens/docs/data-model.md`; `tamdoma-lens/workers/api/src/handlers/partners.ts:18`).
- Earlier consultant claims that the sibling repo was unreachable were true at the time they were written; the operator pulled the repo after synthesis, and the fork-2 decision was revised against the now-verified contract (recorded in the Addendum Log).

## Addendum Log

- 2026-07-02: Materialized from parent seed `issues/open/wire-lens-review.md`; the pre-seed planning grill (6 AskUserQuestion rounds) resolved all material fuzz and its answers are integrated above as operator-locked decisions.
- 2026-07-05: Planning synthesis from both independent positions, both rebuttal addendums, and the operator-invoked second rebuttal round; all four open forks resolved on evidence (path, validation, rename lane, HALT contract residence) with no user choice required.
- 2026-07-05: Post-synthesis regrounding after the operator pulled `tamdoma-lens` (branch `main`) beside this repo: fork 2 revised from free-form minimal validation to the verified Lens partner-id contract (`/^[a-z0-9][a-z0-9-]{1,39}$/`, not `master`), and the stored value clarified as Lens `partners.id`, not the display `name`. All other decisions unchanged.
