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
- Decision trigger: operator-locked in the series grill (round 4); shape decisions below are the remaining planning surface.

## Observed Symptom

No framework surface records whose partner a project belongs to, so Lens phases have no partner identity to provision against.

Concretely: `.claude/` and `.spec/` carry no partner concept anywhere (a repo-wide search finds "partner" only as an unrelated generic word). The orchestrator's Commands table (`.claude/workflow/orchestrator.md`) lists workspace/project admin commands but nothing partner-scoped. The Lens integration's partner credential (`LENS_PARTNER_API_KEY_PROD`, `integrations/lens/README.md`) names an env var but no identity: an API key is not a name that blueprints, deliverables, or reports can reference.

## Expected Behavior

/admin-activate-partner interviews the operator, validates the unique name, writes the minimal partner YAML once per install idempotently, and consumers HALT instructively when it is absent.

Fully expanded:

1. First run: the skill asks the operator for the partner's unique name, validates shape (non-empty, stable slug-safe form decided in planning), writes the partner YAML to the global `.spec` residence, and reports the written path.
2. Re-run with an existing YAML: reuse-and-report, never silently overwrite; changing the name is an explicit, confirmed operation (or out of scope — decision framing below).
3. Consumer contract: a documented read-and-HALT convention (message naming `/admin-activate-partner` as the fix) that `dev-lens-connector` (leaf 04) and future consumers apply uniformly.
4. Docs: the command appears in `.claude/docs/commands.md` and the orchestrator Commands table like its `admin-activate-workspace` sibling.

## Scope Of The Leaf

