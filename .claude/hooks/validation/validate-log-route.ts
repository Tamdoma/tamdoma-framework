/**
 * LOG ROUTE VALIDATION (D1 + D7)
 *
 * Enforces the Route: line contract on skill execution logs at write time.
 * Every log must carry exactly one Route: line in the body before
 * '## Summary', in one of three forms:
 *
 *   Route: <route-name>                        -> key in the skill's routes: map
 *   Route: local-plan: <partition>/<name>[, ...] -> every id resolves to a file
 *   Route: whole-skill                         -> only when no subroutines/ dir
 *                                                 or the route resolves empty
 *
 * Subroutine file resolution mirrors inject-context.ts: flat
 * .claude/skills/<skill>/subroutines/<id>.md, then nested
 * .claude/skills/<skill>/subroutines/<id>/SKILL.md. Skill name comes from
 * the logs/<skill-name>/ path segment.
 */

import * as fs from 'fs';
import * as path from 'path';
import { emit } from '../infrastructure/hook-logger';
import { logSummaryRegion } from '../infrastructure/log-coverage';
import { resolveInClaude } from '../infrastructure/paths';
import { getSkillByName } from '../infrastructure/skill-registry';


interface LogRouteResult {
  allowed: boolean;
  message?: string;
  warnings?: string[];
}

// Two log shapes, mutually exclusive by construction:
//   root:      .spec/<category>/logs/<skill>/<file>.md      -> skill is segment 1 after logs/
//   workspace: .spec/workspaces/<ws>/logs/<category>/<skill>/<file>.md -> skill is segment 2
const ROOT_LOG_PATTERN = /\.spec\/[^/]+\/logs\/([^/]+)\//i;
const WORKSPACE_LOG_PATTERN = /\.spec\/workspaces\/[^/]+\/logs\/[^/]+\/([^/]+)\//i;
const ROUTE_LINE_PATTERN = /^Route:\s*(.+)$/gm;
const COVERAGE_LINE_PATTERN = /^Coverage:\s*(.*)$/gm;
const LOCAL_PLAN_PREFIX = 'local-plan:';

function block(code: string, detail: string, filePath: string): LogRouteResult {
  emit('BLOCK', 'log-route', detail, { path: filePath, code });
  return { allowed: false, message: `[tamdoma][BLOCK][log-route][${code}] ${detail}` };
}

function isSkillLogPath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return ROOT_LOG_PATTERN.test(normalized) || WORKSPACE_LOG_PATTERN.test(normalized);
}

function extractSkillName(filePath: string): string | null {
  const normalized = filePath.replace(/\\/g, '/');
  const match = normalized.match(WORKSPACE_LOG_PATTERN) ?? normalized.match(ROOT_LOG_PATTERN);
  return match ? match[1] : null;
}

function logBody(content: string): string {
  const normalized = content.replace(/\r\n/g, '\n');
  if (normalized.startsWith('---\n')) {
    const end = normalized.indexOf('\n---', 4);
    if (end !== -1) return normalized.slice(end);
  }
  return normalized;
}

function subroutineFileExists(skillName: string, subroutineId: string): boolean {
  const flat = resolveInClaude('skills', skillName, 'subroutines', `${subroutineId}.md`);
  if (fs.existsSync(flat)) return true;
  const nested = resolveInClaude('skills', skillName, 'subroutines', subroutineId, 'SKILL.md');
  return fs.existsSync(nested);
}

function missingSubroutines(skillName: string, ids: string[]): string[] {
  return ids.filter((id) => !subroutineFileExists(skillName, id));
}

