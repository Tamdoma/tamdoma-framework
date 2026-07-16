#!/usr/bin/env bun
/**
 * POST-TASK HOOK (PostToolUse)
 *
 * Tracks Task outputs and sets pending_log_read for ALL Task returns.
 * Universal logs pattern: every skill produces a log that orchestrator must read.
 *
 * Log path patterns detected:
 * - "Log: /.spec/[category]/logs/[skill]/[date]-[name].md"
 * - "Log written to: /.spec/..."
 * - "Execution log: /.spec/..."
 *
 * Also tracks artifact paths for artifact-read warnings.
 */

import { normalizePath } from '../infrastructure/paths';
import { extractHandoffPathFromText, parseHandoffFile } from '../infrastructure/handoff';
import { emit, exitAllow, readHookStdinJson } from '../infrastructure/hook-logger';
import {
  closeDeclaredOutputWindow,
  setCheckpointGate,
  shouldEmitNotice,
  withState
} from '../infrastructure/hook-state';
import { normalizePath as normalizeGuardPath } from '../validation/validate-orchestrator-work';
import { formatInvalidSelection, readEffectivePhaseSnapshot, type ParsedPhase } from '../infrastructure/phase-actor';
import { evaluateVerificationDisposition, processProgression, analyzeToolOutput } from './posttool-core';
import type { VerificationDisposition } from './posttool-core';
import type { ParsedHandoff } from '../types';
import { drainQueue } from '../../workflow/scripts/git-executor';

const LOG_PATH_PATTERNS: RegExp[] = [
  /Log:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /Log written to:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /Execution log:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /Change log:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /logs[\/\\][^\/\\]+[\/\\][\d-]+[^\/\\]+\.md/i,
];

const ARTIFACT_PATH_PATTERNS: RegExp[] = [
  /Deliverable at:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /Written to:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /Artifact:\s*([\/\\]?.spec[\/\\][^\s]+\.md)/i,
  /deliverables[\/\\][^\/\\]+[\/\\][^\/\\]+\.md/i,
];

const SKILL_PREFIX_PATTERN = '(?:admin|arch|cast|design|dev|improve|meta|test|write)-[a-z0-9-]+';

interface StateContext {
  mode: 'blueprint' | 'direct' | null;
  blueprintName?: string;
  currentPhaseName?: string;
  currentPhaseIndex?: number;
  expectedWorkerCount?: number;
}

interface ResolvedTaskPhase {
  kind: 'progression';
  phaseIndex: number;
  phaseName: string;
  scope?: string;
}

interface AmbiguousTaskPhase {
  kind: 'ambiguous-checkpoint';
  phaseName: string;
  phaseIndex: number;
  scope?: string;
}

type TaskPhaseResolution = ResolvedTaskPhase | AmbiguousTaskPhase | null;

function extractSkillFromLogPath(logPath: string): string | null {
  if (!logPath) return null;
  const match = String(logPath).match(new RegExp(`(?:^|[\\\\/])logs[\\\\/](${SKILL_PREFIX_PATTERN})[\\\\/]`, 'i'));
  return match?.[1]?.toLowerCase() || null;
}

function extractLogPath(taskOutput: string): string | null {
  if (!taskOutput) return null;

  for (const pattern of LOG_PATH_PATTERNS) {
    const match = taskOutput.match(pattern);
    if (match) {
      return match[1] || match[0];
    }
  }

  return null;
}

function extractArtifactPath(taskOutput: string): string | null {
  if (!taskOutput) return null;

  for (const pattern of ARTIFACT_PATH_PATTERNS) {
    const match = taskOutput.match(pattern);
    if (match) {
      return match[1] || match[0];
    }
  }

  return null;
}

function normalizeProgressionMode(value: unknown): 'blueprint' | 'direct' | null {
  if (value === 'blueprint' || value === 'direct') {
    return value;
  }
  return null;
}

function parseStateContext(stateContent: string | null): StateContext {
  if (stateContent === null) {
    return { mode: null };
  }
  const frontmatterMatch = stateContent.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatterMatch) {
    return { mode: null };
  }

  const frontmatter = frontmatterMatch[1];
  const modeMatch = frontmatter.match(/mode:\s*(\S+)/);
  const blueprintMatch = frontmatter.match(/blueprint:\s*(\S+)/);
  const phaseMatch = frontmatter.match(/phase:\s*(\S+)/);
  const phaseIndexMatch = frontmatter.match(/current_phase_index:\s*(\d+)/);
  const parallelBlock = stateContent.match(/parallel_execution:[\s\S]*?(?=\n[a-z_]+:|$)/im);
  const parallelTaskCount = parallelBlock ? (parallelBlock[0].match(/- task_id:/g) || []).length : 0;

  return {
    mode: modeMatch?.[1] === 'blueprint' ? 'blueprint' : 'direct',
    blueprintName: blueprintMatch?.[1],
    currentPhaseName: phaseMatch?.[1],
    currentPhaseIndex: phaseIndexMatch?.[1] ? parseInt(phaseIndexMatch[1], 10) : undefined,
    expectedWorkerCount: parallelTaskCount > 0 ? parallelTaskCount : undefined
  };
}

