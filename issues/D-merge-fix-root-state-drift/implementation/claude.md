# Position

Execute the synthesized planning decision (Option 1) by landing the framework changes in a sequence that keeps every commit working against the live hook surfaces. The synthesis is correct in spirit but glosses three concrete integration details that must be made execution-grade before code is written: the framework has a strict two-layer split between `.claude/hooks/validation/validate-*.ts` (the logic) and `.claude/hooks/infrastructure/enforcement/rules/*.ts` (the rule that wires the validator into the enforcement engine), the engine enforces a `RULE_PRIORITIES` allowlist that silently rejects any rule whose ID is not pre-registered, and the workspace runtime template's content has to be a near-mirror of today's `.spec-template/orchestrator/state.md` because the seeding moment precedes blueprint selection. Verified by direct read of `.claude/hooks/infrastructure/enforcement/engine.ts` lines 23-91 (`RULE_PRIORITIES` table and `ALLOWED_RULE_IDS` allowlist), `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` (rule shape: default export with `id`, `appliesTo`, `run`, importing `validatePhaseSequence` from `../../validation/validate-phase-sequence`), and `.claude/hooks/infrastructure/ensure-spec-exists.ts` lines 102-116 (workspace state is seeded lazily by `ensure-spec-exists` on first hook entry after `admin-activate-workspace` writes `workspace:` to the root sentinel, which can precede `admin-select-blueprint` by an arbitrary number of operations).

Implementation success is gated on three observable runtime conditions, all derivable from the planning brief's acceptance criteria: after `admin-project-init -> admin-activate-workspace <ws> -> admin-select-blueprint <bp>` runs cleanly on a fresh project, `/.spec/orchestrator/state.md` does not contain a `mode:` key in its frontmatter; `/.spec/workspaces/<ws>/orchestrator/state.md` contains `mode: blueprint` matching `/.spec/config.md`; and `bun run hooks:typecheck` plus `bun run hooks:verify` both pass without regression on parallel-execution, phase-sequence, checkpoint-gate, or handoff-schema paths. A fourth synthetic condition — a hand-rolled legacy `/.spec/orchestrator/state.md` containing `mode: direct` triggers `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` on the next Task spawn AND is auto-healed on the next `ensure-spec-exists()` call without hard-failing — is the migration acceptance gate.

The riskiest non-obvious failure mode is that the order of code landing can leave a window where freshly-bootstrapped consumer state fails YAML validation. Specifically, if the template `.spec-template/orchestrator/state.md` loses `mode:` before the schema split + path-aware routing lands, every fresh `admin-project-init` would produce a root sentinel that fails the current `state.schema.yaml` `required_fields` check, which lists `mode` at line 6 of `.claude/schemas/state.schema.yaml`. The recommended landing order below sequences schema first, then template, then `ensure-spec-exists` repoint, then drift detector, to avoid that window.

# Recommended Direction

## Landing Order (six commits, each working)

The synthesized plan's ten workstreams (A-J) land cleanly when ordered by commit-boundary safety rather than by topic. Each commit below is independently runnable through `bun run hooks:typecheck` and `bun run hooks:verify`, and the framework continues to satisfy current invariants at every commit boundary.

**Commit 1 — Schema split with path-aware routing.** Workstream C in full. The reason this lands first is that path-aware routing in `getSchemaForPath()` must be in place before any template loses `mode:`, otherwise every freshly-bootstrapped consumer would fail validation. Concretely:

1. Create `.claude/schemas/state-root.schema.yaml` with `required_fields: [_schema_version, _created_with, last_updated, workspace]` and a `fields:` block for those four plus the optional `last_updated` nullable rule. No `mode`. No `phase`. No `active_skill`. Carry over the `version: "1.0.0"` and `description` fields from `.claude/schemas/state.schema.yaml` lines 2-3 verbatim.
2. Create `.claude/schemas/state-workspace.schema.yaml` containing the full current `state.schema.yaml` body verbatim, including `mode` in `required_fields`. The workspace schema is functionally identical to today's `state.schema.yaml`; only its name and routing destination differ. **Scope discipline:** preserve the existing `required_fields` exactly as today (including the `active_agent` field name even though current templates use `active_skill`; that drift is out of scope for this issue per the planning brief's non-goals).
3. Update `.claude/hooks/validation/validate-yaml-frontmatter.ts` `getSchemaForPath()` (current lines 89-95) to add path-aware routing for `state.md` BEFORE the basename `SCHEMA_MAP` lookup. The patch shape:

   ```typescript
   function getSchemaForPath(filePath: string): string | null {
     const filename = path.basename(filePath);
     const normalized = filePath.replace(/\\/g, '/');

     // Path-aware routing for state.md (must precede basename SCHEMA_MAP check)
     if (filename === 'state.md') {
       if (/\/\.spec\/workspaces\/[^/]+\/orchestrator\/state\.md$/.test(normalized)) {
         return 'state-workspace.schema.yaml';
       }
       if (/\/\.spec\/orchestrator\/state\.md$/.test(normalized)) {
         return 'state-root.schema.yaml';
       }
       // Fall through to SCHEMA_MAP for non-canonical state.md callers (e.g., tests)
     }

     if (SCHEMA_MAP[filename]) {
       return SCHEMA_MAP[filename];
     }
     // ... existing blueprint matching unchanged
   }
   ```

4. Delete `.claude/schemas/state.schema.yaml`. Grep the framework for `state.schema.yaml` references and re-point any caller at one of the two new schemas based on the surface it validates. Expected callers: only `validate-yaml-frontmatter.ts` (via `SCHEMA_MAP`); tests use the validator surface and inherit routing.
5. Remove the `'state.md': 'state.schema.yaml'` entry from `SCHEMA_MAP` (line 52 of `validate-yaml-frontmatter.ts`).
6. Run `bun run hooks:typecheck` and `bun run hooks:verify`. Both must pass; existing root and workspace state files still carry `mode:` and the workspace schema requires it, so the world is still consistent.

**Commit 2 — Workspace runtime template added at the correct placement.** Workstream B item 2 in full. The new template must exist before `ensure-spec-exists.ts` is repointed, and it must live outside `.spec-template/` because `copyFolderSync` at `.claude/hooks/infrastructure/ensure-spec-exists.ts` line 94 recursively copies that tree into consumer root `/.spec/`. Concretely:

1. Create `.claude/workflow/templates/workspace-state-template.md` with content that is a near-mirror of today's `.claude/workflow/.spec-template/orchestrator/state.md` body. The seeding moment is after `admin-activate-workspace` sets `workspace:` on the root sentinel but before `admin-select-blueprint` runs, so the seeded workspace state cannot yet declare a blueprint. The safe content:

   ```yaml
   ---
   _schema_version: "1.0.0"
   _created_with: "tamdoma-framework/1.0.0"
   mode: direct
   last_updated: null
   workspace:
   ---

   # Workspace Runtime State

   ## Last Action

   Workspace activated.

   ## Next Action

   Awaiting blueprint selection.
   ```

   This mirrors the current seeded shape exactly except for the body prose. Critically, `mode: direct` is the right default at seeding time because `/.spec/config.md` is still `mode: direct` until `admin-select-blueprint` Step 4 flips it; the drift detector will validate parity, not a fixed value. `admin-select-blueprint` Step 5 then overwrites this file with the full workspace shape (`mode: blueprint, blueprint, phase, current_phase_index, active_skill`).
2. Verify the new file is NOT under `.claude/workflow/.spec-template/`. Grep `.claude/workflow/templates/` for the existing siblings (`state-template.md`, `handoff-template.md`, `skill-log-template.md`, `batch-manifest-template.yaml`) and confirm placement matches.
3. Run `bun run hooks:typecheck` and `bun run hooks:verify`. No live code reads the new template yet; nothing changes.

**Commit 3 — `ensure-spec-exists.ts` repoint plus migration stripper.** Workstreams B item 3 and G together. The migration must land in the same commit as the template removal in Commit 4, otherwise legacy installs would still validate against the old shape — but the repoint and the migration belong together because the migration runs inside the same module. Concretely:

1. Update `.claude/hooks/infrastructure/ensure-spec-exists.ts` line 105 to point workspace seeding at the new template:

   ```typescript
   const templateStatePath = resolveInClaude('workflow', 'templates', 'workspace-state-template.md');
   ```

   Drop the `templatePath` import-time variable from the workspace-seeding branch since `templatePath` (the `.spec-template/` root) is still used at line 90 for the root bootstrap and must remain unchanged.
2. Add a `migrateLegacyRootMode()` helper to the same file, called immediately after the root bootstrap branch at line 99 (after `console.log('[hook] Auto-created root .spec/ from template');`). Sketch:

   ```typescript
   function migrateLegacyRootMode(): boolean {
     const rootStatePath = rootSpecPath('orchestrator', 'state.md');
     if (!fs.existsSync(rootStatePath)) return false;

     const raw = fs.readFileSync(rootStatePath, 'utf8');
     const normalized = normalizeNewlines(raw);
     const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---/);
     if (!fmMatch) return false;

     const modeMatch = fmMatch[1].match(/^mode:\s*(.+?)\s*$/m);
     if (!modeMatch) return false;

     const originalMode = modeMatch[1].trim();
     const newFrontmatter = fmMatch[1].replace(/^mode:\s*.+?\s*\n/m, '');
     const newContent = raw.replace(fmMatch[0], `---\n${newFrontmatter}\n---`);

     fs.writeFileSync(rootStatePath, newContent, 'utf8');
     appendCorrectionLog(
       `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD | stripped mode: ${originalMode} from .spec/orchestrator/state.md`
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

   Call site: at the end of `ensureSpecExists()`, just before `return { created }`, invoke `if (migrateLegacyRootMode()) { created = true; console.log('[hook] Migrated legacy root state: stripped mode:'); }`.

3. Preserve original line endings in the rewrite: the strip operation is a single regex replace inside the frontmatter; the file body is untouched. CRLF files retain CRLF in the body; only the frontmatter loses one CRLF line. This matches how `validate-state-transition.ts` already normalizes input via `normalizeNewlines` without rewriting the source.
4. Idempotency: a clean root with no `mode:` returns `false` immediately at the second match check. A freshly migrated root is a clean root by definition.
5. Run `bun run hooks:typecheck` and `bun run hooks:verify`. Pre-existing consumer root state still carries `mode:` (the template hasn't been edited yet); the migration would fire if any test exercises it. Workspace state continues to seed from the new template, which carries `mode: direct` matching the current template body, so no `posttool-task` regex change is observable.

**Commit 4 — Root template loses `mode:`.** Workstream B item 1 in full. Concretely:

1. Edit `.claude/workflow/.spec-template/orchestrator/state.md` to remove line 4 (`mode: direct`). The new file body:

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

2. Run `bun run hooks:typecheck` and `bun run hooks:verify`. Fresh-init consumer projects now produce a root sentinel without `mode:` that validates against `state-root.schema.yaml`. Legacy consumer projects are healed by `migrateLegacyRootMode()` on the next hook invocation. Workspace seeding is unaffected because Commit 3 already repointed it at the new template.

**Commit 5 — Drift detector validator and rule.** Workstream F in full, including the `RULE_PRIORITIES` allowlist update that the planning brief omits. Concretely:

1. Create `.claude/hooks/validation/validate-mode-source.ts`. Shape matching `validate-state-transition.ts` (named function, no class):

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

     // Bootstrap: if root state is absent, allow (ensure-spec-exists will seed)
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

2. Create `.claude/hooks/infrastructure/enforcement/rules/mode-drift.ts`. Shape matching `phase-sequence.ts`:

   ```typescript
   import { makeRuleResult, pushBlock } from '../../hook-logger';
   import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';

   const { validateModeSource } = require('../../../validation/validate-mode-source');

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

   **Note:** Do NOT gate on `isTamdomaSkill(invocation)` here — drift is a file-state contract, not a skill-identity contract. Every Task spawn must pass the parity check, including non-Tamdoma utility skills. This is a deliberate departure from `phase-sequence.ts`'s gating.

3. Add `'mode-drift': 25` to `RULE_PRIORITIES` in `.claude/hooks/infrastructure/enforcement/engine.ts` (between `context-embed: 24` and the parallel-execution band at 30; mode-drift is a schema/contract rule that belongs in the 20-29 band). **This is the critical step the planning brief omits**: without this entry, `engine.ts` line 49 (`ALLOWED_RULE_IDS = new Set(Object.keys(RULE_PRIORITIES))`) silently rejects the rule at load time, the validator never runs, and the unit test would still appear to pass because the rule simply isn't loaded.

