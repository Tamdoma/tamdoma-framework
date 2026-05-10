# Planning — Operator-Tooling Design-System Bootstrap

## Status

- **Status**: Blocked-pending-upstream (synthesis-ready and framework-aligned; planning is locked, implementation execution is gated on resolution of one cross-skill dependency).
- **Blocked by**: Upstream `design-create-design-system` mandates Google Fonts and explicitly rejects system-font primary families (verified at `.claude/skills/design-create-design-system/subroutines/tokens/typography-scale.md` lines 13–24, line 34 required `google_fonts_url`, line 41 emitted `@import url('https://fonts.googleapis.com/css2?...')`). The operator-persona requires system-font tokens with no `google_fonts_url`, and Leaf 13's status report requires zero external network requests on render.
- **Unblocks when**: One of:
  - **(A) Upstream coordinated path (preferred)**: upstream accepts a system-font operator-tooling mode such that handoff field `discovery_answers.typography_class: "system-fonts-operator-tooling"` (or equivalent) emits `typography.font_family.body: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"` plus `typography.google_fonts_url: null`. Locked-in v1 path.
  - **(B) SLA-gate fallback**: if path A is not accepted-and-merged within `upstream_coordination_sla_weeks` (default 4 weeks), the user is escalated with two explicit fallback options: (B.1) accept a temporary post-process typography normalization step inside this skill that mutates `tokens.yaml` after upstream returns, with a written removal trigger when path A lands; or (B.2) accept that Leaf 13 ignores DS typography import fields and uses only color/accessibility tokens until path A lands.

## User Intent Snapshot