function getTaskScope(handoff: ParsedHandoff | null, taskOutput: string): string | undefined {
  if (typeof handoff?.scope === 'string') {
    return handoff.scope.toLowerCase();
  }
  return taskOutput.match(/scope:\s*(\S+)/i)?.[1]?.toLowerCase();
}

function resolveTaskPhase(
  completedSkill: string,
  handoff: ParsedHandoff | null,
  taskOutput: string,
  stateContext: StateContext,
  blueprintPhases: ParsedPhase[]
): TaskPhaseResolution {
  const currentPhaseName = stateContext.currentPhaseName;
  const currentPhaseIndex = stateContext.currentPhaseIndex;
  const currentPhase =
    typeof currentPhaseIndex === 'number' &&
    currentPhaseIndex >= 0 &&
    currentPhaseIndex < blueprintPhases.length
      ? blueprintPhases[currentPhaseIndex]
      : null;
  const isDuplicateSkill = blueprintPhases.filter((phase) => phase.skill === completedSkill).length > 1;
  const taskScope = getTaskScope(handoff, taskOutput);

  if (currentPhaseName) {
    const currentIdx = blueprintPhases.findIndex((phase) => phase.name === currentPhaseName);
    if (currentIdx >= 0 && blueprintPhases[currentIdx].skill === completedSkill) {
      const authoritativePhase = blueprintPhases[currentIdx];
      return {
        kind: 'progression',
        phaseIndex: currentIdx,
        phaseName: authoritativePhase.name,
        scope: authoritativePhase.scope || undefined
      };
    }
  }

  if (currentPhase && currentPhase.skill === completedSkill && !currentPhase.checkpoint) {
    return {
      kind: 'progression',
      phaseIndex: currentPhaseIndex as number,
      phaseName: currentPhase.name,
      scope: currentPhase.scope || undefined
    };
  }

  if (isDuplicateSkill && taskScope) {
    const scopedIdx = blueprintPhases.findIndex(
      (phase) => phase.skill === completedSkill && phase.scope === taskScope && phase.checkpoint
    );
    if (scopedIdx >= 0) {
      return {
        kind: 'progression',
        phaseIndex: scopedIdx,
        phaseName: blueprintPhases[scopedIdx].name,
        scope: blueprintPhases[scopedIdx].scope || undefined
      };
    }
  }

  if (!isDuplicateSkill) {
    const uniqueIdx = blueprintPhases.findIndex((phase) => phase.skill === completedSkill && phase.checkpoint);
    if (uniqueIdx >= 0) {
      return {
        kind: 'progression',
        phaseIndex: uniqueIdx,
        phaseName: blueprintPhases[uniqueIdx].name,
        scope: blueprintPhases[uniqueIdx].scope || undefined
      };
    }
  }

  if (isDuplicateSkill && currentPhase?.skill !== completedSkill) {
    return {
      kind: 'ambiguous-checkpoint',
      phaseName: currentPhaseName || 'unknown',
      phaseIndex: typeof currentPhaseIndex === 'number' ? currentPhaseIndex : -1,
      scope: taskScope
    };
  }

  return null;
}

function shouldBlockProgression(verificationDisposition: VerificationDisposition): boolean {
  return verificationDisposition === 'blocked';
}

function drainAndExitAllow(): never {
  try {
    const gitDrainResult = drainQueue();
    if (gitDrainResult.failures > 0) {
      console.log(`[posttool-task] git drain warning: ${gitDrainResult.failures} queued operation failure(s)`);
    }
  } catch (error) {
    console.log(`[posttool-task] git drain warning: ${(error as Error).message}`);
  }

  exitAllow();
}