4. Create `.claude/hooks/tests/test-validate-mode-source.ts` covering:
   - Clean fresh init: no `mode:` on root sentinel, workspace mode matches config — allow.
   - Drifted legacy root: root sentinel has `mode: direct`, workspace+config both have `mode: blueprint` — block with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD`.
   - Workspace mismatch: root sentinel clean, workspace has `mode: direct`, config has `mode: blueprint` — block with `MODE_DRIFT_WORKSPACE_VS_CONFIG`.
   - Workspace-active vs no-workspace: with no `workspace:` in root sentinel, the workspace parity check is skipped — allow.
   - Bootstrap state: root sentinel or config absent — allow.

   Use the test harness pattern from `.claude/hooks/tests/test-workspace-state-scoping.ts` (temp repo via `os.tmpdir()`, `spawnSync` for hook invocations, manual `test()` + `assertEqual` helpers, `resetWorkspaceCache()` between cases to invalidate the `_cachedWorkspace` value in `paths.ts` line 17).

5. Create `.claude/hooks/tests/test-migrate-mode-source.ts` covering:
   - Legacy root with `mode: direct` and config `mode: blueprint`: after `ensureSpecExists()`, root sentinel has no `mode:` key, `corrections.md` contains one line beginning `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD | stripped mode: direct`, all other root-sentinel fields preserved.
   - Idempotency on a clean root: two consecutive `ensureSpecExists()` calls produce zero `corrections.md` entries.
   - No-op on freshly migrated root: `ensureSpecExists()` call N+1 after a successful migration produces no new `corrections.md` entry.
   - Field preservation: a legacy root sentinel with `mode: direct, workspace: test, _schema_version: 1.0.0, _created_with: tamdoma-framework/1.0.0, last_updated: 2026-05-14T10:00:00Z` survives migration with every field except `mode:` intact and in the same order.

6. Add at least one integration test that spawns the actual `pretool-task` hook against a fixture root with known drift, and asserts on the block exit (not the validator function's direct return). This catches the silent-skip failure mode if the `RULE_PRIORITIES` registration is forgotten.

7. Run `bun run hooks:typecheck` and `bun run hooks:verify`. The new tests must pass; existing tests must continue to pass.

**Commit 6 — SKILL.md ownership declarations, `admin-project-status` disambiguation, docs sweep, reference-index parity.** Workstreams A, D, E, H item 1, I, and J in full. Concretely:

1. Update `.claude/skills/admin-project-init/SKILL.md` Step 2 (currently at line 39) to assert: "Copies `.claude/workflow/.spec-template/orchestrator/state.md` byte-for-byte to `/.spec/orchestrator/state.md`. The template does not carry `mode:`; this skill never writes `mode:` to any file. `/.spec/config.md` carries the authoritative `mode` value and starts at `mode: direct` from `.claude/workflow/.spec-template/config.md`." Add the same line to the Terminal State block at line 14.
2. Update `.claude/skills/admin-activate-workspace/SKILL.md` Step 6 (line 69) and Acceptance Criteria (line 92) with: "Writes only `workspace:` to the root activation sentinel. Does not write `mode:` to any surface."
3. Update `.claude/skills/admin-select-blueprint/SKILL.md` Step 4 (line 48) acceptance criteria: "Flips `/.spec/config.md` to `mode: blueprint`. This is the only authoritative `mode` write in the init lifecycle." Update Step 5 (lines 49-58) acceptance criteria: "Writes blueprint execution state (including the derived `mode: blueprint` runtime cache) through `specPath('orchestrator', 'state.md')`, which resolves to the active workspace runtime state. Does not write `mode:` to the root activation sentinel."
4. Update `.claude/skills/admin-project-status/SKILL.md`. The description at line 3 changes from "Display current project status from state.md including mode, phase, active agent, progress, blockers, and next action" to "Display current project status. Reads `mode` from `/.spec/config.md` (authoritative). Reads `workspace:` from the root activation sentinel at `/.spec/orchestrator/state.md`. Reads `blueprint`, `phase`, `current_phase_index`, and `active_skill` from the workspace runtime state via `specPath('orchestrator', 'state.md')` when a workspace is active, or from the root sentinel otherwise." Add a Process section listing the read order verbatim, mirroring `.claude/workflow/orchestrator/startup.md` line 25.
5. Update `.claude/workflow/orchestrator/state-and-modes.md` with a new `## Source Of Truth` section naming `/.spec/config.md` authoritative, stating the root sentinel does not carry `mode:`, and stating workspace `mode:` is a permanent derived cache.
6. Update `.claude/workflow/orchestrator/startup.md` line 25 to read `Read /.spec/config.md — the authoritative source of truth for mode — and confirm mode: blueprint.` Sweep the surrounding paragraph for stale wording.
7. Update `.claude/workflow/templates/state-template.md`. Remove `mode: blueprint` from the YAML root example (current line 16). Add a labeled sibling section `## Workspace Runtime YAML Frontmatter (for hooks)` showing the workspace shape with `mode:` present.
8. Update `.claude/docs/reference-index.md`. Add rows for:
   - `.claude/hooks/validation/validate-mode-source.ts` under the Hooks section.
   - `.claude/schemas/state-root.schema.yaml` and `.claude/schemas/state-workspace.schema.yaml` under the Schemas section; remove the `.claude/schemas/state.schema.yaml` row if it exists.
   - `.claude/workflow/templates/workspace-state-template.md` under the Workflow section.
9. Sweep `.claude/docs/concepts.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/architecture.md` for prose that names the root activation sentinel as the `mode` source. Replace with `/.spec/config.md`.
10. Live-runtime verification of `/admin-project-status` read path: grep `.claude/workflow/` and `.claude/skills/admin-project-status/` for the actual reader. SKILL.md at 21 lines is descriptor-only; the implementation likely lives in the orchestrator inline. If grep finds a runtime reader that bypasses the documented order, update the reader in this same commit.
11. Hook-reader grep (Workstream H item 1): grep `.claude/hooks/` and `.claude/skills/` for `state\.md.*mode` and `mode.*state\.md` patterns. Re-point any straggler that explicitly anchors `mode` reads to the root sentinel. Verify `.claude/hooks/posttool/posttool-task.ts` line 113 continues to read workspace state (not root) — confirmed by direct read; the line uses `specPath('orchestrator', 'state.md')` which routes to workspace state when a workspace is active.
12. Hook-surface verification (Workstream H item 2): manual confirmation that `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/validation/validate-phase-sequence.ts`, parallel default-subroutine inference, and `.claude/hooks/posttool/posttool-task.ts` continue to read workspace `mode:` correctly under the new template shape. Since workspace seeding still writes `mode: direct` initially and `admin-select-blueprint` Step 5 still overwrites it with `mode: blueprint`, all readers see the same data shape as before.
13. Run `bun run hooks:typecheck` and `bun run hooks:verify`. Manual end-to-end on a fresh sandbox project to verify the acceptance criteria.