.claude/skills/admin-activate-partner/**, the global partner YAML contract and template residence, and the commands documentation rows.

Named surfaces:

- `.claude/skills/admin-activate-partner/SKILL.md` (+ subroutines/scripts only if the skill-shape contract requires them for this small a skill).
- The partner YAML residence under global `.spec` — candidate paths in Decision Framing.
- A seed/template residence consistent with how `.spec` bootstraps work (`.claude/workflow/templates/` precedent: `workspace-state-template.md` stays outside `.spec-template/` deliberately — mirror that reasoning).
- `.claude/docs/commands.md` row and `.claude/workflow/orchestrator.md` Commands table row.

## Non-Goals

- No Lens API validation of the partner name at activation time (activation is offline-capable; Lens-side existence is leaf 04's doctor concern).
- No multi-partner registry, no per-workspace partner selection (operator locked one partner per install).
- No extra partner fields (credentials env names, mockup host, colors, emails) — the Lens partner record owns those; the YAML carries the unique name only.
- No changes to `admin-activate-workspace` or existing workspace state schemas.

## Deliverables

- `admin-activate-partner` skill folder registered per the skill naming convention (`admin` prefix).
- Global partner YAML contract: documented path, schema (name field + whatever minimal envelope the framework's YAML state files conventionally carry), and template.
- Consumer read-and-HALT contract documented where consumers will find it (skill docs or shared subroutine — decision framing).
- Docs rows: `commands.md`, orchestrator Commands table.

## Inputs Reviewed

- Parent seed `issues/open/wire-lens-review.md` with all operator-locked decisions.
- Operator grill answers (round 4): minimal name-only YAML, global residence, one partner per install, uniqueness required.
- Grounded framework surfaces listed under `## Grounding Anchors`.

## Findings

- `admin-activate-workspace` is the operator-blessed model: user-invoked, creates-or-reuses runtime state before blueprint execution (`.claude/docs/reference-index.md` row; `.claude/workflow/orchestrator.md` Commands table).
- Workspace state seeding has a precedent for template residence: `.claude/workflow/templates/workspace-state-template.md` is copied by `ensure-spec-exists.ts` and deliberately stays outside `.spec-template/` so root `.spec/` bootstraps do not leak workspace runtime files — the partner template must make the same leak decision consciously.
- The orchestrator treats `/.spec/` as project state home with path-authority boundaries documented in `.claude/workflow/orchestrator/workspace-activation.md`; the partner YAML is root-level (install-global) state, not workspace state.
- The Lens partner credential env (`LENS_PARTNER_API_KEY_PROD`) is documented in `integrations/lens/README.md`; the YAML deliberately does not duplicate env-var names (secret-env conventions keep credentials in `.env`, identity in state).

## Recommended Direction

Model the skill on admin-activate-workspace as a user-invocable admin skill with a template and docs registration.

Expanded: keep the skill as small as the shape contract allows — an interview step, a validation step, an idempotent write step, and a report step. Put the identity file at a root-level `.spec` path that reads as install-global (not under any workspace), document the consumer HALT convention once, and register the command in both docs surfaces. Resist every field beyond the unique name.

## Decision Framing

Inherited operator-locked decisions (settled, not re-opened): minimal name-only YAML; global residence; one partner per install; user-invoked admin skill; no Lens call during activation.

Open forks for the consults:

1. Exact YAML path: `.spec/partner.yaml` vs `.spec/shared/partner.yaml` vs `.spec/shared/partner/partner.yaml` — weigh against `workspace-activation.md` path-authority boundaries and existing `.spec/shared/` usage.
2. Name validation shape: free display name vs slug-constrained unique name vs both (name + derived slug) — the Lens `partners` table has `name`, and `deriveClientSlug` exists Lens-side; the framework name must stay matchable to the Lens partner record leaf 04 will address.
3. Rename semantics: is changing the partner name a confirmed re-run, a manual file edit, or explicitly unsupported v1?
4. Consumer HALT contract residence: documented in the skill's SKILL.md only, or as a tiny shared subroutine/library other skills cite.

## Detailed Checklist

- [ ] Skill scaffold
  - [ ] Create `.claude/skills/admin-activate-partner/SKILL.md` per the skill-shape contract (`.claude/workflow/skill-shape-contract.md`), `admin` prefix conventions, and user-invocable frontmatter matching `admin-activate-workspace`.
  - [ ] Interview step: prompt operator for the unique partner name; validate per the fork-2 decision.
  - [ ] Idempotent write: create when absent; reuse-and-report when present; never silently overwrite.
  - [ ] Report step: state written path and recorded name.
- [ ] Partner YAML contract
  - [ ] Settle the path (fork 1) and document it as the single canonical residence.
  - [ ] Define the schema envelope consistent with framework YAML state files (frontmatter/YAML conventions per `CLAUDE.md` state-file conventions).
  - [ ] Template residence decision mirroring the `workspace-state-template.md` leak reasoning.
- [ ] Consumer contract
  - [ ] Document the read-and-HALT convention with the exact HALT message naming `/admin-activate-partner`.
  - [ ] Confirm leaf 04's brief can cite it without modification.
- [ ] Docs and registration
  - [ ] `.claude/docs/commands.md` row.
  - [ ] `.claude/workflow/orchestrator.md` Commands table row.
- [ ] Verification and regression
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.
  - [ ] Fresh-install walkthrough: command creates the YAML; second run reuses it.
  - [ ] Preservation: `admin-activate-workspace`, workspace state schemas, and `.spec` bootstrap behavior unchanged.

## Acceptance Criteria

Running the command creates the YAML, re-running reuses it without damage, a consumer contract for reading and HALTing exists, and docs list the command.

Individually checkable:

1. First `/admin-activate-partner` run on a clean install writes the partner YAML at the canonical path with the operator's unique name.
2. Second run reports the existing partner and changes nothing on disk.
3. The consumer read-and-HALT contract is documented and names the command in its HALT message.
4. `commands.md` and the orchestrator Commands table list the command.
5. `bun run hooks:verify` passes.

## Constraints And Exclusions

YAML stays minimal (unique partner name only); one partner per install; no Lens API dependency inside activation itself.

Inherited operator-locked bindings: the partner name is a durable global identity future features will reuse — treat its shape as a public contract; partner `mockup_host` and credentials stay Lens-side/env-side respectively and never enter this YAML.

## Done Means

An operator on a fresh install can run `/admin-activate-partner` once and every future consumer can read one canonical global YAML to learn the install's unique partner name — or HALT with a message telling the operator to run the command.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md` (via reference-index row)
- `.claude/workflow/templates/workspace-state-template.md` (via reference-index row)
- `integrations/lens/README.md`
- `issues/open/wire-lens-review.md` (parent seed)
- Sibling repo: `tamdoma-lens/docs/data-model.md` (partners table: `name`, `mockup_host`)

## Doc/Code Tensions

- None specific to this leaf beyond the series-level tensions recorded in the parent seed; the repo-wide absence of any partner concept was confirmed during the materialization grounding pass.

## Addendum Log

- 2026-07-02: Materialized from parent seed `issues/open/wire-lens-review.md`; the pre-seed planning grill (6 AskUserQuestion rounds) resolved all material fuzz and its answers are integrated above as operator-locked decisions.
