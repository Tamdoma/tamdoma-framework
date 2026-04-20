/**
 * DELIVERABLE VERIFICATION
 *
 * Deterministic local checks that run after skill phase completion.
 * Shared mechanical foundation for phase progression and shared-output promotion.
 *
 * Checks:
 * 1. Log file exists and is non-empty
 * 2. Legacy top-level deliverable_path exists if specified
 * 3. Legacy top-level deliverable_dir exists and is non-empty if specified
 * 4. Output paths from handoff exist on disk
 * 5. Canonical deliverables from outputs.* and the execution log exist on disk
 * 6. Canonical deliverables do not contain placeholder text
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveInRepo } from './paths';
import { emit } from './hook-logger';

export interface DeliverableVerificationResult {
  passed: boolean;
  checks: { name: string; passed: boolean; detail: string }[];
}

const MAX_DELIVERABLE_SCAN_FILES = 20;
const MAX_PLACEHOLDER_SCAN_LINES = 200;

function resolveRepoRelativePath(inputPath: string): string {
  return resolveInRepo(inputPath.replace(/^[/\\]+/, ''));
}

function extractDeliverablePathFromListItem(item: string): string | null {
  let candidate = item.trim();

  for (const separator of [' — ', ' - ']) {
    const separatorIndex = candidate.indexOf(separator);
    if (separatorIndex >= 0) {
      candidate = candidate.slice(0, separatorIndex).trim();
      break;
    }
  }

  if (candidate.startsWith('`') && candidate.endsWith('`') && candidate.length > 1) {
    candidate = candidate.slice(1, -1).trim();
  }

  return candidate.length > 0 ? candidate : null;
}

function readDeliverablesCreatedPaths(logPath: string | null): string[] {
  if (!logPath) {
    return [];
  }

  try {
    const resolvedLogPath = resolveRepoRelativePath(logPath);
    if (!fs.existsSync(resolvedLogPath)) {
      return [];
    }

    const logLines = fs.readFileSync(resolvedLogPath, 'utf8').split(/\r?\n/);
    const deliverablesHeadingIndex = logLines.findIndex((line) => line.trim().startsWith('## Deliverables Created'));
    if (deliverablesHeadingIndex < 0) {
      return [];
    }

    const loggedPaths: string[] = [];
    for (let index = deliverablesHeadingIndex + 1; index < logLines.length; index++) {
      const trimmedLine = logLines[index].trim();
      if (trimmedLine.startsWith('## ')) {
        break;
      }
      if (!trimmedLine.startsWith('- ')) {
        continue;
      }

      const extractedPath = extractDeliverablePathFromListItem(trimmedLine.slice(2));
      if (extractedPath) {
        loggedPaths.push(resolveRepoRelativePath(extractedPath));
      }
    }

    return loggedPaths;
  } catch {
    return [];
  }
}

function collectDeliverablePaths(
  logPath: string | null,
  handoff?: Record<string, unknown> | null
): string[] {
  const deliverablePaths = new Set<string>();
  const outputs = handoff?.outputs && typeof handoff.outputs === 'object'
    ? handoff.outputs as Record<string, unknown>
    : null;

  const deliverablePath = outputs?.deliverable_path;
  if (typeof deliverablePath === 'string') {
    deliverablePaths.add(resolveRepoRelativePath(deliverablePath));
  }

  const deliverableDir = outputs?.deliverable_dir;
  if (typeof deliverableDir === 'string') {
    try {
      const resolvedDir = resolveRepoRelativePath(deliverableDir);
      if (fs.existsSync(resolvedDir) && fs.statSync(resolvedDir).isDirectory()) {
        const files = fs.readdirSync(resolvedDir, { withFileTypes: true })
          .filter((entry) => entry.isFile())
          .slice(0, MAX_DELIVERABLE_SCAN_FILES);

        for (const file of files) {
          deliverablePaths.add(path.join(resolvedDir, file.name));
        }
      }
    } catch {
      // Directory existence is already covered by the legacy checks.
    }
  }

  for (const loggedPath of readDeliverablesCreatedPaths(logPath)) {
    deliverablePaths.add(loggedPath);
  }

  return Array.from(deliverablePaths);
}

function findPlaceholderPattern(content: string): string | null {
  if (content.includes('[TODO]')) {
    return '[TODO]';
  }
  if (content.includes('[PLACEHOLDER]')) {
    return '[PLACEHOLDER]';
  }
  if (/lorem ipsum/i.test(content)) {
    return 'Lorem ipsum';
  }
  if (content.includes('[Your ')) {
    return '[Your ';
  }
  return null;
}

/**
 * Run deliverable verification checks for a phase completion.
 *
 * @param logPath - Path to the execution log
 * @param handoff - The handoff object (may contain deliverable_path, deliverable_dir, outputs)
 * @returns Result with pass/fail and individual check details
 */
