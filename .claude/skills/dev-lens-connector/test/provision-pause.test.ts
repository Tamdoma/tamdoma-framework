// Provision pause tests: provision.md's three planned operator pauses each
// end with their own typed halt code, listed in connector-halt-codes.ts and
// the SKILL.md Halt Codes table, and state the pause log shape. Text only,
// no Lens calls, no model stage.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CONNECTOR_HALT_CODES } from '../scripts/libraries/connector-halt-codes.ts';

const skillDir: string = resolve(import.meta.dir, '..');
const provision: string = readFileSync(join(skillDir, 'subroutines/connectors/provision.md'), 'utf8');
const skillMd: string = readFileSync(join(skillDir, 'SKILL.md'), 'utf8');

const PAUSE_STEPS: readonly number[] = [2, 4, 5];
const LAST_STEP: number = 8;
const RUNNER_FAILURE: string = 'LENS_RUNNER_COMMAND_FAILED';

function section(heading: RegExp): string {
  const lines: string[] = provision.split('\n');
  const start: number = lines.findIndex((line) => heading.test(line));
  expect(start, `provision.md has no heading matching ${heading}`).toBeGreaterThanOrEqual(0);
  const level: number = (lines[start].match(/^#+/) ?? [''])[0].length;
  const rest: string[] = lines.slice(start + 1);
  const end: number = rest.findIndex((line) => /^#+ /.test(line) && (line.match(/^#+/) ?? [''])[0].length <= level);
  return [lines[start], ...(end === -1 ? rest : rest.slice(0, end))].join('\n');
}

const stepSection = (step: number): string => section(new RegExp(`^### Step ${step}:`));

function pauseCode(step: number): string {
  const codes: string[] = [...new Set([...stepSection(step).matchAll(/HALT: ([A-Z][A-Z0-9_]+)/g)].map((match) => match[1]))]
    .filter((code) => code !== RUNNER_FAILURE);
  expect(codes, `Step ${step} must name exactly one pause halt code`).toHaveLength(1);
  return codes[0];
}

function codeBlocks(text: string): string[][] {
  return [...text.matchAll(/```[a-z]*\n([\s\S]*?)```/g)].map((match) => match[1].trim().split('\n'));
}

describe('criterion 1: pause codes are listed in the library and the SKILL.md table', () => {
  test('each pause step names a halt code from CONNECTOR_HALT_CODES', () => {
    for (const step of PAUSE_STEPS) {
      expect(CONNECTOR_HALT_CODES as readonly string[], `Step ${step} code`).toContain(pauseCode(step));
    }
  });

  test('the three pause codes are distinct', () => {
    expect(new Set(PAUSE_STEPS.map(pauseCode)).size).toBe(PAUSE_STEPS.length);
  });

  test("Step 5's pause code is not MOCKUP_HOST_UNREACHABLE", () => {
    expect(pauseCode(5)).not.toBe('MOCKUP_HOST_UNREACHABLE');
  });

  test('each pause code has a SKILL.md Halt Codes row with a meaning and a next operator action', () => {
    for (const step of PAUSE_STEPS) {
      const code: string = pauseCode(step);
      const row: RegExp = new RegExp(`^\\| \`${code}\` \\|[^|]*\\S[^|]*\\|[^|]*\\S[^|]*\\|$`, 'm');
      expect(skillMd, `SKILL.md row for ${code}`).toMatch(row);
    }
  });
});

describe('criterion 2: provision.md states the pause log shape', () => {
  test('each pause step names its code and the PARTIAL log with residue naming every unrun step', () => {
    for (const step of PAUSE_STEPS) {
      const text: string = stepSection(step);
      const code: string = pauseCode(step);
      expect(text, `Step ${step}`).toContain('result: PARTIAL');
      expect(text, `Step ${step}`).toContain('residue');
      expect(text, `Step ${step}`).toContain(`HALT: ${code}`);
      for (let later: number = step + 1; later <= LAST_STEP; later += 1) {
        expect(text, `Step ${step} residue must name Step ${later}`).toContain(`Step ${later}`);
      }
    }
  });

  test('the Final Step states the pause log shape', () => {
    const text: string = section(/^### Final Step/);
    expect(text).toContain('result: PARTIAL');
    expect(text).toContain('residue');
    expect(text).toContain('HALT: <CODE>');
  });

  test('the Return section keeps DONE / Log: for a completed run and gives a pause reply starting HALT: <CODE>', () => {
    const blocks: string[][] = codeBlocks(section(/^## Return/));
    expect(blocks).toContainEqual(['DONE', 'Log: [handoff.outputs.log_path]']);
    expect(blocks).toContainEqual(['HALT: <CODE>', 'Log: [handoff.outputs.log_path]']);
    expect(section(/^## Return/)).toContain('PARTIAL');
    expect(section(/^## Return/), 'Return pause log must name the residue').toContain('coverage: { residue: [...] }');
  });
});
