/**
 * HOOK ORCHESTRATOR
 *
 * Runs all validation hooks in sequence for Write/Edit operations.
 * If any hook fails, the operation is blocked.
 *
 * Validation order:
 * 0a. Orchestrator work detection and gating prerequisites
 * 0b. Orchestrator work detection
 * 1. Placeholder validation
 * 2. YAML frontmatter validation
 * 3. .spec/ path validation
 * 4. State transition validation
 * 5. Batch validation
 * 6. Size warning
 * 7. Tool budget validation
 * 7b. Skill naming convention (SKILL.md files, warn-first)
 * 8. Body block validation (content files only)
 * 9. Paragraph rhythm validation (content files only)
 * 10. Section Contract validation (wireframe files only)
 */

import * as fs from 'fs';
import * as path from 'path';
import { ensureSpecExists } from './infrastructure/ensure-spec-exists';
import { validatePlaceholders } from './validation/validate-placeholders';
import { validateYamlFrontmatter } from './validation/validate-yaml-frontmatter';
import { validateStateTransition } from './validation/validate-state-transition';
import { validateSpecPath } from './validation/validate-spec-path';
import { validateBatch, checkSingleFileSize } from './validation/validate-batch';
import { validateToolBudget } from './validation/validate-tool-budget';
import { verifyDeliverables, generateExpectedPaths } from './infrastructure/verify-deliverables';
import { validateOrchestratorWork } from './validation/validate-orchestrator-work';
import { validateLogSize } from './validation/validate-log-size';
import { validateBodyBlocks } from './validation/validate-body-blocks';
import { validateParagraphRhythm } from './validation/validate-paragraph-rhythm';
import { validateSectionContract } from './validation/validate-section-contract';
import { validateSkillNaming } from './validation/skill-naming';
import { getSeverity, isEnabled, shouldBlock, getProfile } from './infrastructure/validation-profile';
import { emit, readRequiredHookStdinJson, exitAllow, exitBlock } from './infrastructure/hook-logger';
import { resolveInRepo } from './infrastructure/paths';

import { updateToolCallCount } from './infrastructure/hook-state';

/**
 * Run all pre-write validations
 */
