# Implementation Plan: Fix Root State Mode Drift

## Inherited Intent Snapshot

**Requested change.** Execute the planning brief's Option 1 decision: `/.spec/config.md` is the single authoritative source for `mode`; the root activation sentinel at `/.spec/orchestrator/state.md` does not carry `mode:`; the workspace runtime state at `/.spec/workspaces/<name>/orchestrator/state.md` carries a permanent derived `mode:` runtime cache. Add a PreToolUse Task-spawn drift detector with stable error codes (`MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD`, `MODE_DRIFT_WORKSPACE_VS_CONFIG`) and a one-shot migration helper integrated into `ensure-spec-exists.ts`.

**Execution outcome sought.** After `admin-project-init -> admin-activate-workspace <ws> -> admin-select-blueprint <bp>` runs cleanly on a fresh sandbox project, `/.spec/orchestrator/state.md` does not contain `mode:`, `/.spec/workspaces/<ws>/orchestrator/state.md` contains `mode: blueprint` matching `/.spec/config.md`, `/admin-project-status` and orchestrator session-resume both report Blueprint mode without any manual edit, and `bun run hooks:typecheck` plus `bun run framework:verify` both pass. A hand-rolled legacy `/.spec/orchestrator/state.md` carrying `mode: direct` is auto-healed by `ensureSpecExists()` on the next hook invocation without hard-failing the project; the drift detector hard-fails post-migration with the documented error code if the field is reintroduced.

**Why this implementation matters now.** The drift was observed live on a fresh project where `/.spec/config.md` and the workspace runtime both reported `mode: blueprint` while the root sentinel reported `mode: direct`, causing the orchestrator to mis-report active mode on resume. The fix is framework-owned end to end; no consumer-app workaround can close the gap. The implementation must land in a sequence that keeps every commit working against the existing hook surfaces.

**Constraints and exclusions.** No consumer-app fix. No phase enforcement change. No `current_phase_index` / `active_skill` / `revision` / `parallel_execution` / `workflow_state` semantics change. No checkpoint-gate change. No `specPath` routing change. No rename of `mode`. No `state.md` frontmatter refactor beyond what this fix mandates. No removal of workspace `mode:` (it stays as a permanent derived cache). No `active_agent` vs `active_skill` schema-field rename (out of scope per planning brief non-goals; the new workspace schema must carry over the existing field names verbatim).

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The merged plan reuses the existing PreToolUse enforcement engine for the drift detector, the existing `ensure-spec-exists.ts` entry point for migration, the existing `.claude/workflow/templates/` registry for the new workspace template, and the existing `validate-yaml-frontmatter.ts` `getSchemaForPath()` for schema routing.

**Execution trigger.** Begin implementation after this plan records a finalized synthesis (this commit) and the issue root advances to `I-ready-fix-root-state-drift` following user approval.

## Implementation Scope

The synthesized execution touches eight surfaces in dependency order, expressed as workstreams (not as a literal commit-count contract):