## Verification Gate

Before declaring done, three concrete acceptance gates must all pass:

1. **Fresh-init gate.** On a fresh sandbox project, the documented init lifecycle `admin-project-init -> admin-activate-workspace test -> admin-select-blueprint <bp>` must produce: `/.spec/orchestrator/state.md` without a `mode:` key, `/.spec/workspaces/test/orchestrator/state.md` with `mode: blueprint`, and `/.spec/config.md` with `mode: blueprint`. `/admin-project-status` and orchestrator session-resume both report Blueprint mode without any manual edit.
2. **Drift-detection gate.** A hand-rolled legacy `/.spec/orchestrator/state.md` with `mode: direct` injected after the init lifecycle, with `/.spec/config.md` already at `mode: blueprint`, must trigger `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` on the next Task spawn. The error message must name the field, the file path, and the offending value.
3. **Migration gate.** After triggering the drift, the next operation must heal the file via `ensureSpecExists()`, write a `corrections.md` entry, and let Task spawns succeed on the third try. No hard-fail on the legacy field.

## Out-of-Scope Reaffirmation

The planning brief froze scope tightly. The implementation must NOT touch:

- The `active_agent` vs `active_skill` drift in `state.schema.yaml` `required_fields`. This is unrelated to `mode` and is explicitly out of scope (planning brief non-goals: "Refactoring `state.md` frontmatter beyond removing the `mode:` line from the root sentinel").
- The `posttool-task.ts` workspace `mode:` regex at line 125. The workspace template still carries `mode:`, the read still works, the regex stays.
- `phase-actor.ts`, `validate-phase-sequence.ts`, parallel-execution, checkpoint-gate, `specPath` routing logic.
- The shape of `/.spec/config.md`.

# Risks

1. **`RULE_PRIORITIES` allowlist silent-skip.** If the implementer forgets to add `'mode-drift': 25` to `engine.ts` (lines 23-46), `ALLOWED_RULE_IDS` at line 49 silently rejects the rule and the drift detector never runs. The unit test against the validator function would still pass because the function itself is correct. **Severity:** high. **Mitigation:** the integration test for `mode-drift` must spawn an actual `pretool-task` hook invocation against a fixture root with known drift and assert on the block exit, not call the validator function directly.

2. **CRLF preservation in migration.** Windows-checked-out repos have CRLF line endings. The migration regex `/^mode:\s*.+?\s*\n/m` strips through one LF; on a CRLF file, the trailing `\r` may remain. **Mitigation:** use `\r?\n` in the migration regex, or run the whole frontmatter block through `normalizeNewlines` before rewriting. The verification test must include a CRLF fixture. **Severity:** medium.

3. **`active_agent` vs `active_skill` regression risk.** The current `state.schema.yaml` has `active_agent` in `required_fields` (line 8) but live state templates use `active_skill`. The new `state-workspace.schema.yaml` must carry over the same field names verbatim, even though it appears incorrect. Fixing it is out of scope. **Severity:** low if the implementer reads the planning brief's non-goals carefully; high if they "improve" the schema during the split.

4. **Path-aware routing regex narrowness.** The routing regex `\/\.spec\/workspaces\/[^/]+\/orchestrator\/state\.md$` accepts only the canonical path. Test contexts that write to `/tmp/.../some-test-root/.spec/workspaces/<ws>/orchestrator/state.md` should still match because the regex is anchored on `\.spec\/workspaces\/` not on a leading slash. Sandbox test fixtures must verify this. **Mitigation:** the test fixtures in `test-validate-mode-source.ts` use `os.tmpdir()` paths, so the regex must tolerate Windows-normalized paths (`replace(/\\/g, '/')` already covers that). **Severity:** low.

5. **`ensure-spec-exists.ts` cache invalidation.** The migration runs inside `ensureSpecExists()`, which is itself called from inside a hook process. The `_cachedWorkspace` value in `paths.ts` line 17 is process-scoped, so the migration's effect is visible to the same hook invocation. No cross-process cache exists. **Severity:** low; documented for completeness.

6. **`/admin-project-status` runtime reader unknown.** The SKILL.md is descriptor-only (21 lines). The actual reader may live in orchestrator inline behavior. **Mitigation:** Commit 6 step 10 is the grep-then-verify step. If the reader is found to bypass the documented order, the SKILL.md prose alone is insufficient — the reader itself must change. **Severity:** medium until grep concludes.

7. **Migration `corrections.md` format collision.** `corrections.md` is shared with other framework auto-corrections. The migration's one-line format must not clash with existing log conventions. **Mitigation:** prefix each migration entry with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD |` so it is grep-distinguishable. Verify by reading existing `corrections.md` entries in the sandbox first. **Severity:** low.

8. **Test harness `resetWorkspaceCache()` discipline.** Both new test files exercise the workspace cache. Tests must call `resetWorkspaceCache()` between cases (`.claude/hooks/infrastructure/paths.ts` line 369). Forgetting this would let one test's workspace selection leak into the next. **Severity:** medium for test reliability; not a runtime concern.

9. **Doc sweep over-reach.** `concepts.md`, `framework-overview.md`, `llm-context.md`, `architecture.md` may carry vocabulary that is already correct (the planning brief notes the docs already align with Option 1). The sweep should change wording only where it is wrong, not "improve" correct prose. **Mitigation:** diff each doc before commit, verify each change closes a real Doc/Code Tension. **Severity:** low.

# Simpler Alternative

