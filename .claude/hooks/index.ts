/**
 * HOOK ORCHESTRATOR
 *
 * Runs all validation hooks in sequence for Write/Edit operations.
 * If any hook fails, the operation is blocked.
 *
 * Validation order:
 * 0a. Orchestrator work detection and gating prerequisites
 * 0b. Orchestrator work detection
 * 0c. Selection fields guard (orchestrator/state.md; before the orchestrator-owned allowance)
 * 0d. Progression tuple guard (orchestrator/state.md)
 * 1. YAML frontmatter validation
 * 2. .spec/ path validation
 * 3. State transition validation
 * 4. Batch validation
 * 5. Size warning
 * 6. Tool budget validation
 * 6b. Skill naming convention (SKILL.md files, warn-first)
 * 7. Body block validation (content files only)
 * 8. Paragraph rhythm validation (content files only)
 * 9. Section Contract validation (wireframe files only)
 */

import * as fs from 'fs';
import * as path from 'path';
import { ensureSpecExists } from './infrastructure/ensure-spec-exists';
import { validateYamlFrontmatter } from './validation/validate-yaml-frontmatter';
import { validateStateTransition } from './validation/validate-state-transition';
import { validateSpecPath } from './validation/validate-spec-path';
import { validateDeployAccounts } from './validation/validate-deploy-accounts';
import { validatePartnerIdentity } from './validation/validate-partner-identity';
import { validateBatch, checkSingleFileSize } from './validation/validate-batch';
import { validateToolBudget } from './validation/validate-tool-budget';
import { verifyDeliverables, generateExpectedPaths } from './infrastructure/verify-deliverables';
import { validateOrchestratorWork, type WriteCaller } from './validation/validate-orchestrator-work';
import { validateProgressionTuple } from './validation/validate-progression-tuple';
import { validateSelectionFields } from './validation/validate-selection-fields';
import { validateForkScratch } from './validation/validate-fork-scratch';
import { validateLogSize } from './validation/validate-log-size';
import { validateLogRoute } from './validation/validate-log-route';
import { validateBodyBlocks } from './validation/validate-body-blocks';
import { validateSectionContract } from './validation/validate-section-contract';
import { validateSkillNaming } from './validation/skill-naming';
import { getSeverity, isEnabled, shouldBlock, getProfile } from './infrastructure/validation-profile';
import { blockLine, emit, readRequiredHookStdinJson, exitAllow, exitBlock, writeHookSpecificOutput } from './infrastructure/hook-logger';
import { resolveInRepo } from './infrastructure/paths';

import { captureHookStdin } from './posttool/dispatch-costs';
import { leaseNow, refreshLease } from './infrastructure/session-lease';

/**
 * Run all pre-write validations
 */
interface ValidationRun {
  allowed: boolean;
  results: any[];
}

function runProfiledCheck(hookId: string, run: (filePath: string, content: string) => { allowed: boolean }, filePath: string, content: string, results: any[]): boolean {
  if (!isEnabled(hookId)) return true;
  const result = run(filePath, content) as { allowed: boolean; message?: string; fatal?: true; warnings?: string[] };
  results.push({ hook: hookId, ...result });
  if (result.warnings) for (const w of result.warnings) console.warn(w);
  if (!result.allowed) {
    if (result.fatal || shouldBlock(hookId)) return false;
    console.warn('[tamdoma][WARN][' + hookId + '] ' + result.message + ' (profile: ' + getProfile().name + ')');
  }
  return true;
}

function validateProfiledFrontmatter(filePath: string, content: string): ValidationRun {
  const results: any[] = [];
  if (!runProfiledCheck('yaml-frontmatter', validateYamlFrontmatter, filePath, content, results)) return { allowed: false, results };
  return { allowed: true, results };
}

