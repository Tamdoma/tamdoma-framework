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

interface TargetDirectoryOption {
  directory: string;
  excludedIndexes: ReadonlySet<number>;
}

const ALLOW: SpecBashMutationResult = { allowed: true };
const SPEC_PATH_SIGNAL = /\.spec[\\/]/;
const INTERPRETER_EXECUTION_FLAGS: Readonly<Record<string, RegExp>> = {
  powershell: /^-Command$/i,
  pwsh: /^-Command$/i,
  python: /^-[^-]*c$/i,
  python3: /^-[^-]*c$/i,
  bash: /^-[^-]*c$/i,
  sh: /^-[^-]*c$/i,
  node: /^(?:-[ep].*|--(?:eval|print)(?:=.*)?)$/i
};

function block(code: SpecBashMutationResult['code'], message: string): SpecBashMutationResult {
  return { allowed: false, code, message };
}

function unquote(value: string): string {
  const first = value[0];
  return (first === '"' || first === "'") && value[value.length - 1] === first
    ? value.slice(1, -1)
    : value;
}

function shellTokens(value: string): string[] {
  return value.match(/"[^"]*"|'[^']*'|\S+/g) ?? [];
}

function executableName(value: string): string {
  const normalized = unquote(value).replace(/\\/g, '/');
  return normalized.slice(normalized.lastIndexOf('/') + 1).replace(/\.exe$/i, '').toLowerCase();
}

function containsNestedInterpreter(segment: string): boolean {
  const tokens = shellTokens(segment);
  for (const [index, token] of tokens.entries()) {
    const executionFlag = INTERPRETER_EXECUTION_FLAGS[executableName(token)];
    if (!executionFlag) continue;
    if (tokens.slice(index + 1).some((argument) => executionFlag.test(unquote(argument)))) return true;
  }
  return false;
}

