import { mergeReplayPatchBytes, type MergeReplayProvenance } from '../merge-replay-provenance';
import type { DrillMutation } from './drill-model';
import { DRILL_MUTATIONS } from './drill-model';
import { readMutationLandedSourcePath, readMutationSource } from './drill-effects';

const SOURCE_EXTENSIONS = /\.(?:c|cc|cpp|go|java|js|jsx|py|rb|rs|ts|tsx)$/i;

export class MutationIneligibleError extends Error {}

export interface SelectedDrillPair {
  selected: MergeReplayProvenance;
  mutation: DrillMutation;
  patch: Buffer;
  sourcePath: string;
}

function invertConditional(source: string): string | undefined {
  const match = /\bif\s*\(\s*([^()\n]+?)\s*\)/.exec(source);
  return match === null
    ? undefined
    : source.slice(0, match.index) + `if (!(${match[1]}))` + source.slice(match.index + match[0].length);
}

function dropErrorPropagation(source: string): string | undefined {
  const match = /\bthrow\s+(error|err|cause)\s*;/.exec(source);
  return match === null
    ? undefined
    : source.slice(0, match.index) + `console.error(${match[1]});` + source.slice(match.index + match[0].length);
}

function offByOneBoundary(source: string): string | undefined {
  const match = /\b(?:if|while)\s*\([^\n]*?(?<![=!<>])([<>])(?!=)[^\n]*\)/.exec(source);
  if (match === null) return undefined;
  const replacement = match[1] === '<' ? '<=' : '>=';
  const position = match.index + match[0].indexOf(match[1]);
  return source.slice(0, position) + replacement + source.slice(position + 1);
}

function deleteGuardClause(source: string): string | undefined {
  const match = /^(\s*if\s*\([^\n]+\)\s+(?:return\b[^\n]*;|throw\b[^\n]*;)[ \t]*\r?\n?)/m.exec(source);
  return match === null ? undefined : source.slice(0, match.index) + source.slice(match.index + match[0].length);
}

function swapArguments(source: string): string | undefined {
  const match = /\b([A-Za-z_$][\w$]*)(\(\s*)([A-Za-z_$][\w$]*)(\s*,\s*)([A-Za-z_$][\w$]*)(\s*\))/.exec(source);
  if (match === null || match[3] === match[5]) return undefined;
  const replacement = `${match[1]}${match[2]}${match[5]}${match[4]}${match[3]}${match[6]}`;
  return source.slice(0, match.index) + replacement + source.slice(match.index + match[0].length);
}

export function mutateSource(source: string, mutation: DrillMutation): string {
  const mutated =
    mutation === 'inverted conditional'
      ? invertConditional(source)
      : mutation === 'dropped error propagation'
        ? dropErrorPropagation(source)
        : mutation === 'off-by-one boundary'
          ? offByOneBoundary(source)
          : mutation === 'deleted guard clause'
            ? deleteGuardClause(source)
            : swapArguments(source);
  if (mutated === undefined || mutated === source)
    throw new MutationIneligibleError(`Mutation ${mutation} has no eligible source site`);
  return mutated;
}

export function mutationOrder(selectedHead: string): readonly DrillMutation[] {
  const start = Number.parseInt(selectedHead.slice(-2), 16) % DRILL_MUTATIONS.length;
  return [...DRILL_MUTATIONS.slice(start), ...DRILL_MUTATIONS.slice(0, start)];
}

export function selectMutation(requested: string | undefined, selectedHead: string): DrillMutation {
  const candidate = requested ?? mutationOrder(selectedHead)[0];
  const mutation = DRILL_MUTATIONS.find((entry) => entry === candidate);
  if (mutation === undefined) throw new Error(`Expected --mutation to be one of ${DRILL_MUTATIONS.join(', ')}`);
  return mutation;
}

export function mutationCandidates(requested: string | undefined, selectedHead: string): readonly DrillMutation[] {
  return requested === undefined ? mutationOrder(selectedHead) : [selectMutation(requested, selectedHead)];
}

export function controlSource(): string {
  return [
    'function fixtureControl(value: number, limit: number): number {',
    '  if (value < limit) return value;',
    "  const error = new Error('fixture');",
    '  if (value === limit) {',
    '    throw error;',
    '  }',
    '  return value;',
    '}',
    'function fixtureSwap(value: number, limit: number): number {',
    '  return fixtureControl(value, limit);',
    '}',
    'void fixtureSwap;',
    'void fixtureControl;',
    ''
  ].join('\n');
}

function patchPaths(patch: Buffer): readonly string[] {
  return [...patch.toString('utf8').matchAll(/^diff --git a\/(.+) b\/(.+)$/gm)].map((match) => match[2]);
}

function landedSourcePath(controlRoot: string, record: MergeReplayProvenance, repoPath: string): string | undefined {
  return readMutationLandedSourcePath(controlRoot, record.head, repoPath)
    .split(/\r?\n/)
    .find((entry) => entry === repoPath);
}

interface MutationPreflightRequest {
  controlRoot: string;
  record: MergeReplayProvenance;
  patch: Buffer;
  mutation: DrillMutation;
  control: boolean;
}

function preflightMutation(request: MutationPreflightRequest): string | undefined {
  if (request.control) {
    mutateSource(controlSource(), request.mutation);
    return 'src/fixture-control.ts';
  }
  for (const repoPath of patchPaths(request.patch)) {
    if (!SOURCE_EXTENSIONS.test(repoPath)) continue;
    if (landedSourcePath(request.controlRoot, request.record, repoPath) === undefined) continue;
    const source = readMutationSource(request.controlRoot, request.record.head, repoPath);
    try {
      mutateSource(source, request.mutation);
      return repoPath;
    } catch (error) {
      if (!(error instanceof MutationIneligibleError)) throw error;
    }
  }
  return undefined;
}

export function selectEligiblePair(
  controlRoot: string,
  candidates: readonly MergeReplayProvenance[],
  requestedMutation: string | undefined,
  control: boolean
): SelectedDrillPair {
  for (const selected of candidates) {
    const patch = mergeReplayPatchBytes(selected);
    for (const mutation of mutationCandidates(requestedMutation, selected.head)) {
      const sourcePath = preflightMutation({ controlRoot, record: selected, patch, mutation, control });
      if (sourcePath !== undefined) return { selected, mutation, patch, sourcePath };
    }
  }
  const requested = requestedMutation === undefined ? 'any closed mutation' : JSON.stringify(requestedMutation);
  throw new Error('drill run found no eligible replay pair for ' + requested);
}
