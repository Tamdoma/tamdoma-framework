/**
 * LIBRARY INJECTION RULE
 * Priority: 23
 *
 * Injects skill libraries into Task spawn prompts via updatedInput.
 * This ensures deterministic library loading (100%) instead of probabilistic (~70%).
 * The orchestrator context stays clean - libraries are injected at spawn time.
 *
 * Libraries to inject come from TWO sources:
 * 1. Skill frontmatter: libraries.required[].default_load: true (automatic)
 * 2. Handoff JSON: handoff.libraries.force_load[] (explicit paths)
 *
 * Detection source:
 * 1. handoff.skill (structured, required for Task skill identity)
 *
 * Idempotence: Skips injection if BEGIN INJECTED LIBRARIES marker present.
 */

import * as fs from 'fs';
import * as path from 'path';
import { isTamdomaSkill } from '../normalize';
import { makeRuleResult, pushBlock, pushNotice } from '../../hook-logger';
import { repoRoot, resolveInClaude } from '../../paths';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
import { getSkillLibraries, getSkillByName } from '../../skill-registry';

const INJECTION_START_MARKER = '<!-- BEGIN INJECTED LIBRARIES -->';
const INJECTION_END_MARKER = '<!-- END INJECTED LIBRARIES -->';

interface LibraryEntry {
  path: string;
  content: string | null;
  source: string;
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

const rule = {
  id: 'library-injection',
  appliesTo: {
    tools: ['Task'],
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
    const handoff = invocation.handoff as Record<string, unknown> | null;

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

    // Source 1: default_load libraries from skill frontmatter
    if (!skillName) {
      return result;
    }
    const declaredLibs = getSkillLibraries(skillName, {
      loadContent: false,
      defaultLoadOnly: false
    }) || [];
    const missingDefaultLoad = declaredLibs.filter(lib => !lib.default_load);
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
      if (!injectedPaths.has(lib.path)) {
        librariesToInject.push({
          path: lib.path,
          content: lib.content || null,
          source: 'default_load'
        });
        injectedPaths.add(lib.path);
      }
    }

    // Source 2: force_load libraries from handoff
    const handoffLibraries = handoff?.libraries as Record<string, unknown> | undefined;
    if (handoffLibraries?.force_load && Array.isArray(handoffLibraries.force_load)) {
      const skill = getSkillByName(skillName);
      const skillPath = skill?.path ? path.join(repoRoot(), skill.path.replace(/^\//, '')) : null;

      if (skillPath) {
        for (const libPath of handoffLibraries.force_load) {
          if (!libPath || injectedPaths.has(libPath)) continue;

          const lib = loadLibraryByPath(skillPath, libPath);
          librariesToInject.push({
            path: lib.path,
            content: lib.content,
            source: 'force_load'
          });
          injectedPaths.add(libPath);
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

    const principlesNote = principlesContent ? ', 1 principles' : '';
    const libraryCountNote = librariesToInject.length > 0
      ? ` (${defaultLoadCount} default_load, ${forceLoadCount} force_load)`
      : '';

    pushNotice(result, 'library-injected',
      `Injected ${librariesToInject.length} libraries${principlesNote} for ${skillName}${libraryCountNote}`,
      {
        skill: skillName || '',
        libraries: librariesToInject.map(l => `${l.path} (${l.source})`),
        principles: principlesFileName || ''
      });

    // Return updatedInput to modify the Task prompt
    result.updatedInput = {
      prompt: updatedPrompt
    };

    return result;
  }
};

export default rule;