1. **Schema split with path-aware routing.** Split `.claude/schemas/state.schema.yaml` into `state-root.schema.yaml` (no `mode`) and `state-workspace.schema.yaml` (carries today's full `state.schema.yaml` body verbatim, including `required_fields: [mode, phase, active_agent, blocked, last_updated]`). Extend `.claude/hooks/validation/validate-yaml-frontmatter.ts` `getSchemaForPath()` with path-aware routing for `state.md` that runs BEFORE the basename `SCHEMA_MAP` lookup at line 51-56.
2. **Workspace runtime template added at the correct placement.** Create `.claude/workflow/templates/workspace-state-template.md` — outside `.spec-template/` to avoid the recursive `copyFolderSync` leak at `.claude/hooks/infrastructure/ensure-spec-exists.ts` line 94. The seeded body satisfies `state-workspace.schema.yaml` (all five required fields present, Direct-mode-safe defaults).
3. **`ensure-spec-exists.ts` repoint plus migration helper.** Point workspace seeding at the new template. Add `migrateLegacyRootMode()` that strips legacy root-sentinel `mode:` on first encounter and logs to `/.spec/learnings/corrections.md`. CRLF-tolerant. Idempotent on a clean root. Scoped to root sentinel only — never touches workspace state (workspace drift is surfaced by the detector, never silently healed).
4. **Wire migration into Task PreToolUse path.** Invoke `ensureSpecExists()` at the entry of `.claude/hooks/pretool/pretool-task.ts`, before the enforcement engine runs, mirroring the `index.ts` line 213 pattern. This ordering is non-negotiable: without it, a legacy project would hard-fail under `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` on the next Task spawn BEFORE migration could heal it, violating the no-hard-fail-on-legacy planning acceptance criterion.
5. **Root template loses `mode:`.** Strip line 4 (`mode: direct`) from `.claude/workflow/.spec-template/orchestrator/state.md`. Lands AFTER the schema split and AFTER the workspace template is in place, so no fresh-init validation-failure window opens.
6. **Drift detector validator and enforcement rule.** Create `.claude/hooks/validation/validate-mode-source.ts` (validator logic) and `.claude/hooks/infrastructure/enforcement/rules/mode-drift.ts` (rule registration with `id: 'mode-drift'`, `appliesTo: { tools: ['Task'], phase: 'pre' }`, default export shape matching `phase-sequence.ts`). Do NOT gate on `isTamdomaSkill(invocation)` — drift is a file-state contract, not a skill-identity contract. Add `'mode-drift': 25` to `RULE_PRIORITIES` in `.claude/hooks/infrastructure/enforcement/engine.ts` between `context-embed: 24` and the parallel-execution band at 30. Without this entry, the rule is silently rejected at load time by the `ALLOWED_RULE_IDS` allowlist at line 49.
7. **Init-lifecycle SKILL.md ownership declarations and `admin-project-status` disambiguation.** Add explicit `Owns / Does not write` blocks to `admin-project-init`, `admin-activate-workspace`, `admin-select-blueprint`. Update `admin-project-status` description and add a Process section naming the read order. Grep for the live runtime reader of `/admin-project-status` and update it if it bypasses the documented order.
8. **Docs, reference-index parity, and verification.** Update contract-establishing docs (`state-and-modes.md`, `startup.md`) — these may land earlier in the sequence because they name no new file paths. Update reference-binding docs (`reference-index.md`, `state-template.md`, the four init-lifecycle SKILL.md files) only after the referenced surfaces exist. Sweep vocabulary surfaces. Run `bun run hooks:typecheck`, `bun run framework:verify`, all new tests, and a manual end-to-end fresh-sandbox check against the three acceptance gates.

## Non-Goals

- Renaming `mode` to anything else (`workflow_state`, `runtime_mode`, etc.).
- Refactoring `state.md` frontmatter beyond removing `mode:` from the root sentinel and adding the workspace-state template body.
- Splitting `state.md` into multiple files per workspace.
- Changing how `admin-project-status` reports other fields (`phase`, `blueprint`, `active_skill`).
- Touching the workspace state `mode:` write path; `admin-select-blueprint` Step 5 already writes it correctly through `specPath('orchestrator', 'state.md')`.
- Building a parallel "startup validator" surface. Enforcement reuses the existing PreToolUse engine; migration reuses `ensure-spec-exists.ts`.
- Renaming `active_agent` to `active_skill` in `state-workspace.schema.yaml`. The new workspace schema is a verbatim copy of today's `state.schema.yaml` shape; the schema-field-name drift is out of scope for this fix.
- Removing workspace `mode:` from hook readers (`posttool-task.ts` line 113, `phase-actor.ts`, parallel-execution paths). Workspace `mode:` is the permanent Blueprint-mode discriminator; the readers stay.
- Reading the framework's six review lenses internally is fine; this brief does not stack them as visible transcripts.

## Deliverables

- `.claude/schemas/state-root.schema.yaml` — new file. Fields: `_schema_version`, `_created_with`, `last_updated` (nullable), `workspace` (nullable, pattern as today). No `mode`. No `phase`. No `active_skill`. Carries the `version: "1.0.0"` and `description` header verbatim from today's `state.schema.yaml`.
- `.claude/schemas/state-workspace.schema.yaml` — new file. Body identical to today's `.claude/schemas/state.schema.yaml`, including `required_fields: [mode, phase, active_agent, blocked, last_updated]`. The `active_agent` vs `active_skill` drift is preserved as-is.
- `.claude/schemas/state.schema.yaml` — deleted after callers are repointed.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `getSchemaForPath()` updated with path-aware routing for `state.md` BEFORE basename `SCHEMA_MAP` lookup. The `'state.md': 'state.schema.yaml'` entry at line 52 of `SCHEMA_MAP` removed.
- `.claude/workflow/templates/workspace-state-template.md` — new file. Placement under `.claude/workflow/templates/` alongside existing siblings, NOT under `.spec-template/`. Body satisfies `state-workspace.schema.yaml` at seed time.
- `.claude/workflow/.spec-template/orchestrator/state.md` — `mode: direct` line removed; everything else preserved.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` — workspace seeding repointed at `resolveInClaude('workflow', 'templates', 'workspace-state-template.md')`. New `migrateLegacyRootMode()` helper plus `appendCorrectionLog()` helper. `migrateLegacyRootMode()` invoked at the end of `ensureSpecExists()` before `return { created }`.
- `.claude/hooks/pretool/pretool-task.ts` — `ensureSpecExists()` invoked at the entry of the Task PreToolUse hook, before the enforcement engine. Mirrors `.claude/hooks/index.ts` line 213.
- `.claude/hooks/validation/validate-mode-source.ts` — new validator. Reads `/.spec/orchestrator/state.md`, `/.spec/workspaces/<active>/orchestrator/state.md`, and `/.spec/config.md`. Returns `ModeDriftResult` with stable error codes.
- `.claude/hooks/infrastructure/enforcement/rules/mode-drift.ts` — new rule. Default export, `id: 'mode-drift'`, `appliesTo: { tools: ['Task'], phase: 'pre' }`, no `isTamdomaSkill` gating.
- `.claude/hooks/infrastructure/enforcement/engine.ts` — `'mode-drift': 25` added to `RULE_PRIORITIES` table.
- `.claude/skills/admin-project-init/SKILL.md`, `.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/admin-select-blueprint/SKILL.md` — explicit `Owns / Does not write` declarations added.
- `.claude/skills/admin-project-status/SKILL.md` — description rewritten and Process section added naming read order.
- Live runtime reader of `/admin-project-status` updated if grep finds it bypassing the documented order.
- `.claude/workflow/orchestrator/state-and-modes.md` — new `## Source Of Truth` section.
- `.claude/workflow/orchestrator/startup.md` — line 25 wording tightened; adjacent prose swept.
- `.claude/workflow/templates/state-template.md` — root-state YAML example loses `mode:`; gains a labeled workspace-state sibling example.
- `.claude/docs/reference-index.md` — rows for the new validator, the two new schemas, and the new workspace template. Removed row for `state.schema.yaml`.
- `.claude/docs/concepts.md`, `framework-overview.md`, `llm-context.md`, `architecture.md` — swept for stale `mode` source-of-truth wording; updated where wrong, untouched where correct.
- `.claude/hooks/tests/test-validate-mode-source.ts` — new test file (clean fresh init, drifted legacy root, workspace vs config mismatch, workspace-active vs no-workspace, bootstrap state).
- `.claude/hooks/tests/test-migrate-mode-source.ts` — new test file (legacy migration, idempotency, no-op on freshly migrated root, CRLF fixture, field preservation across rewrite).
- One integration test that spawns the actual `pretool-task` hook against a fixture root with known drift and asserts on the block exit, to verify the rule is loaded by `engine.ts` and not silently rejected.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely for this fix:

- The drift detector reuses the existing PreToolUse enforcement engine. No new top-level hook surface.
- The migration reuses `ensure-spec-exists.ts`. No new top-level "startup validator" surface.
- The schema split reuses the existing `getSchemaForPath()` routing surface with a single path-aware rule added before basename lookup. No new schema-routing module.
- The workspace template reuses the existing `.claude/workflow/templates/` registry. No new template placement convention.
- The Task PreToolUse wiring reuses the existing `pretool-task.ts` entry point. No new entry-point pattern.

## Risks

The implementation must defend against ten observable failure modes. Each is paired with a concrete mitigation:

1. **`RULE_PRIORITIES` allowlist silent-skip (severity: high).** If `'mode-drift': 25` is not added to `RULE_PRIORITIES` in `engine.ts` (lines 23-46), the `ALLOWED_RULE_IDS = new Set(Object.keys(RULE_PRIORITIES))` allowlist at line 49 silently rejects the rule at load time. The validator unit tests pass; the rule never runs. **Mitigation:** the integration test in deliverables must spawn an actual `pretool-task` hook invocation against a fixture root with known drift and assert on the block exit — NOT call the validator function directly. Both consultants independently flagged this as the highest implementation risk.

2. **Migration ordering before drift detector (severity: high).** The Task PreToolUse path is `pretool-task.ts`, which does NOT call `ensureSpecExists()` today. `ensureSpecExists()` is only invoked from `.claude/hooks/index.ts` line 213, which short-circuits at lines 261-263 for non-Write/non-Edit tools. Without explicit wiring, the drift detector fires on a legacy root sentinel BEFORE migration can heal it, causing a hard-fail on legacy projects — exactly the failure mode the migration is supposed to prevent. **Mitigation:** Workstream 4 wires `ensureSpecExists()` into `pretool-task.ts` entry, mirroring the `index.ts` pattern. The integration test must include a legacy-root fixture and assert that Task spawn succeeds (migration runs, then drift detector sees a clean root and allows).

3. **Schema/template internal consistency (severity: high).** `state-workspace.schema.yaml` carries today's `required_fields: [mode, phase, active_agent, blocked, last_updated]`. The new workspace template at seed time must satisfy all five. A minimal workspace template body with only `_schema_version`, `_created_with`, `mode`, `last_updated`, `workspace:` would fail schema validation. **Mitigation:** the seeded workspace template body includes every required field with Direct-mode-safe defaults: `mode: direct`, `phase: null`, `active_agent: null`, `blocked: false`, `last_updated: null`. After `admin-select-blueprint` Step 5 fires, all fields receive their Blueprint-mode values via the existing full-overwrite write. Test coverage: a focused test must validate the freshly-seeded workspace state against `state-workspace.schema.yaml` and assert no validation errors.

4. **CRLF preservation in migration (severity: medium).** Windows-checked-out repos have CRLF line endings. A migration regex of `/^mode:\s*.+?\s*\n/m` strips through one LF; on a CRLF file, the trailing `\r` may remain as a stray byte. **Mitigation:** use `\r?\n` in the migration regex, or normalize the frontmatter through `normalizeNewlines` before the rewrite. Include a CRLF fixture in `test-migrate-mode-source.ts`.

5. **Workspace template `mode: direct` seed value in pre-blueprint window (severity: low if seeded correctly; high if seeded as `mode: blueprint`).** Between `admin-activate-workspace` and `admin-select-blueprint`, `/.spec/config.md` is still `mode: direct` (the default from `.claude/workflow/.spec-template/config.md`). The workspace template's seeded `mode:` must equal `direct` at that lifecycle moment, otherwise the drift detector hard-fails `MODE_DRIFT_WORKSPACE_VS_CONFIG` between activation and blueprint selection — a self-inflicted regression. **Mitigation:** seeded body is `mode: direct`. The drift detector compares workspace mode to config mode (parity check), not against a fixed expected value, so the seed naturally passes the check until `admin-select-blueprint` flips both surfaces to Blueprint mode atomically.

6. **`active_agent` vs `active_skill` schema-field-name drift (severity: low if planning non-goals are honored; high if the schema is "improved" during the split).** The current `state.schema.yaml` requires `active_agent` even though live templates use `active_skill`. This drift is unrelated to `mode` and is explicitly out of scope. **Mitigation:** `state-workspace.schema.yaml` is a verbatim copy of `state.schema.yaml`. The split does not refactor field names. A "while I'm at it" rename of `active_agent` to `active_skill` is forbidden by the planning brief's non-goals.

7. **Path-aware routing regex narrowness (severity: low).** The routing regex `\/\.spec\/workspaces\/[^/]+\/orchestrator\/state\.md$` accepts only the canonical path. Test fixtures via `os.tmpdir()` produce paths like `/tmp/.../some-test-root/.spec/workspaces/<ws>/orchestrator/state.md`, which still match because the regex is anchored on `\.spec\/workspaces\/` not on a leading slash. Windows backslashes are normalized via `replace(/\\/g, '/')` before the regex test. **Mitigation:** test fixtures in `test-validate-mode-source.ts` use `os.tmpdir()` paths and assert the routing works on both POSIX and Windows-normalized forms.

8. **Migration `corrections.md` format collision (severity: low).** `corrections.md` is shared with other framework auto-corrections. The migration's one-line format must not clash with existing log conventions. **Mitigation:** prefix every migration entry with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD |` so it is grep-distinguishable.

9. **Doc sweep over-reach (severity: low).** `concepts.md`, `framework-overview.md`, `llm-context.md`, `architecture.md` may carry vocabulary that is already correct (the planning brief notes the docs already align with Option 1). The sweep changes wording only where it is wrong, not "improves" correct prose. **Mitigation:** diff each doc before commit; verify each change closes a real Doc/Code Tension.

10. **`/admin-project-status` runtime reader unknown (severity: medium until grep concludes).** SKILL.md at `.claude/skills/admin-project-status/SKILL.md` is 21 lines (descriptor-only). The actual reader may live in orchestrator inline behavior. **Mitigation:** Workstream 7 includes the grep-then-verify step. If the reader is found to bypass the documented order, the SKILL.md prose alone is insufficient — the reader itself must change in the same workstream.

## Ordered Execution Structure

Eight workstreams in dependency order. Each must independently pass `bun run hooks:typecheck` and `bun run framework:verify` at its completion. The ordering is the contract; the commit-grouping is at the implementer's discretion (Codex's objection to a literal "six-commit" framing is accepted).

