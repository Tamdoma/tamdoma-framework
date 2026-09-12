#!/usr/bin/env bun
/**
 * POST-AGENT HOOK (PostToolUse)
 *
 * Tracks Agent outputs and sets pending_log_read for ALL Agent returns.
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
  finalizeProvisionalSpawnAdmission,
  setCheckpointGate,
  shouldEmitNotice,
  withState
} from '../infrastructure/hook-state';
import { normalizeRepoRelative as normalizeGuardPath } from '../infrastructure/paths';
import {
  formatInvalidSelection,
  readEffectivePhaseSnapshot,
  type ParsedPhase
} from '../infrastructure/phase-actor';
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

const SKILL_PREFIX_PATTERN = '(?:admin|arch|cast|design|dev|meta|test|write)-[a-z0-9-]+';

interface StateContext {
  mode: 'blueprint' | 'direct' | null;
  blueprintName?: string;
  currentPhaseName?: string;
  currentPhaseIndex?: number;
  expectedWorkerCount?: number;
}

interface ResolvedAgentPhase {
  kind: 'progression';
  phaseIndex: number;
  phaseName: string;
  scope?: string;
}

interface AmbiguousAgentPhase {
  kind: 'ambiguous-checkpoint';
  phaseName: string;
  phaseIndex: number;
  scope?: string;
}

type AgentPhaseResolution = ResolvedAgentPhase | AmbiguousAgentPhase | null;

interface AgentOutputContext {
  handoffPath: string | null;
  handoff: ParsedHandoff | null;
  logPath: string | null;
  skillFromOutput: string | null;
  completedSkill: string | null;
}

interface EligibleAgentOutputContext extends AgentOutputContext {
  logPath: string;
  completedSkill: string;
}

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

function getTaskScope(handoff: ParsedHandoff | null, taskOutput: string): string | undefined {
  if (typeof handoff?.scope === 'string') {
    return handoff.scope.toLowerCase();
  }
  return taskOutput.match(/scope:\s*(\S+)/i)?.[1]?.toLowerCase();
}

function resolveAgentPhase(
  completedSkill: string,
  handoff: ParsedHandoff | null,
  taskOutput: string,
  stateContext: StateContext,
  blueprintPhases: ParsedPhase[]
): AgentPhaseResolution {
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

function agentPrompt(toolInput: Record<string, unknown>): string {
  if (typeof toolInput.prompt === 'string') {
    return toolInput.prompt;
  }
  return typeof toolInput.description === 'string' ? toolInput.description : '';
}

function agentLogPath(handoff: ParsedHandoff | null, toolOutput: string): string | null {
  return extractLogPath(toolOutput)
    || (typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null);
}

function agentSkillSources(
  handoff: ParsedHandoff | null,
  toolOutput: string,
  logPath: string | null
): Pick<AgentOutputContext, 'skillFromOutput' | 'completedSkill'> {
  const skillFromHandoff = typeof handoff?.skill === 'string' ? handoff.skill.toLowerCase() : null;
  const skillFromOutput = toolOutput.match(new RegExp(`skill:\\s*(${SKILL_PREFIX_PATTERN})`, 'i'))?.[1]?.toLowerCase() || null;
  const skillFromLog = logPath ? extractSkillFromLogPath(logPath) : null;
  return { skillFromOutput, completedSkill: skillFromHandoff || skillFromOutput || skillFromLog };
}

function resolveAgentOutputContext(toolInput: Record<string, unknown>, toolOutput: string): AgentOutputContext {
  const handoffPath = extractHandoffPathFromText(agentPrompt(toolInput));
  const handoff = handoffPath ? parseHandoffFile(handoffPath)?.handoff || null : null;
  const logPath = agentLogPath(handoff, toolOutput);
  return {
    handoffPath,
    handoff,
    logPath,
    ...agentSkillSources(handoff, toolOutput, logPath)
  };
}

function applyAgentPhaseResolution(input: {
  context: AgentOutputContext;
  taskOutput: string;
  stateContext: StateContext;
  phaseRead: Extract<ReturnType<typeof readEffectivePhaseSnapshot>, { kind: 'snapshot' }>;
  verificationDisposition: VerificationDisposition;
}): void {
  const { context, taskOutput, stateContext, phaseRead, verificationDisposition } = input;
  const phaseResolution = phaseRead.resolution;
  if (phaseResolution.status !== 'resolved' || !context.completedSkill || !context.logPath) {
    return;
  }
  const resolution = resolveAgentPhase(
    context.completedSkill,
    context.handoff,
    taskOutput,
    stateContext,
    phaseResolution.phases
  );
  if (resolution?.kind === 'ambiguous-checkpoint' && !shouldBlockProgression(verificationDisposition)) {
    emit('WARN', 'checkpoint-ambiguous', 'Duplicate skill in blueprint; phase could not be determined — setting checkpoint gate', {
      skill: context.completedSkill,
      currentPhase: stateContext.currentPhaseName,
      taskScope: resolution.scope
    });
    setCheckpointGate({
      blueprint: phaseResolution.blueprint,
      phase: resolution.phaseName,
      phaseIndex: resolution.phaseIndex,
      skill: context.completedSkill,
      scope: resolution.scope
    });
  } else if (resolution?.kind === 'progression') {
    processProgression({
      skillName: context.completedSkill,
      logPath: context.logPath,
      mode: 'blueprint',
      blueprintName: phaseResolution.blueprint,
      phaseName: resolution.phaseName,
      scope: resolution.scope,
      phaseIndex: resolution.phaseIndex,
      blueprintPhases: phaseResolution.phases,
      phaseResolution,
      phaseSnapshot: phaseRead.snapshot,
      phaseStateContent: phaseRead.content,
      expectedWorkerCount: stateContext.expectedWorkerCount,
      verificationDisposition
    });
  }
}

function eligibleAgentOutputContext(
  context: AgentOutputContext,
  taskOutput: string
): EligibleAgentOutputContext | null {
  if (!context.logPath || !context.completedSkill || /HALT:/i.test(taskOutput) || /status:\s*failed/i.test(taskOutput)) {
    return null;
  }
  return { ...context, logPath: context.logPath, completedSkill: context.completedSkill };
}

function processAgentProgression(context: AgentOutputContext, taskOutput: string): void {
  const eligibleContext = eligibleAgentOutputContext(context, taskOutput);
  if (!eligibleContext) {
    return;
  }
  const phaseRead = readEffectivePhaseSnapshot();
  const stateContext: StateContext = phaseRead.kind === 'snapshot'
    ? {
        mode: normalizeProgressionMode(phaseRead.snapshot.mode),
        blueprintName: phaseRead.snapshot.blueprint ?? undefined,
        currentPhaseName: phaseRead.snapshot.phase ?? undefined,
        currentPhaseIndex: phaseRead.snapshot.currentPhaseIndex ?? undefined,
        expectedWorkerCount: phaseRead.content
          .match(/parallel_execution:[\s\S]*?(?=\n[a-z_]+:|$)/im)?.[0]
          .match(/- task_id:/g)?.length
      }
    : { mode: null };
  const phaseResolution = stateContext.mode === 'blueprint' ? phaseRead.resolution : null;
  const verification = evaluateVerificationDisposition({
    skillName: eligibleContext.completedSkill,
    logPath: eligibleContext.logPath,
    handoff: eligibleContext.handoff,
    handoffPath: eligibleContext.handoffPath,
    phaseResolution: phaseResolution ?? undefined
  });
  if (phaseResolution?.status === 'invalid-selection') {
    emit('BLOCK', 'extension-selection-invalid', formatInvalidSelection(phaseResolution), {
      blueprint: phaseResolution.blueprint,
      failures: phaseResolution.failures
    });
    return;
  }
  try {
    if (stateContext.mode === 'blueprint' && phaseRead.kind === 'snapshot') {
      applyAgentPhaseResolution({ context: eligibleContext, taskOutput, stateContext, phaseRead, verificationDisposition: verification.disposition });
    } else {
      processProgression({
        skillName: eligibleContext.completedSkill,
        logPath: eligibleContext.logPath,
        mode: stateContext.mode,
        verificationDisposition: verification.disposition
      });
    }
  } catch (error) {
    console.log(`[posttool-agent] Checkpoint gate check warning: ${(error as Error).message}`);
  }
}

function recordAgentOutput(context: AgentOutputContext, taskOutput: string): void {
  const artifactPath = extractArtifactPath(taskOutput);
  const analysis = analyzeToolOutput(taskOutput, context.skillFromOutput || 'unknown');
  if (context.logPath || artifactPath || analysis.halt) {
    withState((state) => {
      const now = Date.now();
      if (context.logPath) {
        state.pending_log_reads ||= {};
        state.pending_log_reads[normalizePath(context.logPath)] = {
          path: context.logPath,
          set_at: now,
          tool_calls_since: 0
        };
      }
      if (artifactPath) {
        state.last_task_artifact = artifactPath;
        state.last_task_time = now;
      }
      if (analysis.halt) {
        state.pending_halt = { ...analysis.halt, timestamp: now };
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
}

function emitAgentLogNotice(context: AgentOutputContext): void {
  if (context.logPath && shouldEmitNotice('pending-log', 15000)) {
    emit('NOTICE', 'pending-log', 'Read execution log before spawning next Agent', { path: context.logPath });
  } else if (!context.logPath && shouldEmitNotice('missing-log', 30000)) {
    emit('WARN', 'missing-log', 'Agent output did not include a log path; universal logs expected');
  }
}

function drainAndExitAllow(): never {
  try {
    const gitDrainResult = drainQueue();
    if (gitDrainResult.failures > 0) {
      console.log(`[posttool-agent] git drain warning: ${gitDrainResult.failures} queued operation failure(s)`);
    }
  } catch (error) {
    console.log(`[posttool-agent] git drain warning: ${(error as Error).message}`);
  }

  exitAllow();
}

function isAsyncAgentLaunch(raw: Record<string, unknown>): boolean {
  const response = raw.tool_response;
  return typeof response === 'object' && response !== null
    && ((response as Record<string, unknown>).isAsync === true
      || (response as Record<string, unknown>).status === 'async_launched');
}

function closeDetectedDeclaredOutputWindow(agentPrompt: string, raw: Record<string, unknown>): string | null {
  const handoffPath = extractHandoffPathFromText(agentPrompt);
  if (!handoffPath) return null;

  if (isAsyncAgentLaunch(raw)) {
    emit('NOTICE', 'declared-output-window-deferred', 'Async Agent launch: declared-output window left open until TTL expiry', {
      handoffPath
    });
    return handoffPath;
  }

  try {
    closeDeclaredOutputWindow(normalizeGuardPath(handoffPath));
  } catch (error) {
    console.log(`[posttool-agent] Declared-output window close warning: ${(error as Error).message}`);
  }
  return handoffPath;
}

function finalizeDetectedSpawnAdmission(handoffPath: string | null): void {
  if (!handoffPath) {
    return;
  }
  const parsed = parseHandoffFile(handoffPath);
  if (!parsed) {
    emit('WARN', 'spawn-finalization-handoff-unavailable', 'Spawn admission could not be finalized because its handoff was unavailable', {
      handoffPath
    });
    return;
  }
  try {
    const result = finalizeProvisionalSpawnAdmission(parsed.handoff.id);
    if (result.outcome === 'missing-provisional') {
      emit('WARN', 'spawn-finalization-missing-provisional', 'Spawn completion had no matching provisional admission', {
        handoffId: parsed.handoff.id,
        handoffPath
      });
    }
  } catch (error) {
    emit('ERROR', 'spawn-finalization-failed', 'Spawn admission finalization failed', {
      handoffId: parsed.handoff.id,
      handoffPath,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  try {
    const { toolName, toolInput, toolOutput } = hookData;

    if (toolName !== 'Agent') {
      drainAndExitAllow();
    }

    const handoffPath = closeDetectedDeclaredOutputWindow(agentPrompt(toolInput), hookData.raw);
    finalizeDetectedSpawnAdmission(handoffPath);

    if (isAsyncAgentLaunch(hookData.raw)) {
      // No agent output exists at launch: log tracking, progression and pending-read
      // gates would all act on the launch receipt instead of the worker's result.
      emit('NOTICE', 'agent-launch-deferred', 'Async Agent launch: output processing deferred until the log is read', { handoffPath });
      drainAndExitAllow();
    }

    if (typeof toolOutput !== 'string' || toolOutput.length === 0) {
      drainAndExitAllow();
    }

    const context = resolveAgentOutputContext(toolInput, toolOutput);
    processAgentProgression(context, toolOutput);
    recordAgentOutput(context, toolOutput);
    emitAgentLogNotice(context);

  } catch (error) {
    emit('ERROR', 'posttool-agent', `Hook error: ${(error as Error).message}`, { stack: (error as Error).stack });
  }

  drainAndExitAllow();
}

main();
