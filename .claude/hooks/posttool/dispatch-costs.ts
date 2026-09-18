#!/usr/bin/env bun
/**
 * DISPATCH COSTS - Skill dispatch cost measurement
 *
 * Env-gated raw capture of the Skill tool_response envelope for cost
 * measurement. Set TAMDOMA_CAPTURE_SKILL_RESPONSE=1 to write each Skill
 * dispatch's raw tool_response JSON to .temp/skill-response-capture/.
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveInRepo } from '../infrastructure/paths';
import { emit } from '../infrastructure/hook-logger';

export function captureHookStdin(event: string, raw: Record<string, unknown>): void {
  if (process.env.TAMDOMA_CAPTURE_HOOK_STDIN !== '1') return;

  const id = [raw.tool_use_id, raw.toolUseId, raw.agent_id, raw.agentId]
    .find((value): value is string => typeof value === 'string' && value.length > 0)
    ?? `no-id-${new Date().toISOString()}`;
  const filePath = resolveInRepo('.temp', 'hook-capture', `${event}-${id}.json`);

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
  const filePath = resolveInRepo('.temp', 'skill-response-capture', `${name}.json`);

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