### Workstream 1 — Schema split with path-aware routing

Must land first. Path-aware routing in `getSchemaForPath()` must be in place before any template loses `mode:`, otherwise every freshly-bootstrapped consumer root would fail validation against the existing `state.schema.yaml` `required_fields` check.

1. Create `.claude/schemas/state-root.schema.yaml`:
   ```yaml
   name: state-root-schema
   version: "1.0.0"
   description: Validates root activation sentinel state.md frontmatter

   required_fields:
     - _schema_version
     - _created_with
     - last_updated

   fields:
     _schema_version:
       type: string
     _created_with:
       type: string
     last_updated:
       type: datetime
       format: "ISO8601"
       nullable: true
     workspace:
       type: string
       nullable: true
       pattern: "^[a-zA-Z0-9._-]+$|^null$"
   ```
   No `mode`. No `phase`. No `active_skill`. No `blocked`.

2. Create `.claude/schemas/state-workspace.schema.yaml` carrying the full current `.claude/schemas/state.schema.yaml` body verbatim (header lines 1-3, `required_fields` lines 5-10, all `fields:` block content through end of file). Preserve `active_agent` field name as-is — that drift is out of scope per planning non-goals.

3. Patch `.claude/hooks/validation/validate-yaml-frontmatter.ts` `getSchemaForPath()` (current lines 89-95). Path-aware routing runs BEFORE the basename `SCHEMA_MAP` lookup:
   ```typescript
   function getSchemaForPath(filePath: string): string | null {
     const filename = path.basename(filePath);
     const normalized = filePath.replace(/\\/g, '/');

     if (filename === 'state.md') {
       if (/\/\.spec\/workspaces\/[^/]+\/orchestrator\/state\.md$/.test(normalized)) {
         return 'state-workspace.schema.yaml';
       }
       if (/\/\.spec\/orchestrator\/state\.md$/.test(normalized)) {
         return 'state-root.schema.yaml';
       }
     }

     if (SCHEMA_MAP[filename]) {
       return SCHEMA_MAP[filename];
     }
     // ... existing blueprint matching unchanged
   }
   ```

4. Remove the `'state.md': 'state.schema.yaml'` entry from `SCHEMA_MAP` (line 52).

5. Grep the framework for `state.schema.yaml` references and re-point any caller at one of the two new schemas. Expected callers: only `validate-yaml-frontmatter.ts` (via `SCHEMA_MAP`); tests use the validator surface and inherit routing.

6. Delete `.claude/schemas/state.schema.yaml`.

7. Run `bun run hooks:typecheck` and `bun run framework:verify`. Both must pass. Existing root and workspace state files still carry `mode:` and the workspace schema requires it, so the world is still consistent.

### Workstream 2 — Workspace runtime template added at correct placement

Must land before `ensure-spec-exists.ts` is repointed.

1. Create `.claude/workflow/templates/workspace-state-template.md`:
   ```yaml
   ---
   _schema_version: "1.0.0"
   _created_with: "tamdoma-framework/1.0.0"
   mode: direct
   phase: null
   active_agent: null
   blocked: false
   last_updated: null
   ---

   # Workspace Runtime State

   ## Last Action

   Workspace activated.

   ## Next Action

   Awaiting blueprint selection.
   ```
   Every `required_fields` entry from `state-workspace.schema.yaml` is present. `mode: direct` is the correct seed value because seeding happens after `admin-activate-workspace` but before `admin-select-blueprint`, while `/.spec/config.md` is still `mode: direct`. `admin-select-blueprint` Step 5 overwrites this file with the full workspace shape including `mode: blueprint` once blueprint selection runs.

2. Verify placement is under `.claude/workflow/templates/`, alongside `state-template.md`, `handoff-template.md`, `skill-log-template.md`, `batch-manifest-template.yaml`. NOT under `.claude/workflow/.spec-template/`.

3. Run `bun run hooks:typecheck` and `bun run framework:verify`. No live code reads the new template yet; behavior unchanged.

### Workstream 3 — `ensure-spec-exists.ts` repoint plus migration helper

Migration must land in the same module as the repoint; both belong to `ensure-spec-exists.ts`.

1. Update `.claude/hooks/infrastructure/ensure-spec-exists.ts` line 105 to point workspace seeding at the new template:
   ```typescript
   const templateStatePath = resolveInClaude('workflow', 'templates', 'workspace-state-template.md');
   ```

2. Add `migrateLegacyRootMode()` helper to the same file. Sketch:
   ```typescript
   function migrateLegacyRootMode(): boolean {
     const rootStatePath = rootSpecPath('orchestrator', 'state.md');
     if (!fs.existsSync(rootStatePath)) return false;

     const raw = fs.readFileSync(rootStatePath, 'utf8');
     const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
     if (!fmMatch) return false;

     const modeMatch = fmMatch[1].match(/^mode:\s*(.+?)\s*$/m);
     if (!modeMatch) return false;

     const originalMode = modeMatch[1].trim();
     const newFrontmatter = fmMatch[1].replace(/^mode:\s*.+?\r?\n/m, '');
     const newContent = raw.replace(fmMatch[0], `---\r\n${newFrontmatter}\r\n---`);

     fs.writeFileSync(rootStatePath, newContent, 'utf8');
     appendCorrectionLog(
       `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD | stripped mode: ${originalMode} from /.spec/orchestrator/state.md`
     );
     return true;
   }

   function appendCorrectionLog(entry: string): void {
     const logPath = rootSpecPath('learnings', 'corrections.md');
     ensureDirExists(path.dirname(logPath));
     const line = `${new Date().toISOString()} | ${entry}\n`;
     fs.appendFileSync(logPath, line, 'utf8');
   }
   ```
   The regex uses `\r?\n` for CRLF tolerance. The rewrite normalizes the frontmatter delimiters to the platform's preferred line ending; the body below the frontmatter is preserved byte-for-byte. The migration is scoped to root sentinel only — never touches workspace state.

