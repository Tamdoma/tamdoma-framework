/**
 * LOG ROUTE VALIDATION (D1 + D4)
 *
 * Gate on the proposed log bytes. Facts live in the log frontmatter and are
 * read by the shared log-facts reader; the body is free prose and no
 * body-placement rules apply here.
 *
 * Kept function checks: the skill resolves from the log path, the dispatched
 * context exists (the log path is the declared output of a dispatched
 * handoff), context route entries and local_plans resolve to subroutine
 * files, and 'whole-skill' is valid only when it resolves empty. Unresolved
 * facts block with the reader's repair request as the message.
 *
 * Subroutine file resolution mirrors inject-context.ts: flat
 * .claude/skills/<skill>/subroutines/<id>.md, then nested
 * .claude/skills/<skill>/subroutines/<id>/SKILL.md. Skill name comes from
 * the logs/<skill-name>/ path segment.
 */

import * as fs from 'fs';
import { emit } from '../infrastructure/hook-logger';
import {
  UnresolvedLogFacts,
  logFactsContextForLogPath,
  parseLogFacts,
  validSidecarFacts
} from '../infrastructure/log-facts';
import { batchParentFromContent } from '../infrastructure/frontmatter-utils';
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

function subroutineFileExists(skillName: string, subroutineId: string): boolean {
  const flat = resolveInClaude('skills', skillName, 'subroutines', `${subroutineId}.md`);
  if (fs.existsSync(flat)) return true;
  const nested = resolveInClaude('skills', skillName, 'subroutines', subroutineId, 'SKILL.md');
  return fs.existsSync(nested);
}

function missingSubroutines(skillName: string, ids: string[]): string[] {
  // A batch worker may use its batch.parent skill's injected subroutines,
  // the same allowance log-facts.ts gives its local_plans check.
  const skillFile = resolveInClaude('skills', skillName, 'SKILL.md');
  const parent = fs.existsSync(skillFile) ? batchParentFromContent(fs.readFileSync(skillFile, 'utf8')) : null;
  const planSkills = parent === null ? [skillName] : [skillName, parent];
  return ids.filter((id) => !planSkills.some((skill) => subroutineFileExists(skill, id)));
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
      `Cannot resolve skill '${skillName ?? '?'}' from log path or registry; cannot verify log facts.`,
      filePath
    );
  }

  const context = logFactsContextForLogPath(filePath);
  if (context === null) {
    return block(
      'log-facts-context-missing',
      'log_path is not the declared output of a dispatched handoff',
      filePath
    );
  }

  // A valid sidecar is the script outcome home for this log: the agent may
  // extend the free body and no body-facts parse applies. The route-entry
  // and whole-skill file checks below judge the dispatch, not the bytes, so
  // they stay; a malformed or id-mismatched sidecar throws and falls through
  // to the full body-facts path exactly like no sidecar.
  let sidecarFacts: ReturnType<typeof validSidecarFacts> = null;
  try {
    sidecarFacts = validSidecarFacts(filePath, context);
  } catch {
    sidecarFacts = null;
  }

  try {
    // Schema pass: context-free parse keeps the gate's subroutine-file check
    // ahead of the reader's context checks, which would otherwise preempt it
    // with log-facts-unresolved before file existence is tested.
    const draft = sidecarFacts === null ? parseLogFacts(content, null) : null;

    const missingEntries = missingSubroutines(skill.name, context.entries);
    if (missingEntries.length > 0) {
      return block(
        'log-route-file-missing',
        `Route '${context.route}' lists subroutine ids with no file: ${missingEntries.join(', ')}. Expected .claude/skills/${skill.name}/subroutines/<id>.md or <id>/SKILL.md.`,
        filePath
      );
    }

    if (draft !== null) {
      const missingPlans = missingSubroutines(skill.name, draft.local_plans);
      if (missingPlans.length > 0) {
        return block(
          'log-route-file-missing',
          `local_plans lists subroutine ids with no file: ${missingPlans.join(', ')}. Expected .claude/skills/${skill.name}/subroutines/<id>.md or <id>/SKILL.md.`,
          filePath
        );
      }
    }

    if (context.route === 'whole-skill') {
      const hasSubroutinesDir = fs.existsSync(resolveInClaude('skills', skill.name, 'subroutines'));
      const routeEntries = skill.routes?.['whole-skill'] ?? [];
      if (hasSubroutinesDir && routeEntries.length > 0) {
        return block(
          'log-route-unknown',
          `Route 'whole-skill' is only valid when the skill has no subroutines/ directory or the route resolves empty. Declared routes: ${Object.keys(skill.routes ?? {}).join(', ') || 'none'}.`,
          filePath
        );
      }
    }

    // Context-bound pass: skill equality, unit-id set, and fact resolution
    // against the dispatched handoff. Any UnresolvedLogFacts maps to a block
    // whose message is the reader's repair request.
    if (sidecarFacts === null) {
      parseLogFacts(content, context);
    }
    return { allowed: true };
  } catch (error) {
    if (error instanceof UnresolvedLogFacts) {
      return block('log-facts-unresolved', error.message, filePath);
    }
    throw error;
  }
}
