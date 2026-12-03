/**
 * SPEC PATH VALIDATOR
 *
 * Allows unmatched .spec/ writes with catalog guidance while blocking the protected core.
 */

import * as fs from 'fs';
import { activeWorkspace, repoRoot, resolveInClaude, rootSpecPath } from '../infrastructure/paths';
import { getSkillRegistry } from '../infrastructure/skill-registry';

interface SpecPatternDef {
  pattern: RegExp;
  description: string;
  displayPattern: string;
  scope: 'root' | 'workspace' | 'shared';
  family: SpecPatternFamily;
  extractCategory: (match: RegExpMatchArray) => string | null;
}

interface SpecPathResult {
  allowed: boolean;
  message: string;
  advisory?: string;
  category?: string;
  categoryParent?: string;
  categoryFamily?: SpecPatternFamily;
}

export type SpecPatternFamily =
  | 'deliverables'
  | 'qa'
  | 'logs'
  | 'context'
  | 'user'
  | 'orchestrator'
  | 'control-plane'
  | 'patches'
  | 'browser-automation'
  | 'runtime-pack'
  | 'infrastructure';

const FRAMEWORK_OWNED_FAMILIES: ReadonlySet<SpecPatternFamily> = new Set([
  'orchestrator',
  'control-plane',
  'patches',
  'browser-automation',
  'runtime-pack'
]);

const FRAMEWORK_FAMILY_BY_FIRST_SEGMENT: Readonly<Record<string, SpecPatternFamily | undefined>> = {
  'browser-automation': 'browser-automation',
  'config.md': 'control-plane',
  'data-led-pr-campaign': 'runtime-pack',
  'orchestrator': 'orchestrator',
  'patches': 'patches',
  'schema.md': 'control-plane'
};

// Structural first segments a root category-first lane must never read as a
// category: the framework-owned segments above plus workspaces/shared/user.
const RESERVED_ROOT_CATEGORIES: ReadonlySet<string> = new Set([
  ...Object.keys(FRAMEWORK_FAMILY_BY_FIRST_SEGMENT),
  'workspaces',
  'shared',
  'user'
]);

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function rootSpecPrefixPattern(): string {
  return `\\.spec/`;
}

function workspaceSpecPrefixPattern(workspace: string | null): string | null {
  if (!workspace) {
    return null;
  }
  return `\\.spec/workspaces/${escapeRegex(workspace)}/`;
}

function getSpecSegments(normalizedPath: string): string[] | null {
  const specIndex = normalizedPath.indexOf('.spec/');
  if (specIndex === -1) {
    return null;
  }

  const segments = normalizedPath.slice(specIndex).split('/').filter(Boolean);
  if (segments[0] !== '.spec') {
    return null;
  }

  if (segments[1] === 'workspaces' && segments[2]) {
    return segments.slice(3);
  }

  return segments.slice(1);
}

function prefixedPattern(prefix: string, definition: SpecPatternDef): SpecPatternDef {
  return { ...definition, pattern: new RegExp(`^${prefix}${definition.pattern.source}$`) };
}

function buildWorkspaceOutputPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /deliverables\/development\/offers\.yaml/, description: 'workspace offer reservation registry',
      displayPattern: '.spec/workspaces/[workspace]/deliverables/development/offers.yaml', scope: 'workspace', family: 'deliverables', extractCategory: () => 'development'
    }),
    prefixedPattern(prefix, {
      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/(_?[a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'workspace deliverable',
      displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill]/[name][.ext|/path]', scope: 'workspace', family: 'deliverables', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /qa\/([a-z-]+)\/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md/, description: 'workspace QA log',
      displayPattern: '.spec/workspaces/[workspace]/qa/[category]/[YYYY-MM-DD]-[task].md', scope: 'workspace', family: 'qa', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /deliverables\/([a-z-]+)(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'workspace deliverables gitkeep placeholder',
      displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill?]/.gitkeep', scope: 'workspace', family: 'deliverables', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /qa\/([a-z-]+)(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'workspace QA gitkeep placeholder',
      displayPattern: '.spec/workspaces/[workspace]/qa/[category]/[skill?]/.gitkeep', scope: 'workspace', family: 'qa', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /logs\/([a-z-]+)\/([a-z0-9-]+)\/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md/, description: 'workspace skill execution log',
      displayPattern: '.spec/workspaces/[workspace]/logs/[category]/[skill]/[YYYY-MM-DD]-[task].md', scope: 'workspace', family: 'logs', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /logs\/([a-z-]+)(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'workspace logs gitkeep placeholder',
      displayPattern: '.spec/workspaces/[workspace]/logs/[category]/[skill?]/.gitkeep', scope: 'workspace', family: 'logs', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)-pages\/([a-z0-9-]+)\.md/, description: 'workspace project-scoped per-page deliverable',
      displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill]/[project]/[kind]-pages/[page].md', scope: 'workspace', family: 'deliverables', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)\/manifest\.yaml/, description: 'workspace project manifest file',
      displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill]/[project]/manifest.yaml', scope: 'workspace', family: 'deliverables', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /infrastructure\/deploy\.yaml/, description: 'workspace infrastructure deploy config',
      displayPattern: '.spec/workspaces/[workspace]/infrastructure/deploy.yaml', scope: 'workspace', family: 'infrastructure', extractCategory: () => null
    })
  ];
}

function buildWorkspaceContextPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /context\/([a-z-]+)\/([a-z0-9-]+)\/unit-specs\/([a-z0-9-]+)\.(yaml|md)/, description: 'workspace unit spec file',
      displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/[unit-id].(yaml|md)', scope: 'workspace', family: 'context', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /context\/([a-z-]+)\/([a-z0-9-]+)\/unit-specs\/(_batch-assignments(?:\.candidate)?|_variant-assignments)\.yaml/, description: 'workspace batch or variant assignments file',
      displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/{_batch-assignments[.candidate],_variant-assignments}.yaml', scope: 'workspace', family: 'context', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /context\/([a-z-]+)\/([a-z0-9-]+)\/(_content-batch-assignments(?:\.candidate)?|manifest)\.yaml/, description: 'workspace content batch assignments, candidate, or manifest file',
      displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project]/{_content-batch-assignments[.candidate],manifest}.yaml', scope: 'workspace', family: 'context', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /context\/([a-z-]+)(\/[a-z0-9-]+)?(\/unit-specs)?\/\.gitkeep/, description: 'workspace context gitkeep placeholder',
      displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project?]/[unit-specs?]/.gitkeep', scope: 'workspace', family: 'context', extractCategory: (match) => match[1]
    })
  ];
}

function buildWorkspaceFrameworkPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /browser-automation\/recipes\/[a-z][a-z0-9-]*\/(recipe\.yaml|recipe\.md)/, description: 'workspace project recipe',
      displayPattern: '.spec/workspaces/[workspace]/browser-automation/recipes/[recipe-id]/recipe.(yaml|md)', scope: 'workspace', family: 'browser-automation', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /browser-automation\/overrides\/[a-z][a-z0-9-]*\.yaml/, description: 'workspace pack override',
      displayPattern: '.spec/workspaces/[workspace]/browser-automation/overrides/[pack-id].yaml', scope: 'workspace', family: 'browser-automation', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /browser-automation\/runs\/[A-Za-z0-9_\-.:]+\/(manifest\.json|log\.md|artifacts\/.+)/, description: 'workspace browser run',
      displayPattern: '.spec/workspaces/[workspace]/browser-automation/runs/[run-id]/(manifest.json|log.md|artifacts/[path])', scope: 'workspace', family: 'browser-automation', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /browser-automation\/(recipes|overrides|runs)\/\.gitkeep/, description: 'workspace browser automation gitkeep placeholder',
      displayPattern: '.spec/workspaces/[workspace]/browser-automation/(recipes|overrides|runs)/.gitkeep', scope: 'workspace', family: 'browser-automation', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /data-led-pr-campaign\/([a-z0-9](?:[a-z0-9-]*[a-z0-9])?)\/([A-Za-z0-9_\-.:]+)\/.+/, description: 'data-led-pr-campaign runtime pack',
      displayPattern: '.spec/workspaces/[workspace]/data-led-pr-campaign/[client-slug]/[run-id]/[path]', scope: 'workspace', family: 'runtime-pack', extractCategory: () => null
    })
  ];
}