3. Invoke `migrateLegacyRootMode()` at the end of `ensureSpecExists()`, just before `return { created }`:
   ```typescript
   if (migrateLegacyRootMode()) {
     created = true;
     console.log('[hook] Migrated legacy root state: stripped mode:');
   }
   ```

4. Run `bun run hooks:typecheck` and `bun run framework:verify`. Pre-existing consumer roots still carry `mode:`; the migration fires if any test exercises it. Workspace seeding now comes from the new template which carries the full required field set; behavior preserved.

### Workstream 4 — Wire migration into Task PreToolUse path

This is the non-negotiable ordering step that closes the legacy-project hard-fail gap.

1. Read `.claude/hooks/pretool/pretool-task.ts` to identify its entry point (the function or top-level invocation that runs when the Task PreToolUse hook fires).

2. Invoke `ensureSpecExists()` at the very top of the entry point, before the enforcement engine is invoked. The call mirrors `.claude/hooks/index.ts` line 213's pattern:
   ```typescript
   import { ensureSpecExists } from '../infrastructure/ensure-spec-exists';
   // ... at hook entry, before enforcement engine:
   ensureSpecExists();
   ```

3. Verify ordering by tracing the call path: `pretool-task.ts` -> `ensureSpecExists()` -> `migrateLegacyRootMode()` (heals legacy root) -> enforcement engine runs -> `mode-drift` rule fires on the clean root (no drift detected, allow).

4. Run `bun run hooks:typecheck` and `bun run framework:verify`. Existing Task PreToolUse tests must continue to pass; `ensureSpecExists()` is idempotent on a clean root so the additional call is safe.

### Workstream 5 — Root template loses `mode:`

Lands only AFTER Workstreams 1-4 are in place.

1. Edit `.claude/workflow/.spec-template/orchestrator/state.md` to remove `mode: direct` (currently line 4). The new template body:
   ```yaml
   ---
   _schema_version: "1.0.0"
   _created_with: "tamdoma-framework/1.0.0"
   last_updated: null
   workspace:
   ---

   # Project State

   ## Last Action

   Project initialized.

   ## Next Action

   Ready for tasks.
   ```

2. Run `bun run hooks:typecheck` and `bun run framework:verify`. Fresh-init consumer projects now produce a root sentinel without `mode:` that validates against `state-root.schema.yaml`. Legacy consumer projects are healed by `migrateLegacyRootMode()` on the next hook invocation through either the Write/Edit or Task path.

### Workstream 6 — Drift detector validator and enforcement rule

1. Create `.claude/hooks/validation/validate-mode-source.ts`:
   ```typescript
   import * as fs from 'fs';
   import { rootSpecPath, specPath, activeWorkspace } from '../infrastructure/paths';
   import { normalizeNewlines } from '../infrastructure/frontmatter-utils';

   interface ModeDriftResult {
     allowed: boolean;
     code?: 'MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD' | 'MODE_DRIFT_WORKSPACE_VS_CONFIG';
     message: string;
   }

   function extractModeFromFrontmatter(content: string): string | null {
     const normalized = normalizeNewlines(content);
     const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---/);
     if (!fmMatch) return null;
     const modeMatch = fmMatch[1].match(/^mode:\s*(.+?)\s*$/m);
     return modeMatch ? modeMatch[1].trim() : null;
   }

   export function validateModeSource(): ModeDriftResult {
     const rootStatePath = rootSpecPath('orchestrator', 'state.md');
     const configPath = rootSpecPath('config.md');

     if (!fs.existsSync(rootStatePath) || !fs.existsSync(configPath)) {
       return { allowed: true, message: 'Bootstrap state - drift detector skipped' };
     }

     const rootContent = fs.readFileSync(rootStatePath, 'utf8');
     const rootMode = extractModeFromFrontmatter(rootContent);
     if (rootMode !== null) {
       return {
         allowed: false,
         code: 'MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD',
         message:
           `Root sentinel /.spec/orchestrator/state.md carries legacy mode: ${rootMode}. ` +
           `The root sentinel must not declare mode:. The authoritative source of truth is /.spec/config.md. ` +
           `Run any framework operation to trigger automatic migration via ensure-spec-exists.ts.`
       };
     }

     const workspace = activeWorkspace();
     if (!workspace) {
       return { allowed: true, message: 'No active workspace - parity check skipped' };
     }

     const workspaceStatePath = specPath('orchestrator', 'state.md');
     if (!fs.existsSync(workspaceStatePath)) {
       return { allowed: true, message: 'Workspace state not yet seeded' };
     }

     const workspaceMode = extractModeFromFrontmatter(fs.readFileSync(workspaceStatePath, 'utf8'));
     const configMode = extractModeFromFrontmatter(fs.readFileSync(configPath, 'utf8'));

     if (workspaceMode !== null && configMode !== null && workspaceMode !== configMode) {
       return {
         allowed: false,
         code: 'MODE_DRIFT_WORKSPACE_VS_CONFIG',
         message:
           `Workspace mode mismatch: /.spec/workspaces/${workspace}/orchestrator/state.md has mode: ${workspaceMode} ` +
           `but /.spec/config.md has mode: ${configMode}. ` +
           `/.spec/config.md is the authoritative source of truth. ` +
           `Workspace mode: must mirror config.md for the active workspace.`
       };
     }

     return { allowed: true, message: 'Mode source consistent' };
   }
   ```
   The drift detector compares workspace mode against config mode (parity check), not against a fixed expected value. This is what makes the `mode: direct` seed value safe pre-blueprint-selection.

2. Create `.claude/hooks/infrastructure/enforcement/rules/mode-drift.ts`:
   ```typescript
   import { makeRuleResult, pushBlock } from '../../hook-logger';
   import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
   import { validateModeSource } from '../../../validation/validate-mode-source';

   const rule = {
     id: 'mode-drift',
     appliesTo: {
       tools: ['Task'],
       phase: 'pre' as const
     },

     run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
       const result = makeRuleResult();
       const driftResult = validateModeSource();
       if (!driftResult.allowed) {
         pushBlock(result, driftResult.code || 'mode-drift', driftResult.message);
       }
       return result;
     }
   };

   export default rule;
   ```
   Does NOT gate on `isTamdomaSkill(invocation)`. Drift is a file-state contract, not a skill-identity contract. Every Task spawn must pass the parity check, including non-Tamdoma utility skills.

3. Add `'mode-drift': 25` to `RULE_PRIORITIES` in `.claude/hooks/infrastructure/enforcement/engine.ts`, between `context-embed: 24` and the parallel-execution band at 30. Without this entry, `ALLOWED_RULE_IDS` at line 49 silently rejects the rule at load time.

