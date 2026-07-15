import { splitShellSegments } from '../infrastructure/browser-policy';
import { activeWorkspace } from '../infrastructure/paths';
import { decideSkillOutputPath } from './validate-orchestrator-work';
import { decideSpecPath, normalizePath } from './validate-spec-path';
import { getSchemaForPath, validateYamlFrontmatter } from './validate-yaml-frontmatter';

export interface SpecBashMutationResult {
  allowed: boolean;
  code?: 'spec-bash-write-blocked' | 'spec-bash-write-unresolved';
  message?: string;
}

interface MutationTarget {
  kind: 'literal' | 'copy-move';
  path: string;
  content: string | null;
}

const ALLOW: SpecBashMutationResult = { allowed: true };
const NESTED_INTERPRETER = /(?:^|\s)(?:powershell|pwsh|python|python3|node|bash|sh)\s+(?:-[^\s]*c\b|-Command\b)/i;

function block(code: SpecBashMutationResult['code'], message: string): SpecBashMutationResult {
  return { allowed: false, code, message };
}

function unquote(value: string): string {
  const first = value[0];
  return (first === '"' || first === "'") && value[value.length - 1] === first
    ? value.slice(1, -1)
    : value;
}

function heredocContent(segment: string): string | null {
  const marker = segment.match(/<<-?\s*['"]?([A-Za-z_][A-Za-z0-9_]*)['"]?/);
  if (!marker) return null;
  const body = segment.match(new RegExp(`\\n([\\s\\S]*?)\\n${marker[1]}(?:\\s|$)`));
  return body?.[1] ?? null;
}

function redirectionTargets(segment: string): MutationTarget[] {
  const targets: MutationTarget[] = [];
  const pattern = /(?:^|\s)(?:>>|>)\s*("[^"]+"|'[^']+'|[^\s;&|]+)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(segment)) !== null) {
    targets.push({ kind: 'literal', path: unquote(match[1]), content: heredocContent(segment) });
  }
  return targets;
}

function commandTarget(segment: string, command: 'tee' | 'cp' | 'mv'): MutationTarget | null {
  const match = segment.trim().match(new RegExp(`^${command}\\s+(.+)$`, 'i'));
  if (!match) return null;
  const tokens = match[1].match(/"[^"]*"|'[^']*'|\S+/g) ?? [];
  const paths = tokens.filter((token) => !token.startsWith('-'));
  const destination = command === 'tee' ? paths[0] : paths[paths.length - 1];
  if (!destination) return null;
  return {
    kind: command === 'tee' ? 'literal' : 'copy-move',
    path: unquote(destination),
    content: command === 'tee' ? heredocContent(segment) : null
  };
}

function mutationTargets(segment: string): MutationTarget[] {
  return [
    ...redirectionTargets(segment),
    ...(['tee', 'cp', 'mv'] as const)
      .map((command) => commandTarget(segment, command))
      .filter((target): target is MutationTarget => target !== null)
  ];
}

function decideTarget(target: MutationTarget, workspace: string | null): SpecBashMutationResult {
  if (/[$`]/.test(target.path)) {
    return target.path.includes('.spec/')
      ? block('spec-bash-write-unresolved', `Dynamic .spec mutation destination is not resolvable: ${target.path}`)
      : ALLOW;
  }
  const normalized = normalizePath(target.path);
  if (!normalized) {
    return target.path.includes('.spec/')
      ? block('spec-bash-write-unresolved', `Cannot resolve .spec mutation destination: ${target.path}`)
      : ALLOW;
  }
  const pathDecision = decideSpecPath(normalized, workspace);
  if (!pathDecision.allowed) return block('spec-bash-write-blocked', pathDecision.message);
  const outputDecision = decideSkillOutputPath(normalized, workspace);
  if (outputDecision.blocked) {
    return block('spec-bash-write-blocked', outputDecision.message ?? 'Skill output path is not writable through Bash');
  }

  const schemaFile = getSchemaForPath(normalized);
  if (!schemaFile) return ALLOW;
  if (target.kind === 'copy-move') {
    return block('spec-bash-write-unresolved', `Schema-bound copy/move destination requires canonical Write/Edit: ${normalized}`);
  }
  if (target.content === null) {
    return block('spec-bash-write-unresolved', `Schema-bound mutation content is not reconstructable: ${normalized}`);
  }
  const schemaDecision = validateYamlFrontmatter(normalized, target.content);
  return schemaDecision.allowed
    ? ALLOW
    : block('spec-bash-write-blocked', schemaDecision.message);
}

export function classifySpecBashMutation(
  command: string,
  workspace: string | null = activeWorkspace()
): SpecBashMutationResult {
  if (!command.includes('.spec/')) return ALLOW;
  if (NESTED_INTERPRETER.test(command)) {
    return block('spec-bash-write-unresolved', 'Opaque nested interpreter references .spec/; use canonical Write/Edit');
  }

  for (const segment of splitShellSegments(command)) {
    const targets = mutationTargets(segment);
    for (const target of targets) {
      const result = decideTarget(target, workspace);
      if (!result.allowed) return result;
    }
  }

  const unresolvedMutation = splitShellSegments(command).some((segment) =>
    segment.includes('.spec/')
      && /(?:^|\s)(?:tee|cp|mv)\s|(?:^|\s)(?:>>|>)\s*/i.test(segment)
      && mutationTargets(segment).length === 0
  );
  return unresolvedMutation
    ? block('spec-bash-write-unresolved', 'Recognized .spec mutation has no literal resolvable destination')
    : ALLOW;
}
