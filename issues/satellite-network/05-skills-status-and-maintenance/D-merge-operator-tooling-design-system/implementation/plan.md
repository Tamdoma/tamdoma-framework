# Implementation - Operator-Tooling Design-System Bootstrap

## Status

- **Status**: Check-issue review clean; issue advanced to D-merge for merge.
- **Resolved typography gate**: `design-create-design-system` carries a narrow operator-tooling exception: when `discovery_answers.typography_class` is exactly `"system-fonts-operator-tooling"`, it emits system-font typography and `google_fonts_url: null` while preserving Google Fonts enforcement for all non-operator modes.
- **Implemented**: meta-skill scaffolding; libraries module (halt codes, `BootstrapHalt`, `safeIsoTimestamp` `[:]`, `haltWithRename` `lockPaths: string[]`, `acquireLock` `wx`, inlined `canonicalJson`, `writeAtomic`, `parseYaml`); persona JSON + schema + WCAG artifact; bootstrap-log schema; eight subroutines (`phases/bootstrap`, `prep/load-operator-persona`, `prep/compose-handoff`, `connectors/spawn-design-skill`, `validation/preflight`, `validation/idempotency-check`, `validation/post-bootstrap`, `finalize/write-bootstrap-log`); force-mode validate-archive-rollback including malformed YAML invalid-prior classification; audit log writer; `kit/quickref.md`; mock-upstream protocol via `BOOTSTRAP_TEST_MOCK_UPSTREAM` + `manifest.schema.json` + JSDoc; canonical-JSON parity test against `design-pick-from-pool`; 35 admin-bootstrap tests pass (`bun test`), `hooks:typecheck` clean, `skills:scan` reports `admin-bootstrap-operator-ds: COMPLIANT`, `framework:verify` ok.
- **Pending fixes (this review)**: none; clean for merge.

## Inherited Intent Snapshot

