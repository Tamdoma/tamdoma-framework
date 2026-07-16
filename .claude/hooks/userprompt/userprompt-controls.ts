#!/usr/bin/env bun
/**
 * USERPROMPT CONTROLS HOOK
 *
 * UserPromptSubmit hook that handles framework control tokens and checkpoint
 * responses without performing arbitrary semantic matching or skill suggestion
 * behavior; compact-class operator language is the one narrow literal-match
 * exception, see ## Compact Boundary Detection below.
 */

import { readHookStdinJson, writeHookSpecificOutput, exitAllow } from '../infrastructure/hook-logger';
import * as fs from 'fs';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { activeWorkspace, specPath } from '../infrastructure/paths';
import { evaluateResumeReadiness, type WorkspaceStateFrontmatter } from '../validation/freshness-predicates';
import { formatInvalidSelection } from '../infrastructure/phase-actor';

/**
 * ## Compact Boundary Detection
 *
 * This literal matcher is the only prompt-language exception in this hook. It
 * warns before operator-initiated compaction when the active workspace is not
 * already parked with a fresh Workspace Resume State. No further literal-match
 * exceptions without an issue authorizing the addition.
 */
function isCompactBoundaryPrompt(prompt: string): boolean {
  return /\bcompact\b/i.test(prompt)
    || /\bcompact the (conversation|context)\b/i.test(prompt)
    || /\bcompact now\b/i.test(prompt)
    || /\blet's compact\b/i.test(prompt);
}

