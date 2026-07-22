/**
 * LIBRARY INJECTION RULE
 * Priority: 22 (Schema/contract)
 *
 * Publishes skill libraries beside the handoff and mirrors them into spawn
 * prompts via updatedInput.
 * This ensures deterministic library loading (100%) instead of probabilistic (~70%).
 * The orchestrator context stays clean - libraries are injected at spawn time.
 *
 * Libraries to inject come from TWO sources:
 * 1. Skill frontmatter: context_loading contract
 * 2. Handoff JSON: handoff.libraries.force_load[] (explicit paths)
 *
 * Detection source:
 * 1. handoff.skill (structured, required for Agent skill identity)
 *
 * Idempotence: Skips injection if BEGIN INJECTED LIBRARIES marker present.
 */

import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { isTamdomaSkill } from '../normalize';
import { makeRuleResult, pushBlock, pushNotice } from '../../hook-logger';
import { repoRoot, resolveInClaude } from '../../paths';
import { resolveRepoPath } from '../../handoff';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
import type { HandoffObject } from '../../../types/contracts';
import { getSkillLibraries, getSkillByName, getSkillContextLoadingContract } from '../../skill-registry';
import type { SkillContextLoadingContract } from '../../skill-registry';
import { getCanonicalSubroutines } from '../../subroutine-registry';

const INJECTION_START_MARKER = '<!-- BEGIN INJECTED LIBRARIES -->';
const INJECTION_END_MARKER = '<!-- END INJECTED LIBRARIES -->';

interface LibraryEntry {
  path: string;
  content: string | null;
  source: string;
}

interface LoadSelection {
  paths: string[];
  always: string[];
  target: string[];
  targetName: string;
}

type InjectionMode = 'no_libraries' | 'legacy_full' | 'conditional';

interface LibraryCollection {
  entries: LibraryEntry[];
  mode: InjectionMode;
  selectedTarget: string;
  alwaysLoaded: string[];
  targetLoaded: string[];
}

interface PrinciplesLoad {
  content: string | null;
  fileName: string | null;
}

interface InjectionPayload {
  block: string;
  defaultLoadCount: number;
  alwaysLoadCount: number;
  targetLoadCount: number;
  forceLoadCount: number;
}

interface CollectionContext {
  result: RuleResult;
  skillName: string;
  contract: SkillContextLoadingContract | null;
  handoff: HandoffObject | null;
  skillPath: string | null;
  entries: LibraryEntry[];
  injectedPaths: Set<string>;
}

interface PublicationContext {
  result: RuleResult;
  invocation: NormalizedInvocation;
  skillName: string;
  taskPrompt: string;
  payload: InjectionPayload;
}

interface NoticeContext {
  result: RuleResult;
  skillName: string;
  collection: LibraryCollection;
  principles: PrinciplesLoad;
  payload: InjectionPayload;
}

function librariesSidecarPath(handoffPath: string): string {
  return resolveRepoPath(handoffPath)!.replace(/\.json$/i, '.libraries.md');
}

