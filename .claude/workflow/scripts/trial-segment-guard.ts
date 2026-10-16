#!/usr/bin/env bun
// TRIAL SEGMENT GUARD - PreToolUse hook on Skill for pilot trials (plan D11,
// N6, N9). Reads the workspace phase from TRIAL_STATE_PATH, appends
// {tool_use_id, session_id, skill, phase, decision} to TRIAL_GUARD_LOG, then
// admits the call inside network-plan..content-verify (exit 0) or refuses it
// with TRIAL_SEGMENT_CLOSED (exit 2). When TRIAL_PLANT_HOLD names a plant
// spec, the first Skill call in its trigger phase applies the plant and
// writes the record before deciding. Production phase approval is untouched.

import * as fs from 'fs';
import { applyPlant, loadCase, type PlantCase } from './lib/satellite-trial-cases';
import { SEGMENT_PHASES, readStatePhase } from './lib/satellite-trial';

type Json = Record<string, unknown>;
const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

export interface PlantHoldSpec { case_source: { builtin: string } | { file: string }; root: string; site_ids: string[]; record_path: string }

function refuse(code: string, message: string): never {
  process.stderr.write(code + ': ' + message + '\n');
  process.exit(2);
}

function requireEnv(name: string): string {
  const value = process.env[name];
  return value === undefined || value === '' ? refuse('TRIAL_GUARD_MISCONFIGURED', name + ' is not set') : value;
}

function readHold(file: string): PlantHoldSpec {
  const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isRecord(raw) || !isRecord(raw.case_source) || typeof raw.root !== 'string' || typeof raw.record_path !== 'string'
    || !Array.isArray(raw.site_ids) || !raw.site_ids.every((id: unknown) => typeof id === 'string')) {
    return refuse('TRIAL_GUARD_MISCONFIGURED', 'plant hold spec ' + file + ' lacks case_source, root, site_ids or record_path');
  }
  const source = raw.case_source;
  const caseSource = typeof source.builtin === 'string' ? { builtin: source.builtin } : typeof source.file === 'string' ? { file: source.file } : refuse('TRIAL_GUARD_MISCONFIGURED', 'plant hold case_source names neither builtin nor file');
  return { case_source: caseSource, root: raw.root, site_ids: raw.site_ids as string[], record_path: raw.record_path };
}

async function main(): Promise<void> {
  const payload: unknown = JSON.parse(await Bun.stdin.text());
  if (!isRecord(payload)) refuse('TRIAL_GUARD_MISCONFIGURED', 'hook stdin is not a JSON object');
  if (payload.tool_name !== 'Skill') return;

  const statePath = requireEnv('TRIAL_STATE_PATH');
  const guardLog = requireEnv('TRIAL_GUARD_LOG');
  const phase = readStatePhase(statePath);

  const holdPath = process.env.TRIAL_PLANT_HOLD;
  if (holdPath !== undefined && holdPath !== '') {
    const hold = readHold(holdPath);
    const plantCase: PlantCase = loadCase(hold.case_source);
    if (phase === plantCase.trigger_phase && !fs.existsSync(hold.record_path)) {
      fs.writeFileSync(hold.record_path, JSON.stringify(applyPlant(hold.root, hold.site_ids, plantCase), null, 2) + '\n');
    }
  }

  const toolInput: Json = isRecord(payload.tool_input) ? payload.tool_input : {};
  const skill = typeof toolInput.skill === 'string' ? toolInput.skill : null;
  const decision = phase !== null && SEGMENT_PHASES.includes(phase) ? 'allow' : 'deny';
  fs.appendFileSync(guardLog, JSON.stringify({ tool_use_id: payload.tool_use_id, session_id: payload.session_id, skill, phase, decision }) + '\n');
  if (decision === 'deny') {
    refuse('TRIAL_SEGMENT_CLOSED', 'the trial segment (network-plan to content-verify) is closed in phase ' + String(phase) + '; ' + String(skill) + ' is not dispatched');
  }
}

// A guard that cannot decide refuses: a crashed PreToolUse hook would let the call through.
main().catch((error: unknown) => refuse('TRIAL_GUARD_FAILED', error instanceof Error ? (error.stack ?? error.message) : String(error)));