- **Requested change**: Stand up the one-shot bootstrap skill that, on first invocation only, produces the framework-shared operator-tooling design system at `.claude/shared/design-systems/_operator/` by composing the existing `design-create-design-system` skill with a fixed Tamdoma operator persona. Subsequent invocations short-circuit as a clean no-op. The deliverable shape is the canonical `design-create-design-system` output: `design-system.md` + `tokens.yaml`. Consumed by Leaf 13's status report and any future operator-facing render surface.
- **Outcome sought**: A deterministic single-mode skill that (a) acquires a concurrency lock, (b) idempotency-checks the deliverable against a structural contract and short-circuits if valid, (c) on first run, loads the framework-shipped operator-persona JSON, composes a `design-create-design-system` handoff JSON, spawns a Task subagent invoking the upstream skill writing directly into `_operator/`; on upstream or post-bootstrap-validation failure renames the partial output to `_operator.failed.<iso>/` (mirrors the framework's existing failure-quarantine pattern from `dev-cf-domain-purchase` and `dev-anonymize-dom`), (d) on `--force`, archives existing `_operator/` first (with auto-restore on rebuild failure gated on prior validity), then runs the same direct-write pipeline, (e) writes a per-bootstrap audit log entry to `.claude/shared/design-systems/_operator-bootstrap-log.json` (sibling to the deliverable, NOT inside it) capturing canonical persona seed + upstream skill version + bootstrap timestamp + chosen typography/palette strategy, (f) emits zero ledger or per-network state changes.
- **Why this matters now**: Leaf 13 is hard-blocked by the operator-tooling DS — without it, the status HTML has no visual identity tokens to inline as CSS variables. Beyond Leaf 13, ANY future operator-facing render surface reuses this same DS.
- **Constraints and exclusions**: Bootstrap does NOT compose `design-create-design-system` more than once except via explicit `--force`. Does NOT modify the operator-persona JSON. Does NOT prompt the operator. Does NOT consume per-network state. Does NOT trigger Leaf 13 regeneration. The default no-op path performs ZERO writes including no audit-log append.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse existing framework primitives (file-level atomic write, `*.failed.<iso>/` quarantine convention, `phase_log` audit-log shape, `canonicalJson` hashing helper, halt-with-rename + lockfile-release pattern) instead of inventing parallel ones.
- **Decision trigger**: Locked when (a) first invocation on a clean machine produces both `_operator/design-system.md` and `tokens.yaml` validating against the v1 structural contract; (b) second invocation completes in under 2 seconds with zero new file writes; (c) Leaf 13's `prep/bootstrap-operator-ds/` successfully invokes this skill and gets a usable DS back; (d) the produced `tokens.yaml` includes both `semantic.colors.light` and `semantic.colors.dark` per Leaf 13 M2; (e) typography satisfies Leaf 13's no-external-resources policy via the unblock path actually chosen.

## Scope

This issue produces a new sibling skill at `.claude/skills/admin-bootstrap-operator-ds/`, lightweight one-shot bootstrap, `disable-model-invocation: true`, `workspace: development`, `model: sonnet`, partitioned across `phases` (`bootstrap`), `prep` (`load-operator-persona`, `compose-handoff`), `connectors` (`spawn-design-skill`), `validation` (`preflight`, `idempotency-check`, `post-bootstrap`), `finalize` (`write-bootstrap-log`).

In scope:

- New skill `.claude/skills/admin-bootstrap-operator-ds/` with a single entry mode `phases/bootstrap`. The `--force` invocation flag triggers archive-then-rebuild within the same phase mode (no separate `phases/force-rebootstrap` sibling).

- **Skill-local libraries module** at `libraries/admin-bootstrap-operator-ds-core.ts` mirroring the framework's per-skill duplication-not-sharing convention (verified: `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` is the canonical reference). Exports: halt-code constants, `haltWithRename(targetDir, lockPath, code, message, context): never` (renames `targetDir` to `${targetDir}.failed.${safeIsoTimestamp()}` then releases lock then throws), `safeIsoTimestamp()` (= `new Date().toISOString().replace(/[:]/g, "-")` — colons-only-replaced, matching `dev-anonymize-dom` and `dev-cf-pages-deploy`; NOT the colons-and-dots variant from `dev-cf-domain-purchase`), `acquireLock(lockPath, maxAgeSeconds)`, `releaseLock(lockPath)`. The skill imports `canonicalJson` from `.claude/skills/design-pick-from-pool/scripts/canonical-json.mjs` for content hashing rather than introducing a third helper.

- **Concurrency primitive**: lock file at `.claude/shared/design-systems/_operator.bootstrap.lock` written by `validation/preflight/`, containing PID + safe-ISO timestamp. Halt with `BOOTSTRAP_IN_PROGRESS_BY_OTHER_INVOCATION: <pid>` on existing-and-recent (within `bootstrap_lock_max_age_seconds`, default 600). On existing-and-stale: warn + take over. Release on completion (success or failure). Implements the lockfile-release half of the framework's halt-with-rename + lockfile-release primitive (per `dev-cf-domain-purchase/libraries/domain-purchase-core.ts:haltWithRename`).

- **Single post-lock idempotency check** (`validation/idempotency-check/`): parse `_operator/tokens.yaml` as YAML; require structural contract (top-level keys: `meta`, `primitive.colors`, `semantic.colors.light`, `semantic.colors.dark`, plus `typography` and `accessibility` at upstream-template-confirmed paths — verify exact paths against the full `kit/pattern-tokens-template.yaml` at implementation time). Require `_operator/design-system.md` non-empty. On all-pass and not `--force`: short-circuit return `{ bootstrapped: false, reason: "deliverable already exists" }` and exit clean (zero writes, no log append). On any-fail: proceed. No pre-lock idempotency check.

- **Operator-persona loading** (`prep/load-operator-persona/`): read `data/operator-persona.json`; validate against `data/operator-persona.schema.json` (`_persona_schema_version: "1.0.0"`; persona's `_persona_version` must be compatible). Halt with `OPERATOR_PERSONA_MALFORMED` or `OPERATOR_PERSONA_VERSION_DRIFT`. Accept private internal `_persona_path` parameter for the test harness only (NOT documented in `kit/quickref.md`, NOT a public CLI flag).

- **Handoff composition** (`prep/compose-handoff/`): translate persona into `design-create-design-system` handoff JSON. Required upstream fields: `output_path: ".claude/shared/design-systems/_operator/"` (direct write — no staging directory), `business_name`, `business_type`, `brand_colors`, `logo: "text logo"`, plus `discovery_answers` carrying `tone`, `accessibility_posture`, `density_preference`, `iconography_style`, `theme_mode: "both"` (single-spawn dual-palette via upstream's native support — verified at upstream `kit/pattern-tokens-template.yaml:21`), and `typography_class: "system-fonts-operator-tooling"` (assumes path A is landed; otherwise SLA-gate fallback applies).

- **Upstream skill invocation** (`connectors/spawn-design-skill/`): write composed handoff to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.<iso-timestamp>.json`; spawn Task subagent invoking `design-create-design-system` writing directly to `_operator/`. Capture full structured response, stderr/stdout last 100 lines, exit status. On non-zero exit OR error keywords: invoke `haltWithRename(_operator/, lockPath, "DESIGN_SKILL_SPAWN_FAILED", "<exit-code> | <last-error-line> | full log at <path>")` which renames the partial `_operator/` to `_operator.failed.<iso>/`, releases the lock, then throws. Verify upstream version against `_design_skill_compatible_versions: ["3.0.0", "3.0.x"]` at preflight; halt `DESIGN_SKILL_VERSION_INCOMPATIBLE` if outside.

- **Default-mode flow** (no `--force`):
  1. `validation/preflight/` (lock-acquire + version-compat + writability).
  2. `validation/idempotency-check/`. On valid: short-circuit no-op return; release lock; exit clean.
  3. `prep/load-operator-persona/` → `prep/compose-handoff/` (output_path = `_operator/` directly).
  4. `connectors/spawn-design-skill/` (writes into `_operator/` directly). On failure: `haltWithRename` quarantines partial output to `_operator.failed.<iso>/`.
  5. `validation/post-bootstrap/` (validate `_operator/` against structural contract; assert dual-palette presence; re-check WCAG-AA via upstream's `libraries/wcag-contrast.md` if importable, else trust upstream and skip re-check). On failure: `haltWithRename` quarantines `_operator/` to `_operator.failed.<iso>/`.
  6. `finalize/write-bootstrap-log/` (single entry append).
  7. Lock release.

- **Force-mode flow** (when `--force` is set):
  1. `validation/preflight/`.
  2. (No idempotency-driven short-circuit; force always proceeds.)
  3. **Validate-existing-then-archive**:
     - If `_operator/` exists and validates: rename to `_operator.archived.<iso>/`. Record `_archived_was_valid: true`.
     - If `_operator/` exists but does not validate: rename to `_operator.invalid-archived.<iso>/`. Record `_archived_was_valid: false`.
     - If `_operator/` does not exist: skip. Record `_archived_was_valid: null`.
  4. `prep/load-operator-persona/` → `prep/compose-handoff/` → `connectors/spawn-design-skill/` (writes directly into `_operator/`).
  5. **On upstream success + post-bootstrap validation success**: write log entry; release lock; return success including `archived_previous_to: <archive-path>` and `rollback_command: { posix, powershell }`.
  6. **On upstream failure or post-bootstrap validation failure**: `haltWithRename` quarantines partial `_operator/` to `_operator.failed.<iso>/`.
     - If `_archived_was_valid: true`: atomic-rename `_operator.archived.<iso>/` → `_operator/` (auto-restore); halt `FORCE_REBOOTSTRAP_ROLLED_BACK: <upstream-error>`.
     - If `_archived_was_valid: false`: do NOT auto-restore. Leave `_operator.invalid-archived.<iso>/` and `_operator.failed.<iso>/` for diagnosis. Halt `FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS: <upstream-error>; previous DS at <invalid-archive-path>; failed output at <failed-path>; manual recovery required`.
     - If `_archived_was_valid: null`: leave failed-output. Halt `DESIGN_SKILL_SPAWN_FAILED` (no auto-restore needed; nothing to restore).
  7. Lock release in finally-equivalent (success and all halt paths).

- **Bootstrap audit log** (`finalize/write-bootstrap-log/`): append to `.claude/shared/design-systems/_operator-bootstrap-log.json` (sibling to deliverable, NOT inside it; mirrors framework convention from `dev-cf-domain-purchase/data/purchase-log.schema.json` which keeps the log adjacent to but separate from the deliverable). Shape follows the framework's audit-log convention (verified in `purchase-log.schema.json`, `deploy-log.schema.json`): top-level flat fields summarizing the run, plus an embedded `phase_log` array of bootstrap events:

  ```
  {
    "_schema_version": "1.0.0",
    "_log_owner": "admin-bootstrap-operator-ds",
    "_bootstrap_skill_version": "<from this skill's SKILL.md>",
    "_design_skill_compatible_versions": ["3.0.0", "3.0.x"],
    "phase_log": [
      {
        "phase": "bootstrap",
        "status": "completed" | "failed" | "skipped-noop",
        "timestamp": "<safe-iso>",
        "_design_skill_version": "<upstream version at run>",
        "operator_persona_seed_canonical": "<sha256 of canonicalJson form>",
        "operator_persona_path": "data/operator-persona.json",
        "_palette_strategy": "single-spawn-theme-mode-both",
        "_typography_strategy": "upstream-coordinated" | "post-processed-temp-patch" | "consumer-ignore",
        "force_mode": false | true,
        "archived_previous_to": null | "<archive-path>",
        "_archived_was_valid": null | true | false,
        "handoff_path": "<handoff json path>",
        "halt_reason": null | "<halt code + context>"
      }
    ]
  }
  ```

  Append-only with no size cap. Default no-op path does NOT append a `phase_log` entry. Idempotency NEVER consults the log; idempotency reads validated files only. Atomic write via `writeAtomic`-style tmp-rename (mirror `dev-cf-domain-purchase/libraries/domain-purchase-core.ts:writeAtomic`).

- **Operator-persona JSON shape** (`data/operator-persona.json`):
  - `business_name: "Tamdoma Operator Tooling"`, `business_type: "framework operator interface"`.
  - `brand_colors: { primary, secondary, accent, neutral_background, neutral_text }` — concrete hexes pinned after WCAG-AAA verification on body-text combinations. Starting palette: `primary: "#475569"` (slate-600), `secondary: "#0891b2"` (cyan-600), `accent: "#0d9488"` (teal-600), `neutral_background: "#f8fafc"` (slate-50), `neutral_text: "#0f172a"` (slate-900). Run each foreground/background pair through the WCAG calculator (4.5:1 AA normal; 7:1 AAA normal); adjust if body-text pair fails AAA at 16px regular. Commit verified set.
  - `tone: "neutral, utility-grade, calm, information-dense"`.
  - `accessibility_posture: "WCAG-AA minimum on all foreground/background pairs; AAA target on body text"`.
  - `palette_modes: ["light", "dark"]` (carried as `theme_mode: "both"`).
  - `typography_preference: "system fonts (system-ui, sans-serif fallback); no web fonts"` (carried as `typography_class: "system-fonts-operator-tooling"`).
  - `density_preference: "compact"`, `iconography_style: "minimal line icons, single-color, currentColor stroke/fill"`.
  - `_persona_version: "1.0.0"`.

- **Internal safety constants** (baked into skill, NOT operator-facing flags): `_design_skill_compatible_versions: ["3.0.0", "3.0.x"]`, `_persona_schema_version: "1.0.0"`, `bootstrap_lock_max_age_seconds: 600`, `upstream_coordination_sla_weeks: 4`.

- **Halt codes** (SCREAMING_SNAKE_CASE per framework convention; verified against `dev-anonymize-dom/libraries/halt.ts`, `dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`, `dev-cf-domain-purchase/libraries/domain-purchase-core.ts`): `OPERATOR_PERSONA_MALFORMED`, `OPERATOR_PERSONA_VERSION_DRIFT`, `DESIGN_SKILL_VERSION_INCOMPATIBLE`, `DESIGN_SKILL_SPAWN_FAILED`, `BOOTSTRAP_OUTPUT_INVALID`, `BOOTSTRAP_IN_PROGRESS_BY_OTHER_INVOCATION`, `OPERATOR_DS_PATH_NOT_WRITABLE`, `FORCE_REBOOTSTRAP_ROLLED_BACK`, `FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS`. All defined as exported constants in `libraries/admin-bootstrap-operator-ds-core.ts`.

- **Output path**: `.claude/shared/design-systems/_operator/` (framework-shared deliverable). Audit log at sibling path `.claude/shared/design-systems/_operator-bootstrap-log.json` (NOT inside `_operator/`).

- **Preflight** (`validation/preflight/`): lock acquisition; persona file existence; upstream skill existence + version compatibility; output parent directory writable.

Out of scope:

- Operator-supplied custom persona override at runtime. Per-operator branding belongs in a separate per-operator DS layer.
- Public `--persona-override <path>` flag. Demoted to private `_persona_path` test-harness affordance.
- Public `--dry-run` flag. Demoted to private test-harness affordance.
- Multi-tenant operator-tooling DS. One shared DS per framework install.
- Hot-reload / file-watch on operator-persona.json changes.
- Direct hand-authoring of `design-system.md` + `tokens.yaml`.
- Owning the upstream `design-create-design-system` schema.
- Tokenized DS variants beyond `density_preference: "compact"`.
- DS preview UI.
- Per-skill DS copies. Leaf 13 reads from the framework-shared path.
- Dual-spawn-and-merge palette pattern. Verified upstream supports `theme_mode: "both"` natively.
- Eager-invoke shipped helper scripts. Documented as quickref integration snippet only.
- `_bootstrap-log.json` size cap with overflow archive. Append-only, no cap.
- Archive-cleanup warning at threshold. Operators clean archive folders manually.
- Raw persona file-byte hash. Only canonical-JSON-form hash recorded (via reused `canonicalJson` helper from `design-pick-from-pool`).
- Separate `phases/force-rebootstrap` entry mode. Force is a flag.
- Pre-lock idempotency check. Single post-lock check.
- Hidden post-process mutation of upstream output as default. The post-process patch (fallback B.1) is gated behind the SLA escalation and requires explicit user approval.
- **NEW (framework-alignment drops)**:
  - **Directory-level staging path** (`_operator.staging.<iso>/` + atomic-rename promote). Net-new pattern in the framework; no existing skill uses it. Replaced with direct write to `_operator/` plus on-failure rename to `_operator.failed.<iso>/` (mirrors `dev-cf-domain-purchase`'s `haltWithRename` pattern).
  - **Sentinel marker file** (`_operator.MANUAL_RECOVERY_REQUIRED.<iso>.txt`). Net-new pattern; no framework precedent. Removed because dropping the staging-promote layer eliminates the rename-double-failure corner case the marker was protecting against. Force-mode auto-restore rename failure surfaces as the same `FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS` halt with archive folders left for forensic inspection.
  - **`{ _schema_version, entries: [...] }` log envelope**. Net-new shape. Replaced with the framework's existing `{ _schema_version, ...flat_fields, phase_log: [...] }` convention from `purchase-log.schema.json` and `deploy-log.schema.json`.
  - **Net-new canonical-JSON helper**. Replaced with import of existing `canonicalJson` from `.claude/skills/design-pick-from-pool/scripts/canonical-json.mjs` (the framework's no-whitespace, code-unit-key-sorted variant — exactly what's needed for stable hashing).
  - **`finalize/promote-staging` subroutine**. Removed because direct-write replaces the staging path. Subroutine count drops from 9 to 8.

## Non-Goals

- Re-implementing design-system generation logic.
- Coupling to per-network state.
- Triggering Leaf 13 status-report regeneration after bootstrap.
- Storing operator-persona.json as YAML or TOML.
- Including a `--list-personas` mode.
- Deleting `_operator/` on failure. Rename-to-archive preserves forensic state.
- Synchronous polling for upstream skill completion in a single subprocess.
- Owning the Bootstrap Order across the framework.
- Bypassing or post-processing the upstream skill's output as a hidden default.
- Inventing parallel framework primitives where existing primitives already cover the need.

## Deliverables

1. New skill folder `.claude/skills/admin-bootstrap-operator-ds/` (generated by `meta-create-skill`).
2. Partitioned subroutines (8 entries):
   - `phases/bootstrap`
   - `prep/load-operator-persona`
   - `prep/compose-handoff`
   - `connectors/spawn-design-skill`
   - `validation/preflight`
   - `validation/idempotency-check`
   - `validation/post-bootstrap`
   - `finalize/write-bootstrap-log`
3. Skill-local libraries module `libraries/admin-bootstrap-operator-ds-core.ts` (mirrors `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` shape): halt codes, `haltWithRename`, `safeIsoTimestamp`, `acquireLock`, `releaseLock`, `writeAtomic`. Imports `canonicalJson` from `design-pick-from-pool`.
4. Framework-shipped fixed asset `data/operator-persona.json` with WCAG-AAA-verified hexes.
5. Schema file `data/operator-persona.schema.json` (JSON Schema draft 2020-12, strict, `_persona_schema_version: "1.0.0"`).
6. Schema file `data/bootstrap-log.schema.json` defining `{ _schema_version, _log_owner, _bootstrap_skill_version, _design_skill_compatible_versions, phase_log: [...] }`.
7. Operator quickref at `kit/quickref.md` covering: invocation paths (manual, lazy via Leaf 13, eager via documented snippet); when bootstrap fires; the no-op idempotency case + how to detect via log mtime; the `--force` mode + when to use; failure modes + archive-folder breadcrumbs (`_operator.archived.<iso>/`, `_operator.invalid-archived.<iso>/`, `_operator.failed.<iso>/`); manual rollback commands (POSIX + PowerShell); how to inspect the produced DS; the security boundary; expected wall-clock; persona version bump procedure; the lock primitive + manual lock-deletion procedure; framework-installer integration snippet; SLA-gated typography fallback paths.
8. NO additions to network config.
9. NO new ledger states.

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 339–351, 559–568.
- Sibling Leaf 13 `plan.md` and `claude.md` (M2 dual-palette + Risk 1 schema-version-field-for-drift-detection + no-external-resources policy).
- Existing skill `.claude/skills/design-create-design-system/SKILL.md` (upstream input contract).
- Upstream `subroutines/tokens/typography-scale.md` lines 13–24, 34, 41 (Google-Fonts-only mandate).
- Upstream `kit/pattern-tokens-template.yaml` lines 15, 21, 28, 87–144 (top-level keys, `theme_mode: "both"`, `semantic.colors.{light,dark}`).
- Glob `.claude/shared/design-systems/**/*` and `.claude/skills/{admin-bootstrap*}/SKILL.md` (no existing artifacts; net-new).
- Framework conventions in `SERIES.md` lines 79–80.
- Planning consultant addendums (`planning/claude.md` and `planning/codex.md`) — both independent positions plus owned rebuttal addendums plus owned second-rebuttal addendums.
- **Framework infrastructure audit (added at I-draft alignment pass)**: `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (halt-with-rename + lockfile-release pattern); `dev-anonymize-dom/libraries/atomic-ledger.ts` (atomic write + lock); `dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` (halt-code naming convention); `purchase-log.schema.json` and `deploy-log.schema.json` (audit-log shape convention); `design-pick-from-pool/scripts/canonical-json.mjs` (canonical-JSON helper to reuse); `.claude/skills/_shared/subroutines/` (confirms shared subroutines are prose-only, not TypeScript primitives — so per-skill `libraries/*-core.ts` duplication is the framework's actual pattern).

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `admin-bootstrap-operator-ds/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent.

### `meta-create-skill` handoff fields

- **name**: `admin-bootstrap-operator-ds`
- **description** (40–80 words): "On first invocation, bootstraps the framework-shared operator-tooling design system at `.claude/shared/design-systems/_operator/` by composing the existing `design-create-design-system` skill via Task subagent with a fixed Tamdoma operator persona shipped as `data/operator-persona.json`. Idempotent: subsequent invocations short-circuit when the deliverable exists. Outputs `design-system.md` plus `tokens.yaml` with both `semantic.colors.light` and `semantic.colors.dark` palettes via single-spawn `theme_mode: \"both\"`. Operator escape hatch `--force` archives existing deliverable then rebuilds; on rebuild failure auto-restores prior valid DS via the framework's halt-with-rename + lockfile-release primitive."
- **output-type**: `artifact`
- **process-steps**:
  1. Acquire bootstrap lock (preflight). On existing-recent: halt. On stale: takeover.
  2. Verify upstream version against `_design_skill_compatible_versions`; halt on mismatch.
  3. Single post-lock idempotency check (default mode only).
  4. If valid AND not `--force`: short-circuit no-op return (zero writes, no log append).
  5. If `--force`: validate-existing-then-archive (preserves `_archived_was_valid`).
  6. Load operator-persona; validate against schema and version range.
  7. Compose handoff (output_path = `_operator/` directly).
  8. Spawn upstream Task subagent into `_operator/`.
  9. On upstream success: validate `_operator/`; append `phase_log` entry to sibling log file.
  10. On upstream failure: `haltWithRename` quarantines `_operator/` to `_operator.failed.<iso>/`; conditional auto-restore in force mode.
  11. Release lock in finally-equivalent.
- **subroutines** (8):
  1. `phases/bootstrap`
  2. `prep/load-operator-persona`
  3. `prep/compose-handoff`
  4. `connectors/spawn-design-skill`
  5. `validation/preflight`
  6. `validation/idempotency-check`
  7. `validation/post-bootstrap`
  8. `finalize/write-bootstrap-log`

The skill's frontmatter (`_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `allowed-tools: Read, Write, Glob, Grep, Bash, Task`, `workspace: development`, `model: sonnet`, partitioned-skill template) is generated by `meta-create-skill`.

### Direct-authored enrichment files

- `libraries/admin-bootstrap-operator-ds-core.ts` (skill-local, mirrors framework convention).
- 8 TypeScript module bodies under each subroutine folder.
- `data/operator-persona.json` with WCAG-AAA-verified hexes.
- `data/operator-persona.schema.json`.
- `data/bootstrap-log.schema.json`.
- Acceptance harness under `test/`: clean-machine first-invoke; second-invoke no-op; force-mode-with-valid-prior + upstream success; force-mode-with-invalid-prior + upstream success; force-mode-with-valid-prior + upstream failure (auto-restore); force-mode-with-invalid-prior + upstream failure (NO auto-restore); concurrent-invocation (lock); malformed-persona; persona-version-drift; upstream-spawn-failure (with structured diagnostics); upstream-version-incompatible; Leaf-13-invocation; private `_persona_path` test parameter.
- `kit/quickref.md` body.

### Cross-skill considerations

- **Upstream `design-create-design-system`**: hard runtime dependency. Two coordination items:
  - (Blocking) System-font operator-tooling mode that emits typography tokens with no `google_fonts_url`.
  - (Verification) Confirm `theme_mode: "both"` honors both palettes in actual `tokens.yaml` output.
- **Upstream `design-pick-from-pool`**: this skill IMPORTS its `scripts/canonical-json.mjs` for content hashing. No cross-skill coordination needed; it's a stable utility import. If `design-pick-from-pool` ever moves the helper, this skill's import must be updated.
- **Leaf 13 (status report)**: lazy invoker. Locks skill name `admin-bootstrap-operator-ds`. Consumes structured return `{ bootstrapped, output_path, design_skill_version, persona_seed, archived_previous_to?, rollback_command? }`.
- **Framework install procedure**: documented as quickref integration snippet only.
- **Future operator-facing skills**: read from `.claude/shared/design-systems/_operator/`.
- **Industry DS pool**: orthogonal.
- **Leaf 1 (foundation)**: NO new network-config additions. NO new ledger states.
- **Leaf 17 (orchestrator)**: orchestrator may pre-invoke at framework-install.

### Implementation phase contract

1. **Resolve typography blocker first**. File the upstream coordination ask. Land it within `upstream_coordination_sla_weeks: 4` (path A) OR escalate to user for choice between (B.1) and (B.2).
2. Read upstream `design-create-design-system/SKILL.md` and confirm `inputs.required` plus the EXACT top-level key paths in `kit/pattern-tokens-template.yaml`.
3. Compose meta-create-skill handoff JSON; write to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.json`.
4. Spawn Task subagent invoking `meta-create-skill`.
5. Verify generated structure (8 subroutines).
6. Run framework verification (`bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`).
7. WCAG-AAA-verify the brand_colors palette on body-text combinations. Adjust hexes if AAA fails. Commit verified set.
8. Direct-author `libraries/admin-bootstrap-operator-ds-core.ts` (halt codes + helpers); confirm import of `canonicalJson` from `design-pick-from-pool` resolves.
9. Direct-author JSON Schemas (`operator-persona.schema.json`, `bootstrap-log.schema.json`).
10. Direct-author the persona content `data/operator-persona.json`.
11. Direct-author the 8 per-subroutine TypeScript bodies (order: `validation/preflight` → `validation/idempotency-check` → `prep/load-operator-persona` → `prep/compose-handoff` → `connectors/spawn-design-skill` → `validation/post-bootstrap` → `finalize/write-bootstrap-log` → `phases/bootstrap`).
12. Direct-author the acceptance harness.
13. Fill `kit/quickref.md`.
14. Coordinate Leaf 13 brief addendum: confirm locked skill name and structured-return shape.
15. Re-run framework verification.
16. Each direct edit recorded in implementation log.

## Findings

1. **Composition over duplication is non-negotiable** — applies both to DS generation (compose upstream `design-create-design-system`) AND to framework primitives (reuse existing `canonicalJson`, `phase_log` log shape, `haltWithRename` pattern, `*.failed.<iso>/` quarantine convention; do NOT invent parallel ones).

2. **Idempotency is the entire skill's contract.** Default no-op path performs ZERO writes including no log append. Idempotency NEVER consults the log; idempotency reads validated files only.

3. **Single post-lock idempotency is cleaner than pre-lock + post-lock.**

4. **`--force` is the only safe re-bootstrap path, and only with prior-validation gating.** Auto-restoring an INVALID prior `_operator/` after a failed rebuild would put the system back into the broken state the operator was trying to escape.

5. **The persona is fixed, not configurable.**

6. **Lazy invocation is the primary path; eager invocation is documented but not shipped.** Lifecycle policy belongs to the framework, not this leaf.

7. **The bootstrap log is forensic and audit, never runtime truth.** Stored at sibling path (NOT inside `_operator/`) to keep the deliverable folder pure.

8. **Single-spawn `theme_mode: "both"` is the dual-palette path.** Verified at upstream `kit/pattern-tokens-template.yaml:21`.

9. **`disable-model-invocation: true`** because the model shouldn't auto-trigger DS bootstrap.

10. **`model: sonnet`** for lightweight orchestration; the actual reasoning lives in upstream (`model: opus`).

11. **Concurrency lock primitive at `.claude/shared/design-systems/_operator.bootstrap.lock`** mirrors the lockfile-release half of the framework's existing `haltWithRename` + lockfile-release primitive.

12. **WCAG-AA is the floor, AAA is the target.** Brand_colors must be WCAG-AAA-verified on body-text combinations BEFORE locking the persona JSON.

13. **Internal safety constants are not operator surface.** Baked-in constants enforced at preflight or load time.

14. **Structured spawn-failure diagnostics transform debug UX.** `DESIGN_SKILL_SPAWN_FAILED: <exit-code> | <last-error-line> | full log at <path>`.

15. **Direct-write-then-rename-on-failure aligns with framework precedent** (`dev-cf-domain-purchase` writes directly to its target dir, renames to `.failed.<iso>/` on halt). Drops the directory-level staging-promote layer that would have been net-new in the framework. Drops the sentinel-marker corner case. Reduces total complexity.

16. **Skill-local libraries module is the framework's actual pattern.** `.claude/skills/_shared/subroutines/` contains only prose subroutines, not TypeScript primitives. Each skill duplicates its own halt codes / atomic write / lock helpers in `libraries/<skill>-core.ts`. This skill follows that duplication pattern rather than introducing a shared TypeScript library.

17. **Halt-code naming follows framework SCREAMING_SNAKE_CASE convention** (verified across 4 skills); my proposed codes `OPERATOR_PERSONA_MALFORMED`, `DESIGN_SKILL_SPAWN_FAILED`, etc. are consistent.

18. **`_schema_version` is a quoted semver string, not a number** (framework convention verified across multiple schemas). All schema versions in this skill use `"1.0.0"` form.

## Judge Synthesis

Both consultant positions converged after one independent round and two rebuttal rounds. After approval, an additional framework-alignment audit found four net-new patterns in the synthesized plan that the framework already has primitives for (audit-log shape, log location, staging directory, sentinel marker) plus one helper duplication concern (canonical-JSON). The plan is now updated to reuse existing framework primitives in every case.

One real fork remained at the end of the deeper-debate round: how to handle the typography conflict. **Synthesis chose Merged**: path A (upstream coordination) as locked v1 default per Codex's principled framing; SLA gate per Claude's escalation framing. This avoids both the post-processor pattern and the indefinite-block failure mode.

Synthesis is complete; planning is approval-ready and framework-aligned.

## Decision

Locked planning decisions:

- **Architecture**: sibling skill at `.claude/skills/admin-bootstrap-operator-ds/`, generated by `meta-create-skill`, runtime composition with `design-create-design-system` via Task subagent, output to `.claude/shared/design-systems/_operator/`, framework-shared.
- **Subroutines**: 8.
- **Concurrency**: lock at `.claude/shared/design-systems/_operator.bootstrap.lock`, single post-lock idempotency check, `bootstrap_lock_max_age_seconds: 600`.
- **Idempotency**: structural contract on `tokens.yaml` (top-level keys verified at implementation time against upstream template); non-empty `design-system.md`. Default no-op path performs zero writes. Idempotency never consults the log.
- **Failure handling**: direct-write to `_operator/`; on upstream or post-bootstrap-validation failure, `haltWithRename` quarantines partial output to `_operator.failed.<iso>/`. Mirrors framework precedent.
- **Force mode**: validate-existing-then-archive (three branches valid/invalid/absent), direct-write rebuild, conditional auto-restore (only when `_archived_was_valid: true`).
- **Audit log**: `{ _schema_version: "1.0.0", _log_owner, _bootstrap_skill_version, _design_skill_compatible_versions, phase_log: [...] }` at sibling path `.claude/shared/design-systems/_operator-bootstrap-log.json`. Append-only, no cap. Not consulted at runtime. Matches framework `purchase-log.schema.json` / `deploy-log.schema.json` convention.
- **Brand colors**: starting palette slate-600 / cyan-600 / teal-600 / slate-50 / slate-900; WCAG-AAA-verify body-text combinations before locking persona JSON.
- **Internal safety constants**: `_design_skill_compatible_versions: ["3.0.0", "3.0.x"]`, `_persona_schema_version: "1.0.0"`, `bootstrap_lock_max_age_seconds: 600`, `upstream_coordination_sla_weeks: 4`.
- **Operator surface**: default `bootstrap` mode plus `--force` flag only.
- **Reused framework primitives**: `haltWithRename` pattern (skill-local duplication, not centralized — matches framework convention), `*.failed.<iso>/` quarantine naming, `phase_log` audit-log shape, `canonicalJson` from `design-pick-from-pool` (not a third helper), SCREAMING_SNAKE_CASE halt codes, quoted semver `_schema_version` strings.

Locked unblock-path decision:

- **Path A (default)**: file upstream coordination ask for system-font operator-tooling mode; this leaf advances to `I-draft` once that lands.
- **Path B (SLA-gated escalation)**: at `upstream_coordination_sla_weeks: 4` breach, escalate to user with two named fallback options. User chooses; the chosen strategy is recorded in every `phase_log` entry's `_typography_strategy` field.

## Detailed Checklist

### Workstream A — Pre-implementation upstream coordination (BLOCKING)

- [ ] File upstream coordination ask against `.claude/skills/design-create-design-system/` for a system-font operator-tooling mode.
- [ ] Track the coordination ask against the `upstream_coordination_sla_weeks: 4` SLA.
- [ ] On SLA breach: escalate to user with the two named fallback options. Record user's choice in `## Addendum Log` and update `## Status`.

### Workstream B — Skill scaffolding (via meta-create-skill)

- [ ] Compose meta-create-skill handoff JSON; write to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.json`.
- [ ] Spawn Task subagent invoking `meta-create-skill`.
- [ ] Verify generated `SKILL.md` declares correct frontmatter and 8 subroutines.
- [ ] Verify `scripts/.gitkeep`, `kit/quickref.md` template-stub, `libraries/.gitkeep` (or equivalent), and 8 subroutine folders exist.
- [ ] Run `bun run skills:scan --json` → assert no errors.

### Workstream C — Skill-local libraries module

- [ ] Author `libraries/admin-bootstrap-operator-ds-core.ts` mirroring `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` shape.
- [ ] Define halt-code constants (SCREAMING_SNAKE_CASE per framework convention).
- [ ] Define `safeIsoTimestamp()` returning `new Date().toISOString().replace(/[:]/g, "-")` (colons-only-replaced; matches `dev-anonymize-dom` and `dev-cf-pages-deploy`).
- [ ] Define `haltWithRename(targetDir, lockPath, code, message, context): never`.
- [ ] Define `acquireLock(lockPath, maxAgeSeconds)`, `releaseLock(lockPath)`.
- [ ] Define `writeAtomic(path, content)` mirroring `dev-cf-domain-purchase/libraries/domain-purchase-core.ts:writeAtomic`.
- [ ] Import `canonicalJson` from `.claude/skills/design-pick-from-pool/scripts/canonical-json.mjs`. Verify import resolves at typecheck time.
- [ ] `bun run hooks:typecheck` → assert no errors.

### Workstream D — Operator persona

- [ ] Author `data/operator-persona.json` with the canonical content. WCAG-AAA-verify body-text combinations BEFORE committing the hex set.
- [ ] Author `data/operator-persona.schema.json` (strict mode, `_persona_schema_version: "1.0.0"`).
- [ ] Author test fixtures: valid persona, malformed persona, persona with `_persona_version` outside compatible range.
- [ ] `prep/load-operator-persona/` reads the JSON, validates against schema and version range, returns the parsed object.
- [ ] `prep/load-operator-persona/` accepts private `_persona_path` parameter for test harness only.

### Workstream E — Handoff composition

- [ ] `prep/compose-handoff/` reads upstream `design-create-design-system/SKILL.md` `inputs.required` at compose time; halts `UPSTREAM_INPUT_CONTRACT_DRIFT` on mismatch.
- [ ] Maps persona fields:
  - `output_path` ← `.claude/shared/design-systems/_operator/` (DIRECTLY, no staging path).
  - `business_name`, `business_type`, `brand_colors` ← persona.
  - `logo: "text logo"`.
  - `discovery_answers` ← `{ tone, accessibility_posture, density_preference, iconography_style, theme_mode: "both", typography_class: "system-fonts-operator-tooling" }`.
- [ ] Writes composed handoff to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.<safe-iso>.json`. Records timestamp in bootstrap log entry.

### Workstream F — Upstream spawn

- [ ] `connectors/spawn-design-skill/` spawns Task subagent invoking `design-create-design-system` with handoff path.
- [ ] Captures full structured response, stderr/stdout last 100 lines, exit status.
- [ ] On non-zero exit OR error keywords: invoke `haltWithRename(_operator/, lockPath, "DESIGN_SKILL_SPAWN_FAILED", "<exit-code> | <last-error-line> | full log at <path>")`.
- [ ] `haltWithRename` quarantines `_operator/` to `_operator.failed.<safe-iso>/`, releases lock, throws.

### Workstream G — Idempotency + validation

- [ ] `validation/idempotency-check/` parses `_operator/tokens.yaml` as YAML.
- [ ] Asserts top-level keys per the v1 structural contract.
- [ ] Asserts `_operator/design-system.md` exists and is non-empty.
- [ ] Returns `{ valid: bool, missing: [...], invalid: [...] }`.
- [ ] Used at exactly ONE point: post-lock in default mode. Force mode does not call it for short-circuit purposes (only for `_archived_was_valid` determination on existing `_operator/`).
- [ ] `validation/post-bootstrap/` calls `idempotency-check` against `_operator/`; asserts dual-palette presence; re-runs WCAG-AA via upstream's `libraries/wcag-contrast.md` if importable, else trusts upstream and skips re-check (documented).
- [ ] On post-bootstrap validation failure: `haltWithRename(_operator/, lockPath, "BOOTSTRAP_OUTPUT_INVALID", "<reason>")`.

### Workstream H — Concurrency lock

- [ ] `validation/preflight/` calls `acquireLock(.claude/shared/design-systems/_operator.bootstrap.lock, 600)` from libraries module.
- [ ] On existing-and-recent: halt `BOOTSTRAP_IN_PROGRESS_BY_OTHER_INVOCATION: <pid>`.
- [ ] On existing-and-stale: warn + take over.
- [ ] Lock release via `releaseLock` wired to phases/bootstrap finally-equivalent (success, halt, exception paths all release).
- [ ] Quickref documents manual lock-deletion procedure.

### Workstream I — Force mode

- [ ] Force-mode validate-existing-then-archive (three branches: valid → `.archived.`; invalid → `.invalid-archived.`; absent → skip). All renames use `safeIsoTimestamp`.
- [ ] On force-mode upstream success + post-bootstrap success: append `phase_log` entry with `force_mode: true` and `_archived_was_valid`; success return.
- [ ] On force-mode upstream failure with `_archived_was_valid: true`: atomic rename archive → `_operator/`; halt `FORCE_REBOOTSTRAP_ROLLED_BACK`.
- [ ] On force-mode upstream failure with `_archived_was_valid: false`: NO auto-restore; halt `FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS` (archive folders left for diagnosis).
- [ ] On force-mode upstream failure with `_archived_was_valid: null`: leave failed-output; halt `DESIGN_SKILL_SPAWN_FAILED`.
- [ ] Success return surfaces `archived_previous_to: <path>` and `rollback_command: { posix, powershell }`.

### Workstream J — Bootstrap audit log

- [ ] `finalize/write-bootstrap-log/` reads existing `.claude/shared/design-systems/_operator-bootstrap-log.json` if present.
- [ ] Top-level shape: `{ _schema_version: "1.0.0", _log_owner: "admin-bootstrap-operator-ds", _bootstrap_skill_version, _design_skill_compatible_versions, phase_log: [...] }`.
- [ ] Append `phase_log` entry with required fields per Scope spec (canonical persona seed via reused `canonicalJson` helper).
- [ ] Atomic write via `writeAtomic` (tmp file + rename).
- [ ] Default no-op path does NOT append a `phase_log` entry.

### Workstream K — Phase orchestration

- [ ] `phases/bootstrap/`:
  1. `validation/preflight/` (lock + version-compat).
  2. If not `--force`: `validation/idempotency-check/`. If valid: short-circuit; release lock; exit clean.
  3. If `--force`: validate-existing-then-archive; record `_archived_was_valid`.
  4. `prep/load-operator-persona/`.
  5. `prep/compose-handoff/`.
  6. `connectors/spawn-design-skill/` (writes directly into `_operator/`).
  7. `validation/post-bootstrap/`.
  8. `finalize/write-bootstrap-log/`.
  9. Lock release.
  10. Return structured object: `{ bootstrapped, output_path, design_skill_version, persona_seed, archived_previous_to?, rollback_command? }`.

### Workstream L — Acceptance harness

- [ ] Fixture: clean machine. Assert criteria 1, 8, 9, 10.
- [ ] Fixture: post-bootstrap state, default mode. Assert criterion 2 (no-op, zero writes including no log append) + criterion 3 (return shape).
- [ ] Fixture: post-bootstrap state, valid prior, `--force` + upstream success. Assert criterion 4.
- [ ] Fixture: post-bootstrap state, INVALID prior, `--force` + upstream success. Assert criterion 5.
- [ ] Fixture: post-bootstrap state, valid prior, `--force` + upstream failure. Assert criterion 6 (auto-restore).
- [ ] Fixture: post-bootstrap state, INVALID prior, `--force` + upstream failure. Assert criterion 7 (NO auto-restore).
- [ ] Fixture: malformed persona. Assert criterion 11.
- [ ] Fixture: persona with incompatible `_persona_version`. Assert criterion 12.
- [ ] Fixture: upstream version below compatible range. Assert criterion 13.
- [ ] Fixture: mock upstream returning non-zero. Assert criterion 14.
- [ ] Fixture: concurrent invocation with existing-recent lock. Assert criterion 16.
- [ ] Fixture: concurrent invocation with existing-stale lock. Assert criterion 17.
- [ ] Fixture: simulate Leaf 13's invocation sequence. Assert criterion 18.
- [ ] Fixture: invoke with private `_persona_path` test parameter. Assert criterion 19.

### Workstream M — Documentation

- [ ] `kit/quickref.md` covers all items in Deliverables item 7.
- [ ] Document the framework-install integration as a snippet, not a shipped script.
- [ ] Document the relationship to industry DS pool (orthogonal).

## Acceptance Criteria

1. First invocation on a clean machine produces `_operator/design-system.md` + `tokens.yaml` validating against the v1 structural contract.
2. Second invocation in default mode completes in under 2 seconds with zero new file writes (mtime check on `_operator/design-system.md`, `tokens.yaml`, AND sibling `_operator-bootstrap-log.json` confirms unchanged).
3. Second invocation returns `{ bootstrapped: false, reason: "deliverable already exists" }`.
4. `--force` mode with valid prior: archives existing to `_operator.archived.<safe-iso>/`, runs upstream directly into `_operator/`, new deliverable validates.
5. `--force` mode with INVALID prior: archives to `_operator.invalid-archived.<safe-iso>/`, then proceeds; on upstream success, new DS validates.
6. `--force` mode with valid prior + upstream failure: `haltWithRename` quarantines partial `_operator/` to `_operator.failed.<safe-iso>/`; auto-restore renames archive → `_operator/`; halts `FORCE_REBOOTSTRAP_ROLLED_BACK`.
7. `--force` mode with INVALID prior + upstream failure: `haltWithRename` quarantines partial output; does NOT auto-restore; halts `FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS`; both folders remain for diagnosis.
8. Output `tokens.yaml` declares both `semantic.colors.light` and `semantic.colors.dark` (via single-spawn `theme_mode: "both"`).
9. Output color combinations pass WCAG-AA on all foreground/background pairs.
10. Body-text color combinations pass WCAG-AAA per persona's accessibility posture.
11. Malformed `data/operator-persona.json` halts with `OPERATOR_PERSONA_MALFORMED`.
12. Persona with incompatible `_persona_version` halts with `OPERATOR_PERSONA_VERSION_DRIFT`.
13. Upstream skill version outside `_design_skill_compatible_versions` halts with `DESIGN_SKILL_VERSION_INCOMPATIBLE`.
14. Upstream skill failure halts via `haltWithRename` with `DESIGN_SKILL_SPAWN_FAILED: <exit-code> | <last-error-line> | full log at <path>` and renames `_operator/` to `_operator.failed.<safe-iso>/`.
15. Post-bootstrap validation failure halts via `haltWithRename` with `BOOTSTRAP_OUTPUT_INVALID: <reason>`.
16. Concurrent bootstrap invocations: the second invocation halts on existing-recent lock with `BOOTSTRAP_IN_PROGRESS_BY_OTHER_INVOCATION`. After the first completes, a third invocation sees the post-bootstrap state and short-circuits as no-op.
17. Stale lock (older than `bootstrap_lock_max_age_seconds: 600`) is taken over with a warning, not halted on.
18. Leaf 13's `prep/bootstrap-operator-ds/` invokes this skill via Task subagent and consumes the structured return on first run; second-run no-op completes in under 2 seconds.
19. Private `_persona_path` test-harness parameter is honored when used in tests + recorded in `phase_log` entry; no public CLI flag is exposed.
20. Default no-op path performs ZERO writes including no log append.
21. Bootstrap audit log is at sibling path `.claude/shared/design-systems/_operator-bootstrap-log.json` (NOT inside `_operator/`); shape `{ _schema_version: "1.0.0", _log_owner, _bootstrap_skill_version, _design_skill_compatible_versions, phase_log: [...] }`; each `phase_log` entry records canonical persona seed (via reused `canonicalJson` helper), `_palette_strategy`, `_typography_strategy`, `_archived_was_valid`.
22. Halt codes are SCREAMING_SNAKE_CASE per framework convention; verified by inspection of `libraries/admin-bootstrap-operator-ds-core.ts` exports against existing skill halt-code modules.

## Done Means

- New skill folder + `SKILL.md` (meta-skill-generated) + 8 subroutines (template-scaffolded, bodies enriched) + `libraries/admin-bootstrap-operator-ds-core.ts` + 3 schema/data files + kit committed.
- Typography unblock path resolved (path A locked-and-merged in upstream, OR user-approved fallback B.1 or B.2 recorded in `## Addendum Log` and reflected in `_typography_strategy` log field).
- Brand_colors palette WCAG-AAA-verified on body-text combinations and committed to `data/operator-persona.json`.
- NO additions to network config (framework-shared deliverable).
- NO new ledger states.
- Operator quickref documents all invocation paths + no-op semantics + `--force` direct-write + failure modes (using framework `haltWithRename` quarantine vocabulary) + recovery + security boundary + persona version bump procedure + lock primitive + framework-installer integration snippet + SLA-gated fallback paths.
- All 22 acceptance criteria pass via fixture invocations in CI.
- Cross-leaf coordination filed: Leaf 13 (locked skill name + structured-return shape); upstream `design-create-design-system` (typography mode + `theme_mode: "both"` runtime verification); Leaf 17 (orchestrator may pre-invoke at framework-install).
- Implementation log records each direct edit with rationale.
- Framework-alignment audit summary preserved in `## Addendum Log`: every reused primitive named with concrete file path; every dropped net-new pattern named with rationale.

## Addendum Log

- 2026-05-09: Independent planning positions written by both consultants.
- 2026-05-09: First rebuttal addendums written by both consultants.
- 2026-05-09: Second rebuttal addendums written by both consultants after explicit user-authorized deeper-debate round.
- 2026-05-09: Synthesis pass merged both positions plus all four addendums into `plan.md`. Single remaining real fork (typography path) resolved Merged: path A (upstream coordination) as locked default, with SLA-gated user escalation to fallback B.1 or B.2.
- 2026-05-09: Issue prefix `P-synth -> I-draft` after user approval.
- 2026-05-09: **Framework-alignment audit pass at I-draft.** User flagged concern about plan introducing patterns that would mess up framework complexity and mental model. Audit identified four net-new patterns + one helper duplication concern; all corrected:
  - **Audit log shape**: `{ entries: [...] }` envelope dropped; replaced with framework's existing `{ _schema_version, ...flat_fields, phase_log: [...] }` convention from `purchase-log.schema.json` and `deploy-log.schema.json`.
  - **Audit log location**: moved from `_operator/_bootstrap-log.json` to sibling path `.claude/shared/design-systems/_operator-bootstrap-log.json` so the deliverable folder contains only DS contract files.
  - **Directory-level staging-promote**: dropped (`_operator.staging.<iso>/` + atomic-rename promote was net-new in framework). Replaced with direct-write to `_operator/` plus on-failure `haltWithRename` quarantine to `_operator.failed.<iso>/` (mirrors `dev-cf-domain-purchase/libraries/domain-purchase-core.ts:haltWithRename` pattern).
  - **Sentinel marker file** (`_operator.MANUAL_RECOVERY_REQUIRED.<iso>.txt`): dropped. No framework precedent. Removed because dropping the staging layer eliminates the rename-double-failure corner case the marker was protecting.
  - **Canonical-JSON helper**: reuse `canonicalJson` from `.claude/skills/design-pick-from-pool/scripts/canonical-json.mjs` instead of introducing a third helper variant. Hash records only the canonical form (raw file hash already dropped at SR5).
  - **Subroutine count**: 9 → 8 (removed `finalize/promote-staging`).
  - **Skill-local libraries module**: `libraries/admin-bootstrap-operator-ds-core.ts` mirrors the framework's per-skill duplication-not-sharing pattern (verified `.claude/skills/_shared/subroutines/` contains only prose subroutines, not TypeScript primitives).
  - Halt codes, schema version strings, ISO timestamp format, quarantine folder naming, lock-file primitive: all already aligned with framework convention; no changes needed.
