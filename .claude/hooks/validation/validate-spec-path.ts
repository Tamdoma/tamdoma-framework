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
  extractAgent: (match: RegExpMatchArray) => string | null;
}

interface SpecPathResult {
  allowed: boolean;
  message: string;
}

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
  const runtimePrefixes = workspacePrefix ? [workspacePrefix, rootPrefix] : [rootPrefix];
  const patterns: SpecPatternDef[] = [];

  if (workspacePrefix) {
    patterns.push(
      {
        pattern: new RegExp(`^${workspacePrefix}deliverables/([a-z-]+)/([a-z0-9-]+)/([a-z0-9-]+)(?:\\.[a-z0-9]+|/.+)?$`),
        description: 'workspace agent deliverable',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}qa/([a-z-]+)/(\\d{4}-\\d{2}-\\d{2})-([a-z0-9-]+)\\.md$`),
        description: 'workspace agent QA log',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}(deliverables|qa)/([a-z-]+)(/[a-z0-9-]+)?/\\.gitkeep$`),
        description: 'workspace gitkeep placeholder',
        extractAgent: (match) => match[2]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}logs/([a-z-]+)/([a-z0-9-]+)/(\\d{4}-\\d{2}-\\d{2})-([a-z0-9-]+)\\.md$`),
        description: 'workspace skill execution log',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}logs/([a-z-]+)(/[a-z0-9-]+)?/\\.gitkeep$`),
        description: 'workspace logs gitkeep placeholder',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}deliverables/([a-z-]+)/([a-z0-9-]+)/([a-z0-9-]+)/([a-z0-9-]+)-pages/([a-z0-9-]+)\\.md$`),
        description: 'workspace project-scoped per-page deliverable',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}deliverables/([a-z-]+)/([a-z0-9-]+)/([a-z0-9-]+)/manifest\\.yaml$`),
        description: 'workspace project manifest file',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}context/([a-z-]+)/([a-z0-9-]+)/unit-specs/([a-z0-9-]+)\\.yaml$`),
        description: 'workspace unit spec file',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}context/([a-z-]+)/([a-z0-9-]+)/unit-specs/_batch-assignments\\.yaml$`),
        description: 'workspace batch assignments file',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}context/([a-z-]+)(/[a-z0-9-]+)?(/unit-specs)?/\\.gitkeep$`),
        description: 'workspace context gitkeep placeholder',
        extractAgent: (match) => match[1]
      },
      {
        pattern: new RegExp(`^${workspacePrefix}browser-automation/recipes/[a-z][a-z0-9-]*/(recipe\\.yaml|recipe\\.md)$`),
        description: 'workspace project recipe',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${workspacePrefix}browser-automation/overrides/[a-z][a-z0-9-]*\\.yaml$`),
        description: 'workspace pack override',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${workspacePrefix}browser-automation/runs/[A-Za-z0-9_\\-.:]+/(manifest\\.json|log\\.md|artifacts/.+)$`),
        description: 'workspace browser run',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${workspacePrefix}browser-automation/(recipes|overrides|runs)/\\.gitkeep$`),
        description: 'workspace browser automation gitkeep placeholder',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${workspacePrefix}data-led-pr-campaign/([a-z0-9](?:[a-z0-9-]*[a-z0-9])?)/([A-Za-z0-9_\\-.:]+)/.+$`),
        description: 'data-led-pr-campaign runtime pack',
        extractAgent: () => null
      }
    );
  }

  patterns.push(
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/deliverables/([a-z0-9-]+)/([a-z0-9-]+)(?:\\.[a-z0-9]+|/.+)?$`),
      description: 'agent deliverable',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/qa/(\\d{4}-\\d{2}-\\d{2})-([a-z0-9-]+)\\.md$`),
      description: 'agent QA log',
      extractAgent: (match) => match[1]
    }
  );

  for (const prefix of runtimePrefixes) {
    patterns.push(
      {
        pattern: new RegExp(`^${prefix}orchestrator/(state|decisions)\\.md$`),
        description: 'orchestrator file',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${prefix}orchestrator/resume-state\\.md$`),
        description: 'orchestrator resume-state file',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${prefix}orchestrator/\\.hook-state\\.json$`),
        description: 'hook state file',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${prefix}orchestrator/handoffs/.+\\.json$`),
        description: 'handoff file',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${prefix}checksums\\.json$`),
        description: 'checksums registry',
        extractAgent: () => null
      },
      {
        pattern: new RegExp(`^${prefix}user/.+$`),
        description: 'user file',
        extractAgent: () => null
      }
    );
  }

  patterns.push(
    {
      // Root control-plane file; this intentionally stays outside workspace runtime scope.
      pattern: /^\.spec\/orchestrator\/git-config\.yaml$/,
      description: 'git automation config',
      extractAgent: () => null
    },
    {
      // Root control-plane learnings stay under /.spec/, not under workspace runtime roots.
      pattern: /^\.spec\/learnings\/(corrections|improvements)\.md$/,
      description: 'learnings file',
      extractAgent: () => null
    },
    {
      // Root config stays root-global even when a workspace runtime is active.
      pattern: /^\.spec\/config\.md$/,
      description: 'config file',
      extractAgent: () => null
    },
    {
      pattern: /^\.spec\/schema\.md$/,
      description: 'derived blueprint schema file',
      extractAgent: () => null
    },
    {
      pattern: /^\.spec\/shared\/infrastructure\/partner\.yaml$/,
      description: 'partner identity file',
      extractAgent: () => null
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/(deliverables|qa)(/[a-z0-9-]+)?/\\.gitkeep$`),
      description: 'gitkeep placeholder',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/logs/([a-z0-9-]+)/(\\d{4}-\\d{2}-\\d{2})-([a-z0-9-]+)\\.md$`),
      description: 'skill execution log',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/logs(/[a-z0-9-]+)?/\\.gitkeep$`),
      description: 'logs gitkeep placeholder',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/deliverables/([a-z0-9-]+)/([a-z0-9-]+)/([a-z0-9-]+)-pages/([a-z0-9-]+)\\.md$`),
      description: 'project-scoped per-page deliverable',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/deliverables/([a-z0-9-]+)/([a-z0-9-]+)/manifest\\.yaml$`),
      description: 'project manifest file',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/context/([a-z0-9-]+)/unit-specs/([a-z0-9-]+)\\.yaml$`),
      description: 'unit spec file',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/context/([a-z0-9-]+)/unit-specs/_batch-assignments\\.yaml$`),
      description: 'batch assignments file',
      extractAgent: (match) => match[1]
    },
    {
      pattern: new RegExp(`^${rootPrefix}([a-z-]+)/context(/[a-z0-9-]+)?(/unit-specs)?/\\.gitkeep$`),
      description: 'context gitkeep placeholder',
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

export function decideSpecPath(normalized: string, workspace: string | null): SpecPathResult {
  if (normalized.split('/').includes('..')) {
    return {
      allowed: false,
      message: `BLOCKED: Path traversal segment ".." is not allowed in .spec/ paths: ${normalized}`
    };
  }

  for (const { pattern, description, extractAgent } of buildValidSpecPatterns(workspace)) {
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
  const workspacePrefix = workspace ? `.spec/workspaces/${workspace}` : '.spec';
  const expectedPatterns = workspace
    ? [
      `  - ${workspacePrefix}/deliverables/[category]/[skill]/[name].md`,
      `  - ${workspacePrefix}/logs/[category]/[skill]/[YYYY-MM-DD]-[task].md`,
      `  - ${workspacePrefix}/qa/[category]/[YYYY-MM-DD]-[task].md`,
      `  - ${workspacePrefix}/context/[category]/[project]/unit-specs/[unit-id].yaml`,
      `  - ${workspacePrefix}/browser-automation/recipes/[recipe-id]/recipe.yaml`,
      `  - ${workspacePrefix}/browser-automation/overrides/[pack-id].yaml`,
      `  - ${workspacePrefix}/browser-automation/runs/[run-id]/manifest.json`,
      `  - ${workspacePrefix}/data-led-pr-campaign/[client-slug]/[run-id]/[file]`,
      `  - .spec/[category]/deliverables/[skill]/[name].md (no-workspace fallback)`,
    ]
    : [
      `  - .spec/[category]/deliverables/[skill]/[name].md`,
      `  - .spec/[category]/logs/[skill]/[YYYY-MM-DD]-[task].md`,
      `  - .spec/[category]/qa/[YYYY-MM-DD]-[task].md`,
      `  - .spec/[category]/context/[project]/unit-specs/[unit-id].yaml`,
    ];

  return {
    allowed: false,
    message: `BLOCKED: Path doesn't match .spec/ conventions: ${normalized}\n` +
      `Expected patterns:\n` +
      `${expectedPatterns.join('\n')}\n` +
      `  - .spec/orchestrator/(state|handoffs|decisions).md\n` +
      `  - .spec/learnings/(corrections|improvements).md\n` +
      (suggestions.length > 0 ? `\n${suggestions.join('\n')}` : '')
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
