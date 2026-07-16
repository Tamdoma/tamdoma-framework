/**
 * SPEC PATH VALIDATOR
 *
 * Ensures writes to .spec/ follow expected path conventions.
 * BLOCKS writes that don't match known patterns.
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
  improve: 'improvement',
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

type SpecPatternFamily =
  | 'deliverables'
  | 'qa'
  | 'logs'
  | 'context'
  | 'user'
  | 'orchestrator'
  | 'control-plane'
  | 'learnings'
  | 'browser-automation'
  | 'runtime-pack';

const FRAMEWORK_OWNED_FAMILIES: ReadonlySet<SpecPatternFamily> = new Set([
  'orchestrator',
  'control-plane',
  'learnings',
  'browser-automation',
  'runtime-pack'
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

/**
 * Dynamically load known categories from orchestrator.md.
 * Falls back to hardcoded list if parsing fails.
 */
function loadKnownAgents(): string[] {
  try {
    const orchestratorPath = resolveInClaude('workflow', 'orchestrator.md');
    const content = fs.readFileSync(orchestratorPath, 'utf8');
    const skillPattern = /\|\s*((?:admin|arch|cast|design|dev|improve|meta|test|write)-[a-z0-9-]+)\s*\|/g;
    const categories = new Set<string>();
    let match: RegExpExecArray | null;

    while ((match = skillPattern.exec(content)) !== null) {
      const prefix = match[1].split('-')[0];
      if (PREFIX_TO_CATEGORY[prefix]) {
        categories.add(PREFIX_TO_CATEGORY[prefix]);
      }
    }

    for (const cat of [
      'administration', 'architecture', 'broadcasting', 'design', 'development',
      'improvement', 'meta', 'testing', 'writing',
      'orchestrator', 'learnings', 'user'
    ]) {
      categories.add(cat);
    }

    return [...categories];
  } catch {
    return [
      'administration', 'architecture', 'broadcasting', 'design', 'development',
      'improvement', 'meta', 'testing', 'writing',
      'orchestrator', 'learnings', 'user'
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

function buildValidSpecPatterns(workspace: string | null): SpecPatternDef[] {
  const rootPrefix = rootSpecPrefixPattern();
  const workspacePrefix = workspaceSpecPrefixPattern(workspace);
  const runtimePrefixes: Array<{ pattern: string; display: string; scope: 'root' | 'workspace' }> = [
    ...(workspacePrefix
      ? [{ pattern: workspacePrefix, display: '.spec/workspaces/[workspace]/', scope: 'workspace' as const }]
      : []),
    { pattern: rootPrefix, display: '.spec/', scope: 'root' }
  ];
  const patterns: SpecPatternDef[] = [];

  if (workspacePrefix) {
    patterns.push(
      {
        pattern: new RegExp(`^${workspacePrefix}deliverables/([a-z-]+)/([a-z0-9-]+)/([a-z0-9-]+)(?:\\.[a-z0-9]+|/.+)?$`),
        description: 'workspace agent deliverable',
        displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill]/[name][.ext|/path]',
        scope: 'workspace',
        family: 'deliverables',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}qa/([a-z-]+)/(\\d{4}-\\d{2}-\\d{2})-([a-z0-9-]+)\\.md$`),
        description: 'workspace agent QA log',
        displayPattern: '.spec/workspaces/[workspace]/qa/[category]/[YYYY-MM-DD]-[task].md',
        scope: 'workspace',
        family: 'qa',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}(deliverables|qa)/([a-z-]+)(/[a-z0-9-]+)?/\\.gitkeep$`),
        description: 'workspace gitkeep placeholder',
        displayPattern: '.spec/workspaces/[workspace]/(deliverables|qa)/[category]/[skill?]/.gitkeep',
        scope: 'workspace',
        family: 'deliverables',
        extractAgent: (match) => match[2]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}logs/([a-z-]+)/([a-z0-9-]+)/(\\d{4}-\\d{2}-\\d{2})-([a-z0-9-]+)\\.md$`),
        description: 'workspace skill execution log',
        displayPattern: '.spec/workspaces/[workspace]/logs/[category]/[skill]/[YYYY-MM-DD]-[task].md',
        scope: 'workspace',
        family: 'logs',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}logs/([a-z-]+)(/[a-z0-9-]+)?/\\.gitkeep$`),
        description: 'workspace logs gitkeep placeholder',
        displayPattern: '.spec/workspaces/[workspace]/logs/[category]/[skill?]/.gitkeep',
        scope: 'workspace',
        family: 'logs',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}deliverables/([a-z-]+)/([a-z0-9-]+)/([a-z0-9-]+)/([a-z0-9-]+)-pages/([a-z0-9-]+)\\.md$`),
        description: 'workspace project-scoped per-page deliverable',
        displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill]/[project]/[kind]-pages/[page].md',
        scope: 'workspace',
        family: 'deliverables',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}deliverables/([a-z-]+)/([a-z0-9-]+)/([a-z0-9-]+)/manifest\\.yaml$`),
        description: 'workspace project manifest file',
        displayPattern: '.spec/workspaces/[workspace]/deliverables/[category]/[skill]/[project]/manifest.yaml',
        scope: 'workspace',
        family: 'deliverables',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}context/([a-z-]+)/([a-z0-9-]+)/unit-specs/([a-z0-9-]+)\\.yaml$`),
        description: 'workspace unit spec file',
        displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/[unit-id].yaml',
        scope: 'workspace',
        family: 'context',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}context/([a-z-]+)/([a-z0-9-]+)/unit-specs/_batch-assignments\\.yaml$`),
        description: 'workspace batch assignments file',
        displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project]/unit-specs/_batch-assignments.yaml',
        scope: 'workspace',
        family: 'context',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}context/([a-z-]+)(/[a-z0-9-]+)?(/unit-specs)?/\\.gitkeep$`),
        description: 'workspace context gitkeep placeholder',
        displayPattern: '.spec/workspaces/[workspace]/context/[category]/[project?]/[unit-specs?]/.gitkeep',
        scope: 'workspace',
        family: 'context',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}browser-automation/recipes/[a-z][a-z0-9-]*/(recipe\\.yaml|recipe\\.md)$`),
        description: 'workspace project recipe',
        displayPattern: '.spec/workspaces/[workspace]/browser-automation/recipes/[recipe-id]/recipe.(yaml|md)',
        scope: 'workspace',
        family: 'browser-automation',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${workspacePrefix}browser-automation/overrides/[a-z][a-z0-9-]*\\.yaml$`),
        description: 'workspace pack override',
        displayPattern: '.spec/workspaces/[workspace]/browser-automation/overrides/[pack-id].yaml',
        scope: 'workspace',
        family: 'browser-automation',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${workspacePrefix}browser-automation/runs/[A-Za-z0-9_\\-.:]+/(manifest\\.json|log\\.md|artifacts/.+)$`),
        description: 'workspace browser run',
        displayPattern: '.spec/workspaces/[workspace]/browser-automation/runs/[run-id]/(manifest.json|log.md|artifacts/[path])',
        scope: 'workspace',
        family: 'browser-automation',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${workspacePrefix}browser-automation/(recipes|overrides|runs)/\\.gitkeep$`),
        description: 'workspace browser automation gitkeep placeholder',
        displayPattern: '.spec/workspaces/[workspace]/browser-automation/(recipes|overrides|runs)/.gitkeep',
        scope: 'workspace',
        family: 'browser-automation',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${workspacePrefix}data-led-pr-campaign/([a-z0-9](?:[a-z0-9-]*[a-z0-9])?)/([A-Za-z0-9_\\-.:]+)/.+$`),
        description: 'data-led-pr-campaign runtime pack',
        displayPattern: '.spec/workspaces/[workspace]/data-led-pr-campaign/[client-slug]/[run-id]/[path]',
        scope: 'workspace',
        family: 'runtime-pack',
        extractAgent: () => null
      }
    );
  }

  patterns.push(
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/deliverables/([a-z0-9-]+)/([a-z0-9-]+)(?:\\.[a-z0-9]+|/.+)?$`),
      description: 'agent deliverable',
      displayPattern: '.spec/[category]/deliverables/[skill]/[name][.ext|/path]',
      scope: 'root',
      family: 'deliverables',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/qa/(\\d{4}-\\d{2}-\\d{2})-([a-z0-9-]+)\\.md$`),
      description: 'agent QA log',
      displayPattern: '.spec/[category]/qa/[YYYY-MM-DD]-[task].md',
      scope: 'root',
      family: 'qa',
      extractAgent: (match) => match[1]
    }
  );

  for (const prefix of runtimePrefixes) {
    patterns.push(
      {
        pattern: new RegExp(`^${prefix.pattern}orchestrator/(state|decisions)\\.md$`),
        description: 'orchestrator file',
        displayPattern: `${prefix.display}orchestrator/(state|decisions).md`,
        scope: prefix.scope,
        family: 'orchestrator',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${prefix.pattern}orchestrator/resume-state\\.md$`),
        description: 'orchestrator resume-state file',
        displayPattern: `${prefix.display}orchestrator/resume-state.md`,
        scope: prefix.scope,
        family: 'orchestrator',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${prefix.pattern}orchestrator/\\.hook-state\\.json$`),
        description: 'hook state file',
        displayPattern: `${prefix.display}orchestrator/.hook-state.json`,
        scope: prefix.scope,
        family: 'orchestrator',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${prefix.pattern}orchestrator/handoffs/.+\\.json$`),
        description: 'handoff file',
        displayPattern: `${prefix.display}orchestrator/handoffs/[name].json`,
        scope: prefix.scope,
        family: 'orchestrator',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${prefix.pattern}checksums\\.json$`),
        description: 'checksums registry',
        displayPattern: `${prefix.display}checksums.json`,
        scope: prefix.scope,
        family: 'control-plane',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${prefix.pattern}user/.+$`),
        description: 'user file',
        displayPattern: `${prefix.display}user/[path]`,
        scope: prefix.scope,
        family: 'user',
        extractAgent: () => null
      }
    );
  }

  patterns.push(
    {
      // Root control-plane file; this intentionally stays outside workspace runtime scope.
      pattern: /^\.spec\/orchestrator\/git-config\.yaml$/,
      description: 'git automation config',
      displayPattern: '.spec/orchestrator/git-config.yaml',
      scope: 'root',
      family: 'orchestrator',
      extractAgent: () => null
    },
    {
      // Root control-plane learnings stay under /.spec/, not under workspace runtime roots.
      pattern: /^\.spec\/learnings\/(corrections|improvements)\.md$/,
      description: 'learnings file',
      displayPattern: '.spec/learnings/(corrections|improvements).md',
      scope: 'root',
      family: 'learnings',
      extractAgent: () => null
    },
    {
      // Root config stays root-global even when a workspace runtime is active.
      pattern: /^\.spec\/config\.md$/,
      description: 'config file',
      displayPattern: '.spec/config.md',
      scope: 'root',
      family: 'control-plane',
      extractAgent: () => null
    },
    {
      pattern: /^\.spec\/schema\.md$/,
      description: 'derived blueprint schema file',
      displayPattern: '.spec/schema.md',
      scope: 'root',
      family: 'control-plane',
      extractAgent: () => null
    },
    {
      pattern: /^\.spec\/shared\/infrastructure\/partner\.yaml$/,
      description: 'partner identity file',
      displayPattern: '.spec/shared/infrastructure/partner.yaml',
      scope: 'root',
      family: 'control-plane',
      extractAgent: () => null
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/(deliverables|qa)(/[a-z0-9-]+)?/\\.gitkeep$`),
      description: 'gitkeep placeholder',
      displayPattern: '.spec/[category]/(deliverables|qa)/[skill?]/.gitkeep',
      scope: 'root',
      family: 'deliverables',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/logs/([a-z0-9-]+)/(\\d{4}-\\d{2}-\\d{2})-([a-z0-9-]+)\\.md$`),
      description: 'skill execution log',
      displayPattern: '.spec/[category]/logs/[skill]/[YYYY-MM-DD]-[task].md',
      scope: 'root',
      family: 'logs',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/logs(/[a-z0-9-]+)?/\\.gitkeep$`),
      description: 'logs gitkeep placeholder',
      displayPattern: '.spec/[category]/logs/[skill?]/.gitkeep',
      scope: 'root',
      family: 'logs',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/deliverables/([a-z0-9-]+)/([a-z0-9-]+)/([a-z0-9-]+)-pages/([a-z0-9-]+)\\.md$`),
      description: 'project-scoped per-page deliverable',
      displayPattern: '.spec/[category]/deliverables/[skill]/[project]/[kind]-pages/[page].md',
      scope: 'root',
      family: 'deliverables',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/deliverables/([a-z0-9-]+)/([a-z0-9-]+)/manifest\\.yaml$`),
      description: 'project manifest file',
      displayPattern: '.spec/[category]/deliverables/[skill]/[project]/manifest.yaml',
      scope: 'root',
      family: 'deliverables',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/context/([a-z0-9-]+)/unit-specs/([a-z0-9-]+)\\.yaml$`),
      description: 'unit spec file',
      displayPattern: '.spec/[category]/context/[project]/unit-specs/[unit-id].yaml',
      scope: 'root',
      family: 'context',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/context/([a-z0-9-]+)/unit-specs/_batch-assignments\\.yaml$`),
      description: 'batch assignments file',
      displayPattern: '.spec/[category]/context/[project]/unit-specs/_batch-assignments.yaml',
      scope: 'root',
      family: 'context',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/context(/[a-z0-9-]+)?(/unit-specs)?/\\.gitkeep$`),
      description: 'context gitkeep placeholder',
      displayPattern: '.spec/[category]/context/[project?]/[unit-specs?]/.gitkeep',
      scope: 'root',
      family: 'context',
      extractAgent: (match) => match[1]
    }
  );

  return patterns;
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
  if (segments[0] === 'orchestrator') return 'orchestrator';
  if (segments[0] === 'learnings') return 'learnings';
  if (segments[0] === 'browser-automation') return 'browser-automation';
  if (segments[0] === 'data-led-pr-campaign') return 'runtime-pack';
  if (
    segments[0] === 'checksums.json'
    || segments[0] === 'config.md'
    || segments[0] === 'schema.md'
    || (segments[0] === 'shared' && segments[1] === 'infrastructure')
    || normalized.startsWith('.spec/shared/infrastructure/')
  ) {
    return 'control-plane';
  }
  return null;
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
      .filter((pattern) => pattern.scope === scope || (frameworkFamily !== null && pattern.family === frameworkFamily))
      .filter((pattern) => !relevantFamily || pattern.family === relevantFamily || pattern.family === 'user')
      .map((pattern) => pattern.displayPattern)
  )];
  const userLane = scope === 'workspace' && context.workspace
    ? `.spec/workspaces/${context.workspace}/user/[path]`
    : '.spec/user/[path]';
  return `Recognized ${scope} .spec/ lanes:\n${displayPatterns.map((pattern) => `  - ${pattern}`).join('\n')}\n` +
    `Use ${userLane} for freeform material.`;
}

function protectedCoreViolation(
  normalized: string,
  workspace: string | null
): string | null {
  const workspaceMatch = normalized.match(/^\.spec\/workspaces\/([^/]+)\//);
  if (workspaceMatch && workspaceMatch[1] !== workspace) {
    return workspace
      ? `Cross-workspace write targets "${workspaceMatch[1]}" while "${workspace}" is active`
      : `Workspace runtime path targets "${workspaceMatch[1]}" while no workspace is active`;
  }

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
