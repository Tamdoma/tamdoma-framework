#!/usr/bin/env bun
/**
 * USERPROMPT CONTROLS HOOK
 *
 * UserPromptSubmit hook that handles framework control tokens and checkpoint
 * responses without performing any semantic matching or skill suggestion behavior.
 */

import { readHookStdinJson, writeHookSpecificOutput, exitAllow } from '../infrastructure/hook-logger';

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  try {
    const prompt = String(hookData.raw?.prompt || '').trim();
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
        resolveCheckpointGate({ action: checkpointAction });

        emit('INFO', 'checkpoint-resolved', `User responded with ${checkpointAction.toUpperCase()} for checkpoint`, {
          phase: checkpointGate.phase,
          skill: checkpointGate.skill,
          action: checkpointAction
        });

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
  } catch (e: any) {
    try {
      const { emit } = require('../infrastructure/hook-logger');
      emit('WARN', 'userprompt-controls-error', `Hook error: ${e.message}`);
    } catch {
      console.error(`[userprompt-controls] Error: ${e.message}`);
    }
    exitAllow();
  }
}

main();