function publishLibrariesSidecar(sidecarPath: string, injectionBlock: string): void {
  const tempPath = `${sidecarPath}.${process.pid}.${randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, injectionBlock, 'utf8');
  fs.renameSync(tempPath, sidecarPath);
}

/**
 * Load a library file by path (relative to skill directory)
 */
function loadLibraryByPath(skillPath: string, libPath: string): { path: string; content: string | null } {
  const skillDir = path.dirname(skillPath);
  const fullLibPath = path.join(skillDir, libPath);

  let content: string | null = null;
  try {
    content = fs.readFileSync(fullLibPath, 'utf8');
  } catch (e) {
    // Library file missing
  }

  return { path: libPath, content };
}

function pushLibraryEntry(entries: LibraryEntry[], injectedPaths: Set<string>, entry: LibraryEntry): void {
  if (injectedPaths.has(entry.path)) return;
  entries.push(entry);
  injectedPaths.add(entry.path);
}

function selectedLoadSet(contract: SkillContextLoadingContract, handoff: HandoffObject | null): LoadSelection | null {
  if (contract.mode !== 'conditional') {
    return null;
  }

  const entries = getCanonicalSubroutines(handoff).entries;
  if (entries.length > 0) {
    const missingEntries = entries.filter((entry) => !Object.prototype.hasOwnProperty.call(contract.subroutines, entry));
    if (missingEntries.length > 0) {
      return null;
    }
    const target = Array.from(new Set(entries.flatMap((entry) => contract.subroutines[entry])));
    return {
      paths: [...contract.always, ...target],
      always: contract.always,
      target,
      targetName: entries.join(', ')
    };
  }

  if (contract.full === null) {
    return null;
  }

  return {
    paths: [...contract.always, ...contract.full],
    always: contract.always,
    target: contract.full,
    targetName: 'full'
  };
}

function skillPathFor(skillName: string): string | null {
  const skill = getSkillByName(skillName);
  return skill?.path ? path.join(repoRoot(), skill.path.replace(/^\//, '')) : null;
}

function collectLegacyLibraries(context: CollectionContext): boolean {
  const { result, skillName, contract, entries, injectedPaths } = context;
  if (contract?.mode !== 'legacy_full') return true;
  const missingDefaultLoad = contract.libraries.filter((library) => !library.default_load);
  if (missingDefaultLoad.length > 0) {
    pushBlock(result, 'library-default-load-required',
      `Cannot inject libraries for ${skillName}: every libraries.required entry must declare default_load: true. Missing on: ${missingDefaultLoad.map((library) => library.path).join(', ')}`,
      { skill: skillName, missing: missingDefaultLoad.map((library) => library.path) });
    return false;
  }
  const defaultLoadLibraries = getSkillLibraries(skillName, { loadContent: true, defaultLoadOnly: true }) || [];
  for (const library of defaultLoadLibraries) {
    pushLibraryEntry(entries, injectedPaths, {
      path: library.path,
      content: library.content || null,
      source: 'default_load'
    });
  }
  return true;
}

function collectConditionalLibraries(context: CollectionContext): LoadSelection | null | undefined {
  const { result, skillName, contract, handoff, skillPath, entries, injectedPaths } = context;
  if (contract?.mode !== 'conditional') return undefined;
  const selection = selectedLoadSet(contract, handoff);
  if (!selection) {
    const selectedEntries = getCanonicalSubroutines(handoff).entries;
    const target = selectedEntries.length > 0 ? selectedEntries.join(', ') : 'full';
    pushBlock(result, 'library-target-uncovered',
      `Cannot inject libraries for ${skillName}: context_loading has no explicit target entry for ${target}`,
      { skill: skillName, target });
    return null;
  }
  if (skillPath) {
    for (const libraryPath of selection.paths) {
      const library = loadLibraryByPath(skillPath, libraryPath);
      pushLibraryEntry(entries, injectedPaths, {
        path: library.path,
        content: library.content,
        source: selection.always.includes(libraryPath) ? 'always' : 'target'
      });
    }
  }
  return selection;
}

function appendForceLoadLibraries(context: CollectionContext): void {
  const { handoff, skillPath, entries, injectedPaths } = context;
  const forceLoad = handoff?.libraries?.force_load;
  if (!Array.isArray(forceLoad) || !skillPath) return;
  for (const libraryPath of forceLoad) {
    if (typeof libraryPath !== 'string' || !libraryPath || injectedPaths.has(libraryPath)) continue;
    const library = loadLibraryByPath(skillPath, libraryPath);
    pushLibraryEntry(entries, injectedPaths, {
      path: library.path,
      content: library.content,
      source: 'force_load'
    });
  }
}

function collectLibraries(result: RuleResult, skillName: string, handoff: HandoffObject | null): LibraryCollection | null {
  const contract = getSkillContextLoadingContract(skillName);
  if (contract?.mode === null) {
    pushBlock(result, 'library-mode-missing',
      `Cannot inject libraries for ${skillName}: libraries.required is present without context_loading.mode`,
      { skill: skillName });
    return null;
  }
  const entries: LibraryEntry[] = [];
  const injectedPaths = new Set<string>();
  const skillPath = skillPathFor(skillName);
  const context: CollectionContext = { result, skillName, contract, handoff, skillPath, entries, injectedPaths };
  if (!collectLegacyLibraries(context)) return null;
  const selection = collectConditionalLibraries(context);
  if (selection === null) return null;
  appendForceLoadLibraries(context);
  return {
    entries,
    mode: contract?.mode === 'legacy_full' ? 'legacy_full' : contract?.mode === 'conditional' ? 'conditional' : 'no_libraries',
    selectedTarget: selection?.targetName || '',
    alwaysLoaded: selection?.always || [],
    targetLoaded: selection?.target || []
  };
}

function readPrinciples(result: RuleResult, skillName: string): PrinciplesLoad | null {
  const prefix = skillName.split('-')[0];
  const principlesPath = resolveInClaude('skills', '_principles', `principles-${prefix}.md`);
  try {
    return {
      content: fs.readFileSync(principlesPath, 'utf8'),
      fileName: `principles-${prefix}.md`
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { content: null, fileName: null };
    pushBlock(result, 'principles-injection-read-error',
      `Cannot inject principles for ${skillName}: read failed: ${principlesPath}`,
      { skill: skillName, principlesPath });
    return null;
  }
}

function hasReadableLibraries(result: RuleResult, skillName: string, entries: LibraryEntry[]): boolean {
  const missingLibraries = entries.filter((library) => library.content === null);
  if (missingLibraries.length === 0) return true;
  pushBlock(result, 'library-injection-missing',
    `Cannot inject libraries for ${skillName}: missing files: ${missingLibraries.map((library) => library.path).join(', ')}`,
    { skill: skillName, missing: missingLibraries.map((library) => library.path) });
  return false;
}

function buildInjectionPayload(collection: LibraryCollection, principles: PrinciplesLoad): InjectionPayload {
  const defaultLoadCount = collection.entries.filter((library) => library.source === 'default_load').length;
  const alwaysLoadCount = collection.entries.filter((library) => library.source === 'always').length;
  const targetLoadCount = collection.entries.filter((library) => library.source === 'target').length;
  const forceLoadCount = collection.entries.filter((library) => library.source === 'force_load').length;
  const sections: string[] = [];
  if (principles.content && principles.fileName) {
    sections.push(`## Domain Principles\n\n### ${principles.fileName}\n\n${principles.content}`);
  }
  if (collection.entries.length > 0) {
    const libraryContents = collection.entries.map((library) => {
      const libraryName = library.path.split('/').pop();
      const sourceNote = library.source === 'force_load' ? ' (force_load)' : '';
      return `### Library: ${libraryName}${sourceNote}\n\n${library.content}`;
    }).join('\n\n---\n\n');
    sections.push(`## Required Libraries

The files below are already loaded in this fork.
${defaultLoadCount > 0 ? `- ${defaultLoadCount} libraries from default_load\n` : ''}${forceLoadCount > 0 ? `- ${forceLoadCount} libraries from force_load\n` : ''}
${libraryContents}`);
  }
  return {
    block: `\n${INJECTION_START_MARKER}\n${sections.join('\n\n---\n\n')}\n\n${INJECTION_END_MARKER}\n`,
    defaultLoadCount,
    alwaysLoadCount,
    targetLoadCount,
    forceLoadCount
  };
}

