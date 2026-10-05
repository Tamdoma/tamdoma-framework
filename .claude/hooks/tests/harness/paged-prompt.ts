// Paged-prompt fixture builders for fork transcript tests. The delivery
// check reads the first sidechain user entry of a forked handoff run's
// transcript and requires a ten-fingerprint paged prompt; these builders
// produce one through the real paginate so fixtures stay contract-correct.
// The prompt mimics a live inject-context build placed in a SKILL.md body:
// a short frontmatter-style line, the pages joined by newlines, then a
// closing line.

import { paginate } from '../../../skills/_shared/scripts/context-pages';

const DEFAULT_BUILD_TEXT = '# Fixture skill\n\nFixture build for paged-prompt transcript tests.\n';
const PROMPT_PREFIX = '--- name: fixture-skill ---';
const PROMPT_SUFFIX = '--- end of fixture skill ---';

export function pagedPrompt(buildText: string = DEFAULT_BUILD_TEXT): string {
  const result = paginate(buildText);
  if (result.status !== 'ok') {
    throw new Error(
      'pagedPrompt: paginate failed (' + result.reason + ' at line ' + result.lineIndex + ', length ' + result.lineLength + ')'
    );
  }
  return [PROMPT_PREFIX, ...result.pages, PROMPT_SUFFIX].join('\n');
}

export function forkPromptEntry(agentId: string, sessionId: string, buildText?: string): Record<string, unknown> {
  return {
    type: 'user',
    isSidechain: true,
    agentId,
    sessionId,
    message: { role: 'user', content: pagedPrompt(buildText) }
  };
}
