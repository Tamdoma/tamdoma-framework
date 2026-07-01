#!/usr/bin/env bun
/**
 * Issue work product: fixture gate for the frontmatter-utils adoption candidate
 * in posttool-task.ts readStateContext. Compares the hand-rolled regex field
 * extraction against extractFrontmatter (js-yaml) on malformed / missing /
 * ordinary state frontmatter. Adoption requires byte-identical observable
 * StateContext results on all fixtures.
 *
 * Usage: bun frontmatter-gate-experiment.ts <worktree-root>
 */
import * as path from 'path';

const root = process.argv[2];
const { extractFrontmatter, isFrontmatterError, normalizeNewlines } = await import(
  path.join(root, '.claude/hooks/infrastructure/frontmatter-utils.ts')
);

const FIXTURES: Record<string, string> = {
  ordinary: `---\nmode: blueprint\nblueprint: landing-page\nphase: build\ncurrent_phase_index: 2\n---\n# State\n`,
  quoted: `---\nmode: "blueprint"\nblueprint: 'landing-page'\nphase: build\ncurrent_phase_index: 2\n---\n# State\n`,
  malformed: `---\nmode: blueprint\n  bad-indent: [unclosed\nblueprint landing\n---\n# State\n`,
  missing: `# State with no frontmatter\nmode: blueprint\n`
};

function regexParse(raw: string): Record<string, unknown> {
  const stateContent = normalizeNewlines(raw);
  const frontmatterMatch = stateContent.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatterMatch) return { mode: null };
  const frontmatter = frontmatterMatch[1];
  const modeMatch = frontmatter.match(/mode:\s*(\S+)/);
  const blueprintMatch = frontmatter.match(/blueprint:\s*(\S+)/);
  const phaseMatch = frontmatter.match(/phase:\s*(\S+)/);
  const phaseIndexMatch = frontmatter.match(/current_phase_index:\s*(\d+)/);
  return {
    mode: modeMatch?.[1] === 'blueprint' ? 'blueprint' : 'direct',
    blueprintName: blueprintMatch?.[1],
    currentPhaseName: phaseMatch?.[1],
    currentPhaseIndex: phaseIndexMatch?.[1] ? parseInt(phaseIndexMatch[1], 10) : undefined
  };
}

function yamlParse(raw: string): Record<string, unknown> {
  const fm = extractFrontmatter(raw);
  if (!fm || isFrontmatterError(fm)) return { mode: null };
  return {
    mode: fm.mode === 'blueprint' ? 'blueprint' : 'direct',
    blueprintName: fm.blueprint,
    currentPhaseName: fm.phase,
    currentPhaseIndex: typeof fm.current_phase_index === 'number' ? fm.current_phase_index : undefined
  };
}

let identical = true;
for (const [name, raw] of Object.entries(FIXTURES)) {
  const a = JSON.stringify(regexParse(raw));
  const b = JSON.stringify(yamlParse(raw));
  const match = a === b;
  identical = identical && match;
  console.log(`${name}: ${match ? 'IDENTICAL' : 'DIVERGED'}\n  regex: ${a}\n  yaml:  ${b}`);
}
console.log(identical ? 'GATE PASS' : 'GATE FAIL — keep hand-rolled parser');