function validatePathStateAndBatch(
  filePath: string,
  content: string,
  previousState: string | undefined
): ValidationRun {
  const results: any[] = [];
  const pathResult = validateSpecPath(filePath);
  results.push({ hook: 'spec-path', ...pathResult });
  if (!pathResult.allowed) return { allowed: false, results };

  const deployAccountsResult = validateDeployAccounts(filePath, content);
  results.push({ hook: 'deploy-accounts', ...deployAccountsResult });
  if (!deployAccountsResult.allowed) return { allowed: false, results };

  const partnerIdentityResult = validatePartnerIdentity(filePath, content);
  results.push({ hook: 'partner-identity', ...partnerIdentityResult });
  if (!partnerIdentityResult.allowed) return { allowed: false, results };

  if (filePath.includes('state.md') && previousState) {
    const transitionResult = validateStateTransition(previousState, content, filePath);
    results.push({ hook: 'state-transition', ...transitionResult });
    if (!transitionResult.allowed) return { allowed: false, results };
  }

  const batchResult = validateBatch(filePath, content);
  results.push({ hook: 'batch', ...batchResult });
  return { allowed: batchResult.allowed, results };
}

function validateWarnings(filePath: string, content: string): ValidationRun {
  const results: any[] = [];
  if (!runProfiledCheck('log-size', validateLogSize, filePath, content, results)) return { allowed: false, results };
  if (!runProfiledCheck('log-route', validateLogRoute, filePath, content, results)) return { allowed: false, results };

  const sizeCheck = checkSingleFileSize(filePath, content);
  if (sizeCheck.shouldWarn) {
    console.warn(sizeCheck.warning);
    results.push({ hook: 'size-warning', warning: sizeCheck.warning });
  }
  const toolBudgetResult = validateToolBudget(filePath, content);
  if (toolBudgetResult.warnings?.length) {
    toolBudgetResult.warnings.forEach((warning: string) => { console.warn(warning); });
    results.push({ hook: 'tool-budget', warnings: toolBudgetResult.warnings, budget: toolBudgetResult.budget });
  }
  const namingResult = validateSkillNaming(filePath, content);
  if (namingResult.warning) {
    console.warn(namingResult.warning);
    results.push({ hook: 'skill-naming', warning: namingResult.warning });
  }
  return { allowed: true, results };
}

function validateContentStructure(filePath: string, content: string): ValidationRun {
  const results: any[] = [];
  const checks = [
    { profile: 'body-blocks', run: validateBodyBlocks },
    { profile: 'section-contract', run: validateSectionContract }
  ];
  for (const check of checks) {
    if (!runProfiledCheck(check.profile, check.run, filePath, content, results)) return { allowed: false, results };
  }
  return { allowed: true, results };
}

function preWriteValidation(filePath: string, content: string, context: { previousState?: string; caller?: WriteCaller; operation?: 'Write' | 'Edit'; targetExists?: boolean } = {}): { allowed: boolean; results: any[] } {
  const results: any[] = [];
  const forkScratchResult = validateForkScratch(filePath, context.caller ?? { agentId: null });
  // Prevents one fork from overwriting another fork's files in the shared
  // session scratchpad. Accepts a fork write under <scratchpad_dir>/<agent_id>/
  // and any write outside the scratchpad.
  if (!forkScratchResult.allowed) {
    results.push({ hook: 'fork-scratch', ...forkScratchResult });
    return { allowed: false, results };
  }
  const operation = context.operation ?? 'Write';
  const selectionResult = validateSelectionFields(filePath, content);
  // Prevents an agent Write or Edit from changing selected_artifact_path,
  // selected_artifact_hash, selection_log or retired_designs on state.md
  // without the checked selection writer. Accepts edits to any other
  // frontmatter field, and a new state.md.
  if (!selectionResult.allowed) {
    results.push({ hook: 'selection-fields', allowed: false, message: selectionResult.reason });
    return { allowed: false, results };
  }
  const orchestratorResult = validateOrchestratorWork(operation, { file_path: filePath, content: content, target_exists: context.targetExists }, context.caller);
  // Prevents the main session from hand-writing a skill's deliverable, log or
  // QA evidence, and a fork from writing outside its declared outputs, writing
  // binary bytes, or overwriting an excluded worker's unconfirmed output.
  // Accepts writes under .spec/orchestrator/, .spec/patches/ and .spec/config.md.
  if (!orchestratorResult.allowed) {
    results.push({ hook: 'orchestrator-work', ...orchestratorResult });
    return { allowed: false, results };
  }
  if (filePath.replace(/\\/g, '/').endsWith('orchestrator/state.md')) {
    const tupleResult = validateProgressionTuple(filePath, content);
    // Prevents an agent Write or Edit from moving blueprint, phase,
    // current_phase_index, phase_entered_at or blueprint_bindings on state.md
    // past the checked progression writers, which would skip phase gates.
    // Accepts edits to any other frontmatter field, and a new state.md.
    if (!tupleResult.allowed) {
      results.push({ hook: 'progression-tuple', ...tupleResult, message: tupleResult.reason });
      return { allowed: false, results };
    }
  }
  const validations = [
    () => validateProfiledFrontmatter(filePath, content),
    () => validatePathStateAndBatch(filePath, content, context.previousState),
    () => validateWarnings(filePath, content),
    () => validateContentStructure(filePath, content)
  ];
  for (const runValidation of validations) {
    const validation = runValidation();
    results.push(...validation.results);
    // Prevents a write from landing past the first refusal of the frontmatter,
    // spec-path, deploy-account, partner-identity, state-transition, batch,
    // log-size, log-route, body-block or section-contract validator; each
    // validator's file names its own outcome. Accepts a profiled check that
    // fails while the active profile makes it warn-only.
    if (!validation.allowed) return { allowed: false, results };
  }
  return { allowed: true, results };
}

