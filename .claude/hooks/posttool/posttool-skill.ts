#!/usr/bin/env bun
/**
 * POSTTOOL SKILL HOOK (CC2.x Skill Tool Enforcement)
 *
 * Observational infrastructure only. See
 * `.claude/workflow/orchestrator/invoke-contract.md`.
 *
 * Tracks Skill outputs and enforces universal log discipline.
 * This is the Skill-tool equivalent of posttool-agent.ts with cleaner enforcement:
 * - Uses tool_input.args (handoff path) to get explicit log_path
 * - No output text parsing for log path (deterministic from handoff)
 * - Sets pending log read and checkpoint gate
 *
 * Key Behaviors:
 * 1. Set pending_log_read from handoff.outputs.log_path (mandatory)
 * 2. Set checkpoint_gate if phase has checkpoint: true
 * 3. Detect HALT signal and set pending_halt
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { normalizeRepoRelative, resolveInRepo, resolveRepoPathField } from '../infrastructure/paths';
import { parseHandoffFile } from '../infrastructure/handoff';
import { emit, exitAllow, readHookStdinJson } from '../infrastructure/hook-logger';
import { getSkillByName } from '../infrastructure/skill-registry';
import { readEffectivePhaseSnapshot } from '../infrastructure/phase-actor';
import {
  clearPendingLogRead,
  closeDeclaredOutputWindow,
  getPendingVerificationGate,
  resolveVerificationGate,
  setPendingHalt,
  setPendingLogRead,
  setPendingVerificationGate,
  setSpawnGate,
  shouldEmitNotice
} from '../infrastructure/hook-state';
import { evaluateVerificationDisposition, processProgression, analyzeToolOutput } from './posttool-core';
import type { ParsedHandoff } from '../types';
import { drainQueue } from '../../workflow/scripts/git-executor';

function parseHandoff(argsPath: string): ParsedHandoff | null {
  const parsed = parseHandoffFile(argsPath);
  return parsed ? parsed.handoff : null;
}

function resolveSkillLogPath(handoff: ParsedHandoff | null, toolOutput: string | undefined): string | null {
  return toolOutput?.match(/Log:\s*(\/?.spec\/[^\s]+\.md)/i)?.[1]
    || (typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null);
}

function recordSkillLog(logPath: string | null, skillName: string): void {
  if (logPath) {
    setPendingLogRead(logPath);
    if (shouldEmitNotice('pending-log', 15000)) {
      emit('NOTICE', 'pending-log', 'Read execution log before invoking next Skill', { path: logPath });
    }
    return;
  }
  if (shouldEmitNotice('missing-log', 30000)) {
    emit('WARN', 'missing-log', 'Skill output did not include a log path; universal logs expected', { skill: skillName });
  }
}

interface SkillCompletionInput {
  skillName: string;
  logPath: string;
  handoff: ParsedHandoff | null;
  handoffPath: string;
}

function processDirectSkillCompletion(input: SkillCompletionInput): void {
  const verificationResult = evaluateVerificationDisposition({
    skillName: input.skillName.toLowerCase(),
    logPath: input.logPath,
    handoff: input.handoff,
    handoffPath: input.handoffPath || null
  });
  processProgression({
    skillName: input.skillName.toLowerCase(),
    logPath: input.logPath,
    mode: 'direct',
    verificationDisposition: verificationResult.disposition
  });
}

function processVerifiedSkillCompletion(input: SkillCompletionInput): void {
  if (input.handoff?.mode !== 'blueprint') {
    processDirectSkillCompletion(input);
    return;
  }
  const phaseRead = readEffectivePhaseSnapshot();
  const verificationResult = evaluateVerificationDisposition({
    skillName: input.skillName.toLowerCase(),
    logPath: input.logPath,
    handoff: input.handoff,
    handoffPath: input.handoffPath || null,
    phaseResolution: phaseRead.resolution
  });
  if (phaseRead.kind === 'missing-state' || phaseRead.resolution.status !== 'resolved') {
    return;
  }
  processProgression({
    skillName: input.skillName.toLowerCase(),
    logPath: input.logPath,
    mode: 'blueprint',
    blueprintName: phaseRead.resolution.blueprint,
    phaseName: typeof input.handoff?.phase === 'string' ? input.handoff.phase : undefined,
    scope: typeof input.handoff?.scope === 'string' ? input.handoff.scope : undefined,
    blueprintPhases: verificationResult.blueprintPhases,
    phaseResolution: phaseRead.resolution,
    phaseSnapshot: phaseRead.snapshot,
    phaseStateContent: phaseRead.content,
    verificationDisposition: verificationResult.disposition
  });
}

function recordSkillHalt(toolOutput: string | undefined, skillName: string): void {
  if (!toolOutput) {
    return;
  }
  const analysis = analyzeToolOutput(toolOutput, skillName);
  if (!analysis.halt) {
    return;
  }
  setPendingHalt({
    skill: analysis.halt.skill,
    missingInputs: analysis.halt.missingInputs,
    reason: analysis.halt.reason
  });
  setSpawnGate(analysis.halt.skill, 'halt');
}

function resolveTemplateValue(template: string, handoff: ParsedHandoff | null): string {
  let resolved = template;
  resolved = resolved.replace(/\$\{(\w+)\}/g, (_: string, key: string) => {
    if (handoff?.inputs && typeof handoff.inputs[key] === 'string') {
      return handoff.inputs[key];
    }
    if (key === 'log_path' && typeof handoff?.outputs?.log_path === 'string') {
      return handoff.outputs.log_path;
    }
    if (key === 'deliverable_dir' && typeof handoff?.outputs?.deliverable_dir === 'string') {
      return handoff.outputs.deliverable_dir;
    }
    return '';
  });
  return resolved;
}

function failGate(skillName: string, gateId: string, script: string, phase: string, output: string): true {
  setPendingVerificationGate({
    skill: skillName,
    gateId,
    script,
    phase,
    output: output.slice(0, 2000)
  });
  return true;
}

function runVerificationGates(
  skill: { path: string },
  skillName: string,
  handoff: ParsedHandoff | null,
  currentPhase: string
): boolean {
  try {
    const skillDir = path.dirname(skill.path);
    const gatesFile = path.join(skillDir, 'verification-gates.json');

    if (!fs.existsSync(gatesFile)) return false;

    let gatesConfig: unknown;
    try {
      gatesConfig = JSON.parse(fs.readFileSync(gatesFile, 'utf8'));
    } catch (parseError) {
      setPendingVerificationGate({
        skill: skillName,
        gateId: 'parse-error',
        script: gatesFile,
        phase: currentPhase,
        output: `Failed to parse verification-gates.json: ${(parseError as Error).message}`
      });
      emit('WARN', 'verification-gate-parse-error', `Could not parse ${gatesFile}`, { skill: skillName });
      return true;
    }

    const gates = Array.isArray((gatesConfig as { gates?: unknown }).gates)
      ? (gatesConfig as { gates: Array<Record<string, unknown>> }).gates
      : [];

    for (const gate of gates) {
      if (gate.blocking !== true) continue;
      const gateType = typeof gate.type === 'string' ? gate.type : 'script';

      if (Array.isArray(gate.phases)) {
        if (!gate.phases.includes(currentPhase) && !gate.phases.includes('*')) continue;
      } else if (typeof gate.phase === 'string') {
        if (gate.phase !== currentPhase && gate.phase !== '*') continue;
      }

      if (gateType !== 'script' && gateType !== 'evidence') {
        emit(
          'WARN',
          'verification-gate-invalid-type',
          `Gate "${String(gate.id || 'unknown')}" has unsupported type "${gateType}"`,
          { gateId: gate.id, skill: skillName, gateType }
        );
        return failGate(
          skillName,
          typeof gate.id === 'string' ? gate.id : 'invalid-type',
          typeof gate.script === 'string' ? gate.script : 'verification-gates.json',
          currentPhase,
          `Unsupported gate type "${gateType}" in verification-gates.json`
        );
      }

      if (gateType === 'evidence') {
        const evidence = typeof gate.evidence === 'object' && gate.evidence !== null
          ? gate.evidence as Record<string, unknown>
          : {};
        const mustContain = Array.isArray(evidence.mustContain)
          ? evidence.mustContain.filter((value): value is string => typeof value === 'string')
          : [];
        const mustNotContain = Array.isArray(evidence.mustNotContain)
          ? evidence.mustNotContain.filter((value): value is string => typeof value === 'string')
          : [];
        const mustMatch = Array.isArray(evidence.mustMatch)
          ? evidence.mustMatch.filter((value): value is string => typeof value === 'string')
          : [];
        const sourcePathRaw = typeof evidence.path === 'string'
          ? resolveTemplateValue(evidence.path, handoff)
          : handoff?.outputs?.log_path;

        if (!sourcePathRaw) {
          emit(
            'WARN',
            'verification-gate-evidence-missing-path',
            `Evidence gate "${String(gate.id || 'unknown')}" has no source path`,
            { gateId: gate.id, skill: skillName }
          );
          return failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            `Evidence gate "${String(gate.id || 'unknown')}" missing evidence.path and no handoff.outputs.log_path available`
          );
        }

        const sourcePath = resolveInRepo(sourcePathRaw.replace(/^[/\\]+/, ''));
        if (!fs.existsSync(sourcePath)) {
          emit(
            'WARN',
            'verification-gate-evidence-file-missing',
            `Evidence file not found for gate "${String(gate.id || 'unknown')}"`,
            { gateId: gate.id, skill: skillName, sourcePath }
          );
          return failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            `Evidence file not found: ${sourcePath}`
          );
        }

        let evidenceContent = '';
        try {
          evidenceContent = fs.readFileSync(sourcePath, 'utf8');
        } catch (error) {
          emit(
            'WARN',
            'verification-gate-evidence-read-error',
            `Could not read evidence file for gate "${String(gate.id || 'unknown')}"`,
            { gateId: gate.id, skill: skillName }
          );
          return failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            `Could not read evidence file: ${(error as Error).message}`
          );
        }

        const violations: string[] = [];
        for (const needle of mustContain) {
          if (!evidenceContent.includes(needle)) {
            violations.push(`missing required evidence token: ${needle}`);
          }
        }
        for (const needle of mustNotContain) {
          if (evidenceContent.includes(needle)) {
            violations.push(`forbidden evidence token present: ${needle}`);
          }
        }
        for (const pattern of mustMatch) {
          try {
            const regex = new RegExp(pattern, 'm');
            if (!regex.test(evidenceContent)) {
              violations.push(`missing required evidence regex: ${pattern}`);
            }
          } catch {
            violations.push(`invalid regex in mustMatch: ${pattern}`);
          }
        }

        if (violations.length > 0) {
          const output = `Evidence gate "${String(gate.id || 'unknown')}" failed:\n- ${violations.join('\n- ')}`;
          emit(
            'WARN',
            'verification-gate-evidence-fail',
            `Evidence gate "${String(gate.id || 'unknown')}" FAILED for ${skillName}.`,
            { gateId: gate.id, skill: skillName, output: output.slice(0, 500) }
          );
          return failGate(
            skillName,
            typeof gate.id === 'string' ? gate.id : 'unknown',
            'evidence',
            currentPhase,
            output
          );
        }

        const pendingGate = getPendingVerificationGate();
        if (pendingGate && pendingGate.gateId === gate.id && pendingGate.skill === skillName) {
          resolveVerificationGate();
          emit('INFO', 'verification-gate-resolved', `Previously failing gate "${String(gate.id)}" now passes - unblocked`, {
            gateId: gate.id,
            skill: skillName
          });
        } else {
          emit('INFO', 'verification-gate-pass', `Gate "${String(gate.id)}" passed`, {
            gateId: gate.id,
            skill: skillName
          });
        }
        continue;
      }

      const scriptPath = path.join(skillDir, typeof gate.script === 'string' ? gate.script : '');
      if (!fs.existsSync(scriptPath)) {
        emit('WARN', 'verification-gate-missing', `Gate script not found: ${String(gate.script || '')}`, {
          gateId: gate.id
        });
        return failGate(
          skillName,
          typeof gate.id === 'string' ? gate.id : 'unknown',
          typeof gate.script === 'string' ? gate.script : '',
          currentPhase,
          `Gate script not found: ${scriptPath}`
        );
      }

      const rawArgs = Array.isArray(gate.args)
        ? gate.args.filter((value): value is string => typeof value === 'string')
        : [];
      const resolvedArgs = rawArgs.map((arg) => resolveTemplateValue(arg, handoff)).filter((value) => value !== '');
      const timeout = typeof gate.timeout_ms === 'number' ? gate.timeout_ms : 30000;
      const result = spawnSync(process.execPath, [scriptPath, ...resolvedArgs], {
        timeout,
        stdio: 'pipe',
        cwd: resolveInRepo('.'),
        shell: false
      });

      if (result.status !== 0) {
        const output = ((result.stderr?.toString() || '') + (result.stdout?.toString() || '')).slice(0, 2000);
        emit('WARN', 'verification-gate-fail', `Gate "${String(gate.id || 'unknown')}" FAILED for ${skillName}. Fix issues before proceeding.`, {
          gateId: gate.id,
          skill: skillName,
          output: output.slice(0, 500)
        });
        return failGate(
          skillName,
          typeof gate.id === 'string' ? gate.id : 'unknown',
          typeof gate.script === 'string' ? gate.script : '',
          currentPhase,
          output
        );
      }

      const pendingGate = getPendingVerificationGate();
      if (pendingGate && pendingGate.gateId === gate.id && pendingGate.skill === skillName) {
        resolveVerificationGate();
        emit('INFO', 'verification-gate-resolved', `Previously failing gate "${String(gate.id)}" now passes - unblocked`, {
          gateId: gate.id,
          skill: skillName
        });
      } else {
        emit('INFO', 'verification-gate-pass', `Gate "${String(gate.id)}" passed`, {
          gateId: gate.id,
          skill: skillName
        });
      }
    }

    return false;
  } catch (gateLoadError) {
    setPendingVerificationGate({
      skill: skillName,
      gateId: 'runner-error',
      script: 'verification-gates.json',
      phase: currentPhase,
      output: `Verification gate runner error: ${(gateLoadError as Error).message}`
    });
    emit(
      'WARN',
      'verification-gate-error',
      `Verification gate runner error (fail-closed): ${(gateLoadError as Error).message}`,
      { skill: skillName }
    );
    return true;
  }
}

function isAsyncSkillLaunch(raw: Record<string, unknown>): boolean {
  const response = raw.tool_response;
  return typeof response === 'object' && response !== null
    && ((response as Record<string, unknown>).isAsync === true
      || (response as Record<string, unknown>).status === 'async_launched');
}

function closeSkillDeclaredOutputWindow(argsPath: string): void {
  if (!argsPath) return;
  try {
    closeDeclaredOutputWindow(normalizeRepoRelative(argsPath));
  } catch (error) {
    console.log(`[posttool-skill] Declared-output window close warning: ${(error as Error).message}`);
  }
}

function resolveExistingSkillLogPath(logPath: string | null, handoff: ParsedHandoff | null): string | null {
  const declared = typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null;
  if (logPath && fs.existsSync(resolveRepoPathField(logPath))) {
    return logPath;
  }
  if (declared && fs.existsSync(resolveRepoPathField(declared))) {
    return declared;
  }
  return null;
}

function clearKilledSkillRun(logPath: string | null, handoff: ParsedHandoff | null): void {
  const declared = typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null;
  for (const candidate of [logPath, declared]) {
    if (candidate) {
      clearPendingLogRead(candidate);
    }
  }
  emit('INFO', 'pending-log-cleared-missing', 'Skill returned without writing its log; treating the run as killed', {
    resolvedPath: logPath,
    declaredPath: declared
  });
}

function drainAndExitAllow(): never {
  try {
    const gitDrainResult = drainQueue();
    if (gitDrainResult.failures > 0) {
      console.log(`[posttool-skill] git drain warning: ${gitDrainResult.failures} queued operation failure(s)`);
    }
  } catch (error) {
    console.log(`[posttool-skill] git drain warning: ${(error as Error).message}`);
  }

  exitAllow();
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  try {
    const { toolName, toolInput, toolOutput } = hookData;

    if (toolName !== 'Skill') {
      drainAndExitAllow();
    }

    const skillName = typeof toolInput?.skill === 'string' ? toolInput.skill : '';
    const argsPath = typeof toolInput?.args === 'string' ? toolInput.args : '';

    const skill = getSkillByName(skillName);
    if (!skill) {
      drainAndExitAllow();
    }

    const handoff = parseHandoff(argsPath);

    if (isAsyncSkillLaunch(hookData.raw)) {
      // Launch receipt only: the worker's log does not exist yet. Track the
      // declared log so the orchestrator must read it once it lands, keep the
      // declared-output window open, and skip gates/progression/halt recording.
      const declaredLogPath = typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null;
      if (declaredLogPath) {
        setPendingLogRead(declaredLogPath);
      }
      emit('NOTICE', 'agent-launch-deferred', 'Async Skill launch: output processing deferred until the log is read', {
        handoffPath: argsPath || null,
        logPath: declaredLogPath
      });
      drainAndExitAllow();
    }

    closeSkillDeclaredOutputWindow(argsPath);

    const resolvedLogPath = resolveSkillLogPath(handoff, typeof toolOutput === 'string' ? toolOutput : undefined);
    const logPath = resolveExistingSkillLogPath(resolvedLogPath, handoff);
    if (!logPath && (resolvedLogPath || typeof handoff?.outputs?.log_path === 'string')) {
      // Terminal return with no log on disk: the worker was killed. Clear any
      // stale pending entries for both candidate paths and skip gates and
      // progression — there is nothing to verify or advance.
      clearKilledSkillRun(resolvedLogPath, handoff);
      drainAndExitAllow();
    }

    recordSkillLog(logPath, skillName);

    const hasHaltOrFailedEarly = typeof toolOutput === 'string' && (/HALT:/i.test(toolOutput) || /status:\s*failed/i.test(toolOutput));
    const verificationGatesFailed = !hasHaltOrFailedEarly
      ? runVerificationGates(skill, skillName, handoff, typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode')
      : false;

    if (logPath && !verificationGatesFailed && !hasHaltOrFailedEarly) {
      processVerifiedSkillCompletion({ skillName, logPath, handoff, handoffPath: argsPath });
    }

    recordSkillHalt(typeof toolOutput === 'string' ? toolOutput : undefined, skillName);

  } catch (error) {
    emit('ERROR', 'posttool-skill', `Hook error: ${(error as Error).message}`, { stack: (error as Error).stack });
  }

  drainAndExitAllow();
}

main();