function loadWorkspaceState(): WorkspaceStateFrontmatter | null {
  if (!activeWorkspace()) {
    return null;
  }

  const statePath = specPath('orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    return null;
  }

  const frontmatter = extractFrontmatter(fs.readFileSync(statePath, 'utf8'));
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    return null;
  }

  return frontmatter as WorkspaceStateFrontmatter;
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  try {
    const prompt = String(hookData.raw.prompt || '').trim();
    if (!prompt) {
      exitAllow();
    }

    const {
      getCheckpointGate,
      resolveCheckpointGate,
      setCheckpointOverride,
      resumeCheckpoint,
      setParallelOverride,
      setSpawnOverride,
      confirmIntentGate
    } = require('../infrastructure/hook-state');
    const { emit } = require('../infrastructure/hook-logger');

    const workspaceState = loadWorkspaceState();
    if (workspaceState && isCompactBoundaryPrompt(prompt)) {
      const readiness = workspaceState.workflow_state === 'awaiting_operator_resume'
        ? evaluateResumeReadiness(workspaceState)
        : { ok: false, failed: { predicate: 'workflow_state', message: 'workspace is not awaiting_operator_resume' } };

      if (!readiness.ok) {
        emit('WARN', 'compact-boundary', 'Compact-class prompt before fresh Workspace Resume State', {
          predicate: readiness.failed?.predicate,
          workspace: activeWorkspace()
        });
        writeHookSpecificOutput('UserPromptSubmit', {
          additionalContext: 'Before compacting this workspace, run admin-create-resume-state so the next session can resume from a fresh Workspace Resume State.'
        });
        exitAllow();
      }
    }

    const proceedMatch = prompt.match(/^PROCEED(?:\s+(B\d+))?[.!]?$/i);
    if (proceedMatch) {
      const alias = proceedMatch[1] || null;
      const intentResult = confirmIntentGate({ alias });

      if (intentResult?.ok) {
        const desc = alias
          ? `batch ${alias}`
          : intentResult.gate.scope?.skill || 'spawn';

        emit('INFO', 'intent-gate-confirmed', 'User confirmed intent gate', {
          gateId: intentResult.gate.id,
          alias: intentResult.gate.alias,
          skill: intentResult.gate.scope?.skill,
          batchId: intentResult.gate.scope?.batchId
        });

        writeHookSpecificOutput('UserPromptSubmit', {
          additionalContext: `PROCEED confirmed for ${desc}. Spawn authorized.`
        });
      } else if (!alias) {
        emit('INFO', 'proceed-no-gate', 'PROCEED typed but no pending spawn gate', {});
        writeHookSpecificOutput('UserPromptSubmit', {
          additionalContext: 'PROCEED acknowledged but no pending spawn. Continue normally.'
        });
      } else {
        emit('WARN', 'proceed-invalid-alias', `PROCEED ${alias} did not match any pending batch`, {
          alias
        });
        writeHookSpecificOutput('UserPromptSubmit', {
          additionalContext: `PROCEED ${alias} did not match any pending batch. Check batch ID.`
        });
      }

      exitAllow();
    }

    const checkpointGate = getCheckpointGate();
    if (checkpointGate && (checkpointGate.status === 'awaiting_user' || checkpointGate.status === 'reviewing' || checkpointGate.status === 'changes_requested')) {
      let checkpointAction: string | null = null;
      let contextMessage: string | null = null;

      if (/^(A|APPROVE|APPROVED?)[.!]?$/i.test(prompt)) {
        checkpointAction = 'approve';
        contextMessage = `Checkpoint approved for "${checkpointGate.phase}"; next phase may proceed.`;
      } else if (/^(B|REVIEW)[.!]?$/i.test(prompt)) {
        checkpointAction = 'review';
        contextMessage = `Checkpoint set to reviewing for "${checkpointGate.phase}"; show deliverables to user.`;
      } else if (/^(C|CHANGES?|REVISE|REVISION)[.!]?$/i.test(prompt)) {
        checkpointAction = 'changes';
        contextMessage = `Checkpoint set to changes_requested for "${checkpointGate.phase}"; respawn skill for revisions.`;
      } else if (/^(D|STOP)[.!]?$/i.test(prompt)) {
        checkpointAction = 'stop';
        contextMessage = `Checkpoint stopped for "${checkpointGate.phase}"; workflow paused.`;
      }

      if (checkpointAction) {
        const checkpointResolution = resolveCheckpointGate({ action: checkpointAction });
        if (checkpointResolution.status !== 'resolved') {
          const failureMessage = checkpointResolution.status === 'invalid-selection'
            ? formatInvalidSelection(checkpointResolution)
            : checkpointResolution.status === 'invalid-gate'
              ? checkpointResolution.message
              : `Checkpoint could not be resolved: ${checkpointResolution.reason}`;
          emit('BLOCK', 'checkpoint-resolution-blocked', failureMessage, {
            phase: checkpointGate.phase,
            skill: checkpointGate.skill,
            action: checkpointAction
          });
          writeHookSpecificOutput('UserPromptSubmit', { additionalContext: failureMessage });
          exitAllow();
        }

        emit('INFO', 'checkpoint-resolved', `User responded with ${checkpointAction.toUpperCase()} for checkpoint`, {
          phase: checkpointGate.phase,
          skill: checkpointGate.skill,
          action: checkpointAction
        });

        // contextMessage is always assigned together with checkpointAction above
        writeHookSpecificOutput('UserPromptSubmit', {
          additionalContext: contextMessage!
        });

        exitAllow();
      }
    }

    if (/^RESUME[.!]?$/i.test(prompt)) {
      const checkpointGateForResume = getCheckpointGate();
      if (checkpointGateForResume && checkpointGateForResume.status === 'stopped') {
        resumeCheckpoint();

        emit('INFO', 'checkpoint-resumed', 'User resumed stopped workflow', {
          phase: checkpointGateForResume.phase,
          skill: checkpointGateForResume.skill
        });

        writeHookSpecificOutput('UserPromptSubmit', {
          additionalContext: `Workflow resumed from stopped state for "${checkpointGateForResume.phase}". Checkpoint cleared.`
        });
      }

      exitAllow();
    }

    if (/^\s*CHECKPOINT OVERRIDE:\s*SKIP\s*$/im.test(prompt)) {
      const checkpointGateForOverride = getCheckpointGate();
      if (checkpointGateForOverride && checkpointGateForOverride.status !== 'approved') {
        setCheckpointOverride('skip');

        emit('INFO', 'checkpoint-override', 'User explicitly skipped checkpoint', {
          phase: checkpointGateForOverride.phase,
          skill: checkpointGateForOverride.skill
        });

        writeHookSpecificOutput('UserPromptSubmit', {
          additionalContext: `Checkpoint override accepted for "${checkpointGateForOverride.phase}". Next phase may proceed.`
        });
      }

      exitAllow();
    }

    if (/^\s*SPAWN OVERRIDE:\s*NO PROCEED\s*$/im.test(prompt)) {
      setSpawnOverride('no_proceed');

      emit('INFO', 'spawn-override', 'User explicitly bypassed spawn confirmation');

      writeHookSpecificOutput('UserPromptSubmit', {
        additionalContext: 'SPAWN OVERRIDE accepted. Next spawn will bypass confirmation.'
      });

      exitAllow();
    }

    if (/^\s*PARALLEL OVERRIDE:\s*ALLOW_SEQUENTIAL\s*$/im.test(prompt)) {
      setParallelOverride('allow_sequential');

      emit('INFO', 'parallel-override', 'User explicitly allowed sequential execution');

      writeHookSpecificOutput('UserPromptSubmit', {
        additionalContext: 'PARALLEL OVERRIDE accepted. Sequential execution allowed for next spawn.'
      });
    }

    exitAllow();
  } catch (e) {
    try {
      const { emit } = require('../infrastructure/hook-logger');
      emit('WARN', 'userprompt-controls-error', `Hook error: ${(e as Error).message}`);
    } catch {
      console.error(`[userprompt-controls] Error: ${(e as Error).message}`);
    }
    exitAllow();
  }
}

main();