4. Create `.claude/hooks/tests/test-validate-mode-source.ts` covering:
   - Clean fresh init: no `mode:` on root sentinel, workspace mode matches config — allow.
   - Drifted legacy root: root sentinel has `mode: direct`, workspace+config both have `mode: blueprint` — block with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD`.
   - Workspace mismatch: root sentinel clean, workspace has `mode: direct`, config has `mode: blueprint` — block with `MODE_DRIFT_WORKSPACE_VS_CONFIG`.
   - Workspace-active vs no-workspace: with no `workspace:` in root sentinel, the workspace parity check is skipped — allow.
   - Bootstrap state: root sentinel or config absent — allow.
   Use the test harness pattern from `.claude/hooks/tests/test-workspace-state-scoping.ts` (temp repo via `os.tmpdir()`, `spawnSync` for hook invocations, manual `test()` + `assertEqual` helpers, `resetWorkspaceCache()` between cases).

5. Create `.claude/hooks/tests/test-migrate-mode-source.ts` covering:
   - Legacy root with `mode: direct` and config `mode: blueprint`: after `ensureSpecExists()`, root sentinel has no `mode:`, `corrections.md` contains one line beginning `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD | stripped mode: direct`, all other root-sentinel fields preserved.
   - Idempotency on a clean root: two consecutive `ensureSpecExists()` calls produce zero `corrections.md` entries.
   - No-op on freshly migrated root: call N+1 after a successful migration produces no new `corrections.md` entry.
   - Field preservation: a legacy root sentinel with `mode: direct, workspace: test, _schema_version: 1.0.0, _created_with: tamdoma-framework/1.0.0, last_updated: 2026-05-14T10:00:00Z` survives migration with every field except `mode:` intact and in the same order.
   - CRLF fixture: legacy root with CRLF line endings is migrated correctly with no stray `\r` artifacts.

6. **Integration test (the silent-skip guard).** Add `.claude/hooks/tests/test-mode-drift-integration.ts` that:
   - Creates a temp-dir repo with a hand-rolled legacy `/.spec/orchestrator/state.md` carrying `mode: direct` (after disabling the migration call, so the legacy state is visible to the detector).
   - Spawns `.claude/hooks/pretool/pretool-task.ts` via `spawnSync` with a Task invocation payload on stdin.
   - Asserts the hook exits with a block decision and the message contains `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD`.
   - Re-runs the test with the migration call enabled (the default path) and asserts the hook exits with allow (because migration heals before the detector runs).
   This catches the silent-skip failure mode if `'mode-drift': 25` is forgotten in `RULE_PRIORITIES`.

7. Schema-consistency test (the schema/template-consistency guard): add a focused unit test that validates `.claude/workflow/templates/workspace-state-template.md` against `state-workspace.schema.yaml` and asserts zero validation errors. This catches schema/template drift if a future change adds a `required_fields` entry but forgets to extend the template body.

8. Run `bun run hooks:typecheck` and `bun run framework:verify`. New tests must pass; existing tests must continue to pass.

### Workstream 7 — Init-lifecycle SKILL.md ownership declarations and `admin-project-status` disambiguation

1. Update `.claude/skills/admin-project-init/SKILL.md` Step 2 (line 39) and Terminal State block (line 14) with: "Copies `.claude/workflow/.spec-template/orchestrator/state.md` byte-for-byte to `/.spec/orchestrator/state.md`. The template does not carry `mode:`; this skill never writes `mode:` to any file. `/.spec/config.md` carries the authoritative `mode` value and starts at `mode: direct` from `.claude/workflow/.spec-template/config.md`."

2. Update `.claude/skills/admin-activate-workspace/SKILL.md` Step 6 (line 69) and Acceptance Criteria (line 92): "Writes only `workspace:` to the root activation sentinel. Does not write `mode:` to any surface."

3. Update `.claude/skills/admin-select-blueprint/SKILL.md`:
   - Step 4 acceptance criteria: "Flips `/.spec/config.md` to `mode: blueprint`. This is the only authoritative `mode` write in the init lifecycle."
   - Step 5 acceptance criteria: "Writes blueprint execution state (including the derived `mode: blueprint` runtime cache) through `specPath('orchestrator', 'state.md')`, which resolves to the active workspace runtime state. Does not write `mode:` to the root activation sentinel."

4. Update `.claude/skills/admin-project-status/SKILL.md`:
   - Description (line 3): "Display current project status. Reads `mode` from `/.spec/config.md` (authoritative). Reads `workspace:` from the root activation sentinel at `/.spec/orchestrator/state.md`. Reads `blueprint`, `phase`, `current_phase_index`, and `active_skill` from the workspace runtime state via `specPath('orchestrator', 'state.md')` when a workspace is active, or from the root sentinel otherwise."
   - Add a Process section listing the read order verbatim, mirroring `.claude/workflow/orchestrator/startup.md` line 25.

5. Grep `.claude/workflow/` and `.claude/skills/admin-project-status/` for the live runtime reader. If grep finds a runtime reader that bypasses the documented order, update the reader in this workstream — SKILL.md prose alone is insufficient.

6. Run `bun run hooks:typecheck` and `bun run framework:verify`.

### Workstream 8 — Docs, reference-index parity, hook-reader sweep, and verification gate

Contract-establishing docs can land earlier (alongside Workstream 1 if preferred) because they name no new file paths. Reference-binding docs must land last to preserve reference-index parity at every commit boundary.

1. **Contract-establishing docs (may land earlier):**
   - `.claude/workflow/orchestrator/state-and-modes.md`: add new `## Source Of Truth` section naming `/.spec/config.md` authoritative, stating the root sentinel does not carry `mode:`, stating workspace `mode:` is a permanent derived cache.
   - `.claude/workflow/orchestrator/startup.md` line 25: tighten to `Read /.spec/config.md — the authoritative source of truth for mode — and confirm mode: blueprint.` Sweep surrounding paragraph.

2. **Reference-binding docs (must land in the final workstream):**
   - `.claude/workflow/templates/state-template.md`: remove `mode: blueprint` from the YAML root example (line 16); add a labeled sibling section `## Workspace Runtime YAML Frontmatter (for hooks)` showing the workspace shape with `mode:` present.
   - `.claude/docs/reference-index.md`: add rows for `validate-mode-source.ts` (Hooks section), `state-root.schema.yaml` and `state-workspace.schema.yaml` (Schemas section, removing the `state.schema.yaml` row), `workspace-state-template.md` (Workflow section).
   - Sweep `.claude/docs/concepts.md`, `framework-overview.md`, `llm-context.md`, `architecture.md` for prose that names the root activation sentinel as the `mode` source. Replace with `/.spec/config.md`. Leave correct prose untouched.

3. **Hook-reader grep sweep:**
   - Grep `.claude/hooks/` and `.claude/skills/` for `state\.md.*mode` and `mode.*state\.md` patterns. Re-point any straggler that explicitly anchors `mode` reads to the root sentinel.
   - Verify `.claude/hooks/posttool/posttool-task.ts` line 113 continues to read workspace state (not root) — the line uses `specPath('orchestrator', 'state.md')` which routes to workspace state when a workspace is active. No change required.
   - Verify each named hook surface: `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/validation/validate-phase-sequence.ts`, parallel default-subroutine inference, `.claude/hooks/posttool/posttool-task.ts`. Each must continue to read workspace `mode:` correctly under the new template shape. Behavior preserved because the workspace template still carries `mode:`.

4. **Verification gate (the three acceptance gates):**
   - **Fresh-init gate.** On a fresh sandbox project, `admin-project-init -> admin-activate-workspace test -> admin-select-blueprint <bp>` produces: `/.spec/orchestrator/state.md` without `mode:`, `/.spec/workspaces/test/orchestrator/state.md` with `mode: blueprint`, `/.spec/config.md` with `mode: blueprint`. `/admin-project-status` and orchestrator session-resume both report Blueprint mode without manual edit.
   - **Drift-detection gate.** A hand-rolled legacy `/.spec/orchestrator/state.md` with `mode: direct` injected after the init lifecycle (and with the migration call temporarily disabled) triggers `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` on the next Task spawn. The error message names the field, the file path, and the offending value.
   - **Migration gate.** With migration enabled (the default), the same legacy state is healed by `ensureSpecExists()` on the next operation, writes a `corrections.md` entry, and lets Task spawns succeed without a hard-fail.

5. Run `bun run hooks:typecheck`, `bun run framework:verify`, and the new test suite. All must pass.

## Review Addendum

- Last review date: 2026-05-14
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: D-merge-fix-root-state-drift
- Summary: Final check-issue review found no contract-blocking findings. The one-shot legacy root migration, default Task PreToolUse blocker, schema/template split, workspace-aware state runbook, and reference-index updates match the implementation contract. `framework:verify` still fails only at the pre-existing missing `issues/satellite-network/06-integration` fixture after hooks/workspace/contracts/skills/integrations pass.

### Fix Checklist
- [x] Make legacy root-mode migration truly one-shot so post-migration reintroduced root `mode:` hard-fails with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD`.
  - [x] Update `.claude/hooks/infrastructure/ensure-spec-exists.ts` so the first legacy migration is auto-healed and logged, but a later root `mode:` reintroduction is left for `validate-mode-source.ts` / `mode-drift` to block. Verified via the existing `corrections.md` marker check in `legacyRootModeMigrationAlreadyLogged()`.
  - [x] Add regression coverage for the default Task PreToolUse path: first legacy encounter migrates and allows, then reintroducing root `mode:` after the migration marker blocks with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` without relying on `TAMDOMA_TEST_DISABLE_MODE_SOURCE_MIGRATION`. Verified by `test-mode-drift-pretool.ts`.