function closeDetectedDeclaredOutputWindow(taskPrompt: string): string | null {
  const handoffPath = extractHandoffPathFromText(taskPrompt);
  if (!handoffPath) return null;

  try {
    closeDeclaredOutputWindow(normalizeGuardPath(handoffPath));
  } catch (error) {
    console.log(`[posttool-task] Declared-output window close warning: ${(error as Error).message}`);
  }
  return handoffPath;
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  try {
    const { toolName, toolInput, toolOutput } = hookData;

    if (toolName !== 'Task' && toolName !== 'Agent') {
      drainAndExitAllow();
    }

    const taskPrompt = typeof toolInput?.prompt === 'string'
      ? toolInput.prompt
      : typeof toolInput?.description === 'string'
        ? toolInput.description
        : '';
    const detectedHandoffPath = closeDetectedDeclaredOutputWindow(taskPrompt);

    if (typeof toolOutput !== 'string' || toolOutput.length === 0) {
      drainAndExitAllow();
    }

    const parsedHandoff = detectedHandoffPath ? parseHandoffFile(detectedHandoffPath) : null;
    const handoff = parsedHandoff?.handoff || null;

    let logPath: string | null = null;
    if (typeof handoff?.outputs?.log_path === 'string') {
      logPath = handoff.outputs.log_path;
    }
    if (!logPath) {
      logPath = extractLogPath(toolOutput);
    }

    const skillFromHandoff = typeof handoff?.skill === 'string' ? handoff.skill.toLowerCase() : null;
    const skillFromOutput = toolOutput.match(new RegExp(`skill:\\s*(${SKILL_PREFIX_PATTERN})`, 'i'))?.[1]?.toLowerCase() || null;

    if (logPath) {
      const skillFromLog = extractSkillFromLogPath(logPath);
      const completedSkill = skillFromHandoff || skillFromOutput || skillFromLog;

      if (completedSkill) {
        const hasHalt = /HALT:/i.test(toolOutput);
        const hasFailed = /status:\s*failed/i.test(toolOutput);

        if (!hasHalt && !hasFailed) {
          const phaseRead = readEffectivePhaseSnapshot();
          const stateContext = parseStateContext(phaseRead.kind === 'snapshot' ? phaseRead.content : null);
          const phaseResolution = stateContext.mode === 'blueprint' ? phaseRead.resolution : null;
          const verificationResult = evaluateVerificationDisposition({
            skillName: completedSkill,
            logPath,
            handoff,
            handoffPath: detectedHandoffPath,
            blueprintPhases: undefined,
            phaseResolution: phaseResolution ?? undefined
          });

          if (phaseResolution?.status === 'invalid-selection') {
            emit('BLOCK', 'extension-selection-invalid', formatInvalidSelection(phaseResolution), {
              blueprint: phaseResolution.blueprint,
              failures: phaseResolution.failures
            });
          } else {
            try {
              if (stateContext.mode === 'blueprint' && stateContext.blueprintName && phaseResolution?.status === 'resolved') {
                const blueprintPhases = phaseResolution.phases;
                const resolution = resolveTaskPhase(
                  completedSkill,
                  handoff,
                  toolOutput,
                  stateContext,
                  blueprintPhases
                );

                if (resolution?.kind === 'ambiguous-checkpoint') {
                  if (!shouldBlockProgression(verificationResult.disposition)) {
                    emit(
                      'WARN',
                      'checkpoint-ambiguous',
                      'Duplicate skill in blueprint; phase could not be determined — setting checkpoint gate',
                      {
                        skill: completedSkill,
                        currentPhase: stateContext.currentPhaseName,
                        taskScope: resolution.scope
                      }
                    );
                    setCheckpointGate({
                      blueprint: stateContext.blueprintName,
                      phase: resolution.phaseName,
                      phaseIndex: resolution.phaseIndex,
                      skill: completedSkill,
                      scope: resolution.scope
                    });
                  }
                } else if (resolution?.kind === 'progression') {
                  processProgression({
                    skillName: completedSkill,
                    logPath,
                    mode: 'blueprint',
                    blueprintName: stateContext.blueprintName,
                    phaseName: resolution.phaseName,
                    scope: resolution.scope,
                    phaseIndex: resolution.phaseIndex,
                    blueprintPhases,
                    phaseSnapshot: phaseRead.kind === 'snapshot' ? phaseRead.snapshot : undefined,
                    phaseStateContent: phaseRead.kind === 'snapshot' ? phaseRead.content : undefined,
                    expectedWorkerCount: stateContext.expectedWorkerCount,
                    verificationDisposition: verificationResult.disposition
                  });
                }
              } else {
                processProgression({
                  skillName: completedSkill,
                  logPath,
                  mode: stateContext.mode,
                  verificationDisposition: verificationResult.disposition
                });
              }
            } catch (error) {
              console.log(`[posttool-task] Checkpoint gate check warning: ${(error as Error).message}`);
            }
          }
        }
      }
    }

    const artifactPath = extractArtifactPath(toolOutput);
    const analysis = analyzeToolOutput(toolOutput, skillFromOutput || 'unknown');

    if (logPath || artifactPath || analysis.halt) {
      withState((state) => {
        const now = Date.now();

        if (logPath) {
          if (!state.pending_log_reads) {
            state.pending_log_reads = {};
          }
          state.pending_log_reads[normalizePath(logPath)] = {
            path: logPath,
            set_at: now,
            tool_calls_since: 0
          };
        }

        if (artifactPath) {
          state.last_task_artifact = artifactPath;
          state.last_task_time = now;
        }

        if (analysis.halt) {
          state.pending_halt = {
            skill: analysis.halt.skill,
            missingInputs: analysis.halt.missingInputs,
            reason: analysis.halt.reason,
            timestamp: now
          };
          state.spawn_gate = {
            skill: analysis.halt.skill,
            awaitingProceed: true,
            createdAt: now,
            proceedConfirmedAt: null,
            reason: 'halt'
          };
        }
      });
    }

    if (logPath) {
      if (shouldEmitNotice('pending-log', 15000)) {
        emit('NOTICE', 'pending-log', 'Read execution log before spawning next Task', { path: logPath });
      }
    } else if (shouldEmitNotice('missing-log', 30000)) {
      emit('WARN', 'missing-log', 'Task output did not include a log path; universal logs expected');
    }

  } catch (error) {
    emit('ERROR', 'posttool-task', `Hook error: ${(error as Error).message}`, { stack: (error as Error).stack });
  }

  drainAndExitAllow();
}

main();