function buildRuntimePatterns(prefix: string, display: string, scope: 'root' | 'workspace'): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /orchestrator\/(state|decisions)\.md/, description: 'orchestrator file',
      displayPattern: `${display}orchestrator/(state|decisions).md`, scope, family: 'orchestrator', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /orchestrator\/resume-state\.md/, description: 'orchestrator resume-state file',
      displayPattern: `${display}orchestrator/resume-state.md`, scope, family: 'orchestrator', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /orchestrator\/resume-state-archive\.md/, description: 'orchestrator resume-state archive file',
      displayPattern: `${display}orchestrator/resume-state-archive.md`, scope, family: 'orchestrator', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /orchestrator\/\.hook-state\.json/, description: 'hook state file',
      displayPattern: `${display}orchestrator/.hook-state.json`, scope, family: 'orchestrator', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /orchestrator\/handoffs\/.+\.json/, description: 'handoff file',
      displayPattern: `${display}orchestrator/handoffs/[name].json`, scope, family: 'orchestrator', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /user\/(?!deliverables\/|qa\/|logs\/|context\/).+/, description: 'user file',
      displayPattern: `${display}user/[path]`, scope, family: 'user', extractCategory: () => null
    })
  ];
}

function buildRootOutputPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/deliverables\/([a-z0-9-]+)\/([a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'category deliverable',
      displayPattern: '.spec/[category]/deliverables/[skill]/[name][.ext|/path]', scope: 'root', family: 'deliverables', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/qa\/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md/, description: 'category QA log',
      displayPattern: '.spec/[category]/qa/[YYYY-MM-DD]-[task].md', scope: 'root', family: 'qa', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/deliverables(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'deliverables gitkeep placeholder',
      displayPattern: '.spec/[category]/deliverables/[skill?]/.gitkeep', scope: 'root', family: 'deliverables', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/qa(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'QA gitkeep placeholder',
      displayPattern: '.spec/[category]/qa/[skill?]/.gitkeep', scope: 'root', family: 'qa', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/logs\/([a-z0-9-]+)\/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md/, description: 'skill execution log',
      displayPattern: '.spec/[category]/logs/[skill]/[YYYY-MM-DD]-[task].md', scope: 'root', family: 'logs', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/logs(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'logs gitkeep placeholder',
      displayPattern: '.spec/[category]/logs/[skill?]/.gitkeep', scope: 'root', family: 'logs', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/deliverables\/([a-z0-9-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)-pages\/([a-z0-9-]+)\.md/, description: 'project-scoped per-page deliverable',
      displayPattern: '.spec/[category]/deliverables/[skill]/[project]/[kind]-pages/[page].md', scope: 'root', family: 'deliverables', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/deliverables\/([a-z0-9-]+)\/([a-z0-9-]+)\/manifest\.yaml/, description: 'project manifest file',
      displayPattern: '.spec/[category]/deliverables/[skill]/[project]/manifest.yaml', scope: 'root', family: 'deliverables', extractCategory: (match) => match[1]
    })
  ];
}

function buildRootContextPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/context\/([a-z0-9-]+)\/unit-specs\/([a-z0-9-]+)\.(yaml|md)/, description: 'unit spec file',
      displayPattern: '.spec/[category]/context/[project]/unit-specs/[unit-id].(yaml|md)', scope: 'root', family: 'context', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/context\/([a-z0-9-]+)\/unit-specs\/(_batch-assignments(?:\.candidate)?|_variant-assignments)\.yaml/, description: 'batch or variant assignments file',
      displayPattern: '.spec/[category]/context/[project]/unit-specs/{_batch-assignments[.candidate],_variant-assignments}.yaml', scope: 'root', family: 'context', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/context\/([a-z0-9-]+)\/(_content-batch-assignments(?:\.candidate)?|manifest)\.yaml/, description: 'content batch assignments, candidate, or manifest file',
      displayPattern: '.spec/[category]/context/[project]/{_content-batch-assignments[.candidate],manifest}.yaml', scope: 'root', family: 'context', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/context(\/[a-z0-9-]+)?(\/unit-specs)?\/\.gitkeep/, description: 'context gitkeep placeholder',
      displayPattern: '.spec/[category]/context/[project?]/[unit-specs?]/.gitkeep', scope: 'root', family: 'context', extractCategory: (match) => match[1]
    })
  ];
}

function buildRootControlPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /orchestrator\/git-config\.yaml/, description: 'git automation config',
      displayPattern: '.spec/orchestrator/git-config.yaml', scope: 'root', family: 'orchestrator', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /patches\/[a-z0-9][a-z0-9._-]*\.patch/, description: 'framework patch archive file',
      displayPattern: '.spec/patches/[name].patch', scope: 'root', family: 'patches', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /patches\/\.gitkeep/, description: 'framework patch archive placeholder',
      displayPattern: '.spec/patches/.gitkeep', scope: 'root', family: 'patches', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /config\.md/, description: 'config file',
      displayPattern: '.spec/config.md', scope: 'root', family: 'control-plane', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /schema\.md/, description: 'derived blueprint schema file',
      displayPattern: '.spec/schema.md', scope: 'root', family: 'control-plane', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /shared\/infrastructure\/partner\.yaml/, description: 'partner identity file',
      displayPattern: '.spec/shared/infrastructure/partner.yaml', scope: 'root', family: 'control-plane', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /shared\/infrastructure\/deploy-accounts\.yaml/, description: 'deploy account registry file',
      displayPattern: '.spec/shared/infrastructure/deploy-accounts.yaml', scope: 'root', family: 'control-plane', extractCategory: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /shared\/business\/.+/, description: 'shared business fact file',
      displayPattern: '.spec/shared/business/[path]', scope: 'root', family: 'control-plane', extractCategory: () => null
    })
  ];
}

function buildWorkspaceSpecPatterns(prefix: string): SpecPatternDef[] {
  return [
    ...buildWorkspaceOutputPatterns(prefix),
    ...buildWorkspaceContextPatterns(prefix),
    ...buildWorkspaceFrameworkPatterns(prefix),
    ...buildRuntimePatterns(prefix, '.spec/workspaces/[workspace]/', 'workspace')
  ];
}

function buildSharedDeliverablesPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /shared\/deliverables\/([a-z-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'shared category deliverable',
      displayPattern: '.spec/shared/deliverables/[category]/[skill]/[name][.ext|/path]', scope: 'shared', family: 'deliverables', extractCategory: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /shared\/deliverables\/([a-z-]+)(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'shared deliverables gitkeep placeholder',
      displayPattern: '.spec/shared/deliverables/[category]/[skill?]/.gitkeep', scope: 'shared', family: 'deliverables', extractCategory: (match) => match[1]
    })
  ];
}

function buildRootSpecPatterns(prefix: string): SpecPatternDef[] {
  return [
    ...buildSharedDeliverablesPatterns(prefix),
    ...buildRootOutputPatterns(prefix),
    ...buildRuntimePatterns(prefix, '.spec/', 'root'),
    ...buildRootControlPatterns(prefix),
    ...buildRootContextPatterns(prefix)
  ];
}

function buildValidSpecPatterns(workspace: string | null): SpecPatternDef[] {
  const rootPatterns = buildRootSpecPatterns(rootSpecPrefixPattern());
  const workspacePrefix = workspaceSpecPrefixPattern(workspace);
  return workspacePrefix
    ? [...buildWorkspaceSpecPatterns(workspacePrefix), ...rootPatterns]
    : rootPatterns;
}

