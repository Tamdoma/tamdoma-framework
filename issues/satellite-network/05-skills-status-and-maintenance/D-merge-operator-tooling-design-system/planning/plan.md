# Planning — Operator-Tooling Design-System Bootstrap

## User Intent Snapshot

- **Requested change**: Stand up the one-shot bootstrap skill that, on first invocation only, produces the framework-shared operator-tooling design system at `.claude/shared/design-systems/_operator/` by composing the existing `design-create-design-system` skill with a fixed Tamdoma operator persona (neutral, utility-grade, brand-aligned with the framework). On every subsequent invocation, the skill detects the deliverable's existence and short-circuits as a clean no-op. The deliverable shape is the canonical `design-create-design-system` output: `design-system.md` + `tokens.yaml` (plus whatever else the upstream skill emits). This DS is consumed by Leaf 13's status report and any other future operator-facing render surface.
- **Outcome sought**: A deterministic two-mode skill that (a) idempotency-checks `.claude/shared/design-systems/_operator/{design-system.md,tokens.yaml}` and short-circuits if both exist + validate against the upstream design-system schema, (b) on first run, loads the framework-shipped operator-persona JSON (`data/operator-persona.json`), composes a `design-create-design-system` handoff JSON from it, spawns a Task subagent invoking the upstream skill with that handoff path, (c) verifies the upstream skill produced the expected output shape at the expected output path, (d) writes a per-bootstrap audit log at `.claude/shared/design-systems/_operator/_bootstrap-log.json` capturing the operator-persona seed used + the upstream skill version + the bootstrap timestamp, (e) emits zero ledger or per-network state changes (this is a framework-shared deliverable, not a per-network artifact).
- **Why this matters now**: Leaf 13 (status report) is hard-blocked by the operator-tooling DS — without it, the status HTML has no visual identity tokens to inline as CSS variables. The seed (line 351) explicitly mandates "if that deliverable does not exist, the bootstrap skill in batch 05 creates it on first status-report invocation." Beyond Leaf 13, ANY future operator-facing render surface (per-network archive view, tear-down report, drip-content suggestion preview, framework health dashboard) reuses this same DS. Bootstrapping it once + sharing across surfaces is what lets the framework present a coherent operator-tooling visual identity instead of one-off styling per skill.
- **Constraints and exclusions**: The bootstrap skill does NOT compose `design-create-design-system` more than once — re-bootstrap is explicitly out of scope for v1 (per seed open decision; closed below). It does NOT modify the operator-persona JSON; the persona is shipped as a fixed framework asset. It does NOT prompt the operator for any input (this is a "fixed Tamdoma operator persona," not "operator's own brand"). It does NOT consume per-network state (no network_id parameter; the deliverable is shared across ALL networks AND across non-network framework features). It does NOT write to any per-network deliverables path; output is the framework-shared path under `.claude/shared/design-systems/_operator/`. It does NOT trigger Leaf 13 (the bootstrap is a dependency that Leaf 13 invokes; bootstrap stays passive).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Locked when (a) first invocation on a clean machine produces both `.claude/shared/design-systems/_operator/design-system.md` and `tokens.yaml` validating against the upstream design-system schema; (b) second invocation completes in under 2 seconds with zero new file writes (idempotent no-op verified); (c) Leaf 13's `prep/bootstrap-operator-ds/` successfully invokes this skill via Task subagent and gets a usable DS back; (d) the produced `tokens.yaml` includes both `light` and `dark` palettes per Leaf 13's M2 coordination ask.

## Scope

This issue produces a new sibling skill at `.claude/skills/admin-bootstrap-operator-ds/`, lightweight one-shot bootstrap skill, `disable-model-invocation: true`, `workspace: development`, partitioned across `phases` (`bootstrap`, `force-rebootstrap`), `prep` (`load-operator-persona`, `compose-handoff`), `connectors` (`spawn-design-skill`), `validation` (`preflight`, `idempotency-check`, `post-bootstrap`), `finalize` (`write-bootstrap-log`).

In scope:

- New skill `.claude/skills/admin-bootstrap-operator-ds/` with two top-level entry modes:
  - `phases/bootstrap` — default mode: idempotency-check → if exists, no-op; if absent, full bootstrap pipeline.
  - `phases/force-rebootstrap` — operator-only escape hatch (gated by explicit `--force` flag at invocation): archives existing `_operator/` to `_operator.archived.<iso-timestamp>/` then re-runs the bootstrap pipeline. Used when the framework's operator-persona is updated and operators need to refresh.
