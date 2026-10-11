/**
 * SPEC PATH VALIDATOR
 *
 * Allows unmatched .spec/ writes with catalog guidance while blocking the protected core.
 */

import * as fs from 'fs';
import { activeWorkspace, repoRoot, resolveInClaude, workspaceSpecRelative } from '../infrastructure/paths';

// Map skill prefix to .spec/ category directory
const PREFIX_TO_CATEGORY: Record<string, string> = {
  admin: 'administration',
  arch: 'architecture',
  cast: 'broadcasting',
  design: 'design',
  dev: 'development',
  meta: 'meta',
  test: 'testing',
  write: 'writing'
};

interface SpecPatternDef {
  pattern: RegExp;
  description: string;
  displayPattern: string;
  scope: 'root' | 'workspace';
  family: SpecPatternFamily;
  extractAgent: (match: RegExpMatchArray) => string | null;
}

interface SpecPathResult {
  allowed: boolean;
  message: string;
  advisory?: string;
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

/**
 * Dynamically load known categories from orchestrator.md.
 * Falls back to hardcoded list if parsing fails.
 */
function loadKnownAgents(): string[] {
  try {
    const orchestratorPath = resolveInClaude('workflow', 'orchestrator.md');
    const content = fs.readFileSync(orchestratorPath, 'utf8');
    const skillPattern = /\|\s*((?:admin|arch|cast|design|dev|meta|test|write)-[a-z0-9-]+)\s*\|/g;
    const categories = new Set<string>();
    let match = skillPattern.exec(content);

    while (match !== null) {
      const prefix = match[1].split('-')[0];
      if (PREFIX_TO_CATEGORY[prefix]) {
        categories.add(PREFIX_TO_CATEGORY[prefix]);
      }
      match = skillPattern.exec(content);
    }

    for (const cat of [
      'administration', 'architecture', 'broadcasting', 'design', 'development',
      'meta', 'testing', 'writing',
      'orchestrator', 'user'
    ]) {
      categories.add(cat);
    }

    return [...categories];
  } catch {
    return [
      'administration', 'architecture', 'broadcasting', 'design', 'development',
      'meta', 'testing', 'writing',
      'orchestrator', 'user'
    ];
  }
}

let knownAgents: string[] | null = null;

/** Memoized accessor: defers the orchestrator.md read from import time to first use. */
function getKnownAgents(): string[] {
  if (knownAgents === null) {
    knownAgents = loadKnownAgents();
  }
  return knownAgents;
}

function prefixedPattern(prefix: string, definition: SpecPatternDef): SpecPatternDef {
  return { ...definition, pattern: new RegExp(`^${prefix}${definition.pattern.source}$`) };
}

function buildWorkspaceOutputPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /deliverables\/development\/offers\.yaml/, description: 'workspace offer reservation registry',
      displayPattern: '.spec/workspaces/[workspace]/deliverables/development/offers.yaml', scope: 'workspace', family: 'deliverables', extractAgent: () => 'development'
    }),
    prefixedPattern(prefix, {
      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'workspace agent deliverable',
      displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill]/[name][.ext|/path]', scope: 'workspace', family: 'deliverables', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /qa\/([a-z-]+)\/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md/, description: 'workspace agent QA log',
      displayPattern: '.spec/workspaces/[workspace]/qa/[category]/[YYYY-MM-DD]-[task].md', scope: 'workspace', family: 'qa', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /deliverables\/([a-z-]+)(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'workspace deliverables gitkeep placeholder',
      displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill?]/.gitkeep', scope: 'workspace', family: 'deliverables', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /qa\/([a-z-]+)(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'workspace QA gitkeep placeholder',
      displayPattern: '.spec/workspaces/[workspace]/qa/[category]/[skill?]/.gitkeep', scope: 'workspace', family: 'qa', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /logs\/([a-z-]+)\/([a-z0-9-]+)\/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md/, description: 'workspace skill execution log',
      displayPattern: '.spec/workspaces/[workspace]/logs/[category]/[skill]/[YYYY-MM-DD]-[task].md', scope: 'workspace', family: 'logs', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /logs\/([a-z-]+)(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'workspace logs gitkeep placeholder',
      displayPattern: '.spec/workspaces/[workspace]/logs/[category]/[skill?]/.gitkeep', scope: 'workspace', family: 'logs', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)-pages\/([a-z0-9-]+)\.md/, description: 'workspace project-scoped per-page deliverable',
      displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill]/[project]/[kind]-pages/[page].md', scope: 'workspace', family: 'deliverables', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)\/manifest\.yaml/, description: 'workspace project manifest file',
      displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill]/[project]/manifest.yaml', scope: 'workspace', family: 'deliverables', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /infrastructure\/deploy\.yaml/, description: 'workspace infrastructure deploy config',
      displayPattern: '.spec/workspaces/[workspace]/infrastructure/deploy.yaml', scope: 'workspace', family: 'infrastructure', extractAgent: () => null
    })
  ];
}

function buildWorkspaceContextPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /context\/([a-z-]+)\/([a-z0-9-]+)\/unit-specs\/([a-z0-9-]+)\.(yaml|md)/, description: 'workspace unit spec file',
      displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/[unit-id].(yaml|md)', scope: 'workspace', family: 'context', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /context\/([a-z-]+)\/([a-z0-9-]+)\/unit-specs\/(_batch-assignments(?:\.candidate)?|_variant-assignments)\.yaml/, description: 'workspace batch or variant assignments file',
      displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/{_batch-assignments[.candidate],_variant-assignments}.yaml', scope: 'workspace', family: 'context', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /context\/([a-z-]+)\/([a-z0-9-]+)\/(_content-batch-assignments(?:\.candidate)?|manifest)\.yaml/, description: 'workspace content batch assignments, candidate, or manifest file',
      displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project]/{_content-batch-assignments[.candidate],manifest}.yaml', scope: 'workspace', family: 'context', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /context\/([a-z-]+)(\/[a-z0-9-]+)?(\/unit-specs)?\/\.gitkeep/, description: 'workspace context gitkeep placeholder',
      displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project?]/[unit-specs?]/.gitkeep', scope: 'workspace', family: 'context', extractAgent: (match) => match[1]
    })
  ];
}

function buildWorkspaceFrameworkPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /browser-automation\/recipes\/[a-z][a-z0-9-]*\/(recipe\.yaml|recipe\.md)/, description: 'workspace project recipe',
      displayPattern: '.spec/workspaces/[workspace]/browser-automation/recipes/[recipe-id]/recipe.(yaml|md)', scope: 'workspace', family: 'browser-automation', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /browser-automation\/overrides\/[a-z][a-z0-9-]*\.yaml/, description: 'workspace pack override',
      displayPattern: '.spec/workspaces/[workspace]/browser-automation/overrides/[pack-id].yaml', scope: 'workspace', family: 'browser-automation', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /browser-automation\/runs\/[A-Za-z0-9_\-.:]+\/(manifest\.json|log\.md|artifacts\/.+)/, description: 'workspace browser run',
      displayPattern: '.spec/workspaces/[workspace]/browser-automation/runs/[run-id]/(manifest.json|log.md|artifacts/[path])', scope: 'workspace', family: 'browser-automation', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /browser-automation\/(recipes|overrides|runs)\/\.gitkeep/, description: 'workspace browser automation gitkeep placeholder',
      displayPattern: '.spec/workspaces/[workspace]/browser-automation/(recipes|overrides|runs)/.gitkeep', scope: 'workspace', family: 'browser-automation', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /data-led-pr-campaign\/([a-z0-9](?:[a-z0-9-]*[a-z0-9])?)\/([A-Za-z0-9_\-.:]+)\/.+/, description: 'data-led-pr-campaign runtime pack',
      displayPattern: '.spec/workspaces/[workspace]/data-led-pr-campaign/[client-slug]/[run-id]/[path]', scope: 'workspace', family: 'runtime-pack', extractAgent: () => null
    })
  ];
}

