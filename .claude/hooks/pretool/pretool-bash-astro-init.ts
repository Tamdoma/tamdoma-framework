#!/usr/bin/env bun
/**
 * PRETOOL BASH HOOK
 *
 * 1. Runs unified browser-path enforcement for every Bash command
 * 2. D2: Blocks scaffolding commands (npm create astro@latest, etc.) in existing projects
 *
 * Source: 2024-12-18-astro-development-audit.md (Spiffy-Singularity Incident)
 *
 * Problem:
 * - `npm create astro@latest` prompts for project name interactively
 * - Agent provides random input or accepts default
 * - Creates nested project directory with random name (e.g., "spiffy-singularity")
 *
 * Solution:
 * - Block all interactive scaffolding commands when project already exists
 * - Force use of manual file creation with templates
 *
 * Run: bun .claude/hooks/pretool/pretool-bash-astro-init.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import { emit, readRequiredHookStdinJson, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';
import { activeWorkspace } from '../infrastructure/paths';
import { classifySpecBashMutation } from '../validation/classify-spec-bash-mutation';
import type { EnforcementResult, NormalizedInvocation } from '../types';

/**
 * Dangerous scaffolding commands that create nested projects
 */
export const BLOCKED_PATTERNS: RegExp[] = [
  // Astro
  /npm\s+create\s+astro/i,
  /npm\s+init\s+astro/i,
  /npx\s+create-astro/i,
  /pnpm\s+create\s+astro/i,
  /yarn\s+create\s+astro/i,
  /bun\s+create\s+astro/i,

  // Next.js
  /npx\s+create-next-app/i,
  /npm\s+create\s+next-app/i,
  /yarn\s+create\s+next-app/i,
  /pnpm\s+create\s+next-app/i,

  // Vite
  /npm\s+create\s+vite/i,
  /npx\s+create-vite/i,
  /yarn\s+create\s+vite/i,
  /pnpm\s+create\s+vite/i,

  // React
  /npx\s+create-react-app/i,
  /npm\s+create\s+react-app/i,

  // Vue
  /npm\s+create\s+vue/i,
  /npm\s+init\s+vue/i,

  // Svelte
  /npm\s+create\s+svelte/i,
  /npx\s+create-svelte/i,

  // Generic npm init with template
  /npm\s+init\s+@/i,
];

/**
 * Project indicator files - if any exist, project is already initialized
 */
export const PROJECT_INDICATORS: string[] = [
  'package.json',
  'astro.config.mjs',
  'astro.config.ts',
  'next.config.js',
  'next.config.mjs',
  'vite.config.js',
  'vite.config.ts',
  'svelte.config.js',
  'nuxt.config.ts',
  'angular.json',
];

/**
 * Check if command matches any blocked pattern
 */
export function isBlockedCommand(command: string): boolean {
  return BLOCKED_PATTERNS.some(pattern => pattern.test(command));
}

/**
 * Check if project is already initialized in current directory
 */
export function projectExists(directory: string = process.cwd()): { exists: boolean; indicators: string[] } {
  const foundIndicators: string[] = [];

  for (const indicator of PROJECT_INDICATORS) {
    const indicatorPath: string = path.join(directory, indicator);
    if (fs.existsSync(indicatorPath)) {
      foundIndicators.push(indicator);
    }
  }

  return {
    exists: foundIndicators.length > 0,
    indicators: foundIndicators
  };
}

/**
 * Format blocking message (compact)
 */
function formatBlockMessage(command: string, indicators: string[]): string {
  return `[tamdoma][BLOCK][scaffolding] Cannot run "${command.slice(0, 30)}..." in existing project (${indicators.slice(0, 3).join(',')}); use manual file creation`;
}

/**
 * Main validation function
 */
async function main(): Promise<void> {
  const stdinResult = await readRequiredHookStdinJson();
  if (!stdinResult.ok) {
    emit('BLOCK', 'hook-input-invalid', 'Bash enforcement hook received invalid stdin JSON', {
      script: 'pretool-bash-astro-init.ts',
      error: stdinResult.error.message
    });
    exitBlock();
  }

  try {
    const { toolName, toolInput, sessionId } = stdinResult.data;

    if (sessionId !== null) {
      try { refreshLease(sessionId, leaseNow()); } catch {}
    }

    // Only check Bash commands
    if (toolName !== 'Bash') {
      exitAllow();
    }

    const command: string = (toolInput.command as string) || '';

    const { normalizeInvocation, runEnforcement, formatResult } = require('../infrastructure/enforcement');
    const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);
    try {
      const result: EnforcementResult = await runEnforcement(invocation, { phase: 'pre', sessionId, agentId: stdinResult.data.agentId ?? undefined });
      if (!result.allowed) {
        exitBlock(formatResult(result));
      }
    } catch (enforcementErr) {
      emit('BLOCK', 'browser-enforcement-error', 'Enforcement error, blocking', {
        error: (enforcementErr as Error).message,
      });
      exitBlock();
    }

    const specMutation = classifySpecBashMutation(command, activeWorkspace(), stdinResult.data.cwd);
    if (!specMutation.allowed) {
      emit('BLOCK', specMutation.code!, specMutation.message!, {
        script: 'pretool-bash-astro-init.ts'
      });
      exitBlock();
    }

    // Check if this is a blocked scaffolding command
    if (!isBlockedCommand(command)) {
      exitAllow();
    }

    // Check if project already exists
    const project = projectExists();

    if (project.exists) {
      exitBlock(formatBlockMessage(command, project.indicators));
    }

    // Project doesn't exist - allow the command (but this is rare in our workflow)
    exitAllow();

  } catch (error) {
    emit('BLOCK', 'browser-pre-enforcement-error', 'Pre-enforcement error, blocking', {
      script: 'pretool-bash-astro-init.ts',
      error: (error as Error).message,
    });
    exitBlock();
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}