- Idempotency check: `validation/idempotency-check/` asserts both `_operator/design-system.md` and `_operator/tokens.yaml` exist, are non-empty, and validate against the upstream `design-create-design-system` schema (read schema from `.claude/skills/design-create-design-system/data/output.schema.json` if present; otherwise structural shape check). On all-pass: short-circuit return `{ bootstrapped: false, reason: "deliverable already exists" }`. On any-fail: proceed to bootstrap.
- Operator-persona loading: `prep/load-operator-persona/` reads `data/operator-persona.json` (framework-shipped, version-controlled fixed asset). Asserts the file exists + parseable + matches the persona schema (a small schema this skill ships at `data/operator-persona.schema.json`). Halt with `OPERATOR_PERSONA_MALFORMED` on schema failure.
- Handoff composition: `prep/compose-handoff/` translates the operator-persona JSON into a `design-create-design-system` handoff JSON. Required upstream fields per the upstream SKILL.md inputs spec: `output_path` (= `.claude/shared/design-systems/_operator/`), `business_name` (= `"Tamdoma Operator Tooling"` from persona), `business_type` (= `"framework operator interface"` from persona), `brand_colors` (= `persona.brand_colors`), `logo` (= `"text logo"` flag — operator-tooling has no separate logo asset), plus `discovery_answers` (carries the persona's tone, accessibility posture, color preferences as a structured object).
- Upstream skill invocation: `connectors/spawn-design-skill/` writes the composed handoff to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.<iso-timestamp>.json`, then spawns a Task subagent invoking `design-create-design-system` with that handoff path as `$ARGUMENTS`. Captures the spawned task's exit status + log; halts with `DESIGN_SKILL_SPAWN_FAILED` on non-zero exit.
- Post-bootstrap verification: `validation/post-bootstrap/` re-runs the idempotency check (now expecting pass); asserts `_operator/design-system.md` + `tokens.yaml` exist + validate; asserts the output declares both `light` and `dark` palette objects (per Leaf 13 M2 coordination); asserts WCAG-AA contrast on the operator-tooling color combinations (delegating to the upstream skill's WCAG library if exposed). Halts with `BOOTSTRAP_OUTPUT_INVALID: <reason>` on any-fail; the failed output is renamed to `_operator.failed.<iso-timestamp>/` so the next bootstrap attempt starts clean.
- Bootstrap audit log: `finalize/write-bootstrap-log/` writes `_operator/_bootstrap-log.json` with required fields: `_schema_version`, `iso_timestamp`, `_bootstrap_skill_version`, `_design_skill_version` (read from upstream skill's SKILL.md `version`), `operator_persona_seed` (sha256 of the persona JSON content used), `operator_persona_path`, `handoff_path`, `force_mode: boolean`, `archived_previous_to: string | null` (path of archive folder if `force-rebootstrap` ran). On `force-rebootstrap`, append a new entry to the log array (existing log is preserved, not overwritten).
- Operator-persona JSON shape: shipped as `data/operator-persona.json` with required fields:
  - `business_name: "Tamdoma Operator Tooling"`
  - `business_type: "framework operator interface"`
  - `brand_colors: { primary, secondary, accent, neutral_background, neutral_text }` — operator-tooling palette, neutral-utility-grade, framework-aligned.
  - `tone: "neutral, utility-grade, calm, information-dense"`
  - `accessibility_posture: "WCAG-AA minimum on all foreground/background pairs; AAA target on body text"`
  - `palette_modes: ["light", "dark"]` — both required per Leaf 13 M2.
  - `typography_preference: "system fonts (system-ui, sans-serif fallback); no web fonts"` — aligns with Leaf 13's no-external-resource posture.
  - `density_preference: "compact"` — operator surfaces show dense data tables.
  - `iconography_style: "minimal line icons, single-color, currentColor stroke/fill"`
  - `_persona_version: "1.0.0"` — schema/content version for forward-compat tracking.
- Output path: `.claude/shared/design-systems/_operator/` (framework-shared, NOT per-network). Sibling to any future industry design-system pool entries (`.claude/shared/design-systems/<industry>/<ds-slug>/`).
- Preflight: `validation/preflight/` checks: `data/operator-persona.json` exists in this skill's folder; upstream `design-create-design-system` skill exists at `.claude/skills/design-create-design-system/`; output parent directory `.claude/shared/design-systems/` exists or is creatable; the `_operator/` folder, if present, is writable.

Out of scope:

- Operator-supplied custom persona override. Per the seed open decision (closed below): rejected for v1; the operator-tooling DS is a framework-controlled visual identity, not a per-operator brand expression. If operators want a different DS for their own networks (per-network branding), that's the per-network industry-DS pool concern, not this skill.
- Multi-tenant operator-tooling DS (different DS per operator role). Out of scope; one shared DS per framework install.
- Hot-reload / file-watch on operator-persona.json changes. Out of scope; operator-persona is a versioned framework asset, changes happen via framework update + `force-rebootstrap`.
- Direct hand-authoring of `design-system.md` + `tokens.yaml`. Rejected per Skill Creation Standard: the entire point of this skill is composition with the upstream `design-create-design-system` skill. Hand-authoring would duplicate the upstream skill's logic + drift.
- Owning the upstream `design-create-design-system` schema. Owned by the upstream skill. This skill READS the schema for validation only.
- Tokenized DS variants (e.g., "operator-tooling-compact" vs "operator-tooling-cozy"). Out of scope; one variant via the fixed persona's `density_preference: "compact"`.
- DS preview UI. Out of scope; operator inspects the produced DS by reading the files directly OR by viewing Leaf 13's status report (which is the canonical DS-consumer).
- Framework-version-pinned DS (e.g., one DS per framework major). Out of scope; DS evolves with the operator-persona.json content; `_persona_version` tracks forward-compat but doesn't fork the deliverable path.
- Per-skill DS copies (e.g., bundling the DS into Leaf 13's skill folder). Rejected: shared path is the entire point. Leaf 13 reads from `.claude/shared/design-systems/_operator/` directly.

## Non-Goals

- Re-implementing design-system generation logic. Rejected: the upstream `design-create-design-system` skill is the canonical implementation; this skill composes it.
- Coupling to per-network state (network_id parameter, per-network output path). Rejected: framework-shared deliverable; per-network coupling would multiply the deliverable count + add a stale-DS-per-network lifecycle problem.
- Triggering Leaf 13 status-report regeneration after bootstrap. Rejected: Leaf 13 owns its own regeneration triggering. This skill stays passive (produces the DS deliverable; doesn't notify consumers).
- Storing operator-persona.json as YAML or TOML. JSON keeps consistency with framework's data-file convention.
- Including a `--list-personas` mode for choosing among multiple shipped personas. Rejected: one fixed persona per seed.
- Deleting `_operator/` on bootstrap failure. Rejected: rename-to-archive (`_operator.failed.<iso-timestamp>/`) preserves forensic state for diagnosis. The next bootstrap attempt starts clean because the idempotency check looks at `_operator/`, not the archive folder.
- Synchronous polling for upstream skill completion in a single subprocess. Task subagent returns when the upstream skill completes; bootstrap proceeds after that return.
- Owning the Bootstrap Order across the framework. The bootstrap can be invoked by Leaf 13's `prep/bootstrap-operator-ds/` (lazy) OR by an operator manually (proactive) OR by the framework install procedure (eager). All three invocation paths converge on the same idempotency check.

## Deliverables

1. New skill folder `.claude/skills/admin-bootstrap-operator-ds/` (generated by `meta-create-skill` — see Creation Path below).
2. Partitioned subroutines (9 entries):
   - `phases/bootstrap` — entry mode (default).
   - `phases/force-rebootstrap` — entry mode (operator-only escape).
   - `prep/load-operator-persona` — read + validate `data/operator-persona.json`.
   - `prep/compose-handoff` — translate persona to upstream skill handoff JSON.
   - `connectors/spawn-design-skill` — Task spawn invoking `design-create-design-system` with handoff path.
   - `validation/preflight` — preconditions check.
   - `validation/idempotency-check` — pre-bootstrap "do we even need to run?" check + post-bootstrap "did it land correctly?" check (called twice).
   - `validation/post-bootstrap` — output integrity + WCAG check + dual-palette check.
   - `finalize/write-bootstrap-log` — append entry to `_operator/_bootstrap-log.json`.
3. Framework-shipped fixed asset `data/operator-persona.json` — the canonical Tamdoma operator persona used for composition. Versioned, hand-authored, never operator-modified.
4. New schema file `data/operator-persona.schema.json` defining the operator-persona shape (used by `prep/load-operator-persona/` to validate the shipped asset and any hypothetical replacement).
5. New schema file `data/bootstrap-log.schema.json` defining `_bootstrap-log.json` shape.
6. Operator quickref at `kit/quickref.md` covering: bootstrap invocation (`/admin-bootstrap-operator-ds`); when bootstrap fires (Leaf 13 lazy invocation, manual operator invocation, framework install eager invocation); the no-op case (idempotency); the `--force` mode + when to use it (after framework operator-persona update); the failure modes + their archive folders; how to inspect the produced DS; the security boundary (no operator input is read; persona is framework-shipped).
7. NO additions to network config (framework-shared deliverable; not per-network).
8. NO new ledger states (this skill writes to a framework-shared path, not a per-network path).

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 339–351 (Status Report → operator-tooling DS dependency), 559–568 (Leaf 14 spec).
- Sibling Leaf 13 (`pbn-status-html-report`) plan.md — confirmed Leaf 13's `prep/bootstrap-operator-ds/` is the primary lazy invoker; its expected upstream invocation contract: spawn Task subagent invoking this skill, expect either no-op-success or full-bootstrap-success, halt on bootstrap failure with `OPERATOR_DS_BOOTSTRAP_FAILED`.
- Sibling Leaf 13 claude.md — confirmed M2 (`tokens.yaml` should support `light` + `dark` palettes) is a hard requirement on this skill's output. This influences the operator-persona's `palette_modes` field.
- Sibling Leaf 13 claude.md Risk 1 — confirmed `tokens.yaml` schema version field for drift detection is needed. The upstream `design-create-design-system` skill's output should already include schema versioning; this skill verifies it.
- Existing skill `.claude/skills/design-create-design-system/SKILL.md` — confirmed the upstream skill's input contract: requires `output_path`, `business_name`, `business_type`, `brand_colors`, `logo` plus optional `discovery_answers` (which can carry tone/accessibility/typography preferences as structured data); supports `Task` invocation pattern via `argument-hint: "[handoff-json-path]"`; produces `design-system.md` + `tokens.yaml` + Tailwind palette tokens; has built-in WCAG validation library (`libraries/wcag-contrast.md`).
- Existing skill `design-create-design-system` libraries: `tailwind-colors.md` (color palette reference), `wcag-contrast.md` (accessibility validation). Confirmed the upstream skill enforces WCAG-AA by default; the bootstrap skill's `validation/post-bootstrap/` step trusts upstream WCAG enforcement and re-checks only as defense-in-depth.
- Glob `.claude/shared/design-systems/**/*` — confirmed no existing `_operator/` deliverable. Bootstrap is required on first run.
- Glob `.claude/skills/{admin-bootstrap*,admin-init-operator-ds*,cast-bootstrap-operator-ds*}/SKILL.md` — confirmed no existing bootstrap skill. Net-new.
- Framework conventions in `SERIES.md` line 79 — confirmed operator-tooling DS path is `.claude/shared/design-systems/_operator/`. Locked.
- Framework conventions in `SERIES.md` line 80 — confirmed industry DS pool path is `.claude/shared/design-systems/<industry>/<ds-slug>/` (separate concern, out of this skill's scope).

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `admin-bootstrap-operator-ds/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The 9 partitioned subroutines, the operator-persona JSON + its schema, and the quickref body are post-generation enrichment edits. The deliverable that this skill produces (`_operator/` DS) is composed via the existing `design-create-design-system` skill at runtime via Task spawn — the bootstrap skill itself does NOT use any meta-skill to produce its output (that's a runtime composition, not a creation-time meta-skill invocation).

### `meta-create-skill` handoff fields

- **name**: `admin-bootstrap-operator-ds`
- **description** (40-80 words): "On first invocation, bootstraps the framework-shared operator-tooling design system at `.claude/shared/design-systems/_operator/` by composing the existing `design-create-design-system` skill via Task subagent with a fixed Tamdoma operator persona shipped as `data/operator-persona.json`. Idempotent: subsequent invocations short-circuit when the deliverable exists. Outputs `design-system.md` plus `tokens.yaml` with both `light` and `dark` palettes. Operator escape hatch `--force` archives existing deliverable then rebuilds. Bootstrap audit log captures persona seed + upstream skill version + timestamps."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist):
  1. Mode dispatch (`bootstrap` default or `force-rebootstrap` operator-only).
  2. Preflight: `data/operator-persona.json` exists; upstream `design-create-design-system` skill exists; output parent dir exists/creatable; existing `_operator/` (if any) is writable.
  3. Idempotency check (pre): both `_operator/design-system.md` and `tokens.yaml` exist + non-empty + schema-valid. On all-pass and not `force-rebootstrap` mode: return `{ bootstrapped: false, reason: "deliverable already exists" }` and exit clean.
  4. (Force mode only): rename existing `_operator/` to `_operator.archived.<iso-timestamp>/`.
  5. Load operator-persona JSON; validate against `data/operator-persona.schema.json`; halt `OPERATOR_PERSONA_MALFORMED` on failure.
  6. Compose `design-create-design-system` handoff JSON from persona fields.
  7. Write handoff JSON to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.<iso-timestamp>.json`.
  8. Spawn Task subagent invoking `design-create-design-system` with handoff path; capture exit status + log; halt `DESIGN_SKILL_SPAWN_FAILED` on non-zero.
  9. Post-bootstrap: re-run idempotency check (expect pass); assert dual-palette presence; assert WCAG-AA on color combinations.
  10. Write `_operator/_bootstrap-log.json` entry with persona seed + upstream skill version + handoff path + force flag.
  11. Return `{ bootstrapped: true, output_path: "<...>", design_skill_version: "<...>", persona_seed: "<...>" }`.
- **validation-checks** (distilled from Acceptance Criteria):
  1. First invocation on a clean machine produces `_operator/design-system.md` + `tokens.yaml` validating against the upstream design-system schema.
  2. Second invocation in default mode completes in under 2 seconds with zero new file writes (idempotent no-op verified by mtime check).
  3. `--force` mode archives existing `_operator/` to `_operator.archived.<iso-timestamp>/` then re-runs full bootstrap; new deliverable validates.
  4. Output `tokens.yaml` declares both `light` and `dark` palette objects (per Leaf 13 M2).
  5. Output color combinations pass WCAG-AA on all foreground/background pairs (delegating to upstream skill's WCAG library).
  6. Malformed `data/operator-persona.json` (intentionally corrupted fixture) halts with `OPERATOR_PERSONA_MALFORMED`.
  7. Upstream `design-create-design-system` skill failure (intentionally invalid handoff fixture) halts with `DESIGN_SKILL_SPAWN_FAILED` and renames partial output to `_operator.failed.<iso-timestamp>/`.
  8. `_bootstrap-log.json` entry records persona seed (sha256 of persona JSON content), upstream skill version, handoff path, force flag, archive path (if applicable), iso timestamp.
  9. Leaf 13's `prep/bootstrap-operator-ds/` invokes this skill via Task subagent and gets a usable DS back on first run; second-run no-op completes in under 2 seconds.
- **subroutines** (ordered, partitioned per `.claude/workflow/skill-shape-contract.md` recognized partitions):
  1. `phases/bootstrap`
  2. `phases/force-rebootstrap`
  3. `prep/load-operator-persona`
  4. `prep/compose-handoff`
  5. `connectors/spawn-design-skill`
  6. `validation/preflight`
  7. `validation/idempotency-check`
  8. `validation/post-bootstrap`
  9. `finalize/write-bootstrap-log`

The skill's frontmatter (`_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `allowed-tools: Read, Write, Glob, Grep, Bash, Task`, `workspace: development`, `model: sonnet` (lightweight orchestration task — opus not needed; the actual design generation runs in the upstream skill which is `model: opus`), partitioned-skill template applies) is generated by `meta-create-skill` from `kit/partitioned-skill-template.md`. The brief specifies values where they deviate from template default (notably `model: sonnet` and the `Task` tool allowance for `connectors/spawn-design-skill`); everything else is template-driven.