function buildRuntimePatterns(prefix: string, display: string, scope: 'root' | 'workspace'): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /orchestrator\/(state|decisions)\.md/, description: 'orchestrator file',
      displayPattern: `${display}orchestrator/(state|decisions).md`, scope, family: 'orchestrator', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /orchestrator\/resume-state\.md/, description: 'orchestrator resume-state file',
      displayPattern: `${display}orchestrator/resume-state.md`, scope, family: 'orchestrator', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /orchestrator\/resume-state-archive\.md/, description: 'orchestrator resume-state archive file',
      displayPattern: `${display}orchestrator/resume-state-archive.md`, scope, family: 'orchestrator', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /orchestrator\/\.hook-state\.json/, description: 'hook state file',
      displayPattern: `${display}orchestrator/.hook-state.json`, scope, family: 'orchestrator', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /orchestrator\/handoffs\/.+\.json/, description: 'handoff file',
      displayPattern: `${display}orchestrator/handoffs/[name].json`, scope, family: 'orchestrator', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /user\/.+/, description: 'user file',
      displayPattern: `${display}user/[path]`, scope, family: 'user', extractAgent: () => null
    })
  ];
}

function buildRootOutputPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/deliverables\/([a-z0-9-]+)\/([a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'agent deliverable',
      displayPattern: '.spec/[category]/deliverables/[skill]/[name][.ext|/path]', scope: 'root', family: 'deliverables', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/qa\/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md/, description: 'agent QA log',
      displayPattern: '.spec/[category]/qa/[YYYY-MM-DD]-[task].md', scope: 'root', family: 'qa', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/deliverables(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'deliverables gitkeep placeholder',
      displayPattern: '.spec/[category]/deliverables/[skill?]/.gitkeep', scope: 'root', family: 'deliverables', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/qa(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'QA gitkeep placeholder',
      displayPattern: '.spec/[category]/qa/[skill?]/.gitkeep', scope: 'root', family: 'qa', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/logs\/([a-z0-9-]+)\/(\d{4}-\d{2}-\d{2})-([a-z0-9-]+)\.md/, description: 'skill execution log',
      displayPattern: '.spec/[category]/logs/[skill]/[YYYY-MM-DD]-[task].md', scope: 'root', family: 'logs', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/logs(\/[a-z0-9-]+)?\/\.gitkeep/, description: 'logs gitkeep placeholder',
      displayPattern: '.spec/[category]/logs/[skill?]/.gitkeep', scope: 'root', family: 'logs', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/deliverables\/([a-z0-9-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)-pages\/([a-z0-9-]+)\.md/, description: 'project-scoped per-page deliverable',
      displayPattern: '.spec/[category]/deliverables/[skill]/[project]/[kind]-pages/[page].md', scope: 'root', family: 'deliverables', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/deliverables\/([a-z0-9-]+)\/([a-z0-9-]+)\/manifest\.yaml/, description: 'project manifest file',
      displayPattern: '.spec/[category]/deliverables/[skill]/[project]/manifest.yaml', scope: 'root', family: 'deliverables', extractAgent: (match) => match[1]
    })
  ];
}

function buildRootContextPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/context\/([a-z0-9-]+)\/unit-specs\/([a-z0-9-]+)\.(yaml|md)/, description: 'unit spec file',
      displayPattern: '.spec/[category]/context/[project]/unit-specs/[unit-id].(yaml|md)', scope: 'root', family: 'context', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/context\/([a-z0-9-]+)\/unit-specs\/(_batch-assignments(?:\.candidate)?|_variant-assignments)\.yaml/, description: 'batch or variant assignments file',
      displayPattern: '.spec/[category]/context/[project]/unit-specs/{_batch-assignments[.candidate],_variant-assignments}.yaml', scope: 'root', family: 'context', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/context\/([a-z0-9-]+)\/(_content-batch-assignments(?:\.candidate)?|manifest)\.yaml/, description: 'content batch assignments, candidate, or manifest file',
      displayPattern: '.spec/[category]/context/[project]/{_content-batch-assignments[.candidate],manifest}.yaml', scope: 'root', family: 'context', extractAgent: (match) => match[1]
    }),
    prefixedPattern(prefix, {
      pattern: /([a-z-]+)\/context(\/[a-z0-9-]+)?(\/unit-specs)?\/\.gitkeep/, description: 'context gitkeep placeholder',
      displayPattern: '.spec/[category]/context/[project?]/[unit-specs?]/.gitkeep', scope: 'root', family: 'context', extractAgent: (match) => match[1]
    })
  ];
}