If implementation discovers that the schema split is disproportionately heavy at landing time — e.g., if grep finds many tests or infrastructure files that reference `state.schema.yaml` by name and would need updating — the planning brief's documented fallback applies: keep a single `state.schema.yaml`, demote `mode` from `required_fields` to `optional_fields`, and add a path-conditional rule that requires `mode` only on workspace state files. This eliminates Commit 1's schema-file split and Commit 1 step 4's grep-and-rewrite, at the cost of less structural clarity in the schema and a path-conditional rule that buries the contract inside field-level validation.

The simpler alternative does not change any other commit. Commits 2 through 6 are identical regardless of schema fork.

The simplest possible alternative — keep `mode:` on the root sentinel and add a parity hook that forces all three surfaces to agree on every write — was rejected at the planning phase as Option 2 because it preserves the redundancy that caused the drift.

# Checklist

- [ ] **Commit 1 — Schema split with path-aware routing.**
  - [ ] Create `.claude/schemas/state-root.schema.yaml` (fields: `_schema_version`, `_created_with`, `last_updated`, `workspace`; no `mode`).
  - [ ] Create `.claude/schemas/state-workspace.schema.yaml` (full current `state.schema.yaml` body verbatim, preserve `active_agent` vs `active_skill` drift as-is; this fix does not touch unrelated fields).
  - [ ] Update `.claude/hooks/validation/validate-yaml-frontmatter.ts` `getSchemaForPath()` to route `state.md` by path BEFORE the basename `SCHEMA_MAP` check. Use anchored regexes: `\/\.spec\/workspaces\/[^/]+\/orchestrator\/state\.md$` for workspace; `\/\.spec\/orchestrator\/state\.md$` for root.
  - [ ] Remove the `'state.md': 'state.schema.yaml'` entry from `SCHEMA_MAP` (line 52).
  - [ ] Delete `.claude/schemas/state.schema.yaml`.
  - [ ] Grep `.claude/` for `state.schema.yaml` references and re-point any remaining caller.
  - [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`. Both must pass.
- [ ] **Commit 2 — Workspace runtime template added.**
  - [ ] Create `.claude/workflow/templates/workspace-state-template.md` with the seeded body shown in the recommended direction (mode: direct, last_updated: null, workspace:).
  - [ ] Verify placement is under `.claude/workflow/templates/`, NOT under `.claude/workflow/.spec-template/`.
  - [ ] Verify nothing in `.claude/workflow/templates/` is reachable through `copyFolderSync(templatePath, rootSpecDir())` at `ensure-spec-exists.ts` line 94 (it cannot be; `templatePath = resolveInClaude('workflow', '.spec-template')`).
  - [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`. Both must pass (no behavior change).
- [ ] **Commit 3 — `ensure-spec-exists.ts` repoint plus migration stripper.**
  - [ ] Update `ensure-spec-exists.ts` line 105 to set `templateStatePath = resolveInClaude('workflow', 'templates', 'workspace-state-template.md')`.
  - [ ] Add `migrateLegacyRootMode()` helper using the regex sketch in the recommended direction. Use `\r?\n` to tolerate CRLF.
  - [ ] Add `appendCorrectionLog()` helper writing one ISO-8601 line per call to `/.spec/learnings/corrections.md`. Prefix every line with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD |` for grep-friendliness.
  - [ ] Invoke `migrateLegacyRootMode()` at the end of `ensureSpecExists()`, before `return { created }`.
  - [ ] Verify idempotency: a clean root with no `mode:` returns `false`; a freshly migrated root returns `false`; existing root with `mode:` returns `true` once and then `false`.
  - [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`. Both must pass.
- [ ] **Commit 4 — Root template loses `mode:`.**
  - [ ] Edit `.claude/workflow/.spec-template/orchestrator/state.md` to remove line 4 (`mode: direct`).
  - [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`. Both must pass. Fresh-init root state now validates against `state-root.schema.yaml`.
- [ ] **Commit 5 — Drift detector validator and rule.**
  - [ ] Create `.claude/hooks/validation/validate-mode-source.ts` using the shape in the recommended direction.
  - [ ] Create `.claude/hooks/infrastructure/enforcement/rules/mode-drift.ts` using the shape in the recommended direction. Do NOT gate on `isTamdomaSkill`.
  - [ ] Add `'mode-drift': 25` to `RULE_PRIORITIES` in `.claude/hooks/infrastructure/enforcement/engine.ts`. **Critical**: without this entry, `ALLOWED_RULE_IDS` silently rejects the rule.
  - [ ] Create `.claude/hooks/tests/test-validate-mode-source.ts` covering clean fresh init, drifted legacy root, workspace mismatch, workspace-active vs no-workspace, and bootstrap-state cases. Use `resetWorkspaceCache()` between cases.
  - [ ] Create `.claude/hooks/tests/test-migrate-mode-source.ts` covering legacy root migration, idempotency on clean root, no-op on freshly migrated root, and field preservation across the rewrite. Include a CRLF fixture.
  - [ ] Add at least one integration test that spawns the actual `pretool-task` hook against a fixture root and asserts on the block exit, to verify the rule is loaded by `engine.ts` and not silently rejected by `ALLOWED_RULE_IDS`.
  - [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`. All tests must pass.
- [ ] **Commit 6 — SKILL.md ownership declarations, docs, reference-index parity, verification.**
  - [ ] Update `admin-project-init/SKILL.md` Step 2 and Terminal State with `Owns / Does not write` declaration.
  - [ ] Update `admin-activate-workspace/SKILL.md` Step 6 and Acceptance Criteria.
  - [ ] Update `admin-select-blueprint/SKILL.md` Step 4 and Step 5 plus Acceptance Criteria.
  - [ ] Update `admin-project-status/SKILL.md` description and add a Process section.
  - [ ] Update `.claude/workflow/orchestrator/state-and-modes.md` with a `## Source Of Truth` section.
  - [ ] Update `.claude/workflow/orchestrator/startup.md` line 25.
  - [ ] Update `.claude/workflow/templates/state-template.md`: remove `mode: blueprint` from root example; add labeled workspace-state sibling.
  - [ ] Update `.claude/docs/reference-index.md` for the new validator, the two new schemas, and the new workspace template.
  - [ ] Sweep `.claude/docs/concepts.md`, `framework-overview.md`, `llm-context.md`, `architecture.md` for stale `mode` source-of-truth wording.
  - [ ] Grep `.claude/workflow/` and `.claude/skills/admin-project-status/` for the live runtime reader of project status. If grep finds a reader bypassing the documented order, update it in this commit.
  - [ ] Grep `.claude/hooks/` and `.claude/skills/` for `state\.md.*mode` and `mode.*state\.md` patterns. Re-point stragglers.
  - [ ] Manual end-to-end fresh-sandbox verification (the three acceptance gates above).
  - [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify` once more.

## Rebuttal Addendum

This rebuttal targets only Codex's independent implementation position in `implementation/codex.md`. It does not respond to Codex's rebuttal addendum (which is pending and not part of the input set per the Standard Review Sequence step 4).

### Where the two positions agree (no fork)

The convergence is extensive and reflects shared live-code evidence, not derivation in either direction. Both positions independently land on:

- The same contract: Option 1 with `/.spec/config.md` authoritative, root sentinel without `mode:`, workspace `mode:` as a permanent derived Blueprint-mode discriminator.
- The B1 placement: `.claude/workflow/templates/workspace-state-template.md`, outside `.spec-template/` to avoid the `copyFolderSync` leak at `.claude/hooks/infrastructure/ensure-spec-exists.ts` line 94.
- The schema split with path-aware routing in `validate-yaml-frontmatter.ts` `getSchemaForPath()` BEFORE the basename `SCHEMA_MAP` lookup; both note that splitting without path-aware routing is a partial implementation.
- The migration helper integrated into `ensureSpecExists()`, scoped to stripping legacy root-sentinel `mode:` and logging the original value to `/.spec/learnings/corrections.md`. Never hard-fails on the legacy field.
- The PreToolUse Task-spawn drift detector wired through the existing enforcement engine, with the validator at `.claude/hooks/validation/validate-mode-source.ts` and the rule under `.claude/hooks/infrastructure/enforcement/rules/`.
- The `RULE_PRIORITIES` allowlist requirement: Codex independently flagged this as the highest implementation risk ("the current rule engine silently ignores rule files whose ids are not in `RULE_PRIORITIES`, so the implementation must add both the rule file and the priority entry"). Claude's position raised the same constraint with the same severity. The independent convergence on this risk reinforces that it is real and not a Claude-only finding.
- The two error codes: `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD`, `MODE_DRIFT_WORKSPACE_VS_CONFIG`. Both positions require the messages to name the field, the file paths, and the observed values.
- Preservation of workspace `mode:` readers (`posttool-task.ts`, `phase-actor.ts`, phase-sequence enforcement, parallel-execution paths). Both positions explicitly reject "over-editing hook readers."
- Init-lifecycle SKILL.md updates with `Owns` / `Does not write` declarations, plus the `admin-project-status` runtime-reader grep step.
- Reference-index parity at `.claude/docs/reference-index.md` for the new validator, the new schema files, and the new workspace template.
- The simpler-alternative fallback: single `state.schema.yaml` with `mode` as optional plus a path-conditional rule, triggered when the schema split proves disproportionate.

### Where the positions diverge

**Fork 1 — Workspace template seed value: `mode: direct` versus `mode: blueprint`.** Codex's checklist item at line 39 of `implementation/codex.md` says: "Add `.claude/workflow/templates/workspace-state-template.md` with the workspace runtime fields, including derived `mode: blueprint`." Claude's position says the template body must carry `mode: direct`. This is a real fork on host-codebase grounds and Codex's framing is technically incorrect given the seeding timing.

The lifecycle ordering is: `admin-activate-workspace` writes `workspace: <name>` to the root sentinel. The next time any hook runs, `ensure-spec-exists.ts` seeds `/.spec/workspaces/<name>/orchestrator/state.md` from the new template. Only later does the user (optionally) run `admin-select-blueprint`, which Step 4 flips `/.spec/config.md` to `mode: blueprint` and Step 5 overwrites the workspace state with the full workspace shape (including `mode: blueprint`).

In the window between activation and blueprint selection — which can be an arbitrary number of operations — `/.spec/config.md` is still `mode: direct` (the default from `.claude/workflow/.spec-template/config.md`). If the workspace template seeds `mode: blueprint`, the drift detector hard-fails `MODE_DRIFT_WORKSPACE_VS_CONFIG` on the very next Task spawn because workspace `mode: blueprint` disagrees with config `mode: direct`. The user would see the framework hard-fail immediately after `admin-activate-workspace` and before `admin-select-blueprint` — a regression introduced by the fix itself.

The correct seed value is `mode: direct`, mirroring today's `.spec-template/orchestrator/state.md` body. This passes the parity check at activation time. When `admin-select-blueprint` Step 5 fires, it overwrites the file (it does not edit individual fields; per `.claude/skills/admin-select-blueprint/SKILL.md` lines 49-58 it writes a full YAML frontmatter block to `specPath('orchestrator', 'state.md')`). The full overwrite includes `mode: blueprint`, which now matches the also-just-flipped `/.spec/config.md`. Parity is preserved at every observable moment.

Net effect: Claude's position holds. The workspace template body shown in Commit 2 of Claude's Recommended Direction stays: `mode: direct, last_updated: null, workspace:`. Codex's "including derived `mode: blueprint`" wording is incorrect and would produce a self-inflicted hard-fail.

**Fork 2 — Doc ordering: source-of-truth docs first versus last.** Codex's item 1 lists "Update the source-of-truth documentation first" (state-and-modes.md, startup.md). Claude's position lumps all docs into Commit 6 (last). The right answer is mixed, and Codex's instinct is partially correct.

Two classes of doc edits in this fix have different ordering constraints:

- **Contract-establishing edits.** `.claude/workflow/orchestrator/state-and-modes.md` (new `## Source Of Truth` section) and `.claude/workflow/orchestrator/startup.md` line 25 wording-tighten. These name no new file paths; they establish the contract abstractly. They can land in any commit, including Commit 1, without breaking `bun run hooks:verify`.
- **Reference-binding edits.** `.claude/docs/reference-index.md` must reference the new validator path, the two new schema paths, and the new workspace-template path. `.claude/workflow/templates/state-template.md` references the new shape distinction. The four SKILL.md updates reference live behavior that doesn't fully exist until Commits 1-5 are in. These edits cannot land before the referenced surfaces exist, or the framework's own reference-index parity discipline would be violated mid-commit.

So Codex's instinct that state-and-modes.md and startup.md belong earlier is correct on host-codebase grounds, but its blanket "documentation first" framing oversimplifies. The refinement: state-and-modes.md and startup.md may land as part of Commit 1 (or a separate Commit 0) without issue; the reference-index, state-template, and four SKILL.md edits must stay in the last commit to preserve reference-index parity at every commit boundary.

The Recommended Direction's Commit 6 remains correct for the reference-binding subset. The contract-establishing subset (state-and-modes.md, startup.md) is moved up in priority and may land alongside Commit 1 or earlier; this is a minor refinement, not a refutation of Claude's commit-boundary discipline. The Checklist already lists both as Commit 6 items; an implementer following the Recommended Direction can lift state-and-modes.md and startup.md into Commit 1 if the contract-first ordering is preferred. Either ordering is safe; Codex's framing is accepted as the cleaner default.

### Accepted refinements from Codex (mutual reinforcement, not forks)

These are points where Codex articulated something more crisply than Claude's position, and Claude accepts the sharper framing into the execution contract:

- **Migration scope discipline.** Codex's Risk 3: "Migration should strip only legacy root-sentinel `mode:` and log the original value; it should not silently rewrite workspace `mode:` mismatches. The PreToolUse drift detector should still hard-fail `MODE_DRIFT_WORKSPACE_VS_CONFIG` when workspace runtime state disagrees with config." Claude's `migrateLegacyRootMode()` sketch is already scoped to root-sentinel-only by construction (the function name, the regex anchor, the file path are all root-only), but Codex's articulation makes the invariant explicit. **Accepted as an explicit invariant of Commit 3:** the migration never touches workspace state; workspace drift is always surfaced by the drift detector, never silently healed. This guards against a future implementer "improving" the migration to also fix workspace mismatch.
- **Schema-split fallback trigger framing.** Codex frames the fallback as triggered by path-router correctness concerns: "it is safer than shipping a broken path router." Claude's position framed it as triggered by external-reference burden ("disproportionately heavy at landing time"). Codex's framing is the more important one — path-router correctness is the deeper risk. **Accepted into the Simpler Alternative section's trigger criteria:** the fallback is invoked when grep finds either disproportionate external references OR when path-router correctness becomes hard to prove. Either trigger is sufficient.
- **`implementation/plan.md` rewrite obligation.** Codex's checklist item 1: "Rewrite `implementation/plan.md` before execution so it no longer says 'Awaiting planning synthesis'." This is what the implementation synthesis pass does (per the Standard Review Sequence) and Claude's position implicitly assumes it; Codex makes the assumption explicit. **Accepted as an implicit pre-execution prerequisite** that is satisfied by the synthesis pass before the issue-root prefix advances to `I-ready`.

### Where Claude's additions stand defensible

Codex's position is sound on every major contract decision. Claude's value-add over Codex's position is mechanical detail that Codex did not include but that an executor needs:

- **Six-commit landing order with per-commit `bun run hooks:verify` discipline.** Codex's "dependency order" 7-step list is correct in dependency direction but doesn't tie each step to a commit boundary that the verification scripts can pass. Claude's position names the exact failure window: if the template loses `mode:` before the schema split + path-aware routing lands, every fresh `admin-project-init` produces a root sentinel that fails `state.schema.yaml`'s `required_fields` check at line 5-6 of `.claude/schemas/state.schema.yaml`. This commit-boundary discipline is a defensible Claude addition.
- **`RULE_PRIORITIES` priority number (25).** Claude specifies `'mode-drift': 25`. Codex says "allowlisted in `RULE_PRIORITIES`" without a number. The priority placement matters because `mode-drift` is a schema/contract rule (band 20-29) and must sit alongside `phase-sequence: 21`, `library-injection: 22`, `manifest-enforcement: 23`, `context-embed: 24` rather than in the execution band (30-39) or the critical-blocker band (10-19). The number 25 is the natural slot.
- **`isTamdomaSkill` non-gating decision.** Claude's position notes that `mode-drift` must NOT gate on `isTamdomaSkill(invocation)` because drift is a file-state contract, not a skill-identity contract. Codex's position does not address gating, which leaves the implementer to make the call from `phase-sequence.ts`'s pattern alone — and `phase-sequence.ts` does gate on `isTamdomaSkill`. Without an explicit no-gate directive, an implementer following the established rule pattern verbatim would copy the gating and silently disable drift detection for non-Tamdoma utility skills. Claude's explicit no-gate directive is a defensible addition.
- **CRLF tolerance via `\r?\n` in the migration regex.** Windows-checked-out repos (this one, for example) carry CRLF line endings. Without `\r?\n`, the migration regex strips through one LF and leaves a trailing `\r`. Codex's position doesn't address CRLF. Claude's defense stands.
- **Integration test must spawn actual `pretool-task` hook, not call validator directly.** Claude's checklist item explicitly requires a test that spawns the real hook and asserts on the block exit, to catch the silent-skip failure mode if the `RULE_PRIORITIES` registration is forgotten. Codex's checklist says "tests for ... validator enforcement registration" without specifying that the test must use the actual hook entry point. This is a meaningful defense: a unit test on `validateModeSource()` alone would not fail if the rule is silently rejected at engine load time.
- **Workspace template body content and seeding timing rationale.** Claude's Commit 2 spells out the template body verbatim and the timing rationale (`mode: direct` because seeding precedes blueprint selection). This is what surfaced Fork 1 above; Codex's silence on the seed value is what made Fork 1 a real disagreement.

### Net effect on Claude's recommended direction

The recommended direction in this consultant file stands with two adjustments rolled in from Codex's accepted refinements:

1. **Migration scope discipline made explicit.** Commit 3's `migrateLegacyRootMode()` description is updated in spirit (the regex and call site are already root-only) to record the invariant that the migration never touches workspace state. Workspace drift is always surfaced by the drift detector and is never silently healed by the migration. This is a documentation-of-intent edit, not a code change; the existing implementation already enforces it by construction.
2. **Schema-split fallback trigger broadened.** The Simpler Alternative section's trigger criterion accepts Codex's path-router-correctness framing alongside Claude's external-reference burden framing. Either is sufficient to invoke the fallback.

No checklist items are added; no checklist items are removed. The two real forks resolve as follows:

- **Fork 1** (workspace template seed value): Claude's `mode: direct` wins on host-codebase grounds. Codex's "including derived `mode: blueprint`" wording is technically incorrect and would cause a self-inflicted `MODE_DRIFT_WORKSPACE_VS_CONFIG` between activation and blueprint selection.
- **Fork 2** (doc ordering): refinement, not a true fork. State-and-modes.md and startup.md may land in Commit 1 (Codex's instinct); reference-index, state-template.md, and the four SKILL.md updates must stay in Commit 6 (reference-index parity at every commit boundary). Either ordering is safe.

## Addendum Log

- Initial independent implementation position written on 2026-05-14 from `implementation/plan.md` (placeholder shape) and inherited `planning/plan.md` (synthesized planning brief; Option 1 decision, ten workstreams A-J, three Codex technical corrections accepted by Claude in round 2 of planning). Grounding extends planning anchors with direct live-code reads of: `.claude/hooks/infrastructure/ensure-spec-exists.ts` (verified `copyFolderSync` recursive bootstrap path at line 94, shared-template seeding at lines 102-116, the `templatePath` -> `.spec-template/` resolution at line 90), `.claude/hooks/validation/validate-yaml-frontmatter.ts` (verified `SCHEMA_MAP` basename routing at lines 51-56 and the `getSchemaForPath()` basename-first check at lines 89-95), `.claude/hooks/validation/validate-phase-sequence.ts` (verified validator shape that the new mode-source validator follows), `.claude/hooks/validation/validate-state-transition.ts` (verified additional validator shape pattern), `.claude/hooks/infrastructure/enforcement/engine.ts` (verified `RULE_PRIORITIES` table at lines 23-46 and `ALLOWED_RULE_IDS` allowlist at line 49 — **discovered the planning brief's critical omission**: rules whose ID is not in `RULE_PRIORITIES` are silently rejected at load time), `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` (verified rule shape: default export with `id`, `appliesTo`, `run`; verified `isTamdomaSkill` gating pattern and deliberate departure rationale for `mode-drift`), `.claude/hooks/infrastructure/paths.ts` (verified `activeWorkspace()` cache semantics at line 17 and `_cachedWorkspace` cross-process scope; verified `rootSpecPath`, `specPath`, `workspaceSpecDir` resolution semantics), `.claude/hooks/posttool/posttool-task.ts` lines 105-138 (verified workspace `mode:` regex reader at line 125 and default-to-`direct` fallback at line 133 — exactly the silent-default failure mode the migration prevents), `.claude/schemas/state.schema.yaml` (verified `required_fields` at lines 5-10 carries `active_agent` instead of `active_skill`; flagged as scope-discipline guard, out of scope for this fix), `.claude/workflow/.spec-template/orchestrator/state.md` (verified `mode: direct` at line 4 — the leak source), `.claude/workflow/templates/state-template.md` (verified `mode: blueprint` at line 16 in the YAML example — the doc-side leak source), `.claude/skills/admin-project-init/SKILL.md`, `.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/admin-select-blueprint/SKILL.md`, `.claude/skills/admin-project-status/SKILL.md` (verified the four init-lifecycle skills and the descriptor-only nature of `admin-project-status` SKILL.md at 21 lines), `.claude/hooks/tests/test-workspace-state-scoping.ts` (verified test harness pattern: temp-dir repos, `spawnSync` hook invocations, manual `test()`+`assertEqual`, `resetWorkspaceCache()` between cases).
- Vocabulary checked against `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` (consulted indirectly through the planning brief's `## Framework Anchors`; no direct re-read this turn): all uses of `mode`, `Blueprint mode`, `Direct mode`, `root activation sentinel`, `workspace runtime state`, `init lifecycle`, `control plane`, `permanent derived runtime cache`, and `PreToolUse rule on Task spawn` align with the framework's published vocabulary; no new divergences to record.
- Live-code-only additions to the planning brief: (1) the validator-vs-rule two-layer split — planning called for "the validator" but the framework actually has both `.claude/hooks/validation/validate-*.ts` (logic) and `.claude/hooks/infrastructure/enforcement/rules/*.ts` (rule registration), and both must be created; (2) the `RULE_PRIORITIES` allowlist requirement — without `'mode-drift': 25` registered in `engine.ts`, the rule is silently skipped; (3) the deliberate departure from `phase-sequence.ts`'s `isTamdomaSkill` gating because drift is a file-state contract, not a skill-identity contract; (4) the safe commit-landing order (schema first, then template, then ensure-spec-exists repoint+migration, then root-template strip, then validator+rule, then docs) to avoid a fresh-init validation-failure window; (5) the workspace template's seeded content (`mode: direct, last_updated: null, workspace:` — mirroring today's `.spec-template` body because seeding happens before blueprint selection); (6) the migration corrections.md log format prefixed with `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD |` for grep-friendliness; (7) CRLF-tolerance via `\r?\n` in the migration regex; (8) the integration test requirement that asserts on the actual `pretool-task` block exit (not just the validator function's direct return), to detect the silent-skip failure mode if the rule registration is forgotten.
- Owned rebuttal addendum written on 2026-05-14 against Codex's independent implementation position in `implementation/codex.md`. Pursuant to the Standard Review Sequence step 4, the rebuttal targets only Codex's independent position and does not respond to Codex's rebuttal addendum (which is pending). Two real forks identified: (Fork 1) Codex's workspace template seed value of `mode: blueprint` would cause a self-inflicted `MODE_DRIFT_WORKSPACE_VS_CONFIG` hard-fail between `admin-activate-workspace` and `admin-select-blueprint` because `/.spec/config.md` is still `mode: direct` at that lifecycle moment; Claude's `mode: direct` seed wins on host-codebase grounds; (Fork 2) doc ordering refinement — Codex's instinct that source-of-truth docs come first is accepted for `.claude/workflow/orchestrator/state-and-modes.md` and `.claude/workflow/orchestrator/startup.md` (which name no new file paths and may land in Commit 1), but reference-index, state-template, and the four SKILL.md updates must stay in Commit 6 to preserve reference-index parity at every commit boundary. Two refinements accepted from Codex's stronger framings: migration scope discipline made explicit (the migration never touches workspace state; workspace drift is always surfaced by the drift detector, never silently healed); schema-split fallback trigger broadened to include path-router correctness concerns alongside external-reference burden. Convergent confirmation that Codex independently identified the `RULE_PRIORITIES` allowlist constraint as the highest implementation risk, reinforcing the silent-skip failure mode as a real and shared concern, not a Claude-only finding. No checklist items added or removed; the Recommended Direction stands with the two refinements rolled in.