### Direct-authored enrichment files (post-generation edits)

- 9 TypeScript module bodies under each subroutine folder (one script per subroutine).
- `data/operator-persona.json` — framework-shipped fixed Tamdoma operator persona. Required content per Scope's persona shape. This is the canonical content; future framework updates may bump `_persona_version` and require operators to run `--force`.
- `data/operator-persona.schema.json` — JSON Schema, draft 2020-12, strict; validates the persona JSON shape. Required fields per Scope.
- `data/bootstrap-log.schema.json` — JSON Schema for `_bootstrap-log.json`; required fields: `entries: [{ _schema_version, iso_timestamp, _bootstrap_skill_version, _design_skill_version, operator_persona_seed, operator_persona_path, handoff_path, force_mode, archived_previous_to: string | null }]`.
- Acceptance harness under `test/`: clean-machine first-invoke fixture (no `_operator/` exists), second-invoke fixture (post-bootstrap state), force-mode fixture (existing valid `_operator/` archived + rebuilt), malformed-persona fixture, upstream-skill-failure fixture (mock the upstream Task spawn to return non-zero), Leaf-13-invocation fixture (status report's bootstrap call sequence).
- `kit/quickref.md` template-stub filled with: bootstrap invocation walkthrough; when bootstrap fires (lazy via Leaf 13, manual, framework-install eager); the no-op idempotency case; the `--force` mode + when to use; failure modes + archive folders + recovery; how to inspect the produced DS (open `design-system.md` + `tokens.yaml`); the security boundary (no operator input is read; the persona is framework-shipped); expected wall-clock (~5-15 seconds first run, ~1 second no-op subsequent runs); persona version bump procedure (when framework ships a new operator persona, operator runs `--force`).

### Cross-skill considerations

- **Upstream `design-create-design-system`**: hard runtime dependency. The bootstrap skill spawns a Task invoking this skill; the upstream skill must be present + functional. If the upstream skill's input contract changes (new required fields, renamed fields), the bootstrap's `prep/compose-handoff/` must be updated. Coordinate by reading the upstream SKILL.md's `inputs.required` list at implementation time and aligning the handoff composition accordingly.
- **Leaf 13 (status report)**: lazy invoker. Leaf 13's `prep/bootstrap-operator-ds/` calls this skill on first status-report run. Coordination: Leaf 13's brief currently uses placeholder name `admin-bootstrap-operator-ds`; this brief locks that name. If the name changes during synthesis, update Leaf 13's brief.
- **Framework install procedure (out of series scope)**: eager invoker. Framework installation MAY run this skill once at install time so the DS is pre-bootstrapped before any operator workflow needs it. Out of this leaf's scope; documented as an integration point in quickref.
- **Future operator-facing skills**: any future skill that renders an operator-facing surface should use this same DS via the framework-shared path. Documented in quickref.
- **Industry DS pool (out of series scope)**: a separate downstream concern that uses `.claude/shared/design-systems/<industry>/<ds-slug>/`. The industry-DS-pool blueprint is a separate seed (referenced in SERIES.md line 138). This skill does NOT touch the industry pool; the two DS systems coexist under the shared design-systems folder.
- **Leaf 1 (foundation)**: NO new network-config additions. NO new ledger states. The bootstrap operates in a framework-shared scope, not per-network.
- **Leaf 17 (orchestrator)**: orchestrator may invoke this skill at framework-install or at start-of-blueprint setup. No coordination changes; orchestrator-side invocation pattern documented in Leaf 17.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order:

1. Read upstream `design-create-design-system/SKILL.md` and confirm its `inputs.required` list. Update this brief's Creation Path handoff fields if upstream input contract has drifted since this brief was written.
2. Compose the meta-create-skill handoff JSON for THIS skill from the Creation Path section above.
3. Write the handoff to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.json`.
4. Spawn a Task subagent invoking `meta-create-skill` with that handoff path as `$ARGUMENTS`. Partitioned-skill template applies given the 9-entry `subroutines` array.
5. Read the meta-skill's execution log; verify `admin-bootstrap-operator-ds/SKILL.md` and the 9 subroutine folders + `scripts/.gitkeep` + `kit/quickref.md` template-stub were generated.
6. Run framework verification: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.
7. Direct-author the JSON Schemas FIRST: `data/operator-persona.schema.json`, `data/bootstrap-log.schema.json` — schemas pin the contract.
8. Direct-author the persona content: `data/operator-persona.json` per the Scope-defined shape. Coordinate the brand_colors with framework branding (consult any existing Tamdoma framework brand reference; if none exists, propose neutral utility-grade defaults: muted grays for backgrounds, accent for interactive elements, AAA-contrast text).
9. Direct-author the 9 per-subroutine TypeScript bodies — order: `validation/preflight` first, then `validation/idempotency-check`, then `prep/load-operator-persona`, `prep/compose-handoff`, `connectors/spawn-design-skill`, `validation/post-bootstrap`, `finalize/write-bootstrap-log`, then the two `phases/*` orchestration entries.
10. Direct-author the acceptance harness under `test/`.
11. Fill the `kit/quickref.md` stub.
12. Coordinate Leaf 13 brief addendum: confirm the locked skill name `admin-bootstrap-operator-ds` matches what Leaf 13's `prep/bootstrap-operator-ds/` invokes.
13. Re-run framework verification after enrichment edits.
14. Each direct edit recorded in the implementation log with rationale "post-generation enrichment of template-scaffolded file" (subroutine bodies, kit) OR "framework-shipped fixed asset" (operator-persona.json) OR "schema definition for direct-authored data file" (schemas).

## Findings

1. **Composing the upstream skill is the right primitive, not direct hand-authoring.** The upstream `design-create-design-system` already does the entire job — color palette generation, Tailwind tokens, WCAG validation, typography selection. Hand-authoring `design-system.md` + `tokens.yaml` would duplicate the upstream skill's logic, drift from upstream improvements (new accessibility checks, palette extensions), and violate the framework's "compose, don't duplicate" principle. The bootstrap skill's job is to invoke upstream with the right inputs and verify the right outputs.

2. **Idempotency is the entire skill's contract.** Per the seed (line 567), "invoking the skill twice produces no second deliverable." The pre-bootstrap idempotency check is the load-bearing primitive. Without it, every Leaf 13 status-report invocation would re-bootstrap (slow + churn-inducing). The check is cheap (two file existence + parse + schema-validate calls); the no-op path completes in well under 2 seconds.

3. **`force-rebootstrap` is the only safe re-bootstrap path.** Per the seed open decision (closed below): re-bootstrap should be possible (when the framework ships a new operator persona), but it should require explicit operator opt-in via `--force`. Silent re-bootstrap on persona-version-bump would surprise operators with style changes mid-workflow. The archive-then-rebuild pattern preserves forensic state and gives operators a rollback path (rename `_operator.archived.<...>/` back to `_operator/` if the new DS doesn't suit them).

4. **The persona is fixed, not configurable.** Per the seed open decision (closed below): operator-supplied custom persona is rejected for v1. Reasons: (a) the operator-tooling DS is the framework's visual identity, not the operator's brand; allowing customization invites visual drift across framework installs and breaks the "operator recognizes any Tamdoma framework's operator surface" intent; (b) per-operator branding belongs in a separate per-operator DS layer (out of series scope); (c) keeping the persona fixed makes the bootstrap deterministic — no "who configured this and how?" investigation when something looks wrong.

5. **`data/operator-persona.json` lives alongside the skill.** Per the seed open decision (closed below): the persona JSON ships in the skill's `data/` folder. Alternatives (framework-root, separate framework-asset folder) were considered but rejected — the persona is owned by THIS skill (the skill knows the schema, the skill loads + validates it); colocation is the obvious place.

6. **Lazy invocation is the primary path; eager invocation is a nice-to-have.** Leaf 13's lazy invocation (status report's `prep/bootstrap-operator-ds/`) is the v1-shipped primary path. Framework-install-time eager invocation is a future integration point that doesn't require any change to this skill (the same idempotency guarantees apply). Documented in quickref but not implemented as a separate trigger.

7. **The bootstrap log is for forensic + audit purposes, not for runtime decisions.** `_bootstrap-log.json` records WHO bootstrapped WHEN with WHICH persona seed + upstream skill version. The runtime idempotency check uses file existence + schema validation, NOT the log. The log answers "why does my DS look like this?" (operator can inspect the recorded persona seed against the current `data/operator-persona.json` to detect drift).

8. **Single-spawn pattern over multi-spawn pattern.** The bootstrap spawns ONE Task invoking the upstream skill. Alternatives (multi-spawn for separate color/typography/icon generation) were rejected — the upstream skill produces a coordinated DS in one pass; splitting it would lose the upstream's integrity guarantees + multiply spawn overhead.

9. **The skill is operator-facing-but-rare-invocation.** `disable-model-invocation: true` because the model shouldn't auto-trigger DS bootstrap (it's a side-effecting framework-install operation). Operator invokes via `/admin-bootstrap-operator-ds` directly OR Leaf 13 invokes via Task subagent. Both paths bypass model-invocation gating.

10. **`model: sonnet` (not opus).** The bootstrap is a lightweight orchestration task: read JSON, compose handoff, spawn Task, validate output. The actual reasoning about DS design happens in the upstream `design-create-design-system` skill (which IS `model: opus`). Sonnet is sufficient and cheaper for the orchestration layer.

11. **Dual-palette requirement (`light` + `dark`) couples to Leaf 13's M2.** Leaf 13's renderer wants both palettes so the operator's OS-level dark-mode preference is respected. The operator-persona's `palette_modes: ["light", "dark"]` field signals this to the upstream skill; the upstream skill must honor it. If the upstream skill doesn't currently support multi-palette output, this surfaces as a coordination ask: either (a) upstream gains multi-palette support, OR (b) bootstrap spawns the upstream skill TWICE (once per palette mode) and merges the outputs. Recommend (a) — coordinate with upstream skill's owners to add multi-palette support; fall back to (b) if upstream is unwilling.

12. **WCAG-AA is the floor, AAA is the target.** The operator-persona declares `accessibility_posture: "WCAG-AA minimum on all foreground/background pairs; AAA target on body text"`. The upstream skill's `wcag-contrast.md` library should enforce this; the bootstrap's `validation/post-bootstrap/` step re-checks as defense-in-depth. WCAG-AAA on body text matters because operators read dense status reports for extended sessions.

## Decision Framing

Sibling skill at `.claude/skills/admin-bootstrap-operator-ds/` is the chosen direction. Composes upstream `design-create-design-system` via Task subagent. Idempotent default mode + explicit `--force` rebootstrap mode. Fixed framework-shipped operator persona at `data/operator-persona.json`. Output to framework-shared `.claude/shared/design-systems/_operator/`. Bootstrap audit log at `_operator/_bootstrap-log.json`.

Open forks for synthesis:

1. **Operator-tooling brand_colors content.** The operator-persona's `brand_colors` field needs concrete values. Real fork; recommend muted utility-grade defaults: primary = neutral cool gray (e.g., `#475569`), secondary = warmer accent (e.g., `#0891b2`), accent = action-state (e.g., `#0d9488`), neutrals = full slate ramp. Synthesis may consult any existing Tamdoma brand reference.
2. **`_persona_version` bump procedure when framework ships a new persona.** Real fork; lean toward documenting in quickref + framework changelog rather than automating.
3. **Whether `force-rebootstrap` requires operator confirmation prompt (AskUserQuestion).** Adds operator-touch friction. Recommend NO confirmation prompt — the `--force` flag IS the explicit confirmation.
4. **Archive-folder retention policy.** `_operator.archived.<iso-timestamp>/` and `_operator.failed.<iso-timestamp>/` accumulate over time. Real fork; recommend manual cleanup (operator deletes when no longer needed); auto-cleanup is risky (may delete unrelated archives).
5. **Whether to expose a `--dry-run` mode that composes the handoff but doesn't spawn the upstream skill.** Useful for previewing the handoff content. Recommend yes; minimal additional code.
6. **Whether to validate the upstream skill's version against a minimum.** A future upstream skill update may produce incompatible output (new schema, new fields). Recommend declaring `_design_skill_min_version` in the bootstrap skill's metadata; halt with `DESIGN_SKILL_VERSION_TOO_OLD` if upstream is below minimum.
7. **Whether to support a `--persona-override <path>` flag for testing.** Allows acceptance harness + operator debugging without modifying the shipped `data/operator-persona.json`. Recommend yes; documented as test/debug only.
8. **Output `_bootstrap-log.json` format: array of entries OR single latest entry.** Array preserves history (useful for force-rebootstrap analysis); single entry is simpler. Recommend array; small file size, useful history.
9. **Whether to surface bootstrap success / failure via a return-value side channel for Leaf 13.** Leaf 13's `prep/bootstrap-operator-ds/` needs to know whether bootstrap succeeded. Task subagent return value carries the structured response object. Recommend the structured `{ bootstrapped: bool, output_path, design_skill_version, persona_seed }` return.
10. **Whether to lock the operator-persona's `business_name` to `"Tamdoma Operator Tooling"` in the schema, OR allow it to be a string.** Locking matches "fixed framework persona" intent; allowing flexibility supports future test/dev personas. Recommend allowing flexibility (string field) but defaulting to the locked value in the shipped persona — this is the right balance.

## Detailed Checklist

### Workstream A — Skill scaffolding (via meta-create-skill)

- [ ] Compose meta-create-skill handoff JSON per Creation Path; write to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.json`.
- [ ] Spawn Task subagent invoking `meta-create-skill` with the handoff path.
- [ ] Verify generated `admin-bootstrap-operator-ds/SKILL.md` declares `disable-model-invocation: true`, `workspace: development`, `model: sonnet`, `allowed-tools: Read, Write, Glob, Grep, Bash, Task`, partitioned-skill template applied with 9 subroutines.
- [ ] Verify `scripts/.gitkeep`, `kit/quickref.md` template-stub, and 9 subroutine folders exist.
- [ ] Run `bun run skills:scan --json` → assert no errors against the new skill.

### Workstream B — Operator persona

- [ ] Author `data/operator-persona.json` with the canonical Tamdoma operator persona content per Scope; `_persona_version: "1.0.0"`.
- [ ] Author `data/operator-persona.schema.json` defining all required + optional fields; strict mode (no additional properties).
- [ ] Author small inline test fixtures: valid persona, malformed persona (missing required field), persona with `palette_modes: ["light"]` only (single-palette regression).
- [ ] `prep/load-operator-persona/` reads the JSON, validates against schema, returns the parsed persona object. Halt `OPERATOR_PERSONA_MALFORMED` on schema failure with the schema-validation error path.
- [ ] `prep/load-operator-persona/` accepts an optional `--persona-override <path>` parameter for testing/debug.

### Workstream C — Handoff composition

- [ ] `prep/compose-handoff/` reads upstream `design-create-design-system/SKILL.md` `inputs.required` list at compose time (or pins to the version-known list with version-drift detection).
- [ ] Maps persona fields to upstream handoff fields:
  - `output_path` ← `.claude/shared/design-systems/_operator/`
  - `business_name` ← `persona.business_name`
  - `business_type` ← `persona.business_type`
  - `brand_colors` ← `persona.brand_colors`
  - `logo` ← `"text logo"` (operator-tooling has no separate logo asset)
  - `discovery_answers` ← `{ tone: persona.tone, accessibility_posture: persona.accessibility_posture, palette_modes: persona.palette_modes, typography_preference: persona.typography_preference, density_preference: persona.density_preference, iconography_style: persona.iconography_style }`
- [ ] Writes composed handoff to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.<iso-timestamp>.json`. Records the timestamp in the bootstrap log.
- [ ] Halt `UPSTREAM_INPUT_CONTRACT_DRIFT` if upstream's required-inputs list contains fields the persona can't satisfy.

### Workstream D — Upstream spawn

- [ ] `connectors/spawn-design-skill/` declares Task subagent invocation: `Agent({ description: "Bootstrap operator-tooling DS", subagent_type: "general-purpose", prompt: "Invoke design-create-design-system with handoff at <handoff-path>; output to <output-path>; report exit status." })`. Pin the exact subagent type at implementation time.
- [ ] Captures the spawned task's return value + log; halt `DESIGN_SKILL_SPAWN_FAILED` on non-zero or on error keywords in the log.
- [ ] On spawn failure: rename any partial output at `_operator/` to `_operator.failed.<iso-timestamp>/` so the next bootstrap starts clean.

### Workstream E — Idempotency + validation

- [ ] `validation/idempotency-check/` checks both `_operator/design-system.md` and `_operator/tokens.yaml` exist + non-empty + parseable + schema-valid.
- [ ] Schema-validates against upstream's output schema if upstream exposes one (read from `.claude/skills/design-create-design-system/data/output.schema.json` if present).
- [ ] If upstream doesn't expose an output schema: structural shape check (file is non-empty YAML/MD; contains expected top-level keys).
- [ ] Returns `{ valid: bool, missing: [...], invalid: [...] }`.
- [ ] Used by both pre-bootstrap (short-circuit) and post-bootstrap (assert success) checks.
- [ ] `validation/post-bootstrap/` calls `idempotency-check` (now expecting valid: true) AND asserts dual-palette presence in `tokens.yaml` (parse YAML; assert top-level keys for both `light` and `dark`) AND re-runs WCAG-AA check on color combinations using the upstream skill's `libraries/wcag-contrast.md` patterns.

### Workstream F — Bootstrap audit log

- [ ] `finalize/write-bootstrap-log/` reads existing `_operator/_bootstrap-log.json` if present, parses, gets the `entries: [...]` array.
- [ ] Appends new entry with `_schema_version`, `iso_timestamp`, `_bootstrap_skill_version` (from this skill's SKILL.md `version`), `_design_skill_version` (from upstream's SKILL.md `version`), `operator_persona_seed` (sha256 of the persona JSON content used), `operator_persona_path` (from `--persona-override` if provided, else `data/operator-persona.json`), `handoff_path` (the composed handoff JSON path), `force_mode: bool`, `archived_previous_to: string | null`.
- [ ] Atomic-write the updated log via Bun's `fs.renameSync` pattern (mirror Leaf 11 + Leaf 13 atomic-write).

### Workstream G — Phase orchestration

- [ ] `phases/bootstrap/` (default mode):
  1. Call `validation/preflight/`.
  2. Call `validation/idempotency-check/`. If valid: return `{ bootstrapped: false, reason: "deliverable already exists" }`.
  3. Call `prep/load-operator-persona/`.
  4. Call `prep/compose-handoff/`.
  5. Call `connectors/spawn-design-skill/`.
  6. Call `validation/post-bootstrap/`.
  7. Call `finalize/write-bootstrap-log/` with `force_mode: false`, `archived_previous_to: null`.
  8. Return `{ bootstrapped: true, output_path, design_skill_version, persona_seed }`.
- [ ] `phases/force-rebootstrap/` (operator-only):
  1. Call `validation/preflight/`.
  2. If existing `_operator/` present: rename to `_operator.archived.<iso-timestamp>/`; capture archive path.
  3. Continue with `prep/load-operator-persona/` → `prep/compose-handoff/` → `connectors/spawn-design-skill/` → `validation/post-bootstrap/`.
  4. Call `finalize/write-bootstrap-log/` with `force_mode: true`, `archived_previous_to: <archive-path>`.
  5. Return `{ bootstrapped: true, output_path, design_skill_version, persona_seed, archived_previous_to }`.

### Workstream H — Acceptance harness

- [ ] Fixture: clean machine (no `_operator/` exists). Invoke skill in default mode; assert acceptance criteria 1, 4, 5, 8.
- [ ] Fixture: post-bootstrap state. Invoke skill in default mode; assert acceptance criterion 2 (no-op under 2 seconds).
- [ ] Fixture: post-bootstrap state. Invoke skill in `--force` mode; assert acceptance criterion 3 (archive + rebuild).
- [ ] Fixture: malformed `data/operator-persona.json`. Invoke skill; assert acceptance criterion 6 (`OPERATOR_PERSONA_MALFORMED` halt).
- [ ] Fixture: mock upstream skill returning non-zero. Invoke skill; assert acceptance criterion 7 (`DESIGN_SKILL_SPAWN_FAILED` halt + archive of partial output).
- [ ] Fixture: simulate Leaf 13's `prep/bootstrap-operator-ds/` calling sequence. Assert acceptance criterion 9.
- [ ] Fixture: invoke `--dry-run` mode. Assert handoff JSON is composed but no Task spawn occurs.
- [ ] Fixture: invoke `--persona-override <test-fixture>` mode. Assert override is honored + recorded in bootstrap log.

### Workstream I — Documentation

- [ ] `kit/quickref.md` covering: bootstrap invocation paths (manual `/admin-bootstrap-operator-ds`, lazy via Leaf 13, eager via framework install); when bootstrap fires (first-run only by default); the no-op idempotency case + how to detect ("look at `_bootstrap-log.json` to see when it last ran"); the `--force` mode + when to use (after framework operator-persona update); failure modes + archive folders + recovery procedure (rename archive back if needed); how to inspect the produced DS (open the two files); the security boundary (no operator input is read at runtime; the persona is framework-shipped + version-controlled); expected wall-clock (~5-15 sec first run, ~1 sec no-op subsequent runs); persona version bump procedure.
- [ ] Document the framework-install integration point: how a framework installer can pre-invoke this skill so DS exists before any operator workflow needs it.
- [ ] Document the relationship to industry DS pool (`.claude/shared/design-systems/<industry>/<ds-slug>/`): orthogonal concern; this skill does NOT touch the industry pool.

## Acceptance Criteria

- First invocation on a clean machine (no `_operator/` exists) produces `_operator/design-system.md` + `tokens.yaml` validating against the upstream `design-create-design-system` schema.
- Second invocation in default mode completes in under 2 seconds with zero new file writes (mtime check on `_operator/design-system.md` + `tokens.yaml` confirms unchanged).
- Second invocation returns `{ bootstrapped: false, reason: "deliverable already exists" }`.
- `--force` mode renames existing `_operator/` to `_operator.archived.<iso-timestamp>/` then runs full bootstrap; new deliverable validates.
- Output `tokens.yaml` declares both `light` and `dark` palette objects (parseable YAML; both top-level keys present).
- Output color combinations pass WCAG-AA on all foreground/background pairs (delegating to upstream skill's WCAG library; re-checked in post-bootstrap).
- Body-text color combinations pass WCAG-AAA (per persona's accessibility posture).
- Malformed `data/operator-persona.json` (intentionally corrupted fixture missing a required field) halts with `OPERATOR_PERSONA_MALFORMED` and surfaces the schema-validation error path.
- Upstream `design-create-design-system` skill failure (intentionally invalid handoff fixture or mock returning non-zero) halts with `DESIGN_SKILL_SPAWN_FAILED` and renames any partial output at `_operator/` to `_operator.failed.<iso-timestamp>/`.
- `_bootstrap-log.json` entry records `_schema_version`, `iso_timestamp`, `_bootstrap_skill_version`, `_design_skill_version`, `operator_persona_seed` (sha256), `operator_persona_path`, `handoff_path`, `force_mode`, `archived_previous_to`.
- Leaf 13's `prep/bootstrap-operator-ds/` invokes this skill via Task subagent and gets a usable DS back on first run; second-run no-op completes in under 2 seconds and returns `{ bootstrapped: false }`.
- `--dry-run` mode composes the handoff JSON, writes it to the handoff path, but does NOT spawn the upstream skill (no Task spawn observed; no output produced at `_operator/`).
- `--persona-override <test-fixture>` mode loads the override JSON instead of the shipped persona; bootstrap log records the override path; produced DS reflects the override's content.
- Upstream skill version below `_design_skill_min_version` halts with `DESIGN_SKILL_VERSION_TOO_OLD`.
- Concurrent bootstrap invocations (rare but possible — operator + Leaf 13 both invoke at once) do not corrupt `_operator/` (the loser of the race sees the post-bootstrap idempotency check pass and short-circuits).

## Done Means

- New skill folder + `SKILL.md` (meta-skill-generated) + 9 subroutines (template-scaffolded, bodies enriched) + 3 schema/data files (`operator-persona.schema.json`, `bootstrap-log.schema.json`, `operator-persona.json`) + kit committed.
- NO additions to network config (framework-shared deliverable; not per-network).
- NO new ledger states.
- Operator quickref documents invocation paths + no-op semantics + `--force` + failure modes + recovery + security boundary + persona version bump procedure.
- All 15 acceptance bullets pass via fixture invocations in CI.
- Cross-leaf flags filed: Leaf 13 (confirm locked skill name `admin-bootstrap-operator-ds`); upstream `design-create-design-system` (confirm dual-palette support OR fall back to dual-spawn pattern); Leaf 17 (orchestrator may pre-invoke at framework-install for eager bootstrap).
- Implementation log records each direct edit with appropriate rationale.

## Addendum Log

- 2026-05-09: Coordination from Leaf 13 (`cast-pbn-status-report`). Confirm the bootstrap skill name and invocation contract that callers should reference when Leaf 13 preflight halts with `OPERATOR_DS_MISSING`. Confirm `tokens.yaml` publishes the palette shape Leaf 13 should read (`light` only or `light` + `dark`) and includes a schema-version field for `OPERATOR_DS_TOKEN_VERSION_DRIFT`. Workspace bucket resolved on 2026-05-10: `cast-pbn-status-report` uses `seo`; `development` is explicitly rejected for Leaf 13.