- [x] Align the remaining stale Blueprint state-advance runbook instruction.
  - [x] Update `.claude/workflow/orchestrator/invoke-contract.md` Step 8 to advance workspace-aware execution state via `specPath('orchestrator', 'state.md')`, reserving `/.spec/orchestrator/state.md` for root activation fields.
  - [x] Re-run the mode-source focused tests, `bun run hooks:typecheck`, `bun run hooks:selftest`, and `bun run framework:verify`; the known satellite-network fixture failure is unrelated and may remain.
- [x] Final check-issue review found no required implementation fixes.

## Regression Checklist

- [ ] `bun run hooks:typecheck` passes after each workstream lands. Final-state `bun run hooks:typecheck` passed on 2026-05-14; per-workstream replay was not independently verified in this QA pass.
- [ ] `bun run framework:verify` passes after each workstream lands. Final-state `bun run framework:verify` passed hooks/contracts/skills/integrations, then failed at existing missing fixture `issues/satellite-network/06-integration`; per-workstream replay was not independently verified.
- [x] `.claude/hooks/tests/test-workspace-state-scoping.ts` passes (existing test — workspace seeding still works through the new template).
- [x] `.claude/hooks/tests/test-workspace-pathing-migration.ts` passes (existing test — workspace runtime path still resolves correctly).
- [x] `.claude/hooks/posttool/posttool-task.ts` line 113 still reads workspace `mode:` via `specPath('orchestrator', 'state.md')` and the regex on line 125 still matches; phase progression and checkpoint-gate flow at line 307 unchanged.
- [x] `.claude/hooks/infrastructure/phase-actor.ts` reads of workspace `mode:` continue to behave as today.
- [x] `.claude/hooks/validation/validate-phase-sequence.ts` continues to pass against the new workspace shape.
- [x] Parallel default-subroutine inference continues to behave as today.
- [x] `state-workspace.schema.yaml` validates the freshly-seeded workspace template body with zero errors (the schema/template-consistency test).
- [x] `pretool-task` hook spawned against a fixture root with known legacy drift returns block with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` when migration is disabled (the silent-skip integration test).
- [x] `pretool-task` hook spawned against the same fixture returns allow when migration is enabled (the migration ordering test).
- [x] CRLF-line-ending fixtures pass `test-migrate-mode-source.ts` with no stray `\r` artifacts.
- [ ] `/admin-project-status` runtime reader follows the documented read order (verified by grep + manual run). Grep found no separate runtime reader to update; manual command invocation was not independently run in this QA pass.
- [x] No unintended workspace-template artifact appears under consumer root `/.spec/` after `admin-project-init` (the B1 placement guard).
- [ ] `bun run framework:verify` confirms reference-index parity for the new validator, the two new schemas, and the new workspace template. Reference-index rows were inspected, but the full verifier remains blocked by the unrelated missing satellite-network fixture.

## Rollout Notes

- The migration is idempotent and runs on every hook invocation that calls `ensureSpecExists()` (Write/Edit via `index.ts`; Task via the new wiring in Workstream 4). Legacy consumer projects upgrade automatically on first framework operation after the update; the user sees a one-line `[hook] Migrated legacy root state: stripped mode:` log message and a new entry in `/.spec/learnings/corrections.md`.
- The drift detector hard-fails post-migration if the legacy field reappears (e.g., if the user manually re-adds it). This is the intended enforcement contract.
- The schema split changes the validation surface but not the field semantics. Existing consumer states continue to validate as long as the root sentinel still carries `mode:` until migration heals it.
- No consumer-app changes are required. No CI/CD pipeline changes are required. No external tooling needs to be updated.
- The implementer should land Workstreams 1-4 in close succession to minimize the window where partial state exists in version control (e.g., schema split landed but template not yet repointed).
- After landing all eight workstreams, run a manual end-to-end on a fresh sandbox project as a final sanity check before declaring the issue ready for check-issue.

## Done Means

- All three init-lifecycle skills, the orchestrator runbooks, the templates, the state schemas, `admin-project-status`, the drift detector, the migration helper, and the Task PreToolUse wiring all agree on `/.spec/config.md` as the single authoritative source for `mode`.
- A fresh consumer project completing the documented init lifecycle never carries a stale `mode:` on any `/.spec/` surface, and no unintended workspace-template artifact appears under root `/.spec/`.
- An existing consumer project upgrading to this framework version is auto-migrated on first encounter via either the Write/Edit path or the Task path, with no hard-fail on the legacy field.
- The framework's verification scripts (`bun run hooks:typecheck`, `bun run framework:verify`) and the new validator tests all pass, including the silent-skip integration test, the schema/template-consistency test, and the CRLF migration fixture.
- All three acceptance gates (fresh-init, drift-detection, migration) succeed on a manual end-to-end run.

## Framework Anchors

### Skills

- `.claude/skills/admin-project-init/SKILL.md` — Owns: `/.spec/orchestrator/state.md` byte-for-byte from template. Does not write: `mode:` to any surface (because the template no longer carries it).
- `.claude/skills/admin-activate-workspace/SKILL.md` — Owns: `workspace:` write to root activation sentinel. Does not write: `mode:` to any surface.
- `.claude/skills/admin-select-blueprint/SKILL.md` — Owns: `mode: blueprint` write to `/.spec/config.md` (Step 4); full workspace shape including `mode: blueprint` write through `specPath('orchestrator', 'state.md')` (Step 5). Does not write: `mode:` to root activation sentinel.
- `.claude/skills/admin-project-status/SKILL.md` — Owns: read order documentation (mode from config, workspace from root sentinel, blueprint/phase/active_skill from workspace runtime via specPath with root fallback). Runtime reader verified by grep to follow the same order.

### Documentation

- `.claude/docs/reference-index.md` — Updated rows for the new validator, the two new schemas, and the new workspace template; removed `state.schema.yaml` row.
- `.claude/docs/llm-context.md` — Vocabulary surface; consulted indirectly through the inherited planning brief.
- `.claude/docs/framework-overview.md` — Vocabulary surface and init-lifecycle narrative.
- `.claude/docs/architecture.md` — Control plane vs runtime separation.
- `.claude/docs/validation.md` — PreToolUse and PostToolUse hooks as the framework's documented enforcement layers.
- `.claude/docs/concepts.md` — Swept for stale `mode` source-of-truth wording.

### Workflow

- `.claude/workflow/orchestrator/startup.md` — Resume procedure reads `/.spec/config.md` first for `mode` (line 25); wording tightened.
- `.claude/workflow/orchestrator/state-and-modes.md` — Gains a new `## Source Of Truth` section.
- `.claude/workflow/templates/state-template.md` — Root example loses `mode:`; gains a labeled workspace-state sibling.
- `.claude/workflow/templates/workspace-state-template.md` — New file. Holds the seeded workspace runtime frontmatter satisfying `state-workspace.schema.yaml` `required_fields`. Placement under `.claude/workflow/templates/` (not under `.spec-template/`) prevents leakage into consumer root `/.spec/` via the recursive `copyFolderSync`.
- `.claude/workflow/.spec-template/orchestrator/state.md` — `mode: direct` line removed; everything else preserved.
- `.claude/workflow/.spec-template/config.md` — Unchanged; remains the authoritative `mode` surface in the consumer project.

### Principles

- None consulted for this implementation pass. No principles file in `.claude/skills/_principles/` governs state-file shape or mode-field ownership.

### Root Artifacts