function preWriteValidation(filePath: string, content: string, context: { previousState?: string } = {}): { allowed: boolean; results: any[] } {
  const results: any[] = [];

  // 0a. Orchestrator work detection (BLOCKING)
  // Prevents orchestrator from writing to deliverables/ and logs/ paths
  const orchestratorResult = validateOrchestratorWork('Write', { file_path: filePath });
  if (!orchestratorResult.allowed) {
    results.push({ hook: 'orchestrator-work', ...orchestratorResult });
    return { allowed: false, results };
  }

  // Track tool calls for pending log read enforcement
  updateToolCallCount();

  // 1. Placeholder validation (profile-aware)
  if (isEnabled('placeholders')) {
    const placeholderResult = validatePlaceholders(filePath, content);
    results.push({ hook: 'placeholders', ...placeholderResult });
    if (!placeholderResult.allowed) {
      if (shouldBlock('placeholders')) {
        return { allowed: false, results };
      } else {
        // Downgrade to warning based on profile
        console.warn(`[tamdoma][WARN][placeholders] ${placeholderResult.message} (profile: ${getProfile().name})`);
      }
    }
  }

  // 2. YAML frontmatter validation (profile-aware)
  if (isEnabled('yaml-frontmatter')) {
    const yamlResult = validateYamlFrontmatter(filePath, content);
    results.push({ hook: 'yaml-frontmatter', ...yamlResult });
    if (!yamlResult.allowed) {
      if (yamlResult.fatal || shouldBlock('yaml-frontmatter')) {
        return { allowed: false, results };
      } else {
        console.warn(`[tamdoma][WARN][yaml-frontmatter] ${yamlResult.message} (profile: ${getProfile().name})`);
      }
    }
  }

  // 3. .spec/ path validation
  const pathResult = validateSpecPath(filePath);
  results.push({ hook: 'spec-path', ...pathResult });
  if (!pathResult.allowed) {
    return { allowed: false, results };
  }

  // 4. State transition validation (only for state.md)
  if (filePath.includes('state.md') && context.previousState) {
    const transitionResult = validateStateTransition(
      context.previousState,
      content
    );
    results.push({ hook: 'state-transition', ...transitionResult });
    if (!transitionResult.allowed) {
      return { allowed: false, results };
    }
  }

  // 5. Batch validation (for batch files and manifests)
  const batchResult = validateBatch(filePath, content);
  results.push({ hook: 'batch', ...batchResult });
  if (!batchResult.allowed) {
    return { allowed: false, results };
  }

  // 5b. Log size validation (R3 - keeps orchestrator context clean, profile-aware)
  if (isEnabled('log-size')) {
    const logSizeResult = validateLogSize(filePath, content);
    results.push({ hook: 'log-size', ...logSizeResult });
    if (logSizeResult.warnings) {
      logSizeResult.warnings.forEach((w: string) => console.warn(w));
    }
    if (!logSizeResult.allowed) {
      if (shouldBlock('log-size')) {
        return { allowed: false, results };
      } else {
        console.warn(`[tamdoma][WARN][log-size] ${logSizeResult.message} (profile: ${getProfile().name})`);
      }
    }
  }

  // 6. Size warning for large single files (non-blocking)
  const sizeCheck = checkSingleFileSize(filePath, content);
  if (sizeCheck.shouldWarn) {
    console.warn(sizeCheck.warning);
    results.push({ hook: 'size-warning', warning: sizeCheck.warning });
  }

  // 7. Tool budget validation for SKILL.md files (non-blocking, warnings only)
  const toolBudgetResult = validateToolBudget(filePath, content);
  if (toolBudgetResult.warnings && toolBudgetResult.warnings.length > 0) {
    toolBudgetResult.warnings.forEach((w: string) => console.warn(w));
    results.push({
      hook: 'tool-budget',
      warnings: toolBudgetResult.warnings,
      budget: toolBudgetResult.budget
    });
  }

  // 7b. Skill naming convention validation for SKILL.md files (non-blocking, warnings only)
  const namingResult = validateSkillNaming(filePath, content);
  if (namingResult.warning) {
    console.warn(namingResult.warning);
    results.push({
      hook: 'skill-naming',
      warning: namingResult.warning
    });
  }

  // 8. Body block validation (content files only, profile-aware)
  // Source: Rigid Content Structure Fix - ensures each H2 section has at least one body block
  if (isEnabled('body-blocks')) {
    const bodyBlockResult = validateBodyBlocks(filePath, content);
    results.push({ hook: 'body-blocks', ...bodyBlockResult });
    if (!bodyBlockResult.allowed) {
      if (shouldBlock('body-blocks')) {
        return { allowed: false, results };
      } else {
        console.warn(`[tamdoma][WARN][body-blocks] ${bodyBlockResult.message} (profile: ${getProfile().name})`);
      }
    }
  }

  // 9. Paragraph rhythm validation (content files only, profile-aware)
  // Source: Rigid Content Structure Fix - prevents walls of text, enforces readability
  if (isEnabled('paragraph-rhythm')) {
    const rhythmResult = validateParagraphRhythm(filePath, content);
    results.push({ hook: 'paragraph-rhythm', ...rhythmResult });
    if (!rhythmResult.allowed) {
      if (shouldBlock('paragraph-rhythm')) {
        return { allowed: false, results };
      } else {
        console.warn(`[tamdoma][WARN][paragraph-rhythm] ${rhythmResult.message} (profile: ${getProfile().name})`);
      }
    }
  }

  // 10. Section Contract validation (wireframe files only, profile-aware)
  // Source: Rigid Content Structure Fix - ensures wireframes use Section Skeleton Contract format
  if (isEnabled('section-contract')) {
    const contractResult = validateSectionContract(filePath, content);
    results.push({ hook: 'section-contract', ...contractResult });
    if (!contractResult.allowed) {
      if (shouldBlock('section-contract')) {
        return { allowed: false, results };
      } else {
        console.warn(`[tamdoma][WARN][section-contract] ${contractResult.message} (profile: ${getProfile().name})`);
      }
    }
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
          const statPath = /^[\\\/]/.test(filePath)
            ? resolveInRepo(String(filePath).replace(/^[\\\/]+/, ''))
            : filePath;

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

  (async () => {
    const specResult = ensureSpecExists();
    if (specResult.warning) throw new Error(`Spec initialization failed: ${specResult.warning}`);
    const args = process.argv.slice(2);
    if (args.length >= 2) {
      const result = preWriteValidation(args[0], args[1]);
      if (result.allowed) exitAllow();

      const failedHook = result.results.find((r: any) => !r.allowed);
      exitBlock(failedHook?.message || '[tamdoma][BLOCK] Write/Edit blocked by validation');
    }

    const stdinResult = await readRequiredHookStdinJson();
    if (!stdinResult.ok) {
      emit('BLOCK', 'hook-input-invalid', 'Write/Edit enforcement hook received invalid stdin JSON', {
        script: 'index.ts',
        error: stdinResult.error.message
      });
      exitBlock();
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

      const result = preWriteValidation(filePath, content);
      if (result.allowed) exitAllow();

      const failedHook = result.results.find((r: any) => !r.allowed);
      exitBlock(failedHook?.message || '[tamdoma][BLOCK] Write/Edit blocked by validation');
    }

    exitAllow();
  })().catch((error) => {
    emit('BLOCK', 'pretool-write-error', 'Write/Edit pre-enforcement error, blocking', {
      script: 'index.ts',
      error: (error as Error).message
    });
    exitBlock();
  });
}

export { preWriteValidation, verifyDeliverables, generateExpectedPaths };