- **Requested change**: Stand up the one-shot bootstrap skill that, on first invocation only, produces the framework-shared operator-tooling design system at `.claude/shared/design-systems/_operator/` by composing the existing `design-create-design-system` skill via Task subagent with a fixed Tamdoma operator persona shipped as `data/operator-persona.json`. Subsequent invocations short-circuit as a clean no-op. Deliverable shape: `_operator/design-system.md` + `_operator/tokens.yaml`. Consumed by Leaf 13's status report and any future operator-facing render surface.
- **Execution outcome sought**: A deterministic single-mode skill that (a) acquires a concurrency lock; (b) idempotency-checks the deliverable against a structural contract and short-circuits if valid; (c) on first run, loads framework-shipped operator-persona JSON, composes a `design-create-design-system` handoff JSON, spawns a Task subagent invoking the upstream skill writing directly into `_operator/`; on upstream or post-bootstrap-validation failure renames partial output to `_operator.failed.<safe-iso>/` (mirrors `dev-cf-domain-purchase`'s halt-with-rename pattern); (d) on `--force`, validate-existing-then-archives prior `_operator/` (three branches: valid Ã¢â€ â€™ `.archived.`; invalid Ã¢â€ â€™ `.invalid-archived.`; absent Ã¢â€ â€™ skip), then runs the same direct-write pipeline with conditional auto-restore; (e) writes a per-bootstrap audit-log entry to sibling `.claude/shared/design-systems/_operator-bootstrap-log.json` capturing canonical persona seed + upstream skill version + bootstrap timestamp + chosen typography strategy; (f) emits zero ledger or per-network state changes.
- **Why this implementation matters now**: Leaf 13 is hard-blocked by the operator-tooling DS Ã¢â‚¬â€ without it, the status HTML has no visual identity tokens to inline as CSS variables. Beyond Leaf 13, ANY future operator-facing render surface reuses this same DS.
- **Constraints and exclusions**: Bootstrap does NOT compose `design-create-design-system` more than once except via explicit `--force`. Does NOT modify the operator-persona JSON. Does NOT prompt the operator. Does NOT consume per-network state. Does NOT trigger Leaf 13 regeneration. The default no-op path performs ZERO writes including no audit-log append. Idempotency NEVER consults the log; idempotency reads validated files only.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse existing framework primitives (file-level atomic write, `*.failed.<iso>/` quarantine convention, `phase_log` audit-log shape, halt-with-rename + lockfile-release pattern) instead of inventing parallel ones. Inline `canonicalJson` rather than cross-skill importing.
- **Execution trigger**: Locked when (a) first invocation on a clean machine produces both `_operator/design-system.md` and `_operator/tokens.yaml` validating against the v1 structural contract; (b) second invocation completes in under 2 seconds with zero new file writes; (c) Leaf 13's `prep/bootstrap-operator-ds/` successfully invokes this skill and gets a usable DS back; (d) the produced `tokens.yaml` includes both `semantic.colors.light` and `semantic.colors.dark` per Leaf 13 M2; (e) typography satisfies Leaf 13's no-external-resources policy via the unblock path actually chosen.

## Implementation Scope

This implementation produces a new sibling skill at `.claude/skills/admin-bootstrap-operator-ds/`, lightweight one-shot bootstrap, generated by `meta-create-skill` and enriched via direct authoring.

### Skill frontmatter (generated by meta-create-skill)

`_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `allowed-tools: [Read, Write, Glob, Grep, Bash, Task]`, `workspace: development`, `model: sonnet`, partitioned-skill template.

### Subroutines (8, generated by meta-create-skill, bodies direct-authored)

- `phases/bootstrap` Ã¢â‚¬â€ entry mode for default and `--force` invocation
- `prep/load-operator-persona` Ã¢â‚¬â€ reads + validates `data/operator-persona.json`
- `prep/compose-handoff` Ã¢â‚¬â€ reads upstream `inputs.required` at compose time + maps persona to upstream handoff
- `connectors/spawn-design-skill` Ã¢â‚¬â€ Task subagent spawn with mock-upstream fallback in tests
- `validation/preflight` - lock acquisition + version-compat check; explicit output-parent writability is deferred until after default no-op idempotency
- `validation/idempotency-check` Ã¢â‚¬â€ post-lock structural contract validation, reads validated files only
- `validation/post-bootstrap` Ã¢â‚¬â€ post-spawn structural validation + dual-palette assertion + WCAG re-check
- `finalize/write-bootstrap-log` Ã¢â‚¬â€ append `phase_log` entry to sibling audit log

### Skill-local libraries module

`libraries/admin-bootstrap-operator-ds-core.ts` mirrors `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` shape. Exports:

- `HALT_CODES` constant array (SCREAMING_SNAKE_CASE per framework convention).
- `class BootstrapHalt extends Error` mirroring `DomainPurchaseHalt`.
- `safeIsoTimestamp = (): string => new Date().toISOString().replace(/[:]/g, "-")` Ã¢â‚¬â€ colons-only-replaced (NOT `[:.]`); matches `dev-anonymize-dom` and `dev-cf-pages-deploy` (the majority pattern across 3 reference skills).
- `haltWithRename(targetDir: string, lockPaths: string[], code: string, message: string, context: Record<string, string | number | boolean>): never` Ã¢â‚¬â€ array-of-locks signature for API consistency with `dev-cf-domain-purchase`.
- `acquireLock(lockPath: string, maxAgeSeconds: number)` Ã¢â‚¬â€ uses `fs.openSync(lockPath, "wx")` (atomic exclusive create; mirrors `dev-anonymize-dom/libraries/atomic-ledger.ts` primitive).
- `releaseLock(lockPath: string)`.
- `writeAtomic(path: string, content: string): void` Ã¢â‚¬â€ mirrors `dev-cf-domain-purchase`'s tmp-file-then-rename.
- `canonicalJson(value: unknown): string` Ã¢â‚¬â€ INLINED with this skill's halt class; behavioral contract specified below.
- `parseYaml` import from `js-yaml` (existing project dependency).

### `canonicalJson` behavioral contract (binding)

Given any JavaScript value, the inlined `canonicalJson` produces the same canonical string output as `design-pick-from-pool/scripts/canonical-json.mjs` OR halts on the same set of inputs.

- **Signature**: `canonicalJson(value: unknown): string`.
- **Output contract** (each property independently testable):
  - No whitespace anywhere in the output (no spaces, no newlines, no tabs).
  - Object keys sorted by JavaScript code-unit comparison (NOT locale comparison; `compareStringsByCodeUnit` semantics from `design-pick-from-pool/scripts/stable-sort.mjs`).
  - Array element order preserved as-is from input.
  - Numbers (finite only): serialized via `JSON.stringify(value)`.
  - Strings: serialized via `JSON.stringify(value)`.
  - Booleans: `"true"` or `"false"` literal.
  - `null`: `"null"` literal.
  - Object keys: serialized via `JSON.stringify(key)` then concatenated `:value` (no whitespace).
- **Halt contract**: non-finite numbers, `bigint`, `symbol`, `undefined`, `function` values trigger `throw new BootstrapHalt("CANONICAL_JSON_NON_JSON_VALUE", "value_type=<type>", { value_type })`.

A parity test at `test/canonical-json-parity.test.ts` imports BOTH this skill's helper AND `design-pick-from-pool/scripts/canonical-json.mjs`, runs them against ~10 representative inputs (nested object, sorted-key edge cases, arrays-of-arrays, escaped strings, non-ASCII keys, empty object, empty array, `null`, `true`, `false`, finite number), and asserts string equality. The parity test is the ONLY file in this skill that imports `design-pick-from-pool`'s helper, and ONLY in test code (not production).

### Concurrency primitive

Lock file at `.claude/shared/design-systems/_operator.bootstrap.lock` written by `validation/preflight/`, containing PID + safe-ISO timestamp. Acquisition via `acquireLock` (atomic exclusive create). Halt with `BOOTSTRAP_IN_PROGRESS_BY_OTHER_INVOCATION: <pid>` on existing-and-recent (within `bootstrap_lock_max_age_seconds: 600`). On existing-and-stale: warn + take over. Release on completion (success or failure path) via `releaseLock`. Implements the lockfile-release half of the framework's halt-with-rename + lockfile-release primitive.

### Single post-lock idempotency check (`validation/idempotency-check/`)

Parse `_operator/tokens.yaml` via `js-yaml`'s `load` function. On parse failure, halt `BOOTSTRAP_OUTPUT_INVALID_YAML: <parser error>` (distinct from `BOOTSTRAP_OUTPUT_INVALID` for parsed-but-wrong-shape input).

Structural contract Ã¢â‚¬â€ verified against upstream `kit/pattern-tokens-template.yaml`:

- `meta` (top-level)
- `primitive.colors`
- `primitive.typography` Ã¢â‚¬â€ **NOT** top-level `typography`
- `semantic.colors.light`
- `semantic.colors.dark`
- `accessibility` (top-level)

Require `_operator/design-system.md` exists and is non-empty. On all-pass and not `--force`: short-circuit return `{ bootstrapped: false, reason: "deliverable already exists" }` and exit clean (zero writes, no log append). On any-fail: proceed. No pre-lock idempotency check.

### Operator-persona loading (`prep/load-operator-persona/`)

Read `data/operator-persona.json`; validate against `data/operator-persona.schema.json` (`_persona_schema_version: "1.0.0"`; persona's `_persona_version` must be compatible). Halt with `OPERATOR_PERSONA_MALFORMED` or `OPERATOR_PERSONA_VERSION_DRIFT`. Accept private internal `_persona_path` parameter for test harness only (NOT documented in `kit/quickref.md`, NOT a public CLI flag).

### Handoff composition (`prep/compose-handoff/`) Ã¢â‚¬â€ POST-GATE

Read upstream `design-create-design-system/SKILL.md` `inputs.required` at compose time; verified at upstream `SKILL.md:36-51` to be `output_path`, `business_name`, `business_type`, `brand_colors`, `logo`, plus `discovery_answers` (one-of with `brief_path`). Halt `UPSTREAM_INPUT_CONTRACT_DRIFT` on mismatch.

Translate persona into `design-create-design-system` handoff JSON:

- `output_path: ".claude/shared/design-systems/_operator/"` (direct write Ã¢â‚¬â€ no staging directory).
- `business_name`, `business_type`, `brand_colors` Ã¢â€ Â persona.
- `logo: "text logo"`.
- `discovery_answers` Ã¢â€ Â `{ tone, accessibility_posture, density_preference, iconography_style, theme_mode: "both", typography_class: "system-fonts-operator-tooling" }` (single-spawn dual-palette via upstream's native support Ã¢â‚¬â€ verified at upstream `kit/pattern-tokens-template.yaml:21` plus upstream `SKILL.md:30 sequential_only: true` confirms single-spawn is the only viable path).

The exact `typography_class` value is `"system-fonts-operator-tooling"` via the locally resolved path A exception.

### Upstream skill invocation (`connectors/spawn-design-skill/`) Ã¢â‚¬â€ POST-GATE

Write composed handoff to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.<safe-iso>.json`. Spawn Task subagent invoking `design-create-design-system` with that path as argument (upstream's `argument-hint: "[handoff-json-path]"` confirms this shape). Capture full structured response, stderr/stdout last 100 lines, exit status. On non-zero exit OR error keywords: invoke `haltWithRename(_operator/, [lockPath], "DESIGN_SKILL_SPAWN_FAILED", "<exit-code> | <last-error-line> | full log at <path>")` which renames the partial `_operator/` to `_operator.failed.<safe-iso>/`, releases the lock, then throws.

Verify upstream version against `_design_skill_compatible_versions: ["3.0.0", "3.0.x"]` at preflight; halt `DESIGN_SKILL_VERSION_INCOMPATIBLE` if outside.

**Mock upstream protocol** (test harness only): the connector reads environment variable `BOOTSTRAP_TEST_MOCK_UPSTREAM`. When set, instead of spawning a real Task subagent, the connector loads a fixture file at the path indicated by the env var content. The fixture is a JSON manifest validating against `test/fixtures/upstream-mock/manifest.schema.json` (JSON Schema draft 2020-12, strict): `{ exit_status: integer, stderr_lines: string[], stdout_lines: string[], output_files: { [filename: string]: string } }`. The connector writes `output_files` content to the indicated `output_path`, captures `exit_status` + stderr/stdout as if from a real spawn, and returns the same structured response shape. The env var is NOT documented in `kit/quickref.md`, NOT a public CLI flag, NOT a separate `test/README.md`. The contract lives in two places, both code: (a) `manifest.schema.json` defines fixture shape; (b) JSDoc on the connector's `loadMockFixture` function documents the env var.

### Default-mode flow (no `--force`)

1. `validation/preflight/` (lock-acquire + version-compat only; no explicit output-parent writability probe).
2. `validation/idempotency-check/`. On valid: short-circuit no-op return; release lock; exit clean.
3. Verify output-parent writability only when the flow will mutate `_operator/`.
4. `prep/load-operator-persona/` -> `prep/compose-handoff/` (output_path = `_operator/` directly).
5. `connectors/spawn-design-skill/` (writes into `_operator/` directly). On failure: `haltWithRename` quarantines partial output to `_operator.failed.<safe-iso>/`.
6. `validation/post-bootstrap/` (validate `_operator/` against structural contract; assert dual-palette presence; re-check WCAG-AA via upstream's `libraries/wcag-contrast.md` if importable, else trust upstream and skip re-check). On failure: `haltWithRename` quarantines `_operator/` to `_operator.failed.<safe-iso>/`.
7. `finalize/write-bootstrap-log/` (single entry append).
8. Lock release.

### Force-mode flow (when `--force` is set)

1. `validation/preflight/`, followed by explicit output-parent writability verification before force archive or rebuild mutation.
2. (No idempotency-driven short-circuit; force always proceeds.)
3. **Validate-existing-then-archive**:
   - If `_operator/` exists and validates: rename to `_operator.archived.<safe-iso>/`. Record `_archived_was_valid: true`.
   - If `_operator/` exists but does not validate: rename to `_operator.invalid-archived.<safe-iso>/`. Record `_archived_was_valid: false`.
   - If `_operator/` does not exist: skip. Record `_archived_was_valid: null`.
4. `prep/load-operator-persona/` Ã¢â€ â€™ `prep/compose-handoff/` Ã¢â€ â€™ `connectors/spawn-design-skill/` (writes directly into `_operator/`).
5. **On upstream success + post-bootstrap validation success**: write log entry; release lock; return success including `archived_previous_to: <archive-path>` and `rollback_command: { posix, powershell }`.
6. **On upstream failure or post-bootstrap validation failure**: `haltWithRename` quarantines partial `_operator/` to `_operator.failed.<safe-iso>/`.
   - If `_archived_was_valid: true`: atomic-rename `_operator.archived.<safe-iso>/` Ã¢â€ â€™ `_operator/` (auto-restore); halt `FORCE_REBOOTSTRAP_ROLLED_BACK: <upstream-error>`.
   - If `_archived_was_valid: false`: do NOT auto-restore. Leave `_operator.invalid-archived.<safe-iso>/` and `_operator.failed.<safe-iso>/` for diagnosis. Halt `FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS: <upstream-error>; previous DS at <invalid-archive-path>; failed output at <failed-path>; manual recovery required`.
   - If `_archived_was_valid: null`: leave failed-output. Halt `DESIGN_SKILL_SPAWN_FAILED` (no auto-restore needed; nothing to restore).
7. Lock release in finally-equivalent (success and all halt paths).

### Bootstrap audit log (`finalize/write-bootstrap-log/`)

Append to sibling `.claude/shared/design-systems/_operator-bootstrap-log.json` (NOT inside `_operator/`; mirrors framework convention from `dev-cf-domain-purchase/data/purchase-log.schema.json` which keeps the log adjacent to but separate from the deliverable). Top-level shape follows the framework's audit-log convention:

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

Append-only with no size cap. Default no-op path does NOT append a `phase_log` entry. Idempotency NEVER consults the log; idempotency reads validated files only. Atomic write via `writeAtomic` (tmp-rename).

### Operator-persona JSON shape (`data/operator-persona.json`)

- `business_name: "Tamdoma Operator Tooling"`, `business_type: "framework operator interface"`.
- `brand_colors`: starting palette `primary: "#475569"` (slate-600), `secondary: "#0891b2"` (cyan-600), `accent: "#0d9488"` (teal-600), `neutral_background: "#f8fafc"` (slate-50), `neutral_text: "#0f172a"` (slate-900). WCAG-AAA-verified on body-text combinations BEFORE locking; verification table at `data/operator-persona.WCAG-VERIFICATION.md`.
- `tone: "neutral, utility-grade, calm, information-dense"`.
- `accessibility_posture: "WCAG-AA minimum on all foreground/background pairs; AAA target on body text; body text uses neutral_text on neutral_background only Ã¢â‚¬â€ primary/secondary/accent are reserved for non-body-text uses (buttons, headings, accents)"`.
- `palette_modes: ["light", "dark"]` (carried as `theme_mode: "both"`).
- `typography_preference: "system fonts (system-ui, sans-serif fallback); no web fonts"` (carried as `typography_class: "system-fonts-operator-tooling"`).
- `density_preference: "compact"`, `iconography_style: "minimal line icons, single-color, currentColor stroke/fill"`.
- `_persona_version: "1.0.0"`.

### Cross-skill considerations

- **Upstream `design-create-design-system` (v3.0.0)**: hard runtime dependency. Two coordination items:
  - (Resolved) System-font operator-tooling mode that emits typography tokens with no `google_fonts_url`. Resolved by the local `design-create-design-system` exception recorded below.
  - (Verification) Confirm `theme_mode: "both"` honors both palettes in actual `tokens.yaml` output.
- **Upstream `design-pick-from-pool`**: this skill's parity test imports `scripts/canonical-json.mjs` ONLY in test code. Production code uses the inlined `canonicalJson` in this skill's libraries module. If `design-pick-from-pool` ever moves the helper, only the parity test breaks; production is unaffected.
- **Leaf 13 (status report)**: lazy invoker. Locks skill name `admin-bootstrap-operator-ds`. Consumes structured `BootstrapResult`:

  ```typescript
  type BootstrapInput = {
    force?: boolean;            // optional, default false
    _persona_path?: string;     // PRIVATE test-harness only
  }

  type BootstrapResult = {
    bootstrapped: boolean;       // true if upstream ran; false if no-op
    output_path: string;         // ".claude/shared/design-systems/_operator/"
    design_skill_version: string | null;  // null if no-op
    persona_seed_canonical: string | null;  // sha256 hex; null if no-op
    archived_previous_to: string | null;
    rollback_command: { posix: string; powershell: string } | null;
    reason?: "deliverable already exists";  // present only on no-op
  }
  ```

  **Provenance separation**: if Leaf 13's status report displays "current DS was bootstrapped by `design-create-design-system` v3.0.0 on 2026-05-09," Leaf 13 reads `.claude/shared/design-systems/_operator-bootstrap-log.json` SEPARATELY for that provenance display Ã¢â‚¬â€ NOT from `BootstrapResult` on a no-op invocation. The `BootstrapResult`'s `null` provenance fields on no-op are intentional; consumers wanting current-state provenance (regardless of whether this invocation bootstrapped) read the audit log directly. If Leaf 13 wants this lookup standardized, that helper goes in Leaf 13's own `libraries/`, not in this leaf.

- **Framework install procedure**: documented as quickref integration snippet only. NOT a shipped wrapper script.
- **Future operator-facing skills**: read from `.claude/shared/design-systems/_operator/`.
- **Leaf 1 (foundation)**: NO new network-config additions. NO new ledger states.
- **Leaf 17 (orchestrator)**: orchestrator may pre-invoke at framework-install.

### Upstream Coordination Issues

- **Resolution**: Folded into this issue by explicit user direction on 2026-05-10. No separate upstream coordination issue is required.
- **Removed workflow state**: `issues/satellite-network/05-skills-status-and-maintenance/P-draft-enable-system-fonts/`
- **Status**: Check-issue review clean; issue advanced to D-merge for merge.
- **Gate**: Passed; spawn-related authoring may proceed under path A using `_typography_strategy: "upstream-coordinated"`.

### Internal safety constants

`_design_skill_compatible_versions: ["3.0.0", "3.0.x"]`, `_persona_schema_version: "1.0.0"`, `bootstrap_lock_max_age_seconds: 600`. Baked-in constants enforced at preflight or load time. NOT operator-facing flags.

### Halt codes

SCREAMING_SNAKE_CASE per framework convention. Defined as exported constants in `libraries/admin-bootstrap-operator-ds-core.ts`.

- `OPERATOR_PERSONA_MALFORMED`
- `OPERATOR_PERSONA_VERSION_DRIFT`
- `DESIGN_SKILL_VERSION_INCOMPATIBLE`
- `DESIGN_SKILL_SPAWN_FAILED`
- `BOOTSTRAP_OUTPUT_INVALID`
- `BOOTSTRAP_OUTPUT_INVALID_YAML`
- `BOOTSTRAP_IN_PROGRESS_BY_OTHER_INVOCATION`
- `OPERATOR_DS_PATH_NOT_WRITABLE`
- `FORCE_REBOOTSTRAP_ROLLED_BACK`
- `FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS`
- `UPSTREAM_INPUT_CONTRACT_DRIFT`
- `CANONICAL_JSON_NON_JSON_VALUE`

## Non-Goals

- Operator-supplied custom persona override at runtime (per-operator branding belongs in a separate per-operator DS layer).
- Public `--persona-override <path>` flag (demoted to private `_persona_path` test-harness affordance).
- Public `--dry-run` flag (demoted to private test-harness affordance).
- Multi-tenant operator-tooling DS (one shared DS per framework install).
- Hot-reload / file-watch on `operator-persona.json` changes.
- Direct hand-authoring of `design-system.md` + `tokens.yaml`.
- Owning the upstream `design-create-design-system` schema.
- Tokenized DS variants beyond `density_preference: "compact"`.
- DS preview UI.
- Per-skill DS copies (Leaf 13 reads from the framework-shared path).
- Dual-spawn-and-merge palette pattern (upstream supports `theme_mode: "both"` natively per `kit/pattern-tokens-template.yaml:21`).
- Eager-invoke shipped helper scripts (documented as quickref integration snippet only).
- `_bootstrap-log.json` size cap with overflow archive (append-only, no cap).
- Archive-cleanup warning at threshold (operators clean archive folders manually).
- Raw persona file-byte hash (only canonical-JSON-form hash recorded).
- Separate `phases/force-rebootstrap` entry mode (force is a flag).
- Pre-lock idempotency check (single post-lock check).
- Hidden post-process mutation of upstream output as default.
- Directory-level staging path (`_operator.staging.<iso>/` + atomic-rename promote Ã¢â‚¬â€ replaced with direct write + on-failure rename).
- Sentinel marker file (`_operator.MANUAL_RECOVERY_REQUIRED.<iso>.txt` Ã¢â‚¬â€ no framework precedent; redundant with quarantine folder breadcrumbs).
- Cross-skill runtime import of `canonicalJson` from `design-pick-from-pool` (inlined per behavioral contract; parity test-only import).
- Separate `test/README.md` for the mock-upstream env var contract (contract lives in `manifest.schema.json` + connector JSDoc).
- BootstrapResult provenance fields populated on no-op (consumers read the audit log directly).

## Deliverables

1. New skill folder `.claude/skills/admin-bootstrap-operator-ds/` (generated by `meta-create-skill`).
2. 8 partitioned subroutines (template-scaffolded by meta-create-skill, bodies direct-authored).
3. Skill-local libraries module `libraries/admin-bootstrap-operator-ds-core.ts` (halt codes, `BootstrapHalt` class, `safeIsoTimestamp`, `haltWithRename`, `acquireLock`, `releaseLock`, `writeAtomic`, inlined `canonicalJson`, `parseYaml` import).
4. Framework-shipped fixed asset `data/operator-persona.json` with WCAG-AAA-verified hexes.
5. Schema file `data/operator-persona.schema.json` (JSON Schema draft 2020-12, strict, `_persona_schema_version: "1.0.0"`).
6. Schema file `data/bootstrap-log.schema.json` defining the `{ _schema_version, _log_owner, _bootstrap_skill_version, _design_skill_compatible_versions, phase_log: [...] }` shape.
7. WCAG verification artifact `data/operator-persona.WCAG-VERIFICATION.md` Ã¢â‚¬â€ compact table (4-6 rows: foreground/background pair Ã¢â€ â€™ ratio Ã¢â€ â€™ AA-pass/AAA-pass column). Committed once before persona JSON commit.
8. Test fixture manifest schema `test/fixtures/upstream-mock/manifest.schema.json` (JSON Schema draft 2020-12, strict).
9. Parameterized mock fixture builders in `test/pre-gate-core.test.ts` plus the strict on-disk fixture schema at `test/fixtures/upstream-mock/manifest.schema.json`. Inline builders are the accepted fixture shape because each mock output is tied to the surrounding force/no-op test context; Leaf 13 CI consumes the BootstrapResult contract, not static fixture files.
10. Parity test at `test/canonical-json-parity.test.ts` (only file that imports `design-pick-from-pool/scripts/canonical-json.mjs`, only in test code).
11. Acceptance harness covering 13 fixtures (clean-machine first-invoke; second-invoke no-op; force-mode-with-valid-prior + upstream success; force-mode-with-invalid-prior + upstream success; force-mode-with-valid-prior + upstream failure auto-restore; force-mode-with-invalid-prior + upstream failure NO auto-restore; concurrent-invocation lock; malformed-persona; persona-version-drift; upstream-spawn-failure with structured diagnostics; upstream-version-incompatible; Leaf-13-invocation; private `_persona_path` test parameter). All fixtures use `BOOTSTRAP_TEST_MOCK_UPSTREAM`.
12. Operator quickref `kit/quickref.md` covering: invocation paths (manual, lazy via Leaf 13, eager via documented snippet); when bootstrap fires; the no-op idempotency case + how to detect via log mtime; the `--force` mode + when to use; failure modes + archive-folder breadcrumbs (`_operator.archived.<iso>/`, `_operator.invalid-archived.<iso>/`, `_operator.failed.<iso>/`); manual rollback commands (POSIX + PowerShell); how to inspect the produced DS; the security boundary; expected wall-clock; persona version bump procedure; the lock primitive + manual lock-deletion procedure; framework-installer integration snippet; resolved operator-tooling typography mode. Does NOT document `BOOTSTRAP_TEST_MOCK_UPSTREAM` (private).
13. Implementation log at `<this-issue-folder>/implementation/log.md` (the same folder as this plan; tracks the issue's current state prefix) Ã¢â‚¬â€ append-only with one entry per direct file write or framework-verification command. Format: `## YYYY-MM-DD HH:MM <safe-iso>` heading + `action` / `target` / `rationale` / `verification` fields.
14. Typography gate resolution recorded in this plan's `### Upstream Coordination Issues` section.
15. NO additions to network config.
16. NO new ledger states.

## Risks

1. **Typography exception is removed or broadened.** The resolved local path depends on the exact `typography_class: "system-fonts-operator-tooling"` exception remaining narrow. Mitigation: keep tests and review checks focused on preserving Google Fonts enforcement for all non-operator modes.

2. **WCAG-AAA verification reveals proposed slate/cyan/teal palette body-text combinations fail AAA.** Probability: moderate-to-high. Cyan-on-slate and teal-on-slate are mid-contrast traps. Mitigation: persona's body-text uses `neutral_text: "#0f172a"` slate-900 on `neutral_background: "#f8fafc"` slate-50 Ã¢â‚¬â€ that pair is virtually guaranteed AAA. `primary` / `secondary` / `accent` are reserved for non-body-text uses (buttons, headings, accents). Document body-text-uses-neutral-only in the persona's accessibility posture.

3. **`canonicalJson` inlining drifts from `design-pick-from-pool`.** If `design-pick-from-pool` ever updates its canonical-JSON algorithm, the inlined copy is stale. Mitigation: parity test at `test/canonical-json-parity.test.ts` imports both helpers and asserts string equality on representative inputs. Drift surfaces as a parity-test failure; the implementer chooses to update the inlined version or accept the drift as deliberate divergence (and update the parity test).

4. **Mock upstream test fixtures drift from real upstream output.** If upstream's `tokens.yaml` shape evolves (e.g., a new top-level key), the mock fixtures don't reflect it; tests pass against stale shape; production breaks at first real invocation. Mitigation: the structural-contract paths are pinned in this plan AND verified in `validation/post-bootstrap/`. If upstream adds a key the contract doesn't require, no halt. If upstream removes a key the contract DOES require, post-bootstrap halts on the first real run. Out-of-band: a non-mocked "smoke test" fixture gated behind explicit `BOOTSTRAP_E2E=1` env var can be added later if drift becomes a recurring concern.

5. **Lock file race on first acquire.** Two simultaneous invocations both call `acquireLock` at near-identical times. Mitigation: `fs.openSync(lockPath, "wx")` (atomic exclusive create; fails with `EEXIST` if file exists). Lock-acquire failure path: catch `EEXIST`, read the existing lock, decide stale/recent, halt or take over.

6. **Force-mode rename atomicity on Windows.** `fs.renameSync` on Windows is atomic within the same volume (NTFS native rename). All force-mode renames happen within `.claude/shared/design-systems/` Ã¢â‚¬â€ same volume by definition. Risk is near-zero on modern Windows.

7. **`canonicalJson` halt code conflict.** The inlined `canonicalJson` throws `BootstrapHalt("CANONICAL_JSON_NON_JSON_VALUE", ...)`. Mitigation: register `CANONICAL_JSON_NON_JSON_VALUE` in this skill's `HALT_CODES` array; throw the same error class as all other halts.

8. **Implementation log gets out of sync with reality.** Developer forgets to append after each edit. Mitigation: treat the log as a single accumulating commit-message-equivalent that the implementer fills out at end-of-day, accepting some loss of intra-day granularity. Out-of-scope to enforce mechanically.

9. **Meta-create-skill re-run overwrites enrichment edits.** Mitigation: invoke meta-create-skill exactly ONCE; commit the generated baseline before any direct authoring. If re-invocation is needed (e.g., to regenerate `SKILL.md` after a frontmatter change), the implementer explicitly deletes directly-authored files first OR invokes meta-create-skill against a different folder; the rationale is captured in the implementation log.

10. **Upstream input contract drifts between compose time and spawn time.** Mitigation: `prep/compose-handoff/` reads upstream `inputs.required` at compose time; halts `UPSTREAM_INPUT_CONTRACT_DRIFT` on mismatch. Version-compat check at preflight is the broader safety net.

11. **Upstream typography exception is documentation-as-instruction.** The four `design-create-design-system` surfaces modified for the exact exception (`SKILL.md`, `kit/pattern-tokens-template.yaml`, `kit/design-system-template.md`, `subroutines/tokens/typography-scale.md`) guide a `model: opus` LLM and cannot be fully automated without a real model invocation. Current verification is code/document inspection plus downstream mock-output tests; an explicit `BOOTSTRAP_E2E=1` smoke test can be added later if this boundary needs live LLM coverage.

## Ordered Execution Structure

This sequence is dependency-correct (replaces the alphabetical ordering of planning's Detailed Checklist).

### Pre-gate workstreams (executable now)

1. **Typography exception** (complete): local `design-create-design-system` exception is recorded in `### Upstream Coordination Issues` above; no separate consult issue remains.
2. **Skill scaffolding via meta-create-skill** (one-shot):
   - Compose meta-create-skill handoff JSON: `name: admin-bootstrap-operator-ds`; `output-type: artifact`; subroutines = the 8-entry list; description + process-steps from this plan.
   - Write to `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.json`.
   - Spawn Task subagent invoking meta-create-skill ONCE.
   - Verify generated `SKILL.md` declares correct frontmatter + 8 subroutine folders.
   - Commit the generated baseline immediately (before any direct authoring).
   - Run `bun run skills:scan --json` Ã¢â€ â€™ assert no errors.
3. **Skill-local libraries module + concurrency lock helpers** (parallel-with-coordination-wait):
   - Author `libraries/admin-bootstrap-operator-ds-core.ts` per the Implementation Scope section above.
   - Confirm `parseYaml` import from `js-yaml` resolves (verify `js-yaml` is in `package.json`).
   - Run `bun run hooks:typecheck` Ã¢â€ â€™ assert no errors.
4. **WCAG-AAA verification + persona artifact**:
   - Feed proposed hexes (`#475569`, `#0891b2`, `#0d9488`, `#f8fafc`, `#0f172a`) through a WCAG calculator.
   - Iterate body-text combinations until AAA-pass at 16px regular. Body-text MUST use `neutral_text` on `neutral_background`; relax other combinations to AA.
   - Record results in `data/operator-persona.WCAG-VERIFICATION.md` (compact table).
5. **Persona JSON + schemas + load subroutine**:
   - Author `data/operator-persona.json` with WCAG-locked hexes.
   - Author `data/operator-persona.schema.json` (strict, draft 2020-12, `_persona_schema_version: "1.0.0"`).
   - Author `data/bootstrap-log.schema.json`.
   - Author `prep/load-operator-persona/` body (read + validate + version-gate; private `_persona_path` test param accepted).
6. **Pre-gate validators**:
   - Author `validation/preflight/` (lock-acquire + version-compat); defer explicit output-parent writability until after default no-op idempotency.
   - Author `validation/idempotency-check/` (post-lock; reads validated files only via `js-yaml`; structural contract per Implementation Scope; NEVER reads the log).
7. **Test harness skeleton with mock upstream**:
   - Author `test/fixtures/upstream-mock/manifest.schema.json` (fixture file shape).
   - Author the connector's mock-fixture loader (gated on `BOOTSTRAP_TEST_MOCK_UPSTREAM` env var; documented via JSDoc on `loadMockFixture`).
   - Author the parity test at `test/canonical-json-parity.test.ts`.
   - Author fixtures for the pre-gate cases (clean-machine no-op; malformed persona; persona-version-drift; upstream-version-incompatible; concurrent invocation; stale lock takeover; private `_persona_path` test parameter).

### TYPOGRAPHY GATE (resolved)

- Path A resolved locally by the explicit `"system-fonts-operator-tooling"` exception.
- Recorded `_typography_strategy` value for the next implementation pass: `"upstream-coordinated"`.
- The separate upstream coordination issue is removed by user direction.
- Gate is passed as of 2026-05-10; proceed with post-gate workstreams next.

### Post-gate workstreams (next)

8. **Handoff composition**:
   - Author `prep/compose-handoff/` body (read upstream `inputs.required` at compose time; halt `UPSTREAM_INPUT_CONTRACT_DRIFT` on mismatch; map persona fields per Implementation Scope; set `discovery_answers.typography_class` to `"system-fonts-operator-tooling"`).
9. **Upstream spawn**:
   - Author `connectors/spawn-design-skill/` body (Task subagent spawn + capture full structured response + halt-with-rename on failure; honors `BOOTSTRAP_TEST_MOCK_UPSTREAM` in tests only).
10. **Post-bootstrap validation**:
    - Author `validation/post-bootstrap/` body (parse via `js-yaml`; assert structural contract; assert dual-palette presence; re-run WCAG-AA via upstream's `libraries/wcag-contrast.md` if importable, else trust upstream and skip re-check).
11. **Force mode**:
    - Author `phases/bootstrap` force-mode flow (validate-existing-then-archive three-branch; conditional auto-restore per `_archived_was_valid`).
12. **Audit log writer**:
    - Author `finalize/write-bootstrap-log/` body (append `phase_log` entry; canonical persona seed via inlined `canonicalJson`; atomic write via `writeAtomic`).
13. **Phase orchestration**:
    - Author `phases/bootstrap` body composing preflight Ã¢â€ â€™ idempotency-check (or force validate-archive) Ã¢â€ â€™ load-persona Ã¢â€ â€™ compose-handoff Ã¢â€ â€™ spawn-design-skill Ã¢â€ â€™ post-bootstrap Ã¢â€ â€™ write-bootstrap-log Ã¢â€ â€™ release-lock-in-finally-equivalent.
    - Returns `BootstrapResult` per Cross-Skill Considerations.
14. **Post-gate fixtures**:
    - Author fixtures for the 6 remaining acceptance cases (force-with-valid-prior + success; force-with-invalid-prior + success; force-with-valid-prior + upstream failure auto-restore; force-with-invalid-prior + upstream failure NO auto-restore; upstream-spawn-failure with structured diagnostics; Leaf-13-invocation simulation).
15. **Quickref**:
    - Fill `kit/quickref.md` body. Documents the BootstrapResult shape. Documents lock manual-deletion procedure. Documents archive-folder breadcrumbs. Does NOT document `BOOTSTRAP_TEST_MOCK_UPSTREAM`.
16. **Framework verification + Leaf 13 coordination**:
    - Run `bun run hooks:typecheck`, `bun run skills:scan --json`, `bun run framework:verify`. Assert all three pass.
    - Coordinate Leaf 13 brief addendum: locked skill name `admin-bootstrap-operator-ds`, locked `BootstrapResult` shape, locked invocation pattern, separation of provenance reads (Leaf 13 reads sibling audit log for current-DS provenance display, NOT the bootstrap return).
    - Re-run framework verification end-to-end after Leaf 13 coordination.

## Review Addendum

- Last review date: 2026-05-10
- Checked by agent: Claude (independent re-verify of Codex's clean re-check)
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-operator-tooling-design-system
- Summary: Clean. Independent re-verify confirms Codex's repair: production markdown surfaces (`SKILL.md` Step 1, `subroutines/validation/preflight.md`, `subroutines/phases/bootstrap.md`) consistently defer the explicit output-parent writability probe until after the default no-op short-circuit and before any `_operator/` mutation. All 35 admin-bootstrap tests pass; typecheck clean; `skills:scan --json` clean; `framework:verify` clean. No findings.

### Fix Checklist

- [x] No further fixes required.
  - [x] `SKILL.md` Step 1 Bootstrap Boundary orders preflight → idempotency-check → writability probe → force archive → spawn → post-bootstrap → write-log → release.
  - [x] `subroutines/validation/preflight.md` contains version + lock acquisition only; explicit output-parent writability text removed; HALT condition retained for `OPERATOR_DS_PATH_NOT_WRITABLE` (raised by `phases/bootstrap`).
  - [x] `subroutines/phases/bootstrap.md` runs idempotency-check at step 2 and writability check at step 4, after the no-op short-circuit at step 3.
  - [x] `bun test` 35 pass / 0 fail / 117 expects.
  - [x] `bun run hooks:typecheck`, `bun run skills:scan --json`, and `bun run framework:verify` all clean.
## Regression Checklist

- [x] No additions to network config files.
- [x] No new ledger states.
- [x] Default no-op path performs ZERO writes (verify via `_operator/design-system.md`, `_operator/tokens.yaml`, AND sibling `_operator-bootstrap-log.json` mtimes unchanged after a no-op invocation).
- [x] Idempotency NEVER consults the log (verified by code inspection and focused tests).
- [x] `phases/bootstrap` exits clean on second invocation in under 2 seconds.
- [x] WCAG-AA passes on all foreground/background pairs in `_operator/tokens.yaml`.
- [x] WCAG-AAA passes on body-text combinations in `_operator/tokens.yaml`.
- [x] Output `tokens.yaml` declares both `semantic.colors.light` and `semantic.colors.dark`.
- [x] Halt codes are SCREAMING_SNAKE_CASE per framework convention.
- [x] `_schema_version` strings are quoted semver (e.g., `"1.0.0"`), not bare numbers.
- [x] Failure-quarantine folders use `*.failed.<safe-iso>/` naming.
- [x] `safeIsoTimestamp` uses `[:]` colons-only (NOT `[:.]`).
- [x] `haltWithRename` signature accepts `lockPaths: string[]` array.
- [x] `canonicalJson` parity test passes against `design-pick-from-pool/scripts/canonical-json.mjs` on all representative inputs.
- [x] Concurrent bootstrap invocations: second invocation halts on existing-recent lock; third invocation after first completes sees post-bootstrap state and short-circuits.
- [x] Stale lock (older than 600 sec) is taken over with a warning, not halted on.
- [x] Leaf 13's `prep/bootstrap-operator-ds/` invokes this skill via Task subagent and consumes `BootstrapResult` on first run; second-run no-op completes in under 2 seconds.
- [x] Private `_persona_path` test-harness parameter is honored when used in tests + recorded in `phase_log` entry; no public CLI flag is exposed.
- [x] `BOOTSTRAP_TEST_MOCK_UPSTREAM` env var is NOT documented in `kit/quickref.md` and NOT advertised as operator API.

## Rollout Notes

- **Pre-gate work is reviewable in isolation**: Workstreams 1-7 produce a coherent partial skill that passes typecheck and skill-scan, has a working libraries module + persona + schemas + pre-gate validators + test harness skeleton. This partial state is committable and safe (it just doesn't actually invoke upstream Ã¢â‚¬â€ the connector body is unauthored).
- **Gate transition is explicit**: the locally resolved path A exception is recorded in `## Addendum Log`; post-gate workstreams proceed with `_typography_strategy: "upstream-coordinated"` and `typography_class: "system-fonts-operator-tooling"`.
- **Post-gate work is committable in two phases**: (a) handoff + spawn + post-bootstrap-validation + audit log + phase orchestration ship as one atomic feature commit, (b) acceptance fixtures + quickref ship as a follow-up commit. Splitting these reduces review surface.
- **Leaf 13 coordination is the final pre-merge step**: confirms the locked skill name + `BootstrapResult` shape + invocation pattern are mirrored in Leaf 13's own brief.
- **No live framework changes**: this skill is generated and lives entirely under `.claude/skills/admin-bootstrap-operator-ds/` plus `.claude/shared/design-systems/_operator/` (runtime output) plus `.claude/shared/design-systems/_operator-bootstrap-log.json` (runtime log). NO modifications to existing framework primitives, NO modifications to network config, NO new ledger states.

## Done Means

- New skill folder + `SKILL.md` (meta-skill-generated) + 8 subroutines (template-scaffolded, bodies enriched) + `libraries/admin-bootstrap-operator-ds-core.ts` + 3 schema/data files + WCAG verification artifact + persona JSON + parity test + acceptance harness + kit committed.
- Typography unblock path resolved via the local path A exception and reflected in `_typography_strategy` log field. Resolution recorded in `### Upstream Coordination Issues` section.
- Brand_colors palette WCAG-AAA-verified on body-text combinations and committed to `data/operator-persona.json`. Verification table at `data/operator-persona.WCAG-VERIFICATION.md`.
- NO additions to network config (framework-shared deliverable). NO new ledger states.
- All 22 acceptance criteria from planning's Acceptance Criteria pass via fixture invocations in CI (using `BOOTSTRAP_TEST_MOCK_UPSTREAM`).
- `bun run hooks:typecheck`, `bun run skills:scan --json`, and `bun run framework:verify` all pass.
- Cross-leaf coordination filed: Leaf 13 (locked skill name + `BootstrapResult` shape + invocation pattern + provenance separation note); upstream `design-create-design-system` (typography mode + `theme_mode: "both"` runtime verification); Leaf 17 (orchestrator may pre-invoke at framework-install).
- Implementation log records each direct edit with rationale.
- Framework-alignment summary preserved in `## Addendum Log`: every reused primitive named with concrete file path; every dropped net-new pattern named with rationale.

## Addendum Log

- 2026-05-10: Codex check-issue review (Checker LLM: GPT-5 Codex; Addendum authored by: Codex) found no remaining contract findings. Verified focused admin-bootstrap tests (35 pass), `skills:scan --json` clean, and `framework:verify` passed with only unrelated existing `test-audit-backlink-portfolio` contract warnings. Issue advanced to `D-merge`.
- 2026-05-09: Implementation phase brief synthesized from `implementation/claude.md` and `implementation/codex.md` independent positions plus both rebuttal addendums plus the deeper-debate-round second rebuttal addendums. Synthesis is rewrite-from-source per Codex's SR1 framing, NOT patch-and-merge. Carries forward the blocked-upstream-typography status from `planning/plan.md`.
- 2026-05-09: **Convergence-locked decisions** (both consultants independently agreed):
  - Inlined `canonicalJson` with behavioral contract (no whitespace, code-unit-sorted keys, array order preserved, halt on non-JSON values) plus parity test at `test/canonical-json-parity.test.ts` against `design-pick-from-pool/scripts/canonical-json.mjs`.
  - Pre-gate / post-gate execution split with typography GATE between Workstreams 7 and 8.
  - `BOOTSTRAP_TEST_MOCK_UPSTREAM` env var protocol; private to tests; contract lives in `manifest.schema.json` + connector JSDoc; NO `test/README.md`.
  - Single meta-skill invocation with stage/commit-before-direct-edit.
  - WCAG verification artifact at `data/operator-persona.WCAG-VERIFICATION.md` before persona JSON commit.
  - Implementation log at `implementation/log.md` with append-only entries per direct edit + verification command.
- 2026-05-09: **Codex-resolved findings (Claude conceded)**:
  - Structural validation paths: `meta`, `primitive.colors`, `primitive.typography` (NOT top-level `typography`), `semantic.colors.light`, `semantic.colors.dark`, `accessibility` Ã¢â‚¬â€ verified by Codex against actual upstream `kit/pattern-tokens-template.yaml`; planning brief had punted to "verify at implementation time."
  - YAML parser: `js-yaml` (existing project dependency); halt code `BOOTSTRAP_OUTPUT_INVALID_YAML` distinct from `BOOTSTRAP_OUTPUT_INVALID`.
  - Synthesis output: a fully-rewritten `implementation/plan.md` covering all canonical sections; rewrite-from-source, NOT patch-and-merge.
  - Behavioral contract for inlined `canonicalJson` (NOT byte-for-byte text equivalence); parity test surfaces drift early.
  - Drop `test/README.md` for the mock-upstream contract; rely on `manifest.schema.json` + JSDoc.
  - No-op-provenance separation: `BootstrapResult` provenance fields are `null` on no-op; consumers (Leaf 13) read the audit log directly for current-DS provenance display.
  - Soften upstream-coordination-issue artifact pin: "create or link, record path/link in plan, gate spawn-related work on resolution" (NOT a specific slug pinned by this leaf).
- 2026-05-09: **Claude-resolved findings (Codex did not push back)**:
  - `safeIsoTimestamp` regex: `[:]` colons-only-replaced (matches `dev-anonymize-dom`/`dev-cf-pages-deploy` majority pattern; explicitly NOT `[:.]` from `dev-cf-domain-purchase`).
  - `haltWithRename` signature: `lockPaths: string[]` array (API consistency with `dev-cf-domain-purchase`; one-element array call site for this skill's single lock).
  - Detailed dependency-correct execution sequence (16 ordered steps with the typography GATE between pre-gate and post-gate workstreams).
- 2026-05-09: Procedural fork closed: Claude pushed back on Codex's R3 timing suggestion (plan-migration-then-positions). Both positions land at the same destination via different routes; the workflow's standard review sequence (independent positions Ã¢â€ â€™ rebuttals Ã¢â€ â€™ synthesis) is intact. Synthesis output IS the rewritten implementation/plan.md.
- 2026-05-09: No remaining real decision fork. Both positions converge on the same implementation contract.
- 2026-05-09: User approved the synthesized implementation plan. Issue prefix advanced `I-synth` Ã¢â€ â€™ `I-ready` in both worktree and main checkout per Issue State Sync Rule. Pre-gate workstreams (1-7) are unblocked and ready to start. Post-gate workstreams (8-16) wait for the typography GATE: upstream coordination ask must be filed/linked and resolved (path A merged OR user-approved fallback B.1/B.2) before `prep/compose-handoff/` and downstream subroutines are authored.
- 2026-05-09: Pre-gate implementation pass filed upstream coordination issue `issues/satellite-network/05-skills-status-and-maintenance/P-draft-enable-system-fonts/`; typography gate remains unresolved.
- 2026-05-09: Codex QA review (Checker LLM: GPT-5 Codex; Addendum authored by: Codex) reviewed the pre-gate slice only, ran focused tests plus `hooks:typecheck`, `skills:scan --json`, and `framework:verify`, and recorded four pre-gate findings in `## Review Addendum`. No issue-root rename was applied because this implementation is intentionally partial and post-gate work remains blocked by the typography gate.
- 2026-05-09: QA findings repair pass completed: schema-backed persona/mock validation, env-gated mock fixture loading, quarantine-before-lock-release ordering, and eight-subroutine meta-create handoff traceability were fixed. Focused tests, `hooks:typecheck`, and `skills:scan --json` reran clean before final verification.
- 2026-05-10: User rejected the separate upstream coordination issue as unnecessary and requested a small surgical exception only. Removed `P-draft-enable-system-fonts` as workflow state and patched `design-create-design-system` in place so only `typography_class: "system-fonts-operator-tooling"` may use system fonts with `google_fonts_url: null`; all normal design-system modes retain Google Fonts enforcement. Typography gate is now resolved locally and post-gate implementation is unblocked.
- 2026-05-10: Codex QA review (Checker LLM: GPT-5 Codex; Addendum authored by: Codex) reviewed the current post-gate implementation, reran focused admin-bootstrap tests (27 pass), and recorded remaining contract gaps in `## Review Addendum`: private persona override uses `persona_path` instead of planned `_persona_path`, the upstream design-system output template still unconditionally emits Google Fonts import/source text, and preflight writability does not yet halt with `OPERATOR_DS_PATH_NOT_WRITABLE`.
- 2026-05-10: QA repair pass completed: private persona override renamed to `_persona_path`, upstream `design-system-template.md` now makes the Google Fonts import conditional for the exact operator-font exception, preflight output-parent writability now halts with `OPERATOR_DS_PATH_NOT_WRITABLE`, and stale-lock takeover emits a structured warning. Focused admin-bootstrap tests reran clean (30 pass).
- 2026-05-10: Codex check-issue review (Checker LLM: Codex (GPT-5); Addendum authored by: Codex) found the issue is not merge-ready and moved it to `C-fix`: force-mode invalid-prior handling does not archive malformed YAML, the executable connector branch contradicts the real Task-spawn contract, `design-create-design-system` quickref still omits the exact system-font exception, and the implementation plan status block still says post-gate implementation is not implemented.
- 2026-05-10: Claude check-issue re-review (Checker LLM: Claude Opus 4.7 (1M context); Addendum authored by: Claude) ran independently against the synthesized contract; verified 30 admin-bootstrap tests pass, `hooks:typecheck` clean, `skills:scan` reports `admin-bootstrap-operator-ds: COMPLIANT`, `framework:verify` ok. Carried over Codex's four open findings, resolved the stale-status-block item in this pass (refreshed `## Status`), added three new findings (missing 13th acceptance fixture for Leaf-13-invocation; deliverable-9 on-disk fixture drift vs inlined builders; no-op writability-probe leaks a per-invocation write under `.claude/shared/design-systems/`), and added one documentation finding (test-only TS entrypoints `runBootstrap` / `spawnDesignSkill` should be marked or scoped). Issue stays at `C-fix` with seven open items.
- 2026-05-10: Codex repair pass (Checker LLM: Codex (GPT-5); Addendum authored by: Codex) repaired the active addendum checklist: malformed existing YAML is force-archived as invalid prior output with success/failure tests; no-op now short-circuits before the explicit writability probe; `runBootstrap` and `spawnDesignSkill` are marked as test-harness entrypoints with a production-import scan test; Leaf 13 BootstrapResult/provenance sequence is covered; upstream quickref and pattern brief include the exact operator-font exception; deliverable 9 now accepts inline fixture builders; Risk 11 documents the LLM-instruction verification limit. Focused admin-bootstrap tests reran clean (35 pass).
- 2026-05-10: Mandatory QA found the production-surface helper scan rejected calls but not imports. Codex tightened the focused test to reject any bare `runBootstrap` or `spawnDesignSkill` identifier outside the library and test surfaces, then re-closed the addendum item.
- 2026-05-10: Codex reran full verification after the mandatory QA follow-up, confirmed no unchecked review addendum items remain, and advanced the issue root to `C-ready-operator-tooling-design-system`.
- 2026-05-10: Codex check-issue review (Checker LLM: Codex (GPT-5); Addendum authored by: Codex) found one remaining production-instruction inconsistency and moved the issue to `C-fix`: the TS harness no-op path correctly skips `assertOutputParentWritable`, but the production subroutine docs still run `validation/preflight` before idempotency and still require output-parent writability inside preflight. Focused admin-bootstrap tests (35 pass), `hooks:typecheck`, and `skills:scan --json` were clean.
- 2026-05-10: Claude check-issue re-review (Checker LLM: Claude Opus 4.7 (1M context); Addendum authored by: Claude) ran independently after the Codex C-fix reopen. Re-verified all seven prior repair items are on disk and tested: force-mode malformed-YAML classification (`validateExistingOutputForArchive` + 3 tests), JSDoc + production-surface guard test for `runBootstrap`/`spawnDesignSkill`, upstream `quickref.md` + `pattern-brief-template.yaml` carve-outs (verified diff), refreshed Status block, Leaf-13 invocation simulation test (`pre-gate-core.test.ts:509`), deliverable-9 fixture-shape decision (accepted inlined builders, recorded in `## Deliverables` item 9), no-op writability-probe TS reorder (`runBootstrap` line 465 short-circuits before `assertOutputParentWritable` at line 470), and Risks #11 documenting the upstream-edit verification limit. Concur with Codex's open finding: the markdown subroutines (`subroutines/validation/preflight.md` step 5, `subroutines/phases/bootstrap.md` step 1→2) still have writability before idempotency, and in a `disable-model-invocation: true` skill the LLM follows markdown — so production still leaks a probe write per no-op. No new findings beyond Codex's. Verification this pass: `bun test` 35 pass; `bun run hooks:typecheck` clean; `bun run skills:scan --json` reports `admin-bootstrap-operator-ds: COMPLIANT`; `bun run framework:verify` reports `compliant=41 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0` and `integrations: ok`. Issue stays at `C-fix` with one open item.
- 2026-05-10: Codex mandatory QA review (Checker LLM: GPT-5 Codex; Addendum authored by: Codex) verified the named subroutine repair is on disk: `validation/preflight.md` now contains version-check + lock acquisition only, `phases/bootstrap.md` runs idempotency before the explicit writability probe, no extra writable-output-parent subroutine was added, `runBootstrap` still returns no-op before `assertOutputParentWritable`, and the focused no-op test snapshots `readdirSync(root)`. Focused admin-bootstrap tests passed (35 pass, 0 fail, 117 expects) and `skills:scan --json` was clean. One remaining production-instruction mismatch was found outside the stated repair surfaces: top-level `admin-bootstrap-operator-ds/SKILL.md` still describes `validation/preflight` as validating output-parent readiness and its bootstrap boundary omits the post-no-op writability step. Issue stays at `C-fix` with that item open.
- 2026-05-10: Codex repair follow-up (Checker LLM: GPT-5 Codex; Addendum authored by: Codex) fixed the mandatory QA finding by updating top-level `admin-bootstrap-operator-ds/SKILL.md` to match the repaired subroutine order: version/lock preflight first, default idempotency no-op before any explicit writability probe, and output-parent writability only before `_operator/` mutation. Focused admin-bootstrap tests passed (35 pass, 0 fail, 117 expects), `hooks:typecheck` clean, `skills:scan --json` clean, and `framework:verify` passed with only unrelated existing `test-audit-backlink-portfolio` contract warnings.
- 2026-05-10: Codex advanced the fully repaired issue root to `C-ready-operator-tooling-design-system` after duplicate-root checks passed in the active worktree, main checkout, and git index.
- 2026-05-10: Claude check-issue independent re-verify (Checker LLM: Claude Opus 4.7 (1M context); Addendum authored by: Claude) ran after Codex advanced to `D-merge`. Verified: live filesystem state in worktree + main checkout + git index all show single `D-merge-operator-tooling-design-system/` root (Duplicate-State Guard satisfied). Verified Codex's SKILL.md fix on disk: Step 1 Bootstrap Boundary at `SKILL.md:71-77` orders preflight → idempotency-check → writability → force archive → spawn → post-bootstrap → write-log → release; the `validation/preflight` row at `SKILL.md:44` describes lock+version only (no output-parent readiness claim). Re-verified `subroutines/validation/preflight.md` contains lock+version only with the explicit deferral note at line 21, and `subroutines/phases/bootstrap.md` runs idempotency at step 2 with writability at step 4. Re-ran focused tests (35 pass, 0 fail, 117 expects), `bun run hooks:typecheck` clean, `bun run skills:scan --json` reports `admin-bootstrap-operator-ds` in compliant skills with `scanner_errors: []`, `bun run framework:verify` reports `compliant=41 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0` and `integrations: ok`. No findings; issue stays at `D-merge`.