function heredocContent(segment: string): string | null {
  const marker = segment.match(/<<-?\s*['"]?([A-Za-z_][A-Za-z0-9_]*)['"]?/);
  if (!marker) return null;
  const body = segment.match(new RegExp(`\\n([\\s\\S]*?)\\n${marker[1]}(?:\\s|$)`));
  return body?.[1] ?? null;
}

function redirectionTargets(segment: string): MutationTarget[] {
  const targets: MutationTarget[] = [];
  const pattern = /(?<![<>])\d*>>?\s*("[^"]+"|'[^']+'|[^\s;&|]+)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(segment)) !== null) {
    targets.push({ kind: 'literal', path: unquote(match[1]), content: heredocContent(segment) });
  }
  return targets;
}

function commandTokens(segment: string, command: 'tee' | 'cp' | 'mv'): string[] | null {
  const match = segment.trim().match(new RegExp(`^${command}\\s+(.+)$`, 'i'));
  if (!match) return null;
  return shellTokens(match[1]);
}

function targetDirectoryOption(tokens: string[]): TargetDirectoryOption | null {
  const shortIndex = tokens.findIndex((token) => /^-[A-Za-z]*t/.test(token));
  if (shortIndex >= 0) {
    const attachedDirectory = tokens[shortIndex].match(/^-[A-Za-z]*t(.*)$/)?.[1] ?? '';
    const directory = attachedDirectory || tokens[shortIndex + 1];
    return directory
      ? {
        directory,
        excludedIndexes: attachedDirectory
          ? new Set([shortIndex])
          : new Set([shortIndex, shortIndex + 1])
      }
      : null;
  }
  const separateIndex = tokens.findIndex((token) => token === '--target-directory');
  if (separateIndex >= 0) {
    const directory = tokens[separateIndex + 1];
    return directory ? { directory, excludedIndexes: new Set([separateIndex, separateIndex + 1]) } : null;
  }
  const inlineIndex = tokens.findIndex((token) => token.startsWith('--target-directory='));
  return inlineIndex >= 0
    ? { directory: tokens[inlineIndex].slice('--target-directory='.length), excludedIndexes: new Set([inlineIndex]) }
    : null;
}

function basename(value: string): string {
  const normalized = unquote(value).replace(/\\/g, '/');
  return normalized.slice(normalized.lastIndexOf('/') + 1);
}

function copyMoveTargets(tokens: string[]): MutationTarget[] {
  const targetDirectory = targetDirectoryOption(tokens);
  if (targetDirectory) {
    return tokens
      .filter((token, index) => !targetDirectory.excludedIndexes.has(index) && !token.startsWith('-'))
      .map((source) => ({
        kind: 'copy-move' as const,
        path: `${unquote(targetDirectory.directory).replace(/[\\/]$/, '')}/${basename(source)}`,
        content: null
      }));
  }
  const paths = tokens.filter((token) => !token.startsWith('-'));
  const destination = paths[paths.length - 1];
  return destination ? [{ kind: 'copy-move', path: unquote(destination), content: null }] : [];
}

function commandTargets(segment: string, command: 'tee' | 'cp' | 'mv'): MutationTarget[] {
  const tokens = commandTokens(segment, command);
  if (!tokens) return [];
  if (command !== 'tee') return copyMoveTargets(tokens);
  const destination = tokens.find((token) => !token.startsWith('-'));
  return destination
    ? [{ kind: 'literal', path: unquote(destination), content: heredocContent(segment) }]
    : [];
}

function mutationTargets(segment: string): MutationTarget[] {
  return [
    ...redirectionTargets(segment),
    ...(['tee', 'cp', 'mv'] as const)
      .flatMap((command) => commandTargets(segment, command))
  ];
}

type ResolvedMutationPath =
  | { ok: true; normalized: string }
  | { ok: false; result: SpecBashMutationResult };

function resolveMutationPath(targetPath: string): ResolvedMutationPath {
  if (/[$`]/.test(targetPath)) {
    return SPEC_PATH_SIGNAL.test(targetPath)
      ? { ok: false, result: block('spec-bash-write-unresolved', `Dynamic .spec mutation destination is not resolvable: ${targetPath}`) }
      : { ok: false, result: ALLOW };
  }
  const normalized = normalizePath(targetPath);
  if (!normalized) {
    return SPEC_PATH_SIGNAL.test(targetPath)
      ? { ok: false, result: block('spec-bash-write-unresolved', `Cannot resolve .spec mutation destination: ${targetPath}`) }
      : { ok: false, result: ALLOW };
  }
  return { ok: true, normalized };
}

function validateSchemaMutation(target: MutationTarget, normalized: string): SpecBashMutationResult {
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

function decideTarget(target: MutationTarget, workspace: string | null): SpecBashMutationResult {
  const resolved = resolveMutationPath(target.path);
  if (!resolved.ok) return resolved.result;
  const { normalized } = resolved;
  const pathDecision = decideSpecPath(normalized, workspace);
  if (!pathDecision.allowed) return block('spec-bash-write-blocked', pathDecision.message);
  const outputDecision = decideSkillOutputPath(normalized, workspace);
  if (outputDecision.blocked) {
    return block('spec-bash-write-blocked', outputDecision.message ?? 'Skill output path is not writable through Bash');
  }
  return validateSchemaMutation(target, normalized);
}

export function classifySpecBashMutation(
  command: string,
  workspace: string | null = activeWorkspace()
): SpecBashMutationResult {
  if (!SPEC_PATH_SIGNAL.test(command)) return ALLOW;
  if (splitShellSegments(command).some(containsNestedInterpreter)) {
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
    SPEC_PATH_SIGNAL.test(segment)
      && /(?:^|\s)(?:tee|cp|mv)\s|(?<![<>])\d*>>?/i.test(segment)
      && mutationTargets(segment).length === 0
  );
  return unresolvedMutation
    ? block('spec-bash-write-unresolved', 'Recognized .spec mutation has no literal resolvable destination')
    : ALLOW;
}
