#!/usr/bin/env bun
/**
 * PRETOOL SKILL HOOK (CC2.x Skill Tool Enforcement)
 *
 * Validates Skill tool invocations using the v2 consolidated enforcement engine.
 * Uses structured inputs (handoff JSON) for clean enforcement:
 * - No prompt text parsing (uses tool_input.skill and tool_input.args)
 * - Handoff JSON provides all context (phase, inputs, outputs)
 * - Same enforcement behaviors: checkpoint, log read, and phase sequence
 */

import * as fs from 'fs';
import * as path from 'path';
import { emit, readRequiredHookStdinJson, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import { classifyBrowserSkillName } from '../infrastructure/browser-policy';
import { getSkillByName } from '../infrastructure/skill-registry';
import { repoRoot, resolveRepoPathField } from '../infrastructure/paths';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { captureHookStdin } from '../posttool/dispatch-costs';
import { claimSlotDispatch, isSlotSkillName, releaseSlotDispatch } from '../infrastructure/hook-state';
import type { EnforcementResult, NormalizedInvocation } from '../types';

const DONE_LOG_RESULTS: ReadonlySet<string> = new Set(['done', 'partial']);
const DONE_LOG_STATUSES: ReadonlySet<string> = new Set(['success', 'partial']);

async function main(): Promise<void> {
  const stdinResult = await readRequiredHookStdinJson();
  if (!stdinResult.ok) {
    emit('BLOCK', 'hook-input-invalid', 'Skill enforcement hook received invalid stdin JSON', {
      script: 'pretool-skill.ts',
      error: stdinResult.error.message
    });
    exitBlock();
  }

  try {
    const { toolName, toolInput, sessionId } = stdinResult.data;
    captureHookStdin('pretool', stdinResult.data.raw);

    // Only validate Skill tool
    if (toolName !== 'Skill') {
      exitAllow();
    }

    const skillName: string = (toolInput.skill as string) || '';
    const browserDecision = classifyBrowserSkillName(skillName);

    // Must be a framework skill (registry-based check)
    const skill = getSkillByName(skillName);
    if (!skill && browserDecision.status !== 'blocked') {
      exitAllow(); // Allow non-framework skills without enforcement
    }

    const { normalizeInvocation, runEnforcement, formatResult } = require('../infrastructure/enforcement');

    const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);

    const { validateResumeDispatch } = require('../validation/validate-orchestrator-work');
    const resumeDispatchResult = validateResumeDispatch(invocation.handoffPath, skillName);
    if (!resumeDispatchResult.allowed) {
      console.error(resumeDispatchResult.message || '[tamdoma][BLOCK][resume-dispatch] Skill dispatch blocked by Workspace Resume State freshness gate');
      exitBlock();
    }

    // Reject dispatch when the declared log path already holds a DONE log.
    const declaredLogPath = invocation.handoff?.outputs?.log_path;
    if (typeof declaredLogPath === 'string' && declaredLogPath.trim() !== '') {
      const resolvedLogPath = resolveRepoPathField(declaredLogPath);
      if (fs.existsSync(resolvedLogPath)) {
        const frontmatter = extractFrontmatter(fs.readFileSync(resolvedLogPath, 'utf8'));
        const done = frontmatter !== null && !isFrontmatterError(frontmatter)
          && (DONE_LOG_RESULTS.has(String(frontmatter.result ?? '').toLowerCase())
            || DONE_LOG_STATUSES.has(String(frontmatter.status ?? '').toLowerCase()));
        if (done) {
          emit('BLOCK', 'log-collision', 'Declared log path already holds a DONE log', {
            script: 'pretool-skill.ts',
            path: declaredLogPath
          });
          exitBlock();
        }
      }
    }

    // Create declared output dirs before enforcement so skills can write into them.
    if (invocation.handoff) {
      const outputs = invocation.handoff.outputs;
      for (const target of [outputs?.deliverable_dir, outputs?.log_path ? path.posix.dirname(outputs.log_path) : undefined]) {
        if (typeof target !== 'string' || target.trim() === '') continue;
        const resolved = resolveRepoPathField(target);
        const relative = path.relative(repoRoot(), resolved);
        if (relative.startsWith('..') || path.isAbsolute(relative)) {
          emit('WARN', 'handoff-output-dir-escapes-repo', 'Declared output directory resolves outside the repo root; skipping creation', {
            script: 'pretool-skill.ts',
            path: target
          });
          continue;
        }
        try {
          fs.mkdirSync(resolved, { recursive: true });
        } catch (mkdirError) {
          emit('WARN', 'handoff-output-dir-create-failed', 'Could not create declared output directory', {
            script: 'pretool-skill.ts',
            path: target,
            error: (mkdirError as Error).message
          });
        }
      }
    }

    let claimedSlot = false;
    try {
      const rawToolUseId = stdinResult.data.raw.tool_use_id;
      const toolUseId = typeof rawToolUseId === 'string' ? rawToolUseId : undefined;
      if (isSlotSkillName(skillName) && invocation.handoff && invocation.handoffPath && typeof sessionId === 'string' && sessionId !== '') {
        claimSlotDispatch({
          session_id: sessionId,
          slot: skillName,
          worker: invocation.handoff.skill ?? '',
          handoff_path: invocation.handoffPath,
          tool_use_id: toolUseId
        });
        claimedSlot = true;
      }
      const result: EnforcementResult = await runEnforcement(invocation, { phase: 'pre', sessionId });

      // Handle blocks
      if (!result.allowed) {
        if (claimedSlot && typeof sessionId === 'string' && sessionId !== '') {
          releaseSlotDispatch(sessionId, skillName);
        }
        exitBlock(formatResult(result));
      }

      // Forked skill workers write declared outputs directly; grant the Skill lane its declared-output window.
      if (invocation.handoffPath && invocation.handoff) {
        const { openDeclaredOutputAuthority } = require('./declared-output-window') as typeof import('./declared-output-window');
        openDeclaredOutputAuthority(invocation.handoffPath, invocation.handoff, {
          sessionId,
          skillName,
          toolUseId
        });
      }

      exitAllow();
    } catch (enforcementErr) {
      if (claimedSlot && typeof sessionId === 'string' && sessionId !== '') {
        releaseSlotDispatch(sessionId, skillName);
      }
      // Enforcement errors (including state write failures) fail closed
      console.error(`[pretool-skill] Enforcement error, blocking: ${(enforcementErr as Error).message}`);
      exitBlock();
    }

  } catch (error) {
    emit('BLOCK', 'pretool-skill-error', 'Skill pre-enforcement error, blocking', {
      script: 'pretool-skill.ts',
      error: (error as Error).message
    });
    exitBlock();
  }
}

main();
