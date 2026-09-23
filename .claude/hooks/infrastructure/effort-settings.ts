/**
 * EFFORT SETTINGS - read-only settings reader
 *
 * Reads CLAUDE_CODE_EFFORT_LEVEL plus the readable settings files
 * (user, project, project-local, OS managed file and managed-settings.d).
 * Never writes to any settings file. Sources the guard cannot read
 * (--settings, server-managed, MDM, org cap) are always reported as
 * unreadable and never block.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { AvailableModels, EffortCap } from './effort-guard';

export interface EffortSettings {
  envOverride: string | null;
  caps: EffortCap[];
  availableModels: AvailableModels;
  unreadableSources: string[];
}

export interface EffortSettingsRoots {
  homeDir?: string;
  managedDir?: string;
}

const ALWAYS_UNREADABLE = ['--settings', 'server-managed', 'mdm', 'org-cap'];

function defaultManagedDir(): string {
  if (process.platform === 'darwin') {
    return path.join('/Library', 'Application Support', 'ClaudeCode');
  }
  if (process.platform === 'win32') {
    return path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'ClaudeCode');
  }
  return '/etc/claude-code';
}

type SettingsRead =
  | { kind: 'ok'; data: Record<string, unknown> }
  | { kind: 'missing' }
  | { kind: 'unreadable' };

function readSettingsFile(filePath: string): SettingsRead {
  let content: string;
  try {
    content = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? { kind: 'missing' } : { kind: 'unreadable' };
  }
  try {
    const parsed: unknown = JSON.parse(content);
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { kind: 'ok', data: parsed as Record<string, unknown> };
    }
    return { kind: 'unreadable' };
  } catch {
    return { kind: 'unreadable' };
  }
}

function stringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const entries = value.filter((entry): entry is string => typeof entry === 'string');
  return entries.length === value.length ? entries : null;
}

interface SettingsSource {
  source: string;
  filePath: string;
  managed: boolean;
}

export function readEffortSettings(projectDir: string, roots: EffortSettingsRoots = {}): EffortSettings {
  const homeDir = roots.homeDir ?? os.homedir();
  const managedDir = roots.managedDir ?? defaultManagedDir();

  const sources: SettingsSource[] = [
    { source: 'managed-settings', filePath: path.join(managedDir, 'managed-settings.json'), managed: true },
  ];

  const managedExtraDir = path.join(managedDir, 'managed-settings.d');
  let managedExtra: string[] = [];
  try {
    managedExtra = fs.readdirSync(managedExtraDir)
      .filter((name) => name.endsWith('.json'))
      .sort();
  } catch {
    managedExtra = [];
  }
  for (const name of managedExtra) {
    sources.push({ source: `managed-settings.d/${name}`, filePath: path.join(managedExtraDir, name), managed: true });
  }

  sources.push(
    { source: 'user-settings', filePath: path.join(homeDir, '.claude', 'settings.json'), managed: false },
    { source: 'project-settings', filePath: path.join(projectDir, '.claude', 'settings.json'), managed: false },
    { source: 'project-local-settings', filePath: path.join(projectDir, '.claude', 'settings.local.json'), managed: false },
  );

  const caps: EffortCap[] = [];
  const unreadableSources = [...ALWAYS_UNREADABLE];
  let managedModels: string[] | null = null;
  let userModels: string[] | null = null;

  for (const { source, filePath, managed } of sources) {
    const read = readSettingsFile(filePath);
    if (read.kind === 'missing') continue;
    if (read.kind === 'unreadable') {
      unreadableSources.push(source);
      continue;
    }
    if (typeof read.data.maxEffortLevel === 'string') {
      caps.push({ source, level: read.data.maxEffortLevel });
    }
    const models = stringList(read.data.availableModels);
    if (models !== null) {
      if (managed) managedModels = models;
      else userModels = models;
    }
  }

  const envOverride = process.env.CLAUDE_CODE_EFFORT_LEVEL;
  return {
    envOverride: envOverride ? envOverride : null,
    caps,
    availableModels: { managed: managedModels, user: userModels },
    unreadableSources,
  };
}