- `.claude/schemas/state.schema.yaml` — Deleted after the split.
- `.claude/schemas/state-root.schema.yaml` — New file. Validates root activation sentinel.
- `.claude/schemas/state-workspace.schema.yaml` — New file. Validates workspace runtime state. Body verbatim from today's `state.schema.yaml`.
- `.claude/hooks/infrastructure/paths.ts` — `specPath()`, `rootSpecPath()`, `activeWorkspace()`, `resetWorkspaceCache()` semantics confirmed correct; no change required.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` — Workspace seeding repointed; `migrateLegacyRootMode()` added; `appendCorrectionLog()` added; `migrateLegacyRootMode()` invoked at end of `ensureSpecExists()`.
- `.claude/hooks/infrastructure/enforcement/engine.ts` — `'mode-drift': 25` added to `RULE_PRIORITIES`.
- `.claude/hooks/infrastructure/enforcement/rules/mode-drift.ts` — New file. Rule registration for the drift detector.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `getSchemaForPath()` extended with path-aware routing for `state.md` BEFORE basename lookup.
- `.claude/hooks/validation/validate-mode-source.ts` — New file. Drift detector logic.
- `.claude/hooks/validation/validate-phase-sequence.ts`, `validate-state-transition.ts` — Established validator pattern.
- `.claude/hooks/pretool/pretool-task.ts` — `ensureSpecExists()` invocation added at hook entry, mirroring `index.ts` line 213.
- `.claude/hooks/index.ts` — Unchanged; already invokes `ensureSpecExists()` at line 213 for Write/Edit. Cited as the pattern that Workstream 4 mirrors.
- `.claude/hooks/posttool/posttool-task.ts` — Reads workspace `mode:` at line 113 via `specPath`, uses at line 307 as Blueprint-mode discriminator. Behavior preserved.

## Doc/Code Tensions

- `.claude/hooks/index.ts` line 213 invokes `ensureSpecExists()` at hook entry for the Write/Edit orchestrator, but `.claude/hooks/pretool/pretool-task.ts` does not. **Resolved term:** Workstream 4 adds the equivalent invocation to `pretool-task.ts` entry to close the migration-ordering gap.
- `.claude/schemas/state.schema.yaml` `required_fields` requires `mode, phase, active_agent, blocked, last_updated`, but `active_skill` (not `active_agent`) is the field name used in live workspace state writers. **Resolved term:** the new `state-workspace.schema.yaml` preserves the `active_agent` field name verbatim; the rename is out of scope per planning non-goals and will be addressed by a future issue.
- `.claude/skills/admin-project-status/SKILL.md` description today says "from state.md including mode" without naming which `state.md`. **Resolved term:** Workstream 7 names `/.spec/config.md` for `mode` and the workspace runtime via `specPath` (root fallback when no workspace) for `blueprint`/`phase`/`active_skill`. If grep finds a runtime reader bypassing the documented order, the reader is updated in the same workstream.
- `.claude/workflow/templates/state-template.md` shows a `mode: blueprint` example in the root-state YAML frontmatter. **Resolved term:** Workstream 8 removes `mode:` from the root example and adds a labeled workspace-state sibling.

## Addendum Log

- Independent D-merge re-check on 2026-05-14 by Claude using Claude Opus 4.7 (1M context). Concurrence with Codex's final pass: no contract-blocking findings. Verified Finding 1 fix against live `.claude/hooks/infrastructure/ensure-spec-exists.ts` lines 86-133: `legacyRootModeMigrationAlreadyLogged()` (lines 88-96) reads `/.spec/learnings/corrections.md` and matches `(^|\n)MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD \|`; `migrateLegacyRootMode()` short-circuits at lines 123-125 when the marker is present, leaving any reintroduced root `mode:` in place for the drift detector to block. Rollout Notes line 504 now holds under the default production code path. Verified Finding 2 fix against live `.claude/workflow/orchestrator/invoke-contract.md` Step 8 lines 192-194: the runbook now reads "update the workspace-aware execution state at `specPath('orchestrator', 'state.md')`... Use `/.spec/orchestrator/state.md` only for root activation fields such as `workspace:`." Workspace-aware execution state is properly separated from root activation state. Regression coverage confirmed: `test-migrate-mode-source.ts` includes "does not re-migrate after the legacy correction marker exists" (lines 119-148, unit-level one-shot semantics with single-marker assertion); `test-mode-drift-pretool.ts` includes "Task prehook blocks reintroduced root mode after first migration" (lines 139-162, integration-level on the default Task PreToolUse path with no `TAMDOMA_TEST_DISABLE_MODE_SOURCE_MIGRATION` reliance, asserting status 1 + `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` stderr + root state not auto-healed). Verification run this pass: `test-validate-mode-source.ts` 7/7 pass; `test-migrate-mode-source.ts` 4/4 pass; `test-mode-drift-pretool.ts` 4/4 pass; `bun run hooks:typecheck` pass; `bun run framework:verify` passes hooks/contracts/skills/integrations and fails only at the pre-existing missing `issues/satellite-network/06-integration` fixture. Both checkouts at `D-merge-fix-root-state-drift/`; duplicate-state guard passes. No new findings; recording concurrence with Codex's D-merge advancement.
- Final check-issue review completed on 2026-05-14 by Codex using GPT-5 Codex. No contract-blocking findings remain. Re-verified the repaired one-shot marker path in `.claude/hooks/infrastructure/ensure-spec-exists.ts`, the default Task PreToolUse migration/block sequence in `.claude/hooks/tests/test-mode-drift-pretool.ts`, the schema routing and workspace template validation in `.claude/hooks/tests/test-validate-mode-source.ts`, and the workspace-aware Step 8 wording in `.claude/workflow/orchestrator/invoke-contract.md`. Verification run this pass: `test-migrate-mode-source.ts` 4/4 pass; `test-mode-drift-pretool.ts` 4/4 pass; `test-validate-mode-source.ts` 7/7 pass; `bun run hooks:typecheck` pass; `bun run hooks:selftest` pass; `bun run framework:verify` passed hooks/workspace paths/contracts/skills/integrations, then failed only at the pre-existing missing `issues/satellite-network/06-integration` fixture. Issue advanced to `D-merge-fix-root-state-drift`.
- Implementation repair completed on 2026-05-14 by Codex using GPT-5 Codex. Both Claude's and Codex's C-fix findings were merged into one repair pass: migration is now one-shot with post-migration reintroduction blocking through the default Task PreToolUse path, and `invoke-contract.md` Step 8 now points Blueprint progression at workspace-aware execution state. The issue root was advanced back to `C-ready-fix-root-state-drift` after duplicate-state guards passed in the active worktree and primary checkout.
- Reviewed on 2026-05-14 by Codex using GPT-5 Codex. No remaining contract-blocking findings. Verified `.claude/hooks/infrastructure/ensure-spec-exists.ts` now treats the existing `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD |` corrections entry as the one-shot migration marker, so a later root `mode:` reintroduction is not rewritten and reaches the default Task PreToolUse blocker. Verified `.claude/hooks/tests/test-mode-drift-pretool.ts` covers first legacy encounter allow plus second reintroduction block without `TAMDOMA_TEST_DISABLE_MODE_SOURCE_MIGRATION`. Verified `.claude/workflow/orchestrator/invoke-contract.md` Step 8 now advances workspace-aware execution state through `specPath('orchestrator', 'state.md')` and reserves `/.spec/orchestrator/state.md` for root activation fields. Verification run this pass: `test-migrate-mode-source.ts` 4/4 pass; `test-mode-drift-pretool.ts` 4/4 pass; `test-validate-mode-source.ts` 7/7 pass; `bun run hooks:typecheck` pass; `bun run hooks:selftest` pass; `bun run framework:verify` passed hooks/workspace paths/contracts/skills/integrations, then failed only at the pre-existing missing `issues/satellite-network/06-integration` fixture. Remaining unchecked items: per-workstream replay, manual `/admin-project-status` command invocation, and full `framework:verify` completion past the unrelated fixture gap. Issue stays at `C-fix-fix-root-state-drift` because this QA pass was limited to `plan.md` bookkeeping.
- Independent re-check on 2026-05-14 by Claude using Claude Opus 4.7 (1M context). Concurrence with Codex's two findings. Verified Finding 1 against live `.claude/hooks/infrastructure/ensure-spec-exists.ts` lines 93-117: `migrateLegacyRootMode()` carries no completion marker, so every encounter re-strips and Rollout Notes line 504 ("the drift detector hard-fails post-migration if the legacy field reappears") cannot hold under the default code path. Verified Finding 2 against live `.claude/workflow/orchestrator/invoke-contract.md` Step 8 lines 192-194: the runbook still names `/.spec/orchestrator/state.md` for Blueprint state advancement, conflating root activation state with workspace-aware execution state. All other workstreams independently re-verified clean: `engine.ts` carries `'mode-drift': 25`; `mode-drift.ts` rule shape correct without `isTamdomaSkill` gating; `pretool-task.ts` invokes `ensureSpecExists()` at entry; `validate-yaml-frontmatter.ts` `getSchemaForPath()` runs path-aware `state.md` routing before basename lookup; `state-root.schema.yaml` excludes `mode`; `state-workspace.schema.yaml` preserves full body verbatim; `workspace-state-template.md` satisfies all five workspace `required_fields` at seed time; `.spec-template/orchestrator/state.md` no longer carries `mode:`; the four init-lifecycle SKILL.md files carry the required ownership declarations and `admin-project-status` has the read-order Process section; reference-index parity holds for the new validator, the two new schemas, and the new workspace template. Test runs: `test-validate-mode-source.ts` 7/7 pass; `test-migrate-mode-source.ts` 3/3 pass; `test-mode-drift-pretool.ts` 3/3 pass; `hooks:typecheck` pass; `hooks:verify` pass; `framework:verify` fails only at the pre-existing missing `issues/satellite-network/06-integration` fixture. Issue stays at `C-fix-fix-root-state-drift` pending the two recorded fixes.
- Reviewed on 2026-05-14 by Codex using GPT-5 Codex. Required fixes found: make the legacy root-mode migration one-shot so a post-migration reintroduced `mode:` field reaches the `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` blocker in the default Task PreToolUse path, and update the remaining stale `invoke-contract.md` state-advance wording that still points Blueprint progression at the root sentinel. Verification during this review: focused mode-source tests passed, `bun run hooks:typecheck` passed, `bun run hooks:selftest` passed, and `bun run framework:verify` still failed only at the existing missing `issues/satellite-network/06-integration` fixture after hooks/contracts/skills/integrations passed. Issue state moved to `C-fix-fix-root-state-drift`.
- Placeholder file created on 2026-05-14 as part of issue creation from `seed-report.md`.
- Reviewed on 2026-05-14 by Codex using GPT-5 Codex. No contract-blocking implementation findings were found. Focused mode-source tests, migration tests, PreToolUse integration, workspace scoping/pathing tests, hook syntax, engine smoke, and hooks typecheck passed; `framework:verify` failed only at the existing missing `issues/satellite-network/06-integration` fixture after hooks/contracts/skills/integrations passed. Issue root was advanced to `C-ready-fix-root-state-drift` after duplicate-state guard passed in both the active worktree and primary checkout.
- Synthesized on 2026-05-14 from `implementation/claude.md` (Claude's independent implementation position plus owned rebuttal addendum), `implementation/codex.md` (Codex's independent implementation position plus owned rebuttal addendum), and inherited `planning/plan.md` (the synthesized planning brief: Option 1 decision, ten workstreams A-J). Both consultants converged on Option 1, B1 placement, schema split with path-aware routing, migration helper integrated into `ensureSpecExists()`, drift detector as PreToolUse rule on Task spawn, the `RULE_PRIORITIES` allowlist requirement (independently flagged as highest risk by both), the two stable error codes, hook-reader preservation, init-lifecycle SKILL.md updates, and reference-index parity. The synthesis resolved three real disagreements and two refinements:

  - **Fork 1 (workspace template seed value): Claude wins on host-codebase grounds.** Codex's checklist line 39 proposed `mode: blueprint`; Claude's position held `mode: direct`. Claude's framing is correct because seeding happens after `admin-activate-workspace` but before `admin-select-blueprint`, while `/.spec/config.md` is still `mode: direct`. Codex's `mode: blueprint` would cause a self-inflicted `MODE_DRIFT_WORKSPACE_VS_CONFIG` hard-fail in the activation-to-blueprint window. The merged workspace template seeds `mode: direct`; `admin-select-blueprint` Step 5 overwrites it to `mode: blueprint` atomically with the config flip.

  - **Fork 2 (schema/template internal consistency): Codex wins.** Codex correctly identified that Claude's minimal workspace template body (5 fields) would fail validation against `state-workspace.schema.yaml` (which carries today's `required_fields: [mode, phase, active_agent, blocked, last_updated]` verbatim). The merged workspace template body adds `phase: null, active_agent: null, blocked: false` so every required field is present at seed time with Direct-mode-safe defaults. After `admin-select-blueprint` Step 5, all fields receive their Blueprint-mode values.

  - **Fork 3 (migration ordering vs drift detector firing order): Codex wins.** Codex correctly noted that `ensureSpecExists()` is only called from `.claude/hooks/index.ts` line 213 (the Write/Edit orchestrator), which short-circuits at lines 261-263 for non-Write/non-Edit tools. The Task PreToolUse path is `pretool-task.ts`, which does NOT call `ensureSpecExists()` today. Without explicit wiring, the drift detector would hard-fail on a legacy root sentinel BEFORE migration could heal it, violating the no-hard-fail-on-legacy planning acceptance criterion. The merged plan adds Workstream 4: invoke `ensureSpecExists()` at the entry of `pretool-task.ts`, before the enforcement engine runs.

  - **Refinement 1 (commit-count framing): Codex's framing accepted.** A literal "six-commit" contract is over-specified; the synthesis expresses the execution as eight ordered workstreams (added Workstream 4 for the Task PreToolUse wiring), with commit-grouping at the implementer's discretion. The dependency order remains non-negotiable: schema split first, workspace template second, ensure-spec-exists repoint plus migration third, Task PreToolUse wiring fourth, root template strip fifth, drift detector sixth, SKILL.md ownership seventh, docs and verification eighth.

  - **Refinement 2 (doc ordering): partial accept.** Codex's instinct that contract-establishing docs (`state-and-modes.md`, `startup.md`) should land earlier is accepted because they name no new file paths; they may land alongside Workstream 1. Reference-binding docs (`reference-index.md`, `state-template.md`, the four init-lifecycle SKILL.md files) must stay in Workstream 8 to preserve reference-index parity at every commit boundary.

  Claude's defensible additions are all retained: the dependency-ordered workstream sequence (with commit-boundary verification at each step), the `'mode-drift': 25` priority slot, the `isTamdomaSkill` non-gating directive, the `\r?\n` CRLF tolerance, the integration test must spawn the actual `pretool-task` hook, and the workspace template body specification with the seed-time rationale.

  Codex's "fourth objection" (the `mode: direct` parity rule must be explicit) is accepted as clarification: the drift detector compares workspace mode against config mode, not against a fixed expected value. This is explicitly reflected in the `validate-mode-source.ts` sketch.

  Live-code grounding for the synthesis: verified `.claude/hooks/index.ts` line 213 (`ensureSpecExists()` invocation at Write/Edit hook entry) and lines 261-263 (Task tools exit allow without spec materialization), confirming Codex's migration-ordering objection. Verified `.claude/schemas/state.schema.yaml` lines 5-10 (`required_fields: [mode, phase, active_agent, blocked, last_updated]`), confirming Codex's schema/template internal-consistency objection. Verified `.claude/hooks/infrastructure/enforcement/engine.ts` line 49 (`ALLOWED_RULE_IDS = new Set(Object.keys(RULE_PRIORITIES))` silently rejects rules with unknown IDs), confirming both consultants' independent risk assessment. Verified that both checkouts have the same `I-draft-fix-root-state-drift/` root with no duplicate-state drift to reconcile before advancing the prefix.

  Framework grounding consulted this turn: `.claude/docs/reference-index.md` (consulted indirectly through the inherited planning brief's `## Framework Anchors`); no direct framework-doc reads this turn beyond verifying live hook surfaces. The `Grounding:` footer for this turn names the framework docs consulted indirectly through inheritance plus the planning brief's anchor map.
