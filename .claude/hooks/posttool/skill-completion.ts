/**
 * SKILL COMPLETION (shared Skill dispatch completion path)
 *
 * Single claimed, idempotent completion path for Skill dispatches, shared by
 * the synchronous PostToolUse return, the forked worker's SubagentStop, and
 * pre-agent launch failures. The terminal block below the claim is extracted
 * verbatim from posttool-skill.ts: behavior for synchronous returns is
 * unchanged.
 *
 * Order: (1) claim the dispatch record (already claimed -> return); (2) close
 * the declared-output window; (3) terminal logic (log resolve, killed-run
 * clearing, pending-log record, residue/HALT/failed veto, verification
 * gates, verified completion, HALT record); (4) finalize completed_at, plus
 * a queued operator notice for background (agent-bound) completions.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { normalizeRepoRelative, resolveInRepo, resolveRepoPathField } from '../infrastructure/paths';
import { emit } from '../infrastructure/hook-logger';
import { getSkillByName } from '../infrastructure/skill-registry';
import { readEffectivePhaseSnapshot } from '../infrastructure/phase-actor';
import {
  claimDispatch,
  clearPendingLogRead,
  closeDeclaredOutputWindow,
  finalizeDispatch,
  getPendingVerificationGate,
  isSlotSkillName,
  releaseSlotDispatch,
  resolveDispatchIdentity,
  resolveVerificationGate,
  setPendingHalt,
  setPendingLogReadUnlessAcknowledged,
  setPendingVerificationGate,
  shouldEmitNotice
} from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { evaluateVerificationDisposition, processProgression, analyzeToolOutput } from './posttool-core';
import { logHasResidueCoverage } from '../infrastructure/log-coverage';
import type { ParsedHandoff } from '../types';

export interface CompleteDispatchContext {
  skillName: string;
  argsPath: string;
  handoff: ParsedHandoff | null;
  toolOutput?: string;
  terminalEvidence?: string;
}

export function completeDispatch(dispatch: SkillDispatch | null, ctx: CompleteDispatchContext): void {
  if (dispatch) {
    if (!claimDispatch(dispatch.window_key)) {
      return;
    }
  }

  let { skillName, argsPath, handoff } = ctx;
  skillName = resolveDispatchIdentity(dispatch?.session_id ?? null, dispatch?.skill || skillName);
  const toolOutput = ctx.toolOutput;
  const evidence = toolOutput ?? ctx.terminalEvidence;

  const skill = getSkillByName(skillName);
  const isHandoffSkill = skill?.argumentKind === 'handoff';

  if (isHandoffSkill) closeSkillDeclaredOutputWindow(dispatch ? dispatch.window_key : argsPath);

  const resolvedLogPath = resolveSkillLogPath(handoff, toolOutput);
  const logPath = resolveExistingSkillLogPath(resolvedLogPath, handoff);
  if (!logPath && (resolvedLogPath || typeof handoff?.outputs?.log_path === 'string')) {
    // Terminal return with no log on disk: the worker was killed. Clear any
    // stale pending entries for both candidate paths and skip gates and
    // progression — there is nothing to verify or advance.
    clearKilledSkillRun(resolvedLogPath, handoff);
    finalizeDispatchRecord(dispatch, null, skillName);
    return;
  }

  recordSkillLog(logPath, skillName);

  // A residue log (Coverage: residue: ...) means the run did not finish its
  // route; skip gates and progression exactly as HALT does.
  const hasResidueCoverage = logPath !== null && logHasResidueCoverage(fs.readFileSync(resolveRepoPathField(logPath), 'utf8'));
  const hasHaltOrFailedEarly = hasResidueCoverage
    || (typeof evidence === 'string' && (/HALT:/i.test(evidence) || /status:\s*failed/i.test(evidence)));
  const verificationGatesFailed = !hasHaltOrFailedEarly && skill
    ? runVerificationGates(skill, skillName, handoff, typeof handoff?.phase === 'string' ? handoff.phase : 'direct-mode')
    : false;

  if (logPath && !verificationGatesFailed && !hasHaltOrFailedEarly) {
    processVerifiedSkillCompletion({ skillName, logPath, handoff, handoffPath: isHandoffSkill ? argsPath : null });
  }

  recordSkillHalt(typeof evidence === 'string' ? evidence : undefined, skillName);

  finalizeDispatchRecord(dispatch, logPath, skillName);
}

function finalizeDispatchRecord(dispatch: SkillDispatch | null, logPath: string | null, skillName: string): void {
  if (!dispatch) {
    return;
  }
  if (dispatch.agent_id) {
    const noticePath = logPath ?? (dispatch.log_path !== '' ? dispatch.log_path : null);
    finalizeDispatch(dispatch.window_key, { notice_line: formatBackgroundNoticeLine(skillName, noticePath) });
  } else {
    finalizeDispatch(dispatch.window_key);
  }
  if (isSlotSkillName(dispatch.skill)) {
    releaseSlotDispatch(dispatch.session_id, dispatch.skill);
  }
}

function formatBackgroundNoticeLine(skillName: string, logPath: string | null): string {
  if (!logPath) {
    return `Batch ${skillName} complete`;
  }
  const label = logPath.replace(/\\/g, '/').split('/').pop()!.replace(/\.md$/i, '');
  return `Batch ${label} complete \u2014 log: ${logPath}`;
}

function resolveSkillLogPath(handoff: ParsedHandoff | null, toolOutput: string | undefined): string | null {
  return toolOutput?.match(/Log:\s*(\/?.spec\/[^\s]+\.md)/i)?.[1]
    || (typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null);
}

function recordSkillLog(logPath: string | null, skillName: string): void {
  if (logPath) {
    const registered = setPendingLogReadUnlessAcknowledged(logPath);
    if (registered) {
      if (shouldEmitNotice('pending-log', 15000)) {
        emit('NOTICE', 'pending-log', 'Read execution log before invoking next Skill', { path: logPath });
      }
    } else {
      emit('INFO', 'pending-log-acknowledged', 'Log already acknowledged; skipping pending registration', { path: logPath });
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
  handoffPath: string | null;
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