export function runDeliverableVerification(
  logPath: string | null,
  handoff?: Record<string, unknown> | null
): DeliverableVerificationResult {
  const checks: DeliverableVerificationResult['checks'] = [];
  const deliverablePaths = collectDeliverablePaths(logPath, handoff);

  // Check 1: Log file exists and is non-empty
  if (logPath) {
    try {
      const resolved = resolveInRepo(logPath);
      if (fs.existsSync(resolved)) {
        const stat = fs.statSync(resolved);
        if (stat.size > 0) {
          checks.push({ name: 'log_exists', passed: true, detail: `Log exists (${stat.size} bytes)` });
        } else {
          checks.push({ name: 'log_exists', passed: false, detail: 'Log file is empty' });
        }
      } else {
        checks.push({ name: 'log_exists', passed: false, detail: `Log not found: ${logPath}` });
      }
    } catch (e) {
      checks.push({ name: 'log_exists', passed: false, detail: `Log check error: ${(e as Error).message}` });
    }
  }

  // Check 2: deliverable_path exists
  if (handoff?.deliverable_path && typeof handoff.deliverable_path === 'string') {
    try {
      const resolved = resolveInRepo(handoff.deliverable_path);
      if (fs.existsSync(resolved)) {
        checks.push({ name: 'deliverable_path', passed: true, detail: 'Deliverable path exists' });
      } else {
        checks.push({ name: 'deliverable_path', passed: false, detail: `Deliverable not found: ${handoff.deliverable_path}` });
      }
    } catch (e) {
      checks.push({ name: 'deliverable_path', passed: false, detail: `Deliverable check error: ${(e as Error).message}` });
    }
  }

  // Check 3: deliverable_dir exists and is non-empty
  if (handoff?.deliverable_dir && typeof handoff.deliverable_dir === 'string') {
    try {
      const resolved = resolveInRepo(handoff.deliverable_dir);
      if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
        const files = fs.readdirSync(resolved);
        if (files.length > 0) {
          checks.push({ name: 'deliverable_dir', passed: true, detail: `Directory has ${files.length} file(s)` });
        } else {
          checks.push({ name: 'deliverable_dir', passed: false, detail: 'Deliverable directory is empty' });
        }
      } else {
        checks.push({ name: 'deliverable_dir', passed: false, detail: `Directory not found: ${handoff.deliverable_dir}` });
      }
    } catch (e) {
      checks.push({ name: 'deliverable_dir', passed: false, detail: `Directory check error: ${(e as Error).message}` });
    }
  }

  // Check 4: output paths from handoff.outputs
  if (handoff?.outputs && typeof handoff.outputs === 'object') {
    const outputs = handoff.outputs as Record<string, unknown>;
    for (const [key, value] of Object.entries(outputs)) {
      if (key === 'ownership') {
        continue;
      }
      if (typeof value === 'string' && (value.includes('/') || value.includes('\\'))) {
        try {
          const resolved = resolveInRepo(value);
          if (fs.existsSync(resolved)) {
            checks.push({ name: `output.${key}`, passed: true, detail: 'Output exists' });
          } else {
            checks.push({ name: `output.${key}`, passed: false, detail: `Output not found: ${value}` });
          }
        } catch {
          // Skip non-path outputs
        }
      }
    }
  }

  // Check 5: canonical deliverables from outputs.* and the log exist
  for (const deliverablePath of deliverablePaths) {
    const deliverableExists = fs.existsSync(deliverablePath);
    checks.push({
      name: 'log_deliverable',
      passed: deliverableExists,
      detail: deliverableExists
        ? `Deliverable exists: ${deliverablePath}`
        : `Deliverable not found: ${deliverablePath}`
    });
  }

  // Check 6: canonical deliverables do not contain placeholder content
  for (const deliverablePath of deliverablePaths) {
    if (!fs.existsSync(deliverablePath) || !fs.statSync(deliverablePath).isFile()) {
      continue;
    }

    try {
      const limitedContent = fs.readFileSync(deliverablePath, 'utf8')
        .split(/\r?\n/)
        .slice(0, MAX_PLACEHOLDER_SCAN_LINES)
        .join('\n');
      const placeholderPattern = findPlaceholderPattern(limitedContent);
      checks.push({
        name: 'placeholder',
        passed: placeholderPattern === null,
        detail: placeholderPattern === null
          ? `No placeholder text in ${deliverablePath}`
          : `Placeholder text found in ${deliverablePath}: ${placeholderPattern}`
      });
    } catch (error) {
      checks.push({
        name: 'placeholder',
        passed: false,
        detail: `Placeholder scan error for ${deliverablePath}: ${(error as Error).message}`
      });
    }
  }

  const passed = checks.length === 0 || checks.every(c => c.passed);

  if (!passed) {
    const failedNames = checks.filter(c => !c.passed).map(c => `${c.name}: ${c.detail}`);
    emit('WARN', 'deliverable-verification-failed',
      `Deliverable verification failed: ${failedNames.join('; ')}`);
  } else {
    emit('INFO', 'deliverable-verification-passed',
      `Deliverable verification passed (${checks.length} checks)`);
  }

  return { passed, checks };
}
