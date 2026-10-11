#!/usr/bin/env bun
/**
 * DISPATCH COSTS - Skill dispatch cost measurement
 *
 * Env-gated raw capture of the Skill tool_response envelope for cost
 * measurement. Set TAMDOMA_CAPTURE_SKILL_RESPONSE=1 to write each Skill
 * dispatch's raw tool_response JSON to .temp/skill-response-capture/.
 * TAMDOMA_CAPTURE_DIR relocates the capture root (hook-capture/ and
 * skill-response-capture/ join under it); unset keeps .temp under the repo.
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveInRepo } from '../infrastructure/paths';
import { emit } from '../infrastructure/hook-logger';

// Root all captures write under: TAMDOMA_CAPTURE_DIR when a driver routed a
// scratch/consumer root, else the legacy repo .temp.
function captureRoot(): string {
  return process.env.TAMDOMA_CAPTURE_DIR ?? resolveInRepo('.temp');
}

export function captureHookStdin(event: string, raw: Record<string, unknown>): void {
  if (process.env.TAMDOMA_CAPTURE_HOOK_STDIN !== '1') return;

  const id = [raw.tool_use_id, raw.toolUseId, raw.agent_id, raw.agentId]
    .find((value): value is string => typeof value === 'string' && value.length > 0)
    ?? `no-id-${new Date().toISOString()}`;
  const filePath = path.join(captureRoot(), 'hook-capture', `${event}-${id}.json`);

  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(raw, null, 2), 'utf8');
  } catch (error) {
    emit('WARN', 'capture-failed', 'Hook stdin capture failed', {
      path: filePath,
      error: (error as Error).message
    });
  }
}

export function captureSkillResponse(raw: Record<string, unknown>): void {
  if (process.env.TAMDOMA_CAPTURE_SKILL_RESPONSE !== '1') return;
  if (raw.tool_response === undefined) return;

  const name = typeof raw.tool_use_id === 'string' && raw.tool_use_id.length > 0
    ? raw.tool_use_id
    : `no-id-${new Date().toISOString()}`;
  const filePath = path.join(captureRoot(), 'skill-response-capture', `${name}.json`);

  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(raw.tool_response, null, 2), 'utf8');
  } catch (error) {
    emit('WARN', 'capture-failed', 'Skill response capture failed', {
      path: filePath,
      error: (error as Error).message
    });
  }
}