export function specPathFamily(normalized: string, workspace: string | null): SpecPatternFamily | null {
  for (const pattern of buildValidSpecPatterns(workspace)) {
    if (pattern.pattern.test(normalized)) {
      return pattern.family;
    }
  }
  return null;
}

/**
 * Normalize path for cross-platform comparison.
 * Returns repo-relative .spec paths in either root or workspace-runtime form.
 */
export function normalizePath(filePath: string): string | null {
  let normalized = filePath.replace(/\\/g, '/');
  const root = repoRoot().replace(/\\/g, '/').replace(/\/+$/, '');
  if (normalized.toLowerCase().startsWith(`${root.toLowerCase()}/`)) {
    normalized = normalized.slice(root.length + 1);
  }
  normalized = normalized.replace(/^\/+/, '').replace(/^\.\//, '');

  const specIndex = normalized.indexOf('.spec/');
  if (specIndex === -1) return null;

  return normalized.slice(specIndex);
}

function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

function suggestPathTypos(invalidPath: string): string[] {
  const suggestions: string[] = [];
  for (const [typo, correct] of Object.entries({
    'deliverable/': 'deliverables/',
    'deliverabes/': 'deliverables/',
  })) {
    if (invalidPath.includes(typo)) {
      suggestions.push(`Path contains "${typo}" - should be "${correct}"`);
    }
  }
  return suggestions;
}

function suggestWorkspacePrefix(invalidPath: string, workspace: string | null): string[] {
  if (!workspace) return [];
  const workspacePrefix = `.spec/workspaces/${workspace}`;
  return invalidPath.includes('.spec/') && !invalidPath.includes(workspacePrefix)
    ? [`Workspace runtime paths should start with "${workspacePrefix}/"`]
    : [];
}

function suggestWorkspaceLayout(invalidPath: string, workspace: string | null): string[] {
  if (!workspace) return [];
  const categoryFirstWorkspace = invalidPath.match(
    new RegExp(`^\\.spec/workspaces/${escapeRegex(workspace)}/([a-z-]+)/(deliverables|logs|qa|context)/(.*)$`)
  );
  if (!categoryFirstWorkspace) return [];
  const [, category, bucket, rest] = categoryFirstWorkspace;
  return [`Workspace runtime uses deliverables-first layout: ".spec/workspaces/${workspace}/${bucket}/${category}/${rest}"`];
}

function suggestCorrection(invalidPath: string, workspace: string | null): string[] {
  return [
    ...suggestPathTypos(invalidPath),
    ...suggestWorkspacePrefix(invalidPath, workspace),
    ...suggestWorkspaceLayout(invalidPath, workspace)
  ];
}

function specPathScope(normalized: string): 'root' | 'workspace' {
  return normalized.startsWith('.spec/workspaces/') ? 'workspace' : 'root';
}

function frameworkFamilyFromPath(normalized: string): SpecPatternFamily | null {
  const segments = getSpecSegments(normalized);
  if (!segments || segments.length === 0) return null;
  if (segments[0] === 'shared' && segments[1] === 'infrastructure') return 'control-plane';
  return FRAMEWORK_FAMILY_BY_FIRST_SEGMENT[segments[0]] ?? null;
}

function structuredFamilyFromPath(normalized: string): SpecPatternFamily | null {
  const segments = getSpecSegments(normalized) ?? [];
  const family = segments.slice(0, 2).find((segment) =>
    ['deliverables', 'qa', 'logs', 'context'].includes(segment)
  ) as SpecPatternFamily | undefined;
  return family ?? null;
}

function renderLaneCatalog(
  patterns: SpecPatternDef[],
  context: { normalized: string; workspace: string | null }
): string {
  const scope = specPathScope(context.normalized);
  const frameworkFamily = frameworkFamilyFromPath(context.normalized);
  const relevantFamily = frameworkFamily ?? structuredFamilyFromPath(context.normalized);
  const displayPatterns = [...new Set(
    patterns
      .filter((pattern) => pattern.scope === scope || (scope === 'root' && pattern.scope === 'shared'))
      .filter((pattern) => !relevantFamily || pattern.family === relevantFamily || pattern.family === 'user')
      .map((pattern) => pattern.displayPattern)
  )];
  const userLane = scope === 'workspace' && context.workspace
    ? `.spec/workspaces/${context.workspace}/user/[path]`
    : '.spec/user/[path]';
  return `Recognized ${scope} .spec/ lanes:\n${displayPatterns.map((pattern) => `  - ${pattern}`).join('\n')}\n` +
    `Use ${userLane} for freeform material.`;
}

interface SpecPathViolation {
  code: string;
  text: string;
}

function workspaceNamespaceViolation(normalized: string, workspace: string | null): SpecPathViolation | null {
  const workspaceMatch = normalized.match(/^\.spec\/workspaces(?:\/([^/]+))?(?:\/|$)/);
  const workspaceName = workspaceMatch?.[1];
  if (workspaceName && workspaceName !== workspace) {
    return workspace
      ? { code: 'spec-path-cross-workspace', text: `Cross-workspace write targets "${workspaceName}" while "${workspace}" is active` }
      : { code: 'spec-path-no-active-workspace', text: `Workspace runtime path targets "${workspaceName}" while no workspace is active` };
  }
  return workspaceMatch
    && (!workspaceName || normalized === `.spec/workspaces/${workspaceName}` || normalized === `.spec/workspaces/${workspaceName}/`)
    ? { code: 'spec-path-malformed', text: 'Malformed workspace runtime namespace path' }
    : null;
}

function protectedCoreViolation(
  normalized: string,
  workspace: string | null
): SpecPathViolation | null {
  const workspaceViolation = workspaceNamespaceViolation(normalized, workspace);
  if (workspaceViolation) return workspaceViolation;

  const frameworkFamily = frameworkFamilyFromPath(normalized);
  if (
    frameworkFamily
    && FRAMEWORK_OWNED_FAMILIES.has(frameworkFamily)
  ) {
    return { code: 'spec-path-framework-owned', text: `Malformed framework-owned ${frameworkFamily} path` };
  }

  const workspaceLayout = suggestWorkspaceLayout(normalized, workspace);
  const structuredFamily = structuredFamilyFromPath(normalized);
  if (structuredFamily && workspaceLayout.length === 0) {
    return { code: 'spec-path-malformed', text: `Malformed structured ${structuredFamily} path` };
  }

  if (suggestPathTypos(normalized).length > 0) {
    return { code: 'spec-path-malformed', text: 'Known structured-path typo' };
  }

  if (workspaceLayout.length > 0) {
    return { code: 'spec-path-malformed', text: 'Category-first workspace runtime layout' };
  }

  return null;
}

function renderGuidance(
  patterns: SpecPatternDef[],
  context: { normalized: string; workspace: string | null; suggestions: string[] }
): string {
  const catalog = renderLaneCatalog(patterns, context);
  return context.suggestions.length > 0
    ? `${catalog}\nSuggestions:\n${context.suggestions.join('\n')}`
    : catalog;
}

function categoryParentFor(
  normalized: string,
  scope: SpecPatternDef['scope'],
  family: SpecPatternFamily,
  workspace: string | null
): string {
  if (scope === 'workspace') {
    return `.spec/workspaces/${workspace}/${family}/`;
  }
  if (scope === 'shared') {
    return '.spec/shared/deliverables/';
  }
  return '.spec/';
}

export function decideSpecPath(
  normalized: string,
  workspace: string | null,
  registeredCategories: ReadonlySet<string>
): SpecPathResult {
  if (normalized.split('/').includes('..')) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][spec-path-traversal] BLOCKED: Path traversal segment ".." is not allowed in .spec/ paths: ${normalized}`
    };
  }

  const patterns = buildValidSpecPatterns(workspace);
  for (const { pattern, description, scope, family, extractCategory } of patterns) {
    const match = normalized.match(pattern);
    if (!match) continue;

    const category = extractCategory(match);
    if (category !== null && scope === 'root' && RESERVED_ROOT_CATEGORIES.has(category)) {
      continue;
    }
    if (category !== null && family === 'logs' && !registeredCategories.has(category)) {
      const suggestions = suggestCorrection(normalized, workspace);
      return {
        allowed: false,
        message: `[tamdoma][BLOCK][spec-path-unregistered-category] BLOCKED: Unregistered category "${category}" in log path: ${normalized}\n` +
          `Log lanes require the exact skill-name, category-matched registered output contract. ` +
          `Registered categories: ${[...registeredCategories].join(', ')}\n` +
          (suggestions.length > 0 ? suggestions.join('\n') : '')
      };
    }

    return {
      allowed: true,
      message: `Valid ${description} path`,
      ...(category !== null
        ? { category, categoryParent: categoryParentFor(normalized, scope, family, workspace), categoryFamily: family }
        : {})
    };
  }

  const suggestions = suggestCorrection(normalized, workspace);
  const guidance = renderGuidance(patterns, { normalized, workspace, suggestions });
  const violation = protectedCoreViolation(normalized, workspace);

  if (violation) {
    return {
      allowed: false,
      message: `[tamdoma][BLOCK][${violation.code}] BLOCKED: ${violation.text}: ${normalized}\n${guidance}`
    };
  }

  const advisory = `ADVISORY: Unmatched .spec/ path is allowed: ${normalized}\n${guidance}`;
  return {
    allowed: true,
    message: 'Allowed unmatched .spec/ path',
    advisory
  };
}

// Sibling categories for a new-category advisory: dirs under the category
// parent; root layout only counts dirs holding the same family subfolder and
// never reserved names.
function listSiblingCategories(
  parent: string,
  layout: 'root' | 'direct',
  family: SpecPatternFamily | undefined
): string[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(rootSpecPath(...parent.replace(/^\.spec\//, '').split('/').filter(Boolean)), { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => {
      if (layout !== 'root') return true;
      if (RESERVED_ROOT_CATEGORIES.has(name)) return false;
      return fs.existsSync(rootSpecPath(name, family as string));
    })
    .sort();
}

function closestSiblingCategory(category: string, siblings: string[]): string | null {
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const sibling of siblings) {
    const distance = levenshteinDistance(category, sibling);
    if (distance > 0 && distance <= 2 && distance < bestDistance) {
      best = sibling;
      bestDistance = distance;
    }
  }
  return best;
}

function siblingCategoryAdvisory(result: SpecPathResult): string | null {
  if (result.categoryFamily === 'logs' || result.category === undefined || result.categoryParent === undefined) {
    return null;
  }
  const parent = result.categoryParent;
  const layout: 'root' | 'direct' = parent === '.spec/' ? 'root' : 'direct';
  const siblings = listSiblingCategories(parent, layout, result.categoryFamily);
  if (siblings.includes(result.category)) return null;
  const closest = closestSiblingCategory(result.category, siblings);
  return closest === null
    ? null
    : `ADVISORY: New category folder "${result.category}" under ${parent} - did you mean the existing category "${closest}"?`;
}

// With no active workspace, a namespaced path still validates against the
// workspace it names when that workspace is a registered package; an
// unregistered namespace stays unresolved and hits the namespace violation.
export function packageWorkspaceOf(normalized: string): string | null {
  const name = normalized.match(/^\.spec\/workspaces\/([^/]+)/)?.[1];
  return name && fs.existsSync(resolveInClaude('workspaces', name, 'manifest.yaml'))
    ? name
    : null;
}

export function validateSpecPath(filePath: string): SpecPathResult {
  const normalized = normalizePath(filePath);
  if (!normalized) {
    return { allowed: true, message: 'Not a .spec/ path' };
  }
  const categories = new Set(getSkillRegistry().skills.map((skill) => skill.category));
  const workspace = activeWorkspace() ?? packageWorkspaceOf(normalized);
  const result = decideSpecPath(normalized, workspace, categories);
  if (result.allowed && result.advisory === undefined) {
    const advisory = siblingCategoryAdvisory(result);
    if (advisory !== null) {
      return { ...result, advisory };
    }
  }
  return result;
}