// After the Route check passes, the log's ## Summary region must end with
// exactly one Coverage: line: 'Coverage: complete' or
// 'Coverage: residue: <obligation>[; <obligation>]'.
function coverageResult(body: string, filePath: string): LogRouteResult {
  const region = logSummaryRegion(body);
  if (region === null) {
    return block(
      'log-coverage-missing',
      'Log has no ## Summary heading. Add one ending with exactly one Coverage: line: Coverage: complete or Coverage: residue: <obligation>.',
      filePath
    );
  }

  const coverageLines = [...region.matchAll(COVERAGE_LINE_PATTERN)];
  if (coverageLines.length === 0) {
    return block(
      'log-coverage-missing',
      'Log ## Summary region has no Coverage: line. End it with exactly one: Coverage: complete or Coverage: residue: <obligation>.',
      filePath
    );
  }
  if (coverageLines.length > 1) {
    return block(
      'log-coverage-shape',
      'Log ## Summary region has ' + coverageLines.length + ' Coverage: lines; exactly one is required.',
      filePath
    );
  }

  const value = coverageLines[0][1].trim();
  if (value === '') {
    return block(
      'log-coverage-shape',
      'Coverage: line has an empty value. Use Coverage: complete or Coverage: residue: <obligation>.',
      filePath
    );
  }
  if (value !== 'complete' && !/^residue:\s*\S/.test(value)) {
    return block(
      'log-coverage-shape',
      'Coverage value ' + value + ' is invalid. Use Coverage: complete or Coverage: residue: <obligation>.',
      filePath
    );
  }

  const afterCoverage = region.slice(coverageLines[0].index + coverageLines[0][0].length);
  if (afterCoverage.split('\n').some((line) => line.trim() !== '')) {
    return block(
      'log-coverage-not-last',
      'Coverage: line must be the last non-empty line of the ## Summary region.',
      filePath
    );
  }

  return { allowed: true };
}

export function validateLogRoute(filePath: string, content: string): LogRouteResult {
  if (!isSkillLogPath(filePath)) {
    return { allowed: true };
  }

  // Edit calls whose post-edit content cannot be reconstructed carry empty
  // content; nothing to check. Empty logs are caught by deliverable
  // verification, not here.
  if (!content.trim()) {
    return { allowed: true };
  }

  const skillName = extractSkillName(filePath);
  const skill = skillName ? getSkillByName(skillName) : null;
  if (!skill) {
    return block(
      'log-route-skill-unknown',
      `Cannot resolve skill '${skillName ?? '?'}' from log path or registry; cannot verify Route line.`,
      filePath
    );
  }

  const body = logBody(content);
  const summaryIndex = body.indexOf('## Summary');
  const region = summaryIndex === -1 ? body : body.slice(0, summaryIndex);
  const routeLines = [...region.matchAll(ROUTE_LINE_PATTERN)];

  if (routeLines.length !== 1) {
    return block(
      'log-route-missing',
      routeLines.length === 0
        ? 'Log has no Route: line before ## Summary. Add exactly one: Route: <route-name>, Route: local-plan: <partition>/<name>[, ...], or Route: whole-skill.'
        : `Log has ${routeLines.length} Route: lines before ## Summary; exactly one is required.`,
      filePath
    );
  }

  const value = routeLines[0][1].trim();

  if (value === 'whole-skill') {
    const hasSubroutinesDir = fs.existsSync(resolveInClaude('skills', skill.name, 'subroutines'));
    const routeEntries = skill.routes?.['whole-skill'] ?? skill.routes?.['default'] ?? [];
    if (!hasSubroutinesDir || routeEntries.length === 0) {
      return coverageResult(body, filePath);
    }
    return block(
      'log-route-unknown',
      `Route 'whole-skill' is only valid when the skill has no subroutines/ directory or the route resolves empty. Declared routes: ${Object.keys(skill.routes ?? {}).join(', ') || 'none'}.`,
      filePath
    );
  }

  if (value.startsWith(LOCAL_PLAN_PREFIX)) {
    const ids = value.slice(LOCAL_PLAN_PREFIX.length).split(',').map((id) => id.trim()).filter((id) => id !== '');
    const missing = missingSubroutines(skill.name, ids);
    if (missing.length > 0) {
      return block(
        'log-route-file-missing',
        `Route local-plan lists subroutine ids with no file: ${missing.join(', ')}. Expected .claude/skills/${skill.name}/subroutines/<id>.md or <id>/SKILL.md.`,
        filePath
      );
    }
    return coverageResult(body, filePath);
  }

  const route = skill.routes?.[value];
  if (!route) {
    return block(
      'log-route-unknown',
      `Route '${value}' is not declared in ${skill.name} routes:. Declared routes: ${Object.keys(skill.routes ?? {}).join(', ') || 'none'}.`,
      filePath
    );
  }

  const missing = missingSubroutines(skill.name, route);
  if (missing.length > 0) {
    return block(
      'log-route-file-missing',
      `Route '${value}' lists subroutine ids with no file: ${missing.join(', ')}. Expected .claude/skills/${skill.name}/subroutines/<id>.md or <id>/SKILL.md.`,
      filePath
    );
  }

  return coverageResult(body, filePath);
}