function publishInjection(context: PublicationContext): boolean {
  const { result, invocation, skillName, taskPrompt, payload } = context;
  const handoffPath = invocation.handoffPath!;
  const sidecarPath = librariesSidecarPath(handoffPath);
  try {
    publishLibrariesSidecar(sidecarPath, payload.block);
  } catch (error) {
    const filesystemError = error instanceof Error ? error.message : String(error);
    pushBlock(result, 'library-sidecar-publication-failed',
      `Cannot publish injected libraries for ${skillName}: ${filesystemError}`,
      { skill: skillName, handoffPath, sidecarPath, filesystemError });
    return false;
  }
  result.updatedInput = { prompt: `${taskPrompt}\n\n${payload.block}` };
  return true;
}

function addInjectionNotice(context: NoticeContext): void {
  const { result, skillName, collection, principles, payload } = context;
  const principlesNote = principles.content ? ', 1 principles' : '';
  const libraryCountNote = collection.entries.length > 0
    ? ` (${payload.defaultLoadCount} default_load, ${payload.forceLoadCount} force_load)`
    : '';
  pushNotice(result, 'library-injected',
    `Injected ${collection.entries.length} libraries${principlesNote} for ${skillName}${libraryCountNote}`,
    {
      skill: skillName,
      libraries: collection.entries.map((library) => `${library.path} (${library.source})`),
      mode: collection.mode,
      target: collection.selectedTarget,
      always_loaded: collection.alwaysLoaded,
      target_loaded: collection.targetLoaded,
      force_loaded: collection.entries.filter((library) => library.source === 'force_load').map((library) => library.path),
      always_count: payload.alwaysLoadCount,
      target_count: payload.targetLoadCount,
      principles: principles.fileName || ''
    });
}

const rule = {
  id: 'library-injection',
  appliesTo: {
    tools: ['Agent'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    if (!isTamdomaSkill(invocation)) return result;
    const skillName = invocation.skillName;
    if (!skillName) return result;
    const taskPrompt = invocation.taskPrompt ?? '';
    if (taskPrompt.includes(INJECTION_START_MARKER)) {
      pushNotice(result, 'library-already-injected',
        `Libraries already injected for ${skillName}`,
        { skill: skillName });
      return result;
    }
    const collection = collectLibraries(result, skillName, invocation.handoff);
    if (!collection) return result;
    const principles = readPrinciples(result, skillName);
    if (!principles) return result;
    if (collection.entries.length === 0 && !principles.content) return result;
    if (!hasReadableLibraries(result, skillName, collection.entries)) return result;
    const payload = buildInjectionPayload(collection, principles);
    if (!publishInjection({ result, invocation, skillName, taskPrompt, payload })) return result;
    addInjectionNotice({ result, skillName, collection, principles, payload });
    return result;
  }
};

export default rule;
