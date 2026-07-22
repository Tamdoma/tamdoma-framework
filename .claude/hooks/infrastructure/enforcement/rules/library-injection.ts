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

const rule = {
  id: 'library-injection',
  appliesTo: {
    tools: ['Agent'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    // Only inject for framework skills (registry-based check via isTamdomaSkill alias)
    if (!isTamdomaSkill(invocation)) {
      return result;
    }

    const skillName = invocation.skillName;
    const taskPrompt = invocation.taskPrompt || '';
    const handoff: HandoffObject | null = invocation.handoff;

    // Idempotence check: skip if already injected
    if (taskPrompt.includes(INJECTION_START_MARKER)) {
      pushNotice(result, 'library-already-injected',
        `Libraries already injected for ${skillName}`,
        { skill: skillName || '' });
      return result;
    }

    // Collect libraries to inject from both sources
    const librariesToInject: LibraryEntry[] = [];
    const injectedPaths = new Set<string>(); // Prevent duplicates

    if (!skillName) {
      return result;
    }

    const contract = getSkillContextLoadingContract(skillName);
    let mode = 'no_libraries';
    let selectedTarget = '';
    let alwaysLoaded: string[] = [];
    let targetLoaded: string[] = [];

    if (contract?.mode === null) {
      pushBlock(result, 'library-mode-missing',
        `Cannot inject libraries for ${skillName}: libraries.required is present without context_loading.mode`,
        { skill: skillName || '' });
      return result;
    }

    if (contract?.mode === 'legacy_full') {
      mode = 'legacy_full';
      const missingDefaultLoad = contract.libraries.filter(lib => !lib.default_load);
      if (missingDefaultLoad.length > 0) {
        pushBlock(result, 'library-default-load-required',
          `Cannot inject libraries for ${skillName}: every libraries.required entry must declare default_load: true. Missing on: ${missingDefaultLoad.map(lib => lib.path).join(', ')}`,
          { skill: skillName || '', missing: missingDefaultLoad.map(lib => lib.path) });
        return result;
      }

      const defaultLoadLibs = getSkillLibraries(skillName, {
        loadContent: true,
        defaultLoadOnly: true
      }) || [];

      for (const lib of defaultLoadLibs) {
        pushLibraryEntry(librariesToInject, injectedPaths, {
          path: lib.path,
          content: lib.content || null,
          source: 'default_load'
        });
      }
    }

    const skill = getSkillByName(skillName);
    const skillPath = skill?.path ? path.join(repoRoot(), skill.path.replace(/^\//, '')) : null;

    if (contract?.mode === 'conditional') {
      mode = 'conditional';
      const loadSelection = selectedLoadSet(contract, handoff);
      if (!loadSelection) {
        const selectedEntries = getCanonicalSubroutines(handoff).entries;
        const target = selectedEntries.length > 0 ? selectedEntries.join(', ') : 'full';
        pushBlock(result, 'library-target-uncovered',
          `Cannot inject libraries for ${skillName}: context_loading has no explicit target entry for ${target}`,
          { skill: skillName || '', target });
        return result;
      }

      selectedTarget = loadSelection.targetName;
      alwaysLoaded = loadSelection.always;
      targetLoaded = loadSelection.target;

      if (skillPath) {
        for (const libPath of loadSelection.paths) {
          const lib = loadLibraryByPath(skillPath, libPath);
          const source = loadSelection.always.includes(libPath) ? 'always' : 'target';
          pushLibraryEntry(librariesToInject, injectedPaths, {
            path: lib.path,
            content: lib.content,
            source
          });
        }
      }
    }

    // Source 2: force_load libraries from handoff
    const handoffLibraries = handoff?.libraries;
    if (handoffLibraries?.force_load && Array.isArray(handoffLibraries.force_load)) {
      if (skillPath) {
        for (const libPath of handoffLibraries.force_load) {
          if (typeof libPath !== 'string') continue;
          if (!libPath || injectedPaths.has(libPath)) continue;

          const lib = loadLibraryByPath(skillPath, libPath);
          pushLibraryEntry(librariesToInject, injectedPaths, {
            path: lib.path,
            content: lib.content,
            source: 'force_load'
          });
        }
      }
    }

    const prefix = skillName.split('-')[0];
    const principlesPath = resolveInClaude('skills', '_principles', `principles-${prefix}.md`);
    let principlesContent: string | null = null;
    let principlesFileName: string | null = null;

    try {
      principlesContent = fs.readFileSync(principlesPath, 'utf8');
      principlesFileName = `principles-${prefix}.md`;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') {
        pushBlock(result, 'principles-injection-read-error',
          `Cannot inject principles for ${skillName}: read failed: ${principlesPath}`,
          { skill: skillName || '', principlesPath });
        return result;
      }
    }

    // Nothing to inject
    if (librariesToInject.length === 0 && !principlesContent) {
      return result;
    }

    // Check if any library content failed to load (missing file)
    const missingLibs = librariesToInject.filter(lib => lib.content === null);
    if (missingLibs.length > 0) {
      // Fail-closed: block spawn if required library can't be read
      pushBlock(result, 'library-injection-missing',
        `Cannot inject libraries for ${skillName}: missing files: ${missingLibs.map(l => l.path).join(', ')}`,
        { skill: skillName || '', missing: missingLibs.map(l => l.path) });
      return result;
    }

    const defaultLoadCount = librariesToInject.filter(l => l.source === 'default_load').length;
    const alwaysLoadCount = librariesToInject.filter(l => l.source === 'always').length;
    const targetLoadCount = librariesToInject.filter(l => l.source === 'target').length;
    const forceLoadCount = librariesToInject.filter(l => l.source === 'force_load').length;
    const sections: string[] = [];

    if (principlesContent && principlesFileName) {
      sections.push(`## Domain Principles\n\n### ${principlesFileName}\n\n${principlesContent}`);
    }

    if (librariesToInject.length > 0) {
      const libraryContents = librariesToInject.map(lib => {
        const libName = lib.path.split('/').pop();
        const sourceNote = lib.source === 'force_load' ? ' (force_load)' : '';
        return `### Library: ${libName}${sourceNote}\n\n${lib.content}`;
      }).join('\n\n---\n\n');

      sections.push(`## Required Libraries

The files below are already loaded in this fork.
${defaultLoadCount > 0 ? `- ${defaultLoadCount} libraries from default_load\n` : ''}${forceLoadCount > 0 ? `- ${forceLoadCount} libraries from force_load\n` : ''}
${libraryContents}`);
    }

    const injectionBlock = `
${INJECTION_START_MARKER}
${sections.join('\n\n---\n\n')}

${INJECTION_END_MARKER}
`;

    // Inject at the end of the prompt
    const updatedPrompt = taskPrompt + '\n\n' + injectionBlock;
    const handoffPath = invocation.handoffPath!;
    const sidecarPath = librariesSidecarPath(handoffPath);

    try {
      publishLibrariesSidecar(sidecarPath, injectionBlock);
    } catch (error) {
      const filesystemError = error instanceof Error ? error.message : String(error);
      pushBlock(result, 'library-sidecar-publication-failed',
        `Cannot publish injected libraries for ${skillName}: ${filesystemError}`,
        { skill: skillName, handoffPath, sidecarPath, filesystemError });
      return result;
    }

    const principlesNote = principlesContent ? ', 1 principles' : '';
    const libraryCountNote = librariesToInject.length > 0
      ? ` (${defaultLoadCount} default_load, ${forceLoadCount} force_load)`
      : '';

    pushNotice(result, 'library-injected',
      `Injected ${librariesToInject.length} libraries${principlesNote} for ${skillName}${libraryCountNote}`,
      {
        skill: skillName || '',
        libraries: librariesToInject.map(l => `${l.path} (${l.source})`),
        mode,
        target: selectedTarget,
        always_loaded: alwaysLoaded,
        target_loaded: targetLoaded,
        force_loaded: librariesToInject.filter(l => l.source === 'force_load').map(l => l.path),
        always_count: alwaysLoadCount,
        target_count: targetLoadCount,
        principles: principlesFileName || ''
      });

    // Return updatedInput to mirror the sidecar block into the Agent prompt.
    result.updatedInput = {
      prompt: updatedPrompt
    };

    return result;
  }
};

export default rule;