/**
 * CLI entry point
 *
 * Supports two modes:
 * 1. Hook invocation (Claude Code): JSON on stdin with tool_name and tool_input
 * 2. Manual invocation: bun .claude/hooks/index.ts <filePath> <content>
 */
if (require.main === module) {
  // The ledger code of a Write/Edit refusal is the bracket code of its own
  // message; a message without one ledgers under the refusing hook's name and
  // gains the prefix so stderr and the ledger diagnostic carry it too.
  function blockCodeAndMessage(failedHook: { hook?: string; message?: string } | undefined, message: string): { code: string; message: string } {
    const match = message.match(/^\[tamdoma\]\[BLOCK\]\[([a-z0-9-]+)\]/);
    if (match) return { code: match[1], message };
    const hook: string = failedHook?.hook ?? 'write-validation';
    return { code: hook, message: `[tamdoma][BLOCK][${hook}] ${message}` };
  }

  function getFilePath(toolInput: any): string {
    return toolInput?.file_path || toolInput?.path || toolInput?.file || '';
  }

  function getContent(toolName: string, toolInput: any, filePath: string): string {
    // Write usually provides full content
    let content: string =
      toolInput?.content ??
      toolInput?.text ??
      toolInput?.file_content ??
      toolInput?.new_content ??
      '';

    // Best-effort for Edit: reconstruct the post-edit content if possible
    if (!content && toolName === 'Edit') {
      try {
        const oldString: string = toolInput?.old_string ?? toolInput?.oldString ?? '';
        const newString: string = toolInput?.new_string ?? toolInput?.newString ?? '';
        const replaceAll: boolean = Boolean(toolInput?.replace_all ?? toolInput?.replaceAll ?? false);

        if (filePath && oldString) {
          const statPath = fs.existsSync(filePath)
            ? filePath
            : resolveInRepo(String(filePath).replace(/^[\\\/]+/, ''));

          if (fs.existsSync(statPath)) {
            const prior = fs.readFileSync(statPath, 'utf8');
            content = replaceAll ? prior.split(oldString).join(newString) : prior.replace(oldString, newString);
          }
        }
      } catch (e) {
        // If we can't reconstruct, fall back to empty content.
      }
    }

    return String(content ?? '');
  }

  function runManualInvocation(args: string[]): void {
    if (args.length < 2) return;
    const result = preWriteValidation(args[0], args[1]);
    if (result.allowed) exitAllow();

    const failedHook = result.results.find((entry: any) => !entry.allowed);
    const rawMessage: string = failedHook?.message || '[tamdoma][BLOCK][write-validation] Write/Edit blocked by validation';
    const refusal = blockCodeAndMessage(failedHook, rawMessage);
    exitBlock({
      rule: 'write-validation',
      code: refusal.code,
      skill: null,
      session: null,
      attempt: null,
      file: args[0],
      diagnostic: refusal.message
    }, refusal.message);
  }

  (async () => {
    const specResult = ensureSpecExists();
    if (specResult.warning) throw new Error(`Spec initialization failed: ${specResult.warning}`);
    runManualInvocation(process.argv.slice(2));

    const stdinResult = await readRequiredHookStdinJson();
    // Prevents a Write or Edit from landing with every validation skipped
    // because the hook could not parse its stdin. Accepts valid input for any
    // tool, since tools other than Write and Edit exit allow.
    if (!stdinResult.ok) {
      const meta: Record<string, unknown> = { script: 'index.ts', error: stdinResult.error.message };
      emit('BLOCK', 'hook-input-invalid', 'Write/Edit enforcement hook received invalid stdin JSON', meta);
      exitBlock({
        rule: 'hook-input',
        code: 'hook-input-invalid',
        skill: null,
        session: null,
        attempt: null,
        file: null,
        diagnostic: blockLine('hook-input-invalid', 'Write/Edit enforcement hook received invalid stdin JSON', meta)
      });
    }

    captureHookStdin('pretool-write', stdinResult.data.raw);

    if (stdinResult.data.sessionId !== null) {
      try { refreshLease(stdinResult.data.sessionId, leaseNow()); } catch {}
    }

    // Hook invocation (Claude Code): JSON on stdin
    if (stdinResult.data.toolName) {
      const { toolName, toolInput } = stdinResult.data;

      // Settings routes only Write/Edit here, but keep it robust.
      if (toolName !== 'Write' && toolName !== 'Edit') {
        exitAllow();
      }

      const filePath = getFilePath(toolInput);
      const content = getContent(toolName, toolInput, filePath);
      const raw = stdinResult.data.raw;
      let targetExists: boolean | undefined = undefined;
      try {
        if (filePath) {
          if (fs.existsSync(filePath)) {
            targetExists = true;
          } else {
            let rel: string = String(filePath);
            const bs: string = String.fromCharCode(92);
            while (rel.length > 0 && (rel.charAt(0) === '/' || rel.charAt(0) === bs)) {
              rel = rel.slice(1);
            }
            targetExists = fs.existsSync(resolveInRepo(rel));
          }
        }
      } catch {
        targetExists = undefined;
      }
      const result = preWriteValidation(filePath, content, {
        caller: {
          agentId: stdinResult.data.agentId,
          sessionId: stdinResult.data.sessionId,
          scratchpadDir: typeof raw.scratchpad_dir === 'string' ? raw.scratchpad_dir : null,
          transcriptPath: typeof raw.transcript_path === 'string' ? raw.transcript_path : null,
          cwd: stdinResult.data.cwd
        },
        operation: toolName as 'Write' | 'Edit',
        targetExists: targetExists
      });
      if (result.allowed) {
        const advisory = result.results.find(
          (entry: { hook: string; advisory?: string }) => entry.hook === 'spec-path' && entry.advisory
        )?.advisory;
        if (advisory) {
          writeHookSpecificOutput('PreToolUse', { additionalContext: advisory }, advisory);
        }
        exitAllow();
      }

      const failedHook = result.results.find((r: any) => !r.allowed);
      const rawMessage: string = failedHook?.message || '[tamdoma][BLOCK][write-validation] Write/Edit blocked by validation';
      const refusal = blockCodeAndMessage(failedHook, rawMessage);
      exitBlock({
        rule: 'write-validation',
        code: refusal.code,
        skill: null,
        session: stdinResult.data.sessionId,
        attempt: typeof raw.tool_use_id === 'string' ? raw.tool_use_id : null,
        file: filePath,
        diagnostic: refusal.message
      }, refusal.message);
    }

    exitAllow();
  })().catch((error) => {
    // Prevents a Write or Edit from landing unvalidated when .spec/ setup or a
    // validator throws. Accepts a failed lease refresh or target-exists probe,
    // which are swallowed above.
    const meta: Record<string, unknown> = { script: 'index.ts', error: (error as Error).message };
    emit('BLOCK', 'pretool-write-error', 'Write/Edit pre-enforcement error, blocking', meta);
    exitBlock({
      rule: 'fail-closed',
      code: 'pretool-write-error',
      skill: null,
      session: null,
      attempt: null,
      file: null,
      diagnostic: blockLine('pretool-write-error', 'Write/Edit pre-enforcement error, blocking', meta)
    });
  });
}

export { preWriteValidation, verifyDeliverables, generateExpectedPaths };
