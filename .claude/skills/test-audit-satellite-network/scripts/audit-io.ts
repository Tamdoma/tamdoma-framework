import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { updateNetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { AuditHalt, type AuditConfig, type AuditHandoff, type PhaseLogItem } from './audit-core';

declare const Bun: {
  spawnSync: (options: { cmd: string[]; stdout?: 'pipe'; stderr?: 'pipe'; env?: Record<string, string | undefined> }) => { exitCode: number; stdout: Uint8Array; stderr: Uint8Array };
  spawn: (options: { cmd: string[]; stdout?: 'pipe'; stderr?: 'pipe'; env?: Record<string, string | undefined> }) => { exited: Promise<number>; stdout: ReadableStream<Uint8Array>; stderr: ReadableStream<Uint8Array> };
};

export function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

export function stableJson(value: object): string {
  return `${JSON.stringify(sortValue(value), null, 2)}\n`;
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, sortValue(entry)]));
  }
  return value;
}

export function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

export function writeJson(filePath: string, value: object): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, stableJson(value));
}

export function writeText(filePath: string, value: string): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, value);
}

export async function appendPhaseLogEvent(handoff: AuditHandoff, event: PhaseLogItem): Promise<number | null> {
  if (handoff.inputs.ledger_path === undefined) return null;
  const ledgerPath = resolveRepoPathField(handoff.inputs.ledger_path);
  if (!existsSync(ledgerPath)) throw new AuditHalt('MISSING_INPUTS', ledgerPath);
  let index = -1;
  await updateNetworkLedger(ledgerPath, (ledger) => {
    index = ledger.phase_log.length;
    return { ...ledger, phase_log: [...ledger.phase_log, event] };
  });
  return index;
}

export function hashFile(filePath: string): string {
  return existsSync(filePath) ? sha256(readFileSync(filePath, 'utf8')) : sha256('');
}

export function readHandoff(pathArg: string): AuditHandoff {
  const handoff = readJson<AuditHandoff>(pathArg);
  if (handoff.$schema !== 'handoff-v1') throw new AuditHalt('INVALID_HANDOFF', 'handoff schema must be handoff-v1');
  return handoff;
}

export function readConfig(handoff: AuditHandoff): AuditConfig {
  if (!handoff.inputs.network_config_path) throw new AuditHalt('MISSING_INPUTS', 'network_config_path');
  const networkConfigPath = resolveRepoPathField(handoff.inputs.network_config_path);
  if (!existsSync(networkConfigPath)) throw new AuditHalt('MISSING_INPUTS', networkConfigPath);
  return readJson<AuditConfig>(networkConfigPath);
}

export function commandResult(cmd: string[], haltCode: string): { exitCode: number; stdout: string; stderr: string } {
  let result: { exitCode: number; stdout: Uint8Array; stderr: Uint8Array };
  try {
    result = Bun.spawnSync({ cmd, stdout: 'pipe', stderr: 'pipe', env: process.env });
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') throw new AuditHalt(haltCode, cmd[0]);
    throw error;
  }
  const decoder = new TextDecoder();
  return { exitCode: result.exitCode, stdout: decoder.decode(result.stdout).trim(), stderr: decoder.decode(result.stderr).trim() };
}

export function commandOutput(cmd: string[], haltCode: string): string {
  const result = commandResult(cmd, haltCode);
  if (result.exitCode !== 0) throw new AuditHalt(haltCode, result.stderr);
  return result.stdout;
}

const BLEPSIS_INSTALL = 'Install blepsis: \`git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install\` (Node 22+, Chrome-family browser).';

// Async sibling for children that fetch a live URL: spawnSync runs zero event-loop
// ticks, so the dist server beside a blocking spawn could never answer (learnings
// 2026-09-26). Server-owning checks must use this.
export async function commandResultAsync(cmd: string[], haltCode: string): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  let proc: ReturnType<typeof Bun.spawn>;
  try {
    proc = Bun.spawn({ cmd, stdout: 'pipe', stderr: 'pipe', env: process.env });
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      throw new AuditHalt(haltCode, cmd[0] === 'blepsis' ? `blepsis: ${BLEPSIS_INSTALL}` : cmd[0]);
    }
    throw error;
  }
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited
  ]);
  return { exitCode, stdout: stdout.trim(), stderr: stderr.trim() };
}

export function runtimePackageVersion(packageName: string, haltCode: string): string {
  return commandOutput(['node', '-p', "require(process.argv[1] + '/package.json').version", packageName], haltCode);
}