function buildRootControlPatterns(prefix: string): SpecPatternDef[] {
  return [
    prefixedPattern(prefix, {
      pattern: /orchestrator\/git-config\.yaml/, description: 'git automation config',
      displayPattern: '.spec/orchestrator/git-config.yaml', scope: 'root', family: 'orchestrator', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /patches\/[a-z0-9][a-z0-9._-]*\.patch/, description: 'framework patch archive file',
      displayPattern: '.spec/patches/[name].patch', scope: 'root', family: 'patches', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /patches\/\.gitkeep/, description: 'framework patch archive placeholder',
      displayPattern: '.spec/patches/.gitkeep', scope: 'root', family: 'patches', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /config\.md/, description: 'config file',
      displayPattern: '.spec/config.md', scope: 'root', family: 'control-plane', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /schema\.md/, description: 'derived blueprint schema file',
      displayPattern: '.spec/schema.md', scope: 'root', family: 'control-plane', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /shared\/infrastructure\/partner\.yaml/, description: 'partner identity file',
      displayPattern: '.spec/shared/infrastructure/partner.yaml', scope: 'root', family: 'control-plane', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /shared\/infrastructure\/deploy-accounts\.yaml/, description: 'deploy account registry file',
      displayPattern: '.spec/shared/infrastructure/deploy-accounts.yaml', scope: 'root', family: 'control-plane', extractAgent: () => null
    }),
    prefixedPattern(prefix, {
      pattern: /shared\/business\/.+/, description: 'shared business fact file',
      displayPattern: '.spec/shared/business/[path]', scope: 'root', family: 'control-plane', extractAgent: () => null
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

function buildRootSpecPatterns(prefix: string): SpecPatternDef[] {
  return [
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

function extractAgentFromPath(normalizedPath: string): string | null {
  const segments = getSpecSegments(normalizedPath);
  if (!segments || segments.length === 0) {
    return null;
  }

  if (['deliverables', 'logs', 'qa', 'context'].includes(segments[0])) {
    return segments[1] || null;
  }
  if (segments[0] === 'browser-automation') {
    return null;
  }

  return segments[0];
}

function suggestAgentCorrection(agentName: string | null): string[] {
  const suggestions: string[] = [];
  if (agentName) {
    for (const known of getKnownAgents()) {
      const distance = levenshteinDistance(agentName, known);
      if (distance > 0 && distance <= 2) {
        suggestions.push(`Did you mean agent "${known}" instead of "${agentName}"?`);
      }
    }
  }
  return suggestions;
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

function suggestCorrection(invalidPath: string, agentName: string | null, workspace: string | null): string[] {
  return [
    ...suggestAgentCorrection(agentName),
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
      .filter((pattern) => pattern.scope === scope)
      .filter((pattern) => !relevantFamily || pattern.family === relevantFamily || pattern.family === 'user')
      .map((pattern) => pattern.displayPattern)
  )];
  const userLane = scope === 'workspace' && context.workspace
    ? `.spec/workspaces/${context.workspace}/user/[path]`
    : '.spec/user/[path]';
  return `Recognized ${scope} .spec/ lanes:\n${displayPatterns.map((pattern) => `  - ${pattern}`).join('\n')}\n` +
    `Use ${userLane} for freeform material.`;
}

function workspaceNamespaceViolation(normalized: string, workspace: string | null): string | null {
  const workspaceMatch = normalized.match(/^\.spec\/workspaces(?:\/([^/]+))?(?:\/|$)/);
  const workspaceName = workspaceMatch?.[1];
  if (workspaceName && workspaceName !== workspace) {
    return workspace
      ? `Cross-workspace write targets "${workspaceName}" while "${workspace}" is active`
      : `Workspace runtime path targets "${workspaceName}" while no workspace is active`;
  }
  return workspaceMatch
    && (!workspaceName || normalized === `.spec/workspaces/${workspaceName}` || normalized === `.spec/workspaces/${workspaceName}/`)
    ? 'Malformed workspace runtime namespace path'
    : null;
}

function protectedCoreViolation(
  normalized: string,
  workspace: string | null
): string | null {
  const workspaceViolation = workspaceNamespaceViolation(normalized, workspace);
  if (workspaceViolation) return workspaceViolation;

  const frameworkFamily = frameworkFamilyFromPath(normalized);
  if (
    frameworkFamily
    && FRAMEWORK_OWNED_FAMILIES.has(frameworkFamily)
  ) {
    return `Malformed framework-owned ${frameworkFamily} path`;
  }

  const workspaceLayout = suggestWorkspaceLayout(normalized, workspace);
  const structuredFamily = structuredFamilyFromPath(normalized);
  if (structuredFamily && workspaceLayout.length === 0) {
    return `Malformed structured ${structuredFamily} path`;
  }

  if (suggestPathTypos(normalized).length > 0) {
    return 'Known structured-path typo';
  }

  if (workspaceLayout.length > 0) {
    return 'Category-first workspace runtime layout';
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

export function decideSpecPath(normalized: string, workspace: string | null): SpecPathResult {
  if (normalized.split('/').includes('..')) {
    return {
      allowed: false,
      message: `BLOCKED: Path traversal segment ".." is not allowed in .spec/ paths: ${normalized}`
    };
  }

  const patterns = buildValidSpecPatterns(workspace);
  for (const { pattern, description, extractAgent } of patterns) {
    const match = normalized.match(pattern);
    if (!match) continue;

    const agent = extractAgent(match);
    if (agent && !getKnownAgents().includes(agent)) {
      const suggestions = suggestCorrection(normalized, agent, workspace);
      return {
        allowed: false,
        message: `BLOCKED: Unknown agent "${agent}" in path: ${normalized}\n` +
          `Known agents: ${getKnownAgents().join(', ')}\n` +
          (suggestions.length > 0 ? suggestions.join('\n') : '')
      };
    }

    return {
      allowed: true,
      message: `Valid ${description} path`
    };
  }

  const potentialAgent = extractAgentFromPath(normalized);
  const suggestions = suggestCorrection(normalized, potentialAgent, workspace);
  const guidance = renderGuidance(patterns, { normalized, workspace, suggestions });
  const violation = protectedCoreViolation(normalized, workspace);

  if (violation) {
    return {
      allowed: false,
      message: `BLOCKED: ${violation}: ${normalized}\n${guidance}`
    };
  }

  const advisory = `ADVISORY: Unmatched .spec/ path is allowed: ${normalized}\n${guidance}`;
  return {
    allowed: true,
    message: 'Allowed unmatched .spec/ path',
    advisory
  };
}

export function validateSpecPath(filePath: string): SpecPathResult {
  const normalized = normalizePath(filePath);
  return normalized
    ? decideSpecPath(normalized, activeWorkspace())
    : { allowed: true, message: 'Not a .spec/ path' };
}

export function reloadKnownAgents(): string[] {
  knownAgents = loadKnownAgents();
  return knownAgents;
}
