import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import { PAGE_COUNT } from '../../skills/_shared/scripts/context-pages';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';

const repoRoot = path.resolve(__dirname, '../../..');
const skillsRoot = path.join(repoRoot, '.claude/skills');
const contractPath = path.join(repoRoot, '.claude/workflow/skill-shape-contract.md');
const slotsScriptPath = path.join(skillsRoot, '_shared/scripts/make-batch-slots.sh');

// Strict shipped shape, ordinary and slot lanes. [skill-name] is the _template placeholder.
const PAGE_LINE = /^!`bun "\$\(git rev-parse --show-toplevel\)\/\.claude\/skills\/_shared\/scripts\/inject-context\.ts" (--render )?([^\s"]+) "\$ARGUMENTS" --page (\d+)`$/;

const stripFrontmatter = (source: string): string => {
  const m = /^---\n[\s\S]*?\n---\n?/.exec(source);
  return m ? source.slice(m[0].length) : source;
};

const INJECT_BANG = /^!`.*inject-context/;

type SkillDir = { dir: string; handoff: boolean; injectLines: string[] };

const skillDirs: SkillDir[] = fs
  .readdirSync(skillsRoot, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => {
    const file = path.join(skillsRoot, d.name, 'SKILL.md');
    if (!fs.existsSync(file)) return { dir: d.name, handoff: false, injectLines: [] };
    const source: string = fs.readFileSync(file, 'utf8');
    const fm = d.name === '_template' ? null : extractFrontmatter(source);
    if (isFrontmatterError(fm)) throw new Error(d.name + ': ' + fm._error);
    const body: string = stripFrontmatter(source);
    return { dir: d.name, handoff: d.name === '_template' || fm?.['argument-kind'] === 'handoff', injectLines: body.split('\n').filter((l) => INJECT_BANG.test(l)) };
  });

const injected: SkillDir[] = skillDirs.filter((s) => s.handoff || s.injectLines.length > 0);
const positional: SkillDir[] = skillDirs.filter((s) => !s.handoff && s.injectLines.length === 0);

describe('SKILL.md paged inject lines', () => {
  test('every skill declaring handoff arguments ships the strict ten-page shape', () => {
    expect(injected.length).toBeGreaterThan(0);
    const failures: string[] = [];
    for (const s of injected) {
      const expected = s.dir === '_template' ? '[skill-name]' : s.dir;
      const pages: number[] = [];
      s.injectLines.forEach((line, i) => {
        const m = PAGE_LINE.exec(line);
        if (!m) {
          failures.push(s.dir + ' line ' + (i + 1) + ' fails strict shape: ' + line);
          return;
        }
        if (m[2] !== expected) {
          failures.push(s.dir + ' line ' + (i + 1) + ' names ' + m[2] + ', expected ' + expected);
        }
        pages.push(Number(m[3]));
      });
      if (s.injectLines.length !== PAGE_COUNT) {
        failures.push(s.dir + ' has ' + s.injectLines.length + ' inject lines, expected ' + PAGE_COUNT);
      }
      const ascending = pages.every((p, i) => p === i + 1);
      if (!ascending) {
        failures.push(s.dir + ' pages not ascending 1..' + PAGE_COUNT + ': ' + pages.join(','));
      }
    }
    expect(failures).toEqual([]);
  });

  test('positional skills exist and are skipped above', () => {
    expect(positional.length).toBeGreaterThan(0);
  });
});

describe('settings.json bun permission', () => {
  test('permissions.allow contains Bash(bun:*)', () => {
    const settings = JSON.parse(fs.readFileSync(path.join(repoRoot, '.claude/settings.json'), 'utf8')) as {
      permissions: { allow: string[] };
    };
    expect(settings.permissions.allow).toContain('Bash(bun:*)');
  });
});

describe('skill-shape-contract.md wording', () => {
  const contract = fs.readFileSync(contractPath, 'utf8');

  test('single-inject-line claims are gone', () => {
    expect(contract).not.toContain('BEGIN INJECTED LIBRARIES');
    expect(/single.{0,20}!.?`/.test(contract)).toBe(false);
    expect(contract).not.toContain('one inject line');
  });

  test('ten-page ordered contract is present', () => {
    expect(contract).toContain('--page');
    expect(/ten/.test(contract)).toBe(true);
    expect(contract).toMatch(/exactly ten SKILL\.md `!` page lines in ascending order 1\.\.10/);
  });

  test('Claude-Code delivery sentence is present', () => {
    expect(contract).toContain('Framework skills deliver context only under Claude Code.');
  });
});

describe('make-batch-slots.sh emitted shape', () => {
  const script = fs.readFileSync(slotsScriptPath, 'utf8');
  const heredoc = /cat > "\$dir\/SKILL\.md" <<EOF\n([\s\S]*?)\nEOF/.exec(script);
  const emitted = (heredoc?.[1] ?? '')
    .split('\n')
    .map((l) => l.replace(/\\(.)/g, '$1'))
    .map((l) => l.replace(/\$\{?member\}?/g, 'SLOTNAME'))
    .filter((l) => INJECT_BANG.test(l));

  test('emits the strict slot page-line shape', () => {
    expect(emitted.length).toBe(PAGE_COUNT);
    const pages = emitted.map((l) => {
      const m = PAGE_LINE.exec(l);
      expect(m, 'emitted line fails strict shape: ' + l).not.toBeNull();
      expect(m?.[1]).toBe('--render ');
      expect(m?.[2]).toBe('SLOTNAME');
      return Number(m?.[3]);
    });
    expect(pages).toEqual(Array.from({ length: PAGE_COUNT }, (_, i) => i + 1));
  });
});
